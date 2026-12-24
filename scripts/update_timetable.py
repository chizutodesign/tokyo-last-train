#!/usr/bin/env python3
"""公式の時刻表と public/data.js の終電を照合し、必要なら書き換える（平日ダイヤ）。

    python3 scripts/update_timetable.py           # 差分の表示だけ
    python3 scripts/update_timetable.py --write   # data.js を更新

対象: JR東日本（公式サイト）と都営（ODPTのGTFS、APIキー不要）。
行き先は data.js に載っているものだけを照合し、増減はさせない。
"""
import argparse
import collections
import csv
import io
import re
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "public" / "data.js"
JR = "https://timetables.jreast.co.jp/"
TOEI_GTFS = "https://api-public.odpt.org/api/v4/files/Toei/data/Toei-Train-GTFS.zip"

# (駅ID, 路線名): (JRの駅コード, [(路線名の一部, 方面の一部)], 発車駅が別のときの駅名)
JR_LINES = {
    ("shinjuku", "ＪＲ中央・総武線"): ("0866", [("各駅停車", "三鷹")], None),
    ("shinjuku", "ＪＲ中央線"): ("0866", [("中央線快速", "大月")], None),
    ("harajuku", "東京メトロ千代田線"): ("0571", [("千代田線", "代々木上原")], "明治神宮前"),
    ("osaki", "ＪＲ湘南新宿ライン"): ("0319", [("湘南新宿", "横浜"), ("相鉄線直通", "")], None),
    ("shinagawa", "ＪＲ京浜東北線"): ("0788", [("京浜東北", "蒲田")], None),
    ("shinagawa", "ＪＲ東海道線"): ("0788", [("東海道線", "小田原")], None),
    ("shinagawa", "ＪＲ横須賀線"): ("0788", [("横須賀線", "鎌倉")], None),
    ("tokyo", "ＪＲ京葉線"): ("1039", [("京葉線", "")], None),
    ("tokyo", "ＪＲ総武快速線"): ("1039", [("総武線快速", "")], None),
    ("akihabara", "ＪＲ総武線"): ("0041", [("各駅停車", "千葉")], None),
    ("ueno", "ＪＲ宇都宮線"): ("0204", [("宇都宮線(東北本線)", "")], None),
    ("ueno", "ＪＲ高崎線"): ("0204", [("高崎線", "(下り)")], None),
    ("nippori", "ＪＲ常磐線快速"): ("1184", [("常磐線快速", "松戸")], None),
    ("nippori", "ＪＲ常磐線"): ("1184", [("常磐線快速", "松戸")], None),
    ("nishinippori", "東京メトロ千代田線"): ("0571", [("千代田線", "松戸")], "西日暮里"),
    ("tabata", "ＪＲ京浜東北線"): ("0972", [("京浜東北", "南浦和")], None),
    ("ikebukuro", "ＪＲ埼京線"): ("0108", [("埼京線", "大宮")], None),
    ("ikebukuro", "ＪＲ湘南新宿ライン"): ("0108", [("湘南新宿", "高崎")], None),
    ("nakano", "ＪＲ中央・総武線"): ("1104", [("各駅停車", "三鷹")], None),
    ("nakano", "ＪＲ中央線"): ("1104", [("中央線快速", "大月")], None),
    ("kinshicho", "ＪＲ総武線"): ("0609", [("各駅停車", "千葉")], None),
    ("kinshicho", "ＪＲ総武快速線"): ("0609", [("総武線快速", "千葉")], None),
    ("akanabe", "ＪＲ埼京線"): ("0034", [("埼京線", "大宮")], None),
    ("akanabe", "ＪＲ京浜東北線"): ("0034", [("京浜東北", "大宮")], None),
    ("akanabe", "ＪＲ高崎線"): ("0034", [("高崎線", "(下り)")], None),
    ("akanabe", "ＪＲ宇都宮線"): ("0034", [("宇都宮線(東北本線)", "")], None),
    ("kitasenju", "東京メトロ千代田線（ＪＲ常磐線各駅停車）"): ("0571", [("千代田線", "松戸")], None),
    ("kitasenju", "ＪＲ常磐線快速"): ("0571", [("常磐線快速", "松戸")], None),
    ("kitasenju", "ＪＲ常磐線"): ("0571", [("常磐線快速", "松戸")], None),
    ("yokohama", "ＪＲ東海道線"): ("1638", [("東海道線", "小田原")], None),
    ("yokohama", "ＪＲ湘南新宿ライン"): ("1638", [("湘南新宿", "大船")], None),
    ("yokohama", "ＪＲ横須賀線"): ("1638", [("横須賀線", "鎌倉")], None),
    ("yokohama", "ＪＲ京浜東北線"): ("1638", [("京浜東北", "大船")], None),
}

