(() => {
  'use strict';

  const preview = document.getElementById('characterPreview');
  const panel = document.getElementById('characterPanel');
  const status = document.getElementById('characterStatus');
  const saveButton = document.getElementById('characterSave');
  const resetButton = document.getElementById('characterReset');
  const categoryButtons = [...document.querySelectorAll('[data-character-category]')];
  const appearance = window.PickMeCharacter;
  const wallet = window.PickMeWallet;
  const { defaults, choices } = appearance;
  const storageKey = appearance.storageKey();
  const previewViewBoxes = Object.freeze({
    expression: Object.freeze({
      1: '153 141 145 96',
      2: '153 141 145 94',
      3: '153 140 145 102',
      4: '153 144 145 99'
    }),
    hair: Object.freeze({
      1: '100 30 251 280',
      2: '106 31 237 264',
      3: '106 28 242 316',
      4: '67 24 321 364'
    }),
    accessory: Object.freeze({
      1: '118 0 184 156',
      2: '116 11 226 316',
      3: '148 148 160 76',
      4: '118 140 198 102'
    }),
    top: Object.freeze({
      1: '76 230 285 223',
      2: '68 236 302 240',
      3: '75 235 290 283',
      4: '71 232 298 358'
    }),
    bottom: Object.freeze({
      1: '118 394 210 139',
      2: '139 382 169 112'
    }),
    shoes: Object.freeze({
      1: '157 526 135 44'
    })
  });
  const svgNamespace = 'http://www.w3.org/2000/svg';
  let state = { ...defaults };
  let savedState = { ...defaults };
  let activeCategory = 'expression';
  let dirty = false;
  let characterPageActive = document.getElementById('stats')?.classList.contains('active') ?? false;

  function setStatus(message, kind = '') {
    status.textContent = message;
    status.dataset.state = kind;
  }

  function readSavedState() {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? appearance.normalizeState(JSON.parse(saved)) : { ...defaults };
    } catch {
      setStatus('讀取角色設定失敗，已使用預設造型。', 'error');
      return { ...defaults };
    }
  }

  function imageLayer(fileName) {
    const image = document.createElement('img');
    image.src = `images/character/${encodeURIComponent(fileName)}`;
    image.alt = '';
    image.draggable = false;
    image.setAttribute('aria-hidden', 'true');
    image.addEventListener('error', () => {
      setStatus(`角色圖層載入失敗：${fileName}`, 'error');
    }, { once: true });
    return image;
  }

  function choicePreview(fileNames, key, value) {
    const thumbnail = document.createElementNS(svgNamespace, 'svg');
    thumbnail.setAttribute('viewBox', previewViewBoxes[key][value]);
    thumbnail.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    thumbnail.setAttribute('aria-hidden', 'true');
    thumbnail.setAttribute('focusable', 'false');

    fileNames.forEach((fileName) => {
      const layer = document.createElementNS(svgNamespace, 'image');
      layer.setAttribute('href', `images/character/${encodeURIComponent(fileName)}`);
      layer.setAttribute('width', '440');
      layer.setAttribute('height', '590');
      layer.addEventListener('error', () => {
        setStatus(`角色配件預覽圖載入失敗：${fileName}`, 'error');
      }, { once: true });
      thumbnail.appendChild(layer);
    });
    return thumbnail;
  }

  function renderPreview(appearanceState) {
    preview.replaceChildren(...appearance.getLayers(appearanceState).map(imageLayer));
  }

  function makeChoice(key, value, label, previewFiles) {
    const itemId = `character:${key}:${value}`;
    const price = wallet.getItemPrice(itemId);
    const owned = wallet.isOwned(itemId);
    const option = document.createElement('div');
    option.className = 'character-option';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'character-choice';
    button.dataset.characterKey = key;
    button.dataset.value = String(value);
    button.setAttribute('aria-pressed', String(state[key] === value));

    if (previewFiles) {
      button.appendChild(choicePreview(previewFiles, key, value));
    }

    const name = document.createElement('span');
    name.textContent = label;
    button.appendChild(name);

    if (price > 0) {
      const ownership = document.createElement('small');
      ownership.className = 'character-choice-ownership';
      ownership.textContent = owned ? '已解鎖' : `未解鎖・${price} 枚`;
      button.appendChild(ownership);
    }

    option.appendChild(button);
    if (price > 0 && !owned) {
      const purchase = document.createElement('button');
      purchase.type = 'button';
      purchase.className = 'character-purchase';
      purchase.dataset.itemId = itemId;
      purchase.setAttribute('aria-label', `購買${label}，${price}枚代幣`);
      if (wallet.currentEmail()) {
        const icon = document.createElement('img');
        icon.className = 'token-cost-icon';
        icon.src = 'images/token.png';
        icon.alt = '';
        icon.setAttribute('aria-hidden', 'true');
        const amount = document.createElement('span');
        amount.textContent = `${price} 枚`;
        purchase.append(icon, amount);
      } else {
        purchase.textContent = '登入後購買';
      }
      option.appendChild(purchase);
    }
    return option;
  }

  function addChoiceGroup(title, key, values, labelPrefix, getLabel, getPreview) {
    const group = document.createElement('section');
    group.className = 'character-option-group';
    const heading = document.createElement('h3');
    heading.className = 'character-group-title';
    heading.textContent = title;
    const buttons = document.createElement('div');
    buttons.className = 'character-choices';
    values.forEach((value) => {
      const label = getLabel
        ? getLabel(value)
        : value === 0 ? '不配戴' : `${labelPrefix} ${value}`;
      const previewFiles = getPreview ? getPreview(value) : null;
      buttons.appendChild(makeChoice(key, value, label, previewFiles));
    });
    group.append(heading, buttons);
    panel.appendChild(group);
  }

  function renderControls() {
    categoryButtons.forEach((button) => {
      const selected = button.dataset.characterCategory === activeCategory;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    panel.replaceChildren();

    if (activeCategory === 'expression') {
      addChoiceGroup(
        '選擇表情',
        'expression',
        choices.expression,
        '表情',
        (value) => `表情${['', '一', '二', '三', '四'][value]}`,
        (value) => [
          `表情色${['', '一', '二', '三', '四'][value]}.PNG`,
          `表情${['', '一', '二', '三', '四'][value]}.PNG`
        ]
      );
    } else if (activeCategory === 'hair') {
      addChoiceGroup(
        '選擇髮型',
        'hair',
        choices.hair,
        '髮型',
        (value) => `髮型${['', '一', '二', '三', '四'][value]}`,
        (value) => [
          ...(value === 1 || value === 4 ? ['一、四後髮.PNG'] : []),
          `髮色${['', '一', '二', '三', '四'][value]}.PNG`,
          '頭髮陰影.PNG',
          `髮型${['', '一', '二', '三', '四'][value]}.PNG`
        ]
      );
    } else if (activeCategory === 'accessory') {
      addChoiceGroup(
        '選擇配飾',
        'accessory',
        choices.accessory,
        '配飾',
        (value) => value === 0 ? '不配戴' : `配飾${['', '一', '二', '三', '四'][value]}`,
        (value) => value === 0
          ? null
          : [
            ...(value <= 3 ? [`配飾色${['', '一', '二', '三', '四'][value]}.PNG`] : []),
            `配飾${['', '一', '二', '三', '四'][value]}.PNG`
          ]
      );
    } else {
      addChoiceGroup(
        '上衣',
        'top',
        choices.top,
        '款式',
        (value) => `衣服${['', '一', '二', '三', '四'][value]}`,
        (value) => [
          `上衣色${['', '一', '二', '三', '四'][value]}.PNG`,
          `上衣${['', '一', '二', '三', '四'][value]}.PNG`
        ]
      );
      if (state.top <= 2) {
        addChoiceGroup(
          '下衣',
          'bottom',
          choices.bottom,
          '款式',
          (value) => `下衣${['', '一', '二'][value]}`,
          (value) => [
            `下衣色${['', '一', '二'][value]}.PNG`,
            `下衣${['', '一', '二'][value]}.PNG`
          ]
        );
      } else {
        const note = document.createElement('p');
        note.className = 'character-note';
        note.textContent = '此上衣款式不需要搭配下衣。';
        panel.appendChild(note);
      }
      addChoiceGroup('鞋子', 'shoes', choices.shoes, '', (value) => (
        value === 0 ? '不穿鞋' : '穿鞋'
      ), (value) => value === 0 ? null : ['鞋子色.PNG', '鞋子.PNG']);
    }
  }

  function updateView() {
    renderPreview(characterPageActive ? state : savedState);
    renderControls();
    const hasLockedSelection = Object.entries(state).some(
      ([key, value]) => !wallet.isOwned(`character:${key}:${value}`)
    );
    saveButton.disabled = !dirty || hasLockedSelection;
  }

  categoryButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.characterCategory;
      renderControls();
    });
  });

  window.addEventListener('pickme:setting-page-change', (event) => {
    characterPageActive = event.detail?.page === 'stats';
    renderPreview(characterPageActive ? state : savedState);
  });

  panel.addEventListener('click', (event) => {
    const choice = event.target.closest('.character-choice');
    if (choice) {
      const key = choice.dataset.characterKey;
      state[key] = Number(choice.dataset.value);
      dirty = true;
      setStatus(
        wallet.isOwned(`character:${key}:${state[key]}`)
          ? '預覽已更新，儲存後會保留這次造型。'
          : '預覽中；此品項需先購買，才能儲存使用。'
      );
      updateView();
      return;
    }

    const purchase = event.target.closest('.character-purchase');
    if (purchase) {
      if (!wallet.currentEmail()) {
        (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })('login.html?next=setting.html');
        return;
      }
      try {
        const result = wallet.purchaseItem(purchase.dataset.itemId);
        setStatus(
          result.alreadyOwned ? '此品項已解鎖。' : '購買成功，選擇後即可儲存使用。',
          'success'
        );
        updateView();
      } catch (error) {
        setStatus(error instanceof Error ? error.message : '購買失敗，請稍後再試。', 'error');
      }
    }
  });

  saveButton.addEventListener('click', () => {
    const lockedItem = Object.entries(state).find(
      ([key, value]) => !wallet.isOwned(`character:${key}:${value}`)
    );
    if (lockedItem) {
      setStatus('此造型包含未解鎖品項，購買後才能儲存使用。', 'error');
      return;
    }
    try {
      const nextSavedState = { ...state };
      localStorage.setItem(storageKey, JSON.stringify(nextSavedState));
      savedState = nextSavedState;
      dirty = false;
      saveButton.disabled = true;
      setStatus('角色造型已儲存。', 'success');
      window.dispatchEvent(new CustomEvent('pickme:character-saved'));
    } catch {
      setStatus('儲存失敗，請確認瀏覽器允許此網站使用本機儲存空間。', 'error');
    }
  });

  resetButton.addEventListener('click', () => {
    state = { ...defaults };
    dirty = true;
    setStatus('已還原預設預覽，儲存後會保留變更。');
    updateView();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey) return;
    try {
      state = event.newValue
        ? appearance.normalizeState(JSON.parse(event.newValue))
        : { ...defaults };
      savedState = { ...state };
      dirty = false;
      setStatus('角色造型已從其他分頁更新。', 'success');
    } catch {
      setStatus('無法讀取其他分頁的角色設定，請重新載入頁面。', 'error');
    }
    updateView();
  });

  state = readSavedState();
  savedState = { ...state };
  updateView();
  if (Object.entries(state).some(([key, value]) => !wallet.isOwned(`character:${key}:${value}`))) {
    setStatus('目前造型包含尚未解鎖的品項，購買後才能儲存使用。', 'error');
  }
  window.addEventListener('pickme:wallet-change', updateView);
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('pickme_wallet:')) updateView();
  });
})();
