// 進入網站時的開場動畫：每次進入或重新整理 index.html 都會播放。
// 等網站內容（#appContent）載入完成，而且動畫至少播放 MIN_SHOW 毫秒後，才把開場捲起。
(() => {
  'use strict';

  const opening = document.getElementById('openingLoader');
  const app = document.getElementById('appContent');
  if (!opening) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIN_SHOW = reduceMotion ? 800 : 2600;
  const MAX_WAIT = 10000; // 內容遲遲沒載完時，最多等這麼久就先打開
  const startedAt = performance.now();
  let appReady = false;
  let closed = false;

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

  const closeWhenReady = () => {
    if (!appReady) return;
    const wait = Math.max(0, MIN_SHOW - (performance.now() - startedAt));
    window.setTimeout(close, wait);
  };

  app?.addEventListener('load', () => {
    if (appReady) return;
    appReady = true;
    closeWhenReady();
  });
  window.setTimeout(close, MAX_WAIT);

  opening.querySelector('.pickme-opening-skip')?.addEventListener('click', close);
})();
