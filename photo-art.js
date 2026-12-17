/* 拍貼機插圖：紫色數位相機＋旁邊兩條三格心形拍貼條（排版照草稿，造型參考手帳拼貼風格）
   小夥伴不只是排排站：會跳、會從邊框探頭、臉貼臉、坐在相機上、倒掛在愛心裡……
   用法：PickooLBoothArt.mount(容器)；換一組小夥伴：PickooLBoothArt.shuffle(容器) */
(() => {
'use strict';

/* 緞帶（深紫色，長長的尾巴） */
const RIBBON = `<symbol id="boothRibbon" viewBox="0 0 120 124"><g filter="url(#bRough)" stroke="#3f3159" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<g filter="url(#bCrayon)">
<path d="M56 42c-6 14-2 28-12 42-6 9-5 20-12 31l9-3 4 9c6-11 7-22 13-32 8-13 6-28 2-45z" fill="#7e66c4"/>
<path d="M64 42c6 13 3 26 12 38 7 9 6 20 13 30l-9-2-3 9c-7-11-8-22-14-31-8-12-6-27-3-43z" fill="#7e66c4"/>
<path d="M51 66c-3 8-4 14-9 20" fill="none" stroke="#5f4aa1" stroke-width="6" opacity=".8"/>
<path d="M58 36C47 12 19 4 10 17 3 28 11 45 30 47c12 1 22-4 28-9z" fill="#7e66c4"/>
<path d="M62 36c12-24 41-31 49-17 6 11-3 27-22 28-12 1-21-4-27-9z" fill="#7e66c4"/>
<path d="M56 38C44 28 29 22 18 24c5 9 20 16 38 14z" fill="#5f4aa1" stroke-width="2"/>
<path d="M64 38c12-10 27-15 37-12-5 9-20 15-37 12z" fill="#5f4aa1" stroke-width="2"/>
<ellipse cx="60" cy="38" rx="8" ry="9" fill="#6a54b4"/></g>
<path d="M54 40c-2 2-3 5-3 7M66 40c2 2 3 5 3 7" fill="none" stroke="#4d3b86" stroke-width="2.2"/>
<path d="M18 14c8-4 18-2 26 4M78 13c8-5 18-5 25 0" fill="none" stroke="#fff" stroke-width="2.6" opacity=".8"/>
<path d="M57 32c1-2 4-3 6-2" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/></g></symbol>`;
/* 格紋蝴蝶結（相機右上角） */
const GINGHAM_BOW = `<symbol id="boothGingBow" viewBox="0 0 120 124"><g filter="url(#bRough)" stroke="#3f3159" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<g filter="url(#bCrayon)">
<path d="M56 42c-6 14-2 28-12 42-6 9-5 20-12 31l9-3 4 9c6-11 7-22 13-32 8-13 6-28 2-45z" fill="url(#boothGing)"/>
<path d="M64 42c6 13 3 26 12 38 7 9 6 20 13 30l-9-2-3 9c-7-11-8-22-14-31-8-12-6-27-3-43z" fill="url(#boothGing)"/>
<path d="M51 66c-3 8-4 14-9 20" fill="none" stroke="#c5b2f2" stroke-width="6" opacity=".8"/>
<path d="M58 36C47 12 19 4 10 17 3 28 11 45 30 47c12 1 22-4 28-9z" fill="url(#boothGing)"/>
<path d="M62 36c12-24 41-31 49-17 6 11-3 27-22 28-12 1-21-4-27-9z" fill="url(#boothGing)"/>
<path d="M56 38C44 28 29 22 18 24c5 9 20 16 38 14z" fill="#c5b2f2" stroke-width="2"/>
<path d="M64 38c12-10 27-15 37-12-5 9-20 15-37 12z" fill="#c5b2f2" stroke-width="2"/>
<ellipse cx="60" cy="38" rx="8" ry="9" fill="#d6c6f8"/></g>
<path d="M54 40c-2 2-3 5-3 7M66 40c2 2 3 5 3 7" fill="none" stroke="#8f78d0" stroke-width="2.2"/>
<path d="M18 14c8-4 18-2 26 4M78 13c8-5 18-5 25 0" fill="none" stroke="#fff" stroke-width="2.6" opacity=".8"/>
<path d="M57 32c1-2 4-3 6-2" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/></g></symbol>`;
/* 蝴蝶、小花、星星、愛心 */
const SMALL = `<symbol id="boothButterfly" viewBox="0 0 40 32"><g stroke="#3f3159" stroke-width="1.8" stroke-linejoin="round" filter="url(#bRough)"><path d="M20 15C14 3 3 1 3 9s8 10 17 7z" fill="#cdb8f4"/><path d="M20 15C26 3 37 1 37 9s-8 10-17 7z" fill="#cdb8f4"/><path d="M20 17c-6 2-12 8-9 12s8-2 9-9zM20 17c6 2 12 8 9 12s-8-2-9-9z" fill="#b39be8"/><rect x="18.6" y="8" width="2.8" height="16" rx="1.4" fill="#e9e6ef"/></g></symbol>
<symbol id="boothFlower2" viewBox="0 0 32 32"><g fill="#9a7be0" stroke="#3f3159" stroke-width="1.6"><circle cx="16" cy="8" r="6"/><circle cx="24" cy="14" r="6"/><circle cx="21" cy="23.5" r="6"/><circle cx="11" cy="23.5" r="6"/><circle cx="8" cy="14" r="6"/></g><circle cx="16" cy="16.5" r="4.4" fill="#ffe08a" stroke="#c99a2e" stroke-width="1.2"/><path d="M16 26c-1 4-5 6-8 5 3-3 6-4 8-5z" fill="#7cc58a"/></symbol>
<symbol id="boothStar2" viewBox="0 0 24 24"><path d="M12 1.8l2.7 6.3 6.8.6-5.2 4.5 1.6 6.7L12 16.4 6.1 19.9l1.6-6.7L2.5 8.7l6.8-.6z" fill="#fff3b8" stroke="#3f3159" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="boothHeart" viewBox="0 0 24 22"><path d="M12 20.5C6 16 1.5 12.4 1.5 7.4 1.5 4 4 1.6 7 1.6c2.2 0 3.8 1.2 5 3 1.2-1.8 2.8-3 5-3 3 0 5.5 2.4 5.5 5.8 0 5-4.5 8.6-10.5 13.1z"/></symbol>`;

const TEMPLATE = `<h2 class="booth-title"><svg class="booth-title-frame" viewBox="0 0 300 112" aria-hidden="true"></svg><span>拍貼機</span></h2>

<div class="booth-art" aria-hidden="true">
  <div class="hstrip hstrip-back"><div class="hstrip-hearts"></div><span class="hstrip-foot">PickooL</span></div>
  <div class="hstrip hstrip-front"><div class="hstrip-hearts"></div><span class="hstrip-foot">♡ PickooL ♡</span></div>
  <svg class="booth-ribbon booth-ribbon-1" viewBox="0 0 120 124"><use href="#boothRibbon"/></svg>

  <div class="cam2">
    <div class="cam2-sitter"></div>
    <svg class="cam2-svg" viewBox="0 0 400 253" aria-hidden="true"><g filter="url(#bRough)" stroke="#3f3159" stroke-linejoin="round" stroke-linecap="round">
<g filter="url(#bCrayon)" stroke-width="4">
<ellipse cx="300" cy="16" rx="36" ry="13" fill="#e7e3ee"/><ellipse cx="300" cy="8" rx="17" ry="8" fill="#b79ef0"/>
<rect x="8" y="16" width="384" height="230" rx="40" fill="#c8b3f3"/>
<path d="M30 230c60 10 280 10 340 0" fill="none" stroke="#a88ee6" stroke-width="8" opacity=".7"/>
<rect x="96" y="30" width="92" height="38" rx="13" fill="#e9e6ef"/><circle cx="120" cy="49" r="11" fill="#2b2533"/><circle cx="165" cy="49" r="6" fill="#2b2533"/>
<rect x="24" y="80" width="232" height="152" rx="20" fill="#ecebf1"/>
<rect x="276" y="50" width="90" height="34" rx="17" fill="#ecebf1"/>
<circle cx="290" cy="114" r="16" fill="#ecebf1"/>
<circle cx="322" cy="172" r="42" fill="#ecebf1"/><circle cx="322" cy="172" r="19" fill="#a587ea"/>
<circle cx="278" cy="224" r="14" fill="#ecebf1"/><circle cx="366" cy="224" r="14" fill="#ecebf1"/></g>
<rect x="38" y="92" width="204" height="128" rx="9" fill="#f5efff" stroke-width="3"/>
<path d="M321 50v34" stroke-width="2.6"/>
<text x="298" y="74" font-size="19" font-weight="900" fill="#3f3159" stroke="none" text-anchor="middle" font-family="Kalam,'Comic Sans MS',cursive">W</text><text x="344" y="74" font-size="19" font-weight="900" fill="#3f3159" stroke="none" text-anchor="middle" font-family="Kalam,'Comic Sans MS',cursive">T</text>
<path d="M286 106l10 8-10 8z" fill="#3f3159" stroke-width="1.5"/>
<g fill="#8c83a3" stroke="none"><circle cx="330" cy="106" r="2.6"/><circle cx="340" cy="106" r="2.6"/><circle cx="350" cy="106" r="2.6"/><circle cx="330" cy="116" r="2.6"/><circle cx="340" cy="116" r="2.6"/><circle cx="350" cy="116" r="2.6"/></g>
<path d="M322 140l-4 6h8zM322 204l-4-6h8zM290 172l6-4v8zM354 172l-6-4v8z" fill="#3f3159" stroke-width="1.2"/>
<path d="M314 164c3-4 8-5 12-3" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<text x="278" y="228" font-size="8" font-weight="900" fill="#3f3159" stroke="none" text-anchor="middle" font-family="Arial,sans-serif">MENU</text>
<rect x="359" y="218" width="14" height="11" rx="2" fill="none" stroke-width="2"/>
<path d="M30 40c10-10 24-16 40-18M352 36c8 4 14 10 18 18" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>
<path d="M48 104c14-6 30-8 44-6" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/></g>
<use href="#boothButterfly" x="6" y="32" width="56" height="44" transform="rotate(-14 34 54)"/>
<use href="#boothFlower2" x="356" y="118" width="34" height="34"/>
<use href="#boothStar2" x="368" y="186" width="24" height="24" class="cam2-star"/></svg>
    <div class="cam2-photo"></div>
    <svg class="cam2-bow" viewBox="0 0 120 124"><use href="#boothGingBow"/></svg>
    <svg class="cam2-strap" viewBox="0 0 80 150"></svg>
  </div>

  <svg class="booth-defs" width="0" height="0" style="position:absolute"><defs><filter id="bRough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="bCrayon" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3.4 1.5" result="specks"/><feComponentTransfer in="specks" result="soft"><feFuncA type="linear" slope=".5"/></feComponentTransfer><feComposite in="soft" in2="SourceGraphic" operator="in" result="sp"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sp"/></feMerge></filter>
<pattern id="boothGing" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#f6f0ff"/><rect width="5" height="10" fill="#b9a2ea" opacity=".7"/><rect width="10" height="5" fill="#b9a2ea" opacity=".7"/></pattern>${RIBBON}${GINGHAM_BOW}${SMALL}</defs></svg>
</div>`;

const BOOTH_PARTNERS = ['bear', 'cat', 'fox', 'penguin', 'pink', 'rabbit', 'white'];
const rand = (a, b) => a + Math.random() * (b - a);
function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
/* 一隻小夥伴：pose 決定動作（hop 跳、sway 搖擺、peek 探頭、wiggle 扭動、float 漂浮） */
function pal(id, style, pose = '', flip = false) {
  const wrap = document.createElement('span');
  wrap.className = `pal${pose ? ` pal-${pose}` : ''}`;
  Object.assign(wrap.style, style);
  wrap.style.animationDelay = `${rand(-2.4, 0).toFixed(2)}s`;
  const im = document.createElement('img');
  im.src = `images/partners/${id}.webp`;
  im.alt = '';
  im.draggable = false;
  if (flip) im.style.transform = 'scaleX(-1)';
  wrap.appendChild(im);
  return wrap;
}
function mark(text, style, cls = '') {
  const d = document.createElement('span');
  d.className = `mark${cls ? ` ${cls}` : ''}`;
  d.textContent = text;
  Object.assign(d.style, style);
  d.style.animationDelay = `${rand(-2, 0).toFixed(2)}s`;
  return d;
}
function heartMark(style, color = '#ff7eb0') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 22');
  s.classList.add('mark', 'mark-heart');
  s.innerHTML = `<use href="#boothHeart" fill="${color}"/>`;
  Object.assign(s.style, style);
  s.style.animationDelay = `${rand(-2, 0).toFixed(2)}s`;
  return s;
}

/* 心形拍貼條的四個愛心：每格一種動作 */
const HEART_SCENES = [
  // 從下面探出頭來
  (p) => [pal(p[0], { left: '50%', bottom: '-34%', height: '112%', translate: '-50% 0' }, 'peek'), mark('!', { left: '16%', top: '16%' })],
  // 倒掛在愛心頂端
  (p) => [pal(p[1], { left: '50%', top: '-30%', height: '96%', translate: '-50% 0', rotate: '180deg', transformOrigin: '50% 50%' }, 'sway'), heartMark({ right: '14%', bottom: '30%', width: '16%' })],
  // 兩隻臉貼臉
  (p) => [pal(p[2], { left: '0%', bottom: '-14%', height: '96%', rotate: '-14deg' }, 'wiggle'), pal(p[3], { right: '-2%', bottom: '-16%', height: '96%', rotate: '14deg' }, 'wiggle', true), heartMark({ left: '42%', top: '12%', width: '16%' })],
  // 跳起來
  (p) => [pal(p[4], { left: '50%', bottom: '4%', height: '82%', translate: '-50% 0', rotate: '-8deg' }, 'hop'), mark('✦', { right: '14%', top: '14%' }, 'mark-gold'), mark('♪', { left: '12%', top: '26%' }, 'mark-purple')],
];
const HEART_COLORS = ['#fde3f0', '#efe4ff', '#e3f1ff', '#fff1d6'];

function paintBoothArt(root) {
  // 兩條心形拍貼條，各三格；每格是一種不一樣的可愛動作
  root.querySelectorAll('.hstrip').forEach((strip) => {
    const hearts = strip.querySelector('.hstrip-hearts');
    hearts.replaceChildren();
    const colors = shuffle(HEART_COLORS);
    shuffle(HEART_SCENES).slice(0, 3).forEach((scene, i) => {
      const h = document.createElement('div');
      h.className = 'hcell';
      const inner = document.createElement('div');
      inner.className = 'hcell-in';
      inner.style.setProperty('--bg', colors[i]);
      inner.append(...scene(shuffle(BOOTH_PARTNERS)));
      h.appendChild(inner);
      hearts.appendChild(h);
    });
  });

  // 相機螢幕：隨機兩位小夥伴的合照（一隻跳起來、一隻歪頭擠進畫面），另一隻坐在相機上
  const p = shuffle(BOOTH_PARTNERS);
  root.querySelector('.cam2-photo').replaceChildren(
    pal(p[0], { left: '8%', bottom: '-6%', height: '86%', rotate: '-8deg' }, 'hop'),
    pal(p[1], { right: '-12%', bottom: '-20%', height: '100%', rotate: '-20deg' }, 'peek-side', true),
    heartMark({ left: '48%', top: '12%', width: '10%' }),
    mark('✧', { left: '40%', top: '34%' }, 'mark-white'),
  );
  root.querySelector('.cam2-sitter').replaceChildren(
    pal(p[2], { left: '0', bottom: '0', height: '100%' }, 'sway'),
  );
}

function buildBoothArt(root) {
  // 招牌：波浪邊框＋虛線內框
  const f = root.querySelector('.booth-title-frame');
  let circles = '';
  const W2 = 300, H2 = 112, r = 11, step = 20;
  // 圓點平均分配在四邊上，兩端剛好落在四個角，邊框才完整
  const nx = Math.round((W2 - 24) / step), ny = Math.round((H2 - 24) / step);
  for (let i = 0; i <= nx; i += 1) {
    const x = (12 + (W2 - 24) * i / nx).toFixed(1);
    circles += `<circle cx="${x}" cy="12" r="${r}"/><circle cx="${x}" cy="${H2 - 12}" r="${r}"/>`;
  }
  for (let i = 1; i < ny; i += 1) {
    const y = (12 + (H2 - 24) * i / ny).toFixed(1);
    circles += `<circle cx="12" cy="${y}" r="${r}"/><circle cx="${W2 - 12}" cy="${y}" r="${r}"/>`;
  }
  f.innerHTML = `<g fill="#fffdf7" stroke="var(--ink)" stroke-width="3">${circles}</g><rect x="12" y="12" width="${W2 - 24}" height="${H2 - 24}" fill="#fffdf7"/><rect x="22" y="22" width="${W2 - 44}" height="${H2 - 44}" rx="6" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-dasharray="9 6"/>`;

  // 吊飾：龍蝦扣下面掛一圈串珠（珍珠、淡紫水晶、紫色圓珠），底部垂著愛心和蝴蝶
  const strap = root.querySelector('.cam2-strap');
  const cx = 30, cy = 64, rx = 18, ry = 38, n = 22;
  const kinds = ['pearl', 'crystal', 'pearl', 'violet'];
  let beads = '';
  for (let k = 0; k < n; k += 1) {
    const a = -Math.PI / 2 + (k / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (k === 0 || k === n / 2) continue;   // 頂端接扣環、底端接愛心
    const kind = kinds[k % kinds.length];
    if (kind === 'crystal') {
      beads += `<path d="M${x.toFixed(1)} ${(y - 4.6).toFixed(1)}l4 4.6-4 4.6-4-4.6z" fill="url(#bCrystal)" stroke-width="1.2"/>`;
    } else {
      beads += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${kind === 'violet' ? 3.6 : 4}" fill="${kind === 'violet' ? '#a98be6' : 'url(#bPearl)'}" stroke-width="1.2"/>`;
    }
  }
  strap.innerHTML = `<defs>
<radialGradient id="bPearl" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f7f2ff"/><stop offset="1" stop-color="#d9cfee"/></radialGradient>
<linearGradient id="bCrystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4eeff"/><stop offset=".5" stop-color="#c9b4f6"/><stop offset="1" stop-color="#a48ae6"/></linearGradient>
<linearGradient id="bSilver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaff"/><stop offset="1" stop-color="#bdb6cc"/></linearGradient></defs>
<g filter="url(#bRough)" stroke="#3f3159" stroke-linejoin="round" stroke-linecap="round">
<circle cx="30" cy="5" r="4.5" fill="none" stroke="#bdb6cc" stroke-width="2.6"/>
<path d="M25 10h10l1 6c0 6-3 9-6 9s-6-3-6-9z" fill="url(#bSilver)" stroke-width="1.4"/><path d="M30 14v6" stroke="#8c83a3" stroke-width="1.1"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#c9c2d6" stroke-width="1.2"/>
${beads}
<path d="M30 110c-6-4.2-9-7.2-9-11 0-2.9 2.2-5 4.8-5 1.9 0 3.3 1 4.2 2.4.9-1.4 2.3-2.4 4.2-2.4 2.6 0 4.8 2.1 4.8 5 0 3.8-3 6.8-9 11z" fill="#a98be6" stroke-width="1.4"/>
<path d="M24.5 98c.9-1.2 2.3-1.6 3.5-1.4" fill="none" stroke="#fff" stroke-width="1.3"/>
<path d="M30 110v6" stroke="#c9c2d6" stroke-width="1.2"/>
<g transform="translate(18 114)"><path d="M11 8C8 2 2 1 2 5s4 5 9 4zM13 8c3-6 9-7 9-3s-4 5-9 4zM11 9c-3 1-6 4-4 6s4-1 4-5zM13 9c3 1 6 4 4 6s-4-1-4-5z" fill="url(#bCrystal)" stroke-width="1.2"/><path d="M12 5v10" stroke-width="1.6"/></g></g>`;
  paintBoothArt(root);
}

window.PickooLBoothArt = {
  mount(root) {
    if (!root) return;
    root.innerHTML = TEMPLATE;
    // 同一頁只留一份 SVG 符號
    const defs = root.querySelectorAll('.booth-defs');
    if (document.querySelectorAll('.booth-defs').length > defs.length) defs.forEach((d) => d.remove());
    buildBoothArt(root);
  },
  shuffle(root) { if (root && root.querySelector('.hstrip')) paintBoothArt(root); },
};
})();
