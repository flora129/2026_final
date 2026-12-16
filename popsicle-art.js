// 冰棒刮刮樂的手繪美術（工具頁 tool/popsicle.html 與主題頁 draw/draw-popsicle.html 共用）
// - 冰櫃：依版面實際大小，用「帶抖動的手繪線條＋蠟筆顆粒」畫出櫃身、招牌、玻璃、層架、底座與門
// - 冰棒包裝：每支的輪廓、封口鋸齒與印的冰棒圖案都是手繪線條，形狀與角度略有不同
// 畫風與網站的開場遊樂園（loading.html）一致。
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#4b3634';

  /* ---------- 固定種子的亂數：同一支冰棒每次畫出來都一樣 ---------- */
  function rng(seed) {
    let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  /* ---------- 手繪線條工具 ---------- */
  const F = (n) => Math.round(n * 10) / 10;
  function spline(p, closed) {
    const n = p.length;
    let d = `M${F(p[0][0])} ${F(p[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p1 = p[i], p2 = p[(i + 1) % n];
      const p0 = closed ? p[(i - 1 + n) % n] : (i === 0 ? p1 : p[i - 1]);
      const p3 = closed ? p[(i + 2) % n] : (i + 2 >= n ? p2 : p[i + 2]);
      d += `C${F(p1[0] + (p2[0] - p0[0]) / 6)} ${F(p1[1] + (p2[1] - p0[1]) / 6)} ${F(p2[0] - (p3[0] - p1[0]) / 6)} ${F(p2[1] - (p3[1] - p1[1]) / 6)} ${F(p2[0])} ${F(p2[1])}`;
    }
    return closed ? d + 'Z' : d;
  }
  const jit = (pts, j, R) => pts.map(([x, y]) => [x + (R() - .5) * 2 * j, y + (R() - .5) * 2 * j]);
  function line(p, st = 12) {
    const o = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / st));
      for (let j = 0; j < k; j++) o.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
    }
    o.push(p[p.length - 1]);
    return o;
  }
  function rrect(x, y, w, h, r, st = 14) {
    r = Math.min(r, w / 2, h / 2);
    const o = [];
    const arc = (cx, cy, a0) => { for (let i = 0; i < 4; i++) { const a = a0 + i / 4 * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    const seg = (a, b) => o.push(...line([a, b], st).slice(0, -1));
    seg([x + r, y], [x + w - r, y]); arc(x + w - r, y + r, -Math.PI / 2);
    seg([x + w, y + r], [x + w, y + h - r]); arc(x + w - r, y + h - r, 0);
    seg([x + w - r, y + h], [x + r, y + h]); arc(x + r, y + h - r, Math.PI / 2);
    seg([x, y + h - r], [x, y + r]); arc(x + r, y + r, Math.PI);
    return o;
  }
  function ell(cx, cy, rx, ry, n = 14) {
    const o = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return o;
  }

  /* 蠟筆筆觸：填色＋顆粒＋主線＋一條較淡的重描線 */
  const baseCrayon = (...args) => crayon(...args);
  function crayon(pts, R, { fill = 'none', stroke = INK, sw = 3, closed = true, j = 1.2, grain = true, op = 1, extra = '', sketch = true } = {}) {
    const d1 = spline(jit(pts, j, R), closed);
    const d2 = spline(jit(pts, j * 1.7, R), closed);
    let o = '';
    if (fill !== 'none') {
      o += `<path d="${d1}" fill="${fill}" ${extra}/>`;
      if (grain) o += `<path d="${d1}" fill="url(#pop-grain)" opacity=".55"/>`;
    }
    if (stroke !== 'none') {
      o += `<path d="${d1}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (sketch) o += `<path d="${d2}" fill="none" stroke="${stroke}" stroke-width="${F(sw * .4)}" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>`;
    }
    return op < 1 ? `<g opacity="${op}">${o}</g>` : o;
  }

  /* ---------- 共用的蠟筆顆粒紋理（整頁只建一次） ---------- */
  function ensureDefs() {
    if (document.getElementById('pop-grain')) return;
    const c = document.createElement('canvas');
    c.width = c.height = 120;
    const g = c.getContext('2d');
    const R = rng(7);
    for (let k = 0; k < 900; k++) {
      g.fillStyle = `rgba(255,255,255,${(.25 + R() * .55).toFixed(2)})`;
      g.beginPath();
      g.ellipse(R() * 120, R() * 120, .5 + R() * 1.4, .4 + R() * .9, R() * 3, 0, 7);
      g.fill();
    }
    for (let k = 0; k < 220; k++) {
      g.fillStyle = `rgba(90,60,55,${(.05 + R() * .1).toFixed(2)})`;
      g.fillRect(R() * 120, R() * 120, 1 + R(), 1 + R());
    }
    const holder = document.createElementNS(NS, 'svg');
    holder.setAttribute('width', '0');
    holder.setAttribute('height', '0');
    holder.setAttribute('aria-hidden', 'true');
    holder.style.position = 'absolute';
    holder.innerHTML = `<defs><pattern id="pop-grain" width="60" height="60" patternUnits="userSpaceOnUse"><image href="${c.toDataURL()}" width="60" height="60"/></pattern></defs>`;
    document.body.prepend(holder);
  }

  /* ---------- 冰棒包裝 ---------- */
  // 封口：一條略寬的封口帶，外緣是輕微的波浪（每支略有不同）
  function crimpBand(x0, x1, yInner, h, outward, R) {
    const n = Math.max(6, Math.round((x1 - x0) / (h * .9)));
    const step = (x1 - x0) / n;
    const yOuter = yInner + (outward === 'up' ? -h : h);
    const edge = [];
    for (let k = 0; k <= n * 2; k++) {
      const x = x0 + step * k / 2;
      const bump = (k % 2 ? 1 : -1) * h * (.14 + R() * .1);
      edge.push([x, yOuter + (outward === 'up' ? bump : -bump)]);
    }
    // 外緣（左→右）＋內緣（右→左）
    return [...edge, [x1, yInner], [x0, yInner]];
  }

  function wrapperSvg(color, { full = false, seed = 1 } = {}) {
    ensureDefs();
    const R = rng(seed * 97 + (full ? 5 : 1));
    const [main, light, dark] = color;
    const W = full ? 230 : 40, H = full ? 470 : 80;
    const cr = full ? 18 : 5.5;       // 封口高度
    const ix = full ? 14 : 3;         // 左右留白
    const top = full ? 30 : 9, bottom = H - top;
    const sw = full ? 4 : 1.7, j = full ? 2.2 : .45;
    const bodyR = full ? 30 : 7;
    let o = '';
    // 封口（上、下）：先畫在袋身後面
    const bandX0 = ix - (full ? 4 : 1), bandX1 = W - ix + (full ? 4 : 1);
    o += crayon(crimpBand(bandX0, bandX1, top + (full ? 6 : 1.5), cr, 'up', R), R, { fill: light, sw: sw * .85, j: j * .5 });
    o += crayon(crimpBand(bandX0, bandX1, bottom - (full ? 6 : 1.5), cr, 'down', R), R, { fill: light, sw: sw * .85, j: j * .5 });
    // 封口上的壓痕短線
    const marks = full ? 9 : 4;
    for (let k = 1; k < marks; k++) {
      const mx = bandX0 + (bandX1 - bandX0) * k / marks;
      o += crayon([[mx, top - cr * .75], [mx, top - cr * .1]], R, { stroke: dark, sw: sw * .45, closed: false, j: j * .3, op: .6 });
      o += crayon([[mx, bottom + cr * .1], [mx, bottom + cr * .75]], R, { stroke: dark, sw: sw * .45, closed: false, j: j * .3, op: .6 });
    }
    // 袋身
    const gid = `pw-${main.slice(1)}-${full ? 'f' : 'm'}`;
    o = `<defs><linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${main}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>` + o;
    o += crayon(rrect(ix, top, W - ix * 2, bottom - top, bodyR, full ? 24 : 6), R, { fill: `url(#${gid})`, sw, j });
    // 袋子上的皺褶線
    o += crayon(line([[ix + (W - ix * 2) * .72, top + (bottom - top) * .1], [ix + (W - ix * 2) * .7, top + (bottom - top) * .9]], full ? 30 : 8), R, { stroke: dark, sw: sw * .55, closed: false, j: j * .8, op: .55 });
    // 反光
    o += crayon(rrect(ix + (full ? 18 : 4), top + (full ? 26 : 6), full ? 13 : 3.2, (bottom - top) * .5, full ? 6 : 1.6, full ? 20 : 5), R, { fill: '#fff', stroke: 'none', j: j * .5, grain: false, op: .55 });
    // 印在包裝上的白色冰棒（手繪線條）
    const s = full ? 3.3 : .62, cx = W / 2, cy = H * .46;
    const T = (pts) => pts.map(([x, y]) => [cx + x * s, cy + y * s]);
    // 冰棒外形：圓頂＋直身＋圓角底
    const dome = [];
    for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI; dome.push([Math.cos(a) * 11, -12 + Math.sin(a) * 11]); }
    const popShape = [[-11, 8], [-11, -12], ...dome.slice(1, -1), [11, -12], [11, 8], [8, 12], [-8, 12]];
    o += crayon(T(popShape), R, { fill: '#fffaf2', stroke: 'none', j: full ? 1.4 : .25, grain: false, op: .95 });
    o += crayon(T(rrect(-3, 12, 6, 12, 3, 4)), R, { fill: '#fffaf2', stroke: 'none', j: full ? 1 : .2, grain: false, op: .95 });
    o += crayon(T(line([[-10, -5], [-5, -1], [0, -5], [5, -1], [10, -5]], 3)), R, { stroke: main, sw: full ? 3 : 1.2, closed: false, j: full ? .8 : .15 });
    if (full) {
      o += `<text x="${cx}" y="${H * .75}" text-anchor="middle" font-family="Huninn,'Noto Sans TC',sans-serif" font-weight="700" font-size="28" fill="#fffaf2" stroke="${INK}" stroke-width="1.4" paint-order="stroke" letter-spacing="2">PickooL</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" aria-hidden="true" overflow="visible">${o}</svg>`;
  }

  // 冰櫃裡每支冰棒略有不同的傾斜角度
  const tiltOf = (id) => ((rng(id * 31)() - .5) * 7).toFixed(1);

  /* ---------- 冰櫃 ---------- */
  function drawFridge(scene) {
    if (!scene) return;
    ensureDefs();
    const shell = scene.querySelector('.fridge-shell');
    const sign = scene.querySelector('.fridge-top');
    const glass = scene.querySelector('.freezer-interior');
    const base = scene.querySelector('.fridge-bottom');
    if (!shell || !sign || !glass || !base) return;
    let art = scene.querySelector('.fridge-art');
    if (!art) {
      art = document.createElementNS(NS, 'svg');
      art.setAttribute('class', 'fridge-art');
      art.setAttribute('aria-hidden', 'true');
      scene.prepend(art);
    }
    const sr = scene.getBoundingClientRect();
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height }; };
    const S = box(shell), T = box(sign), G = box(glass), B = box(base);
    const W = sr.width, H = sr.height;
    art.setAttribute('viewBox', `0 0 ${F(W)} ${F(H)}`);
    art.setAttribute('width', F(W));
    art.setAttribute('height', F(H));
    const R = rng(2024);
    const mobile = W < 560;
    let o = '';
    // 冰櫃：線條抖動小一點、不加重描線，看起來比較俐落
    const crayon = (pts, Rr, opts = {}) => baseCrayon(pts, Rr, { ...opts, j: (opts.j ?? 1.2) * .4, sketch: false });

    // 打開的門（畫在櫃身後面，從右邊鉸鍊處斜斜打開）
    const doorW = Math.max(26, (W - (S.x + S.w)) - (mobile ? 4 : 14));
    const dx0 = S.x + S.w - 6, dx1 = dx0 + doorW;
    const dTop = S.y + 10, dBot = B.y + B.h - 4;
    o += crayon([...line([[dx0, dTop], [dx1, dTop + (mobile ? 10 : 22)]], 18), ...line([[dx1, dTop + (mobile ? 10 : 22)], [dx1, dBot - (mobile ? 10 : 22)]], 26), ...line([[dx1, dBot - (mobile ? 10 : 22)], [dx0, dBot]], 18), ...line([[dx0, dBot], [dx0, dTop]], 26).slice(1, -1)], R, { fill: '#b9e4dd', sw: 3.6, j: 1.4 });
    // 門把
    const hx = dx1 - Math.max(8, doorW * .18), hy = (dTop + dBot) / 2;
    o += crayon(rrect(hx - 5, hy - 60, 10, 120, 5, 16), R, { fill: '#f6a6bd', sw: 2.6, j: 1 });
    // 磁鐵
    if (!mobile) {
      const mx = dx0 + doorW * .42;
      o += crayon([[mx, dTop + 58], [mx - 10, dTop + 46], [mx - 9, dTop + 38], [mx - 3, dTop + 36], [mx, dTop + 41], [mx + 3, dTop + 36], [mx + 9, dTop + 38], [mx + 10, dTop + 46]], R, { fill: '#f07fa0', sw: 2.2, j: .6 });
      const st = [];
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 6 : 13; st.push([mx + Math.cos(a) * r, dTop + 92 + Math.sin(a) * r]); }
      o += crayon(st, R, { fill: '#ffd36e', sw: 2.2, j: .6 });
    }

    // 櫃身
    o += crayon(rrect(S.x, S.y, S.w, S.h, mobile ? 28 : 40, 22), R, { fill: '#c6ebe4', sw: 4, j: 2 });
    // 櫃身上的塗色筆觸（讓大面積有手塗的深淺）
    for (let k = 0; k < (mobile ? 18 : 34); k++) {
      const x = S.x + 14 + R() * (S.w - 28), y = S.y + 14 + R() * (S.h - 28), l = 30 + R() * 60;
      o += `<path d="M${F(x)} ${F(y)}l${F(l)} ${F(-l * .25)}" stroke="${R() < .5 ? '#b3e2da' : '#d8f3ee'}" stroke-width="${F(5 + R() * 6)}" stroke-linecap="round" opacity=".55"/>`;
    }
    // 招牌＋融化滴落
    o += crayon(rrect(T.x, T.y, T.w, T.h, 20, 20), R, { fill: '#fff4de', sw: 3.4, j: 1.6 });
    // 招牌下緣的融化滴落：沿著底邊、間隔垂下圓圓的水滴
    const y0 = T.y + T.h - 2, xL = T.x + 14, xR = T.x + T.w - 14;
    const drip = [];
    let x = xL;
    while (x < xR - 20) {
      const gap = 10 + R() * 18;
      drip.push([x, y0], [x + gap / 2, y0 + 3]);
      x += gap;
      const w = Math.min(xR - x, 14 + R() * 14), d = 8 + R() * (mobile ? 10 : 18);
      if (w < 10) break;
      for (let k = 0; k <= 6; k++) {
        const a = Math.PI - k / 6 * Math.PI;   // 半圓：左 → 底 → 右
        drip.push([x + w / 2 + Math.cos(a) * w / 2, y0 + 4 + Math.sin(a) * (d + 4) * (k === 0 || k === 6 ? 0 : 1)]);
      }
      x += w;
    }
    // 上緣切成小段，曲線在轉角才不會往外甩出去
    drip.push([xR, y0], [xR, y0 - 8], ...line([[xR, y0 - 8], [xL, y0 - 8]], 24).slice(1), [xL, y0 - 4]);
    o += crayon(drip, R, { fill: '#f6a6bd', sw: 2.6, j: .5 });
    // 招牌上的小雪花
    const flake = (cx, cy, r) => [0, 1, 2].map((k) => { const a = k * Math.PI / 3; return crayon(line([[cx - Math.cos(a) * r, cy - Math.sin(a) * r], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 6), R, { stroke: '#7cc4dc', sw: 2.2, closed: false, j: .5 }); }).join('');
    if (!mobile) o += flake(S.x + 26, S.y + 20, 8) + flake(S.x + S.w - 30, S.y + S.h - 70, 7);

    // 玻璃櫃
    o += crayon(rrect(G.x, G.y, G.w, G.h, 18, 22), R, { fill: '#eaf8fb', sw: 3.4, j: 1.6 });
    // 角落的冰晶亮點
    const sparkle = (cx, cy, r) => crayon([[cx, cy - r], [cx + r * .25, cy - r * .25], [cx + r, cy], [cx + r * .25, cy + r * .25], [cx, cy + r], [cx - r * .25, cy + r * .25], [cx - r, cy], [cx - r * .25, cy - r * .25]], R, { fill: '#fff', stroke: '#9ed6e4', sw: 1.6, j: .3, grain: false });
    o += sparkle(G.x + 22, G.y + 22, 9) + sparkle(G.x + 42, G.y + 14, 5) + sparkle(G.x + G.w - 24, G.y + G.h - 24, 8);
    // 斜斜的玻璃反光
    const shine = (fx, wdt) => crayon(line([[G.x + G.w * fx, G.y + 14], [G.x + G.w * fx - G.h * .45, G.y + G.h - 14]], 30), R, { stroke: '#fff', sw: wdt, closed: false, j: 1.5, op: .7 });
    o += shine(.32, mobile ? 10 : 16) + shine(.38, mobile ? 4 : 6);
    // 層架
    scene.querySelectorAll('.shelf-row').forEach((row) => {
      const r = box(row), y = r.y + r.h - 7;
      o += crayon(rrect(r.x + 2, y - 4, r.w - 4, 9, 4, 24), R, { fill: '#fff', sw: 2.4, j: .9 });
    });

    // 底座：散熱格＋小腳
    o += crayon(rrect(B.x + 22, B.y + B.h - 2, 34, 18, 8, 10), R, { fill: '#f6a6bd', sw: 3, j: 1 });
    o += crayon(rrect(B.x + B.w - 56, B.y + B.h - 2, 34, 18, 8, 10), R, { fill: '#f6a6bd', sw: 3, j: 1 });
    o += crayon(rrect(B.x, B.y, B.w, B.h, 12, 18), R, { fill: '#a9dbd3', sw: 3.4, j: 1.4 });
    for (let vx = B.x + 26; vx < B.x + B.w - 24; vx += mobile ? 16 : 22) {
      o += crayon(line([[vx, B.y + 8], [vx + 2, B.y + B.h - 8]], 10), R, { stroke: INK, sw: 2, closed: false, j: .6, op: .55 });
    }

    art.innerHTML = o;
  }

  function watchFridge(scene) {
    if (!scene) return;
    let raf = 0;
    const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => drawFridge(scene)); };
    if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(scene);
    window.addEventListener('resize', redraw);
    document.fonts?.ready.then(redraw);
    redraw();
  }

  window.PickooLPopsicleArt = { wrapperSvg, tiltOf, drawFridge, watchFridge };
})();
