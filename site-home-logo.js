(() => {
  'use strict';

  const pageName = location.pathname.split('/').pop().toLowerCase();
  if (
    pageName === 'index.html' ||
    /(?:^|-)(?:house|sky|maze|rhythm|spiral)\.html$/.test(pageName)
  ) {
    return;
  }

  if (document.querySelector('.pickme-tool-nav')) return;

  const scriptUrl = document.currentScript.src;
  const nav = document.createElement('header');
  nav.className = 'pickme-tool-nav';
  nav.setAttribute('aria-label', 'PickMe 首頁連結');

  const link = document.createElement('a');
  link.className = 'pickme-tool-logo';
  link.href = new URL('index.html', scriptUrl).href;
  link.setAttribute('aria-label', '回到 PickMe 首頁');

  const logo = document.createElement('img');
  logo.src = new URL('images/pickme-logo.png', scriptUrl).href;
  logo.alt = 'PickMe';
  logo.draggable = false;

  link.appendChild(logo);
  nav.appendChild(link);
  document.body.prepend(nav);
})();
