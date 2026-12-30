"""地図の駅名に使う文字だけを、フォント（pbf）から抜き出して public/fonts/labels.pbf を作る。

フォントは chizutodesign/fonts の Noto Sans CJK JP。そのまま読むと、最初の表示だけで約7MBになるため。

使い方: data.js の駅名や行き先を増やしたら実行する
  python3 scripts/build_font.py path/to/fonts/NotoSansCJKjp-Medium
  python3 scripts/build_font.py --check    足りない文字がないか調べる（書き換えない）
"""
import re
import sys
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"
OUTPUT = PUBLIC / "fonts" / "labels.pbf"


# 必要な分だけの Protocol Buffers の読み書き（glyphs.proto: stacks=1 { name=1, range=2, glyphs=3 { id=1, … } }）
def read_varint(data, at):
    value = shift = 0
    while True:
        byte = data[at]
        at += 1
        value |= (byte & 0x7F) << shift
        if byte < 0x80:
            return value, at
        shift += 7


def varint(value):
    out = bytearray()
    while value > 0x7F:
        out.append(value & 0x7F | 0x80)
        value >>= 7
    return bytes(out) + bytes([value])


def fields(data):
    at = 0
    while at < len(data):
        key, at = read_varint(data, at)
        if key & 7 == 2:
            size, at = read_varint(data, at)
            yield key >> 3, data[at:at + size]
            at += size
        elif key & 7 == 0:
            value, at = read_varint(data, at)
            yield key >> 3, value
        else:
            raise ValueError(f"読めない形式です: {key & 7}")


def chunk(number, data):
    return varint(number << 3 | 2) + varint(len(data)) + data


def glyphs(data):
    """文字コード → 字形のデータ"""
    found = {}
    for number, stack in fields(data):
        for part, value in fields(stack) if number == 1 else ():
            if part == 3:
                found[dict(fields(value))[1]] = value
    return found


def needed():
    text = (PUBLIC / "data.js").read_text(encoding="utf-8")
    stations = re.findall(r'"id":\s*"[^"]+",\s*"name":\s*"([^"]+)"', text)
    return sorted({ord(c) for name in stations + re.findall(r'"dest":\s*"([^"]+)"', text) for c in name})


def main():
    codes = needed()
    if "--check" in sys.argv[1:]:
        found = glyphs(OUTPUT.read_bytes())
    else:
        source = Path(sys.argv[1])
        found = {}
        for start in sorted({code // 256 * 256 for code in codes}):
            found |= glyphs((source / f"{start}-{start + 255}.pbf").read_bytes())
    missing = "".join(chr(code) for code in codes if code not in found)
    if missing:
        sys.exit(f"字形がありません: {missing}")
    if "--check" in sys.argv[1:]:
        print("足りない文字はありません")
        return
    stack = chunk(1, b"labels") + chunk(2, b"0-65535") + b"".join(chunk(3, found[code]) for code in codes)
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(chunk(1, stack))
    print(f"{len(codes)}文字 {OUTPUT.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
