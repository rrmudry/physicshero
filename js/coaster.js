// Hero roller coaster. The train is a bead on a wire under gravity with a little
// rolling friction, in real metres and seconds. Drag a handle to reshape the track.
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('coaster'), hero = $('hero'), ctx = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = 9.8, MU = 0.045, TOP = 46, LOW = 2, STEP = 2, CHAIN = 15;
  const INK = '#141a3c', RED = '#e2372f', SUN = '#ffd23d';
  let W = 0, H = 0, ground = 0, m = 10, narrow = null, oy = 0;
  let nodes = [], xs = 0, ys = [], arc = [];
  let back, rails;
  let s = 0, v = CHAIN, riding = false, E = 0, heat = 0, launchX = 0, stuck = 0;
  let playing = !calm, seen = true, last = 0, msg = '';

  const wide = [[.535, 41], [.64, 9], [.75, 29], [.855, 6], [.945, 19]];
  const slim = [[.2, 40], [.45, 8], [.7, 27], [.92, 6]];

  function setNodes() {
    nodes = (narrow ? slim : wide).map(([x, h], i) => ({ x, h, peak: i % 2 === 0 }));
    $('handles').innerHTML = '';
    nodes.forEach((n, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'handle'; n.el = b;
      b.setAttribute('role', 'slider');
      b.setAttribute('aria-orientation', 'vertical');
      b.setAttribute('aria-label', i ? (n.peak ? 'Hill ' : 'Dip ') + (1 + i >> 1) + ' height' : 'First drop height');
      b.setAttribute('aria-valuemin', LOW); b.setAttribute('aria-valuemax', TOP);
      let grab = 0;
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); grab = e.clientY + n.h * m; };
      b.onpointermove = e => { if (b.hasPointerCapture(e.pointerId)) raise(n, (grab - e.clientY) / m); };
      b.onkeydown = e => {
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
        if (d) { e.preventDefault(); raise(n, n.h + d); }
      };
      $('handles').append(b);
    });
  }
  function raise(n, h) {
    n.h = Math.max(LOW, Math.min(TOP, h));
    const x = xAt(s), before = hAt(x);
    build();
    s = sAt(x);
    if (riding) E += G * (hAt(x) - before);   // moving the track does work on the train
    say('');
    draw();
  }

  // Track height in metres at pixel x: smooth, flat at every handle
  function curve(x) {
    const p = [{ x: -90, h: 3 }, ...(narrow ? [] : [{ x: W * .33, h: 4 }]), ...nodes.map(n => ({ x: n.x * W, h: n.h })), { x: W + 130, h: nodes.at(-1).peak ? 5 : 15 }];
    let i = 0;
    while (i < p.length - 2 && x > p[i + 1].x) i++;
    const t = Math.max(0, Math.min(1, (x - p[i].x) / (p[i + 1].x - p[i].x)));
    return p[i].h + (p[i + 1].h - p[i].h) * t * t * (3 - 2 * t);
  }
  const X0 = -90;
  const Y = h => ground - h * m;
  const hAt = x => { const f = Math.max(0, Math.min(ys.length - 1.001, (x - X0) / STEP)), i = f | 0; return ys[i] + (ys[i + 1] - ys[i]) * (f - i); };
  const sAt = x => { const f = Math.max(0, Math.min(arc.length - 1.001, (x - X0) / STEP)), i = f | 0; return arc[i] + (arc[i + 1] - arc[i]) * (f - i); };
  function xAt(q) {
    let a = 0, b = arc.length - 1;
    while (b - a > 1) { const c = a + b >> 1; arc[c] > q ? b = c : a = c; }
    return X0 + STEP * (a + Math.max(0, Math.min(1, (q - arc[a]) / (arc[b] - arc[a]))));
  }

  function layer(fn) {
    const c = document.createElement('canvas'), d = cv.width / W;
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d'); g.scale(d, d); fn(g);
    return c;
  }
  const poly = (g, fill, f) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); };
  const disc = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };

  function scenery(g) {
    const sky = g.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#6ec6ff'); sky.addColorStop(1, '#d9f2ff');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sun, behind the big drop
    const sx = W * (narrow ? .47 : .655), sy = H * (narrow ? .36 : .4), r = narrow ? 34 : 56;
    g.fillStyle = '#ffffff40'; g.beginPath(); disc(g, sx, sy, r * 1.9); g.fill();
    g.fillStyle = '#fff3b8'; g.beginPath(); disc(g, sx, sy, r); g.fill();
    // three ranges, paler with distance
    const u = ground / 800;
    poly(g, '#b4def0', x => ground - (150 + 70 * Math.sin(x / 210 + 1) + 34 * Math.sin(x / 83)) * u);
    poly(g, '#8dcfb9', x => ground - (88 + 46 * Math.sin(x / 170 + 4) + 14 * Math.sin(x / 61)) * u);
    poly(g, '#74c98b', x => ground - (34 + 24 * Math.sin(x / 240 + 2)) * u);
    poly(g, '#5cc46f', () => ground);
    g.fillStyle = '#4db361'; g.fillRect(0, ground, W, 5);
    for (let i = 0, x = 20; x < W; i++, x += 46 + (i * 67) % 120) pine(g, x, ground + 3, (30 + (i * 37) % 34) * (narrow ? .7 : 1));
  }
  function pine(g, x, y, h) {
    g.fillStyle = '#7b4a2d'; g.fillRect(x - 3, y - h * .22, 6, h * .22);
    for (let k = 0; k < 3; k++) {
      const b = y - h * (.16 + k * .25), w = h * (.34 - k * .07);
      g.fillStyle = '#2b8c58'; g.beginPath(); g.moveTo(x - w, b); g.lineTo(x, b - h * .42); g.lineTo(x + w, b); g.fill();
      g.fillStyle = '#1f7449'; g.beginPath(); g.moveTo(x, b); g.lineTo(x, b - h * .42); g.lineTo(x - w, b); g.fill();
    }
  }
  function trackLayer(g) {
    const gap = narrow ? 30 : 46;
    g.lineCap = 'round';
    for (let x = -40, i = 0; x < W + 40; x += gap, i++) {       // supports
      const y = Y(hAt(x)) + 9, y2 = Y(hAt(x + gap)) + 9;
      g.strokeStyle = '#f4f7ff'; g.lineWidth = narrow ? 3 : 4.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, ground + 4); g.stroke();
      g.strokeStyle = '#ffffffb0'; g.lineWidth = narrow ? 1.5 : 2;
      g.beginPath();
      for (let q = ground; q - 64 > Math.max(y, y2) - 10; q -= 64) { g.moveTo(x, q); g.lineTo(x + gap, q - 64); g.moveTo(x + gap, q); g.lineTo(x, q - 64); g.moveTo(x, q - 64); g.lineTo(x + gap, q - 64); }
      g.stroke();
    }
    const line = (off, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); ys.forEach((h, i) => g.lineTo(X0 + i * STEP, Y(h) + off)); g.stroke(); };
    line(9, narrow ? 5 : 7, '#a91f2a');
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
    for (let q = 0; q < arc.at(-1); q += 13) { const x = xAt(q), y = Y(hAt(x)); g.moveTo(x, y); g.lineTo(x, y + 9); }
    g.stroke();
    line(0, narrow ? 4 : 5, RED);
  }

  function build() {
    const n = Math.ceil((W + 220) / STEP);
    ys = Array.from({ length: n }, (_, i) => curve(X0 + i * STEP));
    arc = [0];
    for (let i = 1; i < n; i++) arc[i] = arc[i - 1] + Math.hypot(STEP, (ys[i] - ys[i - 1]) * m);
    rails = layer(trackLayer);
    nodes.forEach((n, i) => {
      n.el.style.left = n.x * W + 'px';
      n.el.style.top = oy + Math.min(Y(n.h) + 43, ground - 14) + 'px';
      n.el.setAttribute('aria-valuenow', Math.round(n.h));
      n.el.setAttribute('aria-valuetext', Math.round(n.h) + ' metres');
      n.el.classList.toggle('high', i > 0 && n.h > reach(n.x * W));
    });
  }
  // Greatest height the train can still reach at x, after friction from the first drop
  const reach = x => nodes[0].h + .45 - MU * (x - nodes[0].x * W) / m;

  function resize() {
    W = cv.clientWidth; H = cv.clientHeight; oy = hero.clientHeight - H;
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d;
    const was = narrow; narrow = W <= 900;
    ground = H - (narrow ? 126 : 104);
    m = narrow ? (ground - 70) / (TOP + 4) : (ground - 84) / (TOP + 2);
    if (was !== narrow) setNodes();
    const x = ys.length ? xAt(s) : X0;
    build(); back = layer(scenery);
    s = sAt(x);
    draw();
  }

  function say(t) { if (t !== msg) $('ride-msg').textContent = msg = t; }
  function restart() { s = 0; v = CHAIN; riding = false; stuck = 0; heat = 0; say(''); }

  function step(dt) {
    const x = xAt(s);
    if (!riding) {                                   // chain lift, then let go at the top
      v = CHAIN; s += v * m * dt;
      if (x >= nodes[0].x * W) { riding = true; v = 3; E = v * v / 2 + G * hAt(x); launchX = x; }
      return;
    }
    const e = 1.5, dh = (hAt(x + e) - hAt(x - e)) * m, L = Math.hypot(2 * e, dh);
    const sin = dh / L, cos = 2 * e / L;
    const a = -G * sin, f = MU * G * cos;
    if (Math.abs(v) < .05 && Math.abs(a) <= f) v = 0;
    else v += (a - Math.sign(v) * f) * dt;
    s += v * m * dt;
    if (v < -.5 || v === 0) stuck ||= .001;
    if (stuck) {
      stuck += dt;
      say('Not enough energy for that hill. Lower it, or raise the first drop.');
      if (stuck > 7) restart();
    }
    if (x > W + 80 || s <= 1) restart();
  }

  function car(q, lead) {
    const x = xAt(q), a = Math.atan2((hAt(x - 4) - hAt(x + 4)) * m, 8), k = narrow ? .72 : 1;
    ctx.save(); ctx.translate(x, Y(hAt(x))); ctx.rotate(a); ctx.scale(k, k);
    for (const px of lead ? [-9, 7] : [-8, 8]) {     // riders, arms up on the way down
      ctx.strokeStyle = '#f2b48c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const up = riding && a > .25;
      ctx.beginPath(); ctx.moveTo(px - 3, -24); ctx.lineTo(px - (up ? 10 : 2), up ? -44 : -19); ctx.moveTo(px + 3, -24); ctx.lineTo(px + (up ? 1 : 8), up ? -46 : -19); ctx.stroke();
      ctx.fillStyle = px < 0 ? '#2f6bff' : '#5b3fd6'; ctx.fillRect(px - 5, -27, 10, 12);
      ctx.fillStyle = '#f2b48c'; ctx.beginPath(); disc(ctx, px, -32, 6.5); ctx.fill();
      ctx.fillStyle = px < 0 ? '#5a2d1c' : INK; ctx.beginPath(); ctx.arc(px, -33, 7, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = lead ? SUN : '#fff';
    ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(-17, -5); ctx.lineTo(lead ? 24 : 19, -5); ctx.quadraticCurveTo(lead ? 30 : 20, -14, lead ? 16 : 20, -21); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lead ? '#e0a800' : '#c9d3ea'; ctx.fillRect(-18, -9, lead ? 42 : 37, 4);
    ctx.fillStyle = INK; ctx.beginPath(); disc(ctx, -11, -3, 5); disc(ctx, 12, -3, 5); ctx.fill();
    ctx.restore();
  }
  function cloud(x, y, r) {
    ctx.fillStyle = '#ffffffd9'; ctx.beginPath();
    disc(ctx, x, y, r); disc(ctx, x + r * 1.1, y - r * .45, r * 1.15); disc(ctx, x + r * 2.3, y, r * .9);
    ctx.rect(x, y, r * 2.3, r * .9); disc(ctx, x, y + r * .0, r);
    ctx.fill();
  }
  let drift = 0;
  function draw() {
    if (!back) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    const d = cv.width / W; ctx.setTransform(d, 0, 0, d, 0, 0);
    for (const [cx, cy, r, sp] of narrow ? [[.1, .1, 16, 5]] : [[.53, .1, 22, 6], [.9, .34, 18, 9], [.05, .6, 20, 7]]) {
      const span = W + 200; cloud((cx * W + drift * sp) % span - 100, cy * H, r);
    }
    ctx.drawImage(rails, 0, 0, W, H);
    // energy line: hills that poke above it cannot be crossed
    const a = nodes[0].x * W;
    ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(a, Y(reach(a)) - 2); ctx.lineTo(W, Y(reach(W))); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.font = '600 15px Outfit, sans-serif';
    ctx.fillText('Hills above this line are too tall', W - 16, Y(reach(W)) - 14);
    const c = narrow ? 33 : 46;
    car(s - c, false); car(s, false); car(s + c, true);

    const pe = G * hAt(xAt(s)), ke = v * v / 2, full = G * TOP + 5;
    if (riding) heat = Math.max(0, E - pe - ke);
    $('e-pe').style.width = 100 * pe / full + '%';
    $('e-ke').style.width = 100 * ke / full + '%';
    $('e-heat').style.width = 100 * heat / full + '%';
    $('speed').textContent = Math.round(Math.abs(v));
  }

  function frame(t) {
    if (!playing || !seen) { last = 0; return; }
    const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t; drift += dt;
    for (let i = 0; i < 12; i++) step(dt / 12);
    draw(); requestAnimationFrame(frame);
  }
  const go = () => { if (!last) requestAnimationFrame(frame); };
  const btn = $('ride');
  const label = () => { btn.textContent = playing ? 'Pause' : 'Ride'; };
  btn.onclick = () => { playing = !playing; label(); if (playing) go(); };
  const vis = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) go(); });
  vis.observe(cv);

  const ro = new ResizeObserver(resize); ro.observe(cv);
  resize();
  s = sAt(nodes[0].x * W * .62);
  label(); draw(); go();
  document.fonts?.ready.then(draw);
})();