# (駅ID, 路線名): (GTFSの路線名, 発車駅名)
TOEI_LINES = {
    ("shinjuku", "都営大江戸線"): ("大江戸線", "新宿"),
    ("gotanda", "都営浅草線"): ("浅草線", "五反田"),
    ("akihabara", "都営新宿線"): ("新宿線", "岩本町"),
    ("nishinippori", "日暮里・舎人ライナー"): ("日暮里・舎人ライナー", "西日暮里"),
    ("sugamo", "都営三田線"): ("三田線", "巣鴨"),
}


def to_min(text):
    h, m = map(int, text.split(":")[:2])
    return (h + 24 if h < 4 else h) * 60 + m


def to_str(minutes):
    return f"{minutes // 60}:{minutes % 60:02d}"


@lru_cache(maxsize=None)
def fetch(url):
    with urllib.request.urlopen(url, timeout=60) as res:
        body = res.read()
    time.sleep(0.1)
    return body


def jr_page(path):
    return fetch(JR + path).decode("utf-8", "replace")


@lru_cache(maxsize=None)
def jr_train(path):
    """列車ページの [(駅名, [(時刻, 発着)])]"""
    stops = []
    for row in re.findall(r'<tr class="time">(.*?)</tr>', jr_page(path), re.S):
        name = re.search(r'list\d+\.html">([^<]*)|<th class="time">\s*([^<\s]+)', row)
        times = re.findall(r"(\d+:\d+)\s*(発|着)", row)
        if name and times:
            stops.append((name[1] or name[2], [(to_min(t), kind) for t, kind in times]))
    return stops


def jr_last(code, wanted, board_at, dests):
    index = jr_page(f"timetable/list{code}.html")
    rows = re.findall(
        r'<tr>\s*<th>([^<]*)</th>\s*<td>([^<]*)</td>\s*<td class="weekday"><a href="\.\./([^"]*)"',
        index,
    )
    found = {}
    for line_part, dir_part in wanted:
        paths = [p for line, direction, p in rows if line_part in line and dir_part in direction]
        if len(paths) != 1:
            raise SystemExit(f"JRの時刻表を特定できません: {code} {line_part} {dir_part} → {len(paths)}件")
        page = jr_page(paths[0])
        base = paths[0].split("/")[0]
        trains = []
        for hour, body in re.findall(r'<tr id="time_(\d+)">(.*?)</tr>', page, re.S):
            for href, minute in re.findall(r'\.\./\.\./(train/\d+/\d+\.html).*?class="minute">(\d+)', body, re.S):
                trains.append((to_min(f"{hour}:{minute}"), f"{base}/{href}"))
        for dep, path in sorted(trains, reverse=True):
            if dep < 22 * 60 + 30 or all(d in found for d in dests):
                break
            stops = jr_train(path)
            dest, times = stops[-1]
            if dest not in dests or dest in found:
                continue
            if board_at:
                dep = next((t for name, ts in stops if name == board_at for t, k in ts if k == "発"), None)
                if dep is None:
                    continue
            found[dest] = (dep, times[-1][0])
    return found


