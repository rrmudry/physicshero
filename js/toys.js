// One small working experiment per topic. Each toy returns { step, draw };
// step(dt) returns true while it still needs frames.
(() => {
  const INK = '#0e1626', RED = '#d24a26', BLUE = '#2f6f9f', SUN = '#e9e4d8', GREY = '#b4b9c2';
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text = (g, t, x, y, c = INK, al = 'left', size = 15) => { g.fillStyle = c; g.textAlign = al; g.font = `600 ${size}px Archivo, sans-serif`; g.fillText(t, x, y); };
  const seg = (g, a, b, c, d, col, w = 3) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  function mount(id, make) {
    const cv = $('toy-' + id), g = cv.getContext('2d'), out = $('read-' + id);
    const S = { w: 0, h: 0, g, cv, say: t => { if (out.textContent !== t) out.textContent = t; }, wake };
    let seen = false, last = 0, on = false;
    const toy = make(S);
    function paint() {
      const d = Math.min(devicePixelRatio || 1, 2);
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, S.w, S.h); g.lineCap = 'round'; g.lineJoin = 'round';
      toy.draw();
    }
    function frame(t) {
      const dt = Math.min(.04, last ? (t - last) / 1000 : .016); last = t;
      const more = toy.step(dt); paint();
      if (more && seen) requestAnimationFrame(frame); else { on = false; last = 0; }
    }
    function wake() { if (!on && S.w) { on = true; requestAnimationFrame(frame); } }
    S.at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const size = new ResizeObserver(() => {
      if (!cv.clientWidth) return;
      const d = Math.min(devicePixelRatio || 1, 2);
      S.w = cv.clientWidth; S.h = cv.clientHeight; cv.width = S.w * d; cv.height = S.h * d;
      toy.size?.(); toy.step(0); paint();
    });
    size.observe(cv);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { toy.enter?.(); wake(); } }, { threshold: .3 });
    io.observe(cv);
    document.fonts?.ready.then(() => S.w && paint());
  }

  // Motion: walk on a grid, 1 square = 1 m
  mount('motion', S => {
    const U = 34, { g } = S;
    let path, p, gone;
    const reset = () => { path = [[0, 0], [4, 0], [4, 3]]; p = [0, 0]; gone = 0; };
    reset();
    let leg = 1;
    const o = () => [Math.round(S.w * .28 / U) * U, Math.round(S.h * .74 / U) * U];
    S.cv.addEventListener('click', e => {
      const [x, y] = S.at(e), [ox, oy] = o();
      path.push([Math.round((x - ox) / U), Math.round((oy - y) / U)]); S.wake();
    });
    $('walk-home').onclick = () => { path.push([0, 0]); S.wake(); };
    $('walk-clear').onclick = () => { path = [[0, 0]]; p = [0, 0]; gone = 0; leg = 1; S.wake(); };
    return {
      step(dt) {
        let go = (calm && dt ? 1e3 : 3.5) * dt;
        while (go > 0 && leg < path.length) {
          const t = path[leg], d = Math.hypot(t[0] - p[0], t[1] - p[1]);
          if (d <= go) { p = [...t]; gone += d; go -= d; leg++; }
          else { p = [p[0] + (t[0] - p[0]) * go / d, p[1] + (t[1] - p[1]) * go / d]; gone += go; go = 0; }
        }
        const disp = Math.hypot(...p);
        S.say(`Distance walked: ${gone.toFixed(1)} m. Displacement: ${disp.toFixed(1)} m${disp < .05 && gone > 1 ? '. Back at the start.' : ' from the start.'}`);
        return leg < path.length;
      },
      draw() {
        const [ox, oy] = o(), X = a => ox + a[0] * U, Yy = a => oy - a[1] * U;
        for (let x = ox % U; x < S.w; x += U) seg(g, x, 0, x, S.h, '#e2e1dc', 1);
        for (let y = oy % U; y < S.h; y += U) seg(g, 0, y, S.w, y, '#e2e1dc', 1);
        g.strokeStyle = BLUE; g.lineWidth = 6; g.beginPath();
        path.slice(0, leg).forEach(q => g.lineTo(X(q), Yy(q))); g.lineTo(X(p), Yy(p)); g.stroke();
        for (const q of path.slice(leg)) dot(g, X(q), Yy(q), 5, '#9dbdd3');
        const x = X(p), y = Yy(p), L = Math.hypot(x - ox, y - oy);
        if (L > 22) {
          const ux = (x - ox) / L, uy = (y - oy) / L, ex = x - ux * 17, ey = y - uy * 17;
          seg(g, ox, oy, ex - ux * 9, ey - uy * 9, RED, 5);
          g.fillStyle = RED; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - ux * 17 - uy * 9, ey - uy * 17 + ux * 9); g.lineTo(ex - ux * 17 + uy * 9, ey - uy * 17 - ux * 9); g.fill();
        }
        seg(g, ox, oy, ox, oy - 42, INK, 4); g.fillStyle = INK; g.beginPath(); g.moveTo(ox, oy - 42); g.lineTo(ox - 27, oy - 33); g.lineTo(ox, oy - 23); g.fill();
        text(g, 'Start', ox, oy + 23, INK, 'center');
        dot(g, x, y, 10, INK); dot(g, x, y, 5, '#fff');
      }
    };
  });

  // Momentum: Newton's cradle. Equal masses swap velocity when they touch.
  mount('momentum', S => {
    const N = 5, { g } = S;
    let th = [-.75, 0, 0, 0, 0], w = [0, 0, 0, 0, 0], held = -1, L = 180, r = 20, side = -1;
    const px = i => S.w / 2 + (i - 2) * r * 2;
    const drop = n => { th = th.map((_, i) => i < n ? -.75 : 0); w.fill(0); held = -1; S.wake(); };
    document.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => drop(+b.dataset.drop));
    S.cv.addEventListener('pointerdown', e => {
      const [x, y] = S.at(e);
      for (let i = 0; i < N; i++) if (Math.hypot(x - px(i) - L * Math.sin(th[i]), y - 26 - L * Math.cos(th[i])) < r + 10) held = i;
      if (held >= 0) { S.cv.setPointerCapture(e.pointerId); w.fill(0); side = 0; }
    });
    S.cv.addEventListener('pointermove', e => {
      if (held < 0) return;
      const [x, y] = S.at(e), a = Math.max(-1.1, Math.min(1.1, Math.atan2(x - px(held), Math.max(20, y - 26))));
      th = th.map((_, i) => (a < 0 ? i <= held : i >= held) ? a : 0); S.wake();
    });
    const free = () => { if (held >= 0) { held = -1; S.wake(); } };
    S.cv.addEventListener('pointerup', free); S.cv.addEventListener('pointercancel', free);
    return {
      size() { L = S.h - 92; r = Math.min(24, S.w / 15); },
      step(dt) {
        if (held >= 0) { S.say('Let go.'); return false; }
        for (let k = 0; k < 8; k++) {
          const q = dt / 8;
          for (let i = 0; i < N; i++) { w[i] += (-16 * Math.sin(th[i]) - .035 * w[i]) * q; th[i] += w[i] * q; }
          for (let j = 0; j < N; j++) for (let i = 0; i < N - 1; i++)
            if (th[i] >= th[i + 1] - 1e-4 && w[i] > w[i + 1]) [w[i], w[i + 1]] = [w[i + 1], w[i]];
          for (let j = 0; j < N; j++) for (let i = 0; i < N - 1; i++) if (th[i] > th[i + 1]) th[i] = th[i + 1] = (th[i] + th[i + 1]) / 2;
        }
        const n = w.filter((x, i) => Math.abs(x) > .3 || Math.abs(th[i]) > .09).length;
        if (n) S.say(n === 1 ? 'One ball moving, four at rest.' : `${n} balls moving together.`);
        else if (Math.max(...w.map(Math.abs)) < .1 && Math.max(...th.map(Math.abs)) < .03) S.say('At rest. Drag a ball or drop a few.');
        return Math.max(...w.map(Math.abs), ...th.map(Math.abs)) > .01 && !(calm && !dt);
      },
      draw() {
        const a = px(0) - r * 2.4, b = px(4) + r * 2.4;
        seg(g, a, 26, a, S.h - 20, GREY, 8); seg(g, b, 26, b, S.h - 20, GREY, 8); seg(g, a, 26, b, 26, INK, 9); seg(g, a - 16, S.h - 20, b + 16, S.h - 20, INK, 11);
        for (let i = 0; i < N; i++) {
          const x = px(i) + L * Math.sin(th[i]), y = 26 + L * Math.cos(th[i]);
          seg(g, px(i), 26, x, y, '#68707e', 2);
          const s = g.createLinearGradient(x - r, y - r, x + r, y + r); s.addColorStop(0, '#f4f6f8'); s.addColorStop(.42, '#9aa3ae'); s.addColorStop(1, '#3a424f');
          dot(g, x, y, r - .5, s); dot(g, x - r * .35, y - r * .4, r * .2, '#ffffffb5');
        }
      }
    };
  });

  // Energy: spring launcher. ½kx² = mgh, so h grows with the square of the squeeze.
  mount('energy', S => {
    const { g } = S, MAXH = 2, inp = $('squeeze');     // 10 cm squeeze -> 2 m
    let sq = 5, y = 0, v = 0, mode = 'set', marks = [], drag = false, flat = 0;
    const top = x => MAXH * (x / 10) ** 2;
    const base = () => S.h - 78, M = () => (S.h - 112) / MAXH;
    inp.oninput = () => { sq = +inp.value; mode = 'set'; y = 0; S.wake(); };
    const fire = () => {
      if (mode === 'fly') return;
      mode = 'fly'; y = 0; v = Math.sqrt(2 * 9.8 * top(sq)); flat = 0;
      marks = marks.filter(k => k.sq !== sq); marks.push({ sq, h: top(sq), up: false }); if (marks.length > 3) marks.shift(); S.wake();
    };
    $('launch').onclick = fire;
    S.cv.addEventListener('pointerdown', e => { if (mode !== 'fly') { drag = true; S.cv.setPointerCapture(e.pointerId); move(e); } });
    const move = e => { if (!drag) return; sq = Math.max(2, Math.min(10, Math.round((S.at(e)[1] - base() + 6) / 3.6))); inp.value = sq; mode = 'set'; S.wake(); };
    S.cv.addEventListener('pointermove', move);
    S.cv.addEventListener('pointerup', () => { if (drag) { drag = false; fire(); } });
    S.cv.addEventListener('pointercancel', () => drag = false);
    return {
      step(dt) {
        if (mode === 'fly') {
          if (calm && dt) { y = 0; v = 0; mode = 'set'; marks.at(-1).up = true; }
          v -= 9.8 * dt; y += v * dt;
          if (v < 0) marks.at(-1) && (marks.at(-1).up = true);
          if (y <= 0 && v < 0) { y = 0; mode = 'set'; }
        }
        const two = marks.filter(k => k.up), a = two.at(-1), b = two.find(k => a && k.sq * 2 === a.sq || a && a.sq * 2 === k.sq);
        S.say(!a ? `Squeezed ${sq} cm. Launch it, or drag the ball down and let go.` :
          b && b !== a ? `${Math.min(a.sq, b.sq)} cm gave ${Math.min(a.h, b.h).toFixed(2)} m and ${Math.max(a.sq, b.sq)} cm gave ${Math.max(a.h, b.h).toFixed(2)} m. Twice the squeeze, four times the height.` :
          `${a.sq} cm squeeze, ${a.h.toFixed(2)} m high. Now try ${a.sq <= 5 ? a.sq * 2 : a.sq % 2 ? 'an even number, then half of it' : a.sq / 2 + ' cm'}${a.sq <= 5 ? ' cm' : ''}.`);
        return mode === 'fly';
      },
      draw() {
        const b = base(), cx = S.w * .56, m = M();
        g.fillStyle = SUN; g.fillRect(16, b - MAXH * m - 8, 46, MAXH * m + 16);
        for (let i = 0; i <= 20; i++) { const yy = b - i * m / 10; seg(g, 62, yy, i % 5 ? 53 : 44, yy, INK, i % 5 ? 1.5 : 2.5); if (i % 10 === 0) text(g, i / 10 + ' m', 20, yy + (i ? 5 : 2), INK, 'left', 14); }
        for (const k of marks) if (k.up) { const yy = b - k.h * m; g.setLineDash([2, 8]); seg(g, 70, yy, S.w - 100, yy, RED, 3); g.setLineDash([]); text(g, `${k.sq} cm`, S.w - 88, yy + 5, RED); }
        const squeezed = mode === 'set' ? sq * 3.6 : 0, floor = S.h - 14, t = b + squeezed;
        seg(g, cx - 60, floor, cx + 60, floor, INK, 9);
        g.strokeStyle = '#68707e'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, floor - 5);
        for (let i = 1; i < 12; i++) g.lineTo(cx + (i % 2 ? 20 : -20), floor - 5 - (floor - 9 - t) * i / 12);
        g.lineTo(cx, t + 3); g.stroke();
        seg(g, cx - 26, t, cx + 26, t, INK, 7);
        const by = (mode === 'set' ? t : b - y * m) - 21;
        dot(g, cx, by, 17, RED); dot(g, cx - 6, by - 6, 4, '#ffffffb5');
      }
    };
  });

  // Work: the slider is rope pulled. n ropes hold the load, so force is 300/n
  // and the crate rises rope/n. Hand and crate are drawn to the same scale.
  mount('work', S => {
    const { g } = S, LOAD = 300, MAXR = 2, inp = $('pull'), bs = [...document.querySelectorAll('[data-ropes]')];
    let n = 2, pull = .6, show = .6, run = 120;
    bs.forEach(b => b.onclick = () => { n = +b.dataset.ropes; bs.forEach(c => c.setAttribute('aria-pressed', c === b)); S.wake(); });
    inp.oninput = () => { pull = inp.value / 100; S.wake(); };
    let y0 = null, l0;
    S.cv.addEventListener('pointerdown', e => { y0 = S.at(e)[1]; l0 = pull; S.cv.setPointerCapture(e.pointerId); });
    S.cv.addEventListener('pointermove', e => { if (y0 === null) return; pull = Math.max(0, Math.min(1, l0 + (S.at(e)[1] - y0) / run)); inp.value = pull * 100; S.wake(); });
    for (const t of ['pointerup', 'pointercancel']) S.cv.addEventListener(t, () => y0 = null);
    return {
      step(dt) {
        show += (pull - show) * Math.min(1, dt * 14); if (Math.abs(pull - show) < .002) show = pull;
        const F = LOAD / n, d = pull * MAXR;
        S.say(`You pull ${F} N for ${d.toFixed(2)} m: ${(F * d).toFixed(0)} J. The 300 N crate rises ${(d / n).toFixed(2)} m: ${(F * d).toFixed(0)} J.`);
        return show !== pull;
      },
      draw() {
        // One continuous rope. Wheels sit a radius apart so every strand hangs straight
        // and tangent: anchor, under a moving wheel, over a fixed wheel, ... to the hand.
        const R = Math.min(20, S.w * .045), cx = S.w * .31 - R, half = Math.min(37, R * 2.1), floor = S.h - 12;
        const beam = 14, fy = beam + 14 + R, low = floor - 58;
        const big = R * 1.6, hand0 = beam + 20 + big * 2;      // big: the single wheel for 1 rope
        run = Math.max(20, Math.min(low - beam - 28 - big * 2, floor - 78 - hand0));
        const crate = low - show * run / n, my = crate - 14 - R;
        const fixed = n === 1 ? [[cx + big, beam + 14 + big, big]] : n === 2 ? [[cx + 2 * R, fy, R]] : [[cx, fy, R], [cx + 4 * R, fy, R]];
        const moving = n === 1 ? [] : n === 2 ? [cx] : [cx - 2 * R, cx + 2 * R];
        const [lx, ly, lr] = fixed.at(-1), hx = lx + lr, hy = hand0 + show * run;
        seg(g, 20, beam, S.w * .6, beam, INK, 10);
        seg(g, cx - 64, floor, cx + 64, floor, GREY, 6);
        for (const [x, y] of fixed) seg(g, x, beam, x, y, INK, 5);
        for (const x of moving) seg(g, x, my, x, crate - 6, INK, 5);
        if (n === 4) seg(g, moving[0], crate - 6, moving[1], crate - 6, INK, 5);
        seg(g, cx, crate - 6, cx, crate + 2, INK, 5);
        const wheel = (x, y, r, turn) => {
          dot(g, x, y, r - 1, '#48515f');
          for (let k = 0; k < 3; k++) { const a = turn + k * 2.094; seg(g, x, y, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, '#8b94a3', 3); }
          dot(g, x, y, 4.5, '#fff');
        };
        fixed.forEach(([x, y, r]) => wheel(x, y, r, show * run / r)); moving.forEach(x => wheel(x, my, R, -show * run / R / 2));
        g.strokeStyle = '#7a6a55'; g.lineWidth = 4; g.beginPath();
        if (n === 1) g.moveTo(cx, crate); else g.moveTo(moving[0] - R, beam + 4);
        fixed.forEach(([x, y, r], k) => {
          if (n > 1) g.arc(moving[k], my, R, Math.PI, 0, true);   // under the moving wheel
          g.arc(x, y, r, Math.PI, 0);                             // over the fixed wheel
        });
        g.lineTo(hx, hy); g.stroke();
        g.fillStyle = '#d8c9ae'; g.fillRect(cx - half, crate, half * 2, 56); g.strokeStyle = '#6d5c42'; g.lineWidth = 4; g.strokeRect(cx - half + 2, crate + 2, half * 2 - 4, 52);
        text(g, '300 N', cx, crate + 34, INK, 'center', R < 17 ? 15 : 17);
        const tip = hy + 20 + 44 / n;                         // pull arrow, length follows the force
        seg(g, hx, hy, hx, tip, RED, 5);
        g.fillStyle = RED; g.beginPath(); g.moveTo(hx, tip + 11); g.lineTo(hx - 8, tip - 1); g.lineTo(hx + 8, tip - 1); g.fill();
        dot(g, hx, hy, 9, INK); dot(g, hx, hy, 4, '#fff');
        // force and distance as bars with one shared full scale
        const bx = S.w * .66, bw = S.w - bx - 18, bar = (y, t, f, c) => { text(g, t, bx, y); g.fillStyle = '#e2e1dc'; g.fillRect(bx, y + 9, bw, 20); g.fillStyle = c; g.fillRect(bx, y + 9, bw * f, 20); };
        bar(S.h * .2, `Force ${LOAD / n} N`, 1 / n, RED);
        bar(S.h * .2 + 58, `Rope ${(show * MAXR).toFixed(2)} m`, show, BLUE);
        bar(S.h * .2 + 116, `Crate ${(show * MAXR / n).toFixed(2)} m`, show / n, '#8c7650');
      }
    };
  });

  // Sound: 10 ms of the wave; the tone is real. Fork and wave share one phase, shown
  // SLOW times slower than life, so the prongs speed up with pitch and the wave
  // leaves the fork at the same speed for every note.
  mount('sound', S => {
    const { g } = S, inp = $('pitch');
    const SLOW = 128;
    let f = 256, amp = .55, ph = 0, ac, osc, gain;
    inp.oninput = () => { f = +inp.value; if (osc) osc.frequency.setTargetAtTime(f, ac.currentTime, .01); if (amp < .3) amp = .3; S.wake(); };
    const hit = () => {
      amp = 1;
      try {
        ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
        osc?.stop(); osc = ac.createOscillator(); gain = ac.createGain(); osc.frequency.value = f;
        const t = ac.currentTime; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.22, t + .01); gain.gain.exponentialRampToValueAtTime(.0008, t + 3);
        osc.connect(gain).connect(ac.destination); osc.start(); osc.stop(t + 3.05);
      } catch { /* no audio here: the wave still shows */ }
      S.wake();
    };
    $('strike').onclick = hit; S.cv.addEventListener('click', hit);
    return {
      step(dt) {
        ph += dt * 2 * Math.PI * f / SLOW; amp += (.35 - amp) * Math.min(1, dt * .8);
        S.say(`${f} Hz: one wave every ${(1000 / f).toFixed(1)} ms, ${(f / 100).toFixed(1)} waves on screen. Shown ${SLOW} times slower than real life.`);
        return !calm;
      },
      draw() {
        const x0 = 104, w = S.w - x0 - 14, mid = S.h / 2 - 8, A = amp * (S.h / 2 - 44), sh = Math.sin(ph) * amp * 9;
        g.strokeStyle = '#68707e'; g.lineWidth = 12; g.beginPath(); g.moveTo(52, S.h - 26); g.lineTo(52, mid + 30); g.stroke();
        g.beginPath(); g.moveTo(30 - sh, 34); g.lineTo(30, mid + 4); g.quadraticCurveTo(30, mid + 30, 52, mid + 30); g.quadraticCurveTo(74, mid + 30, 74, mid + 4); g.lineTo(74 + sh, 34); g.stroke();
        for (let i = 0; i <= 10; i++) seg(g, x0 + w * i / 10, 18, x0 + w * i / 10, S.h - 36, '#e2e1dc', 1);
        seg(g, x0, mid, x0 + w, mid, GREY, 2);
        g.strokeStyle = RED; g.lineWidth = 5; g.beginPath();
        for (let x = 0; x <= w; x += 2) g.lineTo(x0 + x, mid - A * Math.sin(x / w * f / 100 * 2 * Math.PI - ph));
        g.stroke();
        text(g, '0', x0, S.h - 14); text(g, '10 ms', x0 + w, S.h - 14, INK, 'right');
      }
    };
  });
})();
