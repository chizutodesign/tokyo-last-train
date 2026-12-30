// 地図モード
// data.js（終電の時刻）と routes.js（経路）を組み合わせ、終電が走る様子を地図に描く。

const TIME_MIN = 23 * 60;
const TIME_MAX = 25 * 60 + 30;
const MINUTES_PER_SECOND = 20;  // 再生の速さ。山手線モードと同じ
const WAIT_MINUTES = 5;         // 発車の何分前から、駅に列車を出すか
const WAIT_FADE = 2.5;          // それが出始めてから、駅の点いっぱいに広がるまで（分）
const TAIL_MINUTES = 3;         // 光の尾の長さ（分）
const GLOW_MINUTES = 10;         // 終点に着いてから、列車が光って消えるまで
const GLOW_RADIUS = [14, 27, 48]; // その光の広がり（px。縮尺ごと）
const GLOW_MINUTES_LIVE = 0.05;  // 同じく LIVE のとき（3秒）
const SHADOW = [[3, 0.15], [2, 0.2], [1, 0.25]];   // 列車の影（広がりpx、濃さ）
const TAIL_STEPS = 12;
const FADE_MINUTES = 2;         // 到着した列車が薄れて消えるまでの時間（分）

const LEVEL = {
  HIDDEN: 0,     // 選んだ駅と関係ない
  DONE: 1,       // 終電がすべて終わった
  RUNNING: 2,    // もう乗れないが、まだ走っている
  AVAILABLE: 3   // まだ乗れる
};

// 駅をまたいで同じ列車になる、名前の違う路線（上流の路線: 下流の路線）
const THROUGH_SERVICE = {
  '東京メトロ日比谷線': '東武伊勢崎線',
  '東京メトロ半蔵門線': '東武伊勢崎線',
  '東京メトロ千代田線': '東京メトロ千代田線（ＪＲ常磐線各駅停車）',
  '東急東横線・みなとみらい線': 'みなとみらい線'
};

const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- 時刻

function toMinutes(text) {
  const [h, m] = text.split(':').map(Number);
  return (h < 4 ? h + 24 : h) * 60 + m;
}

function toClock(minutes) {
  const m = Math.floor(minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- 経路

function kmBetween(a, b) {
  const x = (a[0] - b[0]) * 111.32 * Math.cos((a[1] + b[1]) * Math.PI / 360);
  return Math.hypot(x, (a[1] - b[1]) * 110.94);
}

class Path {
  constructor(coords) {
    this.coords = coords;
    this.at = [0];
    for (let i = 1; i < coords.length; i++) {
      this.at.push(this.at[i - 1] + kmBetween(coords[i - 1], coords[i]));
    }
    this.length = this.at[this.at.length - 1];
    // 画面の位置をすぐ計算できるよう、地図の座標（0〜1）でも持っておく
    this.world = coords.map(c => {
      const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(c);
      return [x, y];
    });
  }

  // km を含む区間の番号（区間 i は coords[i] から coords[i+1]）
  indexAt(km) {
    let lo = 0, hi = this.at.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.at[mid] <= km) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  point(km, coords = this.coords) {
    const i = this.indexAt(km);
    const a = coords[i], b = coords[i + 1];
    const t = Math.max(0, Math.min(1, (km - this.at[i]) / (this.at[i + 1] - this.at[i] || 1)));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  slice(from, to) {
    const middle = this.coords.slice(this.indexAt(from) + 1, this.indexAt(to) + 1);
    return [this.point(from), ...middle, this.point(to)];
  }
}

// ---------------------------------------------------------------- データ

const stations = [];   // { id, name, routes, coord }
const routes = [];     // { station, line, slot, trains }
const trains = [];     // { station, route, path, dest, dep, arr, km, stops, joined }
const segments = [];   // { id, route, trains }  経路を列車の終点ごとに切ったもの
const terminals = [];  // { id, name, coord, trains }

function buildModel() {
  for (const list of [stations, routes, trains, segments, terminals]) list.length = 0;
  for (const s of LOADED_DATA.stations) {
    const station = { id: s.id, name: s.name, onLoop: s.type === 'yamanote', routes: [] };
    for (const line of DayType.linesOf(s)) {
      const shape = ROUTES[`${s.id}|${line.name}`];
      if (!shape) {
        console.warn(`経路がありません: ${s.name} ${line.name}（scripts/build_routes.py を実行してください）`);
        continue;
      }
      const route = { station, line, slot: shape.slot, trains: [] };
      const paths = shape.paths.map(coords => new Path(coords));
      for (const t of line.trains) {
        const to = shape.to[t.dest];
        if (!to) {
          console.warn(`行き先の経路がありません: ${s.name} ${line.name} ${t.dest}`);
          continue;
        }
        const path = paths[to[0]];
        const train = {
          station, route, path,
          dest: t.dest, dep: toMinutes(t.dep), arr: toMinutes(t.arr),
          km: path.length * to[1],
          stops: [],        // 途中駅の [時刻, km]。同じ列車が別の駅にも載っているときに入る
          joined: false     // 上流の駅の列車にまとめたら true
        };
        route.trains.push(train);
        trains.push(train);
      }
      // 遠くまで行く列車が先に終わるので、列車の終点ごとに区切る
      for (const path of paths) {
        const own = route.trains.filter(t => t.path === path);
        let from = 0;
        for (const km of [...new Set(own.map(t => t.km))].sort((a, b) => a - b)) {
          segments.push({
            id: segments.length + 1, route,
            coords: path.slice(from, km),
            trains: own.filter(t => t.km >= km)
          });
          from = km;
        }
      }
      station.routes.push(route);
      routes.push(route);
    }
    if (!station.routes.length) continue;
    const starts = station.routes.map(r => r.trains[0].path.coords[0]);
    station.coord = [0, 1].map(i => starts.reduce((sum, c) => sum + c[i], 0) / starts.length);
    station.trains = station.routes.flatMap(r => r.trains);
    station.index = stations.push(station);
  }
  joinSameTrains();
  for (const t of trains) {
    let terminal = terminals.find(x => x.name === t.dest && kmBetween(x.coord, t.path.point(t.km)) < 1);
    if (!terminal) {
      terminal = { id: terminals.length + 1, name: t.dest, coord: t.path.point(t.km), trains: [] };
      terminals.push(terminal);
    }
    terminal.trains.push(t);
  }
}

// 新宿と中野の大月行きのように、1本の列車が複数の駅に載っているものをまとめる
function joinSameTrains() {
  for (const t of trains) {
    const upstream = trains.find(u =>
      u !== t && u.dest === t.dest && u.arr === t.arr && u.dep < t.dep && u.km > t.km &&
      (u.route.line.name === t.route.line.name || THROUGH_SERVICE[u.route.line.name] === t.route.line.name));
    if (upstream) {
      t.joined = true;
      upstream.stops.push([t.dep, upstream.km - t.km]);
    }
  }
  for (const t of trains) {
    t.stops = [[t.dep, 0], ...t.stops.sort((a, b) => a[0] - b[0]), [t.arr, t.km]];
  }
}

// その時刻に列車がいる位置（km）。駅の間は一定の速さとみなす
function positionAt(train, minutes) {
  const { stops } = train;
  if (minutes <= stops[0][0]) return 0;
  for (let i = 1; i < stops.length; i++) {
    const [t0, k0] = stops[i - 1];
    const [t1, k1] = stops[i];
    if (minutes < t1) return k0 + (k1 - k0) * (minutes - t0) / (t1 - t0);
  }
  return train.km;
}

// ---------------------------------------------------------------- 地図

const FONT = ['Noto Sans Regular'];
const JAPANESE_NAME = ['coalesce', ['get', 'name:ja'], ['get', 'name']];
const COLORS = { land: '#0a0a0a', water: '#1e232d', road: '#1f1f23', rail: '#2a2a30', border: '#2c2c32' };

function placeLabel(id, classes, minzoom, size, opacity) {
  return {
    id, minzoom, type: 'symbol', source: 'base', 'source-layer': 'place',
    filter: ['match', ['get', 'class'], classes, true, false],
    layout: { 'text-field': JAPANESE_NAME, 'text-font': FONT, 'text-size': size },
    paint: {
      'text-color': '#fff', 'text-opacity': opacity,
      'text-halo-color': COLORS.land, 'text-halo-width': 1.2
    }
  };
}

const BASE_STYLE = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { base: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': COLORS.land } },
    { id: 'water', type: 'fill', source: 'base', 'source-layer': 'water', paint: { 'fill-color': COLORS.water } },
    { id: 'river', type: 'line', source: 'base', 'source-layer': 'waterway', paint: { 'line-color': COLORS.water } },
    {
      id: 'road', type: 'line', source: 'base', 'source-layer': 'transportation', minzoom: 10,
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
      paint: { 'line-color': COLORS.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.4, 14, 4] }
    },
    {
      id: 'road-minor', type: 'line', source: 'base', 'source-layer': 'transportation', minzoom: 12,
      filter: ['match', ['get', 'class'], ['secondary', 'tertiary', 'minor'], true, false],
      paint: { 'line-color': COLORS.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.4, 16, 4] }
    },
    {
      id: 'rail', type: 'line', source: 'base', 'source-layer': 'transportation', minzoom: 11,
      filter: ['match', ['get', 'class'], ['rail', 'transit'], true, false],
      paint: { 'line-color': COLORS.rail, 'line-width': 0.7 }
    },
    {
      id: 'border', type: 'line', source: 'base', 'source-layer': 'boundary',
      filter: ['==', ['get', 'admin_level'], 4],
      paint: { 'line-color': COLORS.border, 'line-width': 0.8, 'line-dasharray': [3, 3] }
    },
    placeLabel('place-town', ['town', 'suburb', 'quarter'], 12, 11, 0.3),
    placeLabel('place-city', ['city'], 10, 12, 0.3)
  ]
};

