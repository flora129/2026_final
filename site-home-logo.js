(() => {
  'use strict';

  const scriptUrl = document.currentScript.src;
  const assetUrl = (path) => new URL(path, scriptUrl).href;
  const pageName = location.pathname.split('/').pop().toLowerCase();
  const isHomePage = pageName === 'index.html';

  if (!document.querySelector('link[href*="site-home-logo.css"]')) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = assetUrl('site-home-logo.css');
    document.head.appendChild(stylesheet);
  }

  if (!window.PickMeCursorLoaded && !document.querySelector('script[src$="cursor.js"]')) {
    const cursorScript = document.createElement('script');
    cursorScript.src = assetUrl('cursor.js');
    document.body.appendChild(cursorScript);
  }

  if (!isHomePage && !document.querySelector('.pickme-tool-nav')) {
    const nav = document.createElement('header');
    nav.className = 'pickme-tool-nav';
    nav.setAttribute('aria-label', 'PickooL 首頁連結');

    const link = document.createElement('a');
    link.className = 'pickme-tool-logo';
    link.href = assetUrl('index.html');
    link.setAttribute('aria-label', '回到 PickooL 首頁');

    const logo = document.createElement('img');
    logo.src = assetUrl('images/pickme-logo.webp');
    logo.alt = 'PickooL';
    logo.draggable = false;
    link.appendChild(logo);
    nav.appendChild(link);
    document.body.prepend(nav);
  }

  if (isHomePage) return;

  document.querySelectorAll('a[href]').forEach((link) => {
    if (!link.matches('.pickme-tool-logo, .logo, [aria-label*="首頁"]')) return;

    let destination;
    try {
      destination = new URL(link.href, location.href);
    } catch {
      return;
    }

    if (destination.origin !== location.origin ||
      destination.pathname.split('/').pop().toLowerCase() !== 'index.html') return;

    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // 回首頁的換頁 loader（page-loader.js）
      if (window.PickMeLoader) window.PickMeLoader.go(destination.href);
      else window.location.assign(destination.href);
    });
  });
})();
