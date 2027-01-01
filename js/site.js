// Search and filters, the topic rail, card tilt, and copy-link buttons
(() => {
  const all = (q, r = document) => [...r.querySelectorAll(q)];
  const topics = document.getElementById('topics'), q = document.getElementById('q'), count = document.getElementById('count');
  const bands = all('.band'), cards = all('.band .card'), chips = all('.chips button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = '';

  chips[0].textContent = `All ${cards.length}`;
  const words = new Map(cards.map(c => [c, (c.innerText + ' ' + c.closest('.band').querySelector('h2').textContent).toLowerCase()]));
  const none = Object.assign(document.createElement('p'), { id: 'none', hidden: true, textContent: 'No labs match yet. Try a shorter word, or choose All.' });
  topics.append(none);

  function filter() {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean), on = !!(terms.length || mode);
    let n = 0;
    for (const c of cards) { c.hidden = !(c.dataset.mode.includes(mode) && terms.every(t => words.get(c).includes(t))); if (!c.hidden) n++; }
    bands.forEach(b => b.classList.toggle('flat', on));
    topics.classList.toggle('searching', on);
    none.hidden = n > 0;
    count.textContent = on ? `${n} ${n === 1 ? 'lab' : 'labs'}` : '';
    place();
  }
  q.addEventListener('input', filter);
  chips.forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode; chips.forEach(c => c.setAttribute('aria-pressed', c === b));
    document.startViewTransition && !calm ? document.startViewTransition(filter) : filter();
  }));

  // Rail cart
  const rail = document.querySelector('.rail'), links = all('.rail a'), cart = document.querySelector('.cart');
  let now = null;
  function place() {
    if (topics.classList.contains('searching')) return;
    let i = 0;
    bands.forEach((b, k) => { if (b.getBoundingClientRect().top < innerHeight * .45) i = k; });
    const a = links[i];
    cart.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2}px)`;
    if (now === a) return;
    now?.removeAttribute('aria-current'); a.setAttribute('aria-current', 'true'); now = a;
    rail.scrollTo({ left: a.offsetLeft - rail.clientWidth / 2 + a.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  // A topic link leaves the search, so its section is always there to land on
  links.forEach(a => a.addEventListener('click', () => { if (q.value || mode) { q.value = ''; chips[0].click(); filter(); } }));
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
  document.fonts?.ready.then(place); place();

  // Tilt toward the pointer
  if (!calm && matchMedia('(hover: hover)').matches) for (const c of cards) {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), k = 1400 / Math.max(r.width, 350);
      c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * k + 'deg');
      c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * k + 'deg');
    });
    c.addEventListener('pointerleave', () => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
  }

  all('.copy').forEach(b => b.addEventListener('click', async () => {
    const url = b.closest('.card').querySelector('h3 a').href;
    try { await navigator.clipboard.writeText(url); b.textContent = 'Copied'; }
    catch { b.textContent = 'Copy failed'; }
    setTimeout(() => b.textContent = 'Copy link', 1600);
  }));
})();
