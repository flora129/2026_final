// PickooL 網站 footer（接在工具介紹頁的最後一個工具後面）
// - 背景和首頁一樣（斜格紋），軌道、支柱、山丘、山洞都用首頁雲霄飛車的藍灰色系
// - 七個小夥伴坐著紅色雲霄飛車開進右邊有表情的山洞，幾秒後從畫面最左邊重新出現，一直循環
// - 可以點：小夥伴（跳一下說話）、山洞（眨眼＋加速）、氣球（戳破）、雲（下雨／掉星星）、
//   熱氣球（噴火上升、丟降落傘禮物）、跑馬燈（抽今天的工具）、天空（放煙火）
// - 網站資訊（學校、課程、組員）在上方跑馬燈捲動
// - 白天／夜晚跟著網站主題（html.is-night）切換
(() => {
  'use strict';

  const footer = document.getElementById('siteFooter');
  const scene = document.getElementById('footerScene');
  if (!footer || !scene) return;
  /* 效能：場景拆成五層。不會動的地面／軌道／山洞先畫成點陣圖（canvas），
     會動但外形不變的車廂、氣球、熱氣球、雲也先畫成小圖片，每一幀只移動圖片，
     不用重算蠟筆紋理和濾鏡（Safari 原本每秒只有十幾張）。 */
  const $id = (id) => document.getElementById(id);
  const sky = $id('ftSky'), backCv = $id('ftBack'), mid = $id('ftMid'), frontCv = $id('ftFront'), top = $id('ftTop');
  const svg = top;                      // 量路徑長度、換算點擊位置用
  const SVGS = [sky, mid, top];

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#34506f';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNight = () => document.documentElement.classList.contains('is-night');

  /* ---------- 手繪線條工具（與 loading.html 相同的畫法） ---------- */
  function rng(seed) {
    let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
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
  function line(p, st = 14) {
    const o = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / st));
      for (let j = 0; j < k; j++) o.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
    }
    o.push(p[p.length - 1]);
    return o;
  }
  const poly = (p, st) => line([...p, p[0]], st).slice(0, -1);
  function ell(cx, cy, rx, ry, n) {
    n = n || Math.max(12, Math.round((rx + ry) / 5));
    const o = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return o;
  }
  function rrect(x, y, w, h, r, st = 16) {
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
  let R = rng(1);
  const jit = (pts, j) => pts.map(([x, y]) => [x + (R() - .5) * 2 * j, y + (R() - .5) * 2 * j]);
  function crayon(pts, { fill = 'none', stroke = INK, sw = 4, closed = true, j = 1.4, grain = true, op = 1 } = {}) {
    const d1 = spline(jit(pts, j), closed);
    const d2 = spline(jit(pts, j * 1.7), closed);
    let o = '';
    if (fill !== 'none') {
      o += `<path d="${d1}" fill="${fill}"/>`;
      if (grain) o += `<path d="${d1}" fill="url(#ft-grain)" opacity=".5"/>`;
    }
    if (stroke !== 'none') {
      o += `<path d="${d1}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${d2}" fill="none" stroke="${stroke}" stroke-width="${F(sw * .4)}" stroke-linecap="round" stroke-linejoin="round" opacity=".4"/>`;
    }
    return op < 1 ? `<g opacity="${op}">${o}</g>` : o;
  }

  function grainUrl() {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const g = c.getContext('2d');
    const r = rng(11);
    for (let k = 0; k < 1300; k++) {
      g.fillStyle = `rgba(255,252,244,${(.3 + r() * .5).toFixed(2)})`;
      g.beginPath();
      g.ellipse(r() * 160, r() * 160, .5 + r() * 1.6, .4 + r(), r() * 3, 0, 7);
      g.fill();
    }
    for (let k = 0; k < 300; k++) {
      g.fillStyle = `rgba(110,70,60,${(.04 + r() * .1).toFixed(2)})`;
      g.fillRect(r() * 160, r() * 160, 1 + r(), 1 + r());
    }
    return c.toDataURL();
  }
  const GRAIN = grainUrl();

  /* ---------- 版面（1920×1080 設計座標） ---------- */
  const W = 1920, H = 1080;
  // 軌道：左邊平地出發 → 爬上中間的大坡 → 衝下來 → 開進右邊的山洞
  const TRACK = [[-560, 930], [-240, 934], [80, 930], [360, 926], [560, 906], [700, 846], [820, 730], [930, 646], [1040, 616], [1140, 640], [1240, 740], [1330, 864], [1430, 930], [1540, 942], [1660, 942], [1820, 942]];
  const TUNNEL = { x0: 1410, x1: 1960, top: 540, base: 1070 };
  const MOUTH = { x0: 1452, x1: 1712, top: 772, base: 1070 };
  const MOUTH_CLIP_X = 1548;       // 車廂開過這裡就消失在山洞裡
  const ANIMALS = ['fox', 'cat', 'bear', 'penguin', 'pink', 'rabbit', 'white'];
  const CAR_GAP = 124;
  // 網站資訊放在跑馬燈上捲動
  const MARQUEE_TEXT = '國立臺北教育大學 ✦ 數位科技設計學系二甲 ✦ 前端工程設計 ✦ 指導教授：俞齊山教授 ✦ 組員：111419023 曾羽妏、111419026 高佳愉 ✦ © 2026 PickooL ✦ ';
  // 天空裡的東西用「可見範圍的比例」擺放（fx：左→右，fy：跑馬燈下方 → 地面上方）
  const CLOUDS = [
    { n: 1, fx: .40, fy: .12, w: 520, h: 156 },
    { n: 3, fx: .80, fy: .22, w: 480, h: 129 },
    { n: 4, fx: .62, fy: .66, w: 270, h: 90 },
  ];
  const BALLOONS = [[.38, .62, '#ff9bb0', '#e57a95'], [.60, .2, '#ffe27a', '#e8c24f'], [.73, .58, '#9fd8ff', '#6fb6e0'], [.50, .9, '#c9b6f5', '#9c88d8']];
  // 熱氣球：大的紅格子、小的藍色
  const AIRS = [
    { fx: .17, fy: .55, s: 1, env: '#c8434b', band: '#f6c7ca', edge: '#8f2a31', check: true },
    { fx: .49, fy: .16, s: .55, env: '#7f9bb8', band: '#e2f2fb', edge: '#58779a', check: false },
  ];
  // 依畫面比例算出的版面（fitScene 會更新）
  let LAY = { lx: 192, ty: 0, vw: 1728, portrait: false };
  const K = () => (LAY.portrait ? 1.5 : 1);   // 直式天空很高，天上的東西放大一點
  const SX = (f) => LAY.lx + f * LAY.vw;
  const SY = (f) => LAY.ty + 200 + (LAY.portrait ? 120 : 0) + f * (560 - LAY.ty - 200 - (LAY.portrait ? 120 : 0));
  const marqueeBox = () => LAY.portrait
    ? { x: LAY.lx + 30, y: LAY.ty + 60, w: LAY.vw - 60, h: 170, font: 60, logo: 0 }
    : { x: LAY.lx + 90, y: LAY.ty + 34, w: Math.min(1820, W - 70) - LAY.lx - 90, h: 132, font: 46, logo: 250 };
  const SAYINGS = ['呀呼～！', '好好玩！', '再一圈！', '嗚哇～', '衝呀！', '抓緊囉！', '嘿嘿～', '好快！'];

  // 和首頁雲霄飛車一樣的藍灰色系
  const palette = () => isNight()
    ? { rail: '#a9c3dc', railEdge: '#7f9dbd', post: '#7f9dbd', postHi: '#a9c3dc', ground: '#55748f', groundHi: '#7b9ab6',
        tunnel: '#4f6b8c', tunnelHi: '#6a87a8', tunnelEdge: '#3a5373', mouth: '#0b1120', face: '#e7f0fa', board: '#55748f', boardEdge: '#3a5373', screen: '#101a2e' }
    : { rail: '#9db6cf', railEdge: '#7391b2', post: '#6483a4', postHi: '#7f9bb8', ground: '#6483a4', groundHi: '#9fb7cc',
        tunnel: '#7f9bb8', tunnelHi: '#9db6cf', tunnelEdge: '#58779a', mouth: '#2a3a55', face: '#2a3a55', board: '#9db6cf', boardEdge: '#58779a', screen: '#2a3a55' };
  const LIGHTS = ['#ffd36e', '#ff9fc0', '#9fe0ff', '#c8ffb0', '#fff3b0'];

  /* 首頁風格的軌道帶：外框＋淺色軌面＋一格一格的枕木 */
  function railBand(d, P, w = 24) {
    return `<path d="${d}" fill="none" stroke="${P.railEdge}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="${P.rail}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="url(#ft-grain)" stroke-width="${w}" stroke-linecap="round" opacity=".55"/>`;
  }
  function railTies(pathEl, len, P, w = 24, from = 0, maxX = Infinity, minX = -Infinity) {
    let o = '';
    for (let s = from; s < len; s += 22) {
      const q = pathEl.getPointAtLength(s), q2 = pathEl.getPointAtLength(Math.min(len, s + 1));
      if (q.x < minX || q.x > maxX) continue;
      const a = Math.atan2(q2.y - q.y, q2.x - q.x), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2;
      o += `<path d="M${F(q.x - nx)} ${F(q.y - ny)}L${F(q.x + nx)} ${F(q.y + ny)}" stroke="${P.railEdge}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>`;
    }
    return o;
  }
  function railLights(pathEl, len, step, from = 0, maxX = Infinity) {
    let o = '';
    for (let s = from, i = 0; s < len; s += step, i++) {
      const q = pathEl.getPointAtLength(s);
      if (q.x < -30 || q.x > maxX) continue;
      const c = LIGHTS[i % LIGHTS.length];
      o += `<circle cx="${F(q.x)}" cy="${F(q.y - 13)}" r="9" fill="${c}" opacity=".25"/><circle class="ft-bulb ${i % 2 ? 'b' : 'a'}" cx="${F(q.x)}" cy="${F(q.y - 13)}" r="4.2" fill="${c}"/>`;
    }
    return o;
  }

  /* ---------- 地面（首頁那種藍灰色小山丘，邊緣毛毛的） ---------- */
  const groundY = (x) => 912 - Math.sin(Math.max(0, Math.min(1, (x + 80) / 2080)) * Math.PI) * 34;
  function drawGround(P) {
    R = rng(isNight() ? 61 : 51);
    const top = [];
    for (let x = -80; x <= 2000; x += 40) top.push([x, groundY(x)]);
    let o = crayon([...top, [2000, H + 80], [-80, H + 80]], { fill: P.ground, stroke: 'none', j: 3 });
    // 毛毛的草邊
    for (let x = -80; x <= 2000; x += 7) {
      const y = groundY(x) + 4, h = 8 + R() * 14, lean = (R() - .5) * 8;
      o += `<path d="M${F(x)} ${F(y + 6)}l${F(lean)} ${F(-h)}" stroke="${P.ground}" stroke-width="${F(3 + R() * 3)}" stroke-linecap="round"/>`;
    }
    // 中間淺色的圓丘
    const inner = [];
    for (let k = 0; k <= 30; k++) { const a = Math.PI + k / 30 * Math.PI; inner.push([860 + Math.cos(a) * 760, 1095 + Math.sin(a) * 92]); }
    o += crayon(inner, { fill: P.groundHi, stroke: 'none', j: 3 });
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = 960 + R() * 120, l = 30 + R() * 70;
      o += `<path d="M${F(x)} ${F(y)}l${F(l)} ${F(-l * .08)}" stroke="${R() < .5 ? P.groundHi : P.ground}" stroke-width="${F(4 + R() * 5)}" stroke-linecap="round" opacity=".35"/>`;
    }
    return o;
  }

  /* ---------- 山洞（首頁配色的圓頂山洞＋軌道帶做的洞口框＋表情） ---------- */
  const arch = (x0, x1, top, base, st) => {
    const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, ry = Math.min(rx * 1.05, base - top);
    const pts = [[x0, base]];
    pts.push(...line([[x0, base], [x0, top + ry]], st).slice(1));
    for (let k = 1; k < 20; k++) { const a = Math.PI + k / 20 * Math.PI; pts.push([cx + Math.cos(a) * rx, top + ry + Math.sin(a) * ry]); }
    pts.push(...line([[x1, top + ry], [x1, base]], st));
    return pts;
  };
  function drawTunnel(P) {
    R = rng(isNight() ? 501 : 401);
    const T = TUNNEL, Mo = MOUTH;
    const body = arch(T.x0, T.x1, T.top, T.base, 30);
    const mouth = arch(Mo.x0, Mo.x1, Mo.top, Mo.base, 24);
    const d1 = spline(jit(body, 1.6), true), d2 = spline(jit([...mouth].reverse(), 1), true);
    let back = `<path d="${d2}" fill="${P.mouth}"/><path d="${d2}" fill="url(#ft-mouth)"/>`;
    let front = `<path d="${d1} ${d2}" fill="${P.tunnel}" fill-rule="evenodd"/><path d="${d1} ${d2}" fill="url(#ft-grain)" opacity=".5" fill-rule="evenodd"/>`;
    // 塗色筆觸
    for (let i = 0; i < 30; i++) {
      const x = T.x0 + 30 + R() * (T.x1 - T.x0 - 60), y = T.top + 70 + R() * (T.base - T.top - 110), l = 40 + R() * 80;
      if (x > Mo.x0 - 30 && x < Mo.x1 + 30 && y > Mo.top - 30) continue;
      front += `<path d="M${F(x)} ${F(y)}l${F(l)} ${F(-l * .22)}" stroke="${R() < .55 ? P.tunnelHi : P.tunnelEdge}" stroke-width="${F(6 + R() * 8)}" stroke-linecap="round" opacity=".4"/>`;
    }
    front += crayon(body, { stroke: P.tunnelEdge, sw: 5, j: 1.4 });
    // 洞口外框＝一段彎起來的軌道帶（和雲霄飛車同款）
    const rim = arch(Mo.x0 - 16, Mo.x1 + 16, Mo.top - 16, Mo.base + 10, 20);
    const rimD = spline(rim, false);
    front += railBand(rimD, P, 22);
    const tmp = document.createElementNS(NS, 'path');
    tmp.setAttribute('d', rimD);
    svg.appendChild(tmp);
    const rl = tmp.getTotalLength();
    front += railTies(tmp, rl, P, 22, 8);
    if (isNight()) front += railLights(tmp, rl, 40, 20);
    tmp.remove();
    // 表情（照草圖：一雙眼睛＋腮紅），點山洞會眨眼；眼睛和旗子會動，放在最上層
    const ex = [1640, 1800], ey = 668;
    let face = '';
    face += `<g id="ft-eyes-open">${ex.map((x) => crayon(ell(x, ey, 13, 20, 14), { fill: P.face, stroke: 'none', j: .8, grain: false }) + `<circle cx="${x + 4}" cy="${ey - 7}" r="4.5" fill="${isNight() ? '#4f6b8c' : '#fff'}"/>`).join('')}</g>`;
    face += `<g id="ft-eyes-shut" visibility="hidden" fill="none" stroke="${P.face}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M${ex[0] - 14} ${ey - 13}L${ex[0] + 12} ${ey}L${ex[0] - 14} ${ey + 13}"/><path d="M${ex[1] + 14} ${ey - 13}L${ex[1] - 12} ${ey}L${ex[1] + 14} ${ey + 13}"/></g>`;
    front += `<ellipse cx="1598" cy="712" rx="24" ry="12" fill="#ff9fb4" opacity=".75"/><ellipse cx="1846" cy="712" rx="24" ry="12" fill="#ff9fb4" opacity=".75"/>`;
    // 山頂插一面紅格子旗（和首頁的紅格子提袋同款）
    const fx = 1700, ft = T.top + 4;
    face += crayon(line([[fx, ft], [fx, ft - 104]], 12), { stroke: P.tunnelEdge, sw: 5, closed: false });
    face += `<g id="ft-flag">` + crayon(poly([[fx, ft - 104], [fx + 84, ft - 82], [fx, ft - 58]], 10), { fill: '#c8434b', stroke: '#8f2a31', sw: 3.6, j: .8, grain: false })
      + `<path d="M${fx} ${ft - 104}L${fx + 84} ${ft - 82}L${fx} ${ft - 58}Z" fill="url(#ft-check)" opacity=".85"/></g>`;
    return { back, front, face, hit: `${d1} ${d2}` };
  }

  /* ---------- 軌道＋支柱 ---------- */
  let trackPath = null, trackLen = 0, TRACK_PTS = [];
  function ptAt(s) {
    const f = Math.max(0, Math.min(trackLen, s)) / 2, i = Math.floor(f), t = f - i, n = TRACK_PTS.length / 2 - 1;
    const a = Math.min(i, n) * 2, b = Math.min(i + 1, n) * 2;
    return { x: TRACK_PTS[a] + (TRACK_PTS[b] - TRACK_PTS[a]) * t, y: TRACK_PTS[a + 1] + (TRACK_PTS[b + 1] - TRACK_PTS[a + 1]) * t };
  }
  function drawTrack(P) {
    R = rng(909);
    const d = spline(TRACK, false);
    trackPath = document.createElementNS(NS, 'path');
    trackPath.setAttribute('d', d);
    trackPath.setAttribute('fill', 'none');
    trackPath.setAttribute('stroke', 'none');
    svg.appendChild(trackPath);
    trackLen = trackPath.getTotalLength();
    // 事先把軌道每 2 單位的位置記下來；每一幀直接查表（getPointAtLength 每次都要重算整條路徑，很慢）
    TRACK_PTS = [];
    for (let s = 0; s <= trackLen + 2; s += 2) { const q = trackPath.getPointAtLength(Math.min(s, trackLen)); TRACK_PTS.push(q.x, q.y); }
    let posts = '';
    for (let s = 40; s < trackLen; s += 118) {
      const q = trackPath.getPointAtLength(s);
      if (q.x < -30 || q.x > MOUTH.x0 - 20) continue;
      const gy = groundY(q.x) + 20;
      if (gy - q.y < 30) continue;
      posts += crayon(poly([[q.x - 9, q.y], [q.x + 9, q.y], [q.x + 9, gy], [q.x - 9, gy]], 24), { fill: P.post, stroke: 'none', j: .8 });
      posts += `<path d="M${F(q.x - 4)} ${F(q.y + 8)}V${F(gy - 6)}" stroke="${P.postHi}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    }
    let rail = railBand(d, P) + railTies(trackPath, trackLen, P, 24, 0, MOUTH.x1, -40);
    if (isNight()) rail += railLights(trackPath, trackLen, 38, 10, MOUTH.x0 + 10);
    return { posts, rail };
  }

  /* ---------- 跑馬燈看板（左邊是 PickooL logo，右邊螢幕捲動網站資訊） ---------- */
  function drawMarquee(P) {
    R = rng(321);
    const M = marqueeBox();
    const legs = [M.x + M.w * .14, M.x + M.w * .86];
    let o = legs.map((x) => crayon(line([[x, M.y + M.h], [x, M.y + M.h + 40]], 10), { stroke: P.boardEdge, sw: 8, closed: false })).join('');
    o += crayon(rrect(M.x, M.y, M.w, M.h, 26, 24), { fill: P.board, stroke: P.boardEdge, sw: 5, j: 1.2 });
    const sx = M.x + 24 + (M.logo ? M.logo + 10 : 0);
    let logo = '';
    if (M.logo) {
      o += crayon(rrect(M.x + 22, M.y + 22, M.logo, M.h - 44, 14, 20), { fill: '#fffdf6', stroke: '#fff', sw: 3, j: .8 });
      const lh = M.h - 56, lw = Math.min(M.logo - 20, lh * 467 / 199);
      // logo 是外部圖片，不能放進預先畫好的點陣圖，改放在會動的那一層
      logo = `<image class="ft-hit" data-hit="home" href="images/pickme-logo.webp" x="${F(M.x + 22 + (M.logo - lw) / 2)}" y="${F(M.y + 28)}" width="${F(lw)}" height="${F(lh)}"/>`;
    }
    o += crayon(rrect(sx, M.y + 22, M.x + M.w - 22 - sx, M.h - 44, 12, 20), { fill: P.screen, stroke: '#fff', sw: 3, j: .8, grain: false });
    let bulbs = '';
    const per = [];
    for (let x = M.x + 22; x <= M.x + M.w - 22; x += 32) per.push([x, M.y + 11], [x, M.y + M.h - 11]);
    for (let y = M.y + 38; y <= M.y + M.h - 38; y += 30) per.push([M.x + 10, y], [M.x + M.w - 10, y]);
    per.forEach(([x, y], i) => { bulbs += `<circle class="ft-bulb ${i % 2 ? 'b' : 'a'}" cx="${F(x)}" cy="${F(y)}" r="6" fill="#ffe27a" stroke="${P.boardEdge}" stroke-width="1.6"/>`; });
    return { o, bulbs: logo + bulbs, clip: [sx + 4, M.y + 26, M.x + M.w - 26 - sx - 4, M.h - 52], tx: sx + 14, ty: M.y + M.h / 2 + M.font * .36, font: M.font };
  }

  /* ---------- 熱氣球（點一下噴火往上飛，還會丟下降落傘小禮物） ---------- */
  function airSvg(i) {
    R = rng(600 + i);
    const A = AIRS[i];
    const env = [];
    for (let k = 0; k <= 20; k++) { const a = (150 + k / 20 * 240) * Math.PI / 180; env.push([Math.cos(a) * 110, Math.sin(a) * 118]); }
    env.push([70, 104], [40, 150], [-40, 150], [-70, 104]);
    const d = spline(jit(env, 1.2), true);
    const flame = `<g class="ft-air-flame" transform="translate(0 174)"><path d="M0 -26C12 -8 10 6 0 10C-10 6 -12 -8 0 -26Z" fill="#ffb347"/><path d="M0 -14C6 -4 5 4 0 6C-5 4 -6 -4 0 -14Z" fill="#fff3b0"/></g>`;
    let o = `<path d="M-38 150L-26 198M38 150L26 198M-12 152L-8 198M12 152L8 198" stroke="#7a5532" stroke-width="3" stroke-linecap="round"/>`;
    o += crayon(rrect(-32, 196, 64, 44, 8, 10), { fill: '#c99a62', stroke: '#7a5532', sw: 4, j: .8 });
    o += `<path d="M-26 210H26M-26 224H26M-14 198V238M2 198V238M18 198V238" stroke="#9a7044" stroke-width="2.4" opacity=".7"/>`;
    o += crayon(rrect(-36, 190, 72, 12, 5, 10), { fill: '#a8794a', stroke: '#7a5532', sw: 3.4, j: .6, grain: false });
    o += `<clipPath id="ft-air-clip${i}"><path d="${d}"/></clipPath>`;
    o += `<path d="${d}" fill="${A.env}"/><g clip-path="url(#ft-air-clip${i})">`
      + `<ellipse cx="0" cy="10" rx="64" ry="190" fill="${A.band}"/><ellipse cx="0" cy="10" rx="24" ry="190" fill="${A.env}"/>`
      + (A.check ? `<rect x="-120" y="52" width="240" height="26" fill="#fffdf6"/><rect x="-120" y="52" width="240" height="26" fill="url(#ft-check-r)"/>` : `<rect x="-120" y="54" width="240" height="20" fill="#ffd36e"/>`)
      + `<path d="${d}" fill="url(#ft-grain)" opacity=".5"/><ellipse cx="-50" cy="-56" rx="16" ry="34" fill="#fff" opacity=".35" transform="rotate(24 -50 -56)"/></g>`;
    o += crayon(env, { stroke: A.edge, sw: 5, j: 1 });
    return `<g class="spr" data-k="${A.s}">${o}</g>${flame}<rect x="-120" y="-130" width="240" height="380" fill="transparent"/>`;
  }

  /* ---------- 會動的物件 ---------- */
  // 和首頁一樣的紅色雲霄飛車車廂，側面有紅白格子
  function carSvg(i) {
    R = rng(1000 + i);
    const back = crayon(rrect(-42, -64, 22, 54, 9, 10), { fill: '#c8434b', stroke: '#8f2a31', sw: 4, j: .9 });
    const front = crayon(rrect(-48, -42, 96, 40, 13, 12), { fill: '#c8434b', stroke: '#8f2a31', sw: 4.5, j: 1 })
      + `<rect x="-40" y="-33" width="80" height="16" rx="3" fill="url(#ft-check)" opacity=".9"/>`
      + crayon(ell(-26, 0, 10, 10, 12), { fill: '#34506f', stroke: '#22344d', sw: 3.6, j: .6, grain: false }) + `<circle cx="-26" cy="0" r="3.5" fill="#cfdbe8"/>`
      + crayon(ell(26, 0, 10, 10, 12), { fill: '#34506f', stroke: '#22344d', sw: 3.6, j: .6, grain: false }) + `<circle cx="26" cy="0" r="3.5" fill="#cfdbe8"/>`;
    return { back, front };
  }
  function balloonSvg(i) {
    R = rng(700 + i);
    const [, , c, d] = BALLOONS[i];
    return `<g class="spr"><path d="M0 34q-8 22 3 42t-3 36" fill="none" stroke="#7f9bb8" stroke-width="2.5"/>` + crayon(ell(0, 0, 30, 36, 16), { fill: c, stroke: d, sw: 4.5, j: 1 }) + crayon(poly([[-6, 34], [6, 34], [0, 42]], 4), { fill: d, stroke: d, sw: 2 }) + `<ellipse cx="-10" cy="-13" rx="6" ry="11" fill="#fff" opacity=".6"/></g>`
      + `<rect x="-40" y="-44" width="80" height="160" fill="transparent"/>`;
  }
  const FW_COLORS = [['#ffd36e', '#fff3b0'], ['#ff9fc0', '#ffd6e4'], ['#9fd8ff', '#e0f4ff'], ['#c8b4ff', '#efe6ff']];
  function fireworkSvg(i) {
    const [a, b] = FW_COLORS[i % FW_COLORS.length];
    let o = '';
    for (let k = 0; k < 16; k++) {
      const ang = k / 16 * Math.PI * 2;
      o += `<path d="M${F(Math.cos(ang) * 22)} ${F(Math.sin(ang) * 22)}L${F(Math.cos(ang) * 58)} ${F(Math.sin(ang) * 58)}" stroke="${a}" stroke-width="6" stroke-linecap="round"/><circle cx="${F(Math.cos(ang + .2) * 70)}" cy="${F(Math.sin(ang + .2) * 70)}" r="4" fill="${b}"/>`;
    }
    return o + `<circle r="8" fill="${b}"/>`;
  }

  /* ---------- 組合 ---------- */
  let els = {}, DEFS = '';
  let backMarkup = '', frontMarkup = '';
  function build() {
    const P = palette();
    const mq = drawMarquee(P);
    DEFS = `<defs>
      <pattern id="ft-grain" width="120" height="120" patternUnits="userSpaceOnUse"><image href="${GRAIN}" width="120" height="120"/></pattern>
      <pattern id="ft-check" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#f6c7ca"/><rect x="8" y="8" width="8" height="8" fill="#f6c7ca"/></pattern>
      <pattern id="ft-check-r" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#c8434b"/><rect x="13" y="13" width="13" height="13" fill="#c8434b"/></pattern>
      <linearGradient id="ft-mouth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient>
    </defs>`;
    // 1) 天空：雲、煙火、氣球、熱氣球
    sky.innerHTML = `${DEFS}
    <g id="ft-clouds">${CLOUDS.map((c, i) => `<g id="ft-cloud${i}" class="ft-hit" data-hit="cloud" data-i="${i}"><image class="ft-cloud-img" x="${-c.w / 2}" y="${-c.h / 2}" width="${c.w}" height="${c.h}"/></g>`).join('')}</g>
    <g id="ft-fireworks">${[0, 1, 2, 3].map((i) => `<g id="ft-fw${i}" opacity="0">${fireworkSvg(i)}</g>`).join('')}</g>
    <g id="ft-balloons">${BALLOONS.map((_, i) => `<g id="ft-bal${i}" class="ft-hit" data-hit="balloon" data-i="${i}">${balloonSvg(i)}</g>`).join('')}</g>
    <g id="ft-airs">${AIRS.map((_, i) => `<g id="ft-air${i}" class="ft-hit" data-hit="air" data-i="${i}">${airSvg(i)}</g>`).join('')}</g>`;
    // 3) 跑馬燈文字＋燈泡、小火車
    mid.innerHTML = `<defs><clipPath id="ft-mq-clip"><rect x="${F(mq.clip[0])}" y="${F(mq.clip[1])}" width="${F(mq.clip[2])}" height="${F(mq.clip[3])}"/></clipPath>
      <clipPath id="ft-train-clip"><rect x="-1000" y="-2000" width="${1000 + MOUTH_CLIP_X}" height="${H + 4000}"/></clipPath></defs>
    <g id="ft-marquee" class="ft-hit" data-hit="marquee"><rect x="${F(marqueeBox().x)}" y="${F(marqueeBox().y)}" width="${F(marqueeBox().w)}" height="${F(marqueeBox().h)}" fill="transparent"/>
      ${mq.bulbs}
      <g clip-path="url(#ft-mq-clip)"><text id="ft-mq-text" x="${F(mq.tx)}" y="${F(mq.ty)}" font-family="Huninn,'Noto Sans TC',sans-serif" font-weight="700" font-size="${mq.font}" fill="#ffe9a8" letter-spacing="3"></text></g>
    </g>
    <g id="ft-train" clip-path="url(#ft-train-clip)">${ANIMALS.map((a, i) => { const c = carSvg(i); return `<g id="ft-car${i}" class="ft-hit" data-hit="car" data-i="${i}"><g class="ft-ride"><g class="spr">${c.back}</g><image href="images/partners/${a}.webp" x="-44" y="-122" width="88" height="106" preserveAspectRatio="xMidYMax meet"/><g class="spr">${c.front}</g></g></g>`; }).join('')}</g>`;
    // 5) 最上層：山洞的眼睛和旗子、點山洞的範圍、點擊特效
    top.innerHTML = `${DEFS}<g id="ft-face"></g><path id="ft-tunnel-hit" class="ft-hit" data-hit="tunnel" fill="transparent" fill-rule="evenodd"/><g id="ft-fx" pointer-events="none"></g>`;
    const tunnel = drawTunnel(P);
    const track = drawTrack(P);
    $id('ft-face').innerHTML = tunnel.face;
    $id('ft-tunnel-hit').setAttribute('d', tunnel.hit);
    // 2) 和 4) 不會動的部分：畫成點陣圖
    backMarkup = drawGround(P) + track.posts + tunnel.back + track.rail + mq.o;
    frontMarkup = tunnel.front;
    els = {
      cars: ANIMALS.map((_, i) => $id(`ft-car${i}`)),
      rides: ANIMALS.map((_, i) => $id(`ft-car${i}`).firstElementChild),
      balloons: BALLOONS.map((_, i) => $id(`ft-bal${i}`)),
      clouds: CLOUDS.map((_, i) => $id(`ft-cloud${i}`)),
      airs: AIRS.map((_, i) => $id(`ft-air${i}`)),
      flames: AIRS.map((_, i) => $id(`ft-air${i}`).querySelector('.ft-air-flame')),
      fireworks: [0, 1, 2, 3].map((i) => $id(`ft-fw${i}`)),
      mq: $id('ft-mq-text'),
      marquee: $id('ft-marquee'),
      face: $id('ft-face'),
      eyesOpen: $id('ft-eyes-open'),
      eyesShut: $id('ft-eyes-shut'),
      flag: $id('ft-flag'),
      fx: $id('ft-fx'),
    };
    setMarquee(mqText);
    fx.length = 0;
    const p = bakeAll();
    if (!firstBake) firstBake = p;
  }

  /* ---------- 預先畫成點陣圖 ---------- */
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const svgUrl = (markup) => URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  async function loadImg(src) { const img = new Image(); img.src = src; await img.decode(); return img; }
  let bakeSeq = 0;
  async function bakeLayer(cv, markup, seq) {
    const w = Math.round(scene.clientWidth * dpr()), h = Math.round(scene.clientHeight * dpr());
    if (!w || !h) return;
    const url = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${top.getAttribute('viewBox')}" preserveAspectRatio="${top.getAttribute('preserveAspectRatio')}">${DEFS}${markup}</svg>`);
    try {
      const img = await loadImg(url);
      if (seq !== bakeSeq) return;
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
    } catch (e) { console.warn('[footer] 圖層繪製失敗', e); } finally { URL.revokeObjectURL(url); }
  }
  // 一個 <g class="spr"> 換成一張圖片（位置大小不變）
  async function bakeSprite(g, k, seq) {
    if (!g.isConnected || !g.firstElementChild) return;
    // 第一次記下原本的向量圖與範圍；視窗變大時用原圖重新畫成更清楚的圖片
    if (!g._src) {
      const b = g.getBBox(), pad = 8;
      g._src = g.innerHTML;
      g._box = [b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2];
    }
    const [x, y, w, h] = g._box;
    const pw = Math.ceil(w * k), ph = Math.ceil(h * k);
    const url = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${F(x)} ${F(y)} ${F(w)} ${F(h)}">${DEFS}${g._src}</svg>`);
    try {
      const img = await loadImg(url);
      if (seq !== bakeSeq || !g.isConnected) return;
      const c = document.createElement('canvas');
      c.width = pw; c.height = ph;
      c.getContext('2d').drawImage(img, 0, 0, pw, ph);
      g.innerHTML = `<image href="${c.toDataURL()}" x="${F(x)}" y="${F(y)}" width="${F(w)}" height="${F(h)}"/>`;
    } catch (e) { /* 留著原本的向量圖 */ } finally { URL.revokeObjectURL(url); }
  }
  // 雲：用 canvas 畫陰影（夜晚再調暗），取代很耗效能的 SVG 濾鏡
  const cloudCache = {};
  async function cloudSrc(n, night) {
    const key = `${n}-${night}`;
    if (cloudCache[key]) return cloudCache[key];
    const img = await loadImg(`images/footer/cloud-${n}.webp`);
    const iw = img.naturalWidth, ih = img.naturalHeight, pad = Math.round(iw * .05), drop = Math.round(iw * .025);
    const tint = document.createElement('canvas');
    tint.width = iw; tint.height = ih;
    const t = tint.getContext('2d');
    t.drawImage(img, 0, 0);
    if (night) { t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(0,0,0,.55)'; t.fillRect(0, 0, iw, ih); }
    const c = document.createElement('canvas');
    c.width = iw + pad * 2; c.height = ih + pad * 2 + drop;
    const g = c.getContext('2d');
    g.shadowColor = night ? 'rgba(3,8,24,.58)' : 'rgba(37,111,134,.58)';
    g.shadowBlur = Math.round(iw * .02); g.shadowOffsetY = drop;
    g.drawImage(tint, pad, pad);
    return (cloudCache[key] = { src: c.toDataURL(), pad: pad / iw, extraH: (pad * 2 + drop) / ih });
  }
  let firstBake = null;
  async function bakeAll() {
    const seq = ++bakeSeq;
    const ctm = sky.getScreenCTM();
    const px = (ctm ? Math.abs(ctm.a) : 1) * dpr();
    const night = isNight();
    await Promise.all([
      bakeLayer(backCv, backMarkup, seq),
      bakeLayer(frontCv, frontMarkup, seq),
      ...[...sky.querySelectorAll('.spr'), ...mid.querySelectorAll('.spr')].map((g) => bakeSprite(g, Math.min(3, px * (+(g.dataset.k || 1)) * K()), seq)),
      ...CLOUDS.map(async (c, i) => {
        try {
          const r = await cloudSrc(c.n, night);
          if (seq !== bakeSeq) return;
          const im = els.clouds[i].firstElementChild, w = c.w * (1 + r.pad * 2), h = c.h * (1 + r.extraH);
          im.setAttribute('href', r.src);
          im.setAttribute('x', F(-w / 2)); im.setAttribute('y', F(-c.h / 2 - c.h * r.pad));
          im.setAttribute('width', F(w)); im.setAttribute('height', F(h));
        } catch (e) { /* 圖片載入失敗就不顯示這朵雲 */ }
      }),
    ]);
  }

  /* ---------- 狀態 ---------- */
  const SPEED = 150;                    // 坡頂的速度；越往下坡越快
  const TRAIN_LEN = CAR_GAP * (ANIMALS.length - 1);
  const PAUSE = 2.4;                    // 全部進洞後等幾秒再從左邊出現
  let running = false, raf = 0, last = performance.now(), T = 0, mqW = 0, mqX = 0;
  let head = 0, wait = 0, boostUntil = 0, blinkUntil = 0, nextBlink = 3, partyUntil = 0, tunnelHit = -9;
  let mqText = MARQUEE_TEXT, squashing = false;
  const hops = ANIMALS.map(() => -9);
  const pops = BALLOONS.map(() => null);
  const puffs = CLOUDS.map(() => -9);
  const lifts = AIRS.map(() => -99);
  let infoBack = 0;
  const fx = [];
  const carPos = ANIMALS.map(() => null);

  function setMarquee(text) {
    mqText = text;
    if (!els.mq) return;
    els.mq.textContent = text.repeat(4);
    mqW = 0; mqX = 0;
  }

  /* 小特效（全部畫在 #ft-fx，用設計座標） */
  function addFx(html, o) {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = html;
    els.fx.appendChild(g);
    fx.push(Object.assign({ g, x: 0, y: 0, vx: 0, vy: 0, g2: 0, age: 0, life: 1, rot: 0, vr: 0, s: 1, grow: 0, follow: -1, fade: .6 }, o));
  }
  const CONF = ['#ff9fc0', '#ffd36e', '#9fd8ff', '#c8ffb0', '#c9b6f5', '#ffffff'];
  function confetti(x, y, n = 18, spread = 1) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = (180 + Math.random() * 320) * spread, c = CONF[k % CONF.length];
      const shape = k % 3 === 0 ? `<circle r="6" fill="${c}"/>` : k % 3 === 1 ? `<rect x="-7" y="-4" width="14" height="8" rx="2" fill="${c}"/>` : `<path d="M0 -8L2.4 -2.4L8 0L2.4 2.4L0 8L-2.4 2.4L-8 0L-2.4 -2.4Z" fill="${c}"/>`;
      addFx(shape, { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, g2: 520, life: .9 + Math.random() * .6, vr: (Math.random() - .5) * 720, drag: 2.2 });
    }
  }
  function burst(x, y) {
    const [a, b] = FW_COLORS[(Math.random() * FW_COLORS.length) | 0];
    for (let k = 0; k < 22; k++) {
      const ang = k / 22 * Math.PI * 2, sp = 300 + Math.random() * 80;
      addFx(`<path d="M-14 0L14 0" stroke="${k % 2 ? a : b}" stroke-width="6" stroke-linecap="round"/>`, { x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g2: 160, life: 1.1, rot: ang * 180 / Math.PI, drag: 2.6 });
    }
    addFx(`<circle r="22" fill="${b}" opacity=".7"/>`, { x, y, life: .3, grow: 1.2, fade: .9 });
    for (let k = 0; k < 10; k++) addFx(`<circle r="4" fill="${a}"/>`, { x, y, vx: (Math.random() - .5) * 300, vy: (Math.random() - .5) * 300, g2: 200, life: 1.4, drag: 1.6 });
  }
  function textPop(x, y, text, color = '#fff', size = 34, o = {}) {
    const stroke = isNight() ? '#101a2e' : '#34506f';
    addFx(`<text text-anchor="middle" font-family="Huninn,'Noto Sans TC',sans-serif" font-weight="700" font-size="${size}" fill="${color}" stroke="${stroke}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${text}</text>`, Object.assign({ x, y, vy: -60, life: 1.2, s: .4, grow: 0, pop: true }, o));
  }
  function bubble(i, text) {
    const w = 30 * [...text].length + 36;
    addFx(`<g><rect x="${-w / 2}" y="-30" width="${w}" height="52" rx="26" fill="#fff" stroke="#34506f" stroke-width="4"/><path d="M-10 20L0 38L10 20" fill="#fff" stroke="#34506f" stroke-width="4" stroke-linejoin="round"/><path d="M-12 18H12" stroke="#fff" stroke-width="6"/><text y="9" text-anchor="middle" font-family="Huninn,'Noto Sans TC',sans-serif" font-weight="700" font-size="28" fill="#34506f">${text}</text></g>`, { follow: i, life: 1.5, pop: true, s: .4, fade: .25 });
  }
  function hearts(x, y) {
    for (let k = 0; k < 4; k++) addFx(`<path d="M0 6C-14 -6 -8 -16 0 -9C8 -16 14 -6 0 6Z" fill="${['#ff8fab', '#ffb3c6', '#ff6f91'][k % 3]}"/>`, { x: x + (Math.random() - .5) * 60, y, vx: (Math.random() - .5) * 80, vy: -140 - Math.random() * 80, life: 1.1, s: .8 + Math.random() * .6 });
  }

  /* ---------- 動畫 ---------- */
  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now; T += dt;

    // 雲霄飛車：上坡慢、下坡快；點山洞會加速
    if (wait > 0) { wait -= dt; if (wait <= 0) head = 0; }
    else {
      const midS = Math.max(0, Math.min(trackLen, head - TRAIN_LEN / 2));
      const y = ptAt(midS).y;
      const v = (SPEED + Math.max(0, y - 610) * .75) * (T < boostUntil ? 2.3 : 1);
      head += v * dt;
      if (head > trackLen + TRAIN_LEN + 10) wait = PAUSE;
    }
    els.cars.forEach((car, i) => {
      const s = head - i * CAR_GAP;
      if (wait > 0 || s < 0 || s > trackLen) { car.setAttribute('visibility', 'hidden'); carPos[i] = null; return; }
      const a = ptAt(s), b = ptAt(s + 6), c = ptAt(s - 6);
      const ang = Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI;
      const bob = Math.abs(Math.sin(T * 9 + i)) * 2;
      car.setAttribute('visibility', a.x < MOUTH_CLIP_X ? 'visible' : 'hidden');
      car.setAttribute('transform', `translate(${F(a.x)} ${F(a.y - 14 - bob)}) rotate(${F(ang)})`);
      carPos[i] = [a.x, a.y - 14];
      // 被點到的小夥伴跳一下
      const u = (T - hops[i]) / .6;
      els.rides[i].setAttribute('transform', u >= 0 && u < 1 ? `translate(0 ${F(-Math.sin(u * Math.PI) * 70)}) rotate(${F(Math.sin(u * Math.PI * 2) * 12)})` : '');
    });

    // 山洞：偶爾眨眼；被點時瞇眼＋晃一下
    if (T > nextBlink) { blinkUntil = T + .16; nextBlink = T + 2.5 + Math.random() * 3; }
    const shut = T < blinkUntil;
    els.eyesOpen.setAttribute('visibility', shut ? 'hidden' : 'visible');
    els.eyesShut.setAttribute('visibility', shut ? 'visible' : 'hidden');
    const tu = (T - tunnelHit) / .5;
    // 被點時山洞（點陣圖層＋表情）一起彈一下
    if (tu >= 0 && tu < 1) {
      const sx = 1 + Math.sin(tu * Math.PI * 3) * .03 * (1 - tu), sy = 1 - Math.sin(tu * Math.PI * 3) * .04 * (1 - tu);
      els.face.setAttribute('transform', `translate(1685 1070) scale(${F(sx * 1000) / 1000} ${F(sy * 1000) / 1000}) translate(-1685 -1070)`);
      const o = top.createSVGPoint(); o.x = 1685; o.y = 1070;
      const q = o.matrixTransform(top.getCTM());
      frontCv.style.transformOrigin = `${F(q.x)}px ${F(q.y)}px`;
      frontCv.style.transform = `scale(${sx}, ${sy})`;
      squashing = true;
    } else if (squashing) {
      squashing = false;
      els.face.removeAttribute('transform');
      frontCv.style.transform = '';
    }
    els.flag.setAttribute('transform', `rotate(${F(Math.sin(T * 3) * 4)} 1700 ${TUNNEL.top - 100})`);

    // 雲：慢慢飄；被點時彈一下
    els.clouds.forEach((cl, i) => {
      const c = CLOUDS[i], u = (T - puffs[i]) / .6;
      const s = u >= 0 && u < 1 ? 1 + Math.sin(u * Math.PI) * .18 : 1;
      cl.setAttribute('transform', `translate(${F(SX(c.fx) + Math.sin(T * .12 + i * 2) * 36)} ${F(SY(c.fy) + Math.sin(T * .4 + i) * 4)}) scale(${F(s * K())} ${F((2 - s) * K())})`);
    });

    // 熱氣球：慢慢飄；被點時噴火往上衝，再慢慢降回來
    els.airs.forEach((g, i) => {
      const A = AIRS[i], since = T - lifts[i];
      let lift = 0;
      const top = marqueeBox().y + marqueeBox().h + 40 + 130 * A.s * K(), room = Math.max(40, Math.min(170, SY(A.fy) - top));
      if (since >= 0 && since < 5) lift = since < 1 ? Math.sin(since / 1 * Math.PI / 2) * room : room * (1 - (since - 1) / 4) * (1 - (since - 1) / 4);
      const x = SX(A.fx) + Math.sin(T * .16 + i * 3) * 50, y = SY(A.fy) - lift + Math.sin(T * .7 + i) * 10;
      A.px = x; A.py = y;
      g.setAttribute('transform', `translate(${F(x)} ${F(y)}) scale(${F(A.s * K())}) rotate(${F(Math.sin(T * .5 + i) * 2)})`);
      const burn = since >= 0 && since < 1.2 ? 1.9 : 1 + Math.sin(T * 14 + i) * .12;
      els.flames[i].setAttribute('transform', `translate(0 174) scale(${F(burn)})`);
    });

    // 氣球：輕輕飄；被戳破後過一會兒從下面再飄上來
    els.balloons.forEach((b, i) => {
      const x = SX(BALLOONS[i][0]), y = SY(BALLOONS[i][1]);
      let dy = 0, vis = 'visible';
      if (pops[i] !== null) {
        const since = T - pops[i];
        if (since < 2.4) vis = 'hidden';
        else if (since < 4.6) { const k = (since - 2.4) / 2.2; dy = (1 - (1 - Math.pow(1 - k, 3))) * 800; }
        else pops[i] = null;
      }
      b.setAttribute('visibility', vis);
      b.setAttribute('transform', `translate(${F(x + Math.sin(T * .9 + i * 1.7) * 10)} ${F(y + dy + Math.sin(T * 1.3 + i) * 12)}) rotate(${F(Math.sin(T + i) * 5)}) scale(${K()})`);
    });

    // 煙火：輪流在天空綻放（夜晚比較頻繁）
    els.fireworks.forEach((fw, i) => {
      const period = isNight() ? 3.2 : 4.6;
      const c = T / period + i / 4, n = Math.floor(c), u = c - n;
      if (u > .5) { fw.setAttribute('opacity', '0'); return; }
      const h = Math.abs(Math.sin(n * 12.9898 + i * 78.233) * 43758.5453) % 1, h2 = Math.abs(Math.sin(n * 39.35 + i * 11.13) * 24634.63) % 1;
      const x = SX(.36 + h * .46), y = SY(h2 * .5), k = u / .5;
      fw.setAttribute('transform', `translate(${F(x)} ${F(y)}) scale(${F(.3 + .8 * (1 - Math.pow(1 - k, 3)))})`);
      fw.setAttribute('opacity', F((k < .15 ? k / .15 : 1 - (k - .15) / .85) * (isNight() ? 1 : .8)));
    });

    // 跑馬燈
    if (!mqW) mqW = els.mq.getComputedTextLength() / 4 || 1;
    mqX = (mqX + dt * (T < partyUntil ? 200 : 90)) % mqW;
    els.mq.setAttribute('transform', `translate(${F(-mqX)} 0)`);
    els.marquee.classList.toggle('ft-party', T < partyUntil);
    if (infoBack && T > infoBack) { infoBack = 0; setMarquee(MARQUEE_TEXT); }

    // 特效
    for (let k = fx.length - 1; k >= 0; k--) {
      const f = fx[k];
      f.age += dt;
      const u = f.age / f.life;
      if (u >= 1) { f.g.remove(); fx.splice(k, 1); continue; }
      if (f.follow >= 0) {
        const p = carPos[f.follow];
        if (p) { f.x = p[0]; f.y = p[1] - 170; }
      } else {
        if (f.drag) { f.vx *= Math.exp(-f.drag * dt); f.vy *= Math.exp(-f.drag * dt); }
        f.vy += f.g2 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
        if (f.chute) { f.x += Math.sin(f.age * 2.4) * 40 * dt; f.rot = Math.sin(f.age * 2.4) * 10; }
        if (f.chute && f.y >= groundY(f.x) - 30) {
          confetti(f.x, f.y, 16, .7);
          textPop(f.x, f.y - 40, f.chute, '#ffe27a', 34);
          f.g.remove(); fx.splice(k, 1); continue;
        }
      }
      let s = f.s * (1 + f.grow * u);
      if (f.pop) s = u < .2 ? .4 + (1 - .4) * Math.sin(u / .2 * Math.PI / 2) * 1.08 : 1;
      f.g.setAttribute('transform', `translate(${F(f.x)} ${F(f.y)}) rotate(${F(f.rot)}) scale(${F(s)})`);
      f.g.setAttribute('opacity', F(u < 1 - f.fade ? 1 : (1 - u) / Math.max(.01, f.fade)));
    }

    if (running && !reduceMotion) raf = requestAnimationFrame(frame);
  }

  function setRunning(on) {
    if (on === running) return;
    running = on;
    last = performance.now();
    if (on && !reduceMotion) raf = requestAnimationFrame(frame);
    else { cancelAnimationFrame(raf); if (on) frame(performance.now()); }
  }
  // 動作減少模式：點擊後也要讓特效跑完
  let kick = 0;
  function poke() {
    if (!reduceMotion || kick) return;
    last = performance.now();
    const step = (now) => { frame(now); kick = fx.length ? requestAnimationFrame(step) : 0; };
    kick = requestAnimationFrame(step);
  }

  /* ---------- 點擊互動 ---------- */
  function toolNames() {
    const names = [...new Set([...document.querySelectorAll('.card-name')].map((n) => n.textContent.trim()).filter(Boolean))];
    return names.length ? names : ['扭蛋機', '迷宮', '拉霸機', '擲骰子', '摘花瓣', '冰棒刮刮樂', '夾娃娃機'];
  }
  function toSvg(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  let downAt = null;
  footer.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  footer.addEventListener('click', (e) => {
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;   // 剛剛是在拖曳
    const p = toSvg(e);
    const hit = e.target.closest('[data-hit]');
    const kind = hit?.dataset.hit, i = +(hit?.dataset.i || 0);
    if (kind === 'home') {          // 跑馬燈上的 PickooL logo：回首頁
      if (window.PickooLIntro?.goHome) window.PickooLIntro.goHome(); else location.assign('index.html');
      return;
    }
    if (kind === 'car') {
      hops[i] = T;
      bubble(i, SAYINGS[(Math.random() * SAYINGS.length) | 0]);
      if (carPos[i]) hearts(carPos[i][0], carPos[i][1] - 110);
    } else if (kind === 'tunnel') {
      tunnelHit = T; blinkUntil = T + .9; boostUntil = T + 3.2;
      textPop(p.x, p.y - 30, wait > 0 ? '出發囉！' : '咻～加速！', '#ffe27a', 40);
      if (wait > 0) wait = .05;
    } else if (kind === 'balloon') {
      if (pops[i] === null) {
        pops[i] = T;
        confetti(p.x, p.y, 22);
        textPop(p.x, p.y - 20, 'POP!', BALLOONS[i][2], 44);
      }
    } else if (kind === 'air') {
      const A = AIRS[i];
      if (T - lifts[i] > 1.2) {
        lifts[i] = T;
        textPop(A.px, A.py - 150 * A.s * K(), i ? '飄～' : '飛高高～！', '#fff', 36);
        // 從籃子丟下一個降落傘小禮物，落地會噴彩紙
        const gift = ['#ff9fc0', '#9fd8ff', '#ffd36e', '#c8ffb0'][(Math.random() * 4) | 0];
        addFx(`<path d="M-34 0Q0 -44 34 0Q17 -8 0 0Q-17 -8 -34 0Z" fill="${gift}" stroke="#34506f" stroke-width="3" stroke-linejoin="round"/><path d="M-32 0L-10 40M32 0L10 40M0 0V40" stroke="#34506f" stroke-width="2"/><rect x="-14" y="38" width="28" height="24" rx="4" fill="#fffdf6" stroke="#34506f" stroke-width="3"/><path d="M0 38V62M-14 48H14" stroke="#c8434b" stroke-width="4"/>`,
          { x: A.px, y: A.py + 250 * A.s * K(), vy: 80, s: K(), life: 30, chute: ['PickooL!', '禮物～', '驚喜！'][(Math.random() * 3) | 0], fade: .01 });
        for (let k = 0; k < 6; k++) addFx(`<circle r="5" fill="#ffd36e"/>`, { x: A.px + (Math.random() - .5) * 20, y: A.py + 170 * A.s * K(), vx: (Math.random() - .5) * 120, vy: -80 - Math.random() * 80, g2: 120, life: .7 });
      }
    } else if (kind === 'cloud') {
      puffs[i] = T;
      const c = CLOUDS[i], night = isNight();
      for (let k = 0; k < 7; k++) {
        const x = SX(c.fx) + Math.sin(T * .12 + i * 2) * 36 + (Math.random() - .5) * c.w * .7;
        addFx(night ? `<path d="M0 -9L2.6 -2.6L9 0L2.6 2.6L0 9L-2.6 2.6L-9 0L-2.6 -2.6Z" fill="#fff3b0"/>` : `<path d="M0 -9C4 -2 6 2 6 5A6 6 0 0 1 -6 5C-6 2 -4 -2 0 -9Z" fill="#7fc6ea"/>`,
          { x, y: SY(c.fy) + c.h * .3, vy: 160 + Math.random() * 140, g2: 260, life: 1 + Math.random() * .5, vr: night ? 200 : 0 });
      }
    } else if (kind === 'marquee') {
      const names = toolNames();
      setMarquee(`✦ 今天就交給「${names[(Math.random() * names.length) | 0]}」幫你決定吧！ ✦ 再點一次換一個 `);
      partyUntil = T + 2.4;
      infoBack = T + 12;          // 一陣子後換回網站資訊
      confetti(p.x, p.y, 14, .8);
    } else {
      burst(p.x, p.y);       // 點天空：放一朵煙火
    }
    poke();
  });

  /* 依畫面比例調整：橫式以右側為準裁切（山洞永遠完整）；直式把天空往上延伸，跑馬燈放最上面 */
  let rebakeT = 0, lastSize = '';
  function fitScene() {
    const cw = footer.clientWidth || innerWidth, ch = footer.clientHeight || innerHeight;
    const portrait = ch > cw;
    let lay, vb, par;
    if (portrait) {
      const vx = 760, vw = W - vx, vh = vw * ch / cw;
      vb = `${vx} ${F(H - vh)} ${vw} ${F(vh)}`; par = 'xMaxYMax meet';
      lay = { lx: vx, ty: H - vh, vw, portrait: true };
    } else {
      vb = `0 0 ${W} ${H}`; par = 'xMaxYMax slice';
      const sc = Math.max(cw / W, ch / H);
      lay = { lx: Math.max(0, W - cw / sc), ty: Math.max(0, H - ch / sc), vw: 0, portrait: false };
      lay.vw = W - lay.lx;
    }
    SVGS.forEach((el) => { el.setAttribute('viewBox', vb); el.setAttribute('preserveAspectRatio', par); });
    const changed = Math.abs(lay.lx - LAY.lx) > 2 || Math.abs(lay.ty - LAY.ty) > 2 || lay.portrait !== LAY.portrait;
    LAY = lay;
    if (changed && els.mq) { build(); frame(performance.now()); return; }
    // 只有大小改變：等使用者調整完，再把點陣圖層重畫成新的大小
    const size = `${cw}x${ch}`;
    if (els.mq && size !== lastSize) { clearTimeout(rebakeT); rebakeT = setTimeout(() => { bakeAll(); }, 250); }
    lastSize = size;
  }

  fitScene();
  build();
  frame(performance.now());
  addEventListener('resize', fitScene);
  new MutationObserver(() => { build(); frame(performance.now()); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ready：footer 的圖層第一次畫好（工具介紹頁用來決定 loader 何時捲走）
  window.PickooLFooter = { setRunning, ready: () => firstBake || Promise.resolve() };
})();
