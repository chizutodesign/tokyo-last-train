#!/usr/bin/env python3
"""地図モードの経路データ public/routes.js を作る。

    python3 scripts/build_routes.py N02-25_GML/UTF-8

引数は、国土数値情報「鉄道データ」（N02、CC BY 4.0）を展開した GeoJSON のフォルダ。
https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html

data.js の終電ごとに、発車駅から行き先までを線路に沿ってたどる。
路線や行き先を data.js に足したら、LINES にも足して実行し直す。
標準ライブラリのみ。
"""
import argparse
import collections
import heapq
import json
import math
import re
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / "public"

JR, METRO, TOEI = "東日本旅客鉄道", "東京地下鉄", "東京都"
TOBU, TOKYU, SOTETSU = "東武鉄道", "東急電鉄", "相模鉄道"
TOKAIDO = [(JR, "東海道線"), (JR, "横須賀線"), (JR, "根岸線"), (JR, "山手線")]
TOHOKU = [(JR, "東北線"), (JR, "高崎線"), (JR, "山手線"), (JR, "赤羽線")]
CHUO = [(JR, "中央線")]
SOBU = [(JR, "総武線")]
JOBAN = [(JR, "常磐線"), (JR, "東北線")]
CHIYODA = [(METRO, "9号線千代田線"), (JR, "常磐線")]
TX = [("首都圏新都市鉄道", "常磐新線")]
SHINAGAWA_VIA_KOSUGI = ["西大井", "新川崎"]