const map = new maplibregl.Map({
  container: 'map',
  style: BASE_STYLE,
  center: [139.75, 35.72],
  zoom: 9,
  minZoom: 7,
  maxZoom: 15,
  attributionControl: false,
  dragRotate: false,
  pitchWithRotate: false,
  touchPitch: false
});
map.touchZoomRotate.disableRotation();
map.keyboard.disableRotation();
map.addControl(new maplibregl.AttributionControl({ compact: false }), 'bottom-left');

const isSelected = (value, otherwise) => ['case', ['boolean', ['feature-state', 'selected'], false], value, otherwise];
const levelIs = (level, value, otherwise) =>
  ['case', ['==', ['coalesce', ['feature-state', 'level'], 0], level], value, otherwise];
// 並走する路線を、拡大するほど離して並べる
const SLOT_GAP = [1.2, 3, 7];
const OFFSET = ['interpolate', ['linear'], ['zoom'],
  ...[8, 11, 15].flatMap((zoom, i) => [zoom, ['*', ['get', 'slot'], SLOT_GAP[i]]])];
const widthByZoom = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 8, a, 11, b, 15, c];
// widthByZoom と同じ値を、列車を描くときに使う
function sizeAt(zoom, [a, b, c]) {
  if (zoom <= 11) return a + (b - a) * Math.max(0, (zoom - 8) / 3);
  return b + (c - b) * Math.min(1, (zoom - 11) / 4);
}

const collection = features => ({ type: 'FeatureCollection', features });
const feature = (type, coordinates, properties, id) =>
  ({ type: 'Feature', id, properties, geometry: { type, coordinates } });

// 引いた地図では都心が混み合うため、駅名は主要駅と郊外の行き先だけにする。拡大するとすべて出す
const MAJOR_STATIONS = ['東京', '新宿', '横浜', '渋谷', '池袋', '上野', '品川', '北千住', '赤羽'];   // 重なるほど引いた地図では、前のものを残す

// 駅の白い点の半径（px。ズーム8.5・11・15のとき）。引いた地図では、主要駅だけ大きくする
const STATION_SIZE = { major: [2.8, 5.5, 9], minor: [1.7, 5.5, 9] };

// 選んだ駅の輪の半径と、終点の輪の半径・線の太さ（px。ズーム8・11・15のとき）
const SELECTED_RING = [9, 13, 18];
const TERMINAL_RING = [2, 3.2, 5.5];
const TERMINAL_LINE = [1.4, 2, 3];

function stationSize(zoom, station) {
  const [a, b, c] = MAJOR_STATIONS.includes(station.name) ? STATION_SIZE.major : STATION_SIZE.minor;
  if (zoom <= 11) return a + (b - a) * Math.max(0, (zoom - 8.5) / 2.5);
  return b + (c - b) * Math.min(1, (zoom - 11) / 4);
}
// 名前を出し始めるズーム。引いた地図では主要駅と郊外の終点だけにし、駅の間が狭い山手線のほかの駅は最後に出す
const ALL_LABELS_ZOOM = 10;
const LOOP_LABELS_ZOOM = 11;
const labelOrder = station => (MAJOR_STATIONS.includes(station.name) ? MAJOR_STATIONS.indexOf(station.name) : MAJOR_STATIONS.length);
const labelZoom = station => (MAJOR_STATIONS.includes(station.name) ? 0 : station.onLoop ? LOOP_LABELS_ZOOM : ALL_LABELS_ZOOM);
const CENTRAL_AREA = { coord: [139.735, 35.69], km: 12.5 };

function isCentral([lng, lat]) {
  const [x, y] = CENTRAL_AREA.coord;
  return Math.hypot((lng - x) * 90.4, (lat - y) * 111) < CENTRAL_AREA.km;
}

