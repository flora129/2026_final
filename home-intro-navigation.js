(() => {
  'use strict';

  const home = document.querySelector('.home-experience');
  if (!home) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let navigating = false;

  const enableSwipeNavigation = (target, targetWindow) => {
    let start = null;
    target.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.isPrimary === false) return;

      start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    }, { passive: true });

    const finishSwipe = (event) => {
      if (!start || event.pointerId !== start.pointerId || navigating) {
        start = null;
        return;
      }

      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      start = null;
      if (deltaX > -110 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

      event.preventDefault();
      navigating = true;
      document.body.classList.add('is-leaving-for-tool-intro');
      window.setTimeout(() => {
        window.location.assign('tool-intro.html?from=home');
      }, 360);
    };

    targetWindow.addEventListener('pointerup', finishSwipe, { passive: false });
    if (targetWindow !== window) window.addEventListener('pointerup', finishSwipe, { passive: false });

    targetWindow.addEventListener('pointercancel', () => {
      start = null;
    }, { passive: true });
  };

  enableSwipeNavigation(home, window);
  home.querySelectorAll('iframe').forEach((frame) => {
    const enableFrameSwipe = () => {
      const frameBody = frame.contentDocument?.body;
      const frameWindow = frame.contentWindow;
      if (frameBody && frameWindow) enableSwipeNavigation(frameBody, frameWindow);
    };

    frame.addEventListener('load', enableFrameSwipe);
    enableFrameSwipe();
  });

  if (
    new URLSearchParams(window.location.search).get('from') === 'tool-intro' &&
    !prefersReducedMotion
  ) {
    const clearEntryAnimation = (event) => {
      if (event.target !== home) return;
      document.body.classList.remove('is-entering-from-tool-intro');
      home.removeEventListener('animationend', clearEntryAnimation);
    };

    document.body.classList.add('is-entering-from-tool-intro');
    home.addEventListener('animationend', clearEntryAnimation);
  }

  window.addEventListener('pageshow', () => {
    navigating = false;
    document.body.classList.remove('is-leaving-for-tool-intro');
  });
})();