# (駅ID, 路線名): (使う線路, 途中で必ず通る駅, 発車駅が別のときの駅名)
LINES = {
    ("shinjuku", "ＪＲ中央・総武線"): (CHUO, [], None),
    ("shinjuku", "ＪＲ中央線"): (CHUO, [], None),
    ("shinjuku", "東京メトロ丸ノ内線"): ([(METRO, "4号線丸ノ内線")], [], None),
    ("shinjuku", "都営大江戸線"): ([(TOEI, "12号線大江戸線")], [], None),
    ("shinjuku", "京王新線"): ([("京王電鉄", "京王線")], ["幡ヶ谷"], None),
    ("shinjuku", "京王本線"): ([("京王電鉄", "京王線")], [], None),
    ("shinjuku", "小田急小田原線"): ([("小田急電鉄", "小田原線")], [], None),
    ("harajuku", "東京メトロ千代田線"): (CHIYODA, [], "明治神宮前"),
    ("shibuya", "京王井の頭線"): ([("京王電鉄", "井の頭線")], [], None),
    ("shibuya", "東急田園都市線"): ([(TOKYU, "田園都市線")], [], None),
    ("shibuya", "東急東横線・みなとみらい線"): (
        [(TOKYU, "東横線"), ("横浜高速鉄道", "みなとみらい21線")], [], None),
    ("ebisu", "東京メトロ日比谷線"): ([(METRO, "2号線日比谷線")], [], None),
    ("meguro", "東急目黒線"): ([(TOKYU, "目黒線"), (TOKYU, "東横線")], [], None),
    ("gotanda", "東急池上線"): ([(TOKYU, "池上線")], [], None),
    ("gotanda", "都営浅草線"): ([(TOEI, "1号線浅草線")], [], None),
    ("osaki", "ＪＲ湘南新宿ライン"): (
        TOKAIDO + [(SOTETSU, "相鉄新横浜線"), (SOTETSU, "相鉄本線")], SHINAGAWA_VIA_KOSUGI, None),
    ("osaki", "りんかい線"): ([("東京臨海高速鉄道", "臨海副都心線")], [], None),
    ("shinagawa", "ＪＲ京浜東北線"): (TOKAIDO, ["大井町"], None),
    ("shinagawa", "ＪＲ東海道線"): (TOKAIDO, ["川崎"], None),
    ("shinagawa", "ＪＲ横須賀線"): (TOKAIDO, SHINAGAWA_VIA_KOSUGI, None),
    ("shinagawa", "京急本線"): ([("京浜急行電鉄", "本線"), ("京浜急行電鉄", "久里浜線")], [], None),
    ("hamamatsucho", "東京モノレール"): ([("東京モノレール", "東京モノレール羽田空港線")], [], "モノレール浜松町"),
    ("shimbashi", "ゆりかもめ"): ([("ゆりかもめ", "東京臨海新交通臨海線")], [], None),
    ("yurakucho", "東京メトロ有楽町線"): ([(METRO, "8号線有楽町線")], [], None),
    ("tokyo", "ＪＲ京葉線"): ([(JR, "京葉線")], [], None),
    ("tokyo", "ＪＲ総武快速線"): (SOBU, [], None),
    ("tokyo", "東京メトロ東西線"): ([(METRO, "5号線東西線"), ("東葉高速鉄道", "東葉高速線")], [], "大手町"),
    ("akihabara", "都営新宿線"): ([(TOEI, "10号線新宿線")], [], "岩本町"),
    ("akihabara", "ＪＲ総武線"): (SOBU, [], None),
    ("akihabara", "つくばエクスプレス"): (TX, [], None),
    ("ueno", "東京メトロ銀座線"): ([(METRO, "3号線銀座線")], [], None),
    ("ueno", "東京メトロ日比谷線"): ([(METRO, "2号線日比谷線"), (TOBU, "伊勢崎線")], [], None),
    ("ueno", "ＪＲ宇都宮線"): (TOHOKU, ["尾久", "浦和"], None),
    ("ueno", "ＪＲ高崎線"): (TOHOKU, ["尾久", "浦和"], None),
    ("nippori", "京成本線"): ([("京成電鉄", "本線")], [], None),
    ("nippori", "ＪＲ常磐線快速"): (JOBAN, [], None),
    ("nippori", "ＪＲ常磐線"): (JOBAN, [], None),
    ("nishinippori", "東京メトロ千代田線"): (CHIYODA, [], None),
    ("nishinippori", "日暮里・舎人ライナー"): ([(TOEI, "日暮里・舎人ライナー")], [], None),
    ("tabata", "ＪＲ京浜東北線"): (TOHOKU, ["王子", "川口"], None),
    ("komagome", "東京メトロ南北線"): ([(METRO, "7号線南北線"), ("埼玉高速鉄道", "埼玉高速鉄道線")], [], None),
    ("sugamo", "都営三田線"): ([(TOEI, "6号線三田線")], [], None),
    ("ikebukuro", "ＪＲ埼京線"): (TOHOKU, ["十条", "武蔵浦和"], None),
    ("ikebukuro", "ＪＲ湘南新宿ライン"): (TOHOKU, ["駒込", "王子", "浦和"], None),
    ("ikebukuro", "東武東上線"): ([(TOBU, "東上本線")], [], None),
    ("ikebukuro", "西武池袋線"): ([("西武鉄道", "池袋線")], [], None),
    ("ikebukuro", "東京メトロ有楽町線"): ([(METRO, "8号線有楽町線")], [], None),
    ("ikebukuro", "東京メトロ副都心線"): ([(METRO, "13号線副都心線"), (METRO, "8号線有楽町線")], [], None),
    ("takadanobaba", "西武新宿線"): ([("西武鉄道", "新宿線")], [], None),
    ("takadanobaba", "東京メトロ東西線"): ([(METRO, "5号線東西線")], [], None),
    ("nakano", "ＪＲ中央・総武線"): (CHUO, [], None),
    ("nakano", "ＪＲ中央線"): (CHUO, [], None),
    ("kinshicho", "ＪＲ総武線"): (SOBU, [], None),
    ("kinshicho", "ＪＲ総武快速線"): (SOBU, [], None),
    ("kinshicho", "東京メトロ半蔵門線"): (
        [(METRO, "11号線半蔵門線"), (TOBU, "伊勢崎線"), (TOBU, "日光線")], [], None),
    ("akabane", "ＪＲ埼京線"): (TOHOKU, ["武蔵浦和"], None),
    ("akabane", "ＪＲ京浜東北線"): (TOHOKU, ["川口"], None),
    ("akabane", "ＪＲ高崎線"): (TOHOKU, ["浦和"], None),
    ("akabane", "ＪＲ宇都宮線"): (TOHOKU, ["浦和"], None),
    ("kitasenju", "東武伊勢崎線"): ([(TOBU, "伊勢崎線"), (TOBU, "日光線")], [], None),
    ("kitasenju", "つくばエクスプレス"): (TX, [], None),
    ("kitasenju", "東京メトロ千代田線（ＪＲ常磐線各駅停車）"): (CHIYODA, [], None),
    ("kitasenju", "ＪＲ常磐線快速"): (JOBAN, [], None),
    ("kitasenju", "ＪＲ常磐線"): (JOBAN, [], None),
    ("yokohama", "横浜市営地下鉄ブルーライン（湘南台方面）"): ([("横浜市", "1号線"), ("横浜市", "3号線")], [], None),
    ("yokohama", "横浜市営地下鉄ブルーライン（あざみ野方面）"): ([("横浜市", "3号線")], [], None),
    ("yokohama", "相鉄本線"): ([(SOTETSU, "相鉄本線"), (SOTETSU, "相鉄いずみ野線")], [], None),
    ("yokohama", "ＪＲ東海道線"): (TOKAIDO, ["戸塚"], None),
    ("yokohama", "ＪＲ湘南新宿ライン"): (TOKAIDO, ["戸塚"], None),
    ("yokohama", "ＪＲ横須賀線"): (TOKAIDO, ["戸塚"], None),
    ("yokohama", "ＪＲ京浜東北線"): (TOKAIDO, ["桜木町"], None),
    ("yokohama", "みなとみらい線"): ([("横浜高速鉄道", "みなとみらい21線")], [], None),
}

