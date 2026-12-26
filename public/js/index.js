// Safari判定
const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
if (isSafari) {
  document.body.classList.add('is-safari');
}

const PX_PER_MIN = 2.5;
const START_TIME_MIN = 23 * 60;
const YAMANOTE_RADIUS = 270;

let masterData = null;
let currentMode = 'galaxy';
let activeStationId = null;

let isPlaying = false;
let playInterval = null;

let currentScale = 1;
let currentTranslateX = 0;
let currentTranslateY = 0;
let isDragging = false;
let startDragX = 0;
let startDragY = 0;

const viewportGroup = document.getElementById('viewport-group');
const worldGroup = document.getElementById('world-group');
const galaxyLayer = document.getElementById('galaxy-layer');
const fireworksLayer = document.getElementById('fireworks-layer');
const fwLinesGroup = document.getElementById('fw-lines');
const deadlineCircle = document.getElementById('deadline-circle');
const detailStationLabel = document.getElementById('detail-station-label');
const timeSlider = document.getElementById('time-slider');
const clockDisplay = document.getElementById('clock');
const backBtn = document.getElementById('back-btn');
const mapView = document.getElementById('map-view');
const playBtn = document.getElementById('play-btn');
const tooltip = document.getElementById('tooltip');

// 山手線モード用
const yamanoteGrid = document.getElementById('yamanote-grid');
const yamanoteLinesGroup = document.getElementById('yamanote-lines');
const yamanoteDeadlineCircle = document.getElementById('yamanote-deadline-circle');

// 詳細モード用グリッド
const detailGrid = document.getElementById('detail-grid');

async function init() {
  try {
    if (typeof LOADED_DATA !== 'undefined') {
      masterData = LOADED_DATA;
      renderGalaxy();

      // 23:00〜24:30（翌0:30）の間は現在時刻をデフォルトに
      setDefaultTimeFromCurrentTime();

      updateTime();
      setupZoomPan();
      setupTouchEvents();
      checkMobileZoom();
    } else {
      alert("data.js not found");
    }
  } catch (e) { console.error(e); }
}

// 現在時刻が23:00〜24:30の範囲内ならスライダーを現在時刻に設定
function setDefaultTimeFromCurrentTime() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();

  // 0:00〜0:30は24:00〜24:30として扱う
  if (hours >= 0 && hours < 1) {
    hours += 24;
  }

  const currentMin = hours * 60 + minutes;
  const sliderMin = parseInt(timeSlider.min); // 1380 = 23:00
  const sliderMax = parseInt(timeSlider.max); // 1530 = 25:30 (1:30)

  // 23:00〜24:30（0:30）の範囲内なら現在時刻をセット
  if (currentMin >= sliderMin && currentMin <= 24 * 60 + 30) {
    timeSlider.value = currentMin;
  }
}

function getNowMinutes() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();
  if (hours >= 0 && hours < 2) hours += 24;
  return hours * 60 + minutes;
}

function isNowInRange() {
  const currentMin = getNowMinutes();
  return currentMin >= parseInt(timeSlider.min) && currentMin <= parseInt(timeSlider.max);
}

function updateNowBtnState() {
  const nowBtn = document.getElementById('now-btn');
  if (isNowInRange()) {
    nowBtn.classList.remove('disabled');
  } else {
    nowBtn.classList.add('disabled');
  }
}

let liveMode = false;
let liveInterval = null;

function startLiveMode() {
  DayType.set(DayType.today());
  liveMode = true;
  const nowBtn = document.getElementById('now-btn');
  nowBtn.classList.add('playing');
  nowBtn.innerHTML = 'LIVE<br>ON';
  deadlineCircle.classList.add('live');
  yamanoteDeadlineCircle.classList.add('live');
  syncLive();
  liveInterval = setInterval(syncLive, 1000);
}

