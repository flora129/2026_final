(() => {
  'use strict';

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
      document.documentElement.classList.toggle('is-night', isNight);
      if (source && homeArt.getAttribute('src') !== source) {
        document.documentElement.dataset.homeThemeReady = 'false';
        homeArt.addEventListener('load', () => {
          if (homeArt.getAttribute('src') === source) {
            document.documentElement.dataset.homeThemeReady = 'true';
          }
        }, { once: true });
        homeArt.addEventListener('error', () => {
          console.error('無法載入首頁背景圖。');
        }, { once: true });
        homeArt.src = source;
      } else if (source && homeArt.complete && homeArt.naturalWidth > 0) {
        document.documentElement.dataset.homeThemeReady = 'true';
      }
      document.querySelectorAll('.case-bag').forEach((bag) => {
        const bagSource = isNight ? bag.dataset.nightSrc : bag.dataset.daySrc;
        if (bagSource && bag.getAttribute('src') !== bagSource) bag.src = bagSource;
      });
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
      const apply = () => {
        const isNight = document.body.classList.toggle('is-night');
        window.localStorage.setItem(THEME_STORAGE_KEY, isNight ? 'night' : 'day');
        hasManualTheme = true;
        updateHomepage(isNight ? 'night' : 'day');
      };
      // 日夜切換時整個畫面柔和地交叉淡化（支援的瀏覽器用 View Transitions；不支援的就快速淡出淡入）
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) { apply(); return; }
      if (document.startViewTransition) {
        document.documentElement.classList.add('theme-switching');
        const vt = document.startViewTransition(apply);
        vt.finished.finally(() => document.documentElement.classList.remove('theme-switching'));
        return;
      }
      const stage = document.querySelector('.home-stage');
      if (!stage) { apply(); return; }
      stage.classList.add('theme-dip');
      window.setTimeout(() => {
        apply();
        window.requestAnimationFrame(() => stage.classList.remove('theme-dip'));
      }, 320);
    });
  }

  updateHomepage(hasManualTheme ? window.localStorage.getItem(THEME_STORAGE_KEY) : undefined);

  const homeStage = document.querySelector('.home-stage');
  const caseBags = [...document.querySelectorAll('.case-hotspot')];
  let pointerPosition = null;
  let proximityFrame = 0;

  homeStage?.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointerPosition = { x: event.clientX, y: event.clientY };
    if (proximityFrame) return;

    proximityFrame = window.requestAnimationFrame(() => {
      proximityFrame = 0;
      if (!pointerPosition) return;

      const radius = Math.max(48, Math.min(80, window.innerWidth * .05));
      caseBags.forEach((bag) => {
        const rect = bag.getBoundingClientRect();
        const dx = Math.max(rect.left - pointerPosition.x, 0, pointerPosition.x - rect.right);
        const dy = Math.max(rect.top - pointerPosition.y, 0, pointerPosition.y - rect.bottom);
        bag.classList.toggle('is-near', Math.hypot(dx, dy) <= radius);
      });
    });
  });

  homeStage?.addEventListener('pointerleave', () => {
    pointerPosition = null;
    caseBags.forEach((bag) => bag.classList.remove('is-near'));
  });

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
