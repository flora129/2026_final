(() => {
  'use strict';

  const filename = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  const topicPrefix = /^(challenge|draw|food|gift|outfit|travel)-/;
  const tool = topicPrefix.test(filename) ? filename.replace(topicPrefix, '') : filename;
  const supportedTools = new Set([
    'card', 'catcher', 'claw', 'dice', 'fish', 'flower', 'gachagacha', 'gacha',
    'house', 'maze', 'mole', 'poke', 'popsicle', 'puzzle', 'rhythm', 'sky',
    'slot', 'spiral', 'teeth', 'wheel'
  ]);
  if (!supportedTools.has(tool)) return;

  const toolNames = {
    gacha: '扭蛋機', slot: '拉霸機', claw: '娃娃機', wheel: '轉盤', card: '抽卡機',
    catcher: '食材掉落菜籃遊戲', dice: '幸運骰子', fish: '捕魚', flower: '幸運花朵',
    gachagacha: '八角形抽獎機', house: '黑暗小屋', maze: '都市迷宮',
    mole: '打地鼠', poke: '敲敲樂', popsicle: '冰棒抽選', puzzle: '拼圖',
    rhythm: '節奏挑戰', sky: '天空冒險', spiral: '螺旋抽選', teeth: '小貓牙齒'
  };
  // 筆記本左側封面顯示工具介紹頁卡片上的名稱
  const CARD_NAMES = { catcher: '食材收集', dice: '骰子', flower: '剝花瓣', fish: '捕魚', gachagacha: '扭蛋機', house: '小黑屋', maze: '迷宮', mole: '打地鼠', popsicle: '冰棒刮刮樂', poke: '戳戳樂', puzzle: '拼圖', rhythm: '音遊', sky: '飛行模擬器', spiral: '螺旋球球', teeth: '小貓牙齒', gacha: '扭蛋機', slot: '拉霸機', claw: '夾娃娃機', wheel: '轉盤', card: '抽卡機' };
  const topicNames = {
    travel: '假日去哪逛',
    food: '三餐吃什麼',
    draw: '畫畫沒靈感',
    challenge: '社牛大挑戰',
    outfit: '穿什麼',
  };
  const SLOT_DEFAULT_OPTIONS = ['熊', '小鳥', '兔子', '貓', '狗', '狐狸', '企鵝'];
  const limits = { slot: 3, claw: 5 };
  const defaultOptionCounts = {
    gacha: 10, slot: 7, claw: 5, wheel: 5, card: 3,
    catcher: 5, dice: 5, fish: 5, flower: 5, gachagacha: 5, house: 5,
    maze: 5, mole: 5, poke: 5, popsicle: 5, puzzle: 5, rhythm: 5,
    sky: 5, spiral: 5, teeth: 5
  };
  const pageStateKey = `pickme_tool_notebook:${tool}:`;
  const user = window.Auth?.user?.();
  // 未登入時以訪客身分保存在此瀏覽器，與其他工具的筆記本一致。
  const pageStateId = `${pageStateKey}${user?.email ? encodeURIComponent(user.email) : 'guest'}`;
  const favorites = window.Auth?.customFavorites?.() || [];
  const params = new URLSearchParams(location.search);
  const topicId = params.get('topic');
  const topicFavoriteId = Object.hasOwn(topicNames, topicId) ? `category-${topicId}` : null;
  const favoriteId = params.get('favorite');
  const favoriteConfig = favoriteId ? favorites.find((item) => item.id === favoriteId && item.tool === tool) : null;
  let draftConfig = null;
  let sequence = 0;
  try {
    draftConfig = params.has('draft') ? JSON.parse(params.get('draft')) : null;
  } catch (error) {
    console.error('讀取待登入的工具設定失敗。', error);
  }
  const state = {
    groups: initialGroups(),
    mode: 'matching',
    noReplacement: true,
    noReplacementExplicit: false,
    sound: true,
    records: [],
  };
  let overlay;
  let book;
  let status;
  let recordsList;
  let optionsPanel;
  let openedFavorite = false;

  function initialGroups(mode = 'matching') {
    if (tool === 'card') {
      return ['SSR', 'SR', 'R'].map((label, index) => ({
        id: newId(),
        label,
        options: [{ id: newId(), value: `選項${['一', '二', '三'][index]}` }],
        used: [],
      }));
    }
    if (tool === 'slot') {
      const makeGroup = (label) => ({
        id: newId(),
        label,
        options: SLOT_DEFAULT_OPTIONS.map((value) => ({ id: newId(), value })),
        used: [],
      });
      return mode === 'combination'
        ? [1, 2, 3].map((index) => makeGroup(`類別 ${index}`))
        : [makeGroup('小動物')];
    }
    return [{
      id: newId(),
      label: '自訂選項',
      options: Array.from({ length: defaultOptionCounts[tool] || 3 }, (_, index) => ({
        id: newId(),
        value: `選項${toChineseNumber(index + 1)}`,
      })),
      used: [],
    }];
  }

  function toChineseNumber(number) {
    const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (number <= 10) return number === 10 ? '十' : digits[number];
    if (number < 20) return `十${digits[number % 10]}`;
    if (number < 100) return `${digits[Math.floor(number / 10)]}十${number % 10 ? digits[number % 10] : ''}`;
    return String(number);
  }

  function nextOptionName(group) {
    const names = new Set(group.options.map((option) => option.value));
    let number = 1;
    while (names.has(`選項${toChineseNumber(number)}`)) number += 1;
    return `選項${toChineseNumber(number)}`;
  }

  function newId() {
    sequence += 1;
    return `${Date.now().toString(36)}-${sequence.toString(36)}`;
  }

  function normalizeGroups(groups, mode = 'matching') {
    if (!Array.isArray(groups)) return initialGroups(mode);
    const maximum = limits[tool] || (tool === 'card' ? 3 : 1);
    const sourceGroups = groups.slice(0, maximum);
    const normalized = sourceGroups.map((group, index) => ({
      id: typeof group.id === 'string' ? group.id : newId(),
      label: tool === 'card' ? ['SSR', 'SR', 'R'][index] : String(group.label || `類別 ${index + 1}`).trim(),
      options: Array.isArray(group.options)
        ? group.options.map((option) => typeof option === 'string'
          ? { id: newId(), value: option.trim() }
          : { id: typeof option?.id === 'string' ? option.id : newId(), value: String(option?.value || '').trim() })
          .filter((option) => option.value)
        : [],
      used: Array.isArray(group.used) ? group.used.filter((id) => typeof id === 'string') : [],
    }));
    if (tool === 'card') {
      return ['SSR', 'SR', 'R'].map((label, index) =>
        normalized[index] || { id: newId(), label, options: [], used: [] });
    }
    if (tool === 'slot') {
      const upgradeOptions = (options) => {
        const legacyOptions = new Set(['選項一', '選項二', '選項三']);
        const savedOptions = options.filter((option) => !legacyOptions.has(option.value));
        if (savedOptions.length === 0) return SLOT_DEFAULT_OPTIONS.map((value) => ({ id: newId(), value }));
        const defaults = SLOT_DEFAULT_OPTIONS.flatMap((value) => {
          const existing = savedOptions.filter((option) => option.value === value);
          return existing.length ? existing : [{ id: newId(), value }];
        });
        defaults.push(...savedOptions.filter((option) => !SLOT_DEFAULT_OPTIONS.includes(option.value)));
        return defaults;
      };
      if (mode === 'matching') {
        let savedOptions = normalized.flatMap((group) => group.options);
        if (normalized.length > 1) {
          const seenAnimals = new Set();
          savedOptions = savedOptions.filter((option) => {
            if (!SLOT_DEFAULT_OPTIONS.includes(option.value)) return true;
            if (seenAnimals.has(option.value)) return false;
            seenAnimals.add(option.value);
            return true;
          });
        }
        const options = upgradeOptions(savedOptions);
        const optionIds = new Set(options.map((option) => option.id));
        return [{
          id: normalized[0]?.id || newId(),
          label: '小動物',
          options,
          used: [...new Set(normalized.flatMap((group) => group.used).filter((id) => optionIds.has(id)))],
        }];
      }
      return [0, 1, 2].map((index) => {
        const group = normalized[index] || {
          id: newId(),
          label: `類別 ${index + 1}`,
          options: [],
          used: [],
        };
        const options = upgradeOptions(group.options);
        const optionIds = new Set(options.map((option) => option.id));
        return {
          ...group,
          label: ['小動物', '共用選項', '選項類別'].includes(group.label)
            ? `類別 ${index + 1}`
            : group.label || `類別 ${index + 1}`,
          options,
          used: group.used.filter((id) => optionIds.has(id)),
        };
      });
    }
    return normalized.length ? normalized : initialGroups();
  }

  function getConfig() {
    return {
      tool,
      ...(Object.hasOwn(topicNames, topicId) ? { topic: topicId } : {}),
      groups: state.groups.map((group) => ({
        id: group.id,
        label: group.label,
        options: group.options.filter((option) => option.value.trim()).map((option) => ({ ...option })),
        used: group.used.slice(),
      })),
      mode: state.mode,
      noReplacement: state.noReplacement,
      noReplacementExplicit: state.noReplacementExplicit,
      sound: state.sound,
    };
  }

  function synchronize() {
    if (typeof window.PickMeIntroTool?.configure !== 'function') return false;
    const applied = window.PickMeIntroTool.configure(getConfig());
    if (applied === false) return false;
    state.groups.forEach((group) => {
      const optionIds = new Set(group.options.map((option) => option.id));
      group.used = group.used.filter((id) => optionIds.has(id));
    });
    persist();
    renderOptions();
    return true;
  }

  function commitOptions() {
    if (tool === 'card' && typeof window.PickMeIntroTool?.configure !== 'function') {
      persist();
      renderOptions();
      return;
    }
    synchronize();
  }

  function persist() {
    if (!pageStateId) return;
    try {
      localStorage.setItem(pageStateId, JSON.stringify({
        ...getConfig(),
        records: state.records.slice(-100),
      }));
    } catch (error) {
      console.error('儲存工具自訂筆記本失敗。', error);
      setStatus('設定無法儲存，請檢查瀏覽器儲存空間。');
    }
    updateFavoriteButton();
  }

  function loadState() {
    if (favoriteConfig) {
      state.mode = favoriteConfig.mode === 'combination' ? 'combination' : 'matching';
      state.groups = normalizeGroups(favoriteConfig.groups, state.mode);
      state.noReplacementExplicit = favoriteConfig.noReplacementExplicit === true
        && typeof favoriteConfig.noReplacement === 'boolean';
      state.noReplacement = state.noReplacementExplicit ? favoriteConfig.noReplacement : true;
      state.sound = favoriteConfig.sound !== false;
      return;
    }
    if (draftConfig) {
      state.mode = draftConfig.mode === 'combination' ? 'combination' : 'matching';
      state.groups = normalizeGroups(draftConfig.groups, state.mode);
      state.noReplacementExplicit = draftConfig.noReplacementExplicit === true
        && typeof draftConfig.noReplacement === 'boolean';
      state.noReplacement = state.noReplacementExplicit ? draftConfig.noReplacement : true;
      state.sound = draftConfig.sound !== false;
      return;
    }
    if (!pageStateId) return;
    try {
      const saved = JSON.parse(localStorage.getItem(pageStateId) || 'null');
      if (!saved) return;
      state.mode = saved.mode === 'combination' ? 'combination' : 'matching';
      state.groups = normalizeGroups(saved.groups, state.mode);
      state.noReplacementExplicit = saved.noReplacementExplicit === true
        && typeof saved.noReplacement === 'boolean';
      state.noReplacement = state.noReplacementExplicit ? saved.noReplacement : true;
      state.sound = saved.sound !== false;
      state.records = Array.isArray(saved.records) ? saved.records.slice(-100) : [];
    } catch (error) {
      console.error('讀取工具自訂筆記本失敗。', error);
      localStorage.removeItem(pageStateId);
    }
  }

  function tutorialFinished() {
    if (tool === 'gacha') {
      return !document.querySelector('#tutorialOverlay')?.classList.contains('show');
    }
    const card = document.querySelector('#tutorialCard, #tutorial-card');
    return !card || card.classList.contains('hidden');
  }

  function installTutorialObserver() {
    if (favoriteConfig || draftConfig) {
      const skip = document.querySelector('#tutorialSkip, #tutorial-skip');
      if (skip && !tutorialFinished()) skip.click();
    }
    if (tutorialFinished()) {
      revealButton();
      return;
    }
    const observer = new MutationObserver(() => {
      if (!tutorialFinished()) return;
      observer.disconnect();
      revealButton();
    });
    observer.observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
  }

  function revealButton() {
    synchronize();
    const actions = document.createElement('div');
    actions.className = 'tool-page-actions';

    if (topicFavoriteId) {
      const favoriteButton = document.createElement('button');
      favoriteButton.className = 'tool-topic-favorite-button';
      favoriteButton.type = 'button';
      favoriteButton.setAttribute('aria-label', `收藏${topicNames[topicId]}`);

      function updateTopicFavorite() {
        const saved = window.Auth?.isTopicFavorite?.(topicFavoriteId) || false;
        favoriteButton.classList.toggle('is-saved', saved);
        favoriteButton.setAttribute('aria-pressed', String(saved));
        favoriteButton.textContent = saved ? '★ 已收藏主題' : '☆ 收藏主題';
      }

      favoriteButton.addEventListener('click', () => {
        if (!window.Auth?.user?.()) {
          const next = `tool/${tool}.html?topic=${encodeURIComponent(topicId)}`;
          (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })(`../login.html?next=${encodeURIComponent(next)}`);
          return;
        }
        const target = `${location.pathname.split('/').filter(Boolean).slice(-2).join('/')}${location.search}${location.hash}`;
        window.Auth.toggleTopicFav(topicFavoriteId, target);
        updateTopicFavorite();
      });
      window.addEventListener('storage', updateTopicFavorite);
      updateTopicFavorite();
      actions.appendChild(favoriteButton);
    }

    const button = document.createElement('button');
    button.className = 'tool-notebook-button';
    button.type = 'button';
    button.setAttribute('aria-label', `開啟${toolNames[tool]}自訂筆記本`);
    button.innerHTML = '<span aria-hidden="true">✎</span><span>自訂</span>';
    button.addEventListener('click', openNotebook);
    actions.appendChild(button);
    document.body.appendChild(actions);
    if ((favoriteConfig || draftConfig) && !openedFavorite) {
      openedFavorite = true;
      window.setTimeout(openNotebook, 120);
    }
  }

  function openNotebook() {
    overlay.hidden = false;
    document.body.classList.add('tool-notebook-open');
    book.classList.remove('is-opened');
    book.classList.add('is-opening');
    window.setTimeout(() => {
      book.classList.remove('is-opening');
      book.classList.add('is-opened');
    }, 620);
    book.focus();
    renderOptions();
    renderRecords();
  }

  function closeNotebook(event) {
    if (event && event.target !== overlay) return;
    overlay.hidden = true;
    document.body.classList.remove('tool-notebook-open');
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function createNotebook() {
    overlay = document.createElement('div');
    overlay.className = 'tool-notebook-overlay';
    overlay.hidden = true;
    overlay.addEventListener('click', closeNotebook);

    book = document.createElement('section');
    book.className = tool === 'card'
      ? 'tool-notebook tool-notebook-card-layout'
      : 'tool-notebook';
    book.tabIndex = -1;
    book.setAttribute('role', 'dialog');
    book.setAttribute('aria-modal', 'true');
    book.setAttribute('aria-label', `${toolNames[tool]}自訂筆記本`);
    book.addEventListener('click', (event) => event.stopPropagation());

    const categoryEditor = tool === 'card'
      ? `<div class="tool-notebook-card-editor">
          <div class="tool-notebook-card-options-list" data-card-options-list></div>
          <form class="tool-notebook-card-add-form">
            <input type="text" maxlength="500" aria-label="新卡牌選項" placeholder="留白會自動新增選項">
            <select aria-label="新卡牌等級">
              <option value="0">SSR 等級</option>
              <option value="1">SR 等級</option>
              <option value="2" selected>R 等級</option>
            </select>
            <button type="submit">新增選項</button>
          </form>
          <button class="tool-notebook-card-reset" type="button">重設項目</button>
        </div>`
      : `<div class="tool-notebook-groups"></div>
         <button class="tool-notebook-add-group" type="button">＋ 新增類別</button>`;
    const slotMode = tool === 'slot'
      ? `<fieldset class="tool-notebook-mode"><legend>拉霸結果方式</legend>
          <label><input type="radio" name="tool-slot-mode" value="matching" checked><span><strong>同類連連看</strong><small>三個轉輪抽同一類選項，三項相同即連線。</small></span></label>
          <label><input type="radio" name="tool-slot-mode" value="combination"><span><strong>異類組合搭配</strong><small>各類別各抽一項，三項相同才顯示連線。</small></span></label>
        </fieldset>`
      : '';
    book.innerHTML = `
      <button class="tool-notebook-close" type="button" aria-label="關閉筆記本">×</button>
      <header class="tool-notebook-cover"><span>PICKOOL / NOTEBOOK</span><h2>${CARD_NAMES[tool]}</h2><img src="../images/notebook/tool-${tool}.webp" alt=""></header>
      <nav class="tool-notebook-tabs" aria-label="筆記本頁面">
        <button type="button" data-page="records" class="is-active">抽取記錄</button>
        <button type="button" data-page="edit">選項編輯</button>
        <button type="button" data-page="settings">其他設定</button>
      </nav>
      <div class="tool-notebook-content">
        <section class="tool-notebook-page is-active" data-page-panel="records">
          <h3>抽取記錄</h3><p class="tool-notebook-help">${tool === 'slot'
            ? '每次轉動完成後，三個轉輪的結果都會記錄在這裡。'
            : '每次完成抽取後，結果會記錄在這裡。'}</p>
          <ol class="tool-notebook-records"></ol><button class="tool-notebook-clear" type="button">清除記錄</button>
        </section>
        <section class="tool-notebook-page" data-page-panel="edit">
          <h3>選項編輯</h3>
          <p class="tool-notebook-help">${tool === 'card'
            ? '設定每個項目放入工具的數量，數量越多，抽中的機率越高。'
            : tool === 'slot'
              ? '同類連連看共用一組選項；異類組合搭配可分別編輯三個類別。'
            : '內容完全依照你輸入的選項抽取，不會以預設項目補足。可調整每個項目的數量，數量越多越容易抽中。'}</p>
          ${slotMode}${categoryEditor}
        </section>
        <section class="tool-notebook-page" data-page-panel="settings">
          <h3>其他設定</h3>
          <p class="tool-notebook-help">${tool === 'slot'
            ? '調整抽取後是否不放回，以及拉霸提示音效。'
            : '調整抽取方式與筆記本提示音效。'}</p>
          <label class="tool-notebook-switch"><span><strong>抽取後不放回</strong><small>抽過的選項在補回前不會重複。</small></span><input type="checkbox" data-setting="noReplacement"><i></i></label>
          <label class="tool-notebook-switch"><span><strong>提示音效</strong><small>${tool === 'slot' ? '每次開始轉動時播放輕柔提示音。' : '自訂抽取結果時播放輕柔提示音。'}</small></span><input type="checkbox" data-setting="sound"><i></i></label>
          <button class="tool-notebook-save-favorite" type="button">☆ 儲存目前設定至 Favorite</button>
          <label class="tool-notebook-favorite-name">收藏名稱<input type="text" maxlength="60" placeholder="${toolNames[tool]}自訂設定"></label>
          <button class="tool-notebook-refill" type="button">補回所有抽取選項</button>
        </section>
      </div>
      <p class="tool-notebook-status" aria-live="polite"></p>`;

    if (tool === 'card') {
      const pageNumber = document.createElement('div');
      pageNumber.className = 'tool-notebook-card-page-number';
      pageNumber.innerHTML = '<span>PickooL</span><b>01 / 03</b>';
      book.querySelector('.tool-notebook-content').appendChild(pageNumber);
    }

    const openingCover = document.createElement('div');
    openingCover.className = 'tool-notebook-opening-cover';
    const openingTitle = document.createElement('strong');
    openingTitle.textContent = CARD_NAMES[tool];
    const openingImage = document.createElement('img');
    openingImage.src = `../images/notebook/tool-${tool}.webp`;
    openingImage.alt = '';
    openingCover.append(openingTitle, openingImage);
    book.appendChild(openingCover);

    overlay.appendChild(book);
    document.body.appendChild(overlay);
    status = book.querySelector('.tool-notebook-status');
    recordsList = book.querySelector('.tool-notebook-records');
    optionsPanel = book.querySelector('.tool-notebook-groups');

    book.querySelector('.tool-notebook-close').addEventListener('click', () => closeNotebook());
    book.querySelectorAll('.tool-notebook-tabs button').forEach((tab) => tab.addEventListener('click', () => showPage(tab.dataset.page)));
    book.querySelector('.tool-notebook-clear').addEventListener('click', () => {
      state.records = [];
      persist();
      renderRecords();
    });
    book.querySelector('[data-setting="noReplacement"]').checked = state.noReplacement;
    book.querySelector('[data-setting="sound"]').checked = state.sound;
    book.querySelectorAll('[data-setting]').forEach((input) => input.addEventListener('change', () => {
      state[input.dataset.setting] = input.checked;
      if (input.dataset.setting === 'noReplacement') state.noReplacementExplicit = true;
      synchronize();
    }));
    book.querySelector('.tool-notebook-refill').addEventListener('click', () => {
      state.groups.forEach((group) => { group.used = []; });
      setStatus('已補回所有抽取選項。');
      synchronize();
    });
    book.querySelector('.tool-notebook-save-favorite').addEventListener('click', saveFavorite);
    if (favoriteConfig?.name) {
      book.querySelector('.tool-notebook-favorite-name input').value = favoriteConfig.name;
    }
    updateFavoriteButton();
    book.querySelector('.tool-notebook-add-group')?.addEventListener('click', addGroup);
    book.querySelector('.tool-notebook-card-add-form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const input = form.querySelector('input');
      const group = state.groups[Number(form.querySelector('select').value)];
      addOption(group, input.value);
      input.value = '';
    });
    book.querySelector('.tool-notebook-card-reset')?.addEventListener('click', () => {
      state.groups = initialGroups();
      setStatus('項目已還原為預設內容及數量。');
      commitOptions();
    });
    book.querySelectorAll('.tool-notebook-mode input').forEach((input) => {
      input.checked = input.value === state.mode;
      input.addEventListener('change', () => {
        state.mode = input.value;
        state.groups = normalizeGroups(state.groups, state.mode);
        synchronize();
        renderOptions();
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !overlay.hidden) closeNotebook();
    });
  }

  function emptyGroup() {
    return { id: newId(), label: `類別 ${state.groups.length + 1}`, options: [], used: [] };
  }

  function addOption(group, value = '') {
    group.options.push({ id: newId(), value: value.trim() || nextOptionName(group) });
    commitOptions();
  }

  function createAddOptionForm(group) {
    const form = document.createElement('form');
    form.className = 'tool-notebook-add-option-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 500;
    input.placeholder = '留白會自動新增選項';
    input.setAttribute('aria-label', `新增至${group.label}`);
    const button = document.createElement('button');
    button.className = 'tool-notebook-add-option';
    button.type = 'submit';
    button.textContent = '新增選項';
    form.append(input, button);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      addOption(group, input.value);
      input.value = '';
    });
    return form;
  }

  function renderOptionList(group, container, rarity = null, startIndex = 0, clear = true) {
    if (clear) container.replaceChildren();
    const grouped = new Map();
    group.options.forEach((option) => {
      if (!grouped.has(option.value)) grouped.set(option.value, []);
      grouped.get(option.value).push(option);
    });
    let rowIndex = startIndex;
    grouped.forEach((options, value) => {
      rowIndex += 1;
      const row = document.createElement('div');
      row.className = 'tool-notebook-option-row tool-notebook-numbered-option-row';
      const number = document.createElement('span');
      number.className = 'tool-notebook-option-number';
      number.textContent = String(rowIndex).padStart(2, '0');

      const name = document.createElement('input');
      name.className = 'tool-notebook-option-value';
      name.type = 'text';
      name.maxLength = 500;
      name.value = value;
      name.placeholder = '輸入選項內容';
      name.setAttribute('aria-label', `${group.label}選項內容`);
      name.addEventListener('change', () => {
        const nextValue = name.value.trim();
        if (!nextValue) {
          group.options = group.options.filter((option) => option.value !== value);
        } else {
          options.forEach((option) => { option.value = nextValue; });
        }
        commitOptions();
      });

      const quantity = document.createElement('input');
      quantity.type = 'number';
      quantity.min = '1';
      quantity.max = '999';
      quantity.value = String(options.length);
      quantity.setAttribute('aria-label', `${value || '新選項'}數量`);
      quantity.addEventListener('change', () => {
        const count = Math.max(1, Math.min(999, Math.trunc(Number(quantity.value) || 1)));
        quantity.value = String(count);
        const current = group.options.filter((option) => option.value === value);
        group.options = group.options.filter((option) => option.value !== value);
        const resized = current.slice(0, count);
        while (resized.length < count) resized.push({ id: newId(), value });
        group.options.push(...resized);
        commitOptions();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'tool-notebook-remove-option';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `刪除${value || '新選項'}`);
      remove.addEventListener('click', () => {
        group.options = group.options.filter((option) => option.value !== value);
        commitOptions();
      });
      row.append(number, name);
      if (rarity) {
        const rarityLabel = document.createElement('span');
        rarityLabel.className = `tool-notebook-card-rarity is-${rarity}`;
        rarityLabel.textContent = rarity;
        row.appendChild(rarityLabel);
      }
      row.append(quantity, remove);
      container.appendChild(row);
    });
    return rowIndex;
  }

  function addGroup() {
    const maximum = limits[tool];
    if (tool === 'slot' && state.mode === 'matching') {
      setStatus('同類連線模式只使用一組選項。');
      return;
    }
    if (maximum && state.groups.length >= maximum) {
      setStatus(`${toolNames[tool]}最多設定 ${maximum} 個類別。`);
      return;
    }
    state.groups.push(emptyGroup());
    renderOptions();
    synchronize();
  }

  function renderOptions() {
    if (tool === 'card') {
      const container = book.querySelector('[data-card-options-list]');
      let rowIndex = 0;
      state.groups.forEach((group, index) => {
        rowIndex = renderOptionList(group, container, group.label, rowIndex, index === 0);
      });
      return;
    }
    optionsPanel.replaceChildren();
    state.groups.forEach((group, index) => {
      const section = document.createElement('section');
      section.className = tool === 'gacha'
        ? 'tool-notebook-group tool-notebook-numbered-group tool-notebook-gacha-group'
        : 'tool-notebook-group tool-notebook-numbered-group';
      section.hidden = tool === 'slot' && state.mode === 'matching' && index > 0;
      const heading = document.createElement('div');
      heading.className = 'tool-notebook-group-heading';
      const label = document.createElement('input');
      label.type = 'text';
      label.maxLength = 30;
      label.value = group.label;
      label.setAttribute('aria-label', `第 ${index + 1} 類別名稱`);
      label.addEventListener('change', () => {
        group.label = label.value.trim() || `類別 ${index + 1}`;
        synchronize();
      });
      heading.append(label);
      if (state.groups.length > 1 && !(tool === 'slot' && state.mode === 'combination')) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '刪除類別';
        remove.addEventListener('click', () => {
          state.groups.splice(index, 1);
          renderOptions();
          synchronize();
        });
        heading.appendChild(remove);
      }
      const optionList = document.createElement('div');
      optionList.className = 'tool-notebook-option-list';
      renderOptionList(group, optionList);
      const addOptionForm = createAddOptionForm(group);
      section.append(heading, optionList, addOptionForm);
      optionsPanel.appendChild(section);
    });
    book.querySelector('.tool-notebook-add-group').hidden =
      !limits[tool] || state.groups.length >= limits[tool] || (tool === 'slot' && state.mode === 'matching');
  }

  function showPage(page) {
    book.querySelectorAll('.tool-notebook-tabs button').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.page === page);
    });
    book.querySelectorAll('.tool-notebook-page').forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.pagePanel === page);
    });
    const pageNumber = book.querySelector('.tool-notebook-card-page-number b');
    if (pageNumber) {
      pageNumber.textContent = `${String(['records', 'edit', 'settings'].indexOf(page) + 1).padStart(2, '0')} / 03`;
    }
    if (page === 'records') renderRecords();
  }

  function renderRecords() {
    recordsList.replaceChildren();
    if (!state.records.length) {
      const empty = document.createElement('li');
      empty.className = 'tool-notebook-empty';
      empty.textContent = '還沒有抽取記錄';
      recordsList.appendChild(empty);
      return;
    }
    state.records.slice().reverse().forEach((record) => {
      const item = document.createElement('li');
      const date = document.createElement('time');
      date.textContent = record.date;
      const result = document.createElement('strong');
      result.textContent = record.result;
      item.append(date, result);
      recordsList.appendChild(item);
    });
  }

  function choose() {
    const selections = [];
    if (tool === 'slot') {
      const drawTargets = state.mode === 'matching'
        ? [state.groups[0], state.groups[0], state.groups[0]]
        : state.groups.slice(0, 3);
      if (drawTargets.length !== 3 || drawTargets.some((group) => !group)) return null;
      const availableOptions = (group) => group.options.filter((option) =>
        option.value.trim() && (!state.noReplacement || !group.used.includes(option.id)));
      if (state.noReplacement && drawTargets.some((group) => !availableOptions(group).length)) {
        drawTargets.forEach((group) => { group.used = []; });
      }
      for (const group of drawTargets) {
        const available = availableOptions(group);
        if (!available.length) return null;
        const selected = available[Math.floor(Math.random() * available.length)];
        selections.push({
          value: selected.value,
          rarity: null,
          group,
          id: selected.id,
          index: available.findIndex((option) => option.id === selected.id),
        });
      }
      if (state.noReplacement) {
        selections.forEach(({ group, id }) => {
          if (!group.used.includes(id)) group.used.push(id);
        });
      }
      if (state.sound) playSound();
      persist();
      window.PickMeIntroTool?.refresh?.(getConfig());
      return selections;
    }
    const targets = tool === 'card'
      ? state.groups.flatMap((group) => group.options.map((option) => ({ ...option, group })))
      : state.groups;
    if (tool === 'card') {
      const available = targets.filter(({ group, id, value }) =>
        value.trim() && (!state.noReplacement || !group.used.includes(id)));
      if (!available.length) return null;
      const selected = available[Math.floor(Math.random() * available.length)];
      if (state.noReplacement) selected.group.used.push(selected.id);
      if (state.sound) playSound();
      persist();
      return [{ value: selected.value, rarity: selected.group.label, group: selected.group, id: selected.id, index: available.findIndex((option) => option.id === selected.id) }];
    }
    for (const group of targets) {
      let available = group.options.filter((option) => option.value.trim());
      if (state.noReplacement) available = available.filter((option) => !group.used.includes(option.id));
      if (!available.length) return null;
      const selected = available[Math.floor(Math.random() * available.length)];
      selections.push({ value: selected.value, rarity: tool === 'card' ? group.label : null, group, id: selected.id, index: available.findIndex((option) => option.id === selected.id) });
    }
    if (state.noReplacement) {
      selections.forEach(({ group, id }) => {
        group.used ||= [];
        if (!group.used.includes(id)) group.used.push(id);
      });
    }
    if (state.sound) playSound();
    persist();
    return selections;
  }

  function canChoose() {
    if (tool === 'card') {
      return state.groups.some((group) => group.options.some((option) =>
        option.value.trim() && (!state.noReplacement || !group.used.includes(option.id))));
    }
    if (tool === 'slot') {
      const targets = state.mode === 'matching' ? state.groups.slice(0, 1) : state.groups.slice(0, 3);
      return targets.length === (state.mode === 'matching' ? 1 : 3)
        && targets.every((group) => group.options.some((option) => option.value.trim()));
    }
    return state.groups.length > 0 && state.groups.every((group) => group.options.some((option) =>
      option.value.trim() && (!state.noReplacement || !group.used.includes(option.id))));
  }

  // 結果不是由 choose() 決定的工具（例如娃娃機）在不放回模式下標記已抽出的選項
  function markUsed(value) {
    if (!state.noReplacement) return;
    for (const group of state.groups) {
      const option = group.options.find((item) => item.value === value && !group.used.includes(item.id));
      if (option) {
        group.used.push(option.id);
        persist();
        return;
      }
    }
  }

  function record(result) {
    state.records.push({
      date: new Intl.DateTimeFormat('zh-TW', { dateStyle: 'short', timeStyle: 'short' }).format(new Date()),
      result: String(result),
    });
    if (state.records.length > 100) state.records.splice(0, state.records.length - 100);
    persist();
    renderRecords();
    window.PickMeIntroTool?.refresh?.(getConfig());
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

  function playSound() {
    if (!state.sound) return;
    try {
      const context = sharedAudioContext();
      if (!context) return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.06, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.12);
    } catch (error) {
      console.error('播放筆記本提示音效失敗。', error);
    }
  }

  function saveFavorite() {
    if (!window.Auth?.user?.()) {
      const next = `tool/${tool}.html?draft=${encodeURIComponent(JSON.stringify(getConfig()))}`;
      (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })(`../login.html?next=${encodeURIComponent(next)}`);
      return;
    }
    if (!state.groups.some((group) => group.options.some((option) => option.value.trim()))) {
      setStatus('請先新增自訂選項，再儲存 Favorite。');
      return;
    }
    const config = getConfig();
    if (window.Auth.findMatchingCustomFavorite?.(config)) {
      updateFavoriteButton();
      setStatus('已存檔過。');
      return;
    }
    config.groups.forEach((group) => { group.used = []; });
    const saved = window.Auth.saveCustomFavorite({
      ...(favoriteConfig?.id ? { id: favoriteConfig.id } : {}),
      name: book.querySelector('.tool-notebook-favorite-name input').value.trim()
        || `${toolNames[tool]}設定 ${new Date().toLocaleDateString('zh-TW')}`,
      ...config,
    });
    if (!saved) {
      setStatus('儲存 Favorite 失敗，請確認登入狀態。');
      return;
    }
    setStatus('已儲存至「自訂收藏」。');
    updateFavoriteButton();
  }

  function updateFavoriteButton() {
    const button = book?.querySelector('.tool-notebook-save-favorite');
    if (!button) return;
    const saved = window.Auth?.user?.()
      ? window.Auth.findMatchingCustomFavorite?.(getConfig())
      : null;
    button.disabled = Boolean(saved);
    button.textContent = saved
      ? '★ 已存檔過'
      : '☆ 儲存目前設定至 Favorite';
  }

  function installGlobalApi() {
    window.PickMeIntroNotebook = { choose, canChoose, record, markUsed, getConfig };
  }

  loadState();
  if (!state.groups.some((group) => group.options.some((option) => option.value.trim()))) {
    state.groups = initialGroups(state.mode);
  }
  createNotebook();
  installGlobalApi();
  renderOptions();
  renderRecords();
  installTutorialObserver();
})();
