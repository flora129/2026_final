(() => {
  'use strict';

  const DEFAULT_PARTNER_ID = 'penguin';
  const PARTNERS = [
    { id: 'cat', name: '灰貓' },
    { id: 'penguin', name: '企鵝' },
    { id: 'pink', name: '小狗' },
    { id: 'white', name: '雪鳥' },
    { id: 'rabbit', name: '雪兔' },
    { id: 'bear', name: '棕熊' },
    { id: 'fox', name: '狐狸' },
  ];
  const wallet = window.PickMeWallet;
  const partnerIds = new Set(PARTNERS.map(({ id }) => id));
  const container = document.getElementById('partnerContent');
  const preview = document.getElementById('partnerPreview');
  const saveButton = document.getElementById('partnerSave');
  const status = document.getElementById('partnerStatus');

  if (!container || !preview || !saveButton) return;

  let selectedPartner = DEFAULT_PARTNER_ID;
  let savedPartner = DEFAULT_PARTNER_ID;
  let dirty = false;

  function readSelection(value) {
    return partnerIds.has(value) ? value : DEFAULT_PARTNER_ID;
  }

  function readSavedSelection() {
    const savedValue = localStorage.getItem(wallet.partnerStorageKey());
    savedPartner = readSelection(savedValue);
    selectedPartner = savedPartner;
    dirty = false;
  }

  function setStatus(message, kind = '') {
    status.textContent = message;
    status.dataset.state = kind;
  }

  function setCursorPreview(partnerId) {
    const previewId = partnerIds.has(partnerId) ? partnerId : '';
    document.documentElement.dataset.pickmePartnerPreview = previewId;
    window.dispatchEvent(new CustomEvent('pickme:partner-preview', {
      detail: { partnerId: previewId || null },
    }));
  }

  function previewCursorIfPartnerPage() {
    if (document.querySelector('.stage')?.classList.contains('is-partner')) {
      setCursorPreview(selectedPartner);
    }
  }

  function renderSavedPreview() {
    const saved = PARTNERS.find(({ id }) => id === savedPartner);
    preview.src = `images/partners/${savedPartner}.webp`;
    preview.alt = `${saved.name}預覽`;
  }

  function render() {
    const selected = PARTNERS.find(({ id }) => id === selectedPartner);
    const itemId = `partner:${selectedPartner}`;
    const selectedOwned = wallet.isOwned(itemId);
    preview.src = `images/partners/${selectedPartner}.webp`;
    preview.alt = `${selected.name}預覽`;
    saveButton.disabled = !dirty || !selectedOwned;

    const grid = document.createElement('div');
    grid.className = 'partner-grid';

    PARTNERS.forEach(({ id, name }) => {
      const partnerItemId = `partner:${id}`;
      const price = wallet.getItemPrice(partnerItemId);
      const owned = wallet.isOwned(partnerItemId);
      const option = document.createElement('div');
      option.className = 'partner-option';
      const button = document.createElement('button');
      button.className = 'partner-choice';
      button.type = 'button';
      button.dataset.partnerId = id;
      button.setAttribute('aria-pressed', String(id === selectedPartner));
      button.setAttribute('aria-label', `選擇${name}作為滑鼠游標`);

      const image = document.createElement('img');
      image.src = `images/partners/${id}.webp`;
      image.alt = '';
      image.draggable = false;

      const label = document.createElement('span');
      label.textContent = name;

      button.append(image, label);
      if (price > 0) {
        const ownership = document.createElement('small');
        ownership.className = 'partner-choice-ownership';
        ownership.textContent = owned ? '已解鎖' : `未解鎖・${price} 枚`;
        button.appendChild(ownership);
      }

      option.appendChild(button);
      if (price > 0 && !owned) {
        const purchase = document.createElement('button');
        purchase.className = 'partner-purchase';
        purchase.type = 'button';
        purchase.dataset.partnerId = id;
        purchase.setAttribute('aria-label', `購買${name}，${price}枚代幣`);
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
      grid.appendChild(option);
    });

    container.replaceChildren(grid);
  }

  container.addEventListener('click', (event) => {
    const purchase = event.target instanceof Element
      ? event.target.closest('.partner-purchase')
      : null;
    if (purchase) {
      if (!wallet.currentEmail()) {
        (window.PickMeLoader ? window.PickMeLoader.go : (u) => { location.href = u; })('login.html?next=setting.html');
        return;
      }
      try {
        const result = wallet.purchaseItem(`partner:${purchase.dataset.partnerId}`);
        setStatus(
          result.alreadyOwned ? '此小夥伴已解鎖。' : '購買成功，選擇後即可儲存使用。',
          'success'
        );
        render();
      } catch (error) {
        setStatus(error instanceof Error ? error.message : '購買失敗，請稍後再試。', 'error');
      }
      return;
    }

    const button = event.target instanceof Element
      ? event.target.closest('.partner-choice')
      : null;
    const partnerId = button?.dataset.partnerId;
    if (!partnerId || !partnerIds.has(partnerId)) return;

    selectedPartner = partnerId;
    dirty = selectedPartner !== savedPartner;
    previewCursorIfPartnerPage();
    setStatus(
      wallet.isOwned(`partner:${selectedPartner}`)
        ? '預覽已更新，儲存後會套用此小夥伴。'
        : '預覽中；此小夥伴需先購買，才能儲存使用。'
    );
    render();
  });

  saveButton.addEventListener('click', () => {
    if (!wallet.isOwned(`partner:${selectedPartner}`)) {
      setStatus('此小夥伴尚未解鎖，購買後才能儲存使用。', 'error');
      return;
    }
    try {
      localStorage.setItem(wallet.partnerStorageKey(), selectedPartner);
      savedPartner = selectedPartner;
      dirty = false;
      saveButton.disabled = true;
      window.dispatchEvent(new CustomEvent('pickme:partner-change', {
        detail: { partnerId: selectedPartner },
      }));
      setStatus('小夥伴已儲存。', 'success');
    } catch (error) {
      setStatus('無法儲存夥伴選擇，請確認瀏覽器允許本機儲存。', 'error');
      console.error('無法儲存夥伴選擇。', error);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === 'pickme_session') {
      try {
        wallet.getWallet();
        readSavedSelection();
        render();
        previewCursorIfPartnerPage();
      } catch (error) {
        setStatus(error instanceof Error ? error.message : '無法讀取小夥伴設定。', 'error');
      }
      return;
    }
    if (event.key === wallet.partnerStorageKey()) {
      selectedPartner = readSelection(event.newValue);
      savedPartner = selectedPartner;
      dirty = false;
      render();
      previewCursorIfPartnerPage();
    }
  });

  window.addEventListener('pickme:setting-page-change', (event) => {
    if (event.detail?.page === 'moves') {
      render();
      setCursorPreview(selectedPartner);
    } else {
      renderSavedPreview();
      setCursorPreview(null);
    }
  });
  window.addEventListener('pagehide', () => {
    renderSavedPreview();
    setCursorPreview(null);
  });
  window.addEventListener('pageshow', () => {
    if (document.querySelector('.stage')?.classList.contains('is-partner')) {
      render();
      setCursorPreview(selectedPartner);
    } else {
      renderSavedPreview();
      setCursorPreview(null);
    }
  });

  try {
    wallet.getWallet();
    const savedValue = localStorage.getItem(wallet.partnerStorageKey());
    savedPartner = readSelection(savedValue);
    selectedPartner = savedPartner;
    if (savedValue !== savedPartner && !wallet.currentEmail()) {
      localStorage.setItem(wallet.partnerStorageKey(), savedPartner);
    }
  } catch (error) {
    selectedPartner = DEFAULT_PARTNER_ID;
    console.error('無法讀取夥伴選擇。', error);
  }
  render();
  previewCursorIfPartnerPage();
  if (!wallet.isOwned(`partner:${selectedPartner}`)) {
    setStatus('目前小夥伴尚未解鎖；可預覽，但購買後才能儲存使用。', 'error');
  }
  window.addEventListener('pickme:wallet-change', render);
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('pickme_wallet:')) render();
  });
})();