// 駅を選んでいるときは、その駅と行き先の名前だけを出す
function filterLabels() {
  const within = names => ['in', ['get', 'name'], ['literal', names]];
  const filters = {
    'station-label': selected ? within([selected.name]) : ['step', ['zoom'], ['==', ['get', 'from'], 0], ALL_LABELS_ZOOM, ['<=', ['get', 'from'], ALL_LABELS_ZOOM], LOOP_LABELS_ZOOM, true],
    'terminal-label': selected
      ? within(terminals.filter(t => t.trains.some(x => x.station === selected)).map(t => t.name))
      : ['step', ['zoom'], ['!', ['get', 'central']], ALL_LABELS_ZOOM, true]
  };
  placeLabels();
  for (const target of [map, labelMap]) {
    for (const [layer, filter] of Object.entries(filters)) target.setFilter(layer, filter);
    setLabelSides(target);
  }
}

// 駅名は、駅の丸の右・左・上・下のどれかに、丸のすぐそばに置く。
// 向きは、線・ほかの駅の丸・ほかの駅名と重ならないように、縮尺ごとに全部の駅をまとめて決めておく
// （地図に任せると、引いた地図で使った向きが拡大したあとも残り、空いている側に戻らない）
const LABEL_SIDES = {   // 名前を置く向き。同じくらいなら前のもの
  right: { x: 1, y: 0, anchor: 'left' }, left: { x: -1, y: 0, anchor: 'right' },
  top: { x: 0, y: -1, anchor: 'bottom' }, bottom: { x: 0, y: 1, anchor: 'top' }
};
const LABELS = {        // 文字の大きさと、丸の半径（px）
  stations: { text: zoom => 11 + 3 * Math.max(0, Math.min(1, (zoom - 8) / 2)), dot: (zoom, station) => (station === selected ? sizeAt(zoom, SELECTED_RING) + 1 : stationSize(zoom, station)) },   // 選んだ駅は輪のふち
  terminals: { text: () => 11, dot: zoom => sizeAt(zoom, TERMINAL_RING) + sizeAt(zoom, TERMINAL_LINE) / 2 }
};
const LABEL_GAP = 3;    // 丸のふちと文字の間（px）
const LABEL_ZOOMS = [7, 8, 9, 10, 11, 12, 13, 14, 15];   // 文字の置き方は、次の整数の縮尺まで変わらない
const LABEL_COST = { label: 100, station: 400, dot: 80, turn: 10, order: 2 };   // 線に何px重なるのと同じとみなすか

// 駅の丸を原点としたときの、文字の範囲 [左, 上, 右, 下]
function labelBox(side, zoom, place, { text, dot }) {
  const { x, y } = LABEL_SIDES[side];
  const rows = place.name.length > 10 ? 2 : 1;   // 長い名前は折り返して出る
  const height = text(zoom) * rows * 1.1, width = text(zoom) * Math.ceil(place.name.length / rows);
  const near = dot(zoom, place) + LABEL_GAP;
  const left = x ? (x > 0 ? near : -near - width) : -width / 2;
  const top = y ? (y > 0 ? near : -near - height) : -height / 2;
  return [left, top, left + width, top + height];
}

// 線分 a-b のうち、四角の中に入る長さ
function lengthInBox([ax, ay], [bx, by], [left, top, right, bottom]) {
  let from = 0, to = 1;
  for (const [start, move, min, max] of [[ax, bx - ax, left, right], [ay, by - ay, top, bottom]]) {
    if (!move) {
      if (start < min || start > max) return 0;
      continue;
    }
    const t = [(min - start) / move, (max - start) / move];
    from = Math.max(from, Math.min(...t));
    to = Math.min(to, Math.max(...t));
  }
  return to > from ? (to - from) * Math.hypot(bx - ax, by - ay) : 0;
}

