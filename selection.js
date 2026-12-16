(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'pickme_theme';
  const updateTheme = () => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const hour = new Date().getHours();
    const isNight = savedTheme === 'night' || (savedTheme !== 'day' && (hour >= 18 || hour < 6));
    document.body.classList.toggle('is-night', isNight);
  };

  updateTheme();
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) updateTheme();
  });
  window.addEventListener('pageshow', updateTheme);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateTheme();
  });
  window.setInterval(() => {
    if (!window.localStorage.getItem(THEME_STORAGE_KEY)) updateTheme();
  }, 60_000);

  const tools = {
    'challenge-dice': {
      name: '骰子',
      image: 'images/tool-dice.webp',
      href: 'challenge/challenge-dice.html',
    },
    'challenge-house': {
      name: '小黑屋',
      image: 'images/tool-house.webp',
      href: 'challenge/challenge-house.html',
    },
    'challenge-slot': {
      name: '拉霸機',
      image: 'images/tool-slot.webp',
      href: 'challenge/challenge-slot.html',
    },
    'draw-claw': {
      name: '夾娃娃機',
      image: 'images/tool-claw.webp',
      href: 'draw/draw-claw.html',
    },
    'draw-popsicle': {
      name: '冰棒刮刮樂',
      image: 'images/tool-popsicle.webp',
      href: 'draw/draw-popsicle.html',
    },
    'draw-spiral': {
      name: '螺旋球球',
      image: 'images/tool-spiral.webp',
      href: 'draw/draw-spiral.html',
    },
    'food-catcher': {
      name: '食材收集',
      image: 'images/tool-catcher.webp',
      href: 'food/food-catcher.html',
    },
    'food-mole': {
      name: '打地鼠',
      image: 'images/tool-mole.webp',
      href: 'food/food-mole.html',
    },
    'food-sky': {
      name: '飛行模擬器',
      image: 'images/tool-flight.webp',
      href: 'food/food-sky.html',
    },
    'gift-fish': {
      name: '捕魚',
      image: 'images/tool-fish.webp',
      href: 'gift/gift-fish.html',
    },
    'gift-puzzle': {
      name: '拼圖',
      image: 'images/tool-puzzle.webp',
      href: 'gift/gift-puzzle.html',
    },
    'gift-wheel': {
      name: '轉盤',
      image: 'images/tool-wheel.webp',
      href: 'gift/gift-wheel.html',
    },
    'outfit-card': {
      name: '抽卡機',
      image: 'images/tool-card.webp',
      href: 'outfit/outfit-card.html',
    },
    'outfit-poke': {
      name: '戳戳樂',
      image: 'images/tool-poke.webp',
      href: 'outfit/outfit-poke.html',
    },
    'outfit-rhythm': {
      name: '音樂遊戲',
      image: 'images/tool-rhythm.webp',
      href: 'outfit/outfit-rhythm.html',
    },
    'travel-flower': {
      name: '剝花瓣',
      image: 'images/tool-flower.webp',
      href: 'travel/travel-flower.html',
    },
    'travel-gacha': {
      name: '扭蛋機',
      image: 'images/tool-gacha.webp',
      href: 'travel/travel-gacha.html',
    },
    'travel-maze': {
      name: '迷宮',
      image: 'images/tool-maze.webp',
      href: 'travel/travel-maze.html',
    },
  };
  const categories = {
    challenge: { name: '社牛大挑戰', tools: ['challenge-dice', 'challenge-slot', 'challenge-house'] },
    draw: { name: '畫畫沒靈感', tools: ['draw-claw', 'draw-popsicle', 'draw-spiral'] },
    food: { name: '等會要來吃什麼', tools: ['food-catcher', 'food-mole', 'food-sky'] },
    gift: { name: '禮物選什麼', tools: ['gift-wheel', 'gift-puzzle', 'gift-fish'] },
    outfit: { name: '出門穿什麼', tools: ['outfit-card', 'outfit-poke', 'outfit-rhythm'] },
    travel: { name: '假日出去玩', tools: ['travel-flower', 'travel-gacha', 'travel-maze'] },
  };
  const categoryId = new URLSearchParams(location.search).get('category');
  const category = categories[categoryId];
  const title = document.querySelector('#selectionTitle');
  const grid = document.querySelector('#toolChoices');
  const error = document.querySelector('#selectionError');
  let navigating = false;

  if (!category) {
    title.textContent = '選擇工具';
    error.hidden = false;
    grid.hidden = true;
    return;
  }

  title.textContent = category.name;
  for (const toolId of category.tools) {
    const tool = tools[toolId];
    const card = document.createElement('a');
    card.className = 'tool-select-card';
    card.href = `${tool.href}?topic=${encodeURIComponent(categoryId)}`;
    card.setAttribute('aria-label', `選擇${tool.name}`);

    const image = document.createElement('img');
    image.src = tool.image;
    image.alt = '';
    image.draggable = false;

    const name = document.createElement('span');
    name.textContent = tool.name;

    card.append(image, name);
    grid.appendChild(card);
  }

  grid.addEventListener('click', (event) => {
    const card = event.target.closest('.tool-select-card');
    if (!card || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    if (navigating) return;

    navigating = true;
    card.setAttribute('aria-busy', 'true');
    // 換頁 loader：用這個主題的配色，文字顯示要去的工具（page-loader.js）
    const text = `前往${card.getAttribute('aria-label').replace('選擇', '')}`;
    if (window.PickMeLoader) window.PickMeLoader.go(card.href, { type: categoryId, tool: null, text });
    else location.assign(card.href);
  });

  window.addEventListener('pageshow', () => {
    navigating = false;
    grid.querySelectorAll('[aria-busy="true"]').forEach((card) => card.removeAttribute('aria-busy'));
  });
})();
