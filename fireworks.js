(() => {
  'use strict';

  const canvas = document.querySelector('.fireworks-layer');
  if (!canvas) return;

  const WIDTH = 1920;
  const HEIGHT = 1080;
  const GROUND = 1000;
  const FRAME_INTERVAL = 1000 / 30;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize the homepage fireworks canvas.');
  canvas.width = WIDTH / 2;
  canvas.height = HEIGHT / 2;
  ctx.scale(0.5, 0.5);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const random = (min, max) => min + Math.random() * (max - min);
  const mobileWheelQuery = document.querySelector('.mobile-wheel')
    ? window.matchMedia('(max-width: 760px)')
    : null;
  const choose = (items) => items[Math.floor(Math.random() * items.length)];
  const palette = ['#ff5b6e', '#ffd23f', '#ff9ec4', '#41d9c0', '#5fc8ff', '#b98cff', '#ffa23a'];
  const effects = {
    kiku: { count: 78, drag: 1.6, gravity: 34, trail: 7, life: 3.2 },
    henka: { count: 80, drag: 1.6, gravity: 34, trail: 6, life: 3.2, changeColor: true },
    botan: { count: 68, drag: 1.8, gravity: 29, trail: 1, life: 2.8 },
    shin: { count: 76, drag: 1.6, gravity: 34, trail: 6, life: 3.3, inner: 0.45 },
    yae: { count: 80, drag: 1.6, gravity: 34, trail: 6, life: 3.4, inner: 0.5, inner2: 0.25 },
    nishiki: { count: 82, drag: 1.2, gravity: 56, trail: 15, life: 5.2, glitter: true },
    yanagi: { count: 52, drag: 2.1, gravity: 80, trail: 15, life: 4.7 },
    wa: { count: 64, drag: 1.8, gravity: 18, trail: 2, life: 3, shape: 'ring' },
    heart: { count: 62, drag: 1.9, gravity: 15, trail: 2, life: 3, shape: 'heart' },
    penguin: { count: 80, drag: 1.9, gravity: 18, trail: 3, life: 3.4, shape: 'penguin' },
    year: { count: 110, drag: 1.8, gravity: 18, trail: 2, life: 3.6, shape: 'year' },
    text: { count: 110, drag: 1.8, gravity: 18, trail: 2, life: 3.6, shape: 'text' },
    script: { count: 120, drag: 1.8, gravity: 18, trail: 2, life: 3.8, shape: 'script' },
    senrin: { count: 14, drag: 2, gravity: 18, trail: 2, life: 1.3, senrin: true },
    tiny: { count: 16, drag: 2.6, gravity: 14, trail: 1, life: 1.2 },
  };
  const types = Object.keys(effects).filter((type) => type !== 'tiny');
  const clickStyles = Object.keys(effects);

  let shells = [];
  let bursts = [];
  let smokes = [];
  let frame = 0;
  let launchTimer = 0;
  let lastFrame = 0;
  let active = false;
  let flash = 0;
  let flashColor = '#fff';
  let lastDraw = 0;
  let clickStyleIndex = 0;
  let lastClickAt = -Infinity;
  let textShapes;
  let scheduledSeeds = [];
  const hasCrackers = Boolean(canvas.dataset.crackers);
  const rocketSlots = hasCrackers
    ? [471, 701, 943, 1172, 1393].map((x) => ({ x, y: 954, w: 80, h: 126, wait: 0 }))
    : [];
  const fountains = hasCrackers
    ? [
      { x: 62, y: 913, w: 97, h: 153, mouthX: 110, mouthY: 936, time: 0, pending: 0 },
      { x: 1764, y: 911, w: 97, h: 153, mouthX: 1811, mouthY: 934, time: 0, pending: 0 },
    ]
    : [];
  // 手機直向（工具介紹頁）：沖天炮只留中間三個並移進畫面，煙花筒只留右下角那個。
  // sx/sy 是道具圖上的裁切位置，x/y 是畫在舞台上的位置。
  rocketSlots.forEach((slot) => { slot.sx = slot.x; slot.sy = slot.y; slot.homeX = slot.x; });
  const compactPropsQuery = hasCrackers ? window.matchMedia('(max-width: 760px)') : null;
  let propsLayoutKey = '';
  function layoutProps(force = true) {
    if (!hasCrackers) return;
    const compact = compactPropsQuery.matches;
    // 用舞台的縮放比例算可視範圍（舞台置中於視窗）：不受頁面滑入轉場的位移影響
    const scale = canvas.getBoundingClientRect().width / WIDTH || 1;
    const halfView = Math.min(WIDTH / 2, window.innerWidth / 2 / scale);
    const bounds = { left: WIDTH / 2 - halfView, right: WIDTH / 2 + halfView };
    const key = `${compact}|${Math.round(bounds.left)}`;
    if (!force && key === propsLayoutKey) return;
    propsLayoutKey = key;
    const width = bounds.right - bounds.left;
    const kept = [1, 2, 3];
    const spots = [0.32, 0.5, 0.68]; // 避開左下角的返回鍵與右下角的煙花筒
    rocketSlots.forEach((slot, index) => {
      const spot = kept.indexOf(index);
      slot.off = compact && spot < 0;
      slot.x = compact && spot >= 0
        ? Math.round(bounds.left + width * spots[spot] - slot.w / 2)
        : slot.homeX;
    });
    fountains.forEach((fountain, index) => { fountain.off = compact && index === 0; });
    if (active) drawProps();
  }

  let rockets = [];
  let sparks = [];
  let propCanvas;
  let propContext;
  let crackerImage;

  if (hasCrackers) {
    propCanvas = canvas.cloneNode();
    propCanvas.width = WIDTH;
    propCanvas.height = HEIGHT;
    canvas.after(propCanvas);
    propContext = propCanvas.getContext('2d');
    if (!propContext) throw new Error('Unable to initialize the firecracker sprite canvas.');

    crackerImage = new Image();
    crackerImage.onload = () => { if (active) drawProps(); };
    crackerImage.onerror = () => console.error(`Unable to load firecracker sprites from ${canvas.dataset.crackers}`);
    crackerImage.src = canvas.dataset.crackers;
  }

  function spherePoints(count) {
    const points = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i += 1) {
      const y = 1 - ((i + 0.5) / count) * 2;
      const radius = Math.sqrt(1 - y * y);
      const angle = i * goldenAngle;
      points.push([Math.cos(angle) * radius, y]);
    }

    return points;
  }

  function shapePoints(shape, color) {
    if (shape === 'year' || shape === 'text' || shape === 'script') {
      if (!textShapes) textShapes = makeTextShapes();
      if (shape === 'text') return textShapes.year;
      return textShapes[shape];
    }

    if (shape === 'penguin') {
      const points = [];
      for (let i = 0; i < 64; i += 1) {
        const angle = (i / 64) * Math.PI * 2;
        const y = Math.sin(angle) * 0.88;
        const headWidth = y < 0 ? 0.66 + y * 0.12 : 0.56;
        points.push([Math.cos(angle) * headWidth, y, '#55d6e5']);
      }
      points.push([-0.2, -0.22, '#25263b'], [0.2, -0.22, '#25263b']);
      points.push([-0.47, 0.02, '#ff9ec4'], [0.47, 0.02, '#ff9ec4']);
      points.push([0, -0.02, '#ffd23f']);
      for (let i = 0; i < 32; i += 1) {
        const angle = i * Math.PI * (3 - Math.sqrt(5));
        const radius = Math.sqrt((i + 0.5) / 32);
        points.push([Math.cos(angle) * radius * 0.34, 0.3 + Math.sin(angle) * radius * 0.48, '#effcff']);
      }
      return points;
    }

    if (shape === 'ring') {
      return Array.from({ length: 60 }, (_, i) => {
        const angle = (i / 60) * Math.PI * 2;
        return [Math.cos(angle), Math.sin(angle) * 0.62, color];
      });
    }

    if (shape === 'heart') {
      return Array.from({ length: 58 }, (_, i) => {
        const angle = (i / 58) * Math.PI * 2;
        const x = Math.sin(angle) ** 3;
        const y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle)
          - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 16;
        return [x, y, '#ff637d'];
      });
    }

    return spherePoints(effects[shape].count).map(([x, y]) => [x, y, color]);
  }

  function makeTextShapes() {
    const scratch = document.createElement('canvas');
    scratch.width = 560;
    scratch.height = 180;
    const textContext = scratch.getContext('2d', { willReadFrequently: true });
    if (!textContext) throw new Error('Unable to prepare text-shaped fireworks.');

    const shapes = {};
    for (const [shape, text, font, baseColor] of [
      ['year', '2027', 'bold 142px sans-serif', '#ffd23f'],
      ['script', 'PickooL', 'italic bold 118px cursive', '#5fc8ff'],
    ]) {
      textContext.clearRect(0, 0, scratch.width, scratch.height);
      textContext.font = font;
      textContext.textAlign = 'center';
      textContext.textBaseline = 'middle';
      textContext.fillStyle = '#fff';
      textContext.fillText(text, scratch.width / 2, scratch.height / 2);

      const image = textContext.getImageData(0, 0, scratch.width, scratch.height);
      const textWidth = textContext.measureText(text).width;
      const firstCharacterX = (scratch.width - textWidth) / 2;
      const points = [];
      for (let y = 16; y < scratch.height - 16; y += 12) {
        for (let x = 16; x < scratch.width - 16; x += 12) {
          if (image.data[(y * scratch.width + x) * 4 + 3] < 128) continue;
          const character = Math.floor((x - firstCharacterX) / (textWidth / text.length));
          const color = shape === 'year' && character % 2
            ? '#ff9ec4'
            : baseColor;
          points.push([(x - scratch.width / 2) / 190, (y - scratch.height / 2) / 190, color]);
        }
      }
      shapes[shape] = points;
    }
    return shapes;
  }

  function addParticle(particles, x, y, radius, point, color, color2 = point[2] || color) {
    const speed = radius * random(1.45, 1.7);
    particles.push({
      x,
      y,
      vx: point[0] * speed,
      vy: point[1] * speed,
      color: point[2] || color,
      color2,
      history: [],
    });
  }

  function burst(x, y, type, radius) {
    const effect = effects[type];
    let color = type === 'nishiki' ? '#ffcf5a' : choose(palette);
    let secondColor = color;
    if (type === 'kiku') color = secondColor = choose(['#ff7a2f', '#ffc94a']);
    if (type === 'yanagi') color = secondColor = choose(['#c48cff', '#ffb43a', '#9ff0c8']);
    if (effect.changeColor) {
      [color, secondColor] = choose([
        ['#ff4b4b', '#3ff0a0'],
        ['#ffc94a', '#ff4b4b'],
        ['#eef2ff', '#5f8cff'],
      ]);
    }
    const points = shapePoints(effect.shape || type, color);
    const particles = [];

    points.forEach((point) => {
      const particleColor = point[2] || color;
      addParticle(particles, x, y, radius, point, particleColor, effect.changeColor ? secondColor : particleColor);
    });
    if (effect.inner) {
      spherePoints(30).forEach((point) => {
        addParticle(particles, x, y, radius * effect.inner, [...point, '#fff2b0'], '#fff2b0');
      });
    }
    if (effect.inner2) {
      spherePoints(16).forEach((point) => {
        addParticle(particles, x, y, radius * effect.inner2, [...point, '#ff9ec4'], '#ff9ec4');
      });
    }

    bursts.push({ x, y, effect, particles, age: 0 });
    if (bursts.length > 4) bursts.shift();
    flash = Math.min(1, flash + radius / 240);
    flashColor = color;
    smokes.push({ x, y, size: radius * 0.45, age: 0 });
    if (smokes.length > 16) smokes.shift();
  }

  function burstRadius(type) {
    return type === 'script' ? 250
      : type === 'penguin' ? 110
        : type === 'heart' ? 120
          : type === 'text' || type === 'year' ? 180
            : type === 'tiny' ? random(20, 32)
              : random(90, 156);
  }

  function visibleBounds() {
    const rect = canvas.getBoundingClientRect();
    const left = Math.max(0, rect.left);
    const right = Math.min(window.innerWidth, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);

    return {
      left: ((left - rect.left) / rect.width) * WIDTH,
      right: ((right - rect.left) / rect.width) * WIDTH,
      top: ((top - rect.top) / rect.height) * HEIGHT,
      bottom: ((bottom - rect.top) / rect.height) * HEIGHT,
    };
  }

  function burstHorizontalExtent(type) {
    return type === 'script' ? 1.5 : 1;
  }

  function fitBurstRadius(radius, bounds, type) {
    const maxRadius = Math.max(20, Math.min(
      250,
      ((bounds.right - bounds.left) / 2 - 8) / burstHorizontalExtent(type),
      (bounds.bottom - bounds.top) / 2 - 8,
    ));
    return Math.min(radius, maxRadius);
  }

  function safePosition(bounds, radius, xRatio, yRatio, type) {
    const horizontalMargin = radius * burstHorizontalExtent(type);
    const left = bounds.left + horizontalMargin;
    const right = bounds.right - horizontalMargin;
    const top = bounds.top + radius;
    const bottom = bounds.bottom - radius;
    return [
      left + Math.max(0, right - left) * xRatio,
      top + Math.max(0, bottom - top) * yRatio,
    ];
  }

  function launch(x, y, type = choose(types)) {
    if (shells.length >= 4) return;
    const bounds = visibleBounds();
    const radius = fitBurstRadius(burstRadius(type), bounds, type);
    const [safeLeft, safeTop] = safePosition(bounds, radius, 0, 0, type);
    const [safeRight, safeBottom] = safePosition(bounds, radius, 1, 1, type);
    // 手機版首頁的摩天輪佔滿畫面中下方（外圈頂端約 y 292）：自動煙火多半在它上方的天空爆開，
    // 偶爾（約 20%）在矮一點的地方施放；桌機版維持原本的高度範圍。
    const autoRange = mobileWheelQuery?.matches
      ? (Math.random() < 0.8 ? [150, 300] : [300, 460])
      : [230, 565];
    const minY = Math.max(autoRange[0], safeTop);
    const maxY = Math.min(autoRange[1], safeBottom);
    const targetX = Number.isFinite(x)
      ? Math.min(safeRight, Math.max(safeLeft, x))
      : random(safeLeft, safeRight);
    const targetY = Number.isFinite(y)
      ? Math.min(safeBottom, Math.max(safeTop, y))
      : random(minY <= maxY ? minY : safeTop, minY <= maxY ? maxY : safeBottom);

    shells.push({
      x: targetX,
      y: targetY,
      launchX: Math.min(bounds.right - 4, Math.max(bounds.left + 4, targetX + random(-150, 150))),
      launchY: GROUND,
      radius,
      type,
      age: 0,
      flight: random(1.05, 1.4),
      history: [],
    });
  }

  function drawCrayonTrail(history, color, alpha, width, target = ctx) {
    if (history.length < 2) return;

    target.strokeStyle = color;
    target.lineWidth = width;
    target.lineCap = 'round';
    target.globalAlpha = alpha * 0.55;
    target.beginPath();
    target.moveTo(history[0][0], history[0][1]);
    for (let i = 1; i < history.length; i += 1) target.lineTo(history[i][0], history[i][1]);
    target.stroke();

    const [startX, startY] = history[history.length - 2];
    const [endX, endY] = history[history.length - 1];
    const specks = Math.max(2, Math.ceil(Math.hypot(endX - startX, endY - startY) / 2));
    target.fillStyle = color;
    for (let i = 0; i < specks; i += 1) {
      const ratio = Math.random();
      target.globalAlpha = alpha * random(0.25, 0.8);
      target.fillRect(
        startX + (endX - startX) * ratio + random(-width, width),
        startY + (endY - startY) * ratio + random(-width, width),
        random(1, width),
        random(1, width),
      );
    }
  }

  function drawSprite(sprite, x, y) {
    propContext.drawImage(
      crackerImage,
      sprite.sx ?? sprite.x,
      sprite.sy ?? sprite.y,
      sprite.w,
      sprite.h,
      x,
      y,
      sprite.w,
      sprite.h,
    );
  }

  function drawProps() {
    propContext.clearRect(0, 0, WIDTH, HEIGHT);
    if (!crackerImage.complete || !crackerImage.naturalWidth) return;
    fountains.forEach((fountain, index) => {
      if (fountain.off) return;
      const position = fountainPosition(fountain, index);
      drawSprite(fountain, position.x, position.y);
    });
    propContext.save();
    sparks.forEach((spark) => {
      drawCrayonTrail(
        spark.history,
        spark.color,
        1 - (spark.age / spark.life) ** 2,
        2.6,
        propContext,
      );
    });
    propContext.restore();
    rocketSlots.forEach((slot) => {
      if (!slot.off && slot.wait <= 0) drawSprite(slot, slot.x, slot.y);
    });
    rockets.forEach((rocket) => {
      propContext.save();
      propContext.translate(rocket.cx, rocket.cy);
      propContext.rotate(rocket.angle);
      drawSprite(rocket.slot, -rocket.slot.w / 2, -rocket.slot.h / 2);
      propContext.restore();
    });
  }

  function hitTest(item, x, y) {
    const pad = 12;
    return x >= item.x - pad && x <= item.x + item.w + pad
      && y >= item.y - pad && y <= item.y + item.h + pad;
  }

  // 舞台本身（置中於視窗）的可視範圍：不受工具介紹頁滑入 footer 時舞台往左移的影響，
  // 否則左邊的煙花筒會在滑動時一路被推到右邊
  function stageViewBounds() {
    const scale = canvas.getBoundingClientRect().width / WIDTH || 1;
    const halfView = Math.min(WIDTH / 2, window.innerWidth / 2 / scale);
    return { left: WIDTH / 2 - halfView, right: WIDTH / 2 + halfView };
  }

  function fountainPosition(fountain, index) {
    const bounds = stageViewBounds();
    const x = index === 0
      ? Math.max(fountain.x, bounds.left + (bounds.left > 0 ? 130 : 8))
      : Math.min(fountain.x, bounds.right - fountain.w - 8);
    const offset = x - fountain.x;
    return { ...fountain, x, mouthX: fountain.mouthX + offset };
  }

  function launchRocket(slot) {
    const type = choose(types);
    const bounds = visibleBounds();
    const radius = fitBurstRadius(burstRadius(type), bounds, type);
    const [left, top] = safePosition(bounds, radius, 0, 0, type);
    const [right, bottom] = safePosition(bounds, radius, 1, 1, type);
    const startX = slot.x + slot.w / 2;
    const targetX = random(left, Math.max(left, right));
    const targetY = random(
      Math.min(Math.max(200, top), bottom),
      Math.min(540, bottom),
    );

    slot.wait = 2.5;
    rockets.push({
      slot,
      type,
      radius,
      startX,
      startY: slot.y + slot.h / 2,
      controlX: startX + random(-260, 260),
      controlY: random(400, 650),
      targetX,
      targetY,
      cx: startX,
      cy: slot.y + slot.h / 2,
      angle: 0,
      age: 0,
      flight: random(1.1, 1.6),
      history: [],
    });
  }

  function igniteCracker(x, y) {
    const slot = rocketSlots.find((item) => !item.off && hitTest(item, x, y));
    const fountainIndex = fountains.findIndex((item, index) => !item.off && hitTest(fountainPosition(item, index), x, y));
    const fountain = fountains[fountainIndex];
    if (!slot && !fountain) return false;

    if (reducedMotion) {
      drawReducedMotionScene();
      if (slot) {
        const type = choose(types);
        const bounds = visibleBounds();
        const radius = fitBurstRadius(burstRadius(type), bounds, type);
        const [left, top] = safePosition(bounds, radius, 0, 0, type);
        const [right, bottom] = safePosition(bounds, radius, 1, 1, type);
        drawStaticBurst(
          random(left, Math.max(left, right)),
          random(Math.min(Math.max(200, top), bottom), Math.min(540, bottom)),
          radius,
          choose(palette),
          type,
        );
      } else {
        const position = fountainPosition(fountain, fountainIndex);
        drawStaticBurst(
          position.mouthX,
          position.mouthY - 200,
          110,
          choose(palette),
          'yanagi',
        );
      }
    } else if (slot) {
      if (slot.wait <= 0) launchRocket(slot);
    } else if (fountain.time <= 0) {
      fountain.time = 3;
    }
    return true;
  }

  function updateCrackers(delta) {
    rocketSlots.forEach((slot) => { slot.wait -= delta; });

    rockets = rockets.filter((rocket) => {
      rocket.age += delta;
      const progress = Math.min(1, rocket.age / rocket.flight);
      const t = progress ** 1.35;
      const u = 1 - t;
      rocket.cx = u * u * rocket.startX + 2 * u * t * rocket.controlX + t * t * rocket.targetX;
      rocket.cy = u * u * rocket.startY + 2 * u * t * rocket.controlY + t * t * rocket.targetY;
      const dx = u * (rocket.controlX - rocket.startX) + t * (rocket.targetX - rocket.controlX);
      const dy = u * (rocket.controlY - rocket.startY) + t * (rocket.targetY - rocket.controlY);
      rocket.angle = Math.atan2(dx, -dy);

      const tail = rocket.slot.h / 2;
      rocket.history.push([
        rocket.cx - Math.sin(rocket.angle) * tail,
        rocket.cy + Math.cos(rocket.angle) * tail,
      ]);
      if (rocket.history.length > 10) rocket.history.shift();
      drawCrayonTrail(rocket.history, '#ffd890', 0.9, 4);

      if (progress < 1) return true;
      burst(rocket.targetX, rocket.targetY, rocket.type, rocket.radius);
      return false;
    });

    fountains.forEach((fountain, index) => {
      if (fountain.time <= 0) return;
      const position = fountainPosition(fountain, index);
      fountain.time -= delta;
      fountain.pending += delta * 70;
      const power = Math.max(0.35, Math.min(1, fountain.time / 0.5));
      for (; fountain.pending >= 1; fountain.pending -= 1) {
        sparks.push({
          x: position.mouthX + random(-10, 10),
          y: position.mouthY,
          vx: random(-135, 135),
          vy: -random(280, 600) * power,
          color: choose(['#ffb800', '#ffc928', '#ffd84a', '#ffe88a']),
          age: 0,
          life: random(1.2, 2),
          history: [[position.mouthX, position.mouthY]],
        });
      }
    });

    sparks = sparks.filter((spark) => {
      spark.age += delta;
      if (spark.age >= spark.life) return false;
      spark.vx *= Math.exp(-0.35 * delta);
      spark.vy += 430 * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      spark.history.push([spark.x, spark.y]);
      if (spark.history.length > 9) spark.history.shift();
      return true;
    });
  }

  function drawStaticBurst(x, y, radius, color, type) {
    const effect = effects[type];
    const layers = [{
      radius,
      points: shapePoints(effect.shape || type, color),
    }];
    if (effect.inner) {
      layers.push({
        radius: radius * effect.inner,
        points: spherePoints(30).map(([px, py]) => [px, py, '#fff2b0']),
      });
    }
    if (effect.inner2) {
      layers.push({
        radius: radius * effect.inner2,
        points: spherePoints(16).map(([px, py]) => [px, py, '#ff9ec4']),
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.75;

    layers.forEach((layer) => {
      layer.points.forEach((point) => {
        ctx.fillStyle = point[2] || color;
        ctx.beginPath();
        ctx.arc(x + point[0] * layer.radius, y + point[1] * layer.radius, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    ctx.restore();

    if (effect.senrin) {
      spherePoints(effect.count).forEach((point, index) => {
        if (index % 2 === 0) drawStaticBurst(x + point[0] * radius, y + point[1] * radius, radius * 0.12, color, 'tiny');
      });
    }
  }

  function drawReducedMotionScene() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    if (hasCrackers) {
      drawProps();
      return;
    }
    const bounds = visibleBounds();
    [
      ['kiku', 112, '#ff9ec4', 0.12, 0.64],
      ['wa', 100, '#5fc8ff', 0.38, 0.38],
      ['yanagi', 118, '#b98cff', 0.64, 0.58],
      ['heart', 95, '#ffd23f', 0.88, 0.42],
    ].forEach(([type, size, color, xRatio, yRatio]) => {
      const radius = fitBurstRadius(size, bounds, type);
      const [x, y] = safePosition(bounds, radius, xRatio, yRatio, type);
      drawStaticBurst(x, y, radius, color, type);
    });
  }

  function draw(now) {
    if (now - lastDraw < FRAME_INTERVAL) {
      frame = window.requestAnimationFrame(draw);
      return;
    }
    const delta = Math.min(0.05, (now - lastFrame) / 1000);
    lastDraw = now;
    lastFrame = now;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    smokes = smokes.filter((smoke) => {
      smoke.age += delta;
      smoke.x += delta * 9;
      smoke.y -= delta * 4;
      if (smoke.age > 8) return false;
      const progress = smoke.age / 8;
      const radius = smoke.size * (1 + progress * 1.5);
      const gradient = ctx.createRadialGradient(smoke.x, smoke.y, 0, smoke.x, smoke.y, radius);
      gradient.addColorStop(0, `rgba(205, 210, 230, ${0.08 * (1 - progress)})`);
      gradient.addColorStop(1, 'rgba(205, 210, 230, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(smoke.x - radius, smoke.y - radius, radius * 2, radius * 2);
      return true;
    });

    ctx.globalCompositeOperation = 'lighter';
    if (flash > 0.01) {
      ctx.globalAlpha = flash * 0.055;
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      flash *= Math.exp(-3 * delta);
    }

    shells = shells.filter((shell) => {
      shell.age += delta;
      const progress = Math.min(1, shell.age / shell.flight);
      const ease = 1 - (1 - progress) ** 2.2;
      const x = shell.launchX + (shell.x - shell.launchX) * ease + Math.sin(shell.age * 25) * 2;
      const y = shell.launchY + (shell.y - shell.launchY) * ease;
      shell.history.push([x, y]);
      if (shell.history.length > 9) shell.history.shift();
      drawCrayonTrail(shell.history, '#ffd890', 0.9, 2.2);
      ctx.fillStyle = '#fff0bd';
      ctx.globalAlpha = 0.9;
      ctx.fillRect(x - 2, y - 2, 4, 4);

      if (progress >= 1) {
        burst(shell.x, shell.y, shell.type, shell.radius);
        return false;
      }
      return true;
    });

    bursts = bursts.filter((current) => {
      current.age += delta;
      const { effect } = current;
      if (current.age >= effect.life) {
        if (effect.senrin) {
          current.particles.forEach((particle, index) => {
            scheduledSeeds.push({
              x: particle.x,
              y: particle.y,
              at: now + index * 90,
            });
          });
          if (scheduledSeeds.length > 32) scheduledSeeds = scheduledSeeds.slice(-32);
        }
        return false;
      }
      const fade = Math.max(0, 1 - Math.max(0, current.age - effect.life * 0.45) / (effect.life * 0.55));
      const drag = Math.exp(-effect.drag * delta);
      const recording = Math.floor(current.age * 14) !== Math.floor((current.age - delta) * 14);

      if (current.age < 0.3) {
        const radius = 85;
        const glow = ctx.createRadialGradient(current.x, current.y, 0, current.x, current.y, radius);
        glow.addColorStop(0, 'rgba(255, 250, 230, 0.65)');
        glow.addColorStop(1, 'rgba(255, 250, 230, 0)');
        ctx.globalAlpha = 1 - current.age / 0.3;
        ctx.fillStyle = glow;
        ctx.fillRect(current.x - radius, current.y - radius, radius * 2, radius * 2);
      }

      current.particles.forEach((particle) => {
        particle.vx *= drag;
        particle.vy = particle.vy * drag + effect.gravity * delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        if (recording) {
          particle.history.push([particle.x, particle.y]);
          if (particle.history.length > effect.trail + 1) particle.history.shift();
        }

        const alpha = fade * (effect.glitter && Math.random() < 0.2 ? 0.28 : 1);
        const color = current.age > effect.life * 0.5 ? particle.color2 : particle.color;
        drawCrayonTrail(particle.history, color, alpha * 0.85, 2.8);
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * 0.18;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      return true;
    });

    let spawnedSeeds = 0;
    scheduledSeeds = scheduledSeeds.filter((seed) => {
      if (seed.at > now || spawnedSeeds >= 2) return true;
      burst(seed.x, seed.y, 'tiny', random(24, 36));
      spawnedSeeds += 1;
      return false;
    });

    if (hasCrackers) {
      layoutProps(false);
      updateCrackers(delta);
      drawProps();
    }

    frame = window.requestAnimationFrame(draw);
  }

  function scheduleLaunch() {
    if (!active || document.hidden) return;
    launchTimer = window.setTimeout(() => {
      launch();
      scheduleLaunch();
    }, random(1250, 1950));
  }

  function activate() {
    if (active || !isNightMode() || document.hidden) return;
    active = true;
    canvas.style.display = 'block';
    if (propCanvas) propCanvas.style.display = 'block';
    layoutProps();
    if (reducedMotion) {
      drawReducedMotionScene();
      return;
    }
    lastFrame = performance.now();
    lastDraw = 0;
    if (!hasCrackers) launch();
    frame = window.requestAnimationFrame(draw);
    if (!hasCrackers) scheduleLaunch();
  }

  function deactivate() {
    if (!active) return;
    active = false;
    window.cancelAnimationFrame(frame);
    window.clearTimeout(launchTimer);
    shells = [];
    bursts = [];
    smokes = [];
    scheduledSeeds = [];
    rockets = [];
    sparks = [];
    rocketSlots.forEach((slot) => { slot.wait = 0; });
    fountains.forEach((fountain) => { fountain.time = 0; fountain.pending = 0; });
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    if (propContext) propContext.clearRect(0, 0, WIDTH, HEIGHT);
    canvas.style.display = '';
    if (propCanvas) propCanvas.style.display = '';
  }

  function isNightMode() {
    return document.documentElement.classList.contains('is-night')
      || document.body.classList.contains('is-night');
  }

  function syncTheme() {
    if (isNightMode() && !document.hidden) activate();
    else deactivate();
  }

  const fireworksStage = document.querySelector(hasCrackers ? '#stage' : '.home-stage');
  fireworksStage?.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !isNightMode()) return;
    if (event.target instanceof Element && event.target.closest('a, button, .home-character-window')) return;

    const bounds = canvas.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) return;

    const x = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
    const y = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
    if (hasCrackers) {
      igniteCracker(x, y);
      return;
    }
    if (performance.now() - lastClickAt < 350) return;
    if (y > GROUND - 250) return;

    const type = clickStyles[clickStyleIndex % clickStyles.length];
    if (!reducedMotion && shells.length >= 4) return;
    lastClickAt = performance.now();
    clickStyleIndex += 1;
    if (reducedMotion) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const bounds = visibleBounds();
      const radius = fitBurstRadius(burstRadius(type), bounds, type);
      const [safeLeft, safeTop] = safePosition(bounds, radius, 0, 0, type);
      const [safeRight, safeBottom] = safePosition(bounds, radius, 1, 1, type);
      drawStaticBurst(
        Math.min(safeRight, Math.max(safeLeft, x)),
        Math.min(safeBottom, Math.max(safeTop, y)),
        radius,
        '#ffd23f',
        type,
      );
      return;
    }
    launch(x, y, type);
  });

  window.addEventListener('resize', () => {
    layoutProps();
    if (active && reducedMotion) drawReducedMotionScene();
  });
  const themeObserver = new MutationObserver(syncTheme);
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', syncTheme);
  syncTheme();
})();
