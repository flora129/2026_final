(() => {
  'use strict';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.moving-cart animateMotion').forEach((animation) => animation.remove());
  }

  const homeArt = document.querySelector('.home-art');
  const themeToggle = document.getElementById('themeToggle');
  const THEME_STORAGE_KEY = 'pickme_theme';
  let hasManualTheme = false;

  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === 'day' || savedTheme === 'night') {
    hasManualTheme = true;
  }

  const updateHomepage = (forcedTheme) => {
    const user = window.Auth && window.Auth.user();
    if (homeArt) {
      const hour = new Date().getHours();
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const isNight = forcedTheme
        ? forcedTheme === 'night'
        : (saved === 'night' || (saved !== 'day' && (hour >= 18 || hour < 6)));
      const source = user
        ? (isNight ? homeArt.dataset.nightAuthSrc : homeArt.dataset.authSrc)
        : (isNight ? homeArt.dataset.nightSrc : homeArt.dataset.daySrc);

      document.body.classList.toggle('is-night', isNight);
      if (source && homeArt.getAttribute('src') !== source) homeArt.src = source;
      if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', String(isNight));
        themeToggle.setAttribute('aria-label', isNight ? '切換日間模式' : '切換夜間模式');
      }
    }

    document.querySelectorAll('.account-hotspot, .mobile-account-link').forEach((link) => {
      const avatar = link.querySelector('.account-avatar');
      const label = link.querySelector('.mobile-login-label');

      if (!user) {
        link.href = 'login.html';
        link.setAttribute('aria-label', '登入');
        link.classList.remove('is-authenticated');
        if (avatar) avatar.hidden = true;
        if (label) label.hidden = false;
        return;
      }

      link.href = 'setting.html';
      link.setAttribute('aria-label', `已登入：${user.name}，前往設定`);
      link.classList.add('is-authenticated');
      if (avatar) avatar.hidden = false;
      if (label) label.hidden = true;
    });
  };

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isNight = document.body.classList.toggle('is-night');
      window.localStorage.setItem(THEME_STORAGE_KEY, isNight ? 'night' : 'day');
      hasManualTheme = true;
      updateHomepage(isNight ? 'night' : 'day');
    });
  }

  updateHomepage(hasManualTheme ? window.localStorage.getItem(THEME_STORAGE_KEY) : undefined);
  window.setInterval(() => {
    if (!window.localStorage.getItem(THEME_STORAGE_KEY)) updateHomepage();
  }, 60_000);
  window.addEventListener('pageshow', () => updateHomepage());
  window.addEventListener('storage', (event) => {
    if (event.key === 'pickme_session' || event.key === null) updateHomepage();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateHomepage();
  });
})();
