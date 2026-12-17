/* 首頁 → 工具介紹頁：和工具介紹頁滑到 footer 一樣的手勢
   - 滑鼠滾輪往下（手機用手指往左滑），首頁會跟著移動，右邊緣是柔和的漸層
   - 停下來 60ms 就依剛才的方向決定：往前超過一點點就滑過去，否則彈回
   - 滑過去後換到工具介紹頁，工具介紹頁從右邊滑進來，左邊緣同樣是漸層 */
(() => {
  'use strict';

  const home = document.querySelector('.home-experience');
  if (!home) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let off = 0;          // 目前位移（px，≤ 0）
  let tgt = 0;          // 目標位移
  let lastInput = 0;
  let lastDir = 0;      // < 0：往工具介紹頁；> 0：往回
  let lastTgt = 0;
  let drag = null;      // { id, x, y, mode }
  let committed = false;
  let navigating = false;
  let suppressClick = false;
  let raf = 0;

  const W = () => window.innerWidth || 1;
  const clampT = () => { tgt = Math.max(-W(), Math.min(0, tgt)); };
  const noteInput = () => {
    const d = tgt - lastTgt;
    if (Math.abs(d) > 0.5) lastDir = Math.sign(d);
    lastTgt = tgt;
    lastInput = performance.now();
    kick();
  };

  function apply() {
    const p = Math.min(1, Math.max(0, -off / W()));
    if (off < -0.5) {
      home.style.transform = `translateX(${off.toFixed(2)}px)`;
      // 一開始滑動，右邊緣就很快變成柔和的漸層（和 footer 滑進來的邊緣一樣）
      home.style.setProperty('--hi-edge', Math.max(0, 1 - p / 0.12).toFixed(3));
      home.classList.add('is-sliding');
    } else {
      home.style.transform = '';
      home.classList.remove('is-sliding');
    }
  }

  function go() {
    if (navigating) return;
    navigating = true;
    window.location.assign('tool-intro.html?from=home');
  }

  function tick() {
    raf = 0;
    // 停下來就決定要滑過去還是彈回
    // 滑鼠滾輪一格一格滾時，兩格之間可能隔比較久：往前滾一格（約 6%）就算要過去
    if (!drag && !committed && tgt < -0.5 && tgt > -W() + 0.5 && performance.now() - lastInput > 90) {
      const p = -tgt / W();
      const forward = lastDir < 0 ? p > 0.06 : p > 0.94;
      tgt = forward ? -W() : 0;
      lastTgt = tgt;
    }
    if (!drag && tgt <= -W() + 0.5) committed = true;
    off += (tgt - off) * (drag ? 0.35 : 0.2);
    if (Math.abs(tgt - off) < 0.4) off = tgt;
    apply();
    if (committed && off <= -W() + 1) {
      go();
      return;
    }
    if (off !== tgt || drag || (tgt < 0 && !committed)) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  /* ---------- 拖曳（手指、滑鼠） ---------- */
  const onDown = (event) => {
    if (navigating || committed || event.button !== 0 || event.isPrimary === false) return;
    // 電腦用滑鼠滾輪就好；拖曳只留給手機、平板的手指滑動
    if (event.pointerType === 'mouse') return;
    // 主題切換、音樂按鈕上開始的拖曳不換頁；其他地方（包含手機版的摩天輪）往左滑都可以換頁
    if (event.target instanceof Element && event.target.closest('.theme-toggle, .music-toggle')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, base: tgt, mode: '' };
  };
  const onMove = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.mode) {
      if (Math.hypot(dx, dy) < 8) return;
      drag.mode = dx < 0 && Math.abs(dx) > Math.abs(dy) * 1.25 ? 'slide' : 'none';
      if (drag.mode === 'slide') suppressClick = true;
    }
    if (drag.mode !== 'slide') return;
    tgt = drag.base + dx;
    clampT();
    noteInput();
  };
  const onUp = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const slid = drag.mode === 'slide';
    drag = null;
    if (slid) {
      lastInput = performance.now();
      kick();
      setTimeout(() => { suppressClick = false; }, 0);
    }
  };

  const bind = (target, win) => {
    target.addEventListener('pointerdown', onDown, { passive: true });
    win.addEventListener('pointermove', onMove, { passive: true });
    win.addEventListener('pointerup', onUp, { passive: true });
    win.addEventListener('pointercancel', onUp, { passive: true });
    // 拖完放開時不要觸發連結
    target.addEventListener('click', (event) => {
      if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; }
    }, true);
  };
  bind(home, window);
  home.querySelectorAll('iframe').forEach((frame) => {
    const bindFrame = () => {
      const body = frame.contentDocument?.body;
      const win = frame.contentWindow;
      if (body && win && !body.dataset.homeSwipe) {
        body.dataset.homeSwipe = '1';
        bind(body, win);
        win.addEventListener('wheel', onWheel, { passive: false });
      }
    };
    frame.addEventListener('load', bindFrame);
    bindFrame();
  });

  /* ---------- 滾輪：往下滾＝往工具介紹頁 ---------- */
  // 首頁的雲霄飛車是嵌入的子頁面：滑鼠停在它上面時滾輪事件會先到子頁面，所以兩邊都要聽
  function onWheel(event) {
    if (navigating || committed || event.ctrlKey) return;
    let d = event.deltaY + event.deltaX;
    if (event.deltaMode === 1) d *= 16;          // 以「行」為單位的滾輪（Firefox 等）
    if (tgt === 0 && d <= 0) return;             // 已經在首頁最左邊，往回滾不用處理
    event.preventDefault();
    tgt -= d;
    clampT();
    noteInput();
  }
  window.addEventListener('wheel', onWheel, { passive: false });

  window.addEventListener('pageshow', () => {
    navigating = false;
    committed = false;
    drag = null;
    off = tgt = lastTgt = 0;
    apply();
    document.body.classList.remove('is-leaving-for-tool-intro');
  });

  if (reduce) {
    // 減少動態效果：不跟著手勢移動，夠遠就直接換頁
    home.style.transition = 'none';
  }
})();
