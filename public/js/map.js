// 地図モード
// data.js（終電の時刻）と routes.js（経路）を組み合わせ、終電が走る様子を地図に描く。

const TIME_MIN = 23 * 60;
const TIME_MAX = 25 * 60 + 30;
const MINUTES_PER_SECOND = 10;  // 再生の速さ
const TAIL_MINUTES = 3;         // 光の尾の長さ（分）
const GLOW_MINUTES = 11;         // 終点に着いてから、駅の光が広がって消えるまで
const GLOW_MINUTES_LIVE = 0.1;   // 同じく LIVE のとき（6秒）
// 光の減り方（中心からの距離、濃さ）。中心のすぐ外で急に弱まり、裾が長く残る
const GLOW_FALLOFF = [[0, 1], [0.08, 0.8], [0.18, 0.55], [0.32, 0.33], [0.5, 0.16], [0.72, 0.05], [1, 0]];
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
  for (const s of LOADED_DATA.stations) {
    const station = { id: s.id, name: s.name, routes: [] };
    for (const line of s.lines) {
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
const COLORS = { land: '#0a0a0a', water: '#15171c', road: '#1f1f23', rail: '#2a2a30', border: '#2c2c32' };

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

function addStationSources(target) {
  target.addSource('stations', {
    type: 'geojson',
    data: collection(stations.map(s => feature('Point', s.coord, { name: s.name }, s.index)))
  });
  target.addSource('terminals', {
    type: 'geojson',
    data: collection(terminals.map(t => feature('Point', t.coord, { name: t.name, order: -Math.max(...t.trains.map(x => x.km)) }, t.id)))
  });
}

function addOverlay() {
  map.addSource('segments', {
    type: 'geojson',
    data: collection(segments.map(s =>
      feature('LineString', s.coords, { color: s.route.line.color, slot: s.route.slot, route: routes.indexOf(s.route) }, s.id)))
  });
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
  const radius = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 8, a, 11, b, 15, c];
  map.addLayer({
    id: 'station-ring', type: 'circle', source: 'stations',
    paint: {
      'circle-radius': radius(9, 13, 18),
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
      'circle-radius': radius(3, 5.5, 9),
      'circle-color': levelIs(LEVEL.AVAILABLE, '#fff', isSelected('#fff', '#66666f')),
      'circle-stroke-color': COLORS.land,
      'circle-stroke-width': 1.5,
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
      'text-field': ['get', 'name'], 'text-font': FONT, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 0.7, ...extra.layout
    },
    paint: { 'text-halo-color': COLORS.land, 'text-halo-width': 1.8, ...paint, ...(visible ? {} : { 'text-opacity': 0 }) }
  });
  label('terminal-label', 'terminals', { layout: { 'text-size': 11, 'symbol-sort-key': ['get', 'order'] } }, {
    'text-color': '#c9c9d4',
    'text-opacity': levelIs(LEVEL.AVAILABLE, 1, levelIs(LEVEL.RUNNING, 0.4, levelIs(LEVEL.DONE, 0.2, 0)))
  });
  label('station-label', 'stations', { layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 10, 14] } }, {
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
const labelBox = document.createElement('div');
labelBox.id = 'labels';
map.getCanvasContainer().append(labelBox);
const labelMap = new maplibregl.Map({
  container: labelBox,
  style: { version: 8, glyphs: BASE_STYLE.glyphs, sources: {}, layers: [] },
  center: map.getCenter(),
  zoom: map.getZoom(),
  minZoom: map.getMinZoom(),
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

function drawGlow(x, y, radius, color, light) {
  const glow = pen.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, strength] of GLOW_FALLOFF) {
    glow.addColorStop(at, color + Math.round(strength * 255).toString(16).padStart(2, '0'));
  }
  pen.globalAlpha = light;
  pen.fillStyle = glow;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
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
  pen.lineWidth = sizeAt(zoom, [1.4, 2, 3]);
  const ring = sizeAt(zoom, [2, 3.2, 5.5]);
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

  // 列車が着いた駅の光。白く強く光り、路線の色でにじみながら広がって消える
  const glowSize = sizeAt(zoom, [44, 68, 110]);
  const glowMinutes = live ? GLOW_MINUTES_LIVE : GLOW_MINUTES;
  pen.globalCompositeOperation = 'lighter';   // 光どうしが重なると明るくなる
  for (const t of trains) {
    const since = (now - t.arr) / glowMinutes;
    if (!isShown(t) || since < 0 || since >= 1) continue;
    const [x, y] = place(t.path, t.km, t.route.slot);
    const rest = 1 - since;
    const rise = Math.min(1, since / 0.06);
    const spread = 0.2 + 0.8 * (1 - rest ** 2.5);   // 初めは速く、だんだんゆっくり広がる
    drawGlow(x, y, glowSize * spread, t.route.line.color, rise * rest ** 1.2);
    drawGlow(x, y, glowSize * 0.35 * spread, '#ffffff', rise * rest ** 3);
  }
  pen.globalCompositeOperation = 'source-over';
  pen.globalAlpha = 1;
}

function drawStatus() {
  if (!live) $('clock').textContent = toClock(now);
  $('time-slider').setAttribute('aria-valuetext', toClock(now));
  const shown = trains.filter(isShown);
  const waiting = shown.filter(t => now < t.dep).length;
  const running = shown.filter(t => now >= t.dep && now < t.arr).length;
  $('status').textContent = waiting || running
    ? `${selected ? `${selected.name}から` : ''}まだ乗れる終電 ${waiting}本 ・ 走行中 ${running}本`
    : 'すべての終電が到着しました';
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

function showPanel(title, list, withStation) {
  $('panel-title').textContent = title;
  const body = $('train-list');
  body.replaceChildren();
  panelRows = [];
  for (const route of list) {
    const heading = element('h4');
    heading.style.borderColor = route.line.color;
    const icon = element('img', 'line-icon');
    icon.src = route.line.icon_file;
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
  body.scrollTop = 0;
  $('train-info').classList.remove('hidden');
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
  $('station-select').value = station ? station.id : '';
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

// 最初に見せる範囲。宇都宮・高崎・大月まで入れると都心が小さくなりすぎるため、郊外の手前までにする
const HOME_BOUNDS = [[139.28, 35.33], [140.18, 36.0]];

function fitTo(list, animate = true) {
  let bounds = HOME_BOUNDS;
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
      top: narrow ? 100 : 120,
      bottom: $('ui-container').offsetHeight + 30 + (narrow && panelOpen ? panel.offsetHeight + 10 : 0),
      left: !narrow && panelOpen ? panel.offsetWidth + 60 : narrow && !list ? 10 : 30,
      right: !narrow ? 80 : list ? 70 : 10
    },
    maxZoom: 13,
    duration: animate ? 900 : 0
  });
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
      setTime(now + elapsed / 1000 * MINUTES_PER_SECOND);
      if (now >= TIME_MAX) setPlaying(false);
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

  const select = $('station-select');
  for (const s of stations) select.append(new Option(`${s.name}から`, s.id));
  select.addEventListener('change', () => selectStation(stations.find(s => s.id === select.value) || null));

  $('play-btn').addEventListener('click', () => setPlaying(!playing));
  $('now-btn').addEventListener('click', () => {
    if (live || liveAvailable()) setLive(!live);
    else alert('LIVE機能は23:00〜25:30の間にお試しください');
  });
  setInterval(updateLiveButton, 60000);
  $('zoom-in').addEventListener('click', () => map.zoomIn());
  $('zoom-out').addEventListener('click', () => map.zoomOut());
  $('panel-close').addEventListener('click', closePanel);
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
  followMap();
  ready = true;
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
