#!/usr/bin/env python3
"""公式の時刻表と public/data.js の終電を照合し、必要なら書き換える（平日・土休日ダイヤ）。

    python3 scripts/update_timetable.py           # 差分の表示だけ
    python3 scripts/update_timetable.py --write   # data.js を更新
    python3 scripts/update_timetable.py --odpt DIR   # ODPTのJSONがある路線も照合

対象: JR東日本（公式サイト）と都営（ODPTのGTFS、APIキー不要）。
東京メトロ・つくばエクスプレス・りんかい線・横浜市営地下鉄・ゆりかもめと、
京王・東急・西武・東武・相鉄は、ODPTから
ダウンロードしたJSON（DIR以下の Ginza-Weekday.json と Ginza-SaturdayHoliday.json など）を渡したときだけ照合する。
データに到着時刻がないもの（他社直通と駅時刻表の路線）は、発車時刻だけを比べる。
"""
import argparse
import collections
import csv
import io
import json
import re
import time
import urllib.error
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
    ("akabane", "ＪＲ埼京線"): ("0034", [("埼京線", "大宮")], None),
    ("akabane", "ＪＲ京浜東北線"): ("0034", [("京浜東北", "大宮")], None),
    ("akabane", "ＪＲ高崎線"): ("0034", [("高崎線", "(下り)")], None),
    ("akabane", "ＪＲ宇都宮線"): ("0034", [("宇都宮線(東北本線)", "")], None),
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

# 特急料金が必要な列車は終電に数えない
PAID_TRAINS = {"odpt.TrainType:Seibu.LimitedExpress"}

# data.js の一覧の名前: (JRのページの列, ODPTの曜日, GTFSでその曜日とみなす列)
DAYS = {
    "trains": ("weekday", "Weekday", ("monday",)),
    "holiday": ("holiday", "SaturdayHoliday", ("saturday", "sunday")),
}
DAY_NAMES = {"trains": "平日", "holiday": "土休日"}

TX_DESTS = {"守谷": "MIR.TsukubaExpress.Moriya", "つくば": "MIR.TsukubaExpress.Tsukuba"}

