// 進入網站（首頁）時的滿版開場動畫。重新整理其他頁面時不播（index.html 的小段程式會把開場拿掉）。
// 流程：
// 1) 開場畫面（loading.html）在背景準備好才淡入，並通知外殼 ready → 這時才開始載入首頁，避免兩邊搶資源
// 2) 小火車從最左邊開到最右邊，開完一趟通知 ride
// 3) 小火車開完、首頁也載好了，開場才往上捲起；首頁還沒好就繼續開下一趟，一直到載好為止
(() => {
  'use strict';

  const opening = document.getElementById('openingLoader');
  const app = document.getElementById('appContent');
  if (!opening || !window.__pickoolOpening) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const READY_TIMEOUT = 3500;   // 開場畫面遲遲沒準備好時，最多等這麼久就開始載入首頁
  const RIDE_TIMEOUT = 9000;    // 沒收到「開完一趟」時，最多等這麼久
  const MAX_WAIT = 20000;       // 首頁遲遲沒載完時，最多等這麼久就先打開
  let appStarted = false;
  let appReady = false;
  let rideDone = reduceMotion;
  let closed = false;

  const startApp = () => {
    if (appStarted || !app) return;
    appStarted = true;
    app.addEventListener('load', () => {
      if (!app.getAttribute('src')) return;
      appReady = true;
      // 告訴開場畫面首頁好了，可以掀開布幕讓小火車出發
      try { opening.querySelector('.pickme-opening-scene')?.contentWindow?.postMessage({ type: 'pickool-opening', appLoaded: true }, location.origin); } catch (error) { /* 忽略 */ }
      maybeClose();
    });
    app.src = window.__pickoolOpeningSrc || 'home.html';
  };

  const close = () => {
    if (closed) return;
    closed = true;
    opening.setAttribute('aria-busy', 'false');
    opening.classList.add('done');
    // 開場時外殼自己的游標可能還亮著；捲走後滑鼠在網站內容裡，由內容頁的游標接手
    document.querySelector('.pm-cur')?.classList.remove('on');
    const remove = () => {
      opening.remove();
      document.querySelector('.pm-cur')?.classList.remove('on');
    };
    opening.addEventListener('transitionend', (event) => {
      if (event.target === opening && event.propertyName === 'transform') remove();
    });
    window.setTimeout(remove, reduceMotion ? 100 : 1400);
    try {
      app?.focus({ preventScroll: true });
    } catch (error) {
      // 焦點移不過去也不影響使用
    }
  };

  function maybeClose() {
    if (appReady && rideDone) close();
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.data?.type !== 'pickool-opening') return;
    if (event.data.ready) startApp();
    if (event.data.ride) { rideDone = true; maybeClose(); }
  });
  window.setTimeout(startApp, READY_TIMEOUT);
  window.setTimeout(() => { rideDone = true; maybeClose(); }, RIDE_TIMEOUT);
  window.setTimeout(() => { startApp(); close(); }, MAX_WAIT);

  // 跳過：首頁還沒載好的話，改用一般 loader 蓋到載好為止
  opening.querySelector('.pickme-opening-skip')?.addEventListener('click', () => {
    startApp();
    if (!appReady) window.PickMeShellLoader?.cover(window.PickMeLoader?.describe(new URL('home.html', location.href).href), true);
    close();
  });
})();
