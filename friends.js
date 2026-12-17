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

  /* 心情符號：slot 的七隻動物，各自加上不同的表情記號 */
  const MOODS = [
    { key: 'bear', name: '喜歡', mark: '<path d="M31 3.5c2-3 7.5-2 7.5 2.3 0 4.6-7.5 8.6-7.5 8.6s-7.5-4-7.5-8.6c0-4.3 5.5-5.3 7.5-2.3z" fill="#ff5c8a" stroke="#fff" stroke-width="1.4"/>' },
    { key: 'fox', name: '哈哈', mark: '<path d="M33 1l1.6 4.4L39 7l-4.4 1.6L33 13l-1.6-4.4L27 7l4.4-1.6z" fill="#ffd166" stroke="#fff" stroke-width="1"/><path d="M6 4l1 2.6 2.6 1-2.6 1L6 11.2 5 8.6 2.4 7.6 5 6.6z" fill="#ffd166" stroke="#fff" stroke-width=".8"/>' },
    { key: 'pingue', name: '開心', mark: '<g fill="#7b61ff" stroke="#fff" stroke-width="1"><ellipse cx="31" cy="12" rx="3" ry="2.3"/><path d="M33.6 12V2.5l5 1.6v3.4l-3.4-1.1V12z"/></g>' },
    { key: 'dog', name: '驚訝', mark: '<g fill="#ff9f1c" stroke="#fff" stroke-width="1"><rect x="31" y="1" width="4.6" height="10" rx="2.3"/><circle cx="33.3" cy="14.4" r="2.4"/></g><path d="M6 6c0 0-3 4-3 5.6a3 3 0 0 0 6 0C9 10 6 6 6 6z" fill="#8fd3ff" stroke="#fff" stroke-width="1"/>' },
    { key: 'bird', name: '疑問', mark: '<path d="M29 5.2a4.6 4.6 0 1 1 6.3 4.3c-1.4.6-2 1.4-2 2.7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M29 5.2a4.6 4.6 0 1 1 6.3 4.3c-1.4.6-2 1.4-2 2.7" fill="none" stroke="#3a86ff" stroke-width="2.6" stroke-linecap="round"/><circle cx="33.3" cy="16" r="1.9" fill="#3a86ff" stroke="#fff" stroke-width=".9"/>' },
    { key: 'bunny', name: '難過', mark: '<path d="M12 19c0 0-4.4 5.6-4.4 8a4.4 4.4 0 0 0 8.8 0c0-2.4-4.4-8-4.4-8z" fill="#5fb7f5" stroke="#fff" stroke-width="1.4"/>' },
    { key: 'cat', name: '生氣', mark: '<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M27 7.5q3.5 0 3.5-3.5M34.5 4q0 3.5 3.5 3.5M38 11.5q-3.5 0-3.5 3.5M30.5 15q0-3.5-3.5-3.5"/></g><g fill="none" stroke="#e63946" stroke-width="2.6" stroke-linecap="round"><path d="M27 7.5q3.5 0 3.5-3.5M34.5 4q0 3.5 3.5 3.5M38 11.5q-3.5 0-3.5 3.5M30.5 15q0-3.5-3.5-3.5"/></g>' },
  ];
  const MOOD = Object.fromEntries(MOODS.map((m) => [m.key, m]));

  function moodIcon(key, cls = '') {
    const m = MOOD[key];
    const el = document.createElement('span');
    el.className = `mood mood-${key}${cls ? ` ${cls}` : ''}`;
    el.innerHTML = `<img src="images/slot/${key}.png" alt="" draggable="false"><svg viewBox="0 0 40 40" aria-hidden="true">${m.mark}</svg>`;
    el.title = m.name;
    return el;
  }

  let fb = null;
  let links = [];          // 和自己有關的好友關係
  const profiles = new Map();
  let current = null;      // 目前打開的好友 { link, profile }
  let stopChat = null;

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
        return card(p, 'friend', '點一下看好友', [], () => openDetail(link));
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
    if (!cards.length) {
      list.innerHTML = '<p class="friends-none">還沒有好友。把 Profile 裡的邀請碼分享給朋友，或在上面輸入朋友的邀請碼。</p>';
    }
    // 正在看的好友被解除了：回到列表
    if (current && !links.some((l) => l.id === current.link.id && l.status === 'accepted')) {
      current = null;
      show('home');
    }
  }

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
  let pickerFor = null;

  async function openChat() {
    if (!current) return;
    const p = current.profile;
    $('chatName').textContent = p.name || '（未命名）';
    $('chatFace').replaceChildren(avatar(p.avatar, 'friend', 'sm'));
    $('chatBody').innerHTML = '<p class="chat-hint">載入中…</p>';
    messages = [];
    show('chat');
    try {
      stopChat = await fb.watchChat(current.link.uid, (list) => {
        const body = $('chatBody');
        const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
        const grew = list.length > messages.length;
        messages = list;
        renderChat();
        if (nearBottom || (grew && list[list.length - 1]?.mine)) body.scrollTop = body.scrollHeight;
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

  function renderChat() {
    const body = $('chatBody');
    const keep = body.scrollTop;
    body.replaceChildren();
    if (!messages.length) {
      body.innerHTML = `<div class="chat-empty">${''}<p>和 ${escapeHtml(current?.profile.name || '好友')} 說聲嗨吧！</p></div>`;
      body.querySelector('.chat-empty').prepend(avatar(current?.profile.avatar, 'friend', 'lg'));
      return;
    }
    messages.forEach((m, i) => {
      const prev = messages[i - 1];
      const next = messages[i + 1];
      if (!prev || m.at - prev.at > 10 * 60 * 1000) {
        const t = document.createElement('p');
        t.className = 'chat-time';
        t.textContent = timeLabel(m.at);
        body.appendChild(t);
      }
      const startGroup = !prev || prev.from !== m.from || m.at - prev.at > 10 * 60 * 1000;
      const endGroup = !next || next.from !== m.from || next.at - m.at > 10 * 60 * 1000;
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
      const bubble = document.createElement('div');
      bubble.className = `chat-bubble${m.pending ? ' is-pending' : ''}`;
      bubble.textContent = m.text;
      bubble.title = timeLabel(m.at);
      stack.appendChild(bubble);

      const keys = Object.values(m.reactions || {}).filter((k) => MOOD[k]);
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
        pill.addEventListener('click', () => openPicker(m.id));
        stack.appendChild(pill);
      }
      row.appendChild(stack);

      const react = document.createElement('button');
      react.type = 'button';
      react.className = 'chat-react-btn';
      react.setAttribute('aria-label', '表達心情');
      react.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5q3.5 3 7 0"/><circle cx="9" cy="10" r=".6"/><circle cx="15" cy="10" r=".6"/></svg>';
      react.addEventListener('click', (e) => {
        e.stopPropagation();
        openPicker(m.id);
      });
      row.appendChild(react);

      // 像 IG：點兩下愛心（熊）、手機長按叫出心情選單
      bubble.addEventListener('dblclick', () => toggleMood(m.id, 'bear'));
      let press = 0;
      bubble.addEventListener('touchstart', () => { press = setTimeout(() => openPicker(m.id), 450); }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => bubble.addEventListener(ev, () => clearTimeout(press), { passive: true }));

      body.appendChild(row);
    });
    body.scrollTop = keep;
    if (pickerFor) placePicker();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function myMood(id) {
    const m = messages.find((x) => x.id === id);
    return m?.reactions?.[fb.currentUid()] || '';
  }

  async function toggleMood(id, key) {
    const next = myMood(id) === key ? '' : key;
    closePicker();
    try {
      await fb.reactMessage(current.link.uid, id, next);
    } catch (error) {
      console.warn('[PickooL 聊天] 心情符號失敗：', error);
    }
  }

  const picker = $('chatPicker');
  MOODS.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.key = m.key;
    b.setAttribute('aria-label', m.name);
    b.appendChild(moodIcon(m.key));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pickerFor) toggleMood(pickerFor, m.key);
    });
    picker.appendChild(b);
  });

  function openPicker(id) {
    pickerFor = id;
    const mine = myMood(id);
    picker.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.key === mine));
    picker.hidden = false;
    placePicker();
  }

  function placePicker() {
    const row = $('chatBody').querySelector(`.chat-row[data-id="${pickerFor}"]`);
    if (!row) return closePicker();
    const bubble = row.querySelector('.chat-bubble');
    const host = $('friendChat').getBoundingClientRect();
    const r = bubble.getBoundingClientRect();
    const w = picker.offsetWidth;
    let left = row.classList.contains('is-mine') ? r.right - host.left - w : r.left - host.left;
    left = Math.max(6, Math.min(host.width - w - 6, left));
    let top = r.top - host.top - picker.offsetHeight - 6;
    if (top < 50) top = r.bottom - host.top + 6;
    picker.style.left = `${left}px`;
    picker.style.top = `${top}px`;
  }

  function closePicker() {
    pickerFor = null;
    picker.hidden = true;
  }

  document.addEventListener('click', (e) => {
    if (pickerFor && !e.target.closest('#chatPicker') && !e.target.closest('.chat-react-btn') && !e.target.closest('.chat-reacts')) closePicker();
  });
  $('chatBody').addEventListener('scroll', () => { if (pickerFor) closePicker(); });

  $('chatBack').addEventListener('click', () => {
    closePicker();
    show('detail');
  });

  $('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('chatText');
    const text = input.value.trim();
    if (!text || !current) return;
    input.value = '';
    $('chatSend').disabled = true;
    try {
      await fb.sendMessage(current.link.uid, text);
    } catch (error) {
      console.warn('[PickooL 聊天] 傳送失敗：', error);
      input.value = text;
      say(errorText(error, '訊息沒有送出，請再試一次。'), 'error');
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
      closePicker();
      show('detail');
    }
  });

  show('home');
  (async () => {
    try {
      fb = await Auth.cloud();
      if (!fb.currentUid()) await new Promise((r) => setTimeout(r, 1500));
      publishMe();
      await fb.watchFriendships((next) => {
        links = next;
        renderList();
      }, (error) => {
        console.warn('[PickooL 好友] 讀取失敗：', error);
        $('friendList').innerHTML = `<p class="friends-none">${errorText(error, '好友列表暫時讀不到，請稍後再試。')}</p>`;
      });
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
