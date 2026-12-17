/* 會員系統
   - 登入／註冊交給 Firebase Authentication（Email 密碼、Google），見 firebase-auth.js
   - 登入成功後，目前使用者存在 localStorage（pickme_session），各頁面一樣用 Auth.user() 同步讀取
   - 小夥伴名稱、簡介、位置、收藏等資料仍以 Email 為鍵存在這台瀏覽器的 localStorage */
(() => {
  'use strict';
  const K_USERS = 'pickme_users', K_SESSION = 'pickme_session';
  /* 網站上線後的正式網址（例如 'https://flora129.github.io/2026_final/'）。
     有填的話，在 localhost 註冊時，確認信的連結也會帶到正式網址，手機等其他裝置也打得開。 */
  const PUBLIC_SITE_URL = 'https://flora129.github.io/2026_final/';
  const isLocalHost = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // firebase-auth.js 跟 auth.js 放在同一層；子資料夾的頁面也要找得到
  const FIREBASE_URL = new URL('firebase-auth.js?v=read1', document.currentScript?.src || location.href).href;
  let fbPromise = null;
  const firebase = () => (fbPromise ||= import(FIREBASE_URL).catch((error) => {
    fbPromise = null;
    console.error(error);
    throw new Error('登入服務載入失敗，請確認網路連線後再試一次。');
  }));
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
    /* 登入成功：把 Firebase 帳號和本機的個人資料合在一起，存成目前使用者 */
    _start(fbUser, fallbackName = '') {
      const email = norm(fbUser.email || '');
      const users = read(K_USERS, {});
      const old = users[email] || {};
      const { pw, ...rest } = old;       // 舊版本機密碼雜湊已改由 Firebase 管理，不再保存
      const account = {
        ...rest,
        uid: fbUser.uid,
        provider: fbUser.provider,
        name: String(old.name || fbUser.name || fallbackName || email.split('@')[0]).trim(),
        buddyName: old.buddyName || '',
        bio: old.bio || '',
        city: old.city || '',
        region: old.region || '',
      };
      users[email] = account;
      localStorage.setItem(K_USERS, JSON.stringify(users));
      const session = {
        email,
        uid: account.uid,
        provider: account.provider,
        photo: fbUser.photo || '',
        name: account.name,
        buddyName: account.buddyName,
        bio: account.bio,
        city: account.city,
        region: account.region,
      };
      localStorage.setItem(K_SESSION, JSON.stringify(session));
      return session;
    },
    /* 好友功能等需要直接用 Firebase 的頁面 */
    cloud() {
      return firebase();
    },
    /* 邀請碼：每個帳號一組、不能更改。先回傳本機快取，再向雲端確認（沒有就分配一組） */
    cachedInviteCode() {
      const s = this.user();
      return s?.uid ? (read('pickool_invite_codes', {})[s.uid] || '') : '';
    },
    async inviteCode() {
      const s = this.user();
      if (!s?.uid) return '';
      const fb = await firebase();
      const code = await fb.ensureInviteCode();
      if (code && this.user()?.uid === s.uid) {
        const all = read('pickool_invite_codes', {});
        all[s.uid] = code;
        localStorage.setItem('pickool_invite_codes', JSON.stringify(all));
      }
      return code;
    },
    _assignInvite() {
      this.inviteCode().catch((e) => console.warn('[PickooL] 邀請碼分配失敗：', e));
    },
    /* 檢查信箱網域是否真的能收信（查 DNS 的 MX 紀錄）。只送出網域，不送出完整 Email。
       查不到結果（例如沒網路）時不擋，交給確認信把關。 */
    async checkEmailDomain(email) {
      const domain = norm(email).split('@')[1] || '';
      if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) throw new Error('Email 格式不正確，例如 you@example.com。');
      const bad = () => new Error(`「${domain}」這個網域收不到信，請確認 Email 有沒有打錯。`);
      try {
        const ask = async (type) => {
          const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`, { cache: 'no-store' });
          return res.ok ? res.json() : null;
        };
        const mx = await ask('MX');
        if (!mx) return;
        if (mx.Status === 3) throw bad();                                   // 網域不存在
        const records = (mx.Answer || []).filter((a) => a.type === 15).map((a) => String(a.data).trim());
        if (records.length) {
          if (records.every((r) => /^0\s+\.?$/.test(r))) throw bad();      // Null MX：明確表示不收信
          return;
        }
        const a = await ask('A');                                          // 沒有 MX 時，有 A 紀錄也能收信
        if (a && !(a.Answer || []).some((x) => x.type === 1)) throw bad();
      } catch (error) {
        if (error.message?.includes('收不到信')) throw error;
      }
    },
    /* 註冊第一步：寄確認信。點信裡的連結（證明信箱真的存在）才會建立帳號，再設定密碼。 */
    async register(name, email) {
      email = norm(email);
      await this.checkEmailDomain(email);
      const fb = await firebase();
      const base = PUBLIC_SITE_URL && isLocalHost() ? PUBLIC_SITE_URL : location.href;
      const finish = new URL('login.html', base);
      finish.search = '?finishSignup=1';
      await fb.sendSignupLink(email, finish.href);
      localStorage.setItem('pickool_signup', JSON.stringify({ email, name: name.trim(), t: Date.now() }));
      // 連結會回到 localhost：只有這台電腦、而且本機伺服器開著時才打得開
      return { linkSent: true, email, localOnly: isLocalHost() && !PUBLIC_SITE_URL };
    },
    pendingSignup() {
      const p = read('pickool_signup', null);
      return p && Date.now() - (p.t || 0) < 3 * 864e5 ? p : null;
    },
    async isSignupLink(href) {
      const fb = await firebase();
      return fb.isSignupLink(href);
    },
    /* 註冊第二步：使用者點了確認信的連結 → 建立帳號並登入，再設定密碼 */
    async finishSignup(href, email, name) {
      const fb = await firebase();
      const pending = this.pendingSignup();
      email = norm(email || pending?.email || '');
      name = String(name || (pending?.email === email ? pending.name : '') || '').trim();
      const user = await fb.finishSignup(email, href);
      if (name) {
        const users = read(K_USERS, {});
        users[email] = { ...(users[email] || {}), name };
        localStorage.setItem(K_USERS, JSON.stringify(users));
      }
      localStorage.removeItem('pickool_signup');
      const session = this._start(user, name);
      this._assignInvite();                 // 註冊完成就分配邀請碼
      return session;
    },
    async setPassword(pw) {
      const fb = await firebase();
      const session = this.user();
      await fb.setPasswordAndName(pw, session?.name || '');
    },
    async resendVerification(email, pw) {
      const fb = await firebase();
      return fb.resendVerification(email.trim(), pw);
    },
    async login(email, pw) {
      const fb = await firebase();
      try {
        const session = this._start(await fb.login(email.trim(), pw));
        this._assignInvite();
        return session;
      } catch (error) {
        // 舊版只存在這台瀏覽器的帳號：密碼正確就自動搬到 Firebase，之後都用 Firebase 登入
        const legacy = read(K_USERS, {})[norm(email)];
        if (legacy?.pw && /invalid|wrong-password|user-not-found/.test(error.code || '') && legacy.pw === await hash(pw)) {
          await this.register(legacy.name || '', email);
          const users = read(K_USERS, {});
          const { pw: _old, ...rest } = users[norm(email)] || {};
          users[norm(email)] = rest;
          localStorage.setItem(K_USERS, JSON.stringify(users));
          const e = new Error('會員系統升級了！已寄確認信到你的信箱，點信中的連結並重新設定密碼就能繼續使用。');
          e.code = 'pickool/email-not-verified';
          throw e;
        }
        throw error;
      }
    },
    async loginWithGoogle() {
      const fb = await firebase();
      const session = this._start(await fb.loginWithGoogle());
      this._assignInvite();                 // 第一次用 Google 登入＝註冊
      return session;
    },
    /* 登入頁一打開就呼叫：先載入 Firebase，按 Google 登入時彈出視窗才不會被瀏覽器擋 */
    prepare() {
      return firebase().then((fb) => fb.warmUp()).catch(() => {});
    },
    /* 登入頁用：偵測到 Google 已經登入（但彈出視窗的結果沒傳回來）時，直接當作登入成功 */
    watchGoogle(cb) {
      return firebase().then((fb) => fb.watchGoogleSignIn((u) => {
        if (!this.user()?.uid) {
          const session = this._start(u);
          this._assignInvite();
          cb(session);
        }
      })).catch(() => {});
    },
    async resetPassword(email) {
      const fb = await firebase();
      await fb.resetPassword(email.trim());
    },
    async updateProfile({ name, buddyName = '', bio = '', currentPassword = '', newPassword = '' } = {}) {
      const session = this.user();
      if (!session?.email) throw new Error('請先登入後再修改個人資料。');

      const users = read(K_USERS, {});
      const account = users[session.email] || { name: session.name || '' };

      const nextName = String(name || '').trim() || String(account.name || session.name || '').trim();
      if (!nextName) throw new Error('使用者名稱不可空白。');

      const nextAccount = {
        ...account,
        name: nextName,
        buddyName: String(buddyName).trim(),
        bio: String(bio).trim(),
      };

      if (currentPassword || newPassword) {
        if (session.provider === 'google.com') throw new Error('Google 帳號的密碼請到 Google 帳戶修改。');
        if (!currentPassword || !newPassword) {
          throw new Error('變更密碼時，請同時輸入目前密碼與新密碼。');
        }
        if (newPassword.length < 6) throw new Error('新密碼至少要 6 個字元。');
        const fb = await firebase();
        try {
          await fb.changePassword(currentPassword, newPassword);
        } catch (error) {
          if (/invalid-credential|wrong-password/.test(error.code || '')) throw new Error('目前密碼不正確。');
          throw error;
        }
      }
      if (nextName !== account.name) firebase().then((fb) => fb.updateName(nextName)).catch(() => {});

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
    async logout() {
      localStorage.removeItem(K_SESSION);
      try { await (await firebase()).logout(); } catch { /* 已在本機登出即可 */ }
    },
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
      return image ? `images/tool-${image}.webp` : null;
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