function placeLabels() {
  const toWorld = coord => {
    const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(coord);
    return [x * 512, y * 512];
  };
  const names = new Set(stations.map(s => s.name));
  const label = (place, kind, visible, from) => ({ place, kind, visible, from: selected ? 0 : from, at: toWorld(place.coord) });
  const labels = [   // visible でないものも、丸は出ているので避ける
    ...stations.map(s => label(s, LABELS.stations, !selected || s === selected, labelZoom(s))),
    ...terminals.filter(t => (selected ? t.trains.some(x => x.station === selected) : !names.has(t.name)))
      .map(t => label(t, LABELS.terminals, true, isCentral(t.coord) ? ALL_LABELS_ZOOM : 0))
  ];
  for (const place of [...stations, ...terminals]) place.sides = {};

  const lines = new Map();   // 同じ区間を通る列車は1本と数える
  for (const { world } of new Set(trains.filter(t => !selected || t.station === selected).map(t => t.path))) {
    for (let i = 1; i < world.length; i++) {
      const [a, b] = [world[i - 1], world[i]];
      lines.set(`${a} ${b}`, [a[0] * 512, a[1] * 512, b[0] * 512, b[1] * 512]);
    }
  }
  const reach = item => 40 + item.place.name.length * 14;
  const sides = Object.keys(LABEL_SIDES);
  for (const item of labels) item.lines = [...lines.values()];
  // 近くの線だけに、縮尺ごとに絞り込んでおく
  for (const base of LABEL_ZOOMS) {
    for (const item of labels.filter(item => item.visible)) {
      const [x, y] = item.at, far = reach(item) / 2 ** base;
      item.lines = item.lines.filter(([ax, ay, bx, by]) =>
        Math.min(ax, bx) < x + far && Math.max(ax, bx) > x - far && Math.min(ay, by) < y + far && Math.max(ay, by) > y - far);
      (item.near ||= {})[base] = item.lines;
    }
  }

  for (const base of [...LABEL_ZOOMS].reverse()) {
    const shown = labels.filter(item => item.visible && base >= item.from);
    const zooms = [base, base + 0.5, base + 0.95];
    const scales = zooms.map(zoom => 2 ** zoom);
    for (const item of shown) item.boxes = sides.map(side => zooms.map(zoom => labelBox(side, zoom, item.place, item.kind)));
    for (const item of shown) {
      const [x, y] = item.at;
      const close = other => other !== item && Math.hypot(other.at[0] - x, other.at[1] - y) * scales[0] < reach(item) + reach(other);
      const dots = labels.filter(close);
      item.others = shown.filter(close);
      const near = item.near[base].map(([ax, ay, bx, by]) =>
        [[(ax - x) * scales[1], (ay - y) * scales[1]], [(bx - x) * scales[1], (by - y) * scales[1]]]);
      item.cost = sides.map((side, i) => {
        const [left, top, right, bottom] = item.boxes[i][1];
        const wider = [left - 2, top - 2, right + 2, bottom + 2];
        let cost = i * LABEL_COST.order + (item.side !== undefined && item.side !== i ? LABEL_COST.turn : 0);
        for (const [a, b] of near) cost += lengthInBox(a, b, wider);
        for (const other of dots) {
          const hit = zooms.some((zoom, n) => {
            const [l, t, r, b] = item.boxes[i][n];
            const radius = other.kind.dot(zoom, other.place) + LABEL_GAP;   // 近すぎると、どちらの駅の名前かわからない
            const dx = (other.at[0] - x) * scales[n], dy = (other.at[1] - y) * scales[n];
            return dx > l - radius && dx < r + radius && dy > t - radius && dy < b + radius;
          });
          if (hit) cost += LABEL_COST.dot;
        }
        return cost;
      });
    }
    // 2つの駅名の重なり。基準駅どうしは、片方が消えてしまわないように重く見る
    const overlap = (a, i, b, j, from = 0) => zooms.filter((zoom, n) => {
      if (n < from) return false;
      const p = a.boxes[i][n], q = b.boxes[j][n];
      const x = (b.at[0] - a.at[0]) * scales[n], y = (b.at[1] - a.at[1]) * scales[n];
      return p[0] - 4 < q[2] + x && p[2] + 4 > q[0] + x && p[1] - 5 < q[3] + y && p[3] + 5 > q[1] + y;
    }).length * (a.kind === LABELS.stations && b.kind === LABELS.stations ? LABEL_COST.station : LABEL_COST.label);
    const total = (item, i, except) => item.others.reduce((sum, other) =>
      sum + (other !== except && !(other.yields && !item.yields) ? overlap(item, i, other, other.side) : 0), item.cost[i]);
    for (const item of shown) {
      item.side = item.cost.indexOf(Math.min(...item.cost));
      item.yields = false;
    }
    const settle = () => {
      // 1つずつ、ほかの駅名も見て置き直す。変わらなくなるまで繰り返す
      for (let round = 0, moved = true; moved && round < 20; round++) {
        moved = false;
        for (const item of shown) {
          const totals = sides.map((_, i) => total(item, i));
          const best = totals.indexOf(Math.min(...totals));
          if (totals[best] < totals[item.side]) [item.side, moved] = [best, true];
        }
        if (moved) continue;
        // まだ重なっている2つは、同時に動かしてみる
        for (const a of shown) {
          for (const b of a.others) {
            if (a.yields || b.yields || !overlap(a, a.side, b, b.side)) continue;
            const alone = [a, b].map((item, n) => sides.map((_, i) => total(item, i, n ? a : b)));
            const pair = (i, j) => alone[0][i] + alone[1][j] + overlap(a, i, b, j);
            let least = pair(a.side, b.side);
            for (const i of sides.keys()) {
              for (const j of sides.keys()) {
                if (pair(i, j) < least) [least, a.side, b.side, moved] = [pair(i, j), i, j, true];
              }
            }
          }
        }
      }
    };
    settle();
    // 引いた地図で基準駅どうしがどうしても重なるときは、譲れば重なりが減る駅のうち、MAJOR_STATIONS で一番後ろの駅が譲る
    const bases = shown.filter(item => item.kind === LABELS.stations).sort((a, b) => labelOrder(b.place) - labelOrder(a.place));
    const clashes = () => bases.filter((a, n) => !a.yields && bases.slice(n + 1).some(b => !b.yields && overlap(a, a.side, b, b.side, 1)));   // 整数の縮尺ちょうどの重なりは、少し拡大すればなくなるので見逃す
    for (let left = clashes(); left.length; left = clashes()) {
      const giveWay = item => {
        item.yields = true;
        settle();
        return clashes().length < left.length;
      };
      const found = bases.some(item => {
        if (item.yields) return false;
        const before = shown.map(other => other.side);
        if (giveWay(item)) return true;
        item.yields = false;
        shown.forEach((other, n) => { other.side = before[n]; });
        return false;
      });
      if (!found) giveWay(left[0]);
    }
    for (const item of shown) item.place.sides[base] = sides[item.side];
  }
}

// 決めた向きを、地図の式にする
function setLabelSides(target) {
  for (const [layer, list, { text, dot }] of [['station-label', stations, LABELS.stations], ['terminal-label', terminals, LABELS.terminals]]) {
    const byZoom = value => ['step', ['zoom'], value(LABEL_ZOOMS[0]), ...LABEL_ZOOMS.slice(1).flatMap(zoom => [zoom, value(zoom)])];
    const bySide = (zoom, value) => {
      const choices = Object.keys(LABEL_SIDES).filter(side => side !== 'right')
        .map(side => [list.filter(place => place.sides[zoom] === side).map(place => (list === stations ? place.index : place.id)), value(LABEL_SIDES[side])])
        .filter(([ids]) => ids.length);
      return choices.length ? ['match', ['id'], ...choices.flat(), value(LABEL_SIDES.right)] : value(LABEL_SIDES.right);
    };
    const offset = (zoom, { x, y }) => {   // 次の整数の縮尺まで同じ値になるので、間の縮尺の大きさで決める
      const near = (dot(zoom + 0.6, selected || list[0]) + LABEL_GAP) / text(zoom + 0.6);
      return ['literal', [x * near, y * (near - 0.12)]];   // 行の上下の余りの分を詰める
    };
    target.setLayoutProperty(layer, 'text-anchor', byZoom(zoom => bySide(zoom, side => side.anchor)));
    target.setLayoutProperty(layer, 'text-offset', byZoom(zoom => bySide(zoom, side => offset(zoom, side))));
  }
}

const stationData = () => collection(stations.map(s => feature('Point', s.coord, { name: s.name, major: MAJOR_STATIONS.includes(s.name), from: labelZoom(s), order: labelOrder(s) }, s.index)));
const terminalData = () => collection(terminals.map(t => feature('Point', t.coord, { name: t.name, central: isCentral(t.coord), order: -Math.max(...t.trains.map(x => x.km)) }, t.id)));
const segmentData = () => collection(segments.map(s =>
  feature('LineString', s.coords, { color: s.route.line.color, slot: s.route.slot, route: routes.indexOf(s.route) }, s.id)));

function addStationSources(target) {
  target.addSource('stations', { type: 'geojson', data: stationData() });
  target.addSource('terminals', { type: 'geojson', data: terminalData() });
}

