/* Setting › Friends：用邀請碼搜尋、加好友、確認好友、好友頁、即時聊天室
   - 對方送來的邀請：頭像底色是紅色，按「確定添加好友」後變成跟首頁頭像一樣的底色
   - 點好友頭像 → 看對方的角色和小夥伴，可以刪除好友或進聊天室
   - 聊天室：即時傳訊息，可以對訊息按心情符號（slot 的七隻動物 + 表情記號）
   - 資料存在 Firestore（firebase-auth.js），規則見 firestore.rules */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const look = window.PickMeCharacter;
  const box = $('friendsApp');
  if (!box) return;

  const user = window.Auth?.user?.();
  if (!user?.email) {
    box.innerHTML = '<div class="friends-empty"><p>登入後就能用邀請碼加好友。</p><a class="profile-save" href="login.html?next=setting.html">登入 / 建立帳號</a></div>';
    return;
  }

  const PARTNER_IDS = ['cat', 'penguin', 'pink', 'white', 'rabbit', 'bear', 'fox'];

  /* 心情符號：slot 的七隻動物 × 每隻五種表情記號，共 35 個（key 例如 bear-heart） */
  const T = (x, y, size, color, text) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" font-family="Arial,sans-serif" fill="${color}" stroke="#fff" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
  const MARKS = {
    heart: '<path d="M31 3.5c2-3 7.5-2 7.5 2.3 0 4.6-7.5 8.6-7.5 8.6s-7.5-4-7.5-8.6c0-4.3 5.5-5.3 7.5-2.3z" fill="#ff5c8a" stroke="#fff" stroke-width="1.4"/>',
    blush: '<ellipse cx="10" cy="27" rx="4" ry="2.4" fill="#ff7aa2" opacity=".75"/><ellipse cx="30" cy="27" rx="4" ry="2.4" fill="#ff7aa2" opacity=".75"/><path d="M33 4.5c1.2-1.8 4.5-1.2 4.5 1.4 0 2.8-4.5 5.2-4.5 5.2s-4.5-2.4-4.5-5.2c0-2.6 3.3-3.2 4.5-1.4z" fill="#ff5c8a" stroke="#fff" stroke-width="1"/>',
    zzz: T(25, 13, 9, '#6c7ae0', 'z') + T(31, 9, 12, '#6c7ae0', 'Z'),
    flower: '<g stroke="#fff" stroke-width="1"><circle cx="7" cy="3.6" r="2.8" fill="#ff9ec4"/><circle cx="10.6" cy="6.2" r="2.8" fill="#ff9ec4"/><circle cx="9.2" cy="10.4" r="2.8" fill="#ff9ec4"/><circle cx="4.8" cy="10.4" r="2.8" fill="#ff9ec4"/><circle cx="3.4" cy="6.2" r="2.8" fill="#ff9ec4"/><circle cx="7" cy="7.2" r="2.4" fill="#ffd166"/></g>',
    ok: '<rect x="24" y="1" width="16" height="10" rx="5" fill="#2bb673" stroke="#fff" stroke-width="1.4"/>' + '<text x="32" y="9" text-anchor="middle" font-size="7.4" font-weight="900" font-family="Arial,sans-serif" fill="#fff">OK</text>',
    sparkle: '<path d="M33 1l1.6 4.4L39 7l-4.4 1.6L33 13l-1.6-4.4L27 7l4.4-1.6z" fill="#ffd166" stroke="#fff" stroke-width="1"/><path d="M6 4l1 2.6 2.6 1-2.6 1L6 11.2 5 8.6 2.4 7.6 5 6.6z" fill="#ffd166" stroke="#fff" stroke-width=".8"/>',
    star: '<path d="M32 .8l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#ffc53d" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>',
    fire: '<path d="M33 1c1 4 6 5.5 6 10.5a6 6 0 0 1-12 0c0-2.6 1.4-4 2.4-5 .2 1.8 1.2 2.6 2 2.6C31.4 6.6 31 3.6 33 1z" fill="#ff7a1a" stroke="#fff" stroke-width="1.2"/><path d="M33 8.5c.6 1.8 3 2.6 3 4.6a3 3 0 0 1-6 0c0-1.6 1.6-2.4 3-4.6z" fill="#ffd166"/>',
    sweat: '<path d="M34 5c0 0-3.6 4.6-3.6 6.6a3.6 3.6 0 0 0 7.2 0C37.6 9.6 34 5 34 5z" fill="#8fd3ff" stroke="#fff" stroke-width="1.2"/>',
    question: '<path d="M29 5.2a4.6 4.6 0 1 1 6.3 4.3c-1.4.6-2 1.4-2 2.7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M29 5.2a4.6 4.6 0 1 1 6.3 4.3c-1.4.6-2 1.4-2 2.7" fill="none" stroke="#3a86ff" stroke-width="2.6" stroke-linecap="round"/><circle cx="33.3" cy="16" r="1.9" fill="#3a86ff" stroke="#fff" stroke-width=".9"/>',
    note: '<g fill="#7b61ff" stroke="#fff" stroke-width="1"><ellipse cx="31" cy="12" rx="3" ry="2.3"/><path d="M33.6 12V2.5l5 1.6v3.4l-3.4-1.1V12z"/></g>',
    tear: '<path d="M12 19c0 0-4.4 5.6-4.4 8a4.4 4.4 0 0 0 8.8 0c0-2.4-4.4-8-4.4-8z" fill="#5fb7f5" stroke="#fff" stroke-width="1.4"/>',
    bulb: '<path d="M33 1.2a6 6 0 0 1 3.6 10.8c-.6.5-.8 1-.8 1.8h-5.6c0-.8-.2-1.3-.8-1.8A6 6 0 0 1 33 1.2z" fill="#ffe066" stroke="#fff" stroke-width="1.2"/><rect x="30.4" y="14.4" width="5.2" height="2.6" rx="1" fill="#9a8c98" stroke="#fff" stroke-width=".8"/>',
    go: T(22, 11, 10, '#e63946', 'GO!'),
    surprise: '<g fill="#ff9f1c" stroke="#fff" stroke-width="1"><rect x="31" y="1" width="4.6" height="10" rx="2.3"/><circle cx="33.3" cy="14.4" r="2.4"/></g><path d="M6 6c0 0-3 4-3 5.6a3 3 0 0 0 6 0C9 10 6 6 6 6z" fill="#8fd3ff" stroke="#fff" stroke-width="1"/>',
    plus1: '<rect x="24" y="1" width="16" height="10" rx="5" fill="#3a86ff" stroke="#fff" stroke-width="1.4"/>' + '<text x="32" y="9" text-anchor="middle" font-size="7.6" font-weight="900" font-family="Arial,sans-serif" fill="#fff">+1</text>',
    anger: '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M27 7.5q3.5 0 3.5-3.5M34.5 4q0 3.5 3.5 3.5M38 11.5q-3.5 0-3.5 3.5M30.5 15q0-3.5-3.5-3.5"/></g><g fill="none" stroke="#e63946" stroke-width="2.6" stroke-linecap="round"><path d="M27 7.5q3.5 0 3.5-3.5M34.5 4q0 3.5 3.5 3.5M38 11.5q-3.5 0-3.5 3.5M30.5 15q0-3.5-3.5-3.5"/></g>',
  };
  const SETS = {
    bear: [['heart', '喜歡'], ['blush', '害羞'], ['zzz', '想睡'], ['flower', '療癒'], ['ok', '好喔']],
    fox: [['sparkle', '哈哈'], ['star', '好棒'], ['fire', '超讚'], ['sweat', '尷尬'], ['question', '真的嗎']],
    pingue: [['note', '開心'], ['heart', '愛你'], ['tear', '感動'], ['bulb', '有想法'], ['go', '衝啊']],
    dog: [['surprise', '驚訝'], ['sparkle', '好期待'], ['sweat', '糟糕'], ['plus1', '+1'], ['zzz', '好累']],
    bird: [['question', '疑問'], ['note', '哼歌'], ['blush', '臉紅'], ['anger', '不爽'], ['star', '厲害']],
    bunny: [['tear', '難過'], ['heart', '喜歡你'], ['flower', '謝謝'], ['surprise', '嚇到'], ['ok', '收到']],
    cat: [['anger', '生氣'], ['fire', '火大'], ['sparkle', '得意'], ['bulb', '懂了'], ['zzz', '懶懶']],
  };
  const MOODS = Object.entries(SETS).flatMap(([animal, list]) =>
    list.map(([mark, name]) => ({ key: `${animal}-${mark}`, animal, mark, name })));
  const MOOD = Object.fromEntries(MOODS.map((m) => [m.key, m]));
  // 舊版只有動物名稱，對應到每隻的第一種
  const moodKey = (k) => (MOOD[k] ? k : SETS[k] ? `${k}-${SETS[k][0][0]}` : '');
  const QUICK = Object.keys(SETS).map((a) => `${a}-${SETS[a][0][0]}`);

  function moodIcon(key, cls = '') {
    const m = MOOD[moodKey(key)];
    const el = document.createElement('span');
    el.className = `mood m-${m.mark}${cls ? ` ${cls}` : ''}`;
    el.innerHTML = `<img src="images/slot/${m.animal}.png" alt="" draggable="false"><svg viewBox="0 0 40 40" aria-hidden="true">${MARKS[m.mark]}</svg>`;
    el.title = m.name;
    return el;
  }

  let fb = null;
  let links = [];          // 和自己有關的好友關係
  const profiles = new Map();
  let current = null;      // 目前打開的好友 { link, profile }
  let stopChat = null;
  let stopReads = null;    // 聊天室的已讀時間監聽
  let theirRead = 0;       // 對方最後看聊天室的時間（毫秒）
  let unread = {};         // 好友 uid → 有沒有未讀訊息

  function myAvatar() {
    try {
      const saved = localStorage.getItem(look.storageKey());
      return saved ? look.normalizeState(JSON.parse(saved)) : { ...look.defaults };
    } catch {
      return { ...look.defaults };
    }
  }

  function myPartner() {
    try {
      const v = localStorage.getItem(window.PickMeWallet?.partnerStorageKey?.() || 'pickme_selected_partner');
      return PARTNER_IDS.includes(v) ? v : 'penguin';
    } catch {
      return 'penguin';
    }
  }

  /* 把自己的暱稱、目前的頭像和小夥伴公開給好友看 */
  async function publishMe() {
    try {
      fb ||= await Auth.cloud();
      await fb.publishProfile(Auth.user()?.name || '', myAvatar(), myPartner());
    } catch (error) {
      console.warn('[PickooL 好友] 公開資料更新失敗：', error);
    }
  }

  function layers(state, cls) {
    const inner = document.createElement('span');
    inner.className = cls;
    look.getLayers(look.normalizeState(state || {})).forEach((file) => {
      const img = document.createElement('img');
      img.src = `images/character/${encodeURIComponent(file)}`;
      img.alt = '';
      img.draggable = false;
      inner.appendChild(img);
    });
    return inner;
  }

  function avatar(state, tone, size = '') {
    const wrap = document.createElement('span');
    wrap.className = `friend-avatar${tone ? ` is-${tone}` : ''}${size ? ` is-${size}` : ''}`;
    wrap.appendChild(layers(state, 'friend-avatar-character'));
    return wrap;
  }

  function card(profile, tone, note, actions = [], onOpen = null) {
    const el = document.createElement('div');
    el.className = `friend-card${onOpen ? ' is-open' : ''}`;
    const face = avatar(profile.avatar, tone);
    el.appendChild(face);
    const info = document.createElement('div');
    info.className = 'friend-info';
    const name = document.createElement('b');
    name.textContent = profile.name || '（未命名）';
    info.appendChild(name);
    if (note) {
      const small = document.createElement('span');
      small.textContent = note;
      info.appendChild(small);
    }
    el.appendChild(info);
    if (actions.length) {
      const row = document.createElement('div');
      row.className = 'friend-actions';
      actions.forEach((a) => row.appendChild(a));
      el.appendChild(row);
    }
    if (onOpen) {
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `打開 ${profile.name || '好友'} 的好友頁`);
      el.addEventListener('click', (e) => { if (!e.target.closest('button')) onOpen(); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === el) onOpen(); });
    }
    return el;
  }

  function errorText(error, fallback) {
    return error?.code === 'permission-denied' ? '好友功能還沒開放（Firebase 規則尚未更新）。' : fallback;
  }

  function button(text, onClick, kind = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `profile-mini${kind ? ` ${kind}` : ''}`;
    b.textContent = text;
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await onClick();
      } catch (error) {
        console.warn('[PickooL 好友]', error);
        say(errorText(error, '操作失敗，請稍後再試。'), 'error');
        b.disabled = false;
      }
    });
    return b;
  }

  function say(text, state = '') {
    $('friendMsg').textContent = text;
    $('friendMsg').dataset.state = state;
  }

  async function profileOf(uid) {
    if (!profiles.has(uid)) profiles.set(uid, await fb.getProfile(uid).catch(() => ({ uid, name: '', avatar: {} })));
    return profiles.get(uid);
  }

  /* ---------- 畫面切換：好友列表／好友頁／聊天室 ---------- */
  function show(view) {
    $('friendsHome').hidden = view !== 'home';
    $('friendDetail').hidden = view !== 'detail';
    $('friendChat').hidden = view !== 'chat';
    box.dataset.view = view;
    if (view !== 'chat' && stopChat) {
      stopChat();
      stopChat = null;
    }
    if (view !== 'chat' && stopReads) {
      stopReads();
      stopReads = null;
    }
  }

  /* 好友列表：待確認的邀請（紅底）→ 好友（首頁頭像底色）→ 我送出、等對方確認的 */
  async function renderList() {
    const list = $('friendList');
    const sorted = [...links].sort((a, b) => {
      const rank = (x) => (x.status === 'pending' && x.incoming ? 0 : x.status === 'accepted' ? 1 : 2);
      return rank(a) - rank(b) || b.t - a.t;
    });
    const cards = await Promise.all(sorted.map(async (link) => {
      const p = await profileOf(link.uid);
      if (link.status === 'accepted') {
        const el = card(p, 'friend', '', [], () => openDetail(link));
        el.dataset.uid = link.uid;
        const last = document.createElement('span');
        last.className = 'friend-last';
        last.dataset.uid = link.uid;
        el.querySelector('.friend-info').appendChild(last);
        paintLast(last, lastMessages.get(link.uid));
        return el;
      }
      if (link.incoming) {
        return card(p, 'request', '想加你為好友', [
          button('確定添加好友', () => fb.acceptFriend(link.id)),
          button('拒絕', () => fb.removeFriendship(link.id), 'is-quiet'),
        ]);
      }
      return card(p, 'waiting', '已送出邀請，等待對方確認', [button('取消', () => fb.removeFriendship(link.id), 'is-quiet')]);
    }));
    list.replaceChildren(...cards);
    paintUnread();
    syncLastWatchers();
    if (!cards.length) {
      list.innerHTML = '<p class="friends-none">還沒有好友。把 Profile 裡的邀請碼分享給朋友，或在上面輸入朋友的邀請碼。</p>';
    }
    // 正在看的好友被解除了：回到列表
    if (current && !links.some((l) => l.id === current.link.id && l.status === 'accepted')) {
      current = null;
      show('home');
    }
  }

  /* ---------- 好友列的最新訊息 ---------- */
  const lastMessages = new Map();   // uid → { text, mine, at } | null
  const lastWatchers = new Map();   // uid → 取消監聽

  function ago(ms) {
    const diff = Date.now() - ms;
    const min = Math.floor(diff / 60000);
    if (min < 1) return '剛剛';
    if (min < 60) return `${min} 分鐘`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} 小時`;
    const d = new Date(ms);
    const y = new Date();
    y.setDate(y.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return '昨天';
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day} 天`;
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function paintLast(el, m) {
    el.replaceChildren();
    if (m === undefined) return;
    if (!m) {
      el.textContent = '還沒有訊息，來聊天吧';
      el.classList.add('is-empty');
      return;
    }
    el.classList.remove('is-empty');
    const text = document.createElement('span');
    text.className = 'friend-last-text';
    text.textContent = `${m.mine ? '你：' : ''}${m.text}`;
    const time = document.createElement('span');
    time.className = 'friend-last-time';
    time.textContent = ` · ${ago(m.at)}`;
    time.dataset.at = m.at;
    el.append(text, time);
  }

  function syncLastWatchers() {
    const friends = new Set(links.filter((l) => l.status === 'accepted').map((l) => l.uid));
    lastWatchers.forEach((stop, uid) => {
      if (!friends.has(uid)) {
        stop?.();
        lastWatchers.delete(uid);
        lastMessages.delete(uid);
      }
    });
    friends.forEach((uid) => {
      if (lastWatchers.has(uid)) return;
      lastWatchers.set(uid, null);
      fb.watchLastMessage(uid, (m) => {
        lastMessages.set(uid, m);
        document.querySelectorAll(`.friend-last[data-uid="${uid}"]`).forEach((el) => paintLast(el, m));
      }, (error) => console.warn('[PickooL 好友] 最新訊息讀取失敗：', error))
        .then((stop) => {
          if (lastWatchers.has(uid)) lastWatchers.set(uid, stop);
          else stop?.();
        })
        .catch(() => lastWatchers.delete(uid));
    });
  }

  /* 未讀：最新訊息改粗體，右邊加藍色點點 */
  function paintUnread() {
    document.querySelectorAll('.friend-last[data-uid]').forEach((el) => {
      const on = Boolean(unread[el.dataset.uid]);
      el.classList.toggle('is-unread', on);
      const cardEl = el.closest('.friend-card');
      if (!cardEl) return;
      cardEl.classList.toggle('has-unread', on);
      let dot = cardEl.querySelector('.friend-unread-dot');
      if (on && !dot) {
        dot = document.createElement('span');
        dot.className = 'friend-unread-dot';
        dot.setAttribute('role', 'img');
        dot.setAttribute('aria-label', '有未讀訊息');
        cardEl.appendChild(dot);
      } else if (!on && dot) {
        dot.remove();
      }
    });
  }

  // 時間每分鐘更新一次（「剛剛」→「1 分鐘」）
  setInterval(() => {
    document.querySelectorAll('.friend-last-time').forEach((el) => { el.textContent = ` · ${ago(+el.dataset.at)}`; });
  }, 60000);

  /* ---------- 好友頁：角色＋小夥伴、刪除好友、聊天室 ---------- */
  async function openDetail(link) {
    let p = await profileOf(link.uid);
    current = { link, profile: p };
    renderDetail(p);
    show('detail');
    // 拿最新的造型
    p = await fb.getProfile(link.uid, true).catch(() => p);
    profiles.set(link.uid, p);
    if (current?.link.id === link.id) {
      current.profile = p;
      renderDetail(p);
    }
  }

  function renderDetail(p) {
    $('fdName').textContent = p.name || '（未命名）';
    const stage = $('fdStage');
    stage.replaceChildren(layers(p.avatar, 'fd-character'));
    const partner = document.createElement('img');
    partner.className = 'fd-partner';
    partner.alt = '';
    partner.draggable = false;
    partner.src = `images/partners/${PARTNER_IDS.includes(p.partner) ? p.partner : 'penguin'}.webp`;
    stage.appendChild(partner);
    $('fdMsg').textContent = '';
  }

  $('fdBack').addEventListener('click', () => {
    current = null;
    show('home');
  });
  $('fdRemove').addEventListener('click', async () => {
    if (!current) return;
    const btn = $('fdRemove');
    btn.disabled = true;
    try {
      await fb.removeFriendship(current.link.id);
      current = null;
      show('home');
      say('已刪除好友。', 'success');
    } catch (error) {
      console.warn('[PickooL 好友] 刪除失敗：', error);
      $('fdMsg').textContent = errorText(error, '刪除失敗，請稍後再試。');
    } finally {
      btn.disabled = false;
    }
  });
  $('fdChat').addEventListener('click', () => openChat());

  /* ---------- 聊天室 ---------- */
  let messages = [];
  let menuFor = null;       // 打開選單的訊息 id
  let pressOpenedAt = 0;    // 長按剛打開選單時，放開手指產生的點擊不要把它關掉
  let replying = null;      // 正在回覆的訊息 { id, from, text }

  const otherName = () => current?.profile.name || '好友';
  const nameOf = (uid) => (uid === fb.currentUid() ? '你' : otherName());
  const snippet = (m) => (m.text || '').slice(0, 120);

  function toast(text) {
    const t = $('chatToast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  async function openChat() {
    if (!current) return;
    const p = current.profile;
    $('chatName').textContent = p.name || '（未命名）';
    $('chatFace').replaceChildren(avatar(p.avatar, 'friend', 'sm'));
    $('chatBody').innerHTML = '<p class="chat-hint">載入中…</p>';
    messages = [];
    theirRead = 0;
    setReply(null);
    show('chat');
    const chatUid = current.link.uid;
    try {
      stopReads = await fb.watchReads(chatUid, (r) => {
        theirRead = r.theirs;
        paintSeen();
      }, (error) => console.warn('[PickooL 聊天] 已讀狀態讀取失敗：', error));
      stopChat = await fb.watchChat(current.link.uid, (list) => {
        const body = $('chatBody');
        const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
        const grew = list.length > messages.length;
        messages = list;
        if (replying && !messages.some((m) => m.id === replying.id)) setReply(null);
        renderChat();
        if (nearBottom || (grew && list[list.length - 1]?.mine)) body.scrollTop = body.scrollHeight;
        markSeen();
      }, (error) => {
        console.warn('[PickooL 聊天] 讀取失敗：', error);
        $('chatBody').innerHTML = `<p class="chat-hint">${errorText(error, '聊天室暫時讀不到，請稍後再試。')}</p>`;
      });
      $('chatBody').scrollTop = $('chatBody').scrollHeight;
      setTimeout(() => $('chatText').focus(), 50);
    } catch (error) {
      console.warn('[PickooL 聊天] 無法開啟：', error);
      $('chatBody').innerHTML = '<p class="chat-hint">聊天室暫時打不開，請稍後再試。</p>';
    }
  }

  /* 自己正在看聊天室：記下已讀（對方那邊就會看到「已讀」，好友列的未讀也會消失） */
  function markSeen() {
    if (!current || $('friendChat').hidden || document.visibilityState !== 'visible') return;
    const last = messages[messages.length - 1];
    if (last && last.mine && last.at <= lastMarked) return;
    lastMarked = Date.now();
    fb.markRead(current.link.uid).catch((error) => console.warn('[PickooL 聊天] 無法記錄已讀：', error));
  }
  let lastMarked = 0;
  document.addEventListener('visibilitychange', markSeen);

  /* 已讀：對方看過聊天室後，在自己最新一則訊息的右下角顯示「已讀」 */
  function paintSeen() {
    const body = $('chatBody');
    body.querySelectorAll('.chat-seen').forEach((el) => el.remove());
    const last = messages[messages.length - 1];
    if (!last || !last.mine || last.pending || theirRead < last.at) return;
    const stack = body.querySelector(`.chat-row[data-id="${last.id}"] .chat-stack`);
    if (!stack) return;
    const seen = document.createElement('span');
    seen.className = 'chat-seen';
    seen.textContent = '已讀';
    stack.appendChild(seen);
  }

  function timeLabel(ms) {
    const d = new Date(ms);
    const now = new Date();
    const hm = d.toLocaleTimeString('zh-TW', { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return hm;
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return `昨天 ${hm}`;
    return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderChat() {
    const body = $('chatBody');
    const keep = body.scrollTop;
    body.replaceChildren();
    if (!messages.length) {
      body.innerHTML = `<div class="chat-empty"><p>和 ${escapeHtml(otherName())} 說聲嗨吧！</p></div>`;
      body.querySelector('.chat-empty').prepend(avatar(current?.profile.avatar, 'friend', 'lg'));
      return;
    }
    messages.forEach((m, i) => {
      const prev = messages[i - 1];
      const next = messages[i + 1];
      const gap = 10 * 60 * 1000;
      if (!prev || m.at - prev.at > gap) {
        const t = document.createElement('p');
        t.className = 'chat-time';
        t.textContent = timeLabel(m.at);
        body.appendChild(t);
      }
      const startGroup = !prev || prev.from !== m.from || m.at - prev.at > gap || m.replyTo;
      const endGroup = !next || next.from !== m.from || next.at - m.at > gap || next.replyTo;
      const row = document.createElement('div');
      row.className = `chat-row ${m.mine ? 'is-mine' : 'is-theirs'}${startGroup ? ' is-start' : ''}${endGroup ? ' is-end' : ''}`;
      row.dataset.id = m.id;

      if (!m.mine) {
        const face = document.createElement('span');
        face.className = 'chat-face';
        if (endGroup) face.appendChild(avatar(current?.profile.avatar, 'friend', 'xs'));
        row.appendChild(face);
      }

      const stack = document.createElement('div');
      stack.className = 'chat-stack';

      if (m.replyTo) {
        const q = document.createElement('button');
        q.type = 'button';
        q.className = 'chat-quote';
        q.innerHTML = `<span>${escapeHtml(m.mine ? '你' : otherName())} 回覆了 ${escapeHtml(nameOf(m.replyTo.from))}</span><p>${escapeHtml(m.replyTo.text || '（訊息）')}</p>`;
        q.addEventListener('click', () => jumpTo(m.replyTo.id));
        stack.appendChild(q);
      }

      const parts = [];
      if (m.text) {
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        fillLinked(bubble, m.text);
        parts.push(bubble);
      }
      parts.forEach((el) => {
        el.classList.add('chat-hit');
        if (m.pending) el.classList.add('is-pending');
        el.title = timeLabel(m.at);
        stack.appendChild(el);
      });

      const keys = Object.values(m.reactions || {}).map(moodKey).filter(Boolean);
      if (keys.length) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'chat-reacts';
        pill.setAttribute('aria-label', '心情符號');
        [...new Set(keys)].forEach((k) => pill.appendChild(moodIcon(k)));
        if (keys.length > 1) {
          const n = document.createElement('span');
          n.className = 'chat-react-count';
          n.textContent = keys.length;
          pill.appendChild(n);
        }
        pill.addEventListener('click', () => openMenu(m.id));
        stack.appendChild(pill);
      }
      row.appendChild(stack);

      const hint = document.createElement('span');
      hint.className = 'chat-swipe-hint';
      hint.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/></svg>';
      row.appendChild(hint);

      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'chat-react-btn';
      more.setAttribute('aria-label', '表達心情、回覆、複製或收回');
      more.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5q3.5 3 7 0"/><circle cx="9" cy="10" r=".6"/><circle cx="15" cy="10" r=".6"/></svg>';
      more.addEventListener('click', (e) => {
        e.stopPropagation();
        openMenu(m.id);
      });
      row.appendChild(more);

      bindGestures(row, stack, m);
      body.appendChild(row);
    });
    body.scrollTop = keep;
    paintSeen();
    if (menuFor) placeMenu();
  }

  /* 訊息裡的網址變成可點的連結：站內連結在同一個視窗開（有 loader 就用 loader），站外開新分頁 */
  function fillLinked(el, text) {
    const re = /https?:\/\/[\w\-.~:/?#@!$&*+,;=%()[\]]+/g;
    let last = 0, mm;
    while ((mm = re.exec(text))) {
      let url = mm[0].replace(/[.,!?;:。，！？；：、)\]]+$/, '');
      if (mm.index > last) el.appendChild(document.createTextNode(text.slice(last, mm.index)));
      let parsed = null;
      try { parsed = new URL(url); } catch (e) { /* 不是合法網址就當文字 */ }
      if (parsed && /^https?:$/.test(parsed.protocol)) {
        const a = document.createElement('a');
        a.className = 'chat-link';
        a.href = parsed.href;
        a.textContent = url;
        const sameSite = parsed.origin === location.origin;
        if (sameSite) {
          a.addEventListener('click', (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault();
            e.stopPropagation();
            if (window.PickMeLoader?.go) window.PickMeLoader.go(parsed.href);
            else location.assign(parsed.href);
          });
        } else {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.addEventListener('click', (e) => e.stopPropagation());
        }
        el.appendChild(a);
      } else {
        el.appendChild(document.createTextNode(url));
      }
      last = mm.index + url.length;
      re.lastIndex = last;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  }

  /* 手勢：點兩下＝喜歡、長按＝選單、滑動＝回覆（對方的訊息往右滑，自己的往左滑） */
  function bindGestures(row, stack, m) {
    stack.querySelectorAll('.chat-hit').forEach((hit) => {
      hit.addEventListener('dblclick', () => toggleMood(m.id, QUICK[0]));
      hit.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        pressOpenedAt = Date.now();
        openMenu(m.id);
      });
    });
    const dir = m.mine ? -1 : 1;
    let press = 0, sx = 0, sy = 0, dx = 0, mode = '';
    stack.addEventListener('touchstart', (e) => {
      if (!e.target.closest('.chat-hit')) return;
      const t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      mode = '';
      clearTimeout(press);
      press = setTimeout(() => {
        if (mode) return;
        pressOpenedAt = Date.now();
        navigator.vibrate?.(12);
        openMenu(m.id);
      }, 420);
    }, { passive: true });
    stack.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      const mx = t.clientX - sx, my = t.clientY - sy;
      if (!mode && Math.hypot(mx, my) > 10) {
        clearTimeout(press);
        mode = Math.abs(mx) > Math.abs(my) * 1.2 && Math.sign(mx) === dir ? 'swipe' : 'scroll';
      }
      if (mode !== 'swipe') return;
      e.preventDefault();
      dx = Math.max(0, mx * dir);
      const shown = Math.min(80, dx < 60 ? dx : 60 + (dx - 60) * 0.3);
      stack.style.transform = `translateX(${shown * dir}px)`;
      row.style.setProperty('--swipe', Math.min(1, dx / 60));
      row.classList.toggle('is-swiping', true);
    }, { passive: false });
    const end = () => {
      clearTimeout(press);
      if (mode === 'swipe') {
        if (dx >= 60) {
          navigator.vibrate?.(10);
          startReply(m);
        }
        stack.style.transition = 'transform .2s';
        stack.style.transform = '';
        row.classList.remove('is-swiping');
        row.style.removeProperty('--swipe');
        setTimeout(() => { stack.style.transition = ''; }, 220);
      }
      mode = '';
    };
    stack.addEventListener('touchend', end, { passive: true });
    stack.addEventListener('touchcancel', end, { passive: true });
  }

  function jumpTo(id) {
    const row = $('chatBody').querySelector(`.chat-row[data-id="${id}"]`);
    if (!row) return toast('原本的訊息已經收回了。');
    row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    row.classList.remove('is-flash');
    void row.offsetWidth;
    row.classList.add('is-flash');
  }

  /* ---------- 回覆 ---------- */
  function startReply(m) {
    closeMenu();
    setReply({ id: m.id, from: m.from, text: snippet(m) });
    $('chatText').focus();
  }

  function setReply(r) {
    replying = r;
    $('chatReplying').hidden = !r;
    if (r) {
      $('chatReplyWho').textContent = `回覆 ${nameOf(r.from)}`;
      $('chatReplyText').textContent = r.text;
    }
  }
  $('chatReplyCancel').addEventListener('click', () => setReply(null));

  /* ---------- 心情符號＋動作選單 ---------- */
  function myMood(id) {
    const m = messages.find((x) => x.id === id);
    return moodKey(m?.reactions?.[fb.currentUid()] || '');
  }

  async function toggleMood(id, key) {
    const next = myMood(id) === key ? '' : key;
    closeMenu();
    try {
      await fb.reactMessage(current.link.uid, id, next);
    } catch (error) {
      console.warn('[PickooL 聊天] 心情符號失敗：', error);
      toast(errorText(error, '心情符號沒有送出。'));
    }
  }

  const menu = $('chatPicker');
  const quick = document.createElement('div');
  quick.className = 'mood-quick';
  const grid = document.createElement('div');
  grid.className = 'mood-grid';
  grid.hidden = true;
  const moodButton = (key) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.key = key;
    b.setAttribute('aria-label', MOOD[key].name);
    b.title = MOOD[key].name;
    b.appendChild(moodIcon(key));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menuFor) toggleMood(menuFor, key);
    });
    return b;
  };
  QUICK.forEach((k) => quick.appendChild(moodButton(k)));
  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.className = 'mood-more';
  moreBtn.setAttribute('aria-label', '更多心情符號');
  moreBtn.textContent = '+';
  moreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    grid.hidden = !grid.hidden;
    moreBtn.classList.toggle('on', !grid.hidden);
    placeMenu();
  });
  quick.appendChild(moreBtn);
  MOODS.forEach((m) => grid.appendChild(moodButton(m.key)));

  const actions = document.createElement('div');
  actions.className = 'msg-actions';
  const act = (key, label, icon, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.act = key;
    b.innerHTML = `<span>${label}</span><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const m = messages.find((x) => x.id === menuFor);
      closeMenu();
      if (m) fn(m);
    });
    actions.appendChild(b);
  };
  act('reply', '回覆', '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/>', startReply);
  act('copy', '複製', '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', async (m) => {
    try {
      await navigator.clipboard.writeText(m.text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = m.text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('已複製');
  });
  act('unsend', '收回', '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>', async (m) => {
    try {
      await fb.unsendMessage(current.link.uid, m);
      if (replying?.id === m.id) setReply(null);
    } catch (error) {
      console.warn('[PickooL 聊天] 收回失敗：', error);
      toast(errorText(error, '收回失敗，請稍後再試。'));
    }
  });
  menu.append(quick, grid, actions);

  function openMenu(id) {
    const m = messages.find((x) => x.id === id);
    if (!m) return;
    menuFor = id;
    const mine = myMood(id);
    menu.querySelectorAll('[data-key]').forEach((b) => b.classList.toggle('on', b.dataset.key === mine));
    actions.querySelector('[data-act="copy"]').hidden = !m.text;
    actions.querySelector('[data-act="unsend"]').hidden = !m.mine;
    grid.hidden = true;
    moreBtn.classList.remove('on');
    menu.classList.toggle('is-mine', m.mine);
    menu.hidden = false;
    $('chatBody').querySelectorAll('.chat-row.is-focus').forEach((r) => r.classList.remove('is-focus'));
    $('chatBody').querySelector(`.chat-row[data-id="${id}"]`)?.classList.add('is-focus');
    placeMenu();
  }

  function placeMenu() {
    const row = $('chatBody').querySelector(`.chat-row[data-id="${menuFor}"]`);
    if (!row) return closeMenu();
    row.classList.add('is-focus');
    const target = row.querySelector('.chat-stack');
    const host = $('friendChat').getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    let left = row.classList.contains('is-mine') ? r.right - host.left - w : r.left - host.left;
    left = Math.max(6, Math.min(host.width - w - 6, left));
    // 放在訊息下方；空間不夠就放上方；都不夠就放在聊天室中間
    let top = r.bottom - host.top + 6;
    if (top + h > host.height - 8) top = r.top - host.top - h - 6;
    if (top < 48) top = Math.max(48, (host.height - h) / 2);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }

  function closeMenu() {
    menuFor = null;
    menu.hidden = true;
    $('chatBody').querySelectorAll('.chat-row.is-focus').forEach((r) => r.classList.remove('is-focus'));
  }

  document.addEventListener('click', (e) => {
    if (Date.now() - pressOpenedAt < 700) return;
    if (menuFor && !e.target.closest('#chatPicker') && !e.target.closest('.chat-react-btn') && !e.target.closest('.chat-reacts')) closeMenu();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuFor) closeMenu(); });
  $('chatBody').addEventListener('scroll', () => { if (menuFor && Date.now() - pressOpenedAt > 700) closeMenu(); });

  $('chatBack').addEventListener('click', () => {
    closeMenu();
    show('detail');
  });

  /* ---------- 傳訊息、傳檔案 ---------- */
  function replyPayload() {
    return replying ? { id: replying.id, from: replying.from, text: replying.text } : null;
  }

  $('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('chatText');
    const text = input.value.trim();
    if (!text || !current) return;
    const replyTo = replyPayload();
    input.value = '';
    setReply(null);
    $('chatSend').disabled = true;
    try {
      await fb.sendMessage(current.link.uid, text, { replyTo });
    } catch (error) {
      console.warn('[PickooL 聊天] 傳送失敗：', error);
      input.value = text;
      toast(errorText(error, '訊息沒有送出，請再試一次。'));
    } finally {
      $('chatSend').disabled = !input.value.trim();
      input.focus();
    }
  });
  $('chatText').addEventListener('input', (e) => {
    $('chatSend').disabled = !e.target.value.trim();
  });

  /* ---------- 搜尋邀請碼 ---------- */
  async function search(code) {
    const result = $('friendResult');
    result.replaceChildren();
    code = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) {
      say('邀請碼是 8 碼英文和數字。', 'error');
      return;
    }
    say('搜尋中…');
    const found = await fb.findByInviteCode(code);
    if (!found) {
      say('找不到這個邀請碼，請再確認一次。', 'error');
      return;
    }
    say('');
    profiles.set(found.uid, found);
    if (found.self) {
      result.appendChild(card(found, '', '這是你自己的邀請碼'));
      return;
    }
    const link = links.find((l) => l.uid === found.uid);
    if (link?.status === 'accepted') {
      result.appendChild(card(found, 'friend', '已經是好友了', [], () => openDetail(link)));
    } else if (link?.incoming) {
      result.appendChild(card(found, 'request', '對方已經邀請你了', [button('確定添加好友', async () => {
        await fb.acceptFriend(link.id);
        result.replaceChildren();
      })]));
    } else if (link) {
      result.appendChild(card(found, 'waiting', '已送出邀請，等待對方確認'));
    } else {
      result.appendChild(card(found, '', '', [button('加為好友', async () => {
        await fb.sendFriendRequest(found.uid);
        result.replaceChildren();
        say(`已送出好友邀請給 ${found.name || '對方'}，等對方按確定就成為好友。`, 'success');
      })]));
    }
  }

  $('friendSearch').addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = $('friendSearch').querySelector('button');
    btn.disabled = true;
    try {
      fb ||= await Auth.cloud();
      await search($('friendCode').value);
    } catch (error) {
      console.warn('[PickooL 好友] 搜尋失敗：', error);
      say(errorText(error, '搜尋失敗，請稍後再試。'), 'error');
    } finally {
      btn.disabled = false;
    }
  });
  $('friendCode').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  });

  // 換到別的分頁時收起聊天室
  window.addEventListener('pickme:setting-page-change', (e) => {
    if (e.detail?.page !== 'friends' && box.dataset.view === 'chat') {
      closeMenu();
      show('detail');
    }
  });

  show('home');
  (async () => {
    try {
      fb = await Auth.cloud();
      const me = await fb.waitForUser();
      if (!me) {
        $('friendList').innerHTML = '<p class="friends-none">這台裝置的登入已過期，請<a href="login.html?next=setting.html">重新登入</a>，好友和聊天就會同步過來。</p>';
        return;
      }
      publishMe();
      await fb.watchFriendships((next) => {
        links = next;
        renderList();
      }, (error) => {
        console.warn('[PickooL 好友] 讀取失敗：', error);
        $('friendList').innerHTML = `<p class="friends-none">${errorText(error, '好友列表暫時讀不到，請稍後再試。')}</p>`;
      });
      fb.watchUnread((map) => {
        unread = map;
        paintUnread();
      }, (error) => console.warn('[PickooL 好友] 未讀狀態讀取失敗：', error))
        .catch((error) => console.warn('[PickooL 好友] 未讀狀態無法啟動：', error));
    } catch (error) {
      console.warn('[PickooL 好友] 無法啟動：', error);
      $('friendList').innerHTML = '<p class="friends-none">好友列表暫時讀不到，請重新登入後再試。</p>';
    }
  })();

  // 換了角色造型、小夥伴或暱稱，好友看到的也跟著更新
  window.addEventListener('pickme:character-saved', publishMe);
  window.addEventListener('pickme:profile-saved', publishMe);
  window.addEventListener('pickme:partner-change', publishMe);
})();