function stopLiveMode(resetToStart) {
  if (!liveMode) return;
  liveMode = false;
  const nowBtn = document.getElementById('now-btn');
  nowBtn.classList.remove('playing');
  nowBtn.textContent = 'LIVE';
  deadlineCircle.classList.remove('live');
  yamanoteDeadlineCircle.classList.remove('live');
  clearInterval(liveInterval);
  liveInterval = null;
  if (resetToStart) {
    timeSlider.value = parseInt(timeSlider.min);
    updateTime();
  }
}

function syncLive() {
  const now = new Date();
  let hours = now.getHours();
  let minutes = now.getMinutes();
  let seconds = now.getSeconds();
  if (hours >= 0 && hours < 2) hours += 24;

  const currentMin = hours * 60 + minutes;
  const sliderMin = parseInt(timeSlider.min);
  const sliderMax = parseInt(timeSlider.max);

  if (currentMin < sliderMin || currentMin > sliderMax) {
    stopLiveMode();
    updateNowBtnState();
    return;
  }

  timeSlider.value = currentMin;
  // 秒付き表示
  clockDisplay.textContent = `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
  updateTime();
}

function setNowTime() {
  if (!isNowInRange()) {
    alert('LIVE機能は23:00〜25:30の間にお試しください');
    return;
  }
  stopPlay();
  if (liveMode) {
    stopLiveMode(true);
  } else {
    startLiveMode();
  }
}

// 1分ごとにボタン状態を更新
updateNowBtnState();
setInterval(updateNowBtnState, 60000);

function checkMobileZoom() {
  // スマホの場合はデフォルトで1段階拡大
  if (window.innerWidth <= 768) {
    currentScale = 1.5;
    updateTransform();
  }
}

function togglePlay() {
  if (isPlaying) stopPlay();
  else startPlay();
}

function startPlay() {
  stopLiveMode();
  isPlaying = true;
  playBtn.querySelector('.play-icon').style.display = 'none';
  playBtn.querySelector('.pause-icon').style.display = 'block';
  playBtn.classList.add("playing");
  playInterval = setInterval(() => {
    let val = parseInt(timeSlider.value);
    if (val >= parseInt(timeSlider.max)) {
      // 1:30で最初に戻ってループ
      timeSlider.value = parseInt(timeSlider.min);
    } else {
      timeSlider.value = val + 1;
    }
    updateTime();
  }, 50);
}

function stopPlay() {
  isPlaying = false;
  playBtn.querySelector('.play-icon').style.display = 'block';
  playBtn.querySelector('.pause-icon').style.display = 'none';
  playBtn.classList.remove("playing");
  clearInterval(playInterval);
}

timeSlider.addEventListener('mousedown', () => { stopPlay(); stopLiveMode(); });
timeSlider.addEventListener('touchstart', () => { stopPlay(); stopLiveMode(); });

function setupZoomPan() {
  mapView.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = 0.001;
    const delta = -e.deltaY * zoomFactor;
    applyZoom(delta);
  });

  mapView.addEventListener('mousedown', (e) => {
    isDragging = true;
    startDragX = e.clientX - currentTranslateX;
    startDragY = e.clientY - currentTranslateY;
    mapView.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (isDragging) {
      e.preventDefault();
      currentTranslateX = e.clientX - startDragX;
      currentTranslateY = e.clientY - startDragY;
      updateTransform();
    }
    if (currentMode === 'detail') updateTooltipPos(e);
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
    mapView.style.cursor = 'grab';
  });
}

function setupTouchEvents() {
  let lastTouchX = 0;
  let lastTouchY = 0;
  let lastPinchDist = 0;

  mapView.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      isDragging = true;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
      startDragX = lastTouchX - currentTranslateX;
      startDragY = lastTouchY - currentTranslateY;
    } else if (e.touches.length === 2) {
      isDragging = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastPinchDist = Math.sqrt(dx * dx + dy * dy);
    }
  }, {passive: false});

  mapView.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      const touchX = e.touches[0].clientX;
      const touchY = e.touches[0].clientY;
      currentTranslateX = touchX - startDragX;
      currentTranslateY = touchY - startDragY;
      updateTransform();
    } else if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const pinchDist = Math.sqrt(dx * dx + dy * dy);

      if (lastPinchDist > 0) {
        const delta = (pinchDist - lastPinchDist) * 0.005;
        applyZoom(delta);
      }
      lastPinchDist = pinchDist;
    }
  }, {passive: false});

  mapView.addEventListener('touchend', (e) => {
    isDragging = false;
    if (e.touches.length < 2) {
      lastPinchDist = 0;
    }
  });
}

function applyZoom(delta) {
  let newScale = currentScale + delta;
  newScale = Math.min(Math.max(0.5, newScale), 5);
  currentScale = newScale;
  updateTransform();
}

function updateTransform() {
  viewportGroup.setAttribute('transform', `translate(${currentTranslateX} ${currentTranslateY}) scale(${currentScale})`);
}

function zoomIn() { applyZoom(0.2); }
function zoomOut() { applyZoom(-0.2); }

function showTooltip(e, lineData, train) {
  const iconHtml = lineData.icon_file ? `<img src="${BASE}${lineData.icon_file}" class="tooltip-icon">` : '';
  let html = `
    <div class="tooltip-header" style="border-color:${lineData.color}">
      ${iconHtml}
      <div class="tooltip-info">
        <div class="line-name">${lineData.name}</div>
        <div class="dest-name">${train.dest}<span class="dest-suffix">行き</span></div>
      </div>
    </div>
    <div class="time-row">
      <span>${train.dep}<span class="time-suffix">発</span></span>
      <span>${train.arr}<span class="time-suffix">着</span></span>
    </div>
  `;
  tooltip.innerHTML = html;
  tooltip.style.opacity = 1;
  updateTooltipPos(e);
}

function hideTooltip() { tooltip.style.opacity = 0; }

function updateTooltipPos(e) {
  tooltip.style.left = (e.clientX + 15) + 'px';
  tooltip.style.top = (e.clientY + 15) + 'px';
}

function renderGalaxy() {
  galaxyLayer.innerHTML = '';
  const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  ring.setAttribute("cx", 0); ring.setAttribute("cy", 0);
  ring.setAttribute("r", YAMANOTE_RADIUS);
  ring.setAttribute("class", "yamanote-link");
  galaxyLayer.appendChild(ring);

  // 接続路線を描画（各線にグラデーションを適用）
  const branchLines = [
    // 赤羽方面（京浜東北線・埼京線など）- 田端/赤羽から上へ
    { points: "0,-260 0,-600", label: "赤羽", gradient: "url(#fadeUp)" },
    // 北千住方面（常磐線など）- 日暮里から右上へ
    { points: "200,-180 600,-600", label: "北千住", gradient: "url(#fadeUpRight)" },
    // 錦糸町方面（総武線など）- 秋葉原から右へ
    { points: "0,0 600,0", label: "錦糸町", gradient: "url(#fadeRight)" },
    // 中野方面（中央線など）- 新宿から左へ
    { points: "0,0 -600,0", label: "中野", gradient: "url(#fadeLeft)" },
    // 横浜方面（東海道線・京浜東北線など）- 品川から左下へ
    { points: "65,263 -142,470 -600,470", label: "横浜", gradient: "url(#fadeDownLeft)" },
  ];

  branchLines.forEach(branch => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    line.setAttribute("points", branch.points);
    line.setAttribute("class", "branch-line");
    line.setAttribute("stroke", branch.gradient);
    galaxyLayer.appendChild(line);
  });

  masterData.stations.forEach(station => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.classList.add('station-node');
    g.dataset.id = station.id;
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      if (station.lines && station.lines.length > 0) focusStation(station);
    });
    g.setAttribute("transform", `translate(${station.pos.x}, ${station.pos.y})`);
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("r", station.type === 'yamanote' ? 15 : 15);
    circle.setAttribute("fill", "#fff"); circle.setAttribute("stroke", "#000");
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.textContent = station.name;
    text.setAttribute("y", 35); text.setAttribute("text-anchor", "middle");
    g.appendChild(circle); g.appendChild(text);
    galaxyLayer.appendChild(g);
  });
}

// 画面に入れたい文字（中心の駅名と、終電の駅名・アイコン）を、駅からの位置を並べた点で表す。
// 切り替えても位置が変わらないよう、平日と土休日の両方を入れる
function labelPoints(station) {
  const STEP = 9;
  const points = [];
  const half = station.name.length * 15 - LABEL_RADIUS;
  for (const x of [-half, -half / 2, 0, half / 2, half]) points.push([x, -6], [x, 6]);
  for (const line of station.lines) {
    for (const trains of [line.trains, line.holiday || []]) {
      trains.forEach((train, i) => {
        const rad = toRad(trainAngle(line.angle, i, trains.length));
        const end = (toMin(train.arr) - START_TIME_MIN) * PX_PER_MIN;
        const last = end + labelLength(train.dest) - LABEL_RADIUS;
        for (let r = last; r > end; r -= STEP) points.push([Math.cos(rad) * r, Math.sin(rad) * r]);
      });
    }
  }
  return points;
}

const LABEL_RADIUS = 9;   // 駅名の高さの半分

// 駅ごとの画面の、最初の位置と縮尺
function fitStation(station) {
  const points = labelPoints(station);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const minX = Math.min(...xs) - LABEL_RADIUS, maxX = Math.max(...xs) + LABEL_RADIUS;
  const minY = Math.min(...ys) - LABEL_RADIUS, maxY = Math.max(...ys) + LABEL_RADIUS;
  const place = (scale, shiftX, shiftY) => ({
    scale,
    x: -(station.pos.x + (minX + maxX) / 2) * scale + shiftX,
    y: -(station.pos.y + (minY + maxY) / 2) * scale + shiftY,
  });
  const { innerWidth: width, innerHeight: height } = window;
  if (width > 768) return place(2.0, 0, 0);

  // スマホでは、画面の端とボタンを避けて全部が見えるところを、大きい縮尺から順に探す
  const MARGIN = 8;
  const unit = Math.max(width, height) / 1800;   // SVGの1目盛りの、画面での大きさ
  const box = id => document.getElementById(id).getBoundingClientRect();
  const top = box('day-switch').bottom, bottom = box('ui-container').top;
  const buttons = ['mode-nav', 'back-btn', 'zoom-controls', 'info-btn'].map(box);
  const fits = Math.min(2.5,
    (width - MARGIN * 2) / ((maxX - minX) * unit),
    (bottom - top - MARGIN * 2) / ((maxY - minY) * unit));

  let best = null;
  for (let ratio = 1; ratio > 0.79; ratio -= 0.04) {
    const scale = fits * ratio * unit;   // 駅からの位置を、画面の大きさに直す倍率
    const radius = LABEL_RADIUS * scale;
    const roomX = Math.max(0, (width - (maxX - minX) * scale) / 2 - MARGIN);
    const roomY = Math.max(0, (bottom - top - (maxY - minY) * scale) / 2 - MARGIN);
    for (let dx = -roomX; dx <= roomX; dx += 6) {
      for (let dy = -roomY; dy <= roomY; dy += 6) {
        const centerX = width / 2 + dx - (minX + maxX) / 2 * scale;
        const centerY = (top + bottom) / 2 + dy - (minY + maxY) / 2 * scale;
        let hidden = 0;
        for (const [px, py] of points) {
          const x = centerX + px * scale, y = centerY + py * scale;
          if (buttons.some(b => x > b.left - radius && x < b.right + radius && y > b.top - radius && y < b.bottom + radius)) hidden++;
        }
        const cost = hidden * 1000 + Math.hypot(dx, dy);   // 隠れる文字が少なく、中央に近いところ
        if (!best || cost < best.cost) best = { cost, hidden, ratio, dx, dy };
      }
    }
    if (best.hidden === 0) break;
  }
  return place(fits * best.ratio, best.dx / unit, ((top + bottom) / 2 + best.dy - height / 2) / unit);
}

function focusStation(station, skipUrlUpdate) {
  if (currentMode === 'detail') return;
  currentMode = 'detail';
  activeStationId = station.id;
  document.body.classList.add('mode-detail');
  backBtn.classList.add('visible');

  // URL更新
  if (!skipUrlUpdate) {
    updateUrl('station/' + station.id);
  }

  // 時刻をリセット
  timeSlider.value = timeSlider.min;
  deadlineCircle.setAttribute("r", 0);

  document.querySelectorAll('.station-node').forEach(el => {
    if (el.dataset.id === station.id) el.classList.add('active');
    else el.classList.remove('active');
  });

  detailStationLabel.textContent = station.name;

  renderTimeGrid(detailGrid);
  renderFireworks(station);

  const view = fitStation(station);
  currentScale = 1; currentTranslateX = 0; currentTranslateY = 0;
  updateTransform();
  worldGroup.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  fireworksLayer.setAttribute("transform", `translate(${station.pos.x}, ${station.pos.y})`);
  updateTime();
}

function resetView(skipUrlUpdate) {
  // 山手線モードに戻る（新トップ）
  if (currentMode === 'yamanote') return;
  stopPlay();

  // まずgalaxyモードにリセット
  currentMode = 'galaxy';
  activeStationId = null;
  document.body.classList.remove('mode-detail');
  document.body.classList.remove('mode-yamanote');
  backBtn.classList.remove('visible');

  document.querySelectorAll('.station-node').forEach(el => {
    el.classList.remove('active');
  });
  hideTooltip();

  // 山手線モードを表示
  showYamanoteMode(skipUrlUpdate);
}

function resetToMap(skipUrlUpdate) {
  // 路線図モードに戻る
  if (currentMode === 'galaxy') return;
  stopPlay();
  currentMode = 'galaxy';
  activeStationId = null;
  document.body.classList.remove('mode-detail');
  document.body.classList.remove('mode-yamanote');
  backBtn.classList.remove('visible');
  worldGroup.style.transform = `translate(0px, 0px) scale(1)`;

  // スマホの場合はデフォルトズームを適用
  if (window.innerWidth <= 768) {
    currentScale = 1.5;
    currentTranslateX = 0;
    currentTranslateY = 0;
  } else {
    currentScale = 1;
    currentTranslateX = 0;
    currentTranslateY = 0;
  }
  updateTransform();

  document.querySelectorAll('.station-node').forEach(el => {
    el.classList.remove('active');
  });
  hideTooltip();

  // 山手線モードのリセット
  yamanoteLinesGroup.innerHTML = '';
  yamanoteDeadlineCircle.setAttribute("r", 0);

  // ガイドテキストを表示して数秒後に消す
  showGuideText();

  // URL更新
  if (!skipUrlUpdate) {
    updateUrl('station');
  }
}

function showGuideText() {
  // 最初の3回だけ表示
  const guideCount = parseInt(localStorage.getItem('guideShownCount') || '0');
  if (guideCount >= 3) return;

  localStorage.setItem('guideShownCount', guideCount + 1);

  const guideDialog = document.getElementById('guide-dialog');
  // アニメーション途中で表示
  setTimeout(() => {
    guideDialog.classList.add('visible');
    setTimeout(() => {
      guideDialog.classList.remove('visible');
    }, 1400);
  }, 600);
}

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

// 時間の同心円グリッド（10分ごと、30分ごとに実線とラベル）
function renderTimeGrid(group) {
  group.innerHTML = '';

  for (let min = START_TIME_MIN + 10; min <= 25 * 60 + 30; min += 10) {
    const radius = (min - START_TIME_MIN) * PX_PER_MIN;
    const circle = svgEl("circle", { cx: 0, cy: 0, r: radius });
    group.appendChild(circle);

    if (min % 30 !== 0) {
      circle.setAttribute("class", "grid-circle");
      continue;
    }
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", "#444");
    circle.setAttribute("stroke-width", "1");
    circle.style.vectorEffect = "non-scaling-stroke";

    // ラベルは右下に、中心から外向きに配置
    const labelAngle = 135;
    const rad = toRad(labelAngle);
    const x = Math.cos(rad) * radius;
    const y = Math.sin(rad) * radius;
    const text = svgEl("text", {
      x, y,
      class: "time-label",
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      transform: `rotate(${labelAngle + 180}, ${x}, ${y})`
    });
    text.textContent = toStr(min);
    group.appendChild(text);
  }
}

// 真上を0度とする時計回りの角度をラジアンに変換
function toRad(angle) {
  return (angle - 90) * (Math.PI / 180);
}

// 線の先に付く、駅名とアイコンの長さ（推定）
const labelLength = dest => dest.length * 12 + 21;

function setVertical(text) {
  text.style.writingMode = "vertical-rl";
  text.style.textOrientation = "mixed";
  text.classList.add("vertical-text");
}

// 終電1本分（線・駅名・アイコン）を描画する。
// originName を渡すと、線の根元に発車駅名も表示する。
function createTrainGroup(lineData, train, angle, originName) {
  const rad = toRad(angle);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const depMin = toMin(train.dep);
  const startLen = Math.max(0, (depMin - START_TIME_MIN) * PX_PER_MIN);
  const endLen = (toMin(train.arr) - START_TIME_MIN) * PX_PER_MIN;
  const x1 = cos * startLen, y1 = sin * startLen;
  const x2 = cos * endLen, y2 = sin * endLen;

  // 上向き・下向きは縦書き。横書きは左半面なら反転する
  const normalized = ((angle % 360) + 360) % 360;
  const isUpward = normalized >= 317 || normalized <= 47;
  const isDownward = normalized >= 137 && normalized <= 227;
  const isVertical = isUpward || isDownward;
  const isFlipped = !isVertical && normalized > 180;
  const textAngle = isUpward ? angle
    : isDownward ? angle + 180
    : isFlipped ? angle + 90
    : angle - 90;

  const g = svgEl("g", { class: "train-group", "data-dep": depMin });
  g.addEventListener('mouseenter', (e) => showTooltip(e, lineData, train));
  g.addEventListener('mouseleave', hideTooltip);

  // ヒットエリア
  g.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: "transparent", "stroke-width": 20 }));

  // 先細りの線（台形ポリゴン）
  const endHalf = 1.5;
  const startHalf = endHalf / 2;
  const px = Math.cos(rad + Math.PI / 2);
  const py = Math.sin(rad + Math.PI / 2);
  g.appendChild(svgEl("polygon", {
    points: [
      [x1 + px * startHalf, y1 + py * startHalf],
      [x2 + px * endHalf, y2 + py * endHalf],
      [x2 - px * endHalf, y2 - py * endHalf],
      [x1 - px * startHalf, y1 - py * startHalf]
    ].map(point => point.join(',')).join(' '),
    fill: lineData.color,
    class: "train-line"
  }));

  if (originName) {
    // 縦書きは線に沿って少し手前にずらす
    const x = isVertical ? x1 - cos * 4 : x1;
    const y = isVertical ? y1 - sin * 4 : y1;
    const origin = svgEl("text", {
      x, y,
      class: "origin-label",
      "text-anchor": isUpward || isFlipped ? "start" : "end",
      transform: `rotate(${textAngle}, ${x}, ${y})`
    });
    if (isVertical) {
      setVertical(origin);
    } else {
      origin.setAttribute("dx", isFlipped ? 4 : -4);
      origin.setAttribute("dy", 4);
    }
    origin.textContent = originName;
    g.appendChild(origin);
  }

  const dest = svgEl("text", {
    x: x2, y: y2,
    class: "train-text",
    "text-anchor": isUpward || isFlipped ? "end" : "start",
    dx: isVertical ? 0 : isFlipped ? -4 : 4,
    dy: isUpward ? -4 : isDownward ? 4 : 5,
    transform: `rotate(${textAngle}, ${x2}, ${y2})`
  });
  if (isVertical) setVertical(dest);
  dest.textContent = train.dest;
  g.appendChild(dest);

  if (lineData.icon_file) {
    // 駅名の長さを推定して、その先にアイコンを置く
    const size = 14;
    const offset = labelLength(train.dest) - size / 2;
    const cx = x2 + cos * offset;
    const cy = y2 + sin * offset;
    g.appendChild(svgEl("image", {
      href: BASE + lineData.icon_file,
      width: size, height: size,
      x: cx - size / 2, y: cy - size / 2,
      transform: `rotate(${textAngle}, ${cx}, ${cy})`,
      class: "line-icon"
    }));
  }

  return g;
}

// 同じ路線の終電は、少しずつ角度をずらす
function trainAngle(baseAngle, i, count) {
  const TRAIN_SPREAD = 3;
  return baseAngle + (i - (count - 1) / 2) * TRAIN_SPREAD;
}

// 1路線分の終電を、baseAngle を中心に少しずつ角度をずらして描画
function renderLine(group, lineData, baseAngle, originName) {
  lineData.trains.forEach((train, i) => {
    const angle = trainAngle(baseAngle, i, lineData.trains.length);
    group.appendChild(createTrainGroup(lineData, train, angle, originName));
  });
}

function renderFireworks(station) {
  fwLinesGroup.innerHTML = '';
  DayType.linesOf(station).forEach(line => renderLine(fwLinesGroup, line, line.angle));
}

// 赤い円を広げ、発車済みの終電をグレーアウトする
function updateDeadline(group, circle, currentMin) {
  // 24:50〜25:20で円をフェードアウト
  const FADE_START = 24 * 60 + 50;
  const FADE_END = 25 * 60 + 20;
  const fade = (currentMin - FADE_START) / (FADE_END - FADE_START);

  circle.setAttribute("r", Math.max(0, currentMin - START_TIME_MIN) * PX_PER_MIN);
  circle.style.opacity = Math.min(1, Math.max(0, 1 - fade));

  for (const train of group.children) {
    const isGone = currentMin > Number(train.dataset.dep);
    train.querySelectorAll('.train-line, .train-text, .origin-label, .line-icon')
      .forEach(el => el.classList.toggle('gone', isGone));
  }
}

function updateTime() {
  const currentMin = parseInt(timeSlider.value);
  if (!liveMode) clockDisplay.textContent = toStr(currentMin);

  if (currentMode === 'detail') updateDeadline(fwLinesGroup, deadlineCircle, currentMin);
  if (currentMode === 'yamanote') updateDeadline(yamanoteLinesGroup, yamanoteDeadlineCircle, currentMin);
}

function toMin(str) {
  let [h, m] = str.split(':').map(Number);
  if (h < 4) h += 24; return h * 60 + m;
}
function toStr(min) {
  let h = Math.floor(min / 60); let m = min % 60;
  // 25時間表記（24時以降もそのまま表示）
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

// 山手線モード表示
function showYamanoteMode(skipUrlUpdate) {
  if (currentMode === 'yamanote') return;
  currentMode = 'yamanote';
  document.body.classList.add('mode-yamanote');
  backBtn.classList.remove('visible'); // トップなのでBackボタンは非表示

  // URL更新
  if (!skipUrlUpdate) {
    updateUrl('');
  }

  // 時刻をリセット
  timeSlider.value = timeSlider.min;
  yamanoteDeadlineCircle.setAttribute("r", 0);

  // ビューをリセット
  currentScale = 1;
  currentTranslateX = 0;
  currentTranslateY = 0;
  updateTransform();
  worldGroup.style.transform = `translate(0px, 0px) scale(2.0)`;

  renderTimeGrid(yamanoteGrid);
  renderYamanoteLines();
  updateTime();
}

// 山手線モード用路線描画（新宿方向から反時計回りに等間隔）
function renderYamanoteLines() {
  yamanoteLinesGroup.innerHTML = '';

  const lines = masterData.stations
    .filter(station => station.type === 'yamanote')
    .flatMap(station => DayType.linesOf(station).map(line => ({ station, line })));

  lines.forEach(({ station, line }, i) => {
    renderLine(yamanoteLinesGroup, line, 270 - (360 / lines.length) * i, station.name);
  });
}

timeSlider.addEventListener('input', updateTime);

// 平日・土休日を切り替えたら、時刻と表示位置はそのままで線だけ描き直す
DayType.onChange(() => {
  if (liveMode && DayType.current !== DayType.today()) stopLiveMode();
  hideTooltip();
  if (currentMode === 'detail') renderFireworks(masterData.stations.find(s => s.id === activeStationId));
  if (currentMode === 'yamanote') renderYamanoteLines();
  updateTime();
});

// 画面の切り替えボタンに、いまの画面を示す
function updateModeNav() {
  showModeNav(currentMode === 'yamanote' ? 'yamanote' : 'station');
  updateTitle();
}

// タブや共有のタイトル。最初に開いたときの分は functions/station/[[id]].js が入れる
function updateTitle() {
  if (currentMode === 'yamanote') {
    document.title = '東京終電マップ｜TOKYO LAST TRAIN MAP';
    return;
  }
  const station = currentMode === 'detail' && masterData.stations.find(s => s.id === activeStationId);
  document.title = `${station ? `${station.name}の終電` : '駅ごとの終電'}｜東京終電マップ`;
}

// 画面とURL（BASE からの位置）
//   /                    山手線
//   /station             駅ごと（駅を選ぶ）
//   /station/shinjuku    駅ごと（新宿）
//   /map                 地図（map.html）
function updateUrl(path) {
  history.pushState(null, '', BASE + path);
  updateModeNav();
}

// 以前のURL（# を使ったものと、つづりを間違えていた赤羽）は、いまのURLに置き換える
function replaceOldUrl() {
  const old = location.hash.match(/^#(map|station\/(.+))$/);
  if (old) history.replaceState(null, '', BASE + (old[2] ? `station/${old[2]}` : 'station'));
  if (location.pathname.startsWith(BASE + 'station/akanabe')) history.replaceState(null, '', BASE + 'station/akabane');
}

// URLに合わせて画面を切り替える
function showByUrl() {
  replaceOldUrl();
  const [page, stationId] = location.pathname.slice(BASE.length).split('/').filter(Boolean);
  const station = masterData.stations.find(s => s.id === stationId && s.lines && s.lines.length > 0);

  if (page === 'station' && station) {
    if (currentMode !== 'detail' || activeStationId !== station.id) {
      leaveMode();
      focusStation(station, true); // skipUrlUpdate = true
    }
  } else if (page === 'station') {
    if (stationId) history.replaceState(null, '', BASE + 'station'); // ない駅のとき
    if (currentMode !== 'galaxy') {
      resetToMap(true); // skipUrlUpdate = true
    } else {
      showGuideText();
    }
  } else if (currentMode !== 'yamanote') {
    leaveMode();
    stopPlay();
    showYamanoteMode(true); // skipUrlUpdate = true
  }
  updateModeNav();
}

// 次の画面に移る前に、いまの画面の状態を消す
function leaveMode() {
  currentMode = 'galaxy';
  document.body.classList.remove('mode-detail', 'mode-yamanote');
}

window.addEventListener('popstate', showByUrl);

// 山手線と駅ごとは同じページなので、読み込み直さずに切り替える
document.querySelectorAll('#mode-nav a').forEach(a => {
  if (a.dataset.mode === 'map') return;
  a.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // 新しいタブで開くとき
    event.preventDefault();
    if (a.pathname !== location.pathname) history.pushState(null, '', a.pathname);
    showByUrl();
  });
});

// モーダル表示/非表示
function showModal() {
  document.getElementById('modal-overlay').classList.add('visible');
}

function hideModal(event) {
  if (!event || event.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').classList.remove('visible');
  }
}

// ESCキーでモーダルを閉じる
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideModal();
  }
});

// 初期化
init().then(() => {
  // 開いたURLの画面を表示
  showByUrl();
});
