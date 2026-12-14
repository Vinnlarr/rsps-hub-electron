// Seasonal christmas layer: snowfall plus santa hat on the logo.
// Not player-toggleable. Runs by date only: off from 6 January 00:00 local.
(function () {
  const now = new Date();
  const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const start = new Date(y, 11, 1);          // 1 Dec
  const end   = new Date(y + 1, 0, 6);       // 6 Jan, 00:00
  if (now < start || now >= end) return;

  document.body.classList.add('xmas');

  const canvas = document.createElement('canvas');
  canvas.id = 'xmas-snow';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Pre-render a few six-armed crystal sprites so animation is just drawImage.
  function makeSprite(size, variant) {
    const c = document.createElement('canvas');
    const px = Math.ceil(size * 2 * dpr);
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2);
    g.scale(dpr, dpr);
    g.strokeStyle = '#f2f6ff';
    g.lineCap = 'round';
    g.lineWidth = Math.max(0.7, size / 9);
    const R = size * 0.95;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((Math.PI / 3) * i);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(R, 0);
      // side branches, shape depends on variant
      const branches = variant === 0 ? [0.55] : variant === 1 ? [0.4, 0.7] : [0.65];
      for (const b of branches) {
        const bl = R * (variant === 2 ? 0.34 : 0.28);
        g.moveTo(R * b, 0); g.lineTo(R * b + bl * 0.7, bl);
        g.moveTo(R * b, 0); g.lineTo(R * b + bl * 0.7, -bl);
      }
      if (variant === 2) { g.moveTo(R, 0); g.lineTo(R + 0, 0); }
      g.stroke();
      g.restore();
    }
    return c;
  }
  const SIZES = [3, 4.5, 6.5];
  const sprites = [];
  for (const sz of SIZES) for (let v = 0; v < 3; v++) sprites.push({ img: makeSprite(sz, v), sz });

  const COUNT = 70;
  const flakes = [];
  function flake(top) {
    const sp = sprites[Math.floor(Math.random() * sprites.length)];
    const depth = sp.sz / 6.5;           // bigger flakes fall a bit faster
    return {
      sp,
      x: Math.random() * w,
      y: top ? -20 : Math.random() * h,
      v: 22 + depth * 30 + Math.random() * 14,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.4 + Math.random() * 0.8,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.9,
      bx: 0, by: 0,                     // blown velocity from the mouse
      a: 0.5 + Math.random() * 0.4
    };
  }
  for (let i = 0; i < COUNT; i++) flakes.push(flake(false));

  // Mouse wind: flakes near the cursor get pushed the way the cursor moves.
  const RADIUS = 120;
  let mx = null, my = null, mt = 0;
  window.addEventListener('mousemove', (e) => {
    const t = performance.now();
    if (mx !== null) {
      const dtm = Math.max((t - mt) / 1000, 0.008);
      const vx = (e.clientX - mx) / dtm;
      const vy = (e.clientY - my) / dtm;
      for (const f of flakes) {
        const dx = f.x - e.clientX, dy = f.y - e.clientY;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < RADIUS) {
          const k = (1 - d / RADIUS) * 0.12;
          f.bx = Math.max(-700, Math.min(700, f.bx + vx * k));
          f.by = Math.max(-700, Math.min(700, f.by + vy * k));
          f.rotSpeed += (vx > 0 ? 1 : -1) * k * 2;
        }
      }
    }
    mx = e.clientX; my = e.clientY; mt = t;
  });

  let last = performance.now();
  let running = true;
  function frame(t) {
    if (!running) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      const damp = Math.exp(-2.2 * dt);
      f.bx *= damp; f.by *= damp;
      f.y += (f.v + f.by) * dt;
      f.sway += f.swaySpeed * dt;
      f.x += (Math.sin(f.sway) * 12 + f.bx) * dt;
      f.rot += f.rotSpeed * dt;
      if (f.y > h + 20) Object.assign(f, flake(true));
      if (f.x < -20) f.x = w + 20; else if (f.x > w + 20) f.x = -20;
      const half = f.sp.img.width / dpr / 2;
      ctx.globalAlpha = f.a;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.drawImage(f.sp.img, -half, -half, half * 2, half * 2);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);


  // Clickable cursor: the app styles clickables with cursor:pointer in many places.
  // Collect every selector that does, then give them the tree instead of the hand.
  function installClickCursor() {
    const sels = new Set(['a[href]', 'summary', '[role="button"]',
      '[style*="cursor:pointer"]', '[style*="cursor: pointer"]']);
    function walk(rules) {
      for (const r of rules) {
        if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
        if (r.style && r.style.cursor === 'pointer' && r.selectorText) {
          for (const part of r.selectorText.split(',')) {
            const sel = part.trim();
            if (sel && !/::?(before|after)/.test(sel)) sels.add(sel);
          }
        }
      }
    }
    for (const sheet of document.styleSheets) {
      try { walk(sheet.cssRules); } catch (e) { /* cross-origin sheet, skip */ }
    }
    const st = document.createElement('style');
    st.id = 'xmas-click-cursor';
    const list = Array.from(sels).map(x => 'body.xmas ' + x).join(',\n');
    st.textContent = list + " { cursor: url('seasonal/christmas-tree.png') 13 3, pointer !important; }";
    document.head.appendChild(st);
  }
  if (document.readyState === 'complete') installClickCursor();
  else window.addEventListener('load', installClickCursor);

  // Pause when the window is hidden or minimised.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
})();
