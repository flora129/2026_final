(() => {
  const stage = document.querySelector('#stage');
  if (!stage || stage.querySelector('.fireworks-layer')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'fireworks-layer';
  canvas.dataset.crackers = 'images/tool-intro-firecrackers.webp';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);
})();