function addOverlay() {
  map.addSource('segments', { type: 'geojson', data: segmentData() });
  addStationSources(map);

  const segmentLayer = (id, paint, cap = 'butt') => map.addLayer({
    id, type: 'line', source: 'segments', layout: { 'line-cap': cap, 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-offset': OFFSET, ...paint }
  });
  // もう乗れない区間は、同じ太さのまま薄くする。最後の列車が終点に着いたら消す
  segmentLayer('segment-dim', {
    'line-width': widthByZoom(1.8, 3, 7),
    'line-opacity': levelIs(LEVEL.RUNNING, 0.3, levelIs(LEVEL.HIDDEN, 0.05, 0))
  });
  // まだ乗れる区間
  segmentLayer('segment-glow', {
    'line-width': widthByZoom(5, 9, 18), 'line-blur': widthByZoom(4, 7, 14),
    'line-opacity': levelIs(LEVEL.AVAILABLE, 0.3, 0)
  });
  segmentLayer('segment', {
    'line-width': widthByZoom(1.8, 3, 7),
    'line-opacity': levelIs(LEVEL.AVAILABLE, 1, 0)
  }, 'round');

  // 基準駅
  const radius = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 8.5, a, 11, b, 15, c];   // stationSize() と同じ
  map.addLayer({
    id: 'station-ring', type: 'circle', source: 'stations',
    paint: {
      'circle-radius': widthByZoom(...SELECTED_RING),
      'circle-color': '#ff0055',
      'circle-opacity': isSelected(0.3, 0),
      'circle-stroke-color': '#ff0055',
      'circle-stroke-width': 2,
      'circle-stroke-opacity': isSelected(1, 0)
    }
  });
  map.addLayer({
    id: 'station', type: 'circle', source: 'stations',
    paint: {
      'circle-radius': radius(['case', ['get', 'major'], STATION_SIZE.major[0], STATION_SIZE.minor[0]], ...STATION_SIZE.major.slice(1)),
      'circle-color': levelIs(LEVEL.AVAILABLE, '#fff', isSelected('#fff', '#66666f')),
      'circle-stroke-color': COLORS.land,
      'circle-stroke-width': radius(0.8, 1.5, 1.5),
      'circle-opacity': levelIs(LEVEL.HIDDEN, 0.35, 1),
      'circle-stroke-opacity': levelIs(LEVEL.HIDDEN, 0.35, 1)
    }
  });
  addLabels(map, false);   // 見えないが、市区町村名が駅名と重ならないように場所を取る
}

function addLabels(target, visible) {
  const label = (id, source, extra, paint) => target.addLayer({
    id, source, type: 'symbol', ...extra,
    layout: {
      'text-field': ['get', 'name'], 'text-font': FONT, 'text-padding': 0,
      'text-justify': 'auto',   // 折り返したとき、右に置いた名前は左揃え、左に置いた名前は右揃えにする
      ...extra.layout
    },
    paint: { 'text-halo-color': COLORS.land, 'text-halo-width': 1.8, ...paint, ...(visible ? {} : { 'text-opacity': 0 }) }
  });
  label('terminal-label', 'terminals', { layout: { 'text-size': 11, 'symbol-sort-key': ['get', 'order'] } }, {
    'text-color': '#c9c9d4',
    'text-opacity': levelIs(LEVEL.AVAILABLE, 1, levelIs(LEVEL.RUNNING, 0.4, levelIs(LEVEL.DONE, 0.2, 0)))
  });
  label('station-label', 'stations', { layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 10, 14], 'symbol-sort-key': ['get', 'order'] } }, {
    'text-color': '#fff',
    'text-opacity': isSelected(1, levelIs(LEVEL.AVAILABLE, 1, levelIs(LEVEL.HIDDEN, 0, 0.5)))
  });
}

// ---------------------------------------------------------------- 描画

let now = TIME_MIN;
let selected = null;   // 選んでいる駅
let ready = false;

const isShown = train => (selected ? train.station === selected : !train.joined);

function levelOf(list) {
  const shown = selected ? list.filter(t => t.station === selected) : list;
  if (!shown.length) return LEVEL.HIDDEN;
  if (shown.some(t => now < t.dep)) return LEVEL.AVAILABLE;
  if (shown.some(t => now < t.arr)) return LEVEL.RUNNING;
  return LEVEL.DONE;
}

function setState(source, id, state) {
  map.setFeatureState({ source, id }, state);
  if (source !== 'segments') labelMap.setFeatureState({ source, id }, state);
}

const drawnLevels = new Map();
function setLevel(source, id, level) {
  const key = `${source}/${id}`;
  if (drawnLevels.get(key) === level) return;
  drawnLevels.set(key, level);
  setState(source, id, { level });
}

// 線と駅の明るさ。変わったところだけ地図に伝える
function drawLevels() {
  if (!ready) return;
  for (const s of segments) {
    let level = levelOf(s.trains);
    // 新宿と中野の中央線のように同じ線が重なる所は、薄い線を1本だけにして濃くならないようにする
    if (!selected && level !== LEVEL.AVAILABLE && s.trains.every(t => t.joined)) level = LEVEL.DONE;
    setLevel('segments', s.id, level);
  }
  for (const s of stations) setLevel('stations', s.index, levelOf(s.trains));
  for (const t of terminals) {
    // 中野のように基準駅でもある行き先は、駅名が二重に出ないようにする
    const named = !selected && stations.some(s => s.name === t.name);
    setLevel('terminals', t.id, named ? LEVEL.HIDDEN : levelOf(t.trains));
  }
}

// 走行中の列車は、なめらかに動くよう地図に重ねた canvas に直接描く
const trainCanvas = document.createElement('canvas');
trainCanvas.id = 'trains';
map.getCanvasContainer().append(trainCanvas);
const pen = trainCanvas.getContext('2d');

// 駅名は列車より上に出すため、駅名だけの透明な地図をさらに重ねる
// 駅名のフォントは、使う文字だけを1つのファイルにまとめてある（scripts/build_font.py）。どの範囲を求められても、それを渡す
const labelFont = fetch($('label-font').href).then(response => response.arrayBuffer());
maplibregl.addProtocol('labels', async () => ({ data: await labelFont }));
const labelLayer = document.createElement('div');
labelLayer.id = 'labels';
map.getCanvasContainer().append(labelLayer);
const labelMap = new maplibregl.Map({
  container: labelLayer,
  style: { version: 8, glyphs: 'labels://{fontstack}/{range}', sources: {}, layers: [] },
  center: map.getCenter(),
  zoom: map.getZoom(),
  minZoom: map.getMinZoom(),
  localIdeographFontFamily: false,   // 漢字も端末のフォントではなく、labels.pbf の Noto Sans で描く
  maxZoom: map.getMaxZoom(),
  interactive: false,
  attributionControl: false
});
const labelMapLoaded = new Promise(resolve => labelMap.once('load', resolve));

function followMap() {
  labelMap.jumpTo({ center: map.getCenter(), zoom: map.getZoom() });
  labelMap.redraw();   // 地図とずれないよう、同じコマのうちに描く
}

function resizeTrainCanvas() {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  trainCanvas.width = width * ratio;
  trainCanvas.height = height * ratio;
  trainCanvas.style.width = `${width}px`;
  trainCanvas.style.height = `${height}px`;
}

