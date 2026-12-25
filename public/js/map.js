// 地図モード
// data.js（終電の時刻）と routes.js（経路）を組み合わせ、終電が走る様子を地図に描く。

const TIME_MIN = 23 * 60;
const TIME_MAX = 25 * 60 + 30;
const MINUTES_PER_SECOND = 4;   // 再生の速さ
const TAIL_MINUTES = 3;         // 光の尾の長さ（分）
const TAIL_STEPS = 12;
const LONGEST_KM = 110;         // 花火の大きさの基準。これだけ走ると最大になる

// 区間の状態
const LEVEL = { HIDDEN: 0, DONE: 1, RUNNING: 2, AVAILABLE: 3 };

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
const segments = [];   // { id, route, trains }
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
      // 列車の終点ごとに区切る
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

const LINE_LAYOUT = { 'line-cap': 'round', 'line-join': 'round' };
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

function addOverlay() {
  map.addSource('segments', {
    type: 'geojson',
    data: collection(segments.map(s =>
      feature('LineString', s.coords, { color: s.route.line.color, slot: s.route.slot, route: routes.indexOf(s.route) }, s.id)))
  });
  map.addSource('stations', {
    type: 'geojson',
    data: collection(stations.map(s => feature('Point', s.coord, { name: s.name }, s.index)))
  });
  map.addSource('terminals', {
    type: 'geojson',
    data: collection(terminals.map(t => feature('Point', t.coord, { name: t.name, order: -Math.max(...t.trains.map(x => x.km)) }, t.id)))
  });

  const segmentLayer = (id, paint) => map.addLayer({
    id, type: 'line', source: 'segments', layout: LINE_LAYOUT,
    paint: { 'line-color': ['get', 'color'], 'line-offset': OFFSET, ...paint }
  });
  // もう乗れない区間
  segmentLayer('segment-dim', {
    'line-width': widthByZoom(1, 1.6, 4),
    'line-opacity': levelIs(LEVEL.RUNNING, 0.4, levelIs(LEVEL.DONE, 0.13, levelIs(LEVEL.HIDDEN, 0.05, 0)))
  });
  // まだ乗れる区間
  segmentLayer('segment-glow', {
    'line-width': widthByZoom(5, 9, 18), 'line-blur': widthByZoom(4, 7, 14),
    'line-opacity': levelIs(LEVEL.AVAILABLE, 0.3, 0)
  });
  segmentLayer('segment', {
    'line-width': widthByZoom(1.8, 3, 7),
    'line-opacity': levelIs(LEVEL.AVAILABLE, 1, 0)
  });

  map.addLayer({
    id: 'station', type: 'circle', source: 'stations',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 11, 5, 15, 9],
      'circle-color': levelIs(LEVEL.AVAILABLE, '#fff', '#55555f'),
      'circle-stroke-color': COLORS.land,
      'circle-stroke-width': 1.5,
      'circle-opacity': levelIs(LEVEL.HIDDEN, 0.35, 1)
    }
  });
  const label = (id, source, extra, paint) => map.addLayer({
    id, source, type: 'symbol', ...extra,
    layout: {
      'text-field': ['get', 'name'], 'text-font': FONT, 'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 0.7, ...extra.layout
    },
    paint: { 'text-halo-color': COLORS.land, 'text-halo-width': 1.8, ...paint }
  });
  label('terminal-label', 'terminals', { layout: { 'text-size': 11, 'symbol-sort-key': ['get', 'order'] } }, {
    'text-color': '#c9c9d4',
    'text-opacity': levelIs(LEVEL.AVAILABLE, 1, levelIs(LEVEL.RUNNING, 0.65, 0))
  });
  label('station-label', 'stations', { minzoom: 10, layout: { 'text-size': 13 } }, {
    'text-color': '#fff',
    'text-opacity': levelIs(LEVEL.AVAILABLE, 1, levelIs(LEVEL.HIDDEN, 0.25, 0.5))
  });
}

// 行き先の名前に路線アイコンを添える。路線が複数あれば横に並べる
const ICON_SIZE = 14;
const ICON_SCALE = 3;
const iconImages = new Map();

async function loadIcons() {
  await Promise.all([...new Set(routes.map(r => r.line.icon_file))].map(async file => {
    const image = new Image(64, 64);
    image.src = file;
    await image.decode().then(() => iconImages.set(file, image), () => {});
  }));
  updateTerminalIcons();
}

