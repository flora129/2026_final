(() => {
  'use strict';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.moving-cart animateMotion').forEach((animation) => animation.remove());
  }
})();
