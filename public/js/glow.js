// 終電が着いた駅の光
//
// ぼかした円を重ねるのではなく、カメラに写る光を計算して絵にする。
// - 光の強さは現実と同じく上限なしで扱い、最後に写真のように明るさを丸める。強い所は自然に白くなる
// - 時間とともに光が拡散する。広がるほど中心は弱くなる
const Glow = (() => {
  const SIZE = 80;      // 絵の一辺（px）。引き伸ばして使う
  const FRAMES = 12;     // 光り始めから消えるまでのコマ数。間は混ぜてなめらかにする
  const HALF = SIZE / 2;

  // 筋の長さ。角度ごとに不ぞろいにする
  const RAYS = Array.from({ length: 26 }, (_, i) => {
    const random = n => Math.abs(Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1;
    return { angle: random(1) * Math.PI * 2, width: 0.012 + 0.03 * random(2), length: 0.25 + 0.75 * random(3) ** 2 };
  });

  // 中心からの距離と、筋の強さは全コマで同じなので、先に計算しておく
  let field;
  function buildField() {
    const radius = new Float32Array(SIZE * SIZE);
    const streak = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < radius.length; i++) {
      const x = (i % SIZE + 0.5 - HALF) / HALF;
      const y = (Math.floor(i / SIZE) + 0.5 - HALF) / HALF;
      const r = Math.hypot(x, y);
      radius[i] = r;
      const angle = Math.atan2(y, x);
      for (const ray of RAYS) {
        const turn = Math.atan2(Math.sin(angle - ray.angle), Math.cos(angle - ray.angle));
        const across = turn / (ray.width + 0.012 / (r + 0.02));
        streak[i] += Math.exp(-across * across) * Math.exp(-r / (0.28 * ray.length));
      }
    }
    return { radius, streak };
  }

  const toLinear = v => (v / 255) ** 2.2;

  function paintFrame(color, frame, rays) {
    field ||= buildField();
    const time = frame / (FRAMES - 1);
    const core = 0.045 + 0.2 * time ** 0.7;                 // 光の広がり
    const power = 7 * Math.exp(-3.6 * time) * (1 - time ** 3) * (0.045 / core) ** 0.5;
    const rgb = [1, 3, 5].map(i => toLinear(parseInt(color.slice(i, i + 2), 16)));
    const top = Math.max(...rgb);
    const light = rgb.map(v => v / top * 0.94 + 0.06);      // どの色の光にも、わずかに白が混じる

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d');
    const image = context.createImageData(SIZE, SIZE);
    for (let i = 0; i < field.radius.length; i++) {
      const r = field.radius[i];
      if (r >= 1) continue;
      const edge = (1 - r * r) ** 2;
      let strength = power * edge / (1 + (r / core) ** 2) ** 1.5;
      if (rays) strength += power * 0.1 * edge * field.streak[i];
      const out = light.map(v => (1 - Math.exp(-strength * v)) ** (1 / 2.2));
      const alpha = Math.max(...out);
      if (!alpha) continue;
      for (let c = 0; c < 3; c++) image.data[i * 4 + c] = out[c] / alpha * 255;
      image.data[i * 4 + 3] = alpha * 255 + Math.random() - 0.5;   // 暗い所に縞が出ないよう、わずかに散らす
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  const frames = new Map();
  function frameOf(color, frame, rays) {
    const key = `${color}/${frame}/${rays}`;
    if (!frames.has(key)) frames.set(key, paintFrame(color, frame, rays));
    return frames.get(key);
  }

  // time は 0（光り始め）から 1（消える）まで
  function draw(pen, x, y, radius, color, time, { rays = false, turn = 0 } = {}) {
    const position = time * (FRAMES - 1);
    const frame = Math.floor(position);
    const rise = Math.min(1, time / 0.03);
    pen.save();
    pen.translate(x, y);
    if (rays) pen.rotate(turn);
    pen.globalCompositeOperation = 'screen';   // 光どうしが重なると明るくなる（白飛びはしない）
    for (const [n, share] of [[frame, 1 - (position - frame)], [frame + 1, position - frame]]) {
      if (n >= FRAMES || !share) continue;
      pen.globalAlpha = rise * share;
      pen.drawImage(frameOf(color, n, rays), -radius, -radius, radius * 2, radius * 2);
    }
    pen.restore();
  }

  // 再生中に引っかからないよう、手の空いたときに少しずつ作っておく
  function prepare(colors, rays) {
    const queue = [...new Set(colors)].flatMap(color => Array.from({ length: FRAMES }, (_, n) => [color, n]));
    const idle = window.requestIdleCallback || (run => setTimeout(() => run({ timeRemaining: () => 4 }), 30));
    const work = deadline => {
      do {
        const next = queue.shift();
        if (!next) return;
        frameOf(...next, rays);
      } while (deadline.timeRemaining() > 3);
      idle(work);
    };
    idle(work);
  }

  return { draw, prepare };
})();
