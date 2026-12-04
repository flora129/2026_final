(() => {
  'use strict';

  const STORAGE_KEY = 'pickme_selected_partner';
  const DEFAULT_PARTNER_ID = 'penguin';
  const PARTNERS = [
    { id: 'cat', name: '卯咪' },
    { id: 'penguin', name: '企鵝' },
    { id: 'pink', name: '狗勾' },
    { id: 'white', name: '小鳥' },
    { id: 'rabbit', name: '白兔' },
    { id: 'bear', name: '棕熊' },
    { id: 'fox', name: '狐狸' },
  ];
  const partnerIds = new Set(PARTNERS.map(({ id }) => id));
  const container = document.getElementById('partnerContent');
  const preview = document.getElementById('partnerPreview');
  const saveButton = document.getElementById('partnerSave');

  if (!container || !preview || !saveButton) return;

  let selectedPartner = DEFAULT_PARTNER_ID;
  let savedPartner = DEFAULT_PARTNER_ID;
  let dirty = false;

  function readSelection(value) {
    return partnerIds.has(value) ? value : DEFAULT_PARTNER_ID;
  }

  function render() {
    const selected = PARTNERS.find(({ id }) => id === selectedPartner);
    preview.src = `images/partners/${selectedPartner}.png`;
    preview.alt = `${selected.name}預覽`;
    saveButton.disabled = !dirty;

    const grid = document.createElement('div');
    grid.className = 'partner-grid';

    PARTNERS.forEach(({ id, name }) => {
      const button = document.createElement('button');
      button.className = 'partner-choice';
      button.type = 'button';
      button.dataset.partnerId = id;
      button.setAttribute('aria-pressed', String(id === selectedPartner));
      button.setAttribute('aria-label', `選擇${name}作為滑鼠游標`);

      const image = document.createElement('img');
      image.src = `images/partners/${id}.png`;
      image.alt = '';
      image.draggable = false;

      const label = document.createElement('span');
      label.textContent = name;

      button.append(image, label);
      grid.appendChild(button);
    });

    container.replaceChildren(grid);
  }

  container.addEventListener('click', (event) => {
    const button = event.target instanceof Element
      ? event.target.closest('.partner-choice')
      : null;
    const partnerId = button?.dataset.partnerId;
    if (!partnerId || !partnerIds.has(partnerId)) return;

    selectedPartner = partnerId;
    dirty = selectedPartner !== savedPartner;
    render();
  });

  saveButton.addEventListener('click', () => {
    try {
      localStorage.setItem(STORAGE_KEY, selectedPartner);
      savedPartner = selectedPartner;
      dirty = false;
      saveButton.disabled = true;
      window.dispatchEvent(new CustomEvent('pickme:partner-change', {
        detail: { partnerId: selectedPartner },
      }));
    } catch (error) {
      console.error('無法儲存夥伴選擇。', error);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    selectedPartner = readSelection(event.newValue);
    savedPartner = selectedPartner;
    dirty = false;
    render();
  });

  try {
    const savedValue = localStorage.getItem(STORAGE_KEY);
    savedPartner = readSelection(savedValue);
    selectedPartner = savedPartner;
    if (savedValue !== savedPartner) {
      localStorage.setItem(STORAGE_KEY, savedPartner);
    }
  } catch (error) {
    selectedPartner = DEFAULT_PARTNER_ID;
    console.error('無法讀取夥伴選擇。', error);
  }
  render();
})();
