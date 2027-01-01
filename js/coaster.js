// Hero roller coaster. The train is a bead on a wire under gravity with a little
// rolling friction, in real metres and seconds. Drag a handle to reshape the track.
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('coaster'), ctx = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = 9.8, MU = 0.045, TOP = 46, LOW = 2, STEP = 2, CHAIN = 15;
  const INK = '#0e1626', STEEL = '#1b2740', LIT = '#ffe6cc';
  const PE = '#7db4dc', KE = '#f0a24a', HEAT = '#dc5a38';
  let W = 0, H = 0, ground = 0, m = 10, narrow = null;
  let nodes = [], xs = 0, ys = [], arc = [];
  let back, rails;
  let s = 0, v = CHAIN, riding = false, E = 0, heat = 0, launchX = 0, stuck = 0;
  let playing = !calm, seen = true, last = 0, msg = '';

  const wide = [[.52, 41], [.635, 9], [.75, 29], [.855, 6], [.94, 19]];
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
    const sky = g.createLinearGradient(0, 0, 0, ground);       // dusk
    [[0, '#14213b'], [.38, '#33507a'], [.66, '#86829a'], [.85, '#dd9f83'], [1, '#f7cb9b']].forEach(c => sky.addColorStop(...c));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const gx = W * .7, glow = g.createRadialGradient(gx, ground, 0, gx, ground, W * .5);
    glow.addColorStop(0, '#ffe9c4b0'); glow.addColorStop(1, '#ffe9c400');
    g.fillStyle = glow; g.fillRect(0, 0, W, ground);
    // ridges: jagged, paler with distance, haze pooling at each foot
    const u = (narrow ? 330 : ground) / 800;
    const ridge = (x, k, a) => a * (.55 * Math.sin(x / (230 * k) + k * 9) + .28 * Math.sin(x / (97 * k) + k * 4) + .12 * Math.sin(x / (37 * k)) + .05 * Math.sin(x / (13 * k) + 2));
    [[185, 1.5, 95, '#a8899a', '#e0a98f'], [112, 1.1, 66, '#77708d', '#b88f8e'], [52, .8, 40, '#474f70', '#6f6a82']].forEach(([h, k, a, top, foot]) => {
      const c = g.createLinearGradient(0, ground - (h + a) * u, 0, ground);
      c.addColorStop(0, top); c.addColorStop(1, foot);
      poly(g, c, x => ground - (h + ridge(x, k, a)) * u);
    });
    // treeline
    g.fillStyle = '#1a253b'; g.beginPath(); g.moveTo(0, ground + 2);
    for (let x = 0, i = 0; x < W + 9; x += 9, i++) { const h = (11 + (i * 53 % 7) + 5 * Math.sin(i / 11)) * (narrow ? .7 : 1); g.lineTo(x, ground - h * .35); g.lineTo(x + 4.5, ground - h); }
    g.lineTo(W, ground + 2); g.fill();
    g.fillStyle = INK; g.fillRect(0, ground, W, H - ground);
  }
  function trackLayer(g) {
    const gap = narrow ? 26 : 34, bay = narrow ? 34 : 44;
    g.lineCap = 'round'; g.strokeStyle = STEEL;
    for (let x = -40; x < W + 40; x += gap) {                  // steel lattice
      const y = Y(hAt(x)) + 5, y2 = Y(hAt(x + gap)) + 5;
      g.lineWidth = narrow ? 1.6 : 2.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, ground + 2); g.stroke();
      g.lineWidth = .9; g.beginPath();
      for (let q = ground, k = 0; q - bay > Math.max(y, y2); q -= bay, k++) { g.moveTo(k % 2 ? x : x + gap, q); g.lineTo(k % 2 ? x + gap : x, q - bay); g.moveTo(x, q - bay); g.lineTo(x + gap, q - bay); }
      g.stroke();
    }
    const line = (off, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); ys.forEach((h, i) => g.lineTo(X0 + i * STEP, Y(h) + off)); g.stroke(); };
    line(5, narrow ? 3.5 : 5, STEEL); line(0, narrow ? 2 : 2.6, LIT);
  }

  // Energy per kilogram along the track, drawn straight below it on the same x axis
  function plotLayer(g) {
    const [top, base] = plot(), a = nodes[0].x * W, E0 = 4.5 + G * nodes[0].h, k = (base - top) / (G * TOP + 4.5);
    let end = W;
    for (let x = a; x < W; x += 2) if (hAt(x) > reach(x)) { end = x; break; }
    const area = (lo, hi, c) => {
      g.fillStyle = c; g.beginPath();
      for (let x = a; x <= end; x += 2) g.lineTo(x, base - lo(x) * k);
      for (let x = end; x >= a; x -= 2) g.lineTo(x, base - hi(x) * k);
      g.fill();
    };
    const pe = x => G * hAt(x), heat = x => MU * G * (x - a) / m;
    area(() => 0, pe, PE); area(pe, x => Math.max(pe(x), E0 - heat(x)), KE); area(x => E0 - heat(x), () => E0, HEAT);
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.beginPath(); g.moveTo(a, base + .5); g.lineTo(W, base + .5); g.stroke();
    g.fillStyle = '#c3c9d6'; g.font = '500 14px Archivo, sans-serif'; g.textAlign = 'left'; g.fillText('Energy at each point on the track', a, top - 11);
    if (end < W) { g.fillStyle = '#fff'; g.textAlign = end > W - 125 ? 'right' : 'left'; g.fillText('Train stops here', end + (end > W - 125 ? -8 : 10), top + 16); }
  }
  const plot = () => narrow ? [ground + 32, H - 124] : [ground + 40, H - 24];

  function build() {
    const n = Math.ceil((W + 220) / STEP);
    ys = Array.from({ length: n }, (_, i) => curve(X0 + i * STEP));
    arc = [0];
    for (let i = 1; i < n; i++) arc[i] = arc[i - 1] + Math.hypot(STEP, (ys[i] - ys[i - 1]) * m);
    rails = layer(g => { trackLayer(g); plotLayer(g); });
    nodes.forEach((n, i) => {
      n.el.style.left = n.x * W + 'px';
      n.el.style.top = Math.min(Y(n.h) + 34, ground - 12) + 'px';
      n.el.setAttribute('aria-valuenow', Math.round(n.h));
      n.el.setAttribute('aria-valuetext', Math.round(n.h) + ' metres');
      n.el.classList.toggle('high', i > 0 && n.h > reach(n.x * W));
    });
  }
  // Greatest height the train can still reach at x, after friction from the first drop
  const reach = x => nodes[0].h + .45 - MU * (x - nodes[0].x * W) / m;

  function resize() {
    W = cv.clientWidth; H = cv.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d;
    const was = narrow; narrow = W <= 900;
    ground = H - (narrow ? 232 : 176);
    m = narrow ? 6 : (ground - 92) / (TOP + 1);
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
      say('Not enough energy to clear that hill. Lower it, or raise the first drop.');
      if (stuck > 7) restart();
    }
    if (x > W + 80 || s <= 1) restart();
  }

  function car(q, lead) {
    const x = xAt(q), a = Math.atan2((hAt(x - 4) - hAt(x + 4)) * m, 8), k = narrow ? .72 : 1;
    ctx.save(); ctx.translate(x, Y(hAt(x))); ctx.rotate(a); ctx.scale(k, k);
    ctx.fillStyle = INK;
    for (const px of [-8, 5]) { ctx.beginPath(); disc(ctx, px, -18.5, 3.6); ctx.fill(); ctx.fillRect(px - 4, -15, 8, 7); }
    ctx.fillStyle = '#e9edf3'; ctx.beginPath(); ctx.moveTo(-17, -12); ctx.lineTo(-17, -4);
    if (lead) { ctx.lineTo(25, -4); ctx.quadraticCurveTo(24, -10, 11, -12); } else { ctx.lineTo(17, -4); ctx.lineTo(17, -12); }
    ctx.fill();
    ctx.fillStyle = HEAT; ctx.fillRect(-17, -7.5, lead ? 39 : 34, 2);
    ctx.fillStyle = INK; ctx.beginPath(); disc(ctx, -10, -2.5, 3); disc(ctx, 10, -2.5, 3); ctx.fill();
    ctx.restore();
  }
  function arrow(x, y, a, L) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = ctx.fillStyle = '#fff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L - 6, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(L - 10, -5); ctx.lineTo(L - 10, 5); ctx.fill(); ctx.restore();
  }
  function draw() {
    if (!back) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    const d = cv.width / W; ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.drawImage(rails, 0, 0, W, H);
    // energy line: hills that poke above it cannot be crossed
    const a = nodes[0].x * W;
    ctx.setLineDash([5, 6]); ctx.lineCap = 'butt'; ctx.lineWidth = 1.4; ctx.strokeStyle = '#ffffffd0';
    ctx.beginPath(); ctx.moveTo(a, Y(reach(a))); ctx.lineTo(W, Y(reach(W))); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '500 14px Archivo, sans-serif';
    ctx.fillText('Maximum height the train can reach', W - 16, Y(reach(W - 235)) - 9);
    ctx.font = '600 14px Archivo, sans-serif';
    for (const n of nodes) {                                 // measured heights
      const y = Math.min(Y(n.h) + 34, ground - 12) + 5, right = n.x * W < W - 75;
      ctx.textAlign = right ? 'left' : 'right';
      const lx = n.x * W + (right ? 23 : -23), t = Math.round(n.h) + ' m', w = ctx.measureText(t).width;
      ctx.fillStyle = '#0e1626d9'; ctx.fillRect(right ? lx - 4 : lx - w - 4, y - 14, w + 8, 19);
      ctx.fillStyle = '#fff'; ctx.fillText(t, lx, y);
    }
    const c = narrow ? 28 : 39, x = xAt(s), px = xAt(s + c);
    car(s - c, false); car(s, false); car(s + c, true);
    const dir = v < 0 ? Math.PI : 0, tilt = Math.atan2((hAt(px - 4) - hAt(px + 4)) * m, 8), nose = narrow ? 22 : 31;
    if (Math.abs(v) > 1) arrow(px + Math.cos(tilt) * nose + Math.sin(tilt) * 9, Y(hAt(px)) + Math.sin(tilt) * nose - Math.cos(tilt) * 9, tilt + dir, 12 + Math.abs(v) * (narrow ? 1.6 : 2.6));
    if (x >= a && x < W) {                                   // you are here, on the graph
      const [top, base] = plot();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, top - 5); ctx.lineTo(x, base + 5); ctx.stroke();
    }

    const pe = G * hAt(x), ke = v * v / 2;
    if (riding) heat = Math.max(0, E - pe - ke);
    const put = (id, n) => { $(id).textContent = Math.round(n); };
    put('speed', Math.abs(v)); put('height', hAt(x)); put('e-pe', pe); put('e-ke', ke); put('e-heat', heat);
  }

  function frame(t) {
    if (!playing || !seen) { last = 0; return; }
    const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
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
  document.fonts?.ready.then(() => { build(); draw(); });
})();
