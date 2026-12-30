"""HTMLが読み込むJS・CSS・アイコン・フォントのURLに、中身から作った版の番号（?v=…）を付ける。

maps.chizutodesign.com のルーターは、HTMLを5分、JSやCSSを1時間キャッシュする。
番号がないと、更新の直後に新しいHTMLと古いJSが混ざることがある。

使い方: public/ のファイルを変えたら、コミットの前に実行する
  python3 scripts/stamp.py          番号を付け直す
  python3 scripts/stamp.py --check  付け忘れがないか調べる（書き換えない）
"""
import hashlib
import re
import sys
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"
# 自分のファイルだけが対象（https:// で始まるものは除く）
ASSET = re.compile(r'(?<=")((?![a-z]+:)[\w./-]+\.(?:js|css|svg|png|pbf))(?:\?v=\w+)?(?=")')


def stamp(match):
    path = match[1]
    return f"{path}?v={hashlib.sha256((PUBLIC / path).read_bytes()).hexdigest()[:8]}"


def main():
    check = "--check" in sys.argv[1:]
    old = []
    for page in sorted(PUBLIC.glob("*.html")):
        html = page.read_text(encoding="utf-8")
        stamped = ASSET.sub(stamp, html)
        if stamped != html:
            old.append(page.name)
            if not check:
                page.write_text(stamped, encoding="utf-8")
    if check and old:
        sys.exit(f"版の番号が古いままです: {', '.join(old)}（python3 scripts/stamp.py を実行してください）")
    print(f"書き換え: {', '.join(old)}" if old else "変更なし")


if __name__ == "__main__":
    main()
