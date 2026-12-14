// Tells the music shell (index.html) which page is showing inside its iframe,
// so the shell can keep it in the address bar and a browser reload stays on this page.
(() => {
  'use strict';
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