// 駅を選んでいるときは、その駅を出る路線のアイコンだけにする
function updateTerminalIcons() {
  if (!ready || !iconImages.size) return;
  const prefix = `terminal-${selected ? selected.id : 'all'}-`;
  for (const t of terminals) {
    if (map.hasImage(prefix + t.id)) continue;
    const files = t.trains.filter(x => !selected || x.station === selected).map(x => x.route.line.icon_file);
    const icons = [...new Set(files)].map(f => iconImages.get(f)).filter(Boolean);
    const step = (ICON_SIZE + 2) * ICON_SCALE;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, icons.length * step);
    canvas.height = ICON_SIZE * ICON_SCALE;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    icons.forEach((image, i) => c.drawImage(image, i * step, 0, canvas.height, canvas.height));
    map.addImage(prefix + t.id, c.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: ICON_SCALE });
  }
  map.setLayoutProperty('terminal-label', 'text-field',
    ['format', ['image', ['concat', prefix, ['to-string', ['id']]]], {}, ['get', 'name'], {}]);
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

const drawnLevels = new Map();
function setLevel(source, id, level) {
  const key = `${source}/${id}`;
  if (drawnLevels.get(key) === level) return;
  drawnLevels.set(key, level);
  map.setFeatureState({ source, id }, { level });
}

// 線と駅の明るさ。変わったところだけ地図に伝える
function drawLevels() {
  if (!ready) return;
  for (const s of segments) setLevel('segments', s.id, levelOf(s.trains));
  for (const s of stations) setLevel('stations', s.index, levelOf(s.trains));
  for (const t of terminals) setLevel('terminals', t.id, levelOf(t.trains));
}

// 走行中の列車は、なめらかに動くよう地図に重ねた canvas に直接描く
const trainCanvas = document.createElement('canvas');
trainCanvas.id = 'trains';
map.getCanvasContainer().append(trainCanvas);
const pen = trainCanvas.getContext('2d');
const glows = new Map();

function glowOf(color) {
  if (!glows.has(color)) {
    const image = document.createElement('canvas');
    image.width = image.height = 64;
    const g = image.getContext('2d');
    const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.35, `${color}99`);
    gradient.addColorStop(1, `${color}00`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
    glows.set(color, image);
  }
  return glows.get(color);
}

// 発車の閃光と到着の花火。再生の速さに関係なく、実際の時間で1〜2秒かけて見せる
const bursts = [];   // { train, start, life, radius, sparks, color }
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// 暗い路線色でも夜空で見えるよう、白を混ぜる
function brighten(color, amount) {
  const channels = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  return `rgb(${channels.map(c => Math.round(c + (255 - c) * amount)).join()})`;
}

function addDeparture(train) {
  bursts.push({ train, start: performance.now(), life: 550, radius: 24, sparks: null });
}

function addFirework(train) {
  const size = Math.min(1, Math.sqrt(train.km / LONGEST_KM));   // 1駅でも小さく開くよう、平方根にする
  const { color } = train.route.line;
  const shades = [brighten(color, 0.15), brighten(color, 0.4), brighten(color, 0.8)];
  const sparks = [];
  const count = calm.matches ? 0 : Math.round(14 + 58 * size);
  for (let i = 0; i < count; i++) {
    const inner = i % 3 === 0;   // 二重の輪にする
    sparks.push({
      angle: (i + Math.random() * 0.6) / count * Math.PI * 2,
      reach: (inner ? 0.55 : 1) * (0.88 + Math.random() * 0.16),
      color: shades[inner ? 2 : i % 2],
      phase: Math.random() * 6
    });
  }
  bursts.push({ train, start: performance.now(), life: 1000 + 1200 * size, radius: 16 + 84 * size, sparks });
}

// before から now までの間に発車・到着した列車。大きく飛んだときや戻したときは何もしない
function addBursts(before) {
  if (now <= before || now - before > 5) return;
  for (const t of trains) {
    if (!isShown(t)) continue;
    if (t.dep > before && t.dep <= now) addDeparture(t);
    if (t.arr > before && t.arr <= now) addFirework(t);
  }
}

