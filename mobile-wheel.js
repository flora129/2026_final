// 手機版首頁：可轉動的摩天輪。
// 輪盤（圓環 + 福袋）繞轉軸旋轉；福袋像車廂一樣保持直立，轉快時會微微擺盪。
// 平時自動慢轉，手指拖曳可轉動、放開會帶慣性；點福袋進入該主題。
(() => {
  'use strict';

  const wheel = document.querySelector('.mobile-wheel');
  const carsLayer = document.querySelector('.mw-cars-layer');
  if (!wheel || !carsLayer) return;

  // 圓環在人物後面、福袋在人物前面，兩層共用同一個旋轉角度，設在共同的父層上。
  const host = wheel.parentElement;
  // 真正的轉輪（不是陰影層 .mw-rotor-shadow）：拖曳角度以它的中心計算，也由它接收拖曳。
  const rotor = wheel.querySelector('.mw-rotor:not(.mw-rotor-shadow)');
  const bags = [...carsLayer.querySelectorAll('.mw-bag')];
  const mobileQuery = window.matchMedia('(max-width: 760px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 素材座標（原圖 2666×1500）：轉子正方形邊長、鉤子扣在外圈上的半徑。
  // 每個福袋的 data-angle 是量出來的輪輻末端角度，鉤子剛好扣在輪輻接外圈的位置。
  const ROTOR_SIZE = 1240;
  const HANG_RADIUS = 476;
  const AUTO_SPEED = 7; // 度 / 秒
  const DRAG_THRESHOLD = 6; // px，超過才算拖曳，避免誤觸點擊

  // 依角度把每個福袋的掛點放到圓環上。
  bags.forEach((bag) => {
    const angle = Number(bag.dataset.angle) * Math.PI / 180;
    const x = 50 + (HANG_RADIUS * Math.cos(angle)) / ROTOR_SIZE * 100;
    const y = 50 + (HANG_RADIUS * Math.sin(angle)) / ROTOR_SIZE * 100;
    bag.style.left = `${x}%`;
    bag.style.top = `${y}%`;
  });

  let angle = 0;
  let velocity = reducedMotion.matches ? 0 : AUTO_SPEED;
  let swing = 0;
  let paused = false;
  let lastFrame = 0;
  let frameId = 0;

  let pointer = null; // { id, startX, startY, lastAngle, lastTime, dragging }
  let suppressClick = false;

  const targetSpeed = () => (reducedMotion.matches || paused ? 0 : AUTO_SPEED);

  // 效能：直接設定每個轉動零件的 transform。
  // 原本把 --spin／--swing 設在整個場景的共同父層上，每一幀都會讓整個首頁（雲、濾鏡、雲霄飛車）重算樣式，
  // Safari 手機版每秒只剩 3～5 張畫面。
  const rotors = [...wheel.querySelectorAll('.mw-rotor')];
  const carsEl = carsLayer.querySelector('.mw-cars');
  const render = () => {
    const a = angle.toFixed(2);
    rotors.forEach((el) => {
      el.style.transform = el.classList.contains('mw-rotor-shadow')
        ? `translate(var(--mw-shadow-x), var(--mw-shadow-y)) rotate(${a}deg)`
        : `rotate(${a}deg)`;
    });
    if (carsEl) carsEl.style.transform = `rotate(${a}deg)`;
    const b = (swing - angle).toFixed(2);
    bags.forEach((bag) => { bag.style.transform = `translate(calc(-1 * var(--ox)), calc(-1 * var(--oy))) rotate(${b}deg)`; });
  };

  const step = (time) => {
    const dt = lastFrame ? Math.min((time - lastFrame) / 1000, .05) : 0;
    lastFrame = time;

    if (!pointer || !pointer.dragging) {
      // 慣性逐漸回到自動轉速。
      velocity += (targetSpeed() - velocity) * (1 - Math.exp(-dt * 1.4));
      angle += velocity * dt;
    }

    // 福袋擺盪：轉速偏離自動轉速越多，擺得越大，並慢慢回正。
    const targetSwing = reducedMotion.matches
      ? 0
      : Math.max(-16, Math.min(16, -(velocity - AUTO_SPEED) * .045));
    swing += (targetSwing - swing) * (1 - Math.exp(-dt * 5));

    angle %= 360;
    render();
    frameId = window.requestAnimationFrame(step);
  };

  const start = () => {
    if (frameId || !mobileQuery.matches || document.hidden) return;
    lastFrame = 0;
    frameId = window.requestAnimationFrame(step);
  };

  const stop = () => {
    if (!frameId) return;
    window.cancelAnimationFrame(frameId);
    frameId = 0;
  };

  const sync = () => {
    if (mobileQuery.matches && !document.hidden) start();
    else stop();
  };

  const pointerAngle = (event) => {
    const rect = rotor.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(event.clientY - cy, event.clientX - cx) * 180 / Math.PI;
  };

  // 拖曳可從圓環或任一福袋開始。
  const startPointer = (event) => {
    if (event.button !== 0 || pointer) return;
    pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastAngle: pointerAngle(event),
      lastTime: event.timeStamp,
      dragging: false,
    };
    suppressClick = false;
  };
  rotor.addEventListener('pointerdown', startPointer);
  bags.forEach((bag) => bag.addEventListener('pointerdown', startPointer));

  window.addEventListener('pointermove', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;

    if (!pointer.dragging) {
      const moved = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
      if (moved < DRAG_THRESHOLD) return;
      pointer.dragging = true;
      suppressClick = true;
      host.classList.add('is-wheel-dragging');
      try {
        rotor.setPointerCapture(event.pointerId);
      } catch (error) {
        // 部分瀏覽器在 pointercancel 後無法捕捉，不影響拖曳。
      }
    }

    const current = pointerAngle(event);
    let delta = current - pointer.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const dt = Math.max((event.timeStamp - pointer.lastTime) / 1000, 1 / 240);

    angle += delta;
    velocity = velocity * .35 + (delta / dt) * .65;
    velocity = Math.max(-900, Math.min(900, velocity));
    pointer.lastAngle = current;
    pointer.lastTime = event.timeStamp;
    render();
  });

  const endPointer = (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    // 停太久才放開就不帶慣性。
    if (event.timeStamp - pointer.lastTime > 120) velocity = 0;
    pointer = null;
    host.classList.remove('is-wheel-dragging');
  };
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  bags.forEach((bag) => {
    bag.addEventListener('click', (event) => {
      if (suppressClick) {
        event.preventDefault();
        suppressClick = false;
      }
    });
    bag.addEventListener('dragstart', (event) => event.preventDefault());
  });

  // 用鍵盤選到福袋時先停住，免得它轉走。
  carsLayer.addEventListener('focusin', () => { paused = true; });
  carsLayer.addEventListener('focusout', () => { paused = false; });

  mobileQuery.addEventListener('change', sync);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) velocity = 0;
  });
  document.addEventListener('visibilitychange', sync);

  render();
  sync();
})();
