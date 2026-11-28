(() => {
  'use strict';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.moving-cart animateMotion').forEach((animation) => animation.remove());
  }

  const user = window.Auth && window.Auth.user();
  const homeArt = document.querySelector('.home-art');
  if (user && homeArt) homeArt.src = homeArt.dataset.authSrc;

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
})();
