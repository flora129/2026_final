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
  const toolFavoriteIds = new Map([
    ['骰子', 'dice'],
    ['小黑屋', 'house'],
    ['拉霸機', 'slot'],
    ['夾娃娃機', 'claw'],
    ['冰棒刮刮樂', 'popsicle'],
    ['螺旋球球', 'spiral'],
    ['食材收集', 'catcher'],
    ['打地鼠', 'mole'],
    ['飛行模擬器', 'sky'],
    ['捕魚', 'fish'],
    ['拼圖', 'puzzle'],
    ['轉盤', 'wheel'],
    ['抽卡機', 'card'],
    ['戳戳樂', 'poke'],
    ['音樂遊戲', 'rhythm'],
    ['剝花瓣', 'flower'],
    ['扭蛋機', 'gacha'],
    ['迷宮', 'maze'],
  ]);
  const stage = document.querySelector('#stage');
  const favoriteButtons = [];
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
    card.removeAttribute('role');
    card.removeAttribute('aria-label');

    const toolId = toolFavoriteIds.get(name);
    if (!toolId) {
      console.error(`找不到工具「${name}」對應的收藏項目。`);
    } else {
      const favoriteButton = document.createElement('button');
      favoriteButton.type = 'button';
      favoriteButton.className = 'card-favorite';
      favoriteButton.textContent = '☆ 收藏工具';
      favoriteButton.setAttribute('aria-label', `收藏${name}`);
      favoriteButton.setAttribute('aria-pressed', 'false');
      card.appendChild(favoriteButton);
      favoriteButtons.push({ button: favoriteButton, toolId, name });
      favoriteButton.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!window.Auth?.user()) {
          (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })(`login.html?next=${encodeURIComponent('tool-intro.html')}`);
          return;
        }
        window.Auth.toggleFav(toolId);
        updateFavoriteButton(favoriteButton, toolId, name);
      });
    }

    const gameLink = document.createElement('a');
    gameLink.className = 'card-game-link';
    gameLink.href = href;
    // 關掉瀏覽器「拖曳連結」的原生行為，否則在卡片上按住拖曳時，左右滑動會被中斷
    gameLink.draggable = false;
    gameLink.setAttribute('aria-label', `前往${name}遊戲`);
    card.appendChild(gameLink);
  });

  function updateFavoriteButton(button, toolId, name) {
    const saved = Boolean(window.Auth?.user() && window.Auth.favs().includes(toolId));
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', `${saved ? '取消收藏' : '收藏'}${name}`);
    button.textContent = saved ? '★ 已收藏工具' : '☆ 收藏工具';
  }

  function refreshFavoriteButtons() {
    if (!window.Auth) {
      console.error('無法載入帳號收藏功能。');
      return;
    }
    favoriteButtons.forEach(({ button, toolId, name }) => updateFavoriteButton(button, toolId, name));
  }

  refreshFavoriteButtons();
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === 'pickme_session' || event.key.startsWith('pickme_favs:')) {
      refreshFavoriteButtons();
    }
  });
  window.addEventListener('pageshow', refreshFavoriteButtons);

  stage?.addEventListener('pointerdown', (event) => {
    pointerDragged = false;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.bl,#box,.card-favorite')) {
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

  // 回首頁（往右滑回首頁的動畫）：工具介紹頁的箭頭、footer 跑馬燈上的 PickooL logo 都用這個
  const goHome = () => {
    if (leavingForHome || !backLink) return;
    leavingForHome = true;
    if (prefersReducedMotion) {
      window.location.assign(backLink.href);
      return;
    }
    document.body.classList.add('is-leaving-for-home');
    window.setTimeout(() => window.location.assign(backLink.href), 360);
  };
  window.PickooLIntro = { ...(window.PickooLIntro || {}), goHome };

  backLink?.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // 在 footer 時：箭頭是滑回工具介紹頁（回首頁改點跑馬燈上的 logo）
    if (window.PickooLIntro?.inFooter?.()) {
      window.PickooLIntro.backToTools();
      return;
    }
    goHome();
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