// もうすぐ発車する列車。駅の白い点の中を、路線の色で塗る。何本かあるときは円グラフのように分ける
function drawWaiting(zoom, center, scale, width, height) {
  for (const station of stations) {
    const waiting = trains
      .filter(t => t.station === station && isShown(t) && now < t.dep && now > t.dep - WAIT_MINUTES)
      .map(t => ({ color: t.route.line.color, share: Math.min(1, (now - (t.dep - WAIT_MINUTES)) / WAIT_FADE) }));
    if (!waiting.length) continue;
    const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(station.coord);
    const at = [(x - center.x) * scale + width / 2, (y - center.y) * scale + height / 2];
    const radius = Math.max(1.8, stationSize(zoom, station) * 0.72) * Math.max(...waiting.map(w => w.share));
    const total = waiting.reduce((sum, w) => sum + w.share, 0);
    let angle = -Math.PI / 2;
    for (const { color, share } of waiting) {
      const end = angle + share / total * Math.PI * 2;
      pen.beginPath();
      if (waiting.length > 1) pen.moveTo(...at);
      pen.arc(...at, radius, angle, end);
      pen.fillStyle = color;
      pen.fill();
      angle = end;
    }
  }
}

function drawTrains() {
  if (!ready) return;
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const zoom = map.getZoom();
  const center = maplibregl.MercatorCoordinate.fromLngLat(map.getCenter());
  const scale = 512 * 2 ** zoom;   // 地図は回転も傾きもしないので、位置は掛け算だけで決まる
  const kmPerPixel = 40075 * Math.cos(map.getCenter().lat * Math.PI / 180) / scale;
  const gap = sizeAt(zoom, SLOT_GAP);
  const tailWidth = sizeAt(zoom, [2.4, 4, 8]);
  const dot = sizeAt(zoom, [3.4, 5, 8]);

  // 線路上の位置を画面の位置にする。前後の向きから、並走する路線のずれも加える
  const place = (path, km, slot) => {
    const p = path.point(km, path.world);
    let x = (p[0] - center.x) * scale + width / 2;
    let y = (p[1] - center.y) * scale + height / 2;
    if (slot) {
      const reach = Math.max(0.05, kmPerPixel * 5);
      const a = path.point(Math.max(0, km - reach), path.world);
      const b = path.point(Math.min(path.length, km + reach), path.world);
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const size = Math.hypot(dx, dy) || 1;
      x -= dy / size * slot * gap;
      y += dx / size * slot * gap;
    }
    return [x, y];
  };

  const ratio = trainCanvas.width / width;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, width, height);
  pen.lineCap = 'butt';   // 丸くすると、つなぎ目が重なって数珠のように見える

  // 行き先の駅。路線の色の輪で示し、乗れなくなったら灰色にする
  pen.lineWidth = sizeAt(zoom, TERMINAL_LINE);
  const ring = sizeAt(zoom, TERMINAL_RING);
  const stops = trains.filter(t => !selected || t.station === selected);
  for (const open of [false, true]) {   // 乗れる駅を上に重ねる
    for (const t of stops) {
      if ((now < t.dep) !== open) continue;
      pen.globalAlpha = now < t.arr ? 1 : 0.5;   // 列車が着いたら、駅名と同じく控えめにする
      pen.beginPath();
      pen.arc(...place(t.path, t.km, t.route.slot), ring, 0, Math.PI * 2);
      pen.fillStyle = COLORS.land;
      pen.fill();
      pen.strokeStyle = open ? t.route.line.color : '#55555c';
      pen.stroke();
    }
  }

  pen.globalAlpha = 1;

  drawWaiting(zoom, center, scale, width, height);

  // 影、軌跡、列車の順に重ねる
  const running = trains
    .filter(t => isShown(t) && now >= t.dep && now < t.arr + FADE_MINUTES)
    .map(t => ({
      t,
      at: place(t.path, positionAt(t, now), t.route.slot),
      fade: Math.min(1, 1 - (now - t.arr) / FADE_MINUTES)
    }));
  pen.fillStyle = '#000';
  for (const { at, fade } of running) {
    for (const [spread, dark] of SHADOW) {
      pen.globalAlpha = fade * dark;
      pen.beginPath();
      pen.arc(...at, dot + spread, 0, Math.PI * 2);
      pen.fill();
    }
  }
  pen.lineWidth = tailWidth;
  for (const { t, at, fade } of running) {
    const { slot, line } = t.route;
    pen.strokeStyle = line.color;
    let from = place(t.path, positionAt(t, now - TAIL_MINUTES), slot);
    for (let i = 1; i <= TAIL_STEPS; i++) {
      const to = i === TAIL_STEPS ? at : place(t.path, positionAt(t, now - TAIL_MINUTES * (1 - i / TAIL_STEPS)), slot);
      pen.globalAlpha = fade * (i / TAIL_STEPS) ** 1.5;
      pen.beginPath();
      pen.moveTo(...from);
      pen.lineTo(...to);
      pen.stroke();
      from = to;
    }
  }
  for (const { t, at, fade } of running) {
    pen.globalAlpha = fade;
    pen.beginPath();
    pen.arc(...at, dot, 0, Math.PI * 2);
    pen.fillStyle = t.route.line.color;
    pen.fill();
  }

  // 終点に着いた列車は、まわりをほのかに照らして（glow.js）、明るくなってから消える
  const glowSize = sizeAt(zoom, GLOW_RADIUS);
  const glowMinutes = live ? GLOW_MINUTES_LIVE : GLOW_MINUTES;
  for (const t of trains) {
    const since = (now - t.arr) / glowMinutes;
    if (!isShown(t) || since < 0 || since >= 1) continue;
    const { color } = t.route.line;
    const at = place(t.path, t.km, t.route.slot);
    Glow.draw(pen, ...at, glowSize, color, since);
    for (const [fill, light] of [[color, (1 - since) ** 0.7], ['#fff', 0.75 * (1 - since) ** 1.5]]) {
      pen.globalAlpha = light;
      pen.fillStyle = fill;
      pen.beginPath();
      pen.arc(...at, dot, 0, Math.PI * 2);
      pen.fill();
    }
  }
  pen.globalAlpha = 1;
}

function drawStatus() {
  if (!live) $('clock').textContent = toClock(now);
  $('time-slider').setAttribute('aria-valuetext', toClock(now));
  const shown = trains.filter(isShown);
  const waiting = shown.filter(t => now < t.dep).length;
  const running = shown.filter(t => now >= t.dep && now < t.arr).length;
  const parts = waiting || running
    ? [`まだ乗れる終電 ${waiting}本`, `走行中 ${running}本`]
    : ['すべての終電が到着しました'];
  $('status').replaceChildren(...parts.map(text => Object.assign(document.createElement('span'), { textContent: text })));
}

function setTime(minutes) {
  const before = now;
  now = Math.max(TIME_MIN, Math.min(TIME_MAX, minutes));
  $('time-slider').value = now;
  drawTrains();
  if (Math.floor(now) !== Math.floor(before)) refresh(playing);   // 時刻表は分単位なので、文字と線の色は1分ごとでよい
}

