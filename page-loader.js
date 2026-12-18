// 一般換頁的簡單 loader：依「要去的頁面」換中間的小動畫與文字；底色白天、夜晚各一種（和開場動畫一樣）。
// - 點站內連結（或呼叫 PickMeLoader.go(url)）時，loader 從下方捲上來蓋住畫面再換頁
// - 新頁面一開始就先蓋著同一款 loader，載入好後往上捲走，看起來像同一張布幕滑過
// - 首頁 ↔ 工具介紹頁（from=home / from=tool-intro）有自己的滑動動畫，不經過這裡
// - 進入網站時的滿版遊樂園開場在 opening-loader.js，與這裡無關
(() => {
  'use strict';
  if (window.PickMeLoader) return;

  const scriptUrl = document.currentScript?.src || location.href;
  const asset = (path) => new URL(path, scriptUrl).href;
  const gameFolders = ['tool', 'challenge', 'draw', 'food', 'gift', 'outfit', 'travel'];
  const currentPath = location.pathname.split('/').filter(Boolean);
  if (gameFolders.includes((currentPath[currentPath.length - 2] || '').toLowerCase())
    && /\.html$/i.test(currentPath[currentPath.length - 1] || '')) {
    const shareScript = document.createElement('script');
    shareScript.src = asset('share-results.js?v=share2');
    shareScript.defer = true;
    document.head.appendChild(shareScript);
  }
  const KEY = 'pickme_page_loader';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COVER_MS = reduceMotion ? 80 : 620;    // 蓋住畫面所需時間
  const MIN_SHOW_MS = reduceMotion ? 0 : 380;  // 新頁面上至少停留
  const MAX_WAIT_MS = 2600;                    // 新頁面資源太慢時，最多等這麼久就捲走

  // 只在獨立頁面或網站外殼（index.html）的內容框裡運作；首頁裡的小 iframe 等不處理
  let embedded = false;
  try {
    embedded = window.top !== window && window.name !== 'pickme-app-content';
  } catch (error) {
    embedded = true;
  }

  const TOPICS = {
    food: '三餐吃什麼', travel: '假日去哪逛', draw: '畫畫沒靈感',
    challenge: '社牛大挑戰', gift: '送禮靈感', outfit: '穿什麼',
  };
  const TYPES = {
    home: { text: '回到遊樂園' },
    topics: { text: '翻開主題手冊' },
    intro: { text: '工具們集合囉' },
    account: { text: '準備你的小天地' },
    tool: { text: '工具準備中' },
    photo: { text: '拍貼機開機中' },
    board: { text: '打開留言板' },
    food: {}, travel: {}, draw: {}, challenge: {}, gift: {}, outfit: {},
  };
  // 底色和開場動畫一樣：白天一種、夜晚一種（與 page-loader.css 一致，用於新頁面一開始的純色遮罩）
  const DAY_BG = '#bfe7fb';
  const NIGHT_BG = '#1d3e60';
  const TOOL_NAMES = {
    dice: '骰子', house: '小黑屋', slot: '拉霸機', claw: '夾娃娃機', popsicle: '冰棒刮刮樂',
    spiral: '螺旋球球', catcher: '食材收集', mole: '打地鼠', sky: '飛行模擬器', fish: '捕魚',
    puzzle: '拼圖', wheel: '轉盤', card: '抽卡機', poke: '戳戳樂', rhythm: '音遊',
    flower: '剝花瓣', gacha: '扭蛋機', maze: '迷宮',
  };
  const TOOL_IMAGES = { sky: 'flight' };

  /* ---------- 依網址判斷要去哪一類頁面 ---------- */
  function describe(href) {
    let url;
    try {
      url = new URL(href, location.href);
    } catch (error) {
      return { type: 'home' };
    }
    const parts = url.pathname.split('/');
    const file = (parts.pop() || 'index.html').toLowerCase();
    const folder = (parts.pop() || '').toLowerCase();
    const category = url.searchParams.get('category') || url.searchParams.get('topic');
    const name = file.replace(/\.html$/, '');

    if (file === 'index.html' || file === 'home.html') return { type: 'home' };
    if (file === 'topics.html') return { type: 'topics' };
    // 工具介紹頁的拍貼機區段（首頁的 Photo 按鈕）用拍貼機的 loader
    if (file === 'tool-intro.html') return { type: url.searchParams.get('at') === 'booth' ? 'photo' : 'intro' };
    if (file === 'photo.html') return { type: url.searchParams.get('view') ? 'board' : 'photo' };
    if (file === 'login.html' || file === 'setting.html') return { type: 'account' };
    if (file === 'select.html') return { type: TOPICS[category] ? category : 'tool' };
    if (TOPICS[folder]) return { type: folder, tool: name.replace(`${folder}-`, '') };
    if (folder === 'tool') return { type: 'tool', tool: name, topic: TOPICS[category] ? category : null };
    return { type: 'home' };
  }

  function messageFor(info) {
    if (info.text) return info.text;
    if (info.tool && TOOL_NAMES[info.tool]) return `前往${TOOL_NAMES[info.tool]}`;
    if (TOPICS[info.type]) return `前往「${TOPICS[info.type]}」`;
    return TYPES[info.type]?.text || '載入中';
  }

  /* ---------- 小動畫（手繪風 SVG） ---------- */
  const INK = '#6b4a3a';
  const svg = (inner) => `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><filter id="pl-rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter></defs><g filter="url(#pl-rough)" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
  const star = (x, y, cls = '') => `<path class="pl-twinkle ${cls}" d="M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd36e" stroke="#e8b33f" stroke-width="1.5"/>`;
  const toolImg = (tool) => `images/tool-${TOOL_IMAGES[tool] || tool}.webp`;

  const DOODLES = {
    // 拍貼機：相機閃一下，拍貼從上方慢慢吐出來
    photo: () => svg(`
      <g class="pl-print">
        <rect x="40" y="10" width="40" height="46" rx="3" fill="#fffdf7" stroke="${INK}" stroke-width="2.5"/>
        <rect x="45" y="15" width="30" height="27" rx="2" fill="#ffd9e4" stroke="${INK}" stroke-width="2"/>
        <circle cx="55" cy="30" r="5" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="66" cy="31" r="5" fill="#ffe08a" stroke="${INK}" stroke-width="1.8"/>
        <path d="M51 34q4 3 8 0M62 35q4 3 8 0" fill="none" stroke="${INK}" stroke-width="1.4"/>
      </g>
      <rect x="18" y="50" width="84" height="56" rx="12" fill="#c7d7ff" stroke="${INK}" stroke-width="3"/>
      <path d="M22 62h76" stroke="#a9bdf5" stroke-width="3"/>
      <rect x="28" y="42" width="20" height="10" rx="3" fill="#a9bdf5" stroke="${INK}" stroke-width="2.5"/>
      <rect x="38" y="47" width="44" height="6" rx="3" fill="#6b5a8f" stroke="${INK}" stroke-width="2"/>
      <circle cx="60" cy="80" r="17" fill="#fffdf7" stroke="${INK}" stroke-width="3"/>
      <circle cx="60" cy="80" r="10" fill="#6b8fd6" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="56" cy="76" r="3" fill="#fff"/>
      <circle cx="90" cy="64" r="4" fill="#ffb3c6" stroke="${INK}" stroke-width="2"/>
      <g class="pl-flash"><path d="M92 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff6c8" stroke="#e8b33f" stroke-width="1.8"/></g>
      ${star(20, 30, 'd2')}`),
    // 留言板：軟木板上釘著拍貼，其中一張輕輕晃
    board: () => svg(`
      <rect x="12" y="22" width="96" height="76" rx="8" fill="#d9ae80" stroke="${INK}" stroke-width="3"/>
      <rect x="18" y="28" width="84" height="64" rx="5" fill="#e6c299" stroke="#c99a68" stroke-width="2" stroke-dasharray="3 4"/>
      <g transform="rotate(-8 34 56)"><rect x="22" y="38" width="24" height="30" rx="2" fill="#fffdf7" stroke="${INK}" stroke-width="2"/><rect x="25" y="41" width="18" height="17" fill="#a9dcf5"/></g>
      <circle cx="34" cy="38" r="3.5" fill="#e5484d" stroke="${INK}" stroke-width="1.5"/>
      <g class="pl-swing" style="transform-origin:60px 36px"><rect x="48" y="38" width="24" height="30" rx="2" fill="#fffdf7" stroke="${INK}" stroke-width="2"/><rect x="51" y="41" width="18" height="17" fill="#ffd9e4"/><path class="pl-pulse" d="M60 52c-3-4-8-1-6 2l6 5 6-5c2-3-3-6-6-2z" fill="#f07fa0"/></g>
      <circle cx="60" cy="36" r="3.5" fill="#ffd36e" stroke="${INK}" stroke-width="1.5"/>
      <g transform="rotate(7 86 60)"><rect x="74" y="44" width="24" height="30" rx="2" fill="#fffdf7" stroke="${INK}" stroke-width="2"/><rect x="77" y="47" width="18" height="17" fill="#d9f3ea"/></g>
      <circle cx="86" cy="44" r="3.5" fill="#7cc4e8" stroke="${INK}" stroke-width="1.5"/>
      <path d="M30 84h22M30 89h14" stroke="#a0754a" stroke-width="2.5"/>
      ${star(100, 16)}${star(18, 108, 'd2')}`),
    home: () => svg(`
      <path d="M60 56 38 104M60 56l22 48M28 104h64" fill="none" stroke="#d9a868" stroke-width="6"/>
      <g class="pl-spin">
        <circle cx="60" cy="56" r="34" fill="none" stroke="#e885a0" stroke-width="5"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return `<path d="M60 56L${(60 + Math.cos(a) * 34).toFixed(1)} ${(56 + Math.sin(a) * 34).toFixed(1)}" stroke="#ffc2d2" stroke-width="3"/><circle cx="${(60 + Math.cos(a) * 34).toFixed(1)}" cy="${(56 + Math.sin(a) * 34).toFixed(1)}" r="7" fill="${['#ffb3c6', '#ffe08a', '#a9dcf5'][i % 3]}" stroke="${INK}" stroke-width="2"/>`; }).join('')}
      </g>
      <circle cx="60" cy="56" r="7" fill="#ffe27a" stroke="#e8b33f" stroke-width="3"/>`),
    topics: () => svg(`
      <path d="M20 42 44 34 70 42 98 34v58l-28 8-26-8-24 8z" fill="#fff4d6" stroke="${INK}" stroke-width="3"/>
      <path d="M44 34v58M70 42v58" stroke="${INK}" stroke-width="2" opacity=".5"/>
      <path d="M28 82q14-16 26-6t26-10 12-14" fill="none" stroke="#7cc46a" stroke-width="3" stroke-dasharray="4 6"/>
      <g class="pl-bob"><path d="M78 20c-9 0-15 7-15 15 0 11 15 24 15 24s15-13 15-24c0-8-6-15-15-15z" fill="#f07fa0" stroke="${INK}" stroke-width="3"/><circle cx="78" cy="35" r="5" fill="#fff"/></g>`),
    account: () => svg(`
      <path class="pl-pulse" d="M60 94C26 72 22 46 40 38c10-4 17 2 20 10 3-8 10-14 20-10 18 8 14 34-20 56z" fill="#ffb3c6" stroke="#d9708f" stroke-width="3.5"/>
      <path d="M44 50q4-6 10-6" fill="none" stroke="#fff" stroke-width="4"/>
      ${star(24, 30)}${star(98, 28, 'd2')}${star(100, 92)}`),
    food: () => svg(`
      <path class="pl-steam" d="M44 42q-6-8 0-14t0-14" fill="none" stroke="#c9b2a2" stroke-width="3.5"/>
      <path class="pl-steam" d="M60 40q-6-8 0-14t0-14" fill="none" stroke="#c9b2a2" stroke-width="3.5"/>
      <path class="pl-steam" d="M76 42q-6-8 0-14t0-14" fill="none" stroke="#c9b2a2" stroke-width="3.5"/>
      <path d="M86 30l18 30M94 26l16 28" stroke="#c98a4a" stroke-width="4"/>
      <path d="M28 60c2-10 12-14 20-10 4-8 18-8 22 0 10-4 20 2 22 10z" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <path d="M22 60h76c0 22-16 36-38 36S22 82 22 60z" fill="#9fd4f0" stroke="${INK}" stroke-width="3.5"/>
      <path d="M32 72h56" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>`),
    travel: () => svg(`
      <g class="pl-drift"><path d="M10 96c0-6 8-8 12-4 2-6 12-6 14 0 6-2 10 4 6 8H12c-2 0-2-2-2-4z" fill="#fff" stroke="#bcd9e6" stroke-width="2.5"/></g>
      <g class="pl-bob">
        <path d="M60 14C38 14 28 32 32 48c4 14 18 22 22 28h12c4-6 18-14 22-28 4-16-6-34-28-34z" fill="#ffb3c6" stroke="${INK}" stroke-width="3"/>
        <path d="M60 14c-9 6-12 22-8 34 3 10 5 20 6 28h4c1-8 3-18 6-28 4-12 1-28-8-34z" fill="#ffe08a" stroke="${INK}" stroke-width="2"/>
        <path d="M54 76l-2 10M66 76l2 10" stroke="${INK}" stroke-width="2.5"/>
        <rect x="50" y="86" width="20" height="14" rx="3" fill="#d9a868" stroke="${INK}" stroke-width="2.5"/>
      </g>
      ${star(98, 30)}`),
    draw: () => svg(`
      <rect x="14" y="28" width="92" height="74" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <path class="pl-line" d="M22 80q14-22 28-6t28-4 22-12" fill="none" stroke="#5fb6e0" stroke-width="5"/>
      <g class="pl-bob"><g transform="translate(86 34) rotate(40)">
        <path d="M0 0l6-4v8z" fill="${INK}"/><rect x="6" y="-5" width="30" height="10" rx="2" fill="#ffd36e" stroke="${INK}" stroke-width="2"/><rect x="34" y="-5" width="8" height="10" rx="2" fill="#f39ab0" stroke="${INK}" stroke-width="2"/>
      </g></g>`),
    challenge: () => svg(`
      <path d="M28 50l36-16v52L28 70z" fill="#ffb07a" stroke="${INK}" stroke-width="3"/>
      <rect x="18" y="50" width="12" height="20" rx="3" fill="#ffd36e" stroke="${INK}" stroke-width="3"/>
      <path d="M38 72l6 18" stroke="${INK}" stroke-width="4"/>
      <path class="pl-wave" d="M74 46q10 14 0 28" fill="none" stroke="#f07fa0" stroke-width="4.5"/>
      <path class="pl-wave d2" d="M84 38q18 22 0 44" fill="none" stroke="#f07fa0" stroke-width="4.5"/>
      <path class="pl-wave d3" d="M94 30q26 30 0 60" fill="none" stroke="#f07fa0" stroke-width="4.5"/>
      ${star(30, 26)}${star(64, 100, 'd2')}`),
    gift: () => svg(`
      <rect x="30" y="58" width="60" height="42" rx="4" fill="#ffb3c6" stroke="${INK}" stroke-width="3"/>
      <rect x="55" y="58" width="10" height="42" fill="#ffe08a" stroke="${INK}" stroke-width="2"/>
      <g class="pl-lid">
        <rect x="26" y="44" width="68" height="15" rx="4" fill="#ff9fbf" stroke="${INK}" stroke-width="3"/>
        <rect x="55" y="44" width="10" height="15" fill="#ffe08a" stroke="${INK}" stroke-width="2"/>
        <path d="M60 44c-8-12-22-12-20-2 1 5 12 4 20 2zM60 44c8-12 22-12 20-2-1 5-12 4-20 2z" fill="#ffe08a" stroke="${INK}" stroke-width="2.5"/>
      </g>
      ${star(22, 34)}${star(100, 30, 'd2')}`),
    outfit: () => svg(`
      <g class="pl-swing">
        <path d="M60 10q9 0 9 8 0 6-9 10v4" fill="none" stroke="#b9824f" stroke-width="3.5"/>
        <path d="M60 32 22 52h76z" fill="none" stroke="#b9824f" stroke-width="3.5"/>
        <path d="M36 50l14-6q10 8 20 0l14 6 12 14-12 8v30H36V72l-12-8z" fill="#a9dcf5" stroke="${INK}" stroke-width="3"/>
        <path d="M50 44q10 10 20 0" fill="none" stroke="${INK}" stroke-width="2.5"/>
        <rect x="64" y="72" width="12" height="12" rx="2" fill="#fff" stroke="${INK}" stroke-width="2"/>
      </g>`),
  };

  function doodleHtml(info) {
    if (info.type === 'tool' && info.tool) {
      return `<img class="pl-tool" src="${asset(toolImg(info.tool))}" alt="" draggable="false">`;
    }
    if (info.type === 'intro' || (info.type === 'tool' && !info.tool)) {
      return `<div class="pl-tools">${['gacha', 'claw', 'wheel'].map((t) => `<img src="${asset(toolImg(t))}" alt="" draggable="false">`).join('')}</div>`;
    }
    return (DOODLES[info.type] || DOODLES.home)();
  }

  /* ---------- 組出 loader ---------- */
  const WAVE = '<path d="M0 0H1440V50C1360 100 1280 100 1200 60S1040 20 960 60 800 110 720 70 560 20 480 60 320 105 240 70 80 30 0 70Z"/>';

  function build(info, state) {
    const type = TYPES[info.type] ? info.type : 'home';
    const el = document.createElement('div');
    el.className = `pickme-loader pickme-loader--${type} ${state}${isNight() ? ' pl-night' : ''}`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <svg class="pickme-loader-wave is-top" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">${WAVE}</svg>
      <div class="pickme-loader-body">
        <div class="pickme-loader-doodle">${doodleHtml({ ...info, type })}</div>
        <p class="pickme-loader-text"></p>
      </div>
      <svg class="pickme-loader-wave is-bottom" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">${WAVE}</svg>`;
    const text = el.querySelector('.pickme-loader-text');
    text.append(messageFor({ ...info, type }));
    for (let i = 0; i < 3; i += 1) {
      const dot = document.createElement('span');
      dot.textContent = '.';
      text.appendChild(dot);
    }
    return el;
  }

  // 白天／夜晚：和網站相同的規則（使用者選的主題優先，沒選就依時間，18:00～6:00 為夜晚）
  const isNight = () => {
    try {
      const saved = localStorage.getItem('pickme_theme');
      if (saved === 'night' || saved === 'day') return saved === 'night';
    } catch (error) {
      // 讀不到設定時依時間判斷
    }
    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
  };

  /* ---------- 離開：蓋住畫面後換頁 ---------- */
  let leaving = false;
  function go(href, options = {}) {
    let url;
    try {
      url = new URL(href, location.href);
    } catch (error) {
      location.href = href;
      return;
    }
    if (leaving) return;
    leaving = true;
    const info = { ...describe(url.href), ...options, href: url.href };
    // 在網站外殼裡：loader 交給外殼顯示，換頁期間一直蓋著，等新頁面載好才捲走（不會閃兩次）
    const shell = shellLoader();
    if (shell) {
      shell.cover(info);
      window.setTimeout(() => location.assign(url.href), COVER_MS);
      return;
    }
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ ...info, t: Date.now() }));
    } catch (error) {
      // 無法記錄也照樣換頁，只是新頁面不會接續動畫
    }
    if (embedded || !document.body) {
      location.assign(url.href);
      return;
    }
    const el = build(info, 'is-below');
    document.body.appendChild(el);
    void el.offsetWidth;
    el.classList.remove('is-below');
    window.setTimeout(() => location.assign(url.href), COVER_MS);
  }

  // 外殼（index.html）提供的 loader；不在外殼裡就是 null
  function shellLoader() {
    try {
      if (window.name === 'pickme-app-content' && window.parent !== window) return window.parent.PickMeShellLoader || null;
    } catch (error) {
      // 不同來源（例如 file://）讀不到外殼
    }
    return null;
  }

  /* ---------- 抵達：先蓋著，載入好後往上捲走 ---------- */
  function readPending() {
    if (shellLoader()) {   // 外殼已經蓋著了，這頁不用再蓋一次
      try { sessionStorage.removeItem(KEY); } catch (error) { /* 忽略 */ }
      return null;
    }
    let pending = null;
    try {
      pending = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      sessionStorage.removeItem(KEY);
    } catch (error) {
      pending = null;
    }
    if (pending && Date.now() - pending.t < 15000) return pending;
    // 舊的 ?curtain=open 網址（書籤、外部連結）也接續動畫
    if (new URLSearchParams(location.search).get('curtain') === 'open') return describe(location.href);
    return null;
  }

  function arrive(pending) {
    const root = document.documentElement;
    const coverColor = DAY_BG;
    // 在 body 出現前先用純色蓋住，避免看到新頁面閃一下
    const early = document.createElement('style');
    early.textContent = `html.pl-arriving::after{content:"";position:fixed;inset:0;z-index:2147483646;background:var(--pl-cover)}`;
    document.head.appendChild(early);
    root.style.setProperty('--pl-cover', coverColor);
    const markNight = () => {
      if (isNight()) root.style.setProperty('--pl-cover', NIGHT_BG);
    };
    markNight();
    root.classList.add('pl-arriving');

    let el;
    let shownAt = 0;
    const show = () => {
      markNight();
      el = build(pending, 'is-instant pl-arrived');
      document.body.appendChild(el);
      root.classList.remove('pl-arriving');
      shownAt = performance.now();
    };
    const leave = () => {
      if (!el || el.classList.contains('is-above')) return;
      const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - shownAt));
      window.setTimeout(() => {
        el.classList.remove('is-instant');
        void el.offsetWidth;
        el.classList.add('is-above');
        el.setAttribute('aria-busy', 'false');
        el.addEventListener('transitionend', () => el.remove(), { once: true });
        window.setTimeout(() => el.remove(), COVER_MS + 400);
      }, wait);
    };

    if (document.body) show();
    else document.addEventListener('DOMContentLoaded', show, { once: true });
    if (document.readyState === 'complete') window.setTimeout(leave, 0);
    else window.addEventListener('load', () => window.setTimeout(leave, 0), { once: true });
    window.setTimeout(() => {
      if (!el) show();
      leave();
    }, MAX_WAIT_MS);
  }

  /* ---------- 自動接手站內連結 ---------- */
  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download') || link.hasAttribute('data-no-loader')) return;
    const target = (link.getAttribute('target') || '').toLowerCase();
    if (target && target !== '_self') return;
    let url;
    try {
      url = new URL(link.href, location.href);
    } catch (error) {
      return;
    }
    if (url.origin !== location.origin || !/\.html$/i.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    const from = url.searchParams.get('from');
    // 首頁↔工具介紹頁有自己的滑動動畫；但標了 data-loader="always" 的連結（首頁的 Tools 按鈕）要顯示 loader，讓工具介紹頁有時間載入
    if ((from === 'home' || from === 'tool-intro') && !link.hasAttribute('data-loader')) return;
    event.preventDefault();
    go(url.href);
  }

  /* ---------- 頁面內自行控制的 loader（例如迷宮頁）：補上小動畫 ---------- */
  function fillStatic() {
    document.querySelectorAll('.pickme-loader.is-static').forEach((el) => el.classList.toggle('pl-night', isNight()));
    document.querySelectorAll('[data-pickme-doodle]').forEach((box) => {
      if (box.childElementCount) return;
      box.innerHTML = doodleHtml({ type: box.getAttribute('data-pickme-doodle') });
    });
  }

  // 樣式表
  if (!document.querySelector('link[href*="page-loader.css"]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = asset('page-loader.css?v=photo');
    document.head.appendChild(css);
  }

  window.PickMeLoader = { go, describe };

  // 直接開啟（沒有網站外殼）的頁面也要跨裝置同步；在外殼裡時由 index.html 負責
  try {
    if (window.top === window && !window.PickooLSync && !document.querySelector('script[src*="cloud-sync.js"]')) {
      const sync = document.createElement('script');
      sync.src = asset('cloud-sync.js');
      document.head.appendChild(sync);
    }
  } catch { /* 忽略 */ }

  /* ---------- 網站外殼（index.html）：換頁時由外殼蓋住內容框，直到新頁面載入完成 ---------- */
  const shellFrame = window.top === window ? document.getElementById('appContent') : null;
  if (shellFrame) {
    let el = null;
    let coveredAt = 0;
    let safety = 0;
    const cover = (info, instant) => {
      if (el) return;   // 已經蓋著
      // 通知外殼要去哪一頁（音樂要不要在 loading 時淡出）
      if (info?.href) window.dispatchEvent(new CustomEvent('pickool:navigate', { detail: { href: info.href } }));
      el = build(info || {}, instant ? 'is-instant pl-arrived' : 'is-below');
      document.body.appendChild(el);
      if (!instant) { void el.offsetWidth; el.classList.remove('is-below'); }
      coveredAt = performance.now() + (instant ? 0 : COVER_MS);
      window.clearTimeout(safety);
      safety = window.setTimeout(uncover, 12000);   // 新頁面一直沒載好時也不要永遠蓋著
    };
    function uncover() {
      const cur = el;
      if (!cur) return;
      el = null;
      window.clearTimeout(safety);
      const wait = Math.max(0, coveredAt + MIN_SHOW_MS - performance.now());
      window.setTimeout(() => {
        cur.classList.remove('is-instant');
        void cur.offsetWidth;
        cur.classList.add('is-above');
        cur.setAttribute('aria-busy', 'false');
        cur.addEventListener('transitionend', () => cur.remove(), { once: true });
        window.setTimeout(() => cur.remove(), COVER_MS + 400);
      }, wait);
    }
    // 頁面載入後，若該頁標了 <meta name="pickool-ready" content="manual">，就等它自己說準備好（done）才捲走
    let waitReady = 0;
    shellFrame.addEventListener('load', () => {
      if (!shellFrame.getAttribute('src') || !el) return;
      let manual = false;
      try { manual = !!shellFrame.contentDocument?.querySelector('meta[name="pickool-ready"][content="manual"]'); } catch (error) { manual = false; }
      if (!manual) { uncover(); return; }
      window.clearTimeout(waitReady);
      waitReady = window.setTimeout(uncover, 8000);   // 最多等 8 秒
    });
    const done = () => { window.clearTimeout(waitReady); uncover(); };
    window.PickMeShellLoader = { cover, uncover, done, active: () => !!el };
    // 重新整理首頁以外的頁面：不播開場動畫，用一般 loader 蓋到頁面載好
    if (!window.__pickoolOpening) {
      const page = new URLSearchParams(location.search).get('page') || 'home.html';
      cover(describe(new URL(page, location.href).href), true);
    }
    return;
  }

  if (!embedded) {
    const pending = readPending();
    if (pending) arrive(pending);
    document.addEventListener('click', onClick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillStatic, { once: true });
  else fillStatic();

  // 從上一頁「返回」時（瀏覽器快取的頁面），把離開時蓋上的 loader 拿掉
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    leaving = false;
    document.documentElement.classList.remove('pl-arriving');
    document.querySelectorAll('.pickme-loader:not(.is-static)').forEach((el) => el.remove());
  });
})();
