/* 前端示範用登入系統：帳號、密碼雜湊、收藏清單都存在瀏覽器 localStorage。
   上線時把這裡的函式換成呼叫後端 API 即可，其他頁面不用動。 */
(() => {
  'use strict';
  const K_USERS = 'pickme_users', K_SESSION = 'pickme_session';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const keyed = (prefix) => {
    const user = read(K_SESSION, null);
    return user?.email ? `${prefix}${user.email}` : null;
  };
  const safeTopicTarget = (target) => {
    if (typeof target !== 'string' ||
      !/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.html(?:[?#][^\r\n]*)?$/i.test(target)) return null;
    try {
      const url = new URL(target, location.href);
      return url.origin === location.origin ? target : null;
    } catch {
      return null;
    }
  };
  const topicToolImages = Object.freeze({
    catcher: 'catcher',
    dice: 'dice',
    fish: 'fish',
    flower: 'flower',
    gachagacha: 'gacha',
    gacha: 'gacha',
    house: 'house',
    maze: 'maze',
    mole: 'mole',
    popsicle: 'popsicle',
    poke: 'poke',
    puzzle: 'puzzle',
    rhythm: 'rhythm',
    sky: 'flight',
    spiral: 'spiral',
    teeth: 'poke',
    card: 'card',
    claw: 'claw',
    slot: 'slot',
    wheel: 'wheel',
  });
  const hash = async (s) => {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pickme:' + s));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
    } catch { return 'plain:' + s; }   // 非 https / localhost 時沒有 crypto.subtle
  };
  const norm = (e) => e.trim().toLowerCase();
  const customFavoriteSignature = (config) => {
    if (!config || typeof config.tool !== 'string' || !config.tool) return null;

    const normalizeOptions = (options) => {
      if (!Array.isArray(options)) return null;
      const quantities = new Map();
      for (const option of options) {
        const value = typeof option === 'string'
          ? option.trim()
          : typeof option?.value === 'string' ? option.value.trim() : '';
        if (!value) continue;
        const quantity = typeof option === 'string' ? 1 : Number(option.quantity ?? 1);
        if (!Number.isInteger(quantity) || quantity < 0 || quantity > 999) return null;
        quantities.set(value, (quantities.get(value) || 0) + quantity);
      }
      return [...quantities.entries()].sort(([left], [right]) => left.localeCompare(right, 'zh-TW'));
    };

    let options;
    if (Array.isArray(config.groups) && config.groups.length > 1) {
      options = config.groups.map((group) => ({
        label: String(group?.label || group?.key || ''),
        options: normalizeOptions(group?.options),
      }));
      if (options.some((group) => group.options === null)) return null;
    } else if (Array.isArray(config.groups) && config.groups.length === 1) {
      options = normalizeOptions(config.groups[0]?.options);
    } else {
      options = normalizeOptions(config.options);
    }
    if (!options || (Array.isArray(config.groups) && config.groups.length > 1 && !options.length)) return null;

    return JSON.stringify({
      tool: config.tool,
      options,
      mode: config.mode === 'combination' ? 'combination' : 'matching',
      noReplacement: config.noReplacement === true,
      sound: config.sound !== false,
    });
  };

  window.Auth = {
    user: () => read(K_SESSION, null),
    async register(name, email, pw) {
      email = norm(email);
      const users = read(K_USERS, {});
      if (users[email]) throw new Error('這個 Email 已經註冊過了，請直接登入。');
      users[email] = { name: name.trim(), pw: await hash(pw), buddyName: '', bio: '', city: '', region: '' };
      localStorage.setItem(K_USERS, JSON.stringify(users));
      localStorage.setItem(K_SESSION, JSON.stringify({
        email,
        name: users[email].name,
        buddyName: users[email].buddyName,
        bio: users[email].bio,
        city: users[email].city,
        region: users[email].region,
      }));
    },
    async login(email, pw) {
      email = norm(email);
      const rec = read(K_USERS, {})[email];
      if (!rec || rec.pw !== await hash(pw)) throw new Error('Email 或密碼不正確，請再檢查一次。');
      localStorage.setItem(K_SESSION, JSON.stringify({
        email,
        name: rec.name,
        buddyName: rec.buddyName || '',
        bio: rec.bio || '',
        city: rec.city || '',
        region: rec.region || '',
      }));
    },
    async updateProfile({ name, buddyName = '', bio = '', currentPassword = '', newPassword = '' } = {}) {
      const session = this.user();
      if (!session?.email) throw new Error('請先登入後再修改個人資料。');

      const users = read(K_USERS, {});
      const account = users[session.email];
      if (!account) throw new Error('找不到帳號資料，請重新登入。');

      const nextName = String(name || '').trim() || String(account.name || session.name || '').trim();
      if (!nextName) throw new Error('使用者名稱不可空白。');

      const nextAccount = {
        ...account,
        name: nextName,
        buddyName: String(buddyName).trim(),
        bio: String(bio).trim(),
      };

      if (currentPassword || newPassword) {
        if (!currentPassword || !newPassword) {
          throw new Error('變更密碼時，請同時輸入目前密碼與新密碼。');
        }
        if (newPassword.length < 6) throw new Error('新密碼至少要 6 個字元。');
        if (account.pw !== await hash(currentPassword)) throw new Error('目前密碼不正確。');
        nextAccount.pw = await hash(newPassword);
      }

      users[session.email] = nextAccount;
      localStorage.setItem(K_USERS, JSON.stringify(users));
      const nextSession = {
        ...session,
        name: nextAccount.name,
        buddyName: nextAccount.buddyName,
        bio: nextAccount.bio,
        city: nextAccount.city || '',
        region: nextAccount.region || '',
      };
      localStorage.setItem(K_SESSION, JSON.stringify(nextSession));
      return nextSession;
    },
    updateLocation({ city, region } = {}) {
      const session = this.user();
      if (!session?.email) throw new Error('請先登入後再儲存位置。');

      const users = read(K_USERS, {});
      const account = users[session.email];
      if (!account) throw new Error('找不到帳號資料，請重新登入。');

      const nextCity = String(city || '').trim();
      const nextRegion = String(region || '').trim();
      if (!nextCity || !nextRegion) throw new Error('無法辨識完整的縣市與區域。');

      const nextAccount = { ...account, city: nextCity, region: nextRegion };
      users[session.email] = nextAccount;
      localStorage.setItem(K_USERS, JSON.stringify(users));

      const nextSession = { ...session, city: nextCity, region: nextRegion };
      localStorage.setItem(K_SESSION, JSON.stringify(nextSession));
      return nextSession;
    },
    logout: () => localStorage.removeItem(K_SESSION),
    favs() {
      const u = this.user();
      if (!u) return [];
      const favorites = read('pickme_favs:' + u.email, []);
      if (!Array.isArray(favorites)) {
        console.error('收藏清單格式錯誤，暫以未收藏處理。');
        return [];
      }
      return favorites.filter((id) => typeof id === 'string');
    },
    isTopicFavorite(id) {
      if (typeof id !== 'string' || !id || !this.user()) return false;
      return this.favs().includes(`topic:${id}`);
    },
    customFavorites() {
      const key = keyed('pickme_custom_favorites:');
      return key ? read(key, []) : [];
    },
    findMatchingCustomFavorite(config) {
      const signature = customFavoriteSignature(config);
      const favorites = this.customFavorites();
      if (!signature || !Array.isArray(favorites)) return null;
      return favorites.find((favorite) => customFavoriteSignature(favorite) === signature) || null;
    },
    saveCustomFavorite(config) {
      const key = keyed('pickme_custom_favorites:');
      if (!key) return null;
      const favorites = this.customFavorites();
      const id = config.id || (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      const saved = { ...config, id, updatedAt: new Date().toISOString() };
      const index = favorites.findIndex((item) => item.id === id);
      if (index >= 0) favorites[index] = saved;
      else favorites.push(saved);
      localStorage.setItem(key, JSON.stringify(favorites));
      return saved;
    },
    removeCustomFavorite(id) {
      const key = keyed('pickme_custom_favorites:');
      if (!key) return false;
      const favorites = this.customFavorites();
      const next = favorites.filter((item) => item.id !== id);
      if (next.length === favorites.length) return false;
      localStorage.setItem(key, JSON.stringify(next));
      return true;
    },
    toggleTopicFav(id, target) {
      const saved = this.toggleFav(`topic:${id}`);
      const key = keyed('pickme_topic_favorite_targets:');
      if (!key) return saved;

      const targets = read(key, {});
      if (saved) {
        const safeTarget = safeTopicTarget(target);
        if (safeTarget) {
          targets[id] = safeTarget;
          localStorage.setItem(key, JSON.stringify(targets));
        }
      }
      return saved;
    },
    topicFavoriteTarget(id) {
      const key = keyed('pickme_topic_favorite_targets:');
      if (!key) return null;
      return safeTopicTarget(read(key, {})[id]);
    },
    topicFavoriteIcon(id) {
      const target = this.topicFavoriteTarget(id);
      if (!target) return null;
      const filename = target.split(/[?#]/, 1)[0].split('/').pop().replace(/\.html$/, '');
      const tool = filename.replace(/^(?:challenge|draw|food|gift|outfit|travel)-/, '');
      const image = topicToolImages[tool];
      return image ? `images/tool-${image}.png` : null;
    },
    toggleFav(id) {                       // 回傳切換後是否為「已收藏」；沒登入回傳 null
      const u = this.user(); if (!u) return null;
      let f = this.favs();
      const removing = f.includes(id);
      f = removing ? f.filter((x) => x !== id) : [...f, id];
      localStorage.setItem('pickme_favs:' + u.email, JSON.stringify(f));
      if (removing && id.startsWith('topic:')) {
        const key = keyed('pickme_topic_favorite_targets:');
        if (key) {
          const targets = read(key, {});
          delete targets[id.slice('topic:'.length)];
          localStorage.setItem(key, JSON.stringify(targets));
        }
      }
      return f.includes(id);
    },
  };
})();
