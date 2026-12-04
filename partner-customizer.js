(() => {
  'use strict';

  const STORAGE_KEY = 'pickme_selected_partner';
  const DEFAULT_PARTNER_ID = 'penguin';
  const PARTNERS = [
    { id: 'cat', name: '小灰貓' },
    { id: 'penguin', name: '企鵝' },
    { id: 'pink', name: '粉紅夥伴' },
    { id: 'white', name: '白糰子' },
    { id: 'rabbit', name: '小白兔' },
    { id: 'bear', name: '棕熊' },
    { id: 'fox', name: '小狐狸' },
  ];
  const partnerIds = new Set(PARTNERS.map(({ id }) => id));
  const container = document.getElementById('partnerContent');
  const status = document.getElementById('partnerStatus');
  const preview = document.getElementById('partnerPreview');
  const saveButton = document.getElementById('partnerSave');

  if (!container || !status || !preview || !saveButton) return;

  let selectedPartner = DEFAULT_PARTNER_ID;
  let savedPartner = DEFAULT_PARTNER_ID;
  let dirty = false;

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.dataset.state = isError ? 'error' : 'success';
  }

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
    const partner = PARTNERS.find(({ id }) => id === partnerId);
    showStatus(`預覽已更新為${partner.name}，儲存後會套用。`);
  });

  saveButton.addEventListener('click', () => {
    try {
      localStorage.setItem(STORAGE_KEY, selectedPartner);
      savedPartner = selectedPartner;
      dirty = false;
      saveButton.disabled = true;
      const partner = PARTNERS.find(({ id }) => id === selectedPartner);
      showStatus(`已選擇${partner.name}，滑鼠游標已更新。`);
      window.dispatchEvent(new CustomEvent('pickme:partner-change', {
        detail: { partnerId: selectedPartner },
      }));
    } catch {
      showStatus('無法儲存夥伴選擇，請檢查瀏覽器儲存空間設定。', true);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    selectedPartner = readSelection(event.newValue);
    savedPartner = selectedPartner;
    dirty = false;
    render();
    const partner = PARTNERS.find(({ id }) => id === selectedPartner);
    showStatus(`已選擇${partner.name}。`);
  });

  try {
    const savedValue = localStorage.getItem(STORAGE_KEY);
    savedPartner = readSelection(savedValue);
    selectedPartner = savedPartner;
    if (savedValue !== savedPartner) {
      localStorage.setItem(STORAGE_KEY, savedPartner);
    }
  } catch {
    selectedPartner = DEFAULT_PARTNER_ID;
    showStatus('無法讀取夥伴選擇，請檢查瀏覽器儲存空間設定。', true);
  }
  render();
  if (status.dataset.state !== 'error') {
    const partner = PARTNERS.find(({ id }) => id === selectedPartner);
    showStatus(`已選擇${partner.name}。`);
  }
})();
