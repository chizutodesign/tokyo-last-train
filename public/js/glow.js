// 終電が着いた駅の光。豆電球のように、ふわっと灯り、光が広がりながら薄れて消える
//
// 光の強さは現実と同じく上限なしで扱い、最後に写真のように明るさを丸める。
// 中心の電球（暖かい白）と、そのまわりに広がる光（路線の色）を足し合わせている。
const Glow = (() => {
  const SIZE = 80;       // 絵の一辺（px）。引き伸ばして使う
  const FRAMES = 16;     // 灯ってから消えるまでのコマ数。間は混ぜてなめらかにする
  const HALF = SIZE / 2;

  const toLinear = v => (v / 255) ** 2.2;
  const smooth = v => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

  function paintFrame(color, frame, wide) {
    const time = frame / (FRAMES - 1);
    // まわりの光：小さく生まれ、広がりながら薄れる
    // wide は、列車そのものが初めから広く光って消える形
    const spread = wide ? 0.34 : 0.07 + 0.4 * (1 - (1 - time) ** 2);
    const halo = wide ? 1.3 * smooth(time / 0.15) * (1 - time) ** 1.6 : 0.8 * smooth(time / 0.2) * (1 - time) ** 1.9;
    // 電球：すぐに灯り、冷めるにつれて白から橙に変わって、先に消える
    const heat = wide ? 0 : smooth(time / 0.12) * (1 - smooth((time - 0.12) / 0.6));
    const bulb = [1, 0.3 + 0.4 * heat, 0.06 + 0.3 * heat].map(v => v * 5 * heat ** 1.5);

    const rgb = [1, 3, 5].map(i => toLinear(parseInt(color.slice(i, i + 2), 16)));
    const top = Math.max(...rgb);
    const light = rgb.map(v => (v / top * 0.9 + 0.1) * halo);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d');
    const image = context.createImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const r = Math.hypot(i % SIZE + 0.5 - HALF, Math.floor(i / SIZE) + 0.5 - HALF) / HALF;
      if (r >= 1) continue;
      const edge = (1 - r * r) ** 2;
      const near = edge / (1 + (r / 0.055) ** 2) ** 2;
      const far = edge / (1 + (r / spread) ** 2) ** 2;
      const out = light.map((v, c) => (1 - Math.exp(-v * far - bulb[c] * near)) ** (1 / 2.2));
      const alpha = Math.max(...out);
      if (!alpha) continue;
      for (let c = 0; c < 3; c++) image.data[i * 4 + c] = out[c] / alpha * 255;
      image.data[i * 4 + 3] = alpha * 255 + Math.random() - 0.5;   // 暗い所に縞が出ないよう、わずかに散らす
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  const frames = new Map();
  function frameOf(color, frame, wide) {
    const key = `${color}/${frame}/${wide}`;
    if (!frames.has(key)) frames.set(key, paintFrame(color, frame, wide));
    return frames.get(key);
  }

  // time は 0（灯り始め）から 1（消える）まで
  function draw(pen, x, y, radius, color, time, wide = false) {
    const position = time * (FRAMES - 1);
    const frame = Math.floor(position);
    pen.save();
    pen.globalCompositeOperation = 'screen';   // 光どうしが重なると明るくなる（白飛びはしない）
    for (const [n, share] of [[frame, 1 - (position - frame)], [frame + 1, position - frame]]) {
      if (n >= FRAMES || !share) continue;
      pen.globalAlpha = share;
      pen.drawImage(frameOf(color, n, wide), x - radius, y - radius, radius * 2, radius * 2);
    }
    pen.restore();
  }

  // 再生中に引っかからないよう、手の空いたときに少しずつ作っておく
  function prepare(colors, wide = false) {
    const queue = [...new Set(colors)].flatMap(color => Array.from({ length: FRAMES }, (_, n) => [color, n]));
    const idle = window.requestIdleCallback || (run => setTimeout(() => run({ timeRemaining: () => 4 }), 30));
    const work = deadline => {
      do {
        const next = queue.shift();
        if (!next) return;
        frameOf(...next, wide);
      } while (deadline.timeRemaining() > 3);
      idle(work);
    };
    idle(work);
  }

  return { draw, prepare };
})();
