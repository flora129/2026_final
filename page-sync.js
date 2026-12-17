// Tells the music shell (index.html) which page is showing inside its iframe,
// so the shell can keep it in the address bar and a browser reload stays on this page.
(() => {
  'use strict';
  // 新開的分頁（關掉再打開網站）：不記憶上次手動切換的日夜模式，改依本機時間；同一個分頁裡仍會記得
  try {
    if (!sessionStorage.getItem('pickool_tab')) {
      sessionStorage.setItem('pickool_tab', '1');
      localStorage.removeItem('pickme_theme');
    }
  } catch (error) {
    // 無法使用儲存空間時照常運作
  }
  // 「從拍貼機返回工具介紹頁時停在拍貼機區段」的記號：去了其他頁面就清掉
  try {
    if (!/\/(photo|tool-intro)\.html$/i.test(location.pathname)) sessionStorage.removeItem('pickool_return');
  } catch (error) {
    // 無法使用儲存空間時照常運作
  }
  if (window.parent === window) return;

  // file:// pages have an opaque origin, which postMessage cannot target by name.
  const targetOrigin = window.location.protocol === 'file:' ? '*' : window.location.origin;
  const report = () => {
    try {
      window.parent.postMessage({ type: 'pickme:page', href: window.location.href, title: document.title }, targetOrigin);
    } catch (error) {
      // The shell is optional; pages work without it.
    }
  };

  report();
  document.addEventListener('DOMContentLoaded', report);
  window.addEventListener('hashchange', report);
  window.addEventListener('popstate', report);
})();