function drawBursts(place, zoom) {
  const time = performance.now();
  const grow = Math.max(0.75, Math.min(2, 1 + (zoom - 9) * 0.3));
  pen.globalCompositeOperation = 'lighter';
  for (let i = bursts.length - 1; i >= 0; i--) {
    const { train, start, life, radius, sparks } = bursts[i];
    const t = (time - start) / life;
    if (t >= 1 || !isShown(train)) {
      bursts.splice(i, 1);
      continue;
    }
    const [x, y] = place(train.path, sparks ? train.km : 0, train.route.slot);
    const size = radius * grow;
    const flash = sparks ? size * (0.5 + t * 0.5) : size * (0.4 + t);
    pen.globalAlpha = (sparks ? 0.9 : 0.8) * (1 - t) ** 2;
    pen.drawImage(glowOf(train.route.line.color), x - flash, y - flash, flash * 2, flash * 2);
    if (!sparks) continue;
    const at = (spark, u) => {
      const r = size * spark.reach * (1 - (1 - u) ** 3);
      return [x + Math.cos(spark.angle) * r, y + Math.sin(spark.angle) * r + size * 0.3 * u * u];
    };
    pen.lineWidth = Math.max(1.1, size / 42);
    for (const spark of sparks) {
      const twinkle = t > 0.55 ? 0.65 + 0.35 * Math.sin(time / 35 + spark.phase) : 1;
      pen.globalAlpha = Math.min(1, 1.5 * (1 - t)) * twinkle;
      pen.strokeStyle = spark.color;
      pen.beginPath();
      pen.moveTo(...at(spark, Math.max(0, t - 0.1)));
      pen.lineTo(...at(spark, t));
      pen.stroke();
    }
  }
  pen.globalCompositeOperation = 'source-over';
  pen.globalAlpha = 1;
}

function resizeTrainCanvas() {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  trainCanvas.width = width * ratio;
  trainCanvas.height = height * ratio;
  trainCanvas.style.width = `${width}px`;
  trainCanvas.style.height = `${height}px`;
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
  const dot = sizeAt(zoom, [2.4, 3.4, 5.5]);
  const glow = sizeAt(zoom, [10, 15, 22]);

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
  const heads = [];
  for (const t of trains) {
    if (!isShown(t) || now < t.dep || now >= t.arr) continue;
    const { color } = t.route.line;
    const { slot } = t.route;
    const [x, y] = place(t.path, positionAt(t, now), slot);
    if (x < -300 || y < -300 || x > width + 300 || y > height + 300) continue;

    pen.strokeStyle = color;
    pen.lineWidth = tailWidth;
    let from = place(t.path, positionAt(t, now - TAIL_MINUTES), slot);
    for (let i = 1; i <= TAIL_STEPS; i++) {
      const to = i === TAIL_STEPS ? [x, y] : place(t.path, positionAt(t, now - TAIL_MINUTES * (1 - i / TAIL_STEPS)), slot);
      pen.globalAlpha = (i / TAIL_STEPS) ** 1.5;
      pen.beginPath();
      pen.moveTo(...from);
      pen.lineTo(...to);
      pen.stroke();
      from = to;
    }
    heads.push([x, y, color]);
  }
  pen.globalAlpha = 1;
  for (const [x, y, color] of heads) pen.drawImage(glowOf(color), x - glow, y - glow, glow * 2, glow * 2);
  pen.fillStyle = '#fff';
  for (const [x, y] of heads) {
    pen.beginPath();
    pen.arc(x, y, dot, 0, Math.PI * 2);
    pen.fill();
  }
  drawBursts(place, zoom);
}

function drawStatus() {
  if (!live) $('clock').textContent = toClock(now);
  $('time-slider').setAttribute('aria-valuetext', toClock(now));
  const shown = trains.filter(isShown);
  const waiting = shown.filter(t => now < t.dep).length;
  const running = shown.filter(t => now >= t.dep && now < t.arr).length;
  $('status').textContent = waiting || running
    ? `これから発車 ${waiting}本 ・ 走行中 ${running}本`
    : 'すべての終電が到着しました';
}

function setTime(minutes) {
  const before = now;
  now = Math.max(TIME_MIN, Math.min(TIME_MAX, minutes));
  $('time-slider').value = now;
  if (ready) addBursts(before);
  drawTrains();
  animate();
  if (Math.floor(now) !== Math.floor(before)) refresh();   // 時刻表は分単位なので、文字と線の明るさは1分ごとでよい
}

function refresh() {
  drawLevels();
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
  selected = station;
  $('station-select').value = station ? station.id : '';
  if (station) {
    showPanel(`${station.name}の終電`, station.routes, false);
  } else {
    $('train-info').classList.add('hidden');
    panelRows = [];
  }
  updateTerminalIcons();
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

// 再生中か、花火が残っている間だけ描き続ける
function animate() {
  if (frameRequested || !(playing || bursts.length)) return;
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
  } else {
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

map.on('load', () => {
  addOverlay();
  ready = true;
  loadIcons();
  resizeTrainCanvas();
  refresh();
  drawTrains();
  map.on('resize', resizeTrainCanvas);
  map.on('render', drawTrains);   // 地図を動かしたときも、線とずれないよう同時に描く
  map.on('click', onMapClick);
  map.on('mousemove', event => {
    map.getCanvas().style.cursor = nearestStation(event.point, 20) || routesNear(event.point).length ? 'pointer' : '';
  });
});