// 地図の描き直しは重いので、速い再生でも毎秒8回ほどに抑える
let lastLevels = 0;
function refresh(limited = false) {
  const time = performance.now();
  if (!limited || time - lastLevels > 120) {
    lastLevels = time;
    drawLevels();
  }
  drawStatus();
  updatePanelStates();
}

// ---------------------------------------------------------------- 情報パネル

let panelRows = [];   // { row, train }

function trainState(train) {
  if (now < train.dep) return ['', `あと${Math.ceil(train.dep - now)}分`];
  if (now < train.arr) return ['running', '走行中'];
  return ['ended', '終了'];
}

function updatePanelStates() {
  for (const { row, train } of panelRows) {
    const [className, text] = trainState(train);
    row.className = `train-item ${className}`;
    row.querySelector('.state').textContent = text;
  }
}

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

const FADE_LENGTH = 48;   // 一覧の端をぼかす幅（px）

// 残りが短くなるほどぼかしを狭くし、端まで送ったら消す
function updateListFade() {
  const list = $('train-list');
  const below = list.scrollHeight - list.clientHeight - list.scrollTop;
  const fade = rest => `${Math.max(0, Math.min(FADE_LENGTH, rest))}px`;
  list.style.setProperty('--fade-top', fade(list.scrollTop));
  list.style.setProperty('--fade-bottom', fade(below < 1 ? 0 : below));
}

function showPanel(title, list, withStation) {
  $('panel-title').textContent = title;
  const body = $('train-list');
  body.replaceChildren();
  panelRows = [];
  for (const route of list) {
    const heading = element('h4');
    heading.style.borderColor = route.line.color;
    const icon = element('img', 'line-icon');
    icon.src = BASE + route.line.icon_file;
    icon.alt = '';
    heading.append(icon, withStation ? `${route.station.name}から` : route.line.name);
    body.append(heading);
    for (const train of [...route.trains].sort((a, b) => a.dep - b.dep)) {
      const row = element('div');
      row.append(
        element('span', 'time', toClock(train.dep)),
        element('span', 'dest', train.dest),
        element('span', 'arrive', `${toClock(train.arr)}着`),
        element('span', 'state'));
      body.append(row);
      panelRows.push({ row, train });
    }
  }
  updatePanelStates();
  $('train-info').classList.remove('hidden');
  body.scrollTop = 0;
  updateListFade();
}

function closePanel() {
  $('train-info').classList.add('hidden');
  panelRows = [];
  if (selected) selectStation(null);
}

// ---------------------------------------------------------------- 駅の選択

function selectStation(station) {
  if (ready && selected) setState('stations', selected.index, { selected: false });
  if (ready && station) setState('stations', station.index, { selected: true });
  selected = station;
  if (ready) filterLabels();
  $('station-current').textContent = station ? `${station.name}から` : 'すべての駅から';
  for (const item of $('station-menu').children) {
    item.setAttribute('aria-selected', item.value === (station ? station.id : ''));
  }
  if (station) {
    showPanel(`${station.name}の終電`, station.routes, false);
  } else {
    $('train-info').classList.add('hidden');
    panelRows = [];
  }
  refresh();
  drawTrains();
  fitTo(station && station.trains);
}

// 最初に見せる範囲。宇都宮・高崎まで入れると都心が小さくなりすぎるため、郊外の手前までにする
// 横長の画面は高さで縮尺が決まるので、東の海を減らして西の路線（大月・小田原）まで入れる
const HOME_BOUNDS = {
  wide: [[138.92, 35.33], [140.24, 35.93]],
  tall: [[139.32, 35.31], [140.12, 36.0]]
};

function fitTo(list, animate = true) {
  let bounds = window.innerWidth > window.innerHeight ? HOME_BOUNDS.wide : HOME_BOUNDS.tall;
  if (list) {
    bounds = new maplibregl.LngLatBounds();
    for (const { path } of list) {
      for (const c of path.coords) bounds.extend(c);
    }
  }
  const narrow = window.innerWidth <= 600;
  const panel = $('train-info');
  const panelOpen = !panel.classList.contains('hidden');
  map.fitBounds(bounds, {
    padding: {
      top: narrow ? 100 : list ? 120 : 105,
      bottom: narrow && panelOpen
        ? window.innerHeight - panel.getBoundingClientRect().top + 25
        : $('ui-container').offsetHeight + (list || narrow ? 60 : 45),
      left: !narrow && panelOpen ? panel.offsetWidth + 60 : narrow ? (list ? 60 : 6) : 30,
      right: !narrow ? 80 : list ? 105 : 6
    },
    maxZoom: 13,
    duration: animate ? 900 : 0
  });
}

// 平日・土休日を切り替える。時刻・表示範囲・選んでいる駅はそのままにする
function changeDay() {
  if (live && DayType.current !== DayType.today()) setLive(false);
  const station = selected && selected.id;
  buildModel();
  selected = station ? stations.find(s => s.id === station) : null;
  if (selected) {
    const scroll = $('train-list').scrollTop;
    showPanel(`${selected.name}の終電`, selected.routes, false);
    $('train-list').scrollTop = scroll;
  } else {
    closePanel();   // 路線の時刻を出していたときは、古い内容なので閉じる
  }
  if (ready) {
    drawnLevels.clear();
    for (const target of [map, labelMap]) {
      const sources = { stations: stationData(), terminals: terminalData(), ...(target === map && { segments: segmentData() }) };
      for (const [source, data] of Object.entries(sources)) {
        target.removeFeatureState({ source });
        target.getSource(source).setData(data);
      }
    }
    if (selected) setState('stations', selected.index, { selected: true });
    filterLabels();
  }
  refresh();
  drawTrains();
}

function nearestStation(point, radius) {
  let best = null, distance = radius;
  for (const s of stations) {
    const p = map.project(s.coord);
    const d = Math.hypot(p.x - point.x, p.y - point.y);
    if (d < distance) [best, distance] = [s, d];
  }
  return best;
}

function routesNear(point) {
  const box = [[point.x - 5, point.y - 5], [point.x + 5, point.y + 5]];
  const hits = map.queryRenderedFeatures(box, { layers: ['segment', 'segment-dim'] })
    .map(f => routes[f.properties.route])
    .filter(r => !selected || r.station === selected);
  return [...new Set(hits)].filter(r => r.line.name === hits[0].line.name);
}

function onMapClick(event) {
  const station = nearestStation(event.point, 20);
  if (station) {
    selectStation(station === selected ? null : station);
    return;
  }
  const near = routesNear(event.point);
  if (near.length && !selected) {
    showPanel(near[0].line.name, near, true);
  } else if (!near.length) {
    closePanel();
  }
}

// ---------------------------------------------------------------- 再生

let playing = false;
let live = false;
let liveTimer = null;
let lastFrame = 0;
let frameRequested = false;