# (駅ID, 路線名): (平日のファイル名, 発車駅, {行き先: ODPTの駅ID})
# 土休日は、ファイル名の Weekday を SaturdayHoliday に読み替える（Station- などは平日と同じファイル）
ODPT_LINES = {
    ("shinjuku", "東京メトロ丸ノ内線"): ("Marunouchi-Weekday", "Shinjuku", {
        "中野坂上": "TokyoMetro.Marunouchi.NakanoSakaue", "荻窪": "TokyoMetro.Marunouchi.Ogikubo"}),
    ("ebisu", "東京メトロ日比谷線"): ("Hibiya-Weekday", "Ebisu", {"中目黒": "TokyoMetro.Hibiya.NakaMeguro"}),
    ("yurakucho", "東京メトロ有楽町線"): ("Yurakucho-Weekday", "Yurakucho", {"新木場": "TokyoMetro.Yurakucho.ShinKiba"}),
    ("tokyo", "東京メトロ東西線"): ("Tozai-Weekday", "Otemachi", {
        "妙典": "TokyoMetro.Tozai.Myoden", "東葉勝田台": "ToyoRapid.ToyoRapid.ToyoKatsutadai"}),
    ("ueno", "東京メトロ銀座線"): ("Ginza-Weekday", "Ueno", {"浅草": "TokyoMetro.Ginza.Asakusa"}),
    ("ueno", "東京メトロ日比谷線"): ("Hibiya-Weekday", "Ueno", {
        "竹ノ塚": "Tobu.TobuSkytree.Takenotsuka", "北春日部": "Tobu.TobuSkytree.KitaKasukabe"}),
    ("komagome", "東京メトロ南北線"): ("Namboku-Weekday", "Komagome", {
        "赤羽岩淵": "TokyoMetro.Namboku.AkabaneIwabuchi",
        "鳩ケ谷": "SaitamaRailway.SaitamaRailway.Hatogaya", "浦和美園": "SaitamaRailway.SaitamaRailway.UrawaMisono"}),
    ("ikebukuro", "東京メトロ有楽町線"): ("Yurakucho-Weekday", "Ikebukuro", {"和光市": "TokyoMetro.Yurakucho.Wakoshi"}),
    ("ikebukuro", "東京メトロ副都心線"): ("Fukutoshin-Weekday", "Ikebukuro", {"和光市": "TokyoMetro.Fukutoshin.Wakoshi"}),
    ("takadanobaba", "東京メトロ東西線"): ("Tozai-Weekday", "Takadanobaba", {"中野": "TokyoMetro.Tozai.Nakano"}),
    ("kinshicho", "東京メトロ半蔵門線"): ("Hanzomon-Weekday", "Kinshicho", {
        "押上": "TokyoMetro.Hanzomon.Oshiage", "北越谷": "Tobu.TobuSkytree.KitaKoshigaya",
        "南栗橋": "Tobu.Nikko.MinamiKurihashi"}),
    ("osaki", "りんかい線"): ("TWR-Train-Weekday", "Osaki", {
        "東京テレポート": "TWR.Rinkai.TokyoTeleport", "新木場": "TWR.Rinkai.ShinKiba"}),
    ("shimbashi", "ゆりかもめ"): ("Yurikamome-Station", "Shimbashi", {
        "有明": "Yurikamome.Yurikamome.Ariake", "豊洲": "Yurikamome.Yurikamome.Toyosu"}),
    ("akihabara", "つくばエクスプレス"): ("MIR-Train-Weekday", "Akihabara", TX_DESTS),
    ("kitasenju", "つくばエクスプレス"): ("MIR-Train-Weekday", "KitaSenju", TX_DESTS),
    ("yokohama", "横浜市営地下鉄ブルーライン（湘南台方面）"): ("YokohamaBlue-Train-Weekday", "Yokohama", {
        "上永谷": "YokohamaMunicipal.Blue.Kaminagaya", "湘南台": "YokohamaMunicipal.Blue.Shonandai"}),
    ("yokohama", "横浜市営地下鉄ブルーライン（あざみ野方面）"): ("YokohamaBlue-Train-Weekday", "Yokohama", {
        "新羽": "YokohamaMunicipal.Blue.Nippa", "あざみ野": "YokohamaMunicipal.Blue.Azamino"}),
    # ここから下は「公共交通オープンデータチャレンジ2026」限定データ（2027年3月12日まで）。
    # 京王本線の京王八王子行きは、ODPTでは高幡不動で2本の列車に分かれているため対象外
    ("shinjuku", "京王新線"): ("Train-Keio.KeioNew-Weekday", "Shinjuku", {"桜上水": "Keio.Keio.Sakurajosui"}),
    ("shibuya", "京王井の頭線"): ("Train-Keio.Inokashira-Weekday", "Shibuya", {
        "富士見ヶ丘": "Keio.Inokashira.Fujimigaoka", "吉祥寺": "Keio.Inokashira.Kichijoji"}),
    ("shibuya", "東急田園都市線"): ("Station-Tokyu.DenEnToshi", "Shibuya", {
        "鷺沼": "Tokyu.DenEnToshi.Saginuma", "中央林間": "Tokyu.DenEnToshi.ChuoRinkan"}),
    ("shibuya", "東急東横線・みなとみらい線"): ("Station-Tokyu.Toyoko", "Shibuya", {
        "元住吉": "Tokyu.Toyoko.Motosumiyoshi", "元町・中華街": "Minatomirai.Minatomirai.MotomachiChukagai"}),
    ("meguro", "東急目黒線"): ("Station-Tokyu.Meguro", "Meguro", {
        "奥沢": "Tokyu.Meguro.Okusawa", "日吉": "Tokyu.Meguro.Hiyoshi"}),
    ("gotanda", "東急池上線"): ("Station-Tokyu.Ikegami", "Gotanda", {
        "雪が谷大塚": "Tokyu.Ikegami.Yukigayaotsuka", "蒲田": "Tokyu.Ikegami.Kamata"}),
    ("ikebukuro", "東武東上線"): ("Train-Tobu.Tojo-Weekday", "Ikebukuro", {
        "成増": "Tobu.Tojo.Narimasu", "森林公園": "Tobu.Tojo.ShinrinKoen"}),
    ("ikebukuro", "西武池袋線"): ("Station-Seibu.Ikebukuro", "Ikebukuro", {
        "保谷": "Seibu.Ikebukuro.Hoya", "小手指": "Seibu.Ikebukuro.Kotesashi"}),
    ("takadanobaba", "西武新宿線"): ("Station-Seibu.Shinjuku", "Takadanobaba", {
        "上石神井": "Seibu.Shinjuku.KamiShakujii", "新所沢": "Seibu.Shinjuku.ShinTokorozawa",
        "本川越": "Seibu.Shinjuku.HonKawagoe"}),
    ("kitasenju", "東武伊勢崎線"): ("Train-Tobu.TobuSkytree-Weekday", "KitaSenju", {
        "竹ノ塚": "Tobu.TobuSkytree.Takenotsuka", "北春日部": "Tobu.TobuSkytree.KitaKasukabe",
        "南栗橋": "Tobu.Nikko.MinamiKurihashi"}),
    ("yokohama", "相鉄本線"): ("Train-Sotetsu.Main-Weekday", "Yokohama", {
        "かしわ台": "Sotetsu.Main.Kashiwadai", "海老名": "Sotetsu.Main.Ebina",
        "湘南台": "Sotetsu.Izumino.Shonandai"}),
}


