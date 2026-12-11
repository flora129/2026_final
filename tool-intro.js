(() => {
  'use strict';

  const themeStorageKey = 'pickme_theme';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const backLink = document.querySelector('.tool-intro-back');
  const toolLinks = new Map([
    ['骰子', 'tool/dice.html'],
    ['小黑屋', 'tool/house.html'],
    ['拉霸機', 'tool/slot.html'],
    ['夾娃娃機', 'tool/claw.html'],
    ['冰棒刮刮樂', 'tool/popsicle.html'],
    ['螺旋球球', 'tool/spiral.html'],
    ['食材收集', 'tool/catcher.html'],
    ['打地鼠', 'tool/mole.html'],
    ['飛行模擬器', 'tool/sky.html'],
    ['捕魚', 'tool/fish.html'],
    ['拼圖', 'tool/puzzle.html'],
    ['轉盤', 'tool/wheel.html'],
    ['抽卡機', 'tool/card.html'],
    ['戳戳樂', 'tool/poke.html'],
    ['音樂遊戲', 'tool/rhythm.html'],
    ['剝花瓣', 'tool/flower.html'],
    ['扭蛋機', 'tool/gacha.html'],
    ['迷宮', 'tool/maze.html'],
  ]);
  const stage = document.querySelector('#stage');
  let pointerIsDown = false;
  let pointerStartX = 0;
  let pointerDragged = false;
  let leavingForHome = false;

  stage?.querySelectorAll('.card').forEach((card) => {
    const name = card.querySelector('.card-name')?.textContent.trim();
    const href = toolLinks.get(name);
    if (!name || !href) {
      console.error(`找不到工具「${name || '未命名'}」對應的遊戲頁面。`);
      return;
    }

    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `前往${name}遊戲`);
    card.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      window.location.assign(href);
    });
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      window.location.assign(href);
    });
  });

  stage?.addEventListener('pointerdown', (event) => {
    pointerDragged = false;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.bl,#box')) {
      pointerIsDown = false;
      return;
    }
    pointerIsDown = true;
    pointerStartX = event.clientX;
  });
  window.addEventListener('pointermove', (event) => {
    if (pointerIsDown && Math.abs(event.clientX - pointerStartX) > 8) pointerDragged = true;
  });
  window.addEventListener('pointerup', () => {
    pointerIsDown = false;
  });
  window.addEventListener('pointercancel', () => {
    pointerIsDown = false;
    pointerDragged = false;
  });
  stage?.addEventListener('click', (event) => {
    if (!pointerDragged) return;
    pointerDragged = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  const updateTheme = () => {
    const savedTheme = window.localStorage.getItem(themeStorageKey);
    const hour = new Date().getHours();
    const isNight = savedTheme === 'night' || (savedTheme !== 'day' && (hour >= 18 || hour < 6));
    document.documentElement.classList.toggle('is-night', isNight);
  };

  updateTheme();
  window.addEventListener('storage', (event) => {
    if (event.key === themeStorageKey || event.key === null) updateTheme();
  });
  window.addEventListener('pageshow', () => {
    leavingForHome = false;
    document.body.classList.remove('is-leaving-for-home');
    updateTheme();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateTheme();
  });
  window.setInterval(() => {
    if (!window.localStorage.getItem(themeStorageKey)) updateTheme();
  }, 60_000);

  backLink?.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (leavingForHome) return;

    leavingForHome = true;
    if (prefersReducedMotion) {
      window.location.assign(backLink.href);
      return;
    }

    document.body.classList.add('is-leaving-for-home');
    window.setTimeout(() => window.location.assign(backLink.href), 360);
  });

  if (
    new URLSearchParams(window.location.search).get('from') === 'home' &&
    !prefersReducedMotion
  ) {
    document.body.classList.add('is-entering-from-home');
    document.body.addEventListener('animationend', () => {
      document.body.classList.remove('is-entering-from-home');
    }, { once: true });
  }
})();
