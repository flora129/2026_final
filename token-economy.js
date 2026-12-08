(() => {
  'use strict';

  const WALLET_PREFIX = 'pickme_wallet:';
  const SESSION_KEY = 'pickme_session';
  const CHARACTER_PREFIX = 'pickme_character_customization:';
  const LEGACY_PARTNER_KEY = 'pickme_selected_partner';
  const PARTNER_PREFIX = 'pickme_selected_partner:';
  const LEGACY_MIGRATION_KEY = 'pickme_wallet_legacy_partner_migrated';
  const INITIAL_TOKENS = 10;

  const ITEM_PRICES = Object.freeze({
    'character:expression:2': 15,
    'character:expression:3': 10,
    'character:expression:4': 20,
    'character:hair:2': 20,
    'character:hair:3': 15,
    'character:hair:4': 30,
    'character:top:2': 20,
    'character:top:3': 40,
    'character:top:4': 30,
    'character:bottom:2': 15,
    'character:accessory:2': 30,
    'character:accessory:3': 15,
    'character:accessory:4': 5,
    'partner:rabbit': 25,
    'partner:white': 25,
    'partner:cat': 30,
    'partner:bear': 20,
    'partner:pink': 15,
    'partner:fox': 30,
  });

  const FREE_ITEMS = new Set([
    'character:expression:1',
    'character:hair:1',
    'character:accessory:0',
    'character:accessory:1',
    'character:top:1',
    'character:bottom:1',
    'character:shoes:0',
    'character:shoes:1',
    'partner:penguin',
  ]);

  const COMPLETION_REWARDS = Object.freeze({
    'generic-choice': 1,
    'challenge-dice': 1,
    'challenge-house': 2,
    'challenge-slot': 1,
    'draw-claw': 1,
    'draw-popsicle': 1,
    'draw-spiral': 1,
    'food-catcher': 2,
    'food-mole': 2,
    'food-sky': 2,
    'gift-gachagacha': 1,
    'gift-fish': 2,
    'gift-puzzle': 2,
    'gift-teeth': 1,
    'gift-wheel': 1,
    puzzle: 2,
    sea: 2,
    'outfit-card': 1,
    'outfit-poke': 1,
    'outfit-rhythm': 2,
    'travel-flower': 1,
    'travel-gacha': 1,
    'travel-maze': 2,
  });

  function currentEmail() {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return '';

    let session;
    try {
      session = JSON.parse(raw);
    } catch (error) {
      throw new Error('登入資料無法讀取，請重新登入。', { cause: error });
    }
    return typeof session?.email === 'string' ? session.email.trim().toLowerCase() : '';
  }

  function walletKey(email) {
    return `${WALLET_PREFIX}${email}`;
  }

  function addIfPaid(unlocked, itemId) {
    if (Object.hasOwn(ITEM_PRICES, itemId)) unlocked.add(itemId);
  }

  function getPreviouslySelectedItems(email) {
    const unlocked = new Set();
    const rawAppearance = window.localStorage.getItem(`${CHARACTER_PREFIX}${email}`);
    if (rawAppearance) {
      try {
        const appearance = JSON.parse(rawAppearance);
        for (const key of ['expression', 'hair', 'accessory', 'top', 'bottom']) {
          addIfPaid(unlocked, `character:${key}:${Number(appearance[key])}`);
        }
      } catch (error) {
        console.error('無法讀取舊角色造型以保留已使用配件。', error);
      }
    }

    if (!window.localStorage.getItem(LEGACY_MIGRATION_KEY)) {
      const partnerId = window.localStorage.getItem(LEGACY_PARTNER_KEY);
      addIfPaid(unlocked, `partner:${partnerId}`);
      if (partnerId) {
        window.localStorage.setItem(`${PARTNER_PREFIX}${email}`, partnerId);
      }
    }
    return [...unlocked];
  }

  function saveWallet(email, wallet) {
    window.localStorage.setItem(walletKey(email), JSON.stringify(wallet));
    window.dispatchEvent(new CustomEvent('pickme:wallet-change', {
      detail: { email, balance: wallet.balance },
    }));
  }

  function readWalletForEmail(email) {
    const key = walletKey(email);
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      const wallet = {
        balance: INITIAL_TOKENS,
        unlocked: getPreviouslySelectedItems(email),
      };
      saveWallet(email, wallet);
      if (!window.localStorage.getItem(LEGACY_MIGRATION_KEY)) {
        window.localStorage.setItem(LEGACY_MIGRATION_KEY, email);
      }
      return wallet;
    }

    let wallet;
    try {
      wallet = JSON.parse(raw);
    } catch (error) {
      throw new Error('代幣資料格式錯誤，無法載入餘額。', { cause: error });
    }
    if (
      !wallet ||
      !Number.isSafeInteger(wallet.balance) ||
      wallet.balance < 0 ||
      !Array.isArray(wallet.unlocked) ||
      wallet.unlocked.some((item) => typeof item !== 'string')
    ) {
      throw new Error('代幣資料無效，無法載入餘額。');
    }
    return { balance: wallet.balance, unlocked: [...wallet.unlocked] };
  }

  function getWallet() {
    const email = currentEmail();
    return email ? readWalletForEmail(email) : null;
  }

  function partnerStorageKey() {
    const email = currentEmail();
    return email ? `${PARTNER_PREFIX}${email}` : LEGACY_PARTNER_KEY;
  }

  function isOwned(itemId) {
    if (FREE_ITEMS.has(itemId)) return true;
    if (!Object.hasOwn(ITEM_PRICES, itemId)) return false;
    const wallet = getWallet();
    return Boolean(wallet?.unlocked.includes(itemId));
  }

  function purchaseItem(itemId) {
    const email = currentEmail();
    if (!email) throw new Error('請先登入，才能購買配件或小夥伴。');

    const price = ITEM_PRICES[itemId];
    if (!price) throw new Error('此品項不需要購買。');

    const wallet = readWalletForEmail(email);
    if (wallet.unlocked.includes(itemId)) {
      return { alreadyOwned: true, balance: wallet.balance };
    }
    if (wallet.balance < price) {
      throw new Error(`代幣不足，需要 ${price} 枚，目前有 ${wallet.balance} 枚。`);
    }

    wallet.balance -= price;
    wallet.unlocked.push(itemId);
    saveWallet(email, wallet);
    return { alreadyOwned: false, balance: wallet.balance };
  }

  function awardToolCompletion(toolId) {
    const reward = COMPLETION_REWARDS[toolId];
    if (!reward) throw new Error(`未設定工具「${toolId}」的代幣獎勵。`);

    try {
      const email = currentEmail();
      if (!email) return null;
      const wallet = readWalletForEmail(email);
      wallet.balance += reward;
      saveWallet(email, wallet);
      return { amount: reward, balance: wallet.balance };
    } catch (error) {
      console.error('無法將工具完成獎勵存入代幣餘額。', error);
      return null;
    }
  }

  window.PickMeWallet = Object.freeze({
    currentEmail,
    partnerStorageKey,
    getWallet,
    getItemPrice: (itemId) => ITEM_PRICES[itemId] || 0,
    isOwned,
    purchaseItem,
    awardToolCompletion,
  });
})();