def to_min(text):
    h, m = map(int, text.split(":")[:2])
    return (h + 24 if h < 4 else h) * 60 + m


def to_str(minutes):
    return f"{minutes // 60}:{minutes % 60:02d}"


@lru_cache(maxsize=None)
def fetch(url):
    for wait in (2, 5, 10, None):
        try:
            with urllib.request.urlopen(url, timeout=60) as res:
                body = res.read()
            time.sleep(0.1)
            return body
        except urllib.error.HTTPError as e:
            # 5xx は一時的なことが多いので少し待って再試行
            if e.code < 500 or wait is None:
                raise
            time.sleep(wait)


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


def jr_departures(page):
    """駅時刻表の [(時刻, 列車ページ)]。「◆」は特定の日だけの運転なので除く"""
    for hour, body in re.findall(r'<tr id="time_(\d+)">(.*?)</tr>', page, re.S):
        for misc, train in re.findall(r'<div class="timetable_time"[^>]*data-misc="([^"]*)"[^>]*>(.*?)</div>', body, re.S):
            href = re.search(r"\.\./\.\./(train/\d+/\d+\.html)", train)
            minute = re.search(r'class="minute">\D*?(?:<[^>]*>)?(\d+)', train)
            if "◆" not in misc and href and minute:
                yield to_min(f"{hour}:{minute[1]}"), href[1]


def jr_last(code, wanted, board_at, dests, day):
    index = jr_page(f"timetable/list{code}.html")
    rows = []
    for row in re.findall(r"<tr>(.*?)</tr>", index, re.S):
        head = re.search(r"<th>([^<]*)</th>\s*<td>([^<]*)</td>", row)
        link = re.search(rf'<td class="{DAYS[day][0]}"><a href="\.\./([^"]*)"', row)
        if head and link:
            rows.append((head[1], head[2], link[1]))
    found = {}
    for line_part, dir_part in wanted:
        paths = [p for line, direction, p in rows if line_part in line and dir_part in direction]
        if len(paths) != 1:
            raise SystemExit(f"JRの時刻表を特定できません: {code} {line_part} {dir_part} → {len(paths)}件")
        page = jr_page(paths[0])
        base = paths[0].split("/")[0]
        trains = [(dep, f"{base}/{href}") for dep, href in jr_departures(page)]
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
def load_gtfs(url, column):
    archive = zipfile.ZipFile(io.BytesIO(fetch(url)))

    def read(name):
        return list(csv.DictReader(io.TextIOWrapper(archive.open(name + ".txt"), "utf-8-sig")))

    stops = {r["stop_id"]: r["stop_name"] for r in read("stops")}
    routes = {r["route_id"]: r["route_long_name"] or r["route_short_name"] for r in read("routes")}
    services = {r["service_id"] for r in read("calendar") if r[column] == "1"}
    trips = {r["trip_id"]: routes[r["route_id"]] for r in read("trips") if r["service_id"] in services}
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


def gtfs_last(url, route, origin, dests, day):
    # 土曜と日曜で違うときは、早いほうを終電とする
    by_day = [gtfs_last_on(url, route, origin, dests, column) for column in DAYS[day][2]]
    return {d: min(found[d] for found in by_day) for d in dests if all(d in found for found in by_day)}


def gtfs_last_on(url, route, origin, dests, column):
    found = {}
    for trip in load_gtfs(url, column)[route]:
        dest, arr, _ = trip[-1]
        for name, _, dep in trip[:-1]:
            if name == origin and dest in dests and dep > found.get(dest, (0,))[0]:
                found[dest] = (dep, arr)
    return found


