// 平日・土休日の切り替え（全画面共通）。data.js の各路線は、平日を trains、土休日を holiday に持つ
// 最初は、いまの日付のダイヤを選ぶ。手で選んだものは、同じ日のうちはページを移っても保つ

const DayType = (() => {
  const SAVE_KEY = 'dayType';
  const LISTS = { weekday: 'trains', holiday: 'holiday' };
  const box = document.getElementById('day-switch');
  const buttons = [...box.querySelectorAll('button')];
  const listeners = [];

  // 終電の時間帯は日付をまたぐので、午前4時までは前の日とみなす
  function serviceDate() {
    const d = new Date(Date.now() - 4 * 3600 * 1000);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  // 国民の祝日（振替休日・国民の休日を除く）
  function isNamedHoliday(date) {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const nthMonday = date.getDay() === 1 ? Math.ceil(d / 7) : 0;
    const equinox = base => Math.floor(base + 0.242194 * (y - 1980)) - Math.floor((y - 1980) / 4);
    return ['1/1', '2/11', '2/23', '4/29', '5/3', '5/4', '5/5', '8/11', '11/3', '11/23'].includes(`${m}/${d}`)
      || (nthMonday === 2 && (m === 1 || m === 10))
      || (nthMonday === 3 && (m === 7 || m === 9))
      || (m === 3 && d === equinox(20.8431))
      || (m === 9 && d === equinox(23.2488));
  }

  function isHoliday(date) {
    const shifted = days => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
    if (isNamedHoliday(date)) return true;
    // 振替休日: 日曜から祝日が続いた次の日
    for (let back = 1; isNamedHoliday(shifted(-back)); back++) {
      if (shifted(-back).getDay() === 0) return true;
    }
    return isNamedHoliday(shifted(-1)) && isNamedHoliday(shifted(1));   // 祝日にはさまれた日
  }

  function typeOf(date) {
    const monthDay = (date.getMonth() + 1) * 100 + date.getDate();
    const yearEnd = monthDay >= 1230 || monthDay <= 103;   // 年末年始は、多くの会社が土休日ダイヤ
    return yearEnd || date.getDay() % 6 === 0 || isHoliday(date) ? 'holiday' : 'weekday';
  }

  const today = () => typeOf(serviceDate());

  function load() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SAVE_KEY));
      if (saved && saved.date === serviceDate().getTime() && LISTS[saved.type]) return saved.type;
    } catch { /* 読めないときは、きょうのダイヤにする */ }
    return today();
  }

  let current = load();

  function show() {
    box.dataset.day = current;
    for (const button of buttons) button.setAttribute('aria-pressed', button.value === current);
  }

  function set(type) {
    if (type === current) return;
    current = type;
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ type, date: serviceDate().getTime() }));
    } catch { /* 保存できなくても、この画面では切り替わる */ }
    show();
    for (const listener of listeners) listener();
  }

  for (const button of buttons) button.addEventListener('click', () => set(button.value));
  show();

  return {
    set,
    today,
    typeOf,
    get current() { return current; },
    onChange: listener => listeners.push(listener),
    // 選んでいるダイヤの路線。その日のデータがない路線は除く
    linesOf: station => (station.lines || [])
      .filter(line => line[LISTS[current]])
      .map(line => ({ ...line, trains: line[LISTS[current]] }))
  };
})();
