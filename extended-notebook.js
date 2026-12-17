(() => {
  'use strict';

  const toolNames = {
    catcher: '食材掉落菜籃遊戲',
    dice: '幸運骰子',
    flower: '幸運花朵',
    fish: '捕魚',
    gachagacha: '八角形抽獎機',
    house: '黑暗小屋',
    maze: '都市散步迷宮',
    mole: '打地鼠',
    popsicle: '冰棒抽選',
    poke: '敲敲樂',
    puzzle: '拼圖',
    rhythm: '節奏挑戰',
    sky: '天空冒險',
    spiral: '螺旋抽選',
    teeth: '小貓牙齒抽選',
  };
  // 封面圖檔名與工具代號不同的工具
  const toolImages = {
    sky: 'flight',
    gachagacha: 'gacha',
  };
  // 筆記本左側封面：介紹頁顯示工具卡片上的名稱；主題區上方是工具選擇頁的大標題、圖示下方是工具卡片上的名稱
  const CARD_NAMES = { catcher: '食材收集', dice: '骰子', flower: '剝花瓣', fish: '捕魚', gachagacha: '扭蛋機', house: '小黑屋', maze: '迷宮', mole: '打地鼠', popsicle: '冰棒刮刮樂', poke: '戳戳樂', puzzle: '拼圖', rhythm: '音遊', sky: '飛行模擬器', spiral: '螺旋球球', teeth: '小貓牙齒', gacha: '扭蛋機', slot: '拉霸機', claw: '夾娃娃機', wheel: '轉盤', card: '抽卡機' };
  const SELECT_TITLES = { challenge: '社牛大挑戰', draw: '畫畫沒靈感', food: '等會要來吃什麼', gift: '禮物選什麼', outfit: '出門穿什麼', travel: '假日出去玩' };
  // 中文數字：1 → 一、12 → 十二（新增選項的預設名稱「選項一」「選項二」…）
  function toChineseNumber(number) {
    const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (number <= 10) return number === 10 ? '十' : digits[number];
    if (number < 20) return `十${digits[number % 10]}`;
    if (number < 100) return `${digits[Math.floor(number / 10)]}十${number % 10 ? digits[number % 10] : ''}`;
    return String(number);
  }
  const topicNames = {
    challenge: '社牛大挑戰',
    draw: '畫畫沒靈感',
    food: '三餐吃什麼',
    gift: '送禮靈感',
    travel: '假日去哪逛',
    outfit: '穿什麼',
  };
  const topicPages = {
    challenge: ['dice', 'house'],
    draw: ['popsicle', 'spiral'],
    food: ['catcher', 'mole', 'sky'],
    gift: ['fish', 'gachagacha', 'puzzle'],
    travel: ['flower', 'maze'],
    outfit: ['poke', 'rhythm'],
  };
  const results = {
    catcher: { target: '#result-summary', gate: '#result-screen', append: true },
    dice: { target: '#finalOption', gate: '#resultBox' },
    flower: { target: '#resultFood', gate: '#resultOverlay' },
    fish: { target: '#res', gate: '#end' },
    gachagacha: { target: '#resultText', gate: '#resultView' },
    house: { target: '#finalOption', gate: '#result' },
    maze: { target: '#resultPlace', gate: '#resultOverlay' },
    mole: { target: '#winnerName', gate: '#resultOverlay' },
    popsicle: { target: '#stickLabel', gate: '#drawScreen' },
    poke: { target: '#resultText', gate: '#overlay' },
    rhythm: { target: '#winnerName', gate: '#resultOverlay' },
    sky: { target: '#resultValue', gate: '#resultScreen' },
    spiral: { target: '#resultValue', gate: '#resultOverlay' },
    teeth: { target: '#resultOption', gate: '#resultOverlay' },
  };
  const path = location.pathname;
  const scriptUrl = document.currentScript.src;
  const assetUrl = (asset) => new URL(asset, scriptUrl).href;
  const toolMatch = path.match(/\/tool\/(catcher|dice|fish|flower|gachagacha|house|maze|mole|popsicle|poke|puzzle|rhythm|sky|spiral|teeth)\.html$/);
  const topicMatch = path.match(/\/(challenge|draw|food|gift|travel|outfit)\/\1-(catcher|dice|fish|flower|gachagacha|house|maze|mole|popsicle|poke|puzzle|rhythm|sky|spiral|teeth)\.html$/);
  const tool = toolMatch?.[1] || topicMatch?.[2];
  const topicFromQuery = toolMatch ? new URLSearchParams(location.search).get('topic') : null;
  const topic = topicMatch?.[1]
    || (topicNames[topicFromQuery] && topicPages[topicFromQuery]?.includes(tool) ? topicFromQuery : null);
  if (!tool || !toolNames[tool]) return;
  const maxCustomOptionCount = 100;
  // 各工具的選項規則
  const LOCKED_OPTIONS = tool === 'catcher';              // 食材：不能新增選項、不能調整數量
  const SINGLE_QUANTITY = tool === 'mole' || tool === 'rhythm'; // 打地鼠、音遊：每個選項一種顏色，數量固定 1
  const POKE_TOTAL = tool === 'poke' ? 16 : 0;            // 戳戳樂：總共 16 格，不足補「銘謝惠顧」
  const POKE_FILL = '銘謝惠顧';
  // 由遊戲本身決定結果的工具：筆記本只提供選項、記錄結果，不另外抽
  const GAME_DRIVEN = new Set(['mole', 'rhythm', 'maze']);
  // 畫面和記錄要一致：遊戲自己抽、自己演動畫，筆記本不再事後改寫結果文字，只負責提供選項和記錄。
  // 這些遊戲每一回合都從 PickMePageData.options 讀選項：筆記本把這個陣列換成「目前可抽的選項」
  // （抽取後不放回時＝還沒抽過的），遊戲抽到什麼，畫面和記錄就是什麼。
  const SYNC_REMAINING = new Set(['dice', 'house', 'spiral', 'flower', 'sky', 'fish']);
  // 戳戳樂：16 格的板子自己管理戳過的格子，所以給完整的選項（不足 16 格補「銘謝惠顧」）
  const SYNC_FULL = new Set(['poke']);
  const RULE_TEXT = {
    catcher: '食材的選項固定，不能新增或調整數量。',
    mole: '有幾個選項就有幾種顏色的光，每個選項數量固定為 1。',
    poke: '戳戳樂總共 16 格，數量加起來最多 16，不足的會自動補「銘謝惠顧」。',
    rhythm: '有幾個選項就有幾種顏色的音符，每個選項數量固定為 1；得分最高的選項就是結果。',
    maze: '有幾個選項就有幾個出口（最多 40 個）。',
    popsicle: '冰棒的數量等於所有選項的總數；不是整排的地方會顯示被吃掉的影子。',
  };

  const locationKind = topic === 'food' && tool === 'sky'
    ? 'foods'
    : topic === 'travel' && tool === 'maze'
      ? 'attractions'
    : null;
  const storageKey = `pickme_extended_notebook:${tool}:${topic ? `${encodeURIComponent(topic)}:` : ''}`;
  let persistentKey;
  let favoriteConfig = null;
  let favoriteSaveButton;
  let favoriteNameInput;
  const state = {
    options: [],
    records: [],
    remaining: [],
    noReplacement: true,
    noReplacementExplicit: false,
    sound: true,
    hasCustomOptions: false,
    locationCity: '',
    locationOptionsByCity: {},
  };
  let defaultOptions = [];
  let selectedCity = '';
  let overlay;
  let dialog;
  let cover;
  let openingCover;
  let closeTimer;
  let openingTimer;
  let activeTab = 0;
  let optionList;
  let optionDraft = [];
  let status;
  let records;
  let plainOptionDraft = [];
  let locationSelect;
  let focusedElement;
  let resultTimer;
  let settleTimer;
  let lastSource = '';
  let lastApplied = '';
  let gameOptions = null;   // 遊戲自己的選項陣列（PickMePageData.options），由筆記本同步內容
  let pristineGameOptions = null;   // 同步前的原始預設選項（還原全部選項用）

  function readDefaultOptions() {
    let values = locationKind ? readLocationOptionValues(selectedCity) : (pristineGameOptions || window.PickMePageData?.options);
    if (!Array.isArray(values) && typeof options !== 'undefined' && Array.isArray(options)) {
      values = options.map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item.option === 'string') {
          return { value: item.option, quantity: item.count ?? 1 };
        }
        return item?.name;
      });
    }
    if (!Array.isArray(values)) {
      console.error(`找不到「${topicNames[topic]}・${toolNames[tool]}」的預設選項資料。`);
      return [];
    }
    const seen = new Set();
    return values.flatMap((item) => {
      const value = typeof item === 'string' ? item : item?.value;
      const quantity = typeof item === 'string' ? 1 : Number(item?.quantity ?? 1);
      if (typeof value !== 'string' || !value.trim() || !Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
        return [];
      }
      const normalized = value.trim();
      if (seen.has(normalized)) return [];
      seen.add(normalized);
      return [{ value: normalized, quantity }];
    }).slice(0, maxCustomOptionCount);
  }

  function getLocationCities() {
    return Object.values(window.PickMeTopicData?.regions || {}).flat();
  }

  function getInitialLocationCity() {
    const location = window.PickMeTravelLocation;
    const preferred = location?.getPreference?.()?.city;
    return location?.canonicalCity?.(preferred)
      || location?.canonicalCity?.('臺北市')
      || getLocationCities()[0]
      || '';
  }

  function readLocationOptionValues(city) {
    const location = window.PickMeTravelLocation;
    if (!location) {
      console.error('無法載入縣市 topic 資料。');
      return [];
    }
    const entries = locationKind === 'foods'
      ? location.getFoods(city)
      : location.getAttractions(city);
    return [...new Set(entries.map((entry) => entry?.name?.trim()).filter(Boolean))];
  }

  function getLocationDefaults(city) {
    return readLocationOptionValues(city).map((value) => ({ value, quantity: 1 }));
  }

  function notifyLocationCityChanged() {
    window.dispatchEvent(new CustomEvent('pickme-location-city-changed', {
      detail: { city: selectedCity },
    }));
  }

  function normalizeLocationOptionsByCity(saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).flatMap(([city, options]) => {
      const canonical = window.PickMeTravelLocation?.canonicalCity?.(city);
      return canonical && Array.isArray(options)
        ? [[canonical, readSavedTopicOptions(options)]]
        : [];
    }));
  }

  function createLocationCitySelect() {
    const label = document.createElement('label');
    label.className = 'topic-notebook-location-select';
    const caption = document.createElement('span');
    caption.textContent = '選擇縣市';
    locationSelect = document.createElement('select');
    locationSelect.setAttribute('aria-label', '選擇縣市');
    Object.entries(window.PickMeTopicData?.regions || {}).forEach(([region, cities]) => {
      const group = document.createElement('optgroup');
      group.label = region;
      cities.forEach((city) => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        group.appendChild(option);
      });
      locationSelect.appendChild(group);
    });
    locationSelect.value = selectedCity;
    locationSelect.addEventListener('change', () => changeLocationCity(locationSelect.value));
    label.append(caption, locationSelect);
    return label;
  }

  function changeLocationCity(city) {
    const canonical = window.PickMeTravelLocation?.canonicalCity?.(city);
    const nextOptions = canonical ? getLocationDefaults(canonical) : [];
    if (!canonical || !nextOptions.length) {
      setStatus(`${city}目前沒有可載入的${locationKind === 'foods' ? '美食' : '景點'}資料。`);
      locationSelect.value = selectedCity;
      return;
    }

    if (state.hasCustomOptions) {
      state.locationOptionsByCity[selectedCity] = copyOptions(state.options);
    }
    selectedCity = canonical;
    defaultOptions = nextOptions;
    state.locationCity = canonical;
    state.options = state.locationOptionsByCity[canonical]
      ? copyOptions(state.locationOptionsByCity[canonical])
      : copyOptions(defaultOptions);
    state.hasCustomOptions = true;
    state.remaining = expandOptions(state.options);
    window.PickMePageData = window.PickMePageData || {};
    window.PickMePageData.options = nextOptions.map(({ value }) => value);
    persist();
    notifyLocationCityChanged();
    publishOptions();
    optionDraft = copyOptions(state.options);
    renderOptionEditor();
    setStatus(`已載入${canonical}的${locationKind === 'foods' ? '美食' : '景點'} topic 資料。`);
  }

  function expandOptions(options) {
    return options.flatMap(({ value, quantity }) => Array(quantity).fill(value));
  }

  function limitPlainOptionCount(options) {
    if (SINGLE_QUANTITY) return [...new Set(options)];
    if (!POKE_TOTAL) return options;
    const list = options.slice(0, POKE_TOTAL);
    while (list.length < POKE_TOTAL) list.push(POKE_FILL);
    return list;
  }

  /* 把遊戲的選項陣列換成目前可抽的選項（見 SYNC_REMAINING / SYNC_FULL） */
  function syncGameOptions() {
    if (!Array.isArray(gameOptions)) return;
    let list;
    if (SYNC_FULL.has(tool)) {
      list = optionPool(activeOptions());
    } else if (SYNC_REMAINING.has(tool)) {
      if (state.noReplacement && !state.remaining.length) resetRemainingOptions();
      list = state.noReplacement ? state.remaining.slice() : optionPool(activeOptions());
    } else {
      return;
    }
    if (!list.length) return;
    gameOptions.splice(0, gameOptions.length, ...list);
  }

  /* 把目前的選項提供給遊戲（打地鼠、音遊、迷宮、冰棒等會依選項調整畫面） */
  function publishOptions() {
    syncGameOptions();
    const pool = optionPool(activeOptions());
    const values = [...new Set(pool)];
    window.PickMeNotebook = { pool: pool.slice(), values };
    window.dispatchEvent(new CustomEvent('pickme-notebook-options', { detail: { pool: pool.slice(), values } }));
  }

  function draftTotal() {
    return topic
      ? optionDraft.reduce((sum, option) => sum + (option.quantity || 0), 0)
      : plainOptionDraft.length;
  }

  function optionPool(options) {
    return limitPlainOptionCount(options.flatMap((option) => {
      const value = typeof option === 'string' ? option : option?.value;
      const quantity = typeof option === 'string' ? 1 : Number(option?.quantity ?? 1);
      return typeof value === 'string' && value.trim() &&
        Number.isInteger(quantity) && quantity > 0 && quantity <= 999
        ? Array(quantity).fill(value.trim())
        : [];
    }));
  }

  function activeOptions() {
    return state.hasCustomOptions || state.options.length ? state.options : defaultOptions;
  }

  function resetRemainingOptions() {
    state.remaining = optionPool(activeOptions());
  }

  function copyOptions(options) {
    return options.map((option) => ({ ...option }));
  }

  function loadState() {
    let raw;
    try {
      raw = localStorage.getItem(persistentKey);
    } catch (error) {
      console.error('讀取自訂筆記本失敗。', error);
      return;
    }
    if (!raw) {
      state.remaining = optionPool(defaultOptions);
      return;
    }
    try {
      const saved = JSON.parse(raw);
      if (locationKind) {
        const savedCity = window.PickMeTravelLocation?.canonicalCity?.(saved.locationCity);
        if (savedCity) selectedCity = savedCity;
        state.locationCity = selectedCity;
        state.locationOptionsByCity = normalizeLocationOptionsByCity(saved.locationOptionsByCity);
        defaultOptions = getLocationDefaults(selectedCity);
      }
      state.options = Array.isArray(saved.options)
        ? topic
          ? readSavedTopicOptions(saved.options)
          : limitPlainOptionCount(saved.options.filter((value) => typeof value === 'string').map((value) => value.trim()).filter(Boolean))
        : [];
      state.hasCustomOptions = saved.hasCustomOptions === true || state.options.length > 0;
      if (
        locationKind &&
        !Array.isArray(saved.options) &&
        state.locationOptionsByCity[selectedCity]
      ) {
        state.options = copyOptions(state.locationOptionsByCity[selectedCity]);
        state.hasCustomOptions = true;
      }
      state.records = Array.isArray(saved.records) ? saved.records.slice(-100) : [];
      state.noReplacementExplicit = saved.noReplacementExplicit === true
        && typeof saved.noReplacement === 'boolean';
      state.noReplacement = state.noReplacementExplicit ? saved.noReplacement : true;
      state.sound = saved.sound !== false;
      const availableOptions = activeOptions();
      const availablePool = optionPool(availableOptions);
      state.remaining = Array.isArray(saved.remaining)
        ? saved.remaining.filter((value) => availablePool.includes(value))
        : availablePool.slice();
    } catch (error) {
      console.error('讀取自訂筆記本失敗。', error);
      state.remaining = optionPool(defaultOptions);
      try {
        localStorage.removeItem(persistentKey);
      } catch (removeError) {
        console.error('無法移除損毀的自訂筆記本資料。', removeError);
      }
    }
  }

  function readSavedTopicOptions(options) {
    return options.flatMap((item) => {
      if (typeof item === 'string') {
        const value = item.trim();
        return value ? [{ value, quantity: 1 }] : [];
      }
      if (!item || typeof item.value !== 'string') return [];
      const value = item.value.trim();
      const quantity = Number(item.quantity);
      return value && Number.isInteger(quantity) && quantity >= 0 && quantity <= 999
        ? [{ value, quantity }]
        : [];
    }).slice(0, maxCustomOptionCount);
  }

  function persist() {
    if (locationKind) {
      state.locationCity = selectedCity;
      if (state.hasCustomOptions) {
        state.locationOptionsByCity[selectedCity] = copyOptions(state.options);
      }
    }
    try {
      localStorage.setItem(persistentKey, JSON.stringify(state));
    } catch (error) {
      console.error('儲存自訂筆記本失敗。', error);
    }
    updateFavoriteButton();
    // 選項、抽取後不放回、剩餘選項有變動時，同步給遊戲
    if (gameOptions) publishOptions();
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function getFavoriteConfig() {
    return {
      tool,
      ...(topic ? { topic } : {}),
      ...(locationKind ? { locationCity: selectedCity } : {}),
      options: topic ? copyOptions(activeOptions()) : optionPool(activeOptions()),
      noReplacement: state.noReplacement,
      noReplacementExplicit: state.noReplacementExplicit,
      sound: state.sound,
    };
  }

  function updateFavoriteButton() {
    if (!favoriteSaveButton) return;
    const config = getFavoriteConfig();
    const saved = window.Auth?.user?.()
      ? window.Auth.findMatchingCustomFavorite?.(config)
      : null;
    favoriteSaveButton.disabled = Boolean(saved);
    favoriteSaveButton.textContent = saved
      ? '★ 已存檔過'
      : '☆ 儲存目前設定至 Favorite';
  }

  function saveFavorite() {
    if (!window.Auth?.user?.()) {
      setStatus('儲存到 Favorite 需要先登入。');
      return;
    }

    const config = getFavoriteConfig();
    if (!config.options.length) {
      setStatus('請先保留至少一個抽選選項，再儲存 Favorite。');
      return;
    }
    if (window.Auth.findMatchingCustomFavorite?.(config)) {
      updateFavoriteButton();
      setStatus('已存檔過。');
      return;
    }

    const name = favoriteNameInput.value.trim() || `${toolNames[tool]}自訂設定`;
    const saved = window.Auth.saveCustomFavorite({ ...config, name });
    if (!saved) {
      setStatus('儲存 Favorite 失敗，請確認登入狀態。');
      return;
    }
    setStatus('已儲存至 Favorite。');
    updateFavoriteButton();
  }

  function setupFavoriteControls(saveSelector, nameSelector) {
    favoriteSaveButton = dialog.querySelector(saveSelector);
    favoriteNameInput = dialog.querySelector(nameSelector);
    favoriteNameInput.value = favoriteConfig?.name || '';
    favoriteSaveButton.addEventListener('click', saveFavorite);
    updateFavoriteButton();
  }

  function loadFavoriteConfig() {
    const favoriteId = new URLSearchParams(location.search).get('favorite');
    if (!favoriteId) return;

    favoriteConfig = window.Auth?.customFavorites?.().find((item) =>
      item.id === favoriteId && item.tool === tool) || null;
    if (!favoriteConfig) {
      console.warn('找不到此工具的自訂收藏。');
      return;
    }

    if (locationKind && favoriteConfig.locationCity) {
      const city = window.PickMeTravelLocation?.canonicalCity?.(favoriteConfig.locationCity);
      if (city) {
        selectedCity = city;
        defaultOptions = getLocationDefaults(city);
      }
    }
    if (Array.isArray(favoriteConfig.options)) {
      state.options = topic
        ? readSavedTopicOptions(favoriteConfig.options)
        : optionPool(favoriteConfig.options);
      state.hasCustomOptions = true;
      state.remaining = optionPool(state.options);
    }
    state.noReplacementExplicit = favoriteConfig.noReplacementExplicit === true
      && typeof favoriteConfig.noReplacement === 'boolean';
    state.noReplacement = state.noReplacementExplicit ? favoriteConfig.noReplacement : true;
    state.sound = favoriteConfig.sound !== false;
  }

  function createButton() {
    const actions = document.createElement('div');
    actions.className = topic ? 'topic-page-actions' : 'extended-page-actions';

    if (topic) {
      const favorite = document.createElement('button');
      favorite.className = 'topic-favorite-button';
      favorite.type = 'button';
      favorite.setAttribute('aria-label', `收藏${topicNames[topic]}`);
      favorite.addEventListener('click', () => {
        if (!window.Auth?.user?.()) {
          const next = `${path.split('/').slice(-2).join('/')}${location.search}${location.hash}`;
          (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })(`../login.html?next=${encodeURIComponent(next)}`);
          return;
        }
        const target = `${path.split('/').filter(Boolean).slice(-2).join('/')}${location.search}${location.hash}`;
        window.Auth.toggleTopicFav(`category-${topic}`, target);
        updateFavorite();
      });
      window.addEventListener('storage', updateFavorite);
      actions.appendChild(favorite);
      updateFavorite();

      function updateFavorite() {
        const saved = window.Auth?.isTopicFavorite?.(`category-${topic}`) || false;
        favorite.classList.toggle('is-saved', saved);
        favorite.setAttribute('aria-pressed', String(saved));
        favorite.textContent = saved ? '★ 已收藏主題' : '☆ 收藏主題';
      }
    }

    const customize = document.createElement('button');
    customize.className = topic ? 'topic-customize-button' : 'extended-notebook-button';
    customize.type = 'button';
    customize.setAttribute('aria-label', `開啟${toolNames[tool]}自訂筆記本`);
    customize.innerHTML = topic
      ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20h4l11-11a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg><span>自訂</span>'
      : '<span aria-hidden="true">✎</span><span>自訂</span>';
    customize.addEventListener('click', openNotebook);
    actions.appendChild(customize);
    document.body.appendChild(actions);
  }

  function createNotebook() {
    if (topic) {
      createTopicNotebook();
      return;
    }
    overlay = document.createElement('div');
    overlay.className = 'extended-notebook-overlay';
    overlay.hidden = true;
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeNotebook();
    });

    dialog = document.createElement('section');
    dialog.className = 'extended-notebook';
    dialog.tabIndex = -1;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'extended-notebook-title');
    dialog.addEventListener('click', (event) => event.stopPropagation());
    dialog.innerHTML = `
      <button class="extended-notebook-close" type="button" aria-label="關閉筆記本">×</button>
      <header class="extended-notebook-header">
        <span>PickooL / NOTEBOOK</span>
        <h2 id="extended-notebook-title">${CARD_NAMES[tool]}</h2>
        <img src="${assetUrl(`images/notebook/tool-${toolImages[tool] || tool}.webp`)}" alt="" draggable="false">
      </header>
      <nav class="extended-notebook-tabs" aria-label="筆記本頁面">
        <button type="button" class="is-active" data-page="records">抽取記錄</button>
        <button type="button" data-page="options">選項編輯</button>
        <button type="button" data-page="settings">其他設定</button>
      </nav>
      <section class="extended-notebook-page is-active" data-page-panel="records">
        <h3>抽取記錄</h3>
        <ol class="extended-notebook-records"></ol>
        <button class="extended-notebook-clear" type="button">清除記錄</button>
      </section>
      <section class="extended-notebook-page" data-page-panel="options">
        <h3>選項編輯</h3>
        ${RULE_TEXT[tool] ? `<p class="notebook-rule">${RULE_TEXT[tool]}</p>` : ''}
        <div class="extended-notebook-option-list"></div>
        <form class="extended-notebook-add-form"${LOCKED_OPTIONS ? ' hidden' : ''}>
          <input type="text" maxlength="500" placeholder="留白會自動新增選項" aria-label="新選項">
          <button type="submit">新增選項</button>
        </form>
        <button class="extended-notebook-reset-options" type="button">還原全部選項</button>
      </section>
      <section class="extended-notebook-page" data-page-panel="settings">
        <h3>其他設定</h3>
        <label class="extended-notebook-switch">
          <span><strong>抽取後不放回</strong><small>抽過的選項在補回前不會重複。</small></span>
          <input type="checkbox" data-setting="noReplacement">
        </label>
        <label class="extended-notebook-switch">
          <span><strong>提示音效</strong><small>自訂抽取結果時播放輕柔提示音。</small></span>
          <input type="checkbox" data-setting="sound">
        </label>
        <button class="extended-notebook-save-favorite" type="button">☆ 儲存目前設定至 Favorite</button>
        <label class="extended-notebook-favorite-name">收藏名稱
          <input type="text" maxlength="60" placeholder="${toolNames[tool]}自訂設定">
        </label>
        <button class="extended-notebook-refill" type="button">補回所有抽取選項</button>
      </section>
      <p class="extended-notebook-status" aria-live="polite"></p>
      <div class="extended-notebook-opening-cover" aria-hidden="true">
        <strong>${CARD_NAMES[tool]}</strong>
        <img src="${assetUrl(`images/notebook/tool-${toolImages[tool] || tool}.webp`)}" alt="" draggable="false">
      </div>`;

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    optionList = dialog.querySelector('.extended-notebook-option-list');
    status = dialog.querySelector('.extended-notebook-status');
    records = dialog.querySelector('.extended-notebook-records');

    dialog.querySelector('.extended-notebook-close').addEventListener('click', closeNotebook);
    dialog.querySelectorAll('.extended-notebook-tabs button').forEach((tab) => {
      tab.addEventListener('click', () => showPage(tab.dataset.page));
    });
    dialog.querySelector('.extended-notebook-add-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = event.currentTarget.querySelector('input');
      if (new Set(plainOptionDraft).size >= maxCustomOptionCount) {
        setStatus(`最多可設定 ${maxCustomOptionCount} 個選項。`);
        return;
      }
      if (LOCKED_OPTIONS) return;
      const value = input.value.trim() || nextPlainOptionName();
      if (SINGLE_QUANTITY && plainOptionDraft.includes(value)) {
        setStatus(`「${value}」已經在選項清單中。`);
        return;
      }
      if (POKE_TOTAL && plainOptionDraft.length >= POKE_TOTAL) {
        setStatus(`戳戳樂最多 ${POKE_TOTAL} 格，請先減少其他選項的數量。`);
        return;
      }
      plainOptionDraft.push(value);
      savePlainOptions();
      input.value = '';
      renderPlainOptionEditor();
      setStatus(`已新增「${value}」。`);
    });
    dialog.querySelector('.extended-notebook-reset-options').addEventListener('click', () => {
      if (!defaultOptions.length && Array.isArray(window.PickMePageData?.options)) defaultOptions = readDefaultOptions();
      plainOptionDraft = limitPlainOptionCount(expandOptions(defaultOptions)).filter((v) => !(POKE_TOTAL && v === POKE_FILL));
      savePlainOptions();
      renderPlainOptionEditor();
      setStatus('已還原為工具原本的全部選項。');
    });
    dialog.querySelector('.extended-notebook-clear').addEventListener('click', () => {
      state.records = [];
      persist();
      renderRecords();
      setStatus('已清除抽取記錄。');
    });
    dialog.querySelectorAll('[data-setting]').forEach((input) => {
      input.checked = state[input.dataset.setting];
      input.addEventListener('change', () => {
        state[input.dataset.setting] = input.checked;
        if (input.dataset.setting === 'noReplacement') {
          state.noReplacementExplicit = true;
          resetRemainingOptions();
        }
        persist();
        setStatus(input.dataset.setting === 'noReplacement'
          ? state.noReplacement ? '已開啟抽取後不放回。' : '已關閉抽取後不放回。'
          : state.sound ? '已開啟提示音效。' : '已關閉提示音效。');
      });
    });
    dialog.querySelector('.extended-notebook-refill').addEventListener('click', () => {
      resetRemainingOptions();
      persist();
      setStatus('已補回所有自訂抽選結果。');
    });
    setupFavoriteControls('.extended-notebook-save-favorite', '.extended-notebook-favorite-name input');
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !overlay.hidden) closeNotebook();
    });
  }

  function createTopicNotebook() {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = assetUrl('topic-notebook.css?v=nb4');
    document.head.appendChild(stylesheet);

    overlay = document.createElement('div');
    overlay.className = 'topic-notebook-overlay';
    overlay.hidden = true;
    overlay.addEventListener('click', closeNotebook);

    dialog = document.createElement('section');
    dialog.className = 'topic-notebook';
    dialog.tabIndex = -1;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', `${topicNames[topic]}自訂筆記本`);
    dialog.addEventListener('click', (event) => event.stopPropagation());

    cover = document.createElement('div');
    cover.className = 'topic-notebook-cover';
    cover.innerHTML = `<span class="topic-notebook-cover-kicker">PICKOOL / NOTEBOOK</span><strong>${SELECT_TITLES[topic]}</strong><img src="${assetUrl(`images/notebook/tool-${toolImages[tool] || tool}.webp`)}" alt="${CARD_NAMES[tool]}" draggable="false"><span>${CARD_NAMES[tool]}</span>`;
    openingCover = document.createElement('div');
    openingCover.className = 'topic-notebook-opening-cover';
    openingCover.setAttribute('aria-hidden', 'true');
    const openingTitle = document.createElement('strong');
    openingTitle.textContent = SELECT_TITLES[topic];
    const openingImage = document.createElement('img');
    openingImage.src = assetUrl(`images/notebook/tool-${toolImages[tool] || tool}.webp`);
    openingImage.alt = '';
    openingCover.append(openingTitle, openingImage, document.createTextNode(CARD_NAMES[tool]));

    const pages = document.createElement('div');
    pages.className = 'topic-notebook-pages';
    pages.innerHTML = `
      <nav class="topic-notebook-tabs" aria-label="筆記本頁面">
        <button type="button" class="is-active" data-page="0">抽取記錄</button>
        <button type="button" data-page="1">選項編輯</button>
        <button type="button" data-page="2">其他設定</button>
      </nav>
      <div class="topic-notebook-page-wrap">
        <article class="topic-notebook-page is-active" data-page-panel="0">
          <div class="topic-notebook-page-title"><span>01</span><h2>抽取記錄</h2></div>
          <p class="topic-notebook-help">每次完成抽取後，結果會記錄在這裡。</p>
          <ol class="topic-notebook-records"></ol>
          <button type="button" class="topic-notebook-clear">清除記錄</button>
        </article>
        <article class="topic-notebook-page" data-page-panel="1">
          <div class="topic-notebook-page-title"><span>02</span><h2>選項編輯</h2></div>
          ${RULE_TEXT[tool] ? `<p class="notebook-rule">${RULE_TEXT[tool]}</p>` : ''}
          <div class="topic-notebook-option-list"></div>
          <form class="topic-notebook-add-form"${LOCKED_OPTIONS ? ' hidden' : ''}>
            <input type="text" maxlength="60" placeholder="留白會自動新增選項" aria-label="新選項">
            <button type="submit">新增選項</button>
          </form>
          <button type="button" class="topic-notebook-reset-options">還原全部選項</button>
        </article>
        <article class="topic-notebook-page" data-page-panel="2">
          <div class="topic-notebook-page-title"><span>03</span><h2>其他設定</h2></div>
          <p class="topic-notebook-help">調整抽取方式與筆記本提示音效。</p>
          <label class="topic-notebook-switch-row">
            <span><strong>抽取後不放回</strong><small>已抽取的選項暫不重複，抽完後可重新補回。</small></span>
            <input type="checkbox" role="switch" data-setting="noReplacement">
            <i aria-hidden="true"></i>
          </label>
          <label class="topic-notebook-switch-row">
            <span><strong>提示音效</strong><small>自訂抽取結果時播放輕柔提示音。</small></span>
            <input type="checkbox" role="switch" data-setting="sound">
            <i aria-hidden="true"></i>
          </label>
          <button type="button" class="topic-notebook-save-favorite">☆ 儲存目前設定至 Favorite</button>
          <label class="topic-notebook-favorite-name">收藏名稱
            <input type="text" maxlength="60" placeholder="${toolNames[tool]}自訂設定">
          </label>
          <button type="button" class="topic-notebook-reset-pool">補回所有抽取選項</button>
        </article>
      </div>
      <div class="topic-notebook-page-number"><span>PickooL</span><b>01 / 03</b></div>
    `;

    const closeButton = document.createElement('button');
    closeButton.className = 'topic-notebook-close';
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', '關閉筆記本');
    closeButton.textContent = '×';
    closeButton.addEventListener('click', closeNotebook);

    dialog.append(cover, pages, closeButton, openingCover);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    optionList = dialog.querySelector('.topic-notebook-option-list');
    status = document.createElement('p');
    status.className = 'topic-notebook-status';
    status.setAttribute('aria-live', 'polite');
    dialog.querySelector('.topic-notebook-pages').appendChild(status);
    records = dialog.querySelector('.topic-notebook-records');
    if (locationKind) {
      dialog.querySelector('.topic-notebook-add-form').after(createLocationCitySelect());
    }

    dialog.querySelectorAll('.topic-notebook-tabs button').forEach((tab) => {
      tab.addEventListener('click', () => showPage(Number(tab.dataset.page)));
    });
    dialog.querySelector('.topic-notebook-add-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = event.currentTarget.querySelector('input');
      if (LOCKED_OPTIONS) return;
      const value = input.value.trim() || nextOptionName(optionDraft);
      if (POKE_TOTAL && draftTotal() >= POKE_TOTAL) {
        setStatus(`戳戳樂最多 ${POKE_TOTAL} 格，請先減少其他選項的數量。`);
        return;
      }
      if (optionDraft.length >= maxCustomOptionCount) {
        setStatus(`最多可設定 ${maxCustomOptionCount} 個選項。`);
        return;
      }
      if (optionDraft.some((option) => option.value === value)) {
        setStatus(`「${value}」已經在選項清單中。`);
        input.focus();
        return;
      }
      optionDraft.push({ value, quantity: 1 });
      input.value = '';
      saveTopicOptions();
      renderOptionEditor();
      input.focus();
    });
    dialog.querySelector('.topic-notebook-reset-options').addEventListener('click', () => {
      optionDraft = copyOptions(defaultOptions);
      saveTopicOptions();
      renderOptionEditor();
      setStatus('已還原為此主題工具原本的全部選項。');
    });
    dialog.querySelector('.topic-notebook-clear').addEventListener('click', () => {
      state.records = [];
      persist();
      renderRecords();
    });
    dialog.querySelectorAll('[data-setting]').forEach((input) => {
      input.checked = state[input.dataset.setting];
      input.addEventListener('change', () => {
        state[input.dataset.setting] = input.checked;
        if (input.dataset.setting === 'noReplacement') resetRemainingOptions();
        persist();
        setStatus(input.dataset.setting === 'noReplacement'
          ? state.noReplacement ? '已開啟抽取後不放回。' : '已關閉抽取後不放回。'
          : state.sound ? '已開啟提示音效。' : '已關閉提示音效。');
      });
    });
    dialog.querySelector('.topic-notebook-reset-pool').addEventListener('click', () => {
      resetRemainingOptions();
      persist();
      setStatus('已補回所有抽取選項。');
    });
    setupFavoriteControls('.topic-notebook-save-favorite', '.topic-notebook-favorite-name input');
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !overlay.hidden) closeNotebook();
    });
  }

  function showPage(page) {
    const tabSelector = topic ? '.topic-notebook-tabs button' : '.extended-notebook-tabs button';
    const panelSelector = topic ? '.topic-notebook-page' : '.extended-notebook-page';
    dialog.querySelectorAll(tabSelector).forEach((tab) => {
      const currentPage = topic ? Number(tab.dataset.page) : tab.dataset.page;
      tab.classList.toggle('is-active', currentPage === page);
    });
    dialog.querySelectorAll(panelSelector).forEach((panel, index) => {
      const currentPage = topic ? index : panel.dataset.pagePanel;
      panel.classList.toggle('is-active', currentPage === page);
      if (topic) panel.classList.remove('is-flipping');
      if (topic && index === page) {
        void panel.offsetWidth;
        panel.classList.add('is-flipping');
      }
    });
    if (topic) {
      activeTab = page;
      dialog.querySelector('.topic-notebook-page-number b').textContent =
        `${String(page + 1).padStart(2, '0')} / 03`;
    }
    if (page === (topic ? 0 : 'records')) renderRecords();
    if (!topic && page === 'options') renderPlainOptionEditor();
  }

  function renderRecords() {
    records.replaceChildren();
    if (!state.records.length) {
      const empty = document.createElement('li');
      empty.className = topic ? 'topic-notebook-empty' : 'extended-notebook-empty';
      empty.textContent = '還沒有抽取記錄';
      records.appendChild(empty);
      return;
    }
    state.records.slice().reverse().forEach((record) => {
      const item = document.createElement('li');
      const time = document.createElement('time');
      time.textContent = record.date;
      const result = document.createElement('strong');
      result.textContent = record.result;
      item.append(time, result);
      records.appendChild(item);
    });
  }

  function openNotebook() {
    focusedElement = document.activeElement;
    if (topic) {
      optionDraft = copyOptions(state.options.length ? state.options : defaultOptions);
      renderOptionEditor();
    } else {
      if (!defaultOptions.length && Array.isArray(window.PickMePageData?.options)) {
        defaultOptions = readDefaultOptions();
      }
      plainOptionDraft = state.hasCustomOptions
        ? state.options.slice()
        : expandOptions(defaultOptions);
      renderPlainOptionEditor();
    }
    updateFavoriteButton();
    overlay.hidden = false;
    document.body.classList.add('extended-notebook-open');
    if (topic) {
      clearTimeout(closeTimer);
      dialog.classList.remove('is-opening', 'is-opened', 'is-page-flipping');
      openingCover.hidden = false;
      dialog.classList.add('is-opening');
      showPage(activeTab);
      dialog.focus();
      closeTimer = setTimeout(() => {
        dialog.classList.remove('is-opening');
        dialog.classList.add('is-opened');
        openingCover.hidden = true;
        showPage(0);
        renderRecords();
      }, 620);
    } else {
      clearTimeout(openingTimer);
      dialog.classList.remove('is-opening', 'is-opened');
      dialog.classList.add('is-opening');
      openingTimer = setTimeout(() => {
        dialog.classList.remove('is-opening');
        dialog.classList.add('is-opened');
      }, 620);
      dialog.focus();
      renderRecords();
    }
  }

  function renderPlainOptionEditor() {
    if (!optionList) return;
    optionList.replaceChildren();
    if (!plainOptionDraft.length) {
      const empty = document.createElement('p');
      empty.className = 'extended-notebook-options-empty';
      empty.textContent = '目前沒有自訂選項，將沿用遊戲原有結果。';
      optionList.appendChild(empty);
      return;
    }

    const grouped = new Map();
    plainOptionDraft.forEach((value) => grouped.set(value, (grouped.get(value) || 0) + 1));
    let rowIndex = 0;
    grouped.forEach((quantityValue, value) => {
      rowIndex += 1;
      const row = document.createElement('div');
      row.className = 'extended-notebook-option-row';

      const number = document.createElement('span');
      number.className = 'extended-notebook-option-number';
      number.textContent = String(rowIndex).padStart(2, '0');

      const name = document.createElement('input');
      name.className = 'extended-notebook-option-value';
      name.type = 'text';
      name.maxLength = 500;
      name.value = value;
      name.setAttribute('aria-label', `${value}選項內容`);
      name.addEventListener('change', () => {
        const nextValue = name.value.trim();
        plainOptionDraft = nextValue
          ? plainOptionDraft.map((option) => option === value ? nextValue : option)
          : plainOptionDraft.filter((option) => option !== value);
        savePlainOptions();
        renderPlainOptionEditor();
      });

      const quantity = document.createElement('input');
      quantity.className = 'extended-notebook-option-quantity';
      quantity.type = 'number';
      quantity.min = '1';
      quantity.max = POKE_TOTAL ? String(POKE_TOTAL) : '999';
      quantity.value = String(SINGLE_QUANTITY ? 1 : quantityValue);
      quantity.disabled = LOCKED_OPTIONS || SINGLE_QUANTITY;
      quantity.setAttribute('aria-label', `${value}的抽選數量`);
      quantity.addEventListener('change', () => {
        const nextQuantity = Number(quantity.value);
        if (!Number.isInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > 999) {
          setStatus('項目數量請設定為 1 到 999。');
          quantity.value = String(quantityValue);
          return;
        }
        if (POKE_TOTAL && plainOptionDraft.length - quantityValue + nextQuantity > POKE_TOTAL) {
          setStatus(`戳戳樂最多 ${POKE_TOTAL} 格，目前其他選項已用 ${plainOptionDraft.length - quantityValue} 格。`);
          quantity.value = String(quantityValue);
          return;
        }
        plainOptionDraft = plainOptionDraft.filter((option) => option !== value);
        plainOptionDraft.push(...Array(nextQuantity).fill(value));
        savePlainOptions();
        renderPlainOptionEditor();
      });

      const remove = document.createElement('button');
      remove.className = 'extended-notebook-remove-option';
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `刪除選項：${value}`);
      remove.hidden = LOCKED_OPTIONS;
      remove.addEventListener('click', () => {
        plainOptionDraft = plainOptionDraft.filter((option) => option !== value);
        savePlainOptions();
        renderPlainOptionEditor();
      });

      row.append(number, name, quantity, remove);
      optionList.appendChild(row);
    });
    renderPokeFill();
  }

  /* 戳戳樂：顯示會自動補上幾個「銘謝惠顧」 */
  function renderPokeFill() {
    if (!POKE_TOTAL || !optionList) return;
    const left = Math.max(0, POKE_TOTAL - draftTotal());
    const note = document.createElement('p');
    note.className = 'notebook-fill-note';
    note.textContent = left
      ? `目前 ${POKE_TOTAL - left} 格，另外 ${left} 格會自動補「${POKE_FILL}」。`
      : `已經填滿 ${POKE_TOTAL} 格。`;
    optionList.appendChild(note);
  }

  function savePlainOptions() {
    state.options = plainOptionDraft.slice();
    state.hasCustomOptions = true;
    state.remaining = state.options.slice();
    persist();
    if (tool === 'puzzle') window.dispatchEvent(new Event('pickme-puzzle-options-changed'));
    publishOptions();
  }

  function nextPlainOptionName() {
    let number = 1;
    while (plainOptionDraft.includes(`選項${toChineseNumber(number)}`)) number += 1;
    return `選項${toChineseNumber(number)}`;
  }

  function renderOptionEditor() {
    if (!optionList) return;
    optionList.replaceChildren();
    if (!optionDraft.length) {
      const empty = document.createElement('p');
      empty.className = 'extended-notebook-options-empty';
      empty.textContent = '找不到此主題工具的預設選項資料。';
      optionList.appendChild(empty);
      return;
    }
    optionDraft.forEach((option, index) => {
      const row = document.createElement('div');
      row.className = `topic-notebook-option${option.quantity === 0 ? ' is-inactive' : ''}`;
      const number = document.createElement('span');
      number.className = 'topic-notebook-option-number';
      number.textContent = String(index + 1).padStart(2, '0');
      const text = document.createElement('span');
      text.className = 'topic-notebook-option-text';
      text.textContent = option.value;
      const quantity = document.createElement('input');
      quantity.type = 'number';
      quantity.min = '0';
      quantity.max = '999';
      quantity.inputMode = 'numeric';
      quantity.className = 'topic-notebook-option-quantity';
      quantity.value = String(SINGLE_QUANTITY ? Math.min(1, option.quantity) : option.quantity);
      quantity.disabled = LOCKED_OPTIONS || SINGLE_QUANTITY;
      if (POKE_TOTAL) quantity.max = String(POKE_TOTAL);
      quantity.setAttribute('aria-label', `${option.value}的抽選數量`);
      quantity.addEventListener('change', () => {
        const value = Number(quantity.value);
        if (!Number.isInteger(value) || value < 0 || value > 999) {
          setStatus('項目數量請設定為 0 到 999。');
          quantity.value = String(option.quantity);
          return;
        }
        if (POKE_TOTAL && draftTotal() - option.quantity + value > POKE_TOTAL) {
          setStatus(`戳戳樂最多 ${POKE_TOTAL} 格，目前其他選項已用 ${draftTotal() - option.quantity} 格。`);
          quantity.value = String(option.quantity);
          return;
        }
        option.quantity = value;
        saveTopicOptions();
        renderOptionEditor();
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'topic-notebook-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `刪除選項：${option.value}`);
      remove.hidden = LOCKED_OPTIONS;
      remove.addEventListener('click', () => {
        optionDraft.splice(index, 1);
        saveTopicOptions();
        renderOptionEditor();
      });
      row.append(number, text, quantity, remove);
      optionList.appendChild(row);
    });
    renderPokeFill();
  }

  function nextOptionName(options) {
    const values = new Set(options.map((option) => option.value));
    let number = 1;
    while (values.has(`選項${toChineseNumber(number)}`)) number += 1;
    return `選項${toChineseNumber(number)}`;
  }

  function saveTopicOptions() {
    state.options = copyOptions(optionDraft);
    state.hasCustomOptions = true;
    state.remaining = expandOptions(state.options);
    persist();
    if (tool === 'puzzle') window.dispatchEvent(new Event('pickme-puzzle-options-changed'));
    publishOptions();
  }

  function closeNotebook() {
    if (overlay.hidden) return;
    clearTimeout(closeTimer);
    clearTimeout(openingTimer);
    overlay.hidden = true;
    document.body.classList.remove('extended-notebook-open');
    focusedElement?.focus();
  }

  function isVisible(element) {
    if (!element || !element.getClientRects().length) return false;
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (node.hidden || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return false;
      }
    }
    return true;
  }

  function recordResult(result) {
    state.records.push({
      date: new Intl.DateTimeFormat('zh-TW', { dateStyle: 'short', timeStyle: 'short' }).format(new Date()),
      result,
    });
    if (state.records.length > 100) state.records.splice(0, state.records.length - 100);
    persist();
    if (state.sound) playNotebookSound();
  }

  // 提示音共用一個音效引擎：每次都新建會讓畫面停頓約 0.2 秒（例如點冰棒時）。
  // 頁面閒下來時先建好（尚未互動時是暫停狀態），播放時再喚醒，點下去就不會卡。
  function sharedAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!window.__pickoolAudio || window.__pickoolAudio.state === 'closed') window.__pickoolAudio = new AudioContextClass();
    const context = window.__pickoolAudio;
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 1200)))(() => { try { sharedAudioContext(); } catch (error) { /* 忽略 */ } });

  function playNotebookSound() {
    try {
      const context = sharedAudioContext();
      if (!context) return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.06, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.16);
    } catch (error) {
      console.error('無法播放自訂提示音效。', error);
    }
  }

  function chooseOption(original) {
    if (GAME_DRIVEN.has(tool)) return original;
    if (!topic && !state.hasCustomOptions && !state.noReplacement) return original;
    const options = activeOptions();
    const pool = state.noReplacement ? state.remaining : optionPool(options);
    if (!pool.length) return original;
    const index = Math.floor(Math.random() * pool.length);
    const [selected] = state.noReplacement ? pool.splice(index, 1) : [pool[index]];
    return selected;
  }

  // Tied winners (e.g. 打地鼠) are rendered as one element per option.
  function readResultText(target) {
    const items = [...target.children]
      .map((child) => child.textContent.trim())
      .filter(Boolean);
    return items.length > 1 ? items.join('、') : target.textContent.trim();
  }

  function applyResult() {
    const result = results[tool];
    const target = document.querySelector(result.target);
    const gate = document.querySelector(result.gate);
    if (!target || !isVisible(gate)) {
      lastSource = '';
      lastApplied = '';
      return;
    }
    const original = readResultText(target);
    if (!original || original === lastApplied || original === lastSource) return;
    lastSource = original;
    lastApplied = original;
    // 遊戲已經從筆記本提供的選項抽好、畫面也照結果演完：直接記錄，不改寫畫面上的結果
    if (state.noReplacement && SYNC_REMAINING.has(tool)) {
      const index = state.remaining.indexOf(original);
      if (index >= 0) state.remaining.splice(index, 1);
      if (!state.remaining.length) resetRemainingOptions();
    }
    recordResult(original);
  }

  function observeResults() {
    const result = results[tool];
    const target = document.querySelector(result.target);
    const gate = document.querySelector(result.gate);
    if (!target || !gate) {
      console.error(`找不到「${toolNames[tool]}」的結果欄位，自訂結果不會套用。`);
      return;
    }
    // Throttle instead of debounce: games that animate a HUD every frame would
    // otherwise keep pushing the check back and the result would never be recorded.
    // A trailing check also runs once the page settles, so a result overlay that
    // fades out (no further mutations) is still seen as closed before the next round.
    new MutationObserver(() => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(applyResult, 900);
      if (resultTimer) return;
      resultTimer = window.setTimeout(() => {
        resultTimer = 0;
        applyResult();
      }, 220);
    }).observe(document.body, {
      childList: true,
      characterData: true,
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'style', 'hidden'],
    });
  }

  function initialize() {
    if (Array.isArray(window.PickMePageData?.options)) {
      gameOptions = window.PickMePageData.options;
      pristineGameOptions = gameOptions.slice();
    }
    if (locationKind) selectedCity = getInitialLocationCity();
    defaultOptions = readDefaultOptions();
    loadState();
    loadFavoriteConfig();
    if (locationKind) notifyLocationCityChanged();
    createNotebook();
    createButton();
    publishOptions();
    if (tool === 'puzzle') {
      window.PickMePuzzleNotebook = { choose: chooseOption, record: recordResult };
      return;
    }
    observeResults();
  }

  function initializeWithAuth() {
    if (window.Auth) {
      const user = window.Auth.user?.();
      persistentKey = `${storageKey}${user?.email ? encodeURIComponent(user.email) : 'guest'}`;
      initialize();
      return;
    }
    const authScript = document.createElement('script');
    authScript.src = assetUrl('auth.js');
    authScript.addEventListener('load', () => {
      const user = window.Auth?.user?.();
      persistentKey = `${storageKey}${user?.email ? encodeURIComponent(user.email) : 'guest'}`;
      initialize();
    }, { once: true });
    authScript.addEventListener('error', () => {
      console.error('無法載入登入狀態，自訂筆記本將以訪客模式啟動。');
      persistentKey = `${storageKey}guest`;
      initialize();
    }, { once: true });
    document.body.appendChild(authScript);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeWithAuth, { once: true });
  } else {
    initializeWithAuth();
  }
})();
