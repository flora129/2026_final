(() => {
  'use strict';

  const preview = document.getElementById('characterPreview');
  const panel = document.getElementById('characterPanel');
  const status = document.getElementById('characterStatus');
  const saveButton = document.getElementById('characterSave');
  const resetButton = document.getElementById('characterReset');
  const categoryButtons = [...document.querySelectorAll('[data-character-category]')];
  const appearance = window.PickMeCharacter;
  const { defaults, choices } = appearance;
  const storageKey = appearance.storageKey();
  let state = { ...defaults };
  let activeCategory = 'expression';
  let dirty = false;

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

  function renderPreview() {
    preview.replaceChildren(...appearance.getLayers(state).map(imageLayer));
  }

  function makeChoice(key, value, label, previewFile) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'character-choice';
    button.dataset.characterKey = key;
    button.dataset.value = String(value);
    button.setAttribute('aria-pressed', String(state[key] === value));

    if (previewFile) {
      const image = document.createElement('img');
      image.src = `images/character/${encodeURIComponent(previewFile)}`;
      image.alt = '';
      image.draggable = false;
      button.appendChild(image);
    }

    const name = document.createElement('span');
    name.textContent = label;
    button.appendChild(name);
    return button;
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
      const previewFile = getPreview ? getPreview(value) : null;
      buttons.appendChild(makeChoice(key, value, label, previewFile));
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
        null,
        (value) => `表情${['', '一', '二', '三', '四'][value]}.PNG`
      );
    } else if (activeCategory === 'hair') {
      addChoiceGroup(
        '選擇髮型',
        'hair',
        choices.hair,
        '髮型',
        null,
        (value) => `髮型${['', '一', '二', '三', '四'][value]}.PNG`
      );
    } else if (activeCategory === 'accessory') {
      addChoiceGroup(
        '選擇配飾',
        'accessory',
        choices.accessory,
        '配飾',
        null,
        (value) => value === 0
          ? null
          : `配飾${['', '一', '二', '三', '四'][value]}.PNG`
      );
    } else {
      addChoiceGroup(
        '上衣',
        'top',
        choices.top,
        '款式',
        null,
        (value) => `上衣${['', '一', '二', '三', '四'][value]}.PNG`
      );
      if (state.top <= 2) {
        addChoiceGroup(
          '下衣',
          'bottom',
          choices.bottom,
          '款式',
          null,
          (value) => `下衣${['', '一', '二'][value]}.PNG`
        );
      } else {
        const note = document.createElement('p');
        note.className = 'character-note';
        note.textContent = '此上衣款式不需要搭配下衣。';
        panel.appendChild(note);
      }
      addChoiceGroup('鞋子', 'shoes', choices.shoes, '', (value) => (
        value === 0 ? '不穿鞋' : '穿鞋'
      ), (value) => value === 0 ? null : '鞋子.PNG');
    }
  }

  function updateView() {
    renderPreview();
    renderControls();
    saveButton.disabled = !dirty;
  }

  categoryButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.characterCategory;
      renderControls();
    });
  });

  panel.addEventListener('click', (event) => {
    const choice = event.target.closest('.character-choice');
    if (choice) {
      const key = choice.dataset.characterKey;
      state[key] = Number(choice.dataset.value);
      dirty = true;
      setStatus('預覽已更新，儲存後會保留這次造型。');
      updateView();
    }
  });

  saveButton.addEventListener('click', () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      dirty = false;
      saveButton.disabled = true;
      setStatus('角色造型已儲存。', 'success');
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
      dirty = false;
      setStatus('角色造型已從其他分頁更新。', 'success');
    } catch {
      setStatus('無法讀取其他分頁的角色設定，請重新載入頁面。', 'error');
    }
    updateView();
  });

  state = readSavedState();
  updateView();
})();
