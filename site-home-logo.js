(() => {
  'use strict';

  const scriptUrl = document.currentScript.src;
  const assetUrl = (path) => new URL(path, scriptUrl).href;
  const pageName = location.pathname.split('/').pop().toLowerCase();
  const isHomePage = pageName === 'index.html';
  const usesTransitionNav = /(?:^|-)(?:house|sky|maze|rhythm|spiral)\.html$/.test(pageName);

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

  if (!isHomePage && !usesTransitionNav && !document.querySelector('.pickme-tool-nav')) {
    const nav = document.createElement('header');
    nav.className = 'pickme-tool-nav';
    nav.setAttribute('aria-label', 'PickMe 首頁連結');

    const link = document.createElement('a');
    link.className = 'pickme-tool-logo';
    link.href = assetUrl('index.html');
    link.setAttribute('aria-label', '回到 PickMe 首頁');

    const logo = document.createElement('img');
    logo.src = assetUrl('images/pickme-logo.png');
    logo.alt = 'PickMe';
    logo.draggable = false;

    link.appendChild(logo);
    nav.appendChild(link);
    document.body.prepend(nav);
  }

  if (isHomePage) return;

  const loader = document.createElement('div');
  loader.className = 'pickme-home-loader';
  loader.hidden = true;
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-live', 'polite');
  loader.setAttribute('aria-label', '正在返回首頁');

  const body = document.createElement('div');
  body.className = 'pickme-home-loader-body';

  const loaderLogo = document.createElement('img');
  loaderLogo.className = 'pickme-home-loader-logo';
  loaderLogo.src = assetUrl('images/pickme-logo.png');
  loaderLogo.alt = 'PickMe!';
  loaderLogo.draggable = false;
  body.appendChild(loaderLogo);

  const tools = document.createElement('div');
  tools.className = 'pickme-home-loader-tools';
  tools.setAttribute('aria-hidden', 'true');
  ['gacha', 'slot', 'claw', 'wheel', 'card'].forEach((tool, index) => {
    const image = document.createElement('img');
    image.src = assetUrl(`images/tool-${tool}.png`);
    image.alt = '';
    image.style.setProperty('--i', index);
    tools.appendChild(image);
  });
  body.appendChild(tools);

  const text = document.createElement('p');
  text.className = 'pickme-home-loader-text';
  text.append('正在回到首頁');
  for (let index = 0; index < 3; index += 1) {
    const dot = document.createElement('span');
    dot.textContent = '.';
    text.appendChild(dot);
  }
  body.appendChild(text);
  loader.appendChild(body);
  document.body.appendChild(loader);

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
      loader.hidden = false;
      window.setTimeout(() => {
        window.location.assign(destination.href);
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1100);
    });
  });
})();