function animate() {
  if (frameRequested || !(playing || live)) return;
  frameRequested = true;
  requestAnimationFrame(time => {
    frameRequested = false;
    // 別のタブを見ていた間は進めない
    const elapsed = Math.max(0, Math.min(time - lastFrame, 200));
    lastFrame = time;
    if (playing) {
      if (now < TIME_MAX) {
        setTime(now + elapsed / 1000 * MINUTES_PER_SECOND);
      } else {
        setTime(TIME_MIN);   // ほかの画面と同じく、最初に戻って繰り返す
        refresh();
      }
    } else {
      drawTrains();
    }
    animate();
  });
}

function setPlaying(value) {
  if (value) setLive(false);
  playing = value;
  const button = $('play-btn');
  button.classList.toggle('playing', playing);
  button.setAttribute('aria-label', playing ? '一時停止' : '再生');
  button.querySelector('.play-icon').style.display = playing ? 'none' : 'block';
  button.querySelector('.pause-icon').style.display = playing ? 'block' : 'none';
  if (playing) {
    if (now >= TIME_MAX) setTime(TIME_MIN);
    lastFrame = performance.now();
    animate();
  } else {
    refresh();
    drawTrains();
  }
}

// ---------------------------------------------------------------- LIVE

// いまの時刻（分）。0時台・1時台は24時台・25時台とする
function currentMinutes() {
  const d = new Date();
  const h = d.getHours();
  return (h < 2 ? h + 24 : h) * 60 + d.getMinutes() + d.getSeconds() / 60 + d.getMilliseconds() / 60000;
}

function liveAvailable() {
  const m = currentMinutes();
  return m >= TIME_MIN && m < TIME_MAX;
}

function updateLiveButton() {
  const button = $('now-btn');
  button.classList.toggle('disabled', !liveAvailable());
  button.classList.toggle('playing', live);
  button.innerHTML = live ? 'LIVE<br>ON' : 'LIVE';
  button.setAttribute('aria-pressed', live);
}

function syncLive() {
  if (!liveAvailable()) {
    setLive(false);
    return;
  }
  const m = currentMinutes();
  setTime(m);
  $('clock').textContent = `${toClock(m)}:${String(new Date().getSeconds()).padStart(2, '0')}`;
}

function setLive(value) {
  if (live === value) return;
  if (value) DayType.set(DayType.today());
  if (value) setPlaying(false);
  live = value;
  clearInterval(liveTimer);
  updateLiveButton();
  if (live) {
    liveTimer = setInterval(syncLive, 200);
    syncLive();
    animate();
  } else {
    drawTrains();
    drawStatus();
  }
}

// ---------------------------------------------------------------- 画面の部品

function setModal(visible) {
  $('modal-overlay').classList.toggle('visible', visible);
}

// 駅の選択。ボタンを押すと、上に駅の一覧を開く
const MENU_COLUMNS = 3;

function toggleStationMenu(open) {
  const menu = $('station-menu');
  if (open !== menu.hidden) return;
  menu.hidden = !open;
  $('station-button').setAttribute('aria-expanded', open);
  if (open) menu.querySelector('[aria-selected="true"]').focus({ focusVisible: false });
}

function setupStationMenu() {
  const button = $('station-button');
  const menu = $('station-menu');
  for (const s of [null, ...stations]) {
    const item = document.createElement('button');
    item.type = 'button';
    item.value = s ? s.id : '';
    item.textContent = s ? s.name : 'すべての駅';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', !s);
    item.addEventListener('click', () => {
      toggleStationMenu(false);
      button.focus({ focusVisible: false });
      selectStation(s);
    });
    menu.append(item);
  }
  button.addEventListener('click', () => toggleStationMenu(menu.hidden));
  document.addEventListener('pointerdown', event => {
    if (!menu.contains(event.target) && !button.contains(event.target)) toggleStationMenu(false);
  });
  menu.addEventListener('keydown', event => {
    const items = [...menu.children];
    const at = items.indexOf(document.activeElement);
    // 先頭の「すべての駅」は1行を占める
    const down = at === 0 ? 1 : at + MENU_COLUMNS;
    const up = at <= MENU_COLUMNS ? 0 : at - MENU_COLUMNS;
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: down, ArrowUp: up, Home: 0, End: items.length - 1 }[event.key];
    if (event.key === 'Escape') {
      toggleStationMenu(false);
      button.focus();
    } else if (event.key === 'Tab') {
      toggleStationMenu(false);
    } else if (next !== undefined) {
      event.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, next))].focus();
    }
  });
}

function setupControls() {
  const slider = $('time-slider');
  slider.min = TIME_MIN;
  slider.max = TIME_MAX;
  slider.step = 'any';
  slider.addEventListener('input', () => {
    setLive(false);
    setTime(Number(slider.value));
  });
  // step="any" では矢印キーの動きがブラウザ任せになるため、1分ずつにそろえる
  slider.addEventListener('keydown', event => {
    const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
    if (!move) return;
    event.preventDefault();
    setLive(false);
    setTime(Math.floor(now) + move);
  });

  setupStationMenu();

  $('play-btn').addEventListener('click', () => setPlaying(!playing));
  $('now-btn').addEventListener('click', () => {
    if (live || liveAvailable()) setLive(!live);
    else alert('LIVE機能は23:00〜25:30の間にお試しください');
  });
  setInterval(updateLiveButton, 60000);
  $('zoom-in').addEventListener('click', () => map.zoomIn());
  $('zoom-out').addEventListener('click', () => map.zoomOut());
  $('panel-close').addEventListener('click', closePanel);
  $('train-list').addEventListener('scroll', updateListFade, { passive: true });
  new ResizeObserver(updateListFade).observe($('train-list'));
  $('info-btn').addEventListener('click', () => setModal(true));
  $('modal-close').addEventListener('click', () => setModal(false));
  $('modal-overlay').addEventListener('click', event => {
    if (event.target === $('modal-overlay')) setModal(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setModal(false);
  });
}

buildModel();
DayType.onChange(changeDay);
setupControls();
updateLiveButton();
// 終電の時間帯に開いたときは、いまの時刻から始める
if (liveAvailable() && currentMinutes() <= 24 * 60 + 30) setTime(currentMinutes());
drawStatus();
fitTo(null, false);

Promise.all([new Promise(resolve => map.once('load', resolve)), labelMapLoaded]).then(() => {
  addOverlay();
  addStationSources(labelMap);
  addLabels(labelMap, true);
  filterLabels();
  followMap();
  ready = true;
  Glow.prepare(routes.map(r => r.line.color));
  resizeTrainCanvas();
  refresh();
  drawTrains();
  map.on('resize', resizeTrainCanvas);
  map.on('render', drawTrains);   // 地図を動かしたときも、線とずれないよう同時に描く
  map.on('move', followMap);
  map.on('click', onMapClick);
  map.on('mousemove', event => {
    map.getCanvas().style.cursor = nearestStation(event.point, 20) || routesNear(event.point).length ? 'pointer' : '';
  });
});
