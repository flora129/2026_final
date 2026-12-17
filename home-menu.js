/* 首頁手機版：頭像左邊的下拉選單（Topic / Tools / Photo） */
(() => {
  'use strict';
  const toggle = document.getElementById('homeMenuToggle');
  const panel = document.getElementById('homeMenuPanel');
  if (!toggle || !panel) return;
  const menu = toggle.closest('.home-menu');

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    menu.classList.toggle('is-open', open);
    if (open) panel.hidden = false;
  };
  // 收起來的動畫播完才真的隱藏
  panel.addEventListener('transitionend', () => {
    if (!menu.classList.contains('is-open')) panel.hidden = true;
  });
  const close = () => {
    if (!menu.classList.contains('is-open')) return;
    setOpen(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) panel.hidden = true;
  };

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    if (menu.classList.contains('is-open')) close();
    else {
      panel.hidden = false;
      requestAnimationFrame(() => setOpen(true));
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!menu.contains(event.target)) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      close();
      toggle.focus();
    }
  });
  panel.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));
  // 換成桌機版寬度時收起來
  window.matchMedia('(max-width: 760px)').addEventListener('change', close);
  window.addEventListener('pageshow', () => { setOpen(false); panel.hidden = true; });
})();
