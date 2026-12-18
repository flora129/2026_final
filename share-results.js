
(() => {
  'use strict';

  const scriptUrl = document.currentScript?.src || location.href;
  const file = location.pathname
    .split('/')
    .pop()
    .replace(/\.html$/i, '')
    .toLowerCase()
    .replace(/^(challenge|draw|food|gift|outfit|travel)-/, '');

  const gameNames = {
    dice: '骰子', house: '小黑屋', slot: '拉霸機', claw: '夾娃娃機',
    popsicle: '冰棒刮刮樂', spiral: '螺旋球球', catcher: '食材收集',
    mole: '打地鼠', sky: '飛行模擬器', fish: '捕魚', puzzle: '拼圖',
    wheel: '轉盤', card: '穿搭抽卡機', poke: '戳戳樂', rhythm: '音遊',
    flower: '剝花瓣', gacha: '扭蛋機', maze: '迷宮',
  };

  const configs = {
    dice: { selector: '#resultBox', ready: (el) => !el.classList.contains('hidden') },
    house: { selector: '#result', ready: (el) => !el.classList.contains('hidden') },
    slot: { selector: '#msg', ready: (el) => el.classList.contains('is-visible') && el.classList.contains('win') },
    claw: { selector: '#clawShare', ready: (el) => !el.hidden, host: (el) => el },
    popsicle: { selector: '#status', ready: (el) => el.textContent.trim().startsWith('恭喜！你抽到了') },
    spiral: { selector: '#resultOverlay', ready: (el) => el.classList.contains('show') },
    catcher: { selector: '#result-screen', ready: (el) => isVisible(el) },
    mole: { selector: '#resultOverlay', ready: (el) => el.classList.contains('active') },
    sky: { selector: '#resultScreen', ready: (el) => el.classList.contains('active') },
    fish: { selector: '#end', ready: (el) => isVisible(el) },
    puzzle: {
      selector: '#board',
      ready: (el) => el.classList.contains('done') && el.classList.contains('flip'),
    },
    wheel: { selector: '#wheelResult', ready: (el) => el.classList.contains('is-visible') },
    card: {
      selector: '#card-output',
      ready: (el) => el.classList.contains('ready') && isVisible(el),
      // 卡片會 3D 翻面，按鈕要放在卡片外框上，不能放進翻面的那一層
      host: (el) => el,
    },
    poke: { selector: '#overlay', ready: (el) => el.classList.contains('show') },
    rhythm: { selector: '#resultOverlay', ready: (el) => !el.classList.contains('hidden') },
    flower: { selector: '#resultOverlay', ready: (el) => el.classList.contains('show') },
    gacha: { selector: '#resultOverlay', ready: (el) => el.classList.contains('show') },
    maze: { selector: '#resultOverlay', ready: (el) => isVisible(el) },
  };

  const config = configs[file];
  if (!config) return;

  const style = document.createElement('style');

  style.textContent = [
    '.pk-result-share-trigger {',
    '  position: relative; z-index: 20; pointer-events: auto !important;',
    '  display: none; align-items: center; justify-content: center;',
    '  width: 44px; height: 44px; margin: 12px auto 0;',
    '  align-self: center; order: 9999;',
    '  padding: 0; border: 2px solid #fff;',
    '  border-radius: 50%; background: #e8799c; color: #fff;',
    '  box-shadow: 0 4px 12px #0003; cursor: pointer;',
    '  transition: transform .2s, background .2s;',
    '  flex-shrink: 0;',
    '}',
    '.pk-result-share-trigger:hover {',
    '  background: #d9658b; transform: translateY(-2px);',
    '}',
    '.pk-result-share-trigger:active { transform: scale(.94); }',
    '.pk-result-share-trigger.is-visible { display: flex; }',
    '.pk-result-share-trigger svg {',
    '  display: block; width: 23px; height: 23px;',
    '}',
    '.pk-share-backdrop {',
    '  position: fixed; inset: 0; z-index: 2147483646;',
    '  display: grid; place-items: center;',
    '  padding: 18px; background: #17131dcc;',
    '  backdrop-filter: blur(7px);',
    '  font: 15px/1.5 Arial, "Noto Sans TC", sans-serif;',
    '  color: #43313a;',
    '}',
    '.pk-share-dialog {',
    '  box-sizing: border-box; width: min(460px, 100%);',
    '  max-height: min(82vh, 720px); overflow: auto;',
    '  padding: 22px; border: 2px solid #f2b2c5;',
    '  border-radius: 22px; background: #fffaf5;',
    '  box-shadow: 0 16px 48px #0006;',
    '}',
    '.pk-share-dialog h2 {',
    '  margin: 0 36px 12px 0;',
    '  color: #8d4961; font-size: 22px;',
    '}',
    '.pk-share-result {',
    '  max-height: 120px; overflow: auto;',
    '  margin: 0 0 14px; padding: 12px;',
    '  border-radius: 12px; background: #fff;',
    '  white-space: pre-wrap; overflow-wrap: anywhere;',
    '  user-select: text;',
    '}',
    '.pk-share-actions {',
    '  display: grid;',
    '  grid-template-columns: repeat(2, minmax(0, 1fr));',
    '  gap: 9px;',
    '}',
    '.pk-share-actions[hidden] { display: none; }',
    '.pk-share-dialog button, .pk-share-dialog a {',
    '  box-sizing: border-box; display: block; width: 100%;',
    '  margin: 0; padding: 11px 9px; border: 0;',
    '  border-radius: 12px; background: #f3dbe3;',
    '  color: #49313a; text-align: center;',
    '  text-decoration: none;',
    '  font: 700 14px/1.35 Arial, "Noto Sans TC", sans-serif;',
    '  cursor: pointer;',
    '}',
    '.pk-share-dialog button:hover, .pk-share-dialog a:hover {',
    '  background: #edc4d2;',
    '}',
    '.pk-share-dialog .pk-share-close {',
    '  float: right; width: 36px; padding: 6px;',
    '  border-radius: 50%; background: #f3dbe3;',
    '  font-size: 20px;',
    '}',
    '.pk-share-status {',
    '  min-height: 1.5em; margin: 12px 0 0; color: #75425a;',
    '}',
    '.pk-share-note {',
    '  margin: 10px 0 0; color: #75646c; font-size: 12px;',
    '}',
    '.pk-share-icons {',
    '  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));',
    '  gap: 10px; justify-items: center;',
    '}',
    '.pk-share-dialog .pk-share-icon {',
    '  position: relative; width: 56px; height: 56px; padding: 0;',
    '  border-radius: 16px; display: grid; place-items: center;',
    '  box-shadow: 0 3px 8px #0002;',
    '  transition: transform .15s, filter .15s;',
    '}',
    '.pk-share-dialog .pk-share-icon:hover { transform: translateY(-2px); filter: brightness(1.06); }',
    '.pk-share-dialog .pk-share-icon:active { transform: scale(.94); }',
    '.pk-share-icon svg { display: block; width: 30px; height: 30px; }',
    '.pk-share-dialog .pk-share-icon-line { background: #06C755; }',
    '.pk-share-dialog .pk-share-icon-messenger { background: linear-gradient(135deg, #00B2FF, #006AFF 55%, #A033FF); }',
    '.pk-share-dialog .pk-share-icon-instagram { background: linear-gradient(45deg, #FEDA75, #FA7E1E 25%, #D62976 50%, #962FBF 75%, #4F5BD5); }',
    '.pk-share-dialog .pk-share-icon-facebook { background: #1877F2; }',
    '.pk-share-badge {',
    '  position: absolute; right: -5px; bottom: -5px;',
    '  width: 20px; height: 20px; border-radius: 50%;',
    '  box-shadow: 0 1px 4px #0004; pointer-events: none;',
    '}',
    '.pk-share-badge svg { width: 20px; height: 20px; }',
    '@media (max-width: 420px) {',
    '  .pk-share-actions { grid-template-columns: 1fr; }',
    '  .pk-share-dialog { padding: 18px; }',
    '}',
  ].join('\n');

  document.head.appendChild(style);

  // Instagram 紙飛機分享圖示
  const trigger = document.createElement('button');
  trigger.className = 'pk-result-share-trigger';
  trigger.type = 'button';
  trigger.setAttribute('aria-label', '分享遊戲結果');
  trigger.title = '分享結果';

  trigger.innerHTML = `
    <svg viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="1.7"
         stroke-linecap="round"
         stroke-linejoin="round"
         aria-hidden="true">
      <path d="M21.8 2.2L14.5 21.5L10.8 13.2L2.5 9.5L21.8 2.2Z"/>
      <path d="M10.8 13.2L21.8 2.2"/>
    </svg>
  `;

  let activeResult = null;
  let backdrop = null;

  function isVisible(el) {
    if (!el || !el.isConnected) return false;

    for (
      let node = el;
      node && node !== document.documentElement;
      node = node.parentElement
    ) {
      if (node.hidden || node.classList.contains('hidden')) return false;

      const st = getComputedStyle(node);

      if (
        st.display === 'none' ||
        st.visibility === 'hidden' ||
        Number(st.opacity) === 0
      ) return false;
    }

    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getResultText() {
    if (!activeResult) return '';

    const copy = activeResult.cloneNode(true);

    copy.querySelectorAll(
      'button, script, style, .pk-result-share-trigger'
    ).forEach((el) => el.remove());

    const text = copy.innerText || copy.textContent || '';

    const alt = [...copy.querySelectorAll('[alt]')]
      .map((el) => el.getAttribute('alt'))
      .filter(Boolean)
      .join(' ');

    const result = (text || alt)
      .replace(/\s+/g, ' ')
      .trim();

    return result.slice(0, 300) || '我完成了這次遊戲！';
  }

  function getShareMessage() {
    const name = gameNames[file] || document.title;
    const result = getResultText();
    const url = location.href.split('#')[0];

    return (
      '我在 PickooL「' + name + '」的結果：' +
      result + '\n' + url
    ).slice(0, 490);
  }

  function makeButton(text, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      action();
    });

    return button;
  }

  function makeDialog() {
    if (backdrop) return;

    backdrop = document.createElement('div');
    backdrop.className = 'pk-share-backdrop';
    backdrop.setAttribute('role', 'presentation');

    const dialog = document.createElement('section');
    dialog.className = 'pk-share-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'pk-share-title');

    backdrop.appendChild(dialog);

    backdrop.addEventListener('click', (event) => {
      event.stopPropagation();
      if (event.target === backdrop) closeDialog();
    });

    // 分享視窗裡的點擊／觸控不要傳到遊戲（避免收回結果或觸發遊戲操作）
    ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'mouseup', 'touchend'].forEach((type) => {
      backdrop.addEventListener(type, (event) => event.stopPropagation());
    });

    dialog.addEventListener('click', (event) => {
      event.stopPropagation();
    });

    document.body.appendChild(backdrop);
    applySiteCursor();
    renderChoices();
  }

  // 讓分享視窗的滑鼠跟首頁一致，且自訂游標元素顯示在最上層
  const cursorStyle = document.createElement('style');
  document.head.appendChild(cursorStyle);

  const CURSOR_SELECTORS = [
    '#cursor', '#cursorDot', '#cursorRing', '#cursor-dot', '#cursor-ring',
    '#custom-cursor', '#customCursor', '#mouse', '#pointer',
    '.cursor', '.cursor-dot', '.cursor-ring', '.cursor-follower',
    '.custom-cursor', '.mouse-follower', '.pk-cursor',
    '[class*="cursor" i]:not(.pk-share-dialog *)',
  ].join(',');

  function applySiteCursor() {
    const root = getComputedStyle(document.documentElement).cursor;
    const body = getComputedStyle(document.body).cursor;
    const base = [body, root].find((c) => c && c !== 'auto') || '';

    const link = [...document.querySelectorAll('a, button, [role="button"]')]
      .find((el) => !el.closest('.pk-share-backdrop') && el !== trigger);
    const linkCursor = link ? getComputedStyle(link).cursor : '';
    const pointer = linkCursor && linkCursor !== 'auto' ? linkCursor : 'pointer';

    const rules = [];
    if (base) {
      rules.push('.pk-share-backdrop, .pk-share-dialog { cursor: ' + base + ' !important; }');
    }
    rules.push(
      '.pk-share-dialog button, .pk-share-dialog a, ' +
      '.pk-result-share-trigger { cursor: ' + pointer + ' !important; }'
    );
    cursorStyle.textContent = rules.join('\n');

    // 首頁若用 DOM 元素當自訂游標，移到最上層
    document.querySelectorAll(CURSOR_SELECTORS).forEach((el) => {
      if (el === backdrop || backdrop?.contains(el)) return;
      const st = getComputedStyle(el);
      if (st.position !== 'fixed' && st.position !== 'absolute') return;
      el.style.setProperty('z-index', '2147483647', 'important');
      el.style.setProperty('pointer-events', 'none', 'important');
      if (el.parentElement === document.body) document.body.appendChild(el);
    });
  }

  function closeDialog() {
    backdrop?.remove();
    backdrop = null;
  }

  function renderChoices() {
    if (!backdrop) return;

    const dialog = backdrop.querySelector('.pk-share-dialog');
    dialog.replaceChildren();

    const close = makeButton('×', closeDialog);
    close.className = 'pk-share-close';
    close.setAttribute('aria-label', '關閉分享');
    dialog.appendChild(close);

    const title = document.createElement('h2');
    title.id = 'pk-share-title';
    title.textContent = '分享遊戲結果';
    dialog.appendChild(title);

    const result = document.createElement('p');
    result.className = 'pk-share-result';
    result.textContent = getShareMessage();
    dialog.appendChild(result);

    const actions = document.createElement('div');
    actions.className = 'pk-share-actions';

    const shareMsg = encodeURIComponent(getShareMessage());
    const shareUrl = encodeURIComponent(location.href.split('#')[0]);

    const lineUrl = 'https://line.me/R/msg/text/?' +
      encodeURIComponent(getShareMessage());

    const fbShareUrl =
      'https://www.facebook.com/sharer/sharer.php?u=' +
      shareUrl + '&quote=' + shareMsg;

    // 好友聊天室：直接跳到設定頁的好友
    const friendBtn = makeButton('好友聊天室', goToFriends);
    friendBtn.style.gridColumn = '1 / -1';
    actions.appendChild(friendBtn);

    // LINE／Messenger／IG／FB：圖示按鈕
    const icons = document.createElement('div');
    icons.className = 'pk-share-icons';
    icons.style.gridColumn = '1 / -1';

    icons.append(
      makeIconButton('LINE 聊天室', 'line', null, () =>
        openExternal(lineUrl, false)
      ),
      makeIconButton('Messenger 聊天室', 'messenger', null, () =>
        copyAndOpen('https://www.messenger.com/', 'Messenger')
      ),
      makeIconButton('Instagram 聊天室', 'instagram', 'chat', () =>
        copyAndOpen('https://www.instagram.com/', 'Instagram')
      ),
      makeIconButton('Instagram 限時動態／貼文', 'instagram', 'plus', () =>
        copyAndOpen('https://www.instagram.com/', 'Instagram')
      ),
      makeIconButton('Facebook 限時動態', 'facebook', 'plus', () =>
        copyAndOpen('https://www.facebook.com/', 'Facebook')
      ),
      makeIconButton('Facebook 貼文', 'facebook', null, () =>
        openExternal(fbShareUrl, false)
      )
    );

    actions.appendChild(icons);

    if (navigator.share) {
      const more = makeButton('更多分享方式', shareWithDevice);
      more.style.gridColumn = '1 / -1';
      actions.appendChild(more);
    }

    dialog.appendChild(actions);

    const note = document.createElement('p');
    note.className = 'pk-share-note';
    note.textContent =
      'IG／FB／Messenger 會先複製結果並開啟 App，請在 App 內貼上並確認發布。　💬＝聊天室　＋＝限時動態／貼文';
    dialog.appendChild(note);

    const status = document.createElement('p');
    status.className = 'pk-share-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    dialog.appendChild(status);
  }

  const ICONS = {
    line:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="#fff" d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.5 3.1 6.4 7.3 7l-.4 2.4c0 .3.3.5.6.4L15.8 18c3.4-1.1 5.2-3.7 5.2-6.4 0-4-4-7.2-9-7.2z"/>' +
      '<text x="12" y="13.2" text-anchor="middle" font-family="Arial,sans-serif" ' +
      'font-weight="800" font-size="5.2" fill="#06C755">LINE</text></svg>',
    messenger:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="#fff" d="M12 2.8C6.9 2.8 2.9 6.6 2.9 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3.1-1.7c.8.2 1.7.4 2.7.4 5.1 0 9.1-3.8 9.1-8.4S17.1 2.8 12 2.8z"/>' +
      '<path fill="#0084FF" d="M6.6 14.1l3.4-3.6 2 1.9 3.3-2.9-3.2 3.7-2-1.9-3.5 2.8z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/>' +
      '<circle cx="12" cy="12" r="4"/>' +
      '<circle cx="17" cy="7" r=".6" fill="#fff"/></svg>',
    facebook:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="#fff" d="M13.6 21.5v-8h2.7l.5-3.2h-3.2V8.3c0-.9.4-1.6 1.7-1.6h1.6V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.4H7.8v3.2h2.7v8z"/></svg>',
  };

  const BADGES = {
    chat:
      '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="#fff"/>' +
      '<path fill="#8d4961" d="M6 2.6c-1.9 0-3.3 1.2-3.3 2.8 0 .9.5 1.7 1.2 2.2v1l1-.6c.3.1.7.1 1.1.1 1.9 0 3.3-1.2 3.3-2.7S7.9 2.6 6 2.6z"/></svg>',
    plus:
      '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="#fff"/>' +
      '<path stroke="#8d4961" stroke-width="1.6" stroke-linecap="round" d="M6 3v6M3 6h6"/></svg>',
  };

  function makeIconButton(label, brand, badge, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pk-share-icon pk-share-icon-' + brand;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML =
      ICONS[brand] +
      (badge ? '<span class="pk-share-badge">' + BADGES[badge] + '</span>' : '');

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      action();
    });

    return button;
  }

  // 點「好友聊天室」：先複製結果，再跳到設定頁的好友分頁
  async function goToFriends() {
    const message = getShareMessage();
    setStatus('正在前往好友聊天室……');

    await copyText(message);

    try {
      sessionStorage.setItem('pk-share-draft', message);
    } catch (error) {
      /* 忽略：瀏覽器可能禁用儲存 */
    }

    const target = new URL('setting.html', scriptUrl);
    target.searchParams.set('page', 'friends');
    location.href = target.href;
  }

  function setStatus(message) {
    const status = backdrop?.querySelector('.pk-share-status');
    if (status) status.textContent = message;
  }

  function openExternal(url, copyFirst) {
    if (copyFirst) {
      copyAndOpen(url, '分享');
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function copyAndOpen(url, platform) {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    const copied = await copyText(getShareMessage());

    if (!opened) {
      setStatus(
        (copied
          ? '結果已複製。'
          : '無法自動複製，請手動選取上方結果文字。') +
        '若新視窗未開啟，請允許瀏覽器開啟視窗。'
      );
    } else {
      setStatus(
        copied
          ? '結果已複製，請切換到 ' + platform + ' 貼上並確認傳送／發布。'
          : '已開啟 ' + platform + '；請手動選取上方結果文字後貼上。'
      );
    }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }

      const input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';

      document.body.appendChild(input);
      input.select();

      const copied = document.execCommand('copy');
      input.remove();

      return copied;
    } catch (error) {
      console.warn('[PickooL 分享] 複製結果失敗：', error);
      return false;
    }
  }

  async function shareWithDevice() {
    try {
      await navigator.share({
        title: 'PickooL｜' + (gameNames[file] || ''),
        text: getShareMessage(),
        url: location.href.split('#')[0],
      });

      setStatus('已開啟裝置的分享選單。');
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.warn('[PickooL 分享] 裝置分享失敗：', error);
        setStatus('裝置分享暫時無法使用，請改選其他分享方式。');
      }
    }
  }

  async function openFriendPicker() {
    const dialog = backdrop?.querySelector('.pk-share-dialog');
    if (!dialog) return;

    const actions = dialog.querySelector('.pk-share-actions');
    actions.hidden = true;
    setStatus('正在載入好友……');

    try {
      const firebaseUrl = new URL('firebase-auth.js', scriptUrl).href;
      const fb = window.Auth?.cloud
        ? await window.Auth.cloud()
        : await import(firebaseUrl);

      const user = await fb.waitForUser();

      if (!user) {
        actions.hidden = false;
        actions.replaceChildren();

        const login = document.createElement('a');
        login.href = new URL(
          'login.html?next=' + encodeURIComponent(location.href),
          scriptUrl
        ).href;
        login.textContent = '登入後分享給好友';

        actions.appendChild(login);
        actions.appendChild(
          makeButton('返回分享方式', renderChoices)
        );

        setStatus('請先登入 PickooL，才能使用好友聊天室。');
        return;
      }

      const links = await new Promise(async (resolve, reject) => {
        let stop = null;
        let settled = false;

        const timeout = setTimeout(() => {
          if (settled) return;
          settled = true;
          stop?.();
          reject(new Error('讀取好友逾時，請稍後再試。'));
        }, 12000);

        try {
          stop = await fb.watchFriendships(
            (items) => {
              if (settled) return;
              settled = true;
              clearTimeout(timeout);
              stop?.();
              resolve(
                items.filter((item) => item.status === 'accepted')
              );
            },
            (error) => {
              if (settled) return;
              settled = true;
              clearTimeout(timeout);
              stop?.();
              reject(error);
            }
          );

          if (settled) stop();
        } catch (error) {
          clearTimeout(timeout);
          reject(error);
        }
      });

      actions.hidden = false;
      actions.replaceChildren();

      if (!links.length) {
        setStatus('目前還沒有已建立的好友，請先到設定頁新增好友。');
        actions.appendChild(
          makeButton('返回分享方式', renderChoices)
        );
        return;
      }

      setStatus('選擇要分享的好友：');

      const profiles = await Promise.all(
        links.map(async (link) => ({
          uid: link.uid,
          profile: await fb.getProfile(link.uid).catch(() => ({
            uid: link.uid,
            name: '好友',
          })),
        }))
      );

      profiles.forEach(({ uid, profile }) => {
        actions.appendChild(
          makeButton(profile.name || '好友', async () => {
            actions.querySelectorAll('button').forEach((button) => {
              button.disabled = true;
            });

            try {
              await fb.sendMessage(uid, getShareMessage());

              setStatus('已分享給 ' + (profile.name || '好友') + '！');

              actions.replaceChildren(
                makeButton('前往聊天室查看', () => {
                  const target = new URL('setting.html', scriptUrl);
                  target.searchParams.set('page', 'friends');
                  target.searchParams.set('chat', uid);
                  location.href = target.href;
                }),
                makeButton('返回分享方式', renderChoices)
              );
            } catch (error) {
              console.warn('[PickooL 分享] 傳送好友訊息失敗：', error);

              actions.querySelectorAll('button').forEach((button) => {
                button.disabled = false;
              });

              setStatus(
                error?.message || '訊息沒有送出，請稍後再試。'
              );
            }
          })
        );
      });

      actions.appendChild(
        makeButton('返回分享方式', renderChoices)
      );

    } catch (error) {
      console.warn('[PickooL 分享] 載入好友失敗：', error);
      actions.hidden = false;

      setStatus(
        error?.message || '好友聊天室暫時無法使用，請稍後再試。'
      );
    }
  }

  // 若 selector 是全螢幕遮罩，往內找到真正的結果卡片
  function findResultHost(root) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let host = root;

    for (let depth = 0; depth < 4; depth++) {
      const rect = host.getBoundingClientRect();
      const coversScreen =
        rect.width >= vw * 0.9 && rect.height >= vh * 0.9;

      const kids = [...host.children].filter(
        (el) =>
          el !== trigger &&
          !['SCRIPT', 'STYLE'].includes(el.tagName) &&
          isVisible(el)
      );

      if (!kids.length) break;

      const biggest = kids
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];

      const hostArea = rect.width * rect.height;
      const kidArea = biggest.r.width * biggest.r.height;
      const isWrapper =
        coversScreen || (kids.length === 1 && kidArea >= hostArea * 0.85);

      if (!isWrapper) break;

      host = biggest.el;
    }

    return host;
  }

  function scanResult() {
    const result = document.querySelector(config.selector);

    if (!result) {
      activeResult = null;
      trigger.classList.remove('is-visible');
      return;
    }

    const ready = Boolean(config.ready(result));

    // 分享按鈕固定放在結果框（卡片本體）內部的最底部
    if (ready) {
      const host = config.host ? config.host(result) : findResultHost(result);

      if (trigger.parentElement !== host || host.lastElementChild !== trigger) {
        host.appendChild(trigger);
      }
    } else if (trigger.parentElement !== result) {
      result.appendChild(trigger);
    }

    activeResult = ready ? result : null;
    trigger.classList.toggle('is-visible', ready);
  }

  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    makeDialog();
  });

  function initialize() {
    if (!trigger.parentElement) document.body.appendChild(trigger);
    scanResult();
    applySiteCursor();

    // 有些結果是淡入動畫，class 加上時還看不到：定期補掃一次
    setInterval(scanResult, 800);

    new MutationObserver(scanResult).observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, {
      once: true,
    });
  } else {
    initialize();
  }
})();