# 並べて描くとき、同じ線路を共有する列車を1本の線として扱うための呼び名
SAME_TRACK_GROUP = {
    "東京メトロ千代田線（ＪＲ常磐線各駅停車）": "東京メトロ千代田線",
    "ＪＲ高崎線": "ＪＲ宇都宮・高崎線",
    "ＪＲ宇都宮線": "ＪＲ宇都宮・高崎線",
}

GAP = 60          # これより近い線路の端どうしはつながっているとみなす（m）
TRANSFER = 900    # 同じ名前の駅で別の線路へ移れる距離（m）
TOLERANCE = 12    # 線を間引くときの許容誤差（m）
SPIKE_GAP = 250   # とがった部分をつなぐときの間隔（m）
SPIKE_MAX = 1200  # これより長く戻るなら、経路の誤りとみなす（m）
OVERLAP = 90      # 並走とみなす間隔（m）
OVERLAP_MIN = 1500  # この長さ以上並走したら、ずらして描く（m）


def normalize(name):
    return name.translate(str.maketrans("ヶ０１２３４５６７８９", "ケ0123456789"))


def meters(a, b):
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * 111320 * math.cos(lat), (a[1] - b[1]) * 110940)


def cumulative(path):
    total = [0.0]
    for a, b in zip(path, path[1:]):
        total.append(total[-1] + meters(a, b))
    return total


def turn(a, b, c):
    """b で向きが何度変わるか（180 なら引き返し）"""
    k = math.cos(math.radians(b[1]))
    u = ((b[0] - a[0]) * k, b[1] - a[1])
    v = ((c[0] - b[0]) * k, c[1] - b[1])
    size = math.hypot(*u) * math.hypot(*v)
    return math.degrees(math.acos(max(-1, min(1, (u[0] * v[0] + u[1] * v[1]) / size)))) if size else 0


def cut_spikes(path):
    """分岐の先まで行って戻る、とがった部分を短絡する。

    大崎や田端の分岐は、国土数値情報では実際の渡り線がなく、線路の合流点まで行って戻る形になる。
    """
    path = list(path)
    while True:
        i = next((i for i in range(1, len(path) - 1) if turn(*path[i - 1:i + 2]) > 80), None)
        if i is None:
            return path
        lo, hi = i - 1, i + 1
        # 両側へ同じ距離ずつ離れ、線の間隔が SPIKE_GAP に達するところでつなぐ
        while lo > 0 and hi < len(path) - 1 and meters(path[lo], path[hi]) < SPIKE_GAP:
            if meters(path[lo], path[i]) <= meters(path[hi], path[i]):
                lo -= 1
            else:
                hi += 1
            if meters(path[lo], path[i]) > SPIKE_MAX:
                raise SystemExit(f"線路を引き返しています（途中駅の指定を見直してください）: {path[i]}")
        path[lo + 1:hi] = []


def simplify(path):
    """Douglas-Peucker"""
    keep = {0, len(path) - 1}
    stack = [(0, len(path) - 1)]
    while stack:
        i, j = stack.pop()
        a, b = path[i], path[j]
        k = math.cos(math.radians(a[1]))
        dx, dy = (b[0] - a[0]) * k, b[1] - a[1]
        size = dx * dx + dy * dy
        worst, at = 0, None
        for n in range(i + 1, j):
            px, py = (path[n][0] - a[0]) * k, path[n][1] - a[1]
            t = max(0, min(1, (px * dx + py * dy) / size)) if size else 0
            d = math.hypot(px - t * dx, py - t * dy) * 111000
            if d > worst:
                worst, at = d, n
        if worst > TOLERANCE:
            keep.add(at)
            stack += [(i, at), (at, j)]
    return [path[i] for i in sorted(keep)]


