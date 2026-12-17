/* 首頁（桌機）福袋：寬螢幕時 16:9 的場景上下會被裁掉，最下面的福袋會看不到字。
   1. 先讓六個福袋用同一個比例、以鉤子為支點一起縮小（最多縮到 85%）
   2. 還是放不下時（超寬螢幕），把整個場景往上挪：多裁一點上方的天空，讓最下面的福袋完整露出 */
(() => {
  'use strict';
  const frame = document.querySelector('.home-scene-frame');
  const nav = document.querySelector('.home-hotspots');
  if (!frame || !nav) return;
  const bags = [...nav.querySelectorAll('.case-hotspot')].map((el) => ({
    y: parseFloat(el.style.getPropertyValue('--y')) / 100,
    h: parseFloat(el.style.getPropertyValue('--h')) / 100,
  }));
  const desktop = window.matchMedia('(min-width: 761px)');
  const MIN_K = 0.85;

  const fit = () => {
    if (!desktop.matches) {
      frame.style.removeProperty('--scene-dy');
      nav.style.removeProperty('--bag-k');
      return;
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    const frameH = Math.max(W, H * 16 / 9) * 9 / 16;   // 場景 16:9、蓋滿畫面
    const v = H / frameH;                              // 看得到的高度（場景高度的比例）
    const margin = 14 / frameH;                        // 離視窗底留一點空
    const centered = (1 - v) / 2;                      // 置中時上方被裁掉的比例
    // 福袋縮到 MIN_K 時，最下緣需要看得到的位置
    const need = Math.max(...bags.map(({ y, h }) => y + h * MIN_K)) + margin;
    const top = Math.min(1 - v, Math.max(centered, need - v));
    const bottom = top + v;
    let k = 1;
    bags.forEach(({ y, h }) => { if (h > 0) k = Math.min(k, (bottom - margin - y) / h); });
    frame.style.setProperty('--scene-dy', `${(-(top - centered) * frameH).toFixed(1)}px`);
    nav.style.setProperty('--bag-k', Math.max(0.5, Math.min(1, k)).toFixed(4));
  };

  fit();
  window.addEventListener('resize', fit);
  desktop.addEventListener('change', fit);
})();
