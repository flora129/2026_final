// 首頁黑夜模式的摩天輪發光（效能版）
// 原本用 CSS filter: drop-shadow(var(--wheel-glow)) 每一幀改顏色，Safari 每幀都要把整個摩天輪的光暈重算，
// 夜晚首頁每秒只剩 4～5 張畫面。改成：
// 1) 事先用 canvas 畫好 5 種顏色的光暈圖，疊在摩天輪後面，用透明度輪流淡入淡出（只動透明度，很省）
// 2) 輪輻流動燈光拿掉 SVG 模糊濾鏡，改在每條光的下面多畫一條寬的半透明線當光暈
(() => {
  'use strict';
  const frame = document.querySelector('.home-scene-frame');
  const wheel = document.querySelector('.home-art-wheel-night');
  const COLORS = ['255,207,90', '255,140,196', '110,214,255', '178,150,255', '126,236,180'];

  /* ---------- 2) 燈條光暈：複製一條寬的線墊在下面 ---------- */
  document.querySelectorAll('.wheel-lights .wl-run, .wheel-lights .wl-rim-flash').forEach((path) => {
    const halo = path.cloneNode(false);
    halo.classList.add('wl-halo');
    path.before(halo);
  });
  document.documentElement.classList.add('wl-no-filter');

  /* ---------- 1) 摩天輪光暈 ---------- */
  if (!frame || !wheel) return;
  const layers = COLORS.map((c, i) => {
    const cv = document.createElement('canvas');
    cv.className = 'wheel-glow-layer';
    cv.style.setProperty('--i', i);
    cv.setAttribute('aria-hidden', 'true');
    wheel.before(cv);
    return cv;
  });

  function draw() {
    if (!wheel.complete || !wheel.naturalWidth) return;
    // 黑夜時才看得到摩天輪（白天 display:none），用白天那張同位置的圖量大小
    const ref = wheel.offsetWidth ? wheel : document.querySelector('.home-art-wheel-day');
    const w = ref?.offsetWidth, h = ref?.offsetHeight;
    if (!w || !h) return;
    const su = frame.offsetWidth / 1920;           // 和 CSS 的 --su 一樣：場景的 1/1920
    const r1 = 6 * su, r2 = 16 * su, pad = Math.ceil(r2 * 2.5);
    const W = Math.ceil(w + pad * 2), H = Math.ceil(h + pad * 2);
    layers.forEach((cv, i) => {
      cv.width = W; cv.height = H;
      cv.style.left = `${ref.offsetLeft - pad}px`;
      cv.style.top = `${ref.offsetTop - pad}px`;
      cv.style.width = `${W}px`;
      cv.style.height = `${H}px`;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      // 只畫陰影（光暈）：圖本身畫在畫布外面，陰影位移回到正確位置
      const off = W + 50;
      [[r1, .8], [r2, .8 * .58]].forEach(([r, a]) => {
        ctx.shadowColor = `rgba(${COLORS[i]},${a})`;
        ctx.shadowBlur = r * 2;
        ctx.shadowOffsetX = off;
        ctx.drawImage(wheel, pad - off, pad, w, h);
      });
    });
    frame.classList.add('has-wheel-glow');
  }

  let t = 0;
  const redraw = () => { clearTimeout(t); t = setTimeout(draw, 200); };
  if (wheel.complete) draw(); else wheel.addEventListener('load', draw, { once: true });
  addEventListener('resize', redraw);
  // 切換到黑夜時摩天輪才顯示，順便重畫一次確保大小正確
  new MutationObserver(redraw).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
