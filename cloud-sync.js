// PickooL 跨裝置同步（Firebase Firestore）
// - 只在最外層視窗執行：網站外殼 index.html，或直接開啟、沒有外殼的單獨頁面
// - 同步「屬於目前登入者」的資料：localStorage 裡以 pickme_ 開頭、結尾是 :Email 的項目
//   （收藏、自訂收藏、筆記本紀錄、代幣錢包、角色裝扮、小夥伴⋯⋯），以及個人資料（暱稱、簡介、位置）
// - 雲端位置：users/{uid}/data/{項目}，只有本人能讀寫（見 firestore.rules）
// - 本機寫入 → 稍等一下上傳；其他裝置改了 → 即時下載寫回本機
(() => {
  'use strict';
  let isTop = true;
  try { isTop = window.top === window; } catch { isTop = false; }
  if (!isTop || window.PickooLSync) return;

  const SCRIPT_URL = document.currentScript?.src || location.href;
  const asset = (path) => new URL(path, SCRIPT_URL).href;
  const FS_URL = 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
  const K_SESSION = 'pickme_session', K_USERS = 'pickme_users';
  const ME = '{me}';                       // 雲端用這個代替 Email，換裝置也對得上
  const PROFILE = 'profile';               // 個人資料（pickme_users 裡自己的那一筆）
  const PROFILE_FIELDS = ['name', 'buddyName', 'bio', 'city', 'region'];
  const setItem = Storage.prototype.setItem, removeItem = Storage.prototype.removeItem;
  function rawSet(k, v) { setItem.call(localStorage, k, v); }
  function rawRemove(k) { removeItem.call(localStorage, k); }
  const DEVICE = (() => {
    let id = localStorage.getItem('pickool_device_id');
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); rawSet('pickool_device_id', id); }
    return id;
  })();
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

  // 小雜湊：記錄「上次同步時的內容」，判斷是本機改了還是雲端改了
  const digest = (s) => {
    if (s === null || s === undefined) return '-';
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return `${s.length}:${(h >>> 0).toString(36)}`;
  };

  let state = null;   // { uid, email, fs, col, unsub, last, timers }

  /* ---------- 本機資料 ⇄ 雲端項目名稱 ---------- */
  const suffixes = (email) => [`:${email}`, `:${encodeURIComponent(email)}`];
  function toCloudName(key, email) {
    if (!key || !key.startsWith('pickme_') || key === K_SESSION) return null;
    if (key === K_USERS) return PROFILE;
    for (const s of suffixes(email)) if (key.endsWith(s)) return key.slice(0, -s.length) + (s === `:${email}` ? ':' : ':%') + ME;
    return null;
  }
  function toLocalKey(name, email) {
    if (name === PROFILE) return K_USERS;
    if (name.endsWith(':%' + ME)) return name.slice(0, -(ME.length + 2)) + ':' + encodeURIComponent(email);
    if (name.endsWith(':' + ME)) return name.slice(0, -(ME.length + 1)) + ':' + email;
    return null;
  }
  function localValue(name, email) {
    if (name === PROFILE) {
      const rec = read(K_USERS, {})[email];
      if (!rec) return null;
      const out = {};
      PROFILE_FIELDS.forEach((f) => { if (rec[f]) out[f] = rec[f]; });
      return JSON.stringify(out);
    }
    return localStorage.getItem(toLocalKey(name, email));
  }
  function applyLocal(name, value, email) {
    if (name === PROFILE) {
      const users = read(K_USERS, {});
      const rec = { ...(users[email] || {}) };
      const data = value ? JSON.parse(value) : {};
      PROFILE_FIELDS.forEach((f) => { rec[f] = data[f] || (f === 'name' ? rec.name || '' : ''); });
      users[email] = rec;
      rawSet(K_USERS, JSON.stringify(users));
      const session = read(K_SESSION, null);
      if (session?.email === email) {
        PROFILE_FIELDS.forEach((f) => { session[f] = rec[f] || ''; });
        rawSet(K_SESSION, JSON.stringify(session));
      }
      return;
    }
    const key = toLocalKey(name, email);
    if (value === null) rawRemove(key); else rawSet(key, value);
  }
  function allLocalNames(email) {
    const names = new Set();
    for (let i = 0; i < localStorage.length; i++) {
      const n = toCloudName(localStorage.key(i), email);
      if (n && n !== PROFILE) names.add(n);
    }
    if (read(K_USERS, {})[email]) names.add(PROFILE);
    return names;
  }

  /* ---------- 上次同步的紀錄 ---------- */
  const lastKey = (uid) => `pickool_sync_last:${uid}`;
  const saveLast = () => { if (state) rawSet(lastKey(state.uid), JSON.stringify(state.last)); };
  const docId = (name) => encodeURIComponent(name);

  /* ---------- 上傳 ---------- */
  function schedulePush(name) {
    if (!state) return;
    clearTimeout(state.timers[name]);
    state.timers[name] = setTimeout(() => push(name), 900);
  }
  async function push(name) {
    if (!state) return;
    const { fs, col, email } = state;
    const value = localValue(name, email);
    if (digest(value) === state.last[name]) return;
    try {
      await fs.setDoc(fs.doc(col, docId(name)), { k: name, v: value, d: DEVICE, t: fs.serverTimestamp() });
      state.last[name] = digest(value);
      saveLast();
    } catch (error) {
      console.warn('[PickooL 同步] 上傳失敗：', name, error?.code || error);
    }
  }

  /* ---------- 監聽本機寫入 ---------- */
  // 這個視窗自己寫的（直接開啟的單獨頁面）
  Storage.prototype.setItem = function (k, v) {
    setItem.call(this, k, v);
    if (this === localStorage) onLocalChange(k);
  };
  Storage.prototype.removeItem = function (k) {
    removeItem.call(this, k);
    if (this === localStorage) onLocalChange(k);
  };
  // 外殼裡的內容頁（iframe）寫的：同網域的 localStorage 變動會通知外殼
  addEventListener('storage', (e) => { if (e.storageArea === localStorage) onLocalChange(e.key); });

  function onLocalChange(key) {
    if (key === K_SESSION || key === null) { queueMicrotask(checkSession); if (key === K_SESSION) return; }
    if (!state) return;
    const name = toCloudName(key, state.email);
    if (name) schedulePush(name);
  }

  /* ---------- 開始／停止 ---------- */
  let starting = null;
  function checkSession() {
    const session = read(K_SESSION, null);
    if (state && (!session || session.uid !== state.uid)) stop();
    if (!state && session?.uid && !starting) starting = start(session).finally(() => { starting = null; });
  }
  function stop() {
    if (!state) return;
    state.unsub?.();
    Object.values(state.timers).forEach(clearTimeout);
    state = null;
  }

  async function start(session) {
    let fb, fs;
    try {
      [fb, fs] = await Promise.all([import(asset('firebase-auth.js?v=read1')), import(FS_URL)]);
      await fb.ready;
    } catch (error) {
      console.warn('[PickooL 同步] 無法載入 Firebase：', error);
      return;
    }
    // 等 Firebase 確認目前登入的是同一個人（別的視窗剛登入時，最多等幾秒）
    const user = fb.auth.currentUser?.uid === session.uid ? fb.auth.currentUser : await new Promise((resolve) => {
      const off = fb.auth.onAuthStateChanged((u) => { if (u?.uid === session.uid) { off(); resolve(u); } });
      setTimeout(() => { off(); resolve(null); }, 6000);
    });
    if (!user || read(K_SESSION, null)?.uid !== session.uid) return;

    const db = fs.getFirestore(fb.app);
    const col = fs.collection(db, 'users', session.uid, 'data');
    state = { uid: session.uid, email: session.email, fs, col, unsub: null, last: read(lastKey(session.uid), {}), timers: {} };
    const email = session.email;

    // 1) 對帳：哪邊改過就以哪邊為準；兩邊都改過時以雲端為準
    let pulled = false;
    try {
      const snap = await fs.getDocs(col);
      const cloud = new Map();
      snap.forEach((d) => { const x = d.data(); if (typeof x.k === 'string') cloud.set(x.k, x.v ?? null); });
      const names = new Set([...cloud.keys(), ...allLocalNames(email)]);
      for (const name of names) {
        const local = localValue(name, email), last = state.last[name];
        const hasCloud = cloud.has(name), cv = hasCloud ? cloud.get(name) : undefined;
        if (!hasCloud) { schedulePush(name); continue; }
        if (digest(cv) === digest(local)) { state.last[name] = digest(local); continue; }
        if (last !== undefined && digest(cv) === last) { schedulePush(name); continue; }   // 只有本機改過
        applyLocal(name, cv, email);                                                       // 雲端較新
        state.last[name] = digest(cv);
        pulled = true;
      }
      saveLast();
    } catch (error) {
      console.warn('[PickooL 同步] 讀取雲端資料失敗：', error?.code || error);
      if (error?.code === 'permission-denied') { state = null; return; }
    }
    if (!state) return;

    // 2) 其他裝置的變更即時寫回本機
    state.unsub = fs.onSnapshot(col, (snap) => {
      if (!state) return;
      let changed = false;
      snap.docChanges().forEach((c) => {
        const x = c.doc.data();
        if (c.type === 'removed' || typeof x.k !== 'string' || x.d === DEVICE) return;
        const value = x.v ?? null;
        if (digest(value) === digest(localValue(x.k, email))) { state.last[x.k] = digest(value); return; }
        applyLocal(x.k, value, email);
        state.last[x.k] = digest(value);
        changed = true;
      });
      if (changed) {
        saveLast();
        window.dispatchEvent(new CustomEvent('pickool-sync', { detail: { source: 'cloud' } }));
      }
    }, (error) => console.warn('[PickooL 同步] 即時同步中斷：', error?.code || error));

    // 3) 剛登入、從雲端拿到別台裝置的資料：重新整理目前的內容，讓畫面顯示最新資料
    if (pulled) {
      const frame = document.getElementById('appContent');
      try {
        if (frame?.contentWindow) frame.contentWindow.location.reload();
        else location.reload();
      } catch { /* 忽略 */ }
    }
  }

  window.PickooLSync = { refresh: checkSession };
  checkSession();
})();