@lru_cache(maxsize=None)
def load_gtfs(url):
    archive = zipfile.ZipFile(io.BytesIO(fetch(url)))

    def read(name):
        return list(csv.DictReader(io.TextIOWrapper(archive.open(name + ".txt"), "utf-8-sig")))

    stops = {r["stop_id"]: r["stop_name"] for r in read("stops")}
    routes = {r["route_id"]: r["route_long_name"] or r["route_short_name"] for r in read("routes")}
    weekday = {r["service_id"] for r in read("calendar") if r["monday"] == "1"}
    trips = {r["trip_id"]: routes[r["route_id"]] for r in read("trips") if r["service_id"] in weekday}
    times = collections.defaultdict(list)
    for r in read("stop_times"):
        # 時刻が両方空の行は通過駅
        if r["trip_id"] in trips and (r["arrival_time"] or r["departure_time"]):
            times[r["trip_id"]].append(r)
    result = collections.defaultdict(list)
    for trip, rows in times.items():
        rows.sort(key=lambda r: int(r["stop_sequence"]))
        result[trips[trip]].append(
            [
                (
                    stops[r["stop_id"]],
                    to_min(r["arrival_time"] or r["departure_time"]),
                    to_min(r["departure_time"] or r["arrival_time"]),
                )
                for r in rows
            ]
        )
    return result


def gtfs_last(url, route, origin, dests):
    found = {}
    for trip in load_gtfs(url)[route]:
        dest, arr, _ = trip[-1]
        for name, _, dep in trip[:-1]:
            if name == origin and dest in dests and dep > found.get(dest, (0,))[0]:
                found[dest] = (dep, arr)
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--write", action="store_true", help="data.js を書き換える")
    args = parser.parse_args()

    lines = DATA.read_text(encoding="utf-8").split("\n")
    # data.js を行単位で読み、書式を保ったまま時刻だけ差し替える
    station = line = None
    targets = collections.defaultdict(dict)
    for i, text in enumerate(lines):
        if m := re.search(r'"id":\s*"([^"]+)"', text):
            station = m[1]
        elif m := re.search(r'"name":\s*"([^"]+)"', text):
            line = m[1]
        elif m := re.search(r'"dest":\s*"([^"]+)"', text):
            targets[(station, line)][m[1]] = i

    def find(key):
        dests = tuple(targets.get(key, ()))
        if not dests:
            return {}
        if key in JR_LINES:
            return jr_last(*JR_LINES[key], dests)
        return gtfs_last(TOEI_GTFS, *TOEI_LINES[key], dests)

    keys = [*JR_LINES, *TOEI_LINES]
    load_gtfs(TOEI_GTFS)
    with ThreadPoolExecutor(4) as pool:
        results = dict(zip(keys, pool.map(find, keys)))

    changed = same = 0
    problems = []
    for key, found in results.items():
        if key not in targets:
            problems.append(f"{key}: data.js にありません")
            continue
        dests = targets[key]
        for dest, i in dests.items():
            if dest not in found:
                problems.append(f"{key} {dest}行き: 公式の時刻表に見つかりません")
                continue
            new = tuple(map(to_str, found[dest]))
            old = tuple(re.search(rf'"{k}":\s*"([^"]+)"', lines[i])[1] for k in ("dep", "arr"))
            if new == old:
                same += 1
                continue
            changed += 1
            print(f"{key[0]} {key[1]} {dest}行き: {old[0]}→{old[1]} を {new[0]}→{new[1]} に")
            for field, value in zip(("dep", "arr"), new):
                lines[i] = re.sub(rf'("{field}":\s*)"[^"]+"', rf'\g<1>"{value}"', lines[i])

    print(f"\n一致 {same}件 / 変更 {changed}件 / 要確認 {len(problems)}件")
    for p in problems:
        print("  要確認:", p)
    if args.write and changed:
        DATA.write_text("\n".join(lines), encoding="utf-8")
        print(f"{DATA} を更新しました")


if __name__ == "__main__":
    main()
