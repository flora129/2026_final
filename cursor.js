/* =========================================================
   PickooL 可愛滑鼠 + 點擊特效（所有頁面共用）
   ① 星星小臉游標：會眨眼、跟著移動方向歪頭/拉伸、碰到可點的東西會開心、按下去會瞇眼
   ② 外圈虛線小圓環：慢半拍跟著游標
   ③ 移動時拖出小亮點；點擊時炸開星星 / 愛心 / 小圓點，偶爾蹦出 "Pick!"
   ④ window.PickFX.burst(x, y, opts) 提供給其他腳本（例如小精靈）放特效
   只在「有滑鼠」的裝置換游標；觸控裝置只會有點擊特效。
   ========================================================= */
(() => {
  'use strict';
  if (window.PickMeCursorLoaded) return;
  window.PickMeCursorLoaded = true;

  const cursorScriptUrl = document.currentScript?.src || new URL('cursor.js', location.href).href;
  const assetUrl = (path) => new URL(path, cursorScriptUrl).href;
  if (!document.querySelector('link[href*="cursor.css"]')) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = assetUrl('cursor.css');
    document.head.appendChild(stylesheet);
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const INK = '#2b2b2b';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 特效層 ---------- */
  const fx = document.createElement('div');
  fx.className = 'pm-fx';
  fx.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fx);

  const COLORS = ['#fdd070', '#ffb347', '#ff8fa3', '#8cc8ff', '#9be3b8', '#fffdf6'];
  const SHAPES = {
    star: (c) => `<svg viewBox="0 0 24 24"><path d="M12 1.6 14.6 9.4 22.4 12 14.6 14.6 12 22.4 9.4 14.6 1.6 12 9.4 9.4Z" fill="${c}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    heart: (c) => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15.6 2.5 12.2 2.5 8.5 2.5 5.7 4.6 3.6 7.2 3.6c1.9 0 3.6 1 4.8 2.8 1.2-1.8 2.9-2.8 4.8-2.8 2.6 0 4.7 2.1 4.7 4.9 0 3.7-2.5 7.1-9.5 12.5Z" fill="${c}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    dot: (c) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="${c}" stroke="${INK}" stroke-width="2"/></svg>`,
    note: (c) => `<svg viewBox="0 0 24 24"><path d="M9 18.5V5.5l10-2.2v12.7" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 18.5V5.5l10-2.2v12.7" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6.5" cy="18.6" rx="3.4" ry="2.8" fill="${c}" stroke="${INK}" stroke-width="1.9"/><ellipse cx="16.5" cy="16" rx="3.4" ry="2.8" fill="${c}" stroke="${INK}" stroke-width="1.9"/></svg>`,
    ghost: () => `<img src="${assetUrl(`images/ghost-${Math.random() < .5 ? 'y' : 'b'}.png`)}" alt="" draggable="false">`,
  };
  const MAX_P = 140;

  function particle(x, y, kind, o) {
    if (fx.childElementCount > MAX_P) return;
    const s = rnd(o.size[0], o.size[1]);
    const el = document.createElement('span');
    el.className = 'pm-p';
    el.innerHTML = SHAPES[kind](pick(o.colors));
    el.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${kind === 'ghost' ? 'auto' : s + 'px'};margin:${-s / 2}px 0 0 ${-s / 2}px`;
    fx.appendChild(el);
    const ang = o.angle != null ? o.angle + rnd(-.5, .5) : rnd(0, Math.PI * 2);
    const d = rnd(o.dist[0], o.dist[1]);
    const dx = Math.cos(ang) * d, dy = Math.sin(ang) * d;
    const rot = rnd(-140, 140), g = o.grav;
    el.animate([
      { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${rot * .6}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${dx * 1.12}px,${dy * 1.12 + g}px) scale(.25) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: rnd(o.dur[0], o.dur[1]), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }).onfinish = () => el.remove();
  }

  /* 公開：burst(x, y, { kinds, colors, count, dist, size, dur, grav, angle }) —— x/y 為視窗座標 */
  function burst(x, y, opt = {}) {
    if (reduce) return;
    const o = Object.assign({
      kinds: ['star', 'heart', 'dot'], colors: COLORS, count: 9,
      dist: [34, 84], size: [11, 21], dur: [650, 1000], grav: 26,
    }, opt);
    for (let i = 0; i < o.count; i++) particle(x, y, pick(o.kinds), o);
  }

  const WORDS = ['Pick!', 'Me!', 'Hi！', 'Wow！', 'Yay!', 'Yaho！'];
  function word(x, y) {
    const el = document.createElement('span');
    el.className = 'pm-word';
    el.textContent = pick(WORDS);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    fx.appendChild(el);
    const r = rnd(-12, 12);
    el.animate([
      { transform: `translate(-50%,-30%) scale(.3) rotate(${r - 18}deg)`, opacity: 0 },
      { transform: `translate(-50%,-115%) scale(1.15) rotate(${r}deg)`, opacity: 1, offset: .35 },
      { transform: `translate(-50%,-190%) scale(1) rotate(${r}deg)`, opacity: 0 },
    ], { duration: 950, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }).onfinish = () => el.remove();
  }

  function ring(x, y) {
    for (let i = 0; i < 2; i++) {
      const el = document.createElement('i');
      el.className = 'pm-ring' + (i ? ' thin' : '');
      el.style.left = x + 'px'; el.style.top = y + 'px';
      fx.appendChild(el);
      el.animate([
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: .95 },
        { transform: `translate(-50%,-50%) scale(${reduce ? 1 : 1.5 + i * .5})`, opacity: 0 },
      ], { duration: 520 + i * 120, delay: i * 70, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }).onfinish = () => el.remove();
    }
  }

  function clickFx(x, y, { showWord = true } = {}) {
    ring(x, y);
    if (reduce) return;
    burst(x, y, { count: 8, dist: [30, 76], kinds: ['star', 'heart', 'dot', 'star'] });
    const r = Math.random();
    if (r < .2 && showWord) word(x, y - 6);
    else if (r < .3) burst(x, y, { kinds: ['ghost'], count: 1, size: [22, 28], dist: [40, 70], angle: -Math.PI / 2, grav: -10, dur: [900, 1200], colors: [''] });
  }

  window.PickFX = { burst, ring, word, clickFx };

  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const target = e.target instanceof Element ? e.target : null;
    const showWord = !(target && target.closest('.case-hotspot, .mobile-cases a, .theme-toggle'));
    clickFx(e.clientX, e.clientY, { showWord });
  }, { passive: true });

  /* ---------- 游標（只有滑鼠才有） ---------- */
  if (!fine) return;
  root.classList.add('pm-cursor');
  const PARTNER_STORAGE_KEY = 'pickme_selected_partner';
  const PARTNER_STORAGE_PREFIX = `${PARTNER_STORAGE_KEY}:`;
  const DEFAULT_PARTNER_ID = 'penguin';
  const PARTNER_IDS = new Set(['cat', 'penguin', 'pink', 'white', 'rabbit', 'bear', 'fox']);
  const PAID_PARTNERS = new Set(['cat', 'pink', 'white', 'rabbit', 'bear', 'fox']);
  let previewPartnerId = PARTNER_IDS.has(root.dataset.pickmePartnerPreview)
    ? root.dataset.pickmePartnerPreview
    : null;

  const cur = document.createElement('div');
  cur.className = 'pm-cur';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = `
    <div class="pm-cur-ringpos"><i class="pm-cur-ring"></i></div>
    <div class="pm-cur-star"><div class="pm-cur-state">
      <img class="pm-cur-partner" alt="" draggable="false">
      <svg viewBox="0 0 48 48" width="100%" height="100%" overflow="visible">
        <path d="m24 5 5.8 12 13.2 1.9-9.5 9.2 2.2 13L24 35l-11.7 6.1 2.2-13L5 18.9 18.2 17 24 5Z" fill="#fdd070" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M14.4 20.3 18.6 19.6" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" fill="none"/>
        <g fill="#ff8fa3" opacity=".9"><ellipse cx="15.2" cy="28.4" rx="2.6" ry="1.6"/><ellipse cx="32.8" cy="28.4" rx="2.6" ry="1.6"/></g>
        <g class="f f-idle">
          <ellipse class="eye" cx="19.4" cy="24" rx="1.9" ry="2.4" fill="${INK}"/><ellipse class="eye" cx="28.6" cy="24" rx="1.9" ry="2.4" fill="${INK}"/>
          <path d="M21.8 28.2q2.2 2.3 4.4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        </g>
        <g class="f f-happy">
          <path d="M16.6 25.2q2.8-3.8 5.6 0M25.8 25.2q2.8-3.8 5.6 0" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M20.6 27.4q3.4 6 6.8 0Z" fill="#ff6b81" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        </g>
        <g class="f f-wow">
          <ellipse cx="19.4" cy="23.6" rx="2.3" ry="3" fill="${INK}"/><ellipse cx="28.6" cy="23.6" rx="2.3" ry="3" fill="${INK}"/>
          <ellipse cx="24" cy="29.6" rx="1.8" ry="2.3" fill="${INK}"/>
        </g>
        <g class="f f-press">
          <path d="M16.8 22l4 2.4-4 2.4M31.2 22l-4 2.4 4 2.4" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M21.6 29.2q2.4-2 4.8 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
        </g>
      </svg>
    </div></div>`;
  document.body.appendChild(cur);
  const embeddedFrame = document.getElementById('appContent');
  if (embeddedFrame) {
    embeddedFrame.addEventListener('pointerenter', () => cur.classList.remove('on'));
    // 離開內容 iframe 時只記下位置；要等滑鼠真的在這一層移動（pointermove）才顯示，
    // 否則滑鼠直接從 iframe 移出視窗時，這一層的游標會出現在邊緣並卡住
    embeddedFrame.addEventListener('pointerleave', (event) => {
      px = event.clientX;
      py = event.clientY;
      rx = ox = px;
      ry = oy = py;
      seen = true;
    });
  }
  // 滑鼠移進任何 iframe 後，這一層就收不到移動事件，游標會停在原地變成「卡在畫面上」。
  // 所以一進入 iframe 就先藏起來，移回這一層時（pointermove）再出現。
  document.addEventListener('pointerover', (event) => {
    if (event.target instanceof HTMLIFrameElement) cur.classList.remove('on');
  }, true);
  const ringPos = cur.querySelector('.pm-cur-ringpos');
  const star = cur.querySelector('.pm-cur-star');
  const svg = cur.querySelector('svg');
  const partnerImage = cur.querySelector('.pm-cur-partner');

  function currentPartnerStorageKey() {
    const session = JSON.parse(localStorage.getItem('pickme_session') || 'null');
    const email = typeof session?.email === 'string' ? session.email.trim().toLowerCase() : '';
    return email ? `${PARTNER_STORAGE_PREFIX}${email}` : PARTNER_STORAGE_KEY;
  }

  function canUsePartner(partnerId) {
    if (!PAID_PARTNERS.has(partnerId)) return true;
    try {
      const session = JSON.parse(localStorage.getItem('pickme_session') || 'null');
      const email = typeof session?.email === 'string' ? session.email.trim().toLowerCase() : '';
      if (!email) return false;
      const wallet = JSON.parse(localStorage.getItem(`pickme_wallet:${email}`) || 'null');
      return Array.isArray(wallet?.unlocked) && wallet.unlocked.includes(`partner:${partnerId}`);
    } catch (error) {
      console.error('無法確認小夥伴是否已解鎖。', error);
      return false;
    }
  }

  function setPartnerCursor(partnerId, allowLockedPreview = false) {
    const selectedPartner = PARTNER_IDS.has(partnerId) &&
      (allowLockedPreview || canUsePartner(partnerId))
      ? partnerId
      : DEFAULT_PARTNER_ID;

    partnerImage.onerror = () => {
      root.classList.remove('pm-partner-cursor');
      partnerImage.removeAttribute('src');
    };
    partnerImage.src = assetUrl(`images/partners/${selectedPartner}.webp`);
    root.classList.add('pm-partner-cursor');
  }

  function refreshPartnerCursor() {
    const partnerId = previewPartnerId ?? localStorage.getItem(currentPartnerStorageKey());
    setPartnerCursor(partnerId, previewPartnerId !== null);
  }

  try {
    refreshPartnerCursor();
  } catch (error) {
    console.error('無法讀取已儲存的小夥伴。', error);
    setPartnerCursor(null);
  }
  window.addEventListener('pickme:partner-change', () => {
    try {
      refreshPartnerCursor();
    } catch (error) {
      console.error('無法更新已儲存的小夥伴。', error);
      setPartnerCursor(null);
    }
  });
  window.addEventListener('pickme:partner-preview', (event) => {
    const partnerId = event.detail?.partnerId;
    previewPartnerId = PARTNER_IDS.has(partnerId) ? partnerId : null;
    root.dataset.pickmePartnerPreview = previewPartnerId || '';
    try {
      refreshPartnerCursor();
    } catch (error) {
      console.error('無法更新小夥伴預覽。', error);
      setPartnerCursor(null);
    }
  });
  window.addEventListener('storage', (event) => {
    if (
      event.key === PARTNER_STORAGE_KEY ||
      event.key?.startsWith(PARTNER_STORAGE_PREFIX) ||
      event.key === 'pickme_session' ||
      event.key?.startsWith('pickme_wallet:')
    ) {
      try {
        refreshPartnerCursor();
      } catch (error) {
        console.error('無法更新已儲存的小夥伴。', error);
        setPartnerCursor(null);
      }
    }
  });
  window.addEventListener('pickme:wallet-change', () => {
    try {
      refreshPartnerCursor();
    } catch (error) {
      console.error('無法更新已儲存的小夥伴。', error);
      setPartnerCursor(null);
    }
  });

  const INTERACTIVE = 'a, button, [role="button"], [role="tab"], summary, select, label[for], .cloud, .node, .node-btn, .fav, [tabindex]:not([tabindex="-1"])';
  const TEXT = 'input, textarea, [contenteditable="true"]';

  let px = -100, py = -100, rx = -100, ry = -100, ox = -100, oy = -100;
  let tilt = 0, sv = 0, seen = false;
  let cursorFrame = 0;

  function scheduleCursorFrame() {
    if (!cursorFrame && seen && !document.hidden) {
      cursorFrame = requestAnimationFrame(loop);
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    px = e.clientX; py = e.clientY;
    if (!seen) { seen = true; rx = ox = px; ry = oy = py; }
    // 滑鼠底下是 iframe 時由 iframe 裡的頁面負責（或顯示系統游標），這一層不顯示
    cur.classList.toggle('on', !(e.target instanceof HTMLIFrameElement));
    star.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
    rx = px;
    ry = py;
    ringPos.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
    const t = e.target instanceof Element ? e.target : null;
    cur.classList.toggle('is-hover', !!(t && t.closest(INTERACTIVE) && !t.closest(TEXT)));
    cur.classList.toggle('is-text', !!(t && t.closest(TEXT)));
    scheduleCursorFrame();
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') cur.classList.add('is-down'); }, { passive: true });
  window.addEventListener('pointerup', () => cur.classList.remove('is-down'), { passive: true });
  window.addEventListener('pointercancel', () => cur.classList.remove('is-down'), { passive: true });
  // 滑鼠移出視窗（或移到外層頁面）時隱藏。mouseleave 不會冒泡到 document，
  // 所以要掛在 <html> 上；另外用 relatedTarget 為空的 pointerout 再保險一次。
  const hideCursor = () => {
    cur.classList.remove('on');
    if (cursorFrame) window.cancelAnimationFrame(cursorFrame);
    cursorFrame = 0;
  };
  root.addEventListener('mouseleave', hideCursor);
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget && event.pointerType !== 'touch') hideCursor();
  });
  window.addEventListener('blur', () => {
    // 焦點移進 iframe 或切到別的視窗時，滑鼠不在這一層了
    if (document.activeElement instanceof HTMLIFrameElement) hideCursor();
  });
  // 3. 自我檢查：畫面在靜止的滑鼠下方變動時（例如開場捲走、遮罩移除），瀏覽器不一定會通知，
  //    游標可能被留在原地。亮著的時候定期確認底下是不是變成 iframe，或已經在視窗外。
  window.setInterval(() => {
    if (!cur.classList.contains('on')) return;
    const outside = px < 0 || py < 0 || px >= window.innerWidth || py >= window.innerHeight;
    const under = outside ? null : document.elementFromPoint(px, py);
    if (outside || under instanceof HTMLIFrameElement) hideCursor();
  }, 300);
  window.addEventListener('blur', () => cur.classList.remove('is-down'));

  function loop() {
    cursorFrame = 0;
    if (!seen || document.hidden) return;

    const vx = px - ox, vy = py - oy;
    ox = px; oy = py;
    sv += (Math.hypot(vx, vy) - sv) * .25;
    star.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
    rx = px; ry = py;
    ringPos.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
    if (reduce) {
      if (Math.abs(px - rx) > 0.5 || Math.abs(py - ry) > 0.5) scheduleCursorFrame();
      return;
    }
    tilt += (clamp(vx * 1.1, -22, 22) - tilt) * .2;
    const s = clamp(sv * .011, 0, .28), ang = Math.atan2(vy, vx);
    svg.style.transform = `rotate(${tilt.toFixed(1)}deg) rotate(${ang.toFixed(3)}rad) scale(${(1 + s).toFixed(3)},${(1 - s * .55).toFixed(3)}) rotate(${(-ang).toFixed(3)}rad)`;
    if (
      Math.abs(px - rx) > 0.5 ||
      Math.abs(py - ry) > 0.5 ||
      Math.abs(tilt) > 0.1 ||
      sv > 0.1
    ) {
      scheduleCursorFrame();
    }
  }

  new MutationObserver(() => {
    cur.classList.toggle('is-ghost', root.classList.contains('pm-over-ghost'));
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cursorFrame) {
      window.cancelAnimationFrame(cursorFrame);
      cursorFrame = 0;
    } else {
      scheduleCursorFrame();
    }
  });
})();
