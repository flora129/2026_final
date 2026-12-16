// 日夜模式（工具遊戲頁、登入頁、主題頁共用）：使用者在這個分頁手動選過就照選的，沒選就看本機時間（18:00～6:00 為夜晚）
(() => {
  'use strict';
  const root = document.documentElement;
  const apply = () => {
    let saved = null;
    try { saved = localStorage.getItem('pickme_theme'); } catch (error) { saved = null; }
    const hour = new Date().getHours();
    const night = saved === 'night' || (saved !== 'day' && (hour >= 18 || hour < 6));
    root.classList.toggle('is-night', night);
    document.body?.classList.toggle('is-night', night);
  };
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  addEventListener('storage', (event) => { if (event.key === 'pickme_theme' || event.key === null) apply(); });
  addEventListener('pageshow', apply);
  setInterval(apply, 60000);
})();
