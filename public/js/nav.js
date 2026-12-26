// 画面の切り替えメニュー（全画面共通）。いまの画面を示す白い印を、押した先へすべらせる
// 地図は別のページなので、ページをまたぐときは、移る直前の印の位置から続きを動かす

// このサイトが置かれている場所。ルートなら「/」、別のサイトの下に置いたら「/tokyo-last-train/」など
const BASE = new URL('..', document.currentScript.src).pathname;

const { showModeNav } = (() => {
  const SAVE_KEY = 'modeNavPill';
  const CONTINUE_MS = 3000;   // ページの移動にこれより長くかかったら、続きは動かさない

  const nav = document.getElementById('mode-nav');
  const links = [...nav.querySelectorAll('a')];
  for (const link of [...links, ...document.querySelectorAll('link[rel$="icon"]')]) link.href = link.href;   // 画面を切り替えてURLが変わっても、行き先が変わらないようにする
  const pill = document.createElement('span');
  pill.className = 'pill';
  nav.prepend(pill);
  let page = null;   // いま表示している画面

  // 位置は、上から何番目か（0〜2）で表す
  const place = at => { pill.style.transform = `translateY(${at * 100}%)`; };

  function placeAtOnce(at) {
    pill.style.transition = 'none';
    place(at);
    pill.getBoundingClientRect();   // ここで位置を確定させてから、動きを戻す
    pill.style.transition = '';
  }

  function moveTo(mode) {
    for (const link of links) {
      if (link.dataset.mode === mode) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    place(links.findIndex(link => link.dataset.mode === mode));
  }

  function takeSaved() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SAVE_KEY));
      sessionStorage.removeItem(SAVE_KEY);
      return saved && Date.now() - saved.time < CONTINUE_MS ? saved.at : null;
    } catch {
      return null;
    }
  }

  function showModeNav(mode) {
    if (pill.hidden) {
      placeAtOnce(links.findIndex(link => link.dataset.mode === mode));
      pill.hidden = false;
    }
    page = mode;
    moveTo(mode);
  }

  // 前のページの続きがあればその位置に、なければ画面が決まるまで出さない
  const start = takeSaved();
  if (start !== null) placeAtOnce(start);
  pill.hidden = start === null;

  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    moveTo(link.dataset.mode);
  });

  window.addEventListener('pagehide', () => {
    const at = new DOMMatrix(getComputedStyle(pill).transform).f / pill.offsetHeight;
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ at, time: Date.now() }));
    } catch { /* 保存できないときは、動かさずに表示する */ }
  });

  // 「戻る」で前のページがそのまま出てきたとき
  window.addEventListener('pageshow', event => {
    if (!event.persisted || page === null) return;
    const at = takeSaved();
    if (at !== null) placeAtOnce(at);
    moveTo(page);
  });

  return { showModeNav };
})();
