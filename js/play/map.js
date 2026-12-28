// The map of the country, over the whole screen: from all of Thailand down to the soi. Drag, pinch, wheel or keys; touch a place, or any
// spot, and go there or be shown the way. The ground comes in squares (hud/squares.js); borders, names, pins and the way are drawn over it.
import { lay, want, fresh, large } from './hud/squares.js';
import { INK } from './hud/ink.js';
import { desk } from './hud/desk.js';
import { daily, nearest } from './hud/daily.js';
import { hooks } from '../hooks.js';
import { toCountry } from '../land/frame.js';
import { firstOf } from './hud/arrive.js';
import { PROVINCES } from './hud/thailand.js';
import { known, KINDS, EVENINGS, HOURS } from './hud/known.js';
import { t, own, other, lang, metres, minutes, tongueOf, dress } from './hud/say.js';
import { kept, keep, once } from './hud/save.js';
import { wishes } from './hud/wishes.js';
const { min, max, abs, hypot, log2, exp, log, floor, round, PI } = Math,
  cl = (x, a, b) => max(a, min(b, x)),
  FONT = 'Kanit, "Noto Sans Thai", system-ui, sans-serif',
  CLOSE = 0.35, // metres to a pixel, nearest and
  FAR = 2600; // furthest
const HTML = `
<canvas class="a-map" tabindex="0" role="application"></canvas>
<div class="a-find">
  <input type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="a-hits" aria-autocomplete="list">
  <ul id="a-hits" role="listbox" hidden></ul>
</div>
<div class="a-card" hidden>
  <h2 tabindex="-1"></h2><p class="a-th"></p><p class="a-what"></p><p class="a-line"></p>
  <div class="a-how" role="group">
    <button type="button" data-how="foot"></button><button type="button" data-how="drive"></button><button type="button" data-how="fly"></button>
  </div>
  <p class="a-eve" hidden><button type="button" data-do="eve"></button><small></small></p>
  <div class="a-do">
    <button type="button" data-do="way"></button>
    <button type="button" data-do="pin"></button>
  </div>
  <button type="button" class="a-away" data-t-label="close"></button>
</div>
<p class="a-been"></p>
<div class="a-there" hidden><h2></h2><p></p><p></p><i role="progressbar" aria-valuemin="0" aria-valuemax="100"><b></b></i><small></small></div>
<div class="a-side">
  <button type="button" data-do="in" data-t-label="closer">+</button>
  <button type="button" data-do="out" data-t-label="wider">−</button>
  <button type="button" data-do="me"></button>
  <button type="button" data-do="all"></button>
</div>
<button type="button" class="sheet-close" data-t="close"></button>`;
export function atlas({ me, way, jump, shut, marks, can = { drive: () => true, evening: () => true } }) {
  const root = document.createElement('div');
  root.id = 'atlas';
  root.className = 'sheet';
  root.hidden = true;
  root.innerHTML = HTML;
  document.body.append(root);
  const $ = (q) => root.querySelector(q),
    c = $('.a-map'),
    g = c.getContext('2d', { alpha: false }),
    input = $('input'),
    hits = $('#a-hits'),
    card = $('.a-card'),
    quiet = root.querySelectorAll('.a-find, .a-been, .a-side button, .sheet-close'),
    cam = { E: 0, N: 0, k: 40 }, // what is shown
    to = { E: 0, N: 0, k: 40 }, // where it is going
    fingers = new Map();
  let W = 0,
    H = 0,
    s = 1,
    open = false,
    going = false, // down into a place, see dive()
    flight = null,
    glide = null,
    picked = null,
    areas = null,
    extra = [], // places the desk has sent for what is in view
    asked = '',
    dirty = true,
    last = 0,
    moved = 0;
  const X = (E) => W / 2 + (E - cam.E) / cam.k,
    Y = (N) => H / 2 - (N - cam.N) / cam.k,
    at = (x, y) => [cam.E + (x - W / 2) * cam.k, cam.N - (y - H / 2) * cam.k];
  const wish = wishes(
    (p) => fly(p),
    () => (dirty = true),
  );
  const ask = Object.assign(document.createElement('p'), { className: 'a-ask' });
  $('.a-map').after(wish.box, ask);
  const words = () => {
    dress(root);
    wish.words();
    ask.textContent = t('where_to');
    input.placeholder = t('find');
    input.setAttribute('aria-label', t('find'));
    c.setAttribute('aria-label', t('map'));
    $('[data-do=me]').textContent = t('where_am_i');
    $('[data-do=all]').textContent = t('whole');
    // the three words of the beginning: one touch, and one is there
    $('.a-how').setAttribute('aria-label', t('go_there'));
    $('[data-how=foot]').textContent = t('walk');
    $('[data-how=drive]').textContent = t('drive');
    $('[data-how=fly]').textContent = t('fly');
    $('.a-away').textContent = '×';
    $('.a-been').textContent = t('provinces_n', { n: PROVINCES.filter((p) => kept.stamps[p[0]]).length });
  };
  const size = () => {
    W = innerWidth;
    H = innerHeight;
    s = min(2, devicePixelRatio || 1);
    c.width = round(W * s);
    c.height = round(H * s);
    dirty = true;
  };
  addEventListener('resize', () => open && size());
  // the keyboard of a phone covers the page without making it smaller: what was found ends above it
  const eye = window.visualViewport,
    above = () => eye && root.style.setProperty('--seen', round(eye.height * (eye.scale || 1)) + 'px');
  eye?.addEventListener('resize', () => open && above());

  // ---- moving about ----
  const whole = () => {
    // clear of the words beside it on a wide screen, of those below it on a narrow one
    const side = W > 760,
      k = max(1660000 / max(200, H - (side ? 40 : 290)), 800000 / max(200, W - (side ? 420 : 20)));
    return { E: 160000 - (side ? min(150, W * 0.1) * k : 0), N: -55000 - (side ? 0 : 52 * k), k };
  };
  const clamp = (o) => {
    o.k = cl(o.k, CLOSE, max(FAR, whole().k * 1.1));
    o.E = cl(o.E, -420000, 780000);
    o.N = cl(o.N, -960000, 800000);
  };
  const calm = () => kept.set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  // to a place: out far enough to see both ends, and in again
  const goTo = (E, N, k, sec) => {
    glide = null;
    const o = { E, N, k };
    clamp(o);
    if (calm()) return (Object.assign(cam, o), Object.assign(to, o), (flight = null), (dirty = true));
    const far = hypot(o.E - cam.E, o.N - cam.N),
      top = max(cam.k, o.k, min(FAR, far / (min(W, H) * 0.9)));
    flight = {
      a: { ...cam },
      b: o,
      top,
      t: 0,
      T: sec || cl(0.45 + 0.28 * log2(1 + far / (max(cam.k, o.k) * 300)) + 0.12 * abs(log2(o.k / cam.k)), 0.45, 2.4),
    };
  };
  const zoom = (f, x = W / 2, y = H / 2) => {
    flight = null;
    const [E, N] = [to.E + (x - W / 2) * to.k, to.N - (y - H / 2) * to.k],
      was = to.k;
    to.k = cl(to.k * f, CLOSE, max(FAR, whole().k * 1.1));
    const q = to.k / was;
    to.E = E + (to.E - E) * q;
    to.N = N + (to.N - N) * q;
    clamp(to);
  };
  c.addEventListener('wheel', (e) => (e.preventDefault(), (glide = null), zoom(exp(cl(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) * 0.0022), e.clientX, e.clientY)), { passive: false }); // prettier-ignore
  c.addEventListener('pointerdown', (e) => {
    c.setPointerCapture(e.pointerId);
    flight = glide = null;
    Object.assign(to, cam);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    moved = fingers.size > 1 ? 99 : 0;
    c.classList.add('drag');
    input.blur();
  });
  let speed = [0, 0];
  c.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y,
      now = performance.now();
    if (fingers.size === 2) {
      const o = [...fingers].find(([k]) => k !== e.pointerId)[1],
        l0 = hypot(f.x - o.x, f.y - o.y),
        l1 = max(20, hypot(e.clientX - o.x, e.clientY - o.y)),
        mx = (e.clientX + o.x) / 2,
        my = (e.clientY + o.y) / 2;
      to.E -= (dx / 2) * to.k;
      to.N += (dy / 2) * to.k;
      zoom(l0 / l1, mx, my);
      Object.assign(cam, to);
    } else if (fingers.size === 1) {
      moved += abs(dx) + abs(dy);
      if (moved > 5) {
        to.E -= dx * to.k;
        to.N += dy * to.k;
        clamp(to);
        cam.E = to.E;
        cam.N = to.N;
        const q = max(1, now - f.t);
        speed = [speed[0] * 0.6 + (dx / q) * 0.4, speed[1] * 0.6 + (dy / q) * 0.4];
      }
    }
    f.x = e.clientX;
    f.y = e.clientY;
    f.t = now;
    dirty = true;
  });
  let tapped = 0;
  const up = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (fingers.size) return;
    c.classList.remove('drag');
    if (e.type === 'pointercancel') return;
    const now = performance.now();
    if (moved <= 5) {
      if (now - tapped < 320) (zoom(0.4, e.clientX, e.clientY), (tapped = 0));
      else ((tapped = now), pickAt(e.clientX, e.clientY));
    } else if (now - f.t < 60 && hypot(...speed) > 0.25 && !calm()) glide = [...speed];
    speed = [0, 0];
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (e.target === input && input.value) return ((input.value = ''), search());
      if (!card.hidden) return pick(null);
      return shut();
    }
    if (e.target === input) return;
    if (e.code === 'KeyM') return (e.preventDefault(), shut());
    const step = 90 * to.k,
      d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d && e.target === c) (e.preventDefault(), (flight = null), (to.E += d[0] * step), (to.N += d[1] * step), clamp(to));
    else if (e.key === '+' || e.key === '=') zoom(0.6);
    else if (e.key === '-') zoom(1 / 0.6);
    else if (e.key === 'Enter' && e.target === c) pickAt(W / 2, H / 2);
  });

  // ---- choosing a place ----
  let drawn = []; // the names on the screen: [x0, y0, x1, y1, place]
  const pickAt = (x, y) => {
    let best = null,
      near = 24;
    for (const [x0, y0, x1, y1, p] of drawn) {
      const d = hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1));
      if (d < near) ((near = d), (best = p));
    }
    if (best) return pick(best);
    if (picked) return pick(null); // a touch beside it puts the card away
    const [E, N] = at(x, y);
    pick({ name: '', th: '', E, N, kind: '.', size: 50 });
  };
  async function pick(p) {
    picked = p;
    dirty = true;
    card.hidden = !p;
    $('[data-how=drive]').hidden = !can.drive();
    if (!p) return;
    tell(p);
    if (HOURS.has(p.id) && !eve)
      import('../th/lanna/evening.js').then(
        (m) => ((eve = m), picked === p && tell(p)),
        (e) => console.warn('evening', e),
      );
    if (p.kind === '.' || !p.area) {
      const w = await desk.where(p.E, p.N).catch(() => null);
      if (picked !== p || !w) return;
      p.area = [own(w.district), own(w.province)].filter(Boolean).join(', ');
      if (p.kind === '.' && !p.name) {
        const n = w.road || w.district;
        if (n) ((p.name = n[0]), (p.th = n[1]));
      }
      tell(p);
    }
  }
  // the evening of the full moon of November, on any day: js/th/lanna/evening.js, fetched with the first card that offers it
  let eve = null;
  const evening = (p) => {
    const at = eve && HOURS.has(p.id) && (can.evening?.() ?? true) ? eve.now() : undefined,
      there = at?.id === p.id,
      next = at === undefined ? null : eve.when(p.id);
    $('.a-eve').hidden = at === undefined;
    if (at === undefined) return;
    $('.a-eve button').textContent = there ? t('today') : own(eve.evenings[p.id].say);
    $('.a-eve small').textContent = `${own(there ? at.date : next.date)}, ${eve.when(p.id).time}`;
  };
  const pinOf = (p) => kept.pins.findIndex((q) => hypot(q[0] - p.E, q[1] - p.N) < 40);
  const tell = (p) => {
    const n = { en: p.name, th: p.th },
      title = own(n) || t('my_pin'),
      far = hypot(p.E - me.E, p.N - me.N);
    $('h2').textContent = title;
    $('h2').lang = tongueOf(title);
    $('.a-th').textContent = other(n);
    $('.a-th').hidden = !other(n);
    $('.a-what').textContent = [own(KINDS[p.kind] || KINDS.l), p.kind === 'P' ? '' : p.area, metres(far)]
      .filter(Boolean)
      .join(', ');
    const isGoal = way.goal && hypot(way.goal.E - p.E, way.goal.N - p.N) < 5;
    $('.a-line').textContent = isGoal && way.route ? `${metres(way.route.length)}, ${minutes(way.route.seconds)}` : isGoal && way.none ? t('no_way') : [p.line ? own(p.line) : '', p.kind === 'P' && !isGoal && firstOf(p.id) ? t('starts_at', { name: own(firstOf(p.id).slice(1, 3)) }) : ''].filter(Boolean).join(' '); // prettier-ignore
    $('.a-line').classList.toggle('big', !!isGoal && !!way.route);
    $('[data-do=way]').textContent = isGoal ? t(way.route ? 'set_off' : way.none ? 'stop_way' : 'finding') : t('take_me');
    evening(p);
    $('[data-do=pin]').textContent = t(pinOf(p) < 0 ? 'pin' : 'unpin');
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const p = picked;
    if (b.classList.contains('sheet-close')) return shut();
    if (b.classList.contains('a-away')) return pick(null);
    if (b.dataset.how)
      return jump(p.E, p.N, { mode: b.dataset.how, name: { en: p.name, th: p.th }, kind: p.kind, line: p.line || p.area });
    switch (b.dataset.do) {
      case 'in':
        return zoom(0.5);
      case 'out':
        return zoom(2);
      case 'me':
        return goTo(me.E, me.N, min(to.k, 4));
      case 'all': {
        const w = whole();
        return goTo(w.E, w.N, w.k);
      }
      case 'eve': {
        const there = eve.now()?.id === p.id;
        shut();
        return void (there ? eve.back() : eve.go(p.id));
      }
      case 'pin': {
        const i = pinOf(p);
        i < 0 ? kept.pins.push([round(p.E), round(p.N), own({ en: p.name, th: p.th })]) : kept.pins.splice(i, 1);
        keep();
        dirty = true;
        return tell(p);
      }
      case 'way': {
        if (way.goal && hypot(way.goal.E - p.E, way.goal.N - p.N) < 5) {
          if (way.none) return (way.stop(), tell(p), (dirty = true));
          return shut();
        }
        way.lead(p.E, p.N, { en: p.name, th: p.th }).then(() => {
          if (!open) return;
          dirty = true;
          if (picked === p) tell(p);
          if (way.route) fit(way.route.line);
        });
        return tell(p);
      }
    }
  });
  const fit = (line) => {
    let a = 1e12, b = 1e12, u = -1e12, v = -1e12; // prettier-ignore
    for (let i = 0; i < line.length; i += 2)
      ((a = min(a, line[i])), (u = max(u, line[i])), (b = min(b, line[i + 1])), (v = max(v, line[i + 1])));
    // clear of the card: beside it on a wide screen, above it on a narrow one
    const r = card.getBoundingClientRect(),
      wideish = W > 760,
      left = wideish ? r.right + 30 : 30,
      low = wideish ? 60 : card.hidden ? 70 : H - r.top + 30,
      w = max(120, W - left - 60),
      h = max(120, H - low - 90),
      k = max((u - a) / w, (v - b) / h, 1);
    goTo((a + u) / 2 - ((left - 60) / 2) * k, (b + v) / 2 - ((low - 90) / 2) * k, k);
  };

  // ---- search ----
  let found = [],
    sel = 0,
    turn = 0;
  const list = () => {
    hits.hidden = !input.value.trim();
    input.setAttribute('aria-expanded', String(!hits.hidden));
    hits.replaceChildren(
      ...found.map((p, i) => {
        const l = document.createElement('li'),
          m = document.createElement('small'),
          n = { en: p.name, th: p.th };
        l.id = 'a-hit' + i;
        l.role = 'option';
        l.setAttribute('aria-selected', String(i === sel));
        l.textContent = own(n);
        m.textContent = [
          other(n),
          own(KINDS[p.kind] || KINDS.l),
          metres(hypot(p.E - me.E, p.N - me.N)),
          p.closed && t('shut_now'),
        ]
          .filter(Boolean)
          .join(', ');
        l.append(m);
        l.onmousedown = (e) => e.preventDefault(); // the field keeps the hand, or the list would be gone before the click
        l.onclick = () => choose(i); // not at the first touch: that may be the beginning of a scroll
        return l;
      }),
    );
    if (!found.length && input.value.trim())
      hits.append(
        Object.assign(document.createElement('li'), {
          textContent: daily(input.value) ? t('none_near') + ' ' + input.value.trim() : t('nothing'),
        }),
      );
    if (found.length) input.setAttribute('aria-activedescendant', 'a-hit' + sel);
    else input.removeAttribute('aria-activedescendant');
  };
  // the nearest of what there really is: stands along the streets that are loaded, beds, places of that kind
  const everyday = async (what) => {
    const S = hooks.stalls,
      [pile, sleep] = await Promise.all([
        what.things ? import('../th/roadside/pile.js') : null,
        what.beds ? import('./sleep.js').catch(() => null) : null,
      ]);
    return nearest(what, me, {
      stalls: S
        ? [...S.all()].map((s) => {
            const [E, N] = toCountry(s.x, s.z);
            return { E, N, sells: s.sells, name: s.name, goods: s.goods, s };
          })
        : [],
      open: (o) => S.isOpen(o.s),
      things: (name) => pile.places(name).map(([x, z]) => toCountry(x, z)),
      beds: (sleep?.beds || []).map((b) => known.find((p) => p.id === b.id)).filter(Boolean),
      sort: desk.sort,
    });
  };
  // Enter before the answer is there counts as soon as it is, and never for the answer to fewer letters
  let enter = false,
    answered = 0;
  const search = async () => {
    const q = input.value.trim(),
      n = ++turn;
    sel = 0;
    enter = false;
    if (!q) return ((answered = n), (found = []), list());
    const what = daily(q),
      [near, r] = await Promise.all([what ? everyday(what) : [], desk.find(q, me.E, me.N, 8).catch(() => [])]);
    if (n !== turn) return;
    answered = n;
    // an everyday word: what is there of that kind, then what has the word itself in its name
    const named = what ? r.filter((p) => (' ' + p.name.toLowerCase() + ' ').includes(' ' + q.toLowerCase() + ' ')) : r;
    found = [...near, ...named.filter((p) => !near.some((o) => o.name === p.name))].slice(0, 8);
    list();
    if (enter) choose(0);
  };
  const choose = (i) => {
    const p = found[i];
    if (!p) return;
    const k = p.kind === 'P' ? 220 : p.kind === 'c' ? 30 : p.kind === 'D' ? 55 : cl((p.size || 300) / 220, 1, 90),
      same = known.find((q) => q.name === p.name && hypot(q.E - p.E, q.N - p.N) < 4000) || p;
    input.value = '';
    found = [];
    list();
    c.focus({ preventScroll: true });
    fly(same, k);
  };
  const fly = (same, k = cl((same.size || 300) / 90, 6, 90)) => {
    pick(same);
    const r = card.getBoundingClientRect();
    goTo(same.E - (W > 760 ? (r.width / 2) * k * 0.6 : 0), same.N - (W > 760 ? 0 : (r.height / 2) * k), k);
  };
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp')
      (e.preventDefault(), (sel = cl(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, max(0, found.length - 1))), list());
    else if (e.key === 'Enter') answered === turn ? choose(sel) : (enter = true);
  });
  input.addEventListener('blur', () => setTimeout(() => (hits.hidden = true), 150));
  input.addEventListener('focus', () => input.value && list());

  // ---- drawing ----
  const rings = (R, close = true) => {
    // R: [Float32Array of E, N, ...]
    g.beginPath();
    for (const r of R) {
      let px = 1e9,
        py = 1e9;
      const n = r.length;
      for (let i = 0; i < n; i += 2) {
        const x = X(r[i]),
          y = Y(r[i + 1]);
        if (i && i < n - 2 && abs(x - px) + abs(y - py) < 1.2) continue;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
        px = x;
        py = y;
      }
      if (close) g.closePath();
    }
  };
  const seen = (b) => X(b[2]) > 0 && X(b[0]) < W && Y(b[1]) > 0 && Y(b[3]) < H;
  // a small sign for each kind, white, 10 pixels wide
  const sign = (k, x, y) => {
    g.beginPath();
    if (k === 't' || k === 'r')
      (g.moveTo(x, y - 8),
        g.quadraticCurveTo(x + 1, y - 1, x + 5, y + 4),
        g.lineTo(x - 5, y + 4),
        g.quadraticCurveTo(x - 1, y - 1, x, y - 8));
    else if (k === 'm')
      (g.moveTo(x - 6, y + 4),
        g.lineTo(x - 1, y - 5),
        g.lineTo(x + 1.6, y - 0.6),
        g.lineTo(x + 3, y - 2.6),
        g.lineTo(x + 7, y + 4),
        g.closePath());
    else if (k === 'b' || k === 'w' || k === 'i') {
      for (const q of [-2.5, 2]) (g.moveTo(x - 6, y + q), g.bezierCurveTo(x - 3, y + q - 4, x, y + q + 4, x + 6, y + q - 1));
      g.lineWidth = 4.4;
      g.strokeStyle = INK.edge;
      g.stroke();
      g.lineWidth = 1.8;
      g.strokeStyle = '#fff';
      return g.stroke();
    } else if (k === 'p') (g.arc(x, y, 4, 0, 7), g.moveTo(x + 1, y + 7), g.lineTo(x - 1, y + 7), g.lineTo(x, y));
    else if (k === 's' || k === 'a' || k === 'k') g.rect(x - 4, y - 4, 8, 8);
    else g.arc(x, y, 3.6, 0, 7);
    g.lineWidth = 3;
    g.strokeStyle = INK.edge;
    g.stroke();
    g.fillStyle = '#fff';
    g.fill();
  };
  // a paper lantern with its light: 12 pixels wide, over the place
  const lantern = (x, y, R = 1) => {
    const G = g.createRadialGradient(x, y - 9 * R, 0, x, y - 9 * R, 20 * R);
    G.addColorStop(0, 'rgba(255,190,90,.75)');
    G.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = G;
    g.fillRect(x - 20 * R, y - 29 * R, 40 * R, 40 * R);
    g.beginPath();
    g.moveTo(x - 4 * R, y - 1 * R);
    g.lineTo(x - 6 * R, y - 13 * R);
    g.quadraticCurveTo(x, y - 20 * R, x + 6 * R, y - 13 * R);
    g.lineTo(x + 4 * R, y - 1 * R);
    g.closePath();
    g.lineWidth = 3;
    g.strokeStyle = INK.edge;
    g.stroke();
    g.fillStyle = '#ffd27a';
    g.fill();
    g.fillStyle = '#ff8a3c';
    g.fillRect(x - 3 * R, y - 4 * R, 6 * R, 2.4 * R);
  };
  const NAMES = () => {
    // what deserves its name at this distance, the more important first
    const k = cam.k,
      L = [];
    for (const p of known) {
      const x = X(p.E),
        y = Y(p.N);
      if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue;
      if (p.kind === 'P') k > 45 && !wish.shown && k < 2100 && L.push([kept.stamps[p.id] ? 1 : 2, p, x, y]);
      else if (k < 700) L.push([3 + (p.size > 3000 ? 0 : 1) + (k > 260 ? 2 : 0), p, x, y]);
    }
    for (const p of extra) {
      const x = X(p.E),
        y = Y(p.N);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      L.push([10 - log2(1 + (p.size || 1)) * 0.3, p, x, y]);
    }
    return L.sort((a, b) => a[0] - b[0]);
  };
  let land = null; // the country as one shape, in metres east and south
  const shape = (P) => {
    const path = new Path2D();
    for (const a of P)
      for (const r of a.rings) {
        let e = 1e9,
          n = 1e9;
        for (let i = 0; i < r.length; i += 2) {
          if (i && abs(r[i] - e) + abs(r[i + 1] - n) < 700) continue;
          i ? path.lineTo(r[i], -r[i + 1]) : path.moveTo(r[i], -r[i + 1]);
          e = r[i];
          n = r[i + 1];
        }
        path.closePath();
      }
    return path;
  };
  // every sight of the country as a small warm light, and from the words at the side a line to those of the day
  const lights = () => {
    const a = cl(log2(cam.k / 420) / 1.2, 0, 1),
      show = a > 0.5 && !picked && !way.goal && !going;
    if (wish.shown !== show) ((wish.shown = show), wish.box.classList.toggle('on', show), show && wish.show());
    if (show) wish.lay((p) => Y(p.N), H);
    if (!a) return;
    g.globalAlpha = a;
    g.globalCompositeOperation = 'lighter';
    for (const p of known) {
      if (!p.famous) continue;
      const x = X(p.E),
        y = Y(p.N),
        R = min(8, H / 80),
        G = g.createRadialGradient(x, y, 0, x, y, R);
      G.addColorStop(0, 'rgba(255,206,130,.95)');
      G.addColorStop(0.2, 'rgba(255,170,84,.5)');
      G.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = G;
      g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    g.globalCompositeOperation = 'source-over';
    if (show) {
      const mark = (p, on) => {
        g.beginPath();
        g.arc(X(p.E), Y(p.N), on ? 7 : 4, 0, 7);
        g.lineWidth = on ? 3 : 1.6;
        g.strokeStyle = '#fff';
        g.stroke();
        if (on) ((g.fillStyle = INK.way), g.fill());
      };
      for (const [p, x, y] of wish.ends()) {
        const on = wish.at === p,
          u = X(p.E),
          v = Y(p.N),
          bend = min(60, abs(v - y));
        g.beginPath();
        g.moveTo(x, y);
        // straight out from the words, then down or up to the place
        g.lineTo(max(x, u - bend - 14), y);
        g.lineTo(u - 6, v);
        g.lineWidth = on ? 2 : 1;
        g.strokeStyle = on ? INK.way : wish.at ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.42)';
        g.stroke();
        if (!on) mark(p, false);
      }
      if (wish.at) mark(wish.at, true);
    }
    g.globalAlpha = 1;
  };
  const draw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = INK.land;
    g.fillRect(0, 0, c.width, c.height);
    const f = s / cam.k;
    g.setTransform(f, 0, 0, f, (W / 2) * s - cam.E * f, (H / 2) * s + cam.N * f);
    g.imageSmoothingEnabled = true;
    const hw = (W / 2) * cam.k,
      hh = (H / 2) * cam.k,
      fine = s > 1.4 ? 1 : 0.9;
    lay(g, cam.E - hw, cam.N - hh, cam.E + hw, cam.N + hh, cam.k * fine, 0, !!flight);
    if (flight) {
      const F = flight,
        box = (E, N, k) => want(E - (W / 2) * k, N - (H / 2) * k, E + (W / 2) * k, N + (H / 2) * k, k * fine);
      box(F.b.E, F.b.N, F.b.k);
      // and once from the top of the way, to lie under all of it
      box((F.a.E + F.b.E) / 2, (F.a.N + F.b.N) / 2, F.top);
    }
    g.setTransform(s, 0, 0, s, 0, 0);
    // the whole country: it lies in the light and its neighbours in the dark
    const far = cl(log2(cam.k / 260) / 1.6, 0, 1);
    if (areas && far) {
      land ||= shape(areas.provinces);
      const v = round(255 * (1 - 0.72 * far)),
        l = round(255 * 0.785 * far);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'color-dodge';
      g.fillStyle = `rgb(${l},${l},${round(l * 0.94)})`;
      g.save();
      g.transform(1 / cam.k, 0, 0, 1 / cam.k, W / 2 - cam.E / cam.k, H / 2 + cam.N / cam.k);
      g.fill(land);
      g.restore();
      g.globalCompositeOperation = 'source-over';
    }
    // where you have been; the borders themselves are in the picture of the ground
    if (areas && cam.k > 20) {
      g.fillStyle = 'rgba(255, 79, 157, .2)';
      // strong from afar, gone where one reads streets
      g.globalAlpha = cl((log2(cam.k) - log2(20)) / 3.3, 0, 1);
      for (const a of areas.provinces) if (kept.stamps[a.id] && seen(a.box)) (rings(a.rings), g.fill());
      g.globalAlpha = 1;
    }
    if (way.route) {
      const l = way.route.line,
        r = Float64Array.from(l);
      rings([r], false);
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#3b0b22';
      g.lineWidth = 8;
      g.stroke();
      g.strokeStyle = INK.way;
      g.lineWidth = 5;
      g.stroke();
    } else if (way.goal) {
      g.setLineDash([2, 9]);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(X(me.E), Y(me.N));
      g.lineTo(X(way.goal.E), Y(way.goal.N));
      g.strokeStyle = INK.way;
      g.lineWidth = 4;
      g.stroke();
      g.setLineDash([]);
    }
    lights();
    // names, none over another
    drawn = [];
    const written = [],
      boxes = [],
      free = (x0, y0, x1, y1) => !boxes.some((b) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]);
    if (!card.hidden) {
      const r = card.getBoundingClientRect();
      boxes.push([r.left, r.top, r.right, r.bottom]);
    }
    // what the page itself has written on the map
    for (const q of quiet) {
      const r = q.getBoundingClientRect();
      if (r.width) boxes.push([r.left - 8, r.top - 4, r.right + 8, r.bottom + 4]);
    }
    boxes.push([W - 130, H - 44, W, H]);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    const text = (str, x, y, font, fill = '#fff') => {
      g.font = font;
      g.lineJoin = 'round';
      g.lineWidth = 3.4;
      g.strokeStyle = 'rgba(16, 20, 26, .85)';
      g.strokeText(str, x, y);
      g.fillStyle = fill;
      g.fillText(str, x, y);
    };
    let n = 0;
    const most = W * H < 500000 ? 34 : 80;
    for (const [, p, x, y] of going ? [] : NAMES()) {
      if (n > most) break;
      const D = p.kind === 'D',
        P = p.kind === 'P' || D, // an area: its name lies on it, without a sign
        name = own({ en: p.name, th: p.th }),
        font = D ? `300 14px ${FONT}` : P ? `500 ${cam.k > 900 ? 12 : 15}px ${FONT}` : `400 ${p.famous ? 14 : 13}px ${FONT}`;
      g.font = font;
      // a town and the district it gave its name to lie side by side: one name is enough
      if (p !== picked && written.some((q) => q[0] === name && Math.hypot(q[1] - x, q[2] - y) < 240)) continue;
      const w = g.measureText(name).width,
        mine = p === picked,
        // whole names only: an area's moves in from the edge, the chosen one stands left of its needle if there is no room to the right
        x0 = P ? (x < 0 || x > W ? x - w / 2 : cl(x - w / 2, 6, W - w - 6)) : mine && x + 9 + w > W - 4 ? x - 13 - w : x + 9;
      if (mine && (x < 0 || x > W)) continue; // chosen, but out of the picture: no half name at its edge
      if (!mine && (!free(x0 - (P ? 4 : 18), y - 10, x0 + w + 4, y + 10) || x0 < 4 || x0 + w > W - 4)) {
        // no room for the name: the sign alone, if that fits
        if (!P && p.famous && cam.k < 260 && free(x - 8, y - 8, x + 8, y + 8)) (sign(p.kind, x, y), boxes.push([x - 8, y - 8, x + 8, y + 8]), drawn.push([x - 8, y - 8, x + 8, y + 8, p])); // prettier-ignore
        continue;
      }
      n++;
      if (!P) sign(p.kind, x, y);
      text(name, x0, y, font, D ? '#d6cfe6' : P && kept.stamps[p.id] ? '#ffb3d2' : '#fff');
      const b = [x0 - (P ? 2 : 18), y - 10, x0 + w + 4, y + 10];
      boxes.push(b);
      drawn.push([...b, p]);
      written.push([name, x, y]);
    }
    const dot = (E, N, r, fill, edge = '#fff', w = 3) => {
      g.beginPath();
      g.arc(X(E), Y(N), r, 0, 7);
      g.lineWidth = w;
      g.strokeStyle = edge;
      g.stroke();
      g.fillStyle = fill;
      g.fill();
    };
    for (const m of marks())
      dot(m.E, m.N, m.kind === 'find' || m.kind === 'place' ? 3.5 : 5, m.kind === 'job' ? INK.way : m.kind === 'find' ? '#ffd36b' : m.colour || '#fff', m.kind === 'job' ? '#fff' : INK.edge); // prettier-ignore
    for (const p of known) {
      if (!EVENINGS.has(p.id) || p === picked) continue;
      const x = X(p.E),
        y = Y(p.N);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      lantern(x, y, cam.k > 900 ? 0.85 : 1.15);
      drawn.push([x - 9, y - 22, x + 9, y + 2, p]);
    }
    for (const p of kept.pins) {
      const x = X(p[0]),
        y = Y(p[1]);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      needle(x, y, '#fff', INK.edge);
      if (p[2] && cam.k < 200) {
        g.font = `500 13px ${FONT}`;
        const w = g.measureText(p[2]).width;
        text(p[2], x + 9 + w > W - 4 ? x - 13 - w : x + 9, y - 14, g.font);
      }
      drawn.push([x - 9, y - 26, x + 9, y, { name: p[2], th: '', E: p[0], N: p[1], kind: '.', size: 60 }]);
    }
    if (picked) needle(X(picked.E), Y(picked.N), INK.way, '#fff');
    else if (way.goal) needle(X(way.goal.E), Y(way.goal.N), INK.way, '#fff');
    // you
    const x = X(me.E),
      y = Y(me.N);
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.arc(0, 0, 17, 0, 7);
    g.fillStyle = 'rgba(255,79,157,.26)';
    g.fill();
    g.rotate(me.yaw);
    g.beginPath();
    for (const [i, q] of [[0, -10], [7.4, 8], [0, 4.2], [-7.4, 8]].entries()) i ? g.lineTo(...q) : g.moveTo(...q); // prettier-ignore
    g.closePath();
    g.lineWidth = 4;
    g.strokeStyle = INK.edge;
    g.stroke();
    g.fillStyle = '#fff';
    g.fill();
    g.restore();
    // how far a thumb's breadth is; on a phone the card lies there
    if (W <= 760 && !card.hidden) return;
    const px = 90 * cam.k,
      q = 10 ** floor(Math.log10(px)),
      len = [5, 2, 1].map((n) => n * q).find((n) => n <= px),
      lx = W - 24 - len / cam.k,
      ly = H - 18;
    g.beginPath();
    g.moveTo(lx, ly - 5);
    g.lineTo(lx, ly);
    g.lineTo(W - 24, ly);
    g.lineTo(W - 24, ly - 5);
    g.lineWidth = 3.5;
    g.strokeStyle = 'rgba(16,20,26,.8)';
    g.lineCap = 'butt';
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = '#fff';
    g.stroke();
    g.textAlign = 'right';
    text(len >= 1000 ? `${len / 1000} ${t('km')}` : `${len} ${t('m')}`, W - 24, ly - 14, `400 13px ${FONT}`);
    g.textAlign = 'left';
  };
  const needle = (x, y, fill, edge) => {
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - 2, y - 8, x - 9, y - 11, x - 9, y - 18);
    g.arc(x, y - 18, 9, PI, 0);
    g.bezierCurveTo(x + 9, y - 11, x + 2, y - 8, x, y);
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.strokeStyle = edge;
    g.stroke();
    g.fillStyle = fill;
    g.fill();
    g.beginPath();
    g.arc(x, y - 18, 3, 0, 7);
    g.fillStyle = edge;
    g.fill();
  };
  let wait = 0;
  const more = () => {
    // the finer places of what is in view, asked for when the map rests
    const z = round(log2(cam.k)),
      key = [z, round(cam.E / cam.k / 200), round(cam.N / cam.k / 200)].join();
    if (key === asked || cam.k > 130 || performance.now() < wait) return;
    asked = key;
    wait = performance.now() + 250;
    desk
      .inside(cam.E - (W / 2) * cam.k, cam.N - (H / 2) * cam.k, cam.E + (W / 2) * cam.k, cam.N + (H / 2) * cam.k, cam.k, 90)
      .then((r) => {
        extra = r.filter((p) => !known.some((q) => (q.name === p.name || q.th === p.th) && hypot(q.E - p.E, q.N - p.N) < 1500));
        dirty = true;
      })
      .catch(() => {});
  };
  let arrived = -1;
  const tick = (now) => {
    if (!open) return;
    requestAnimationFrame(tick);
    const dt = min(0.05, (now - last) / 1000);
    last = now;
    if (flight) {
      const F = flight;
      F.t = min(1, F.t + dt / F.T);
      const e = F.t < 0.5 ? 4 * F.t ** 3 : 1 - (-2 * F.t + 2) ** 3 / 2,
        up = 4 * e * (1 - e),
        lift = max(0, log(F.top) - max(log(F.a.k), log(F.b.k)));
      cam.k = exp(log(F.a.k) + (log(F.b.k) - log(F.a.k)) * e + lift * up);
      cam.E = F.a.E + (F.b.E - F.a.E) * e;
      cam.N = F.a.N + (F.b.N - F.a.N) * e;
      Object.assign(to, cam);
      if (F.t >= 1) flight = null;
      dirty = true;
    } else {
      if (glide) {
        to.E -= glide[0] * dt * 1000 * to.k;
        to.N += glide[1] * dt * 1000 * to.k;
        clamp(to);
        cam.E = to.E;
        cam.N = to.N;
        const q = exp(-dt * 4.2);
        glide = hypot(...glide) < 0.02 ? null : [glide[0] * q, glide[1] * q];
        dirty = true;
      }
      const q = calm() ? 1 : 1 - exp(-dt * 16);
      if (abs(log2(to.k / cam.k)) > 0.002 || hypot(to.E - cam.E, to.N - cam.N) > cam.k * 0.3) {
        cam.k *= (to.k / cam.k) ** q;
        cam.E += (to.E - cam.E) * q;
        cam.N += (to.N - cam.N) * q;
        dirty = true;
      } else more();
    }
    if (fresh.n !== arrived) ((arrived = fresh.n), (dirty = true));
    if (dirty) ((dirty = false), draw());
  };
  return {
    root,
    words,
    get open() {
      return open;
    },
    look: (E, N, k) => goTo(E, N, k),
    pick,
    /** at: a place to show, or nothing for where you are */
    show(p, o = {}) {
      if (open) return;
      open = true;
      root.hidden = false;
      words();
      size();
      large(true);
      Object.assign(to, { E: me.E, N: me.N, k: way.route ? to.k : cl(to.k, 1.5, 24) });
      Object.assign(cam, to);
      if (!areas) desk.areas().then((a) => a && ((areas = a), (dirty = true))).catch(() => {}); // prettier-ignore
      if (way.route) fit(way.route.line);
      // the first time, all of it: there is more than this street. Later, where one is
      else if (once('map') || o.whole) (Object.assign(cam, whole()), Object.assign(to, cam));
      if (p) (pick(p), goTo(p.E, p.N, p.k || (p.kind === 'm' ? 40 : 4))); // a mountain is seen from farther off than a house
      last = performance.now();
      dirty = true;
      requestAnimationFrame(tick);
      c.focus({ preventScroll: true });
    },
    /**
     * Down into the picture of a place, its name on it, and away when the world itself stands there. words: { name, line };
     * share() -> { of: 0 to 1, what: which part is being fetched, foot: whether one can stand there }. Twelve seconds, then one sees what there
     * is; without ground underfoot a minute at most. ready(): the last thing before the map goes, a promise
     */
    async dive(E, N, words, share, ready) {
      const t0 = performance.now(),
        box = $('.a-there'),
        [title, second, line, bar, what] = box.children,
        name = own(words.name || {}),
        soon = performance.now() + (calm() ? 300 : 1500);
      root.classList.add('going');
      pick(null);
      going = true;
      goTo(E, N, 6, 1.7); // so near that streets show, so far that hills do

      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      title.textContent = name;
      title.lang = tongueOf(name);
      second.textContent = other(words.name || {});
      line.textContent = own(words.line || '');
      bar.hidden = true;
      bar.setAttribute('aria-label', t('getting_there'));
      box.hidden = false;
      let had = 0,
        spent = 0, // a machine that stands still for a while has not been waited for
        then = t0;
      while (open && spent < 60000) {
        const s = share(),
          now = performance.now();
        spent += min(now - then, 500);
        then = now;
        had = max(had, s.of); // it never runs back
        if (now > soon && (had >= 1 || (s.foot && spent > 12000))) break;
        // who arrives at once is spared the bar
        if (now > soon + 400) bar.hidden = false;
        bar.firstChild.style.transform = `scaleX(${had.toFixed(3)})`;
        bar.setAttribute('aria-valuenow', Math.round(had * 100));
        what.textContent = bar.hidden ? '' : t(s.what);
        await wait(80);
      }
      if (open) await ready?.();
      root.classList.add('gone');
      await wait(700);
      root.classList.remove('going', 'gone');
      box.hidden = true;
      going = false;
      if (open) this.hide();
    },
    hide() {
      open = false;
      root.hidden = true;
      pick(null);
      input.value = '';
      found = [];
      hits.hidden = true;
      c.width = c.height = 0; // four bytes for every point of the screen
      large(false);
    },
  };
}