class Rail:
    def __init__(self, folder):
        def read(kind):
            path = next(folder.glob(f"*_{kind}.geojson"))
            return json.loads(path.read_text(encoding="utf-8"))["features"]

        self.sections = collections.defaultdict(list)
        self.stations = collections.defaultdict(list)
        for f in read("RailroadSection"):
            p = f["properties"]
            self.sections[(p["N02_004"], p["N02_003"])].append([tuple(c) for c in f["geometry"]["coordinates"]])
        for f in read("Station"):
            p = f["properties"]
            c = f["geometry"]["coordinates"]
            self.stations[(p["N02_004"], p["N02_003"])].append((normalize(p["N02_005"]), tuple(c[len(c) // 2])))
        self.graphs = {}

    def graph(self, lines):
        key = tuple(lines)
        if key in self.graphs:
            return self.graphs[key]
        edges = collections.defaultdict(list)
        ends = []

        def link(a, b, cost):
            edges[a].append((b, cost))
            edges[b].append((a, cost))

        for line in lines:
            if line not in self.sections:
                raise SystemExit(f"線路がありません: {line}")
            for section in self.sections[line]:
                for a, b in zip(section, section[1:]):
                    link(a, b, meters(a, b))
                ends += [section[0], section[-1]]
        ends = sorted(set(ends))
        for i, a in enumerate(ends):
            for b in ends[i + 1:]:
                if b[0] - a[0] > 0.001:
                    break
                if meters(a, b) < GAP:
                    link(a, b, meters(a, b))
        stops = collections.defaultdict(list)
        for line in lines:
            nodes = {c for section in self.sections[line] for c in section}
            for name, at in self.stations[line]:
                near = min(nodes, key=lambda c: meters(c, at))
                if near not in stops[name]:
                    stops[name].append(near)
        for nodes in stops.values():
            for i, a in enumerate(nodes):
                for b in nodes[i + 1:]:
                    if meters(a, b) < TRANSFER:
                        link(a, b, meters(a, b) * 3 + 200)  # 線路がつながっていれば、そちらを優先
        self.graphs[key] = edges, stops
        return self.graphs[key]

    def route(self, lines, names):
        edges, stops = self.graph(lines)
        for name in names:
            if not stops.get(normalize(name)):
                raise SystemExit(f"駅がありません: {name} {lines}")
        # 途中駅を順にたどる（駅に線路が複数あるときは、全体で最短になるものを選ぶ）
        layer = {n: (0, [n]) for n in stops[normalize(names[0])]}
        for name in names[1:]:
            goals = set(stops[normalize(name)])
            reached = {}
            for start, (base, path) in layer.items():
                for goal, (cost, part) in self.shortest(edges, start, goals).items():
                    if goal not in reached or base + cost < reached[goal][0]:
                        reached[goal] = (base + cost, path + part[1:])
            if not reached:
                raise SystemExit(f"線路がつながりません: {names} {name}")
            layer = reached
        return min(layer.values())[1]

    @staticmethod
    def shortest(edges, start, goals):
        dist, prev, queue, found = {start: 0}, {}, [(0, start)], {}
        while queue and len(found) < len(goals):
            d, at = heapq.heappop(queue)
            if d > dist[at]:
                continue
            if at in goals and at not in found:
                path = [at]
                while path[-1] != start:
                    path.append(prev[path[-1]])
                found[at] = (d, path[::-1])
            for to, cost in edges[at]:
                if d + cost < dist.get(to, math.inf):
                    dist[to], prev[to] = d + cost, at
                    heapq.heappush(queue, (d + cost, to))
        return found


def read_data():
    """data.js から (駅ID, 駅名, 路線名, [行き先]) を取り出す"""
    result = []
    for text in (PUBLIC / "data.js").read_text(encoding="utf-8").split("\n"):
        if m := re.search(r'"id":\s*"([^"]+)",\s*$', text):
            station = m[1]
            named = False
        elif m := re.search(r'"name":\s*"([^"]+)"', text):
            if not named:
                station_name, named = m[1], True
            else:
                result.append((station, station_name, m[1], []))
        elif m := re.search(r'"dest":\s*"([^"]+)"', text):
            if m[1] not in result[-1][3]:   # 平日と土休日の両方にある
                result[-1][3].append(m[1])
    return result


def sample(path, step=150):
    """並走の判定用に、一定間隔の点へ直す"""
    points = []
    for a, b in zip(path, path[1:]):
        n = max(1, int(meters(a, b) // step))
        points += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return points


def assign_slots(groups):
    """並走する路線どうしが重ならないよう、ずらす位置（0, 1, -1, 2, ...）を決める"""
    cell = 0.0015
    grids = {}
    for name, paths in groups.items():
        points = [p for path in paths for p in sample(path)]
        grid = collections.defaultdict(list)
        for p in points:
            grid[(int(p[0] / cell), int(p[1] / cell))].append(p)
        grids[name] = points, grid

    def overlap(a, b):
        points, grid = grids[a][0], grids[b][1]
        near = 0
        for p in points:
            x, y = int(p[0] / cell), int(p[1] / cell)
            near += any(meters(p, q) < OVERLAP
                        for i in (x - 1, x, x + 1) for j in (y - 1, y, y + 1) for q in grid.get((i, j), ()))
        return near * 150

    names = sorted(groups, key=lambda n: -len(grids[n][0]))
    slots = {}
    for name in names:
        used = {slots[o] for o in slots if overlap(name, o) >= OVERLAP_MIN}
        slots[name] = next(s for s in (0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5) if s not in used)
    return slots


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("n02", type=Path, help="N02 の GeoJSON があるフォルダ")
    rail = Rail(parser.parse_args().n02)

    routes, groups = {}, collections.defaultdict(list)
    for station, station_name, line, dests in read_data():
        tracks, via, origin = LINES[(station, line)]
        paths, ends = [], {}
        found = {}
        for dest in dests:
            stops = via
            if dest == "海老名" and station == "osaki":
                stops = ["西大井", "武蔵小杉", "羽沢横浜国大", "西谷"]
            elif dest == "国府津" and station == "osaki":
                stops = via + ["横浜", "戸塚"]
            elif dest == "大船" and line == "ＪＲ京浜東北線":
                stops = [s for s in via if s != "桜木町"] + ["桜木町", "磯子"]   # 根岸線を通る
            elif dest == "赤羽":
                stops = ["十条"]
            elif dest == "蒲田" or dest == "桜木町":
                stops = []
            try:
                path = cut_spikes(rail.route(tracks, [origin or station_name, *stops, dest]))
            except SystemExit as e:
                raise SystemExit(f"{station_name} {line} {dest}: {e}")
            found[dest] = path
        # 長い経路から順に見て、途中で終わる列車は同じ線の途中までとして持つ
        for dest, path in sorted(found.items(), key=lambda x: -cumulative(x[1])[-1]):
            for i, whole in enumerate(paths):
                if path[-1] in whole and whole[:3] == path[:3]:
                    ends[dest] = (i, cumulative(whole)[whole.index(path[-1])])
                    break
            else:
                paths.append(path)
                ends[dest] = (len(paths) - 1, cumulative(path)[-1])
        totals = [cumulative(p)[-1] for p in paths]
        paths = [simplify(p) for p in paths]
        groups[SAME_TRACK_GROUP.get(line, line)] += paths
        routes[f"{station}|{line}"] = {
            "slot": 0,
            "paths": [[[round(x, 5), round(y, 5)] for x, y in p] for p in paths],
            "to": {dest: [i, round(d / totals[i], 4), round(d / 1000, 1)] for dest, (i, d) in ends.items()},
        }

    slots = assign_slots(groups)
    for key, route in routes.items():
        line = key.split("|")[1]
        route["slot"] = slots[SAME_TRACK_GROUP.get(line, line)]

    body = ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}"
                      for k, v in routes.items())
    out = PUBLIC / "routes.js"
    out.write_text("// scripts/build_routes.py が作るファイル。手で編集しない\n"
                   "// 「国土数値情報（鉄道データ）」（国土交通省、CC BY 4.0）を加工して作成\n"
                   f"const ROUTES = {{\n{body}\n}};\n", encoding="utf-8")
    trains = sum(len(r["to"]) for r in routes.values())
    print(f"{out}: {len(routes)}路線 {trains}本 {out.stat().st_size // 1024}KB")
    for key, route in routes.items():
        print(" ", key, "slot", route["slot"], " ".join(f"{d}:{v[2]}km" for d, v in route["to"].items()))


if __name__ == "__main__":
    main()