def odpt_departures(item, origin, day):
    """列車時刻表・駅時刻表の1件から、originの (発車, 行き先, 到着またはNone) を取り出す"""
    if item["@type"] == "odpt:StationTimetable":
        if item["odpt:station"].endswith("." + origin) and item["odpt:calendar"].endswith(":" + DAYS[day][1]):
            for train in item["odpt:stationTimetableObject"]:
                if train.get("odpt:trainType") in PAID_TRAINS or "odpt:destinationStation" not in train:
                    continue
                yield to_min(train["odpt:departureTime"]), train["odpt:destinationStation"][0], None
        return
    goal = item["odpt:destinationStation"][0]
    stops = item["odpt:trainTimetableObject"]
    arrival = next((to_min(s["odpt:arrivalTime"]) for s in stops
                    if s.get("odpt:arrivalStation") == goal and "odpt:arrivalTime" in s), None)
    for stop in stops:
        if stop.get("odpt:departureStation", "").endswith("." + origin) and "odpt:departureTime" in stop:
            yield to_min(stop["odpt:departureTime"]), goal, arrival


def odpt_last(path, origin, dests, day):
    names = {f"odpt.Station:{station}": name for name, station in dests.items()}
    found = {}
    for item in json.loads(path.read_text(encoding="utf-8-sig")):
        for dep, goal, arrival in odpt_departures(item, origin, day):
            dest = names.get(goal)
            if dest and dep > found.get(dest, (0,))[0]:
                found[dest] = (dep, arrival)
    return found


def odpt_file(name, day):
    return name.replace("-Weekday", "-" + DAYS[day][1])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--write", action="store_true", help="data.js を書き換える")
    parser.add_argument("--odpt", type=Path, metavar="DIR", help="ODPTの時刻表JSONの置き場所")
    args = parser.parse_args()
    # JSONがそろっている路線だけを対象にする
    files = {p.stem: p for p in args.odpt.rglob("*.json")} if args.odpt else {}
    needed = {odpt_file(name, day) for name, *_ in ODPT_LINES.values() for day in DAYS}
    if args.odpt and needed - files.keys():
        print("JSONがないため照合しない:", ", ".join(sorted(needed - files.keys())))

    lines = DATA.read_text(encoding="utf-8").split("\n")
    # data.js を行単位で読み、書式を保ったまま時刻だけ差し替える
    station = line = day = None
    targets = collections.defaultdict(dict)   # (駅ID, 路線名, 一覧の名前): {行き先: 行番号}
    for i, text in enumerate(lines):
        if m := re.search(r'"id":\s*"([^"]+)"', text):
            station = m[1]
        elif m := re.search(r'"name":\s*"([^"]+)"', text):
            line = m[1]
        elif m := re.search(r'"(trains|holiday)":\s*\[', text):
            day = m[1]
        elif m := re.search(r'"dest":\s*"([^"]+)"', text):
            targets[(station, line, day)][m[1]] = i

    def find(key):
        *line_key, day = key
        line_key = tuple(line_key)
        dests = tuple(targets[key])
        if line_key in JR_LINES:
            return jr_last(*JR_LINES[line_key], dests, day)
        if line_key in ODPT_LINES:
            name, origin, stations = ODPT_LINES[line_key]
            return odpt_last(files[odpt_file(name, day)], origin, stations, day)
        return gtfs_last(TOEI_GTFS, *TOEI_LINES[line_key], dests, day)

    known = [*JR_LINES, *TOEI_LINES, *(k for k in ODPT_LINES if args.odpt)]
    keys = [(*key, day) for key in known for day in DAYS
            if key not in ODPT_LINES or odpt_file(ODPT_LINES[key][0], day) in files]
    problems = [f"{key}: data.js にありません" for key in keys if key not in targets]
    keys = [key for key in keys if key in targets]
    for column in ("monday", "saturday", "sunday"):
        load_gtfs(TOEI_GTFS, column)
    with ThreadPoolExecutor(4) as pool:
        results = dict(zip(keys, pool.map(find, keys)))

    changed = same = 0
    for (station, line, day), found in results.items():
        where = f"{station} {line}（{DAY_NAMES[day]}）"
        for dest, i in targets[(station, line, day)].items():
            if dest not in found:
                problems.append(f"{where} {dest}行き: 公式の時刻表に見つかりません")
                continue
            old = tuple(re.search(rf'"{k}":\s*"([^"]+)"', lines[i])[1] for k in ("dep", "arr"))
            dep, arr = found[dest]
            new = (to_str(dep), old[1] if arr is None else to_str(arr))
            if arr is None and new[0] != old[0]:
                problems.append(f"{where} {dest}行き: 発車が変わったため、到着時刻を確認してください")
            if new == old:
                same += 1
                continue
            changed += 1
            print(f"{where} {dest}行き: {old[0]}→{old[1]} を {new[0]}→{new[1]} に")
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
