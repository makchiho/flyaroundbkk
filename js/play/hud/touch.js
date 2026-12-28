// Thumbs on the glass: a stick that appears where the left one lands, the whole right side to look round with, and a few large buttons
// that change with what you are doing. Everything ends up in hands.touch (js/play/input.js).
import { hands, tap, buzz } from '../input.js';
import { play } from '../index.js';
import { kept } from './save.js';
import { t, own } from './say.js';
const { min, max, hypot } = Math;
// what is on the glass: [word, size, held field or one-frame wish]. Order is the reading order; where they lie is in play.css
const SETS = {
  foot: [
    ['run', 'big', 'run'],
    ['jump', 'mid', '!jump'],
    ['view', 'small', '!view'],
  ],
  drive: [
    ['gas', 'pedal', 'gas'],
    ['back', 'broad', 'back'],
    ['hand', 'mid', 'brake'],
    ['horn', 'small', 'horn'],
    ['view', 'small', '!view'],
    ['lights', 'small', '!lights'],
  ],
  swim: [
    ['run', 'big', 'run'],
    ['view', 'small', '!view'],
  ],
};
SETS.boat = SETS.drive;
SETS.guest = [['view', 'small', '!view']]; // somebody else drives
// what the buttons show, drawn in a square of 48 with the pen of ARROWS (screen.js); the word is there for a reader's voice
const SIGNS = {
  run: 'M11 13l11 11-11 11M25 13l11 11-11 11',
  jump: 'M12 25l12-12 12 12M14 37h20',
  view: 'M5 24s7-12 19-12 19 12 19 12-7 12-19 12S5 24 5 24ZM24 30a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',
  horn: 'M8 19v10h7l11 8V11l-11 8ZM33 18a8 8 0 0 1 0 12M38 12a17 17 0 0 1 0 24',
  lights: 'M22 11c-20 0-20 26 0 26ZM29 14l12-3M29 24h13M29 34l12 3',
  gas: 'M12 29l12-12 12 12',
  back: 'M12 19l12 12 12-12',
  // the lamp of a parked car
  hand: 'M24 12a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM21 30V18h4a3.6 3.6 0 0 1 0 7.2h-4M9 13a17 17 0 0 0 0 22M39 13a17 17 0 0 1 0 22',
};
const el = (tag, cls, kids = []) => {
  const e = document.createElement(tag);
  e.className = cls;
  e.append(...kids);
  return e;
};
export function thumbs(canvas, root) {
  const knob = el('i', 'knob'),
    stick = el('div', 'stick', [knob]),
    box = el('div', 'pads');
  stick.setAttribute('aria-hidden', 'true');
  root.append(stick, box);
  const T = hands.touch,
    fingers = new Map(); // pointer -> { what: 'stick' | 'look', x, y }
  const reach = () => min(64, innerHeight * 0.17, innerWidth * 0.17);
  let base = null;
  const lay = (x, y, dx, dy) => {
    stick.style.transform = `translate(${x}px, ${y}px)`;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  // pushed forward as far as it goes and held there: running, so that the other thumb stays free to look round
  let dash = 0;
  const push = (hard) => {
    if (hard && !dash)
      dash = setTimeout(() => {
        T.dash = true;
        stick.classList.add('dash');
        buzz(0.15, 20);
      }, 380);
    if (!hard && dash) {
      clearTimeout(dash);
      dash = 0;
      T.dash = false;
      stick.classList.remove('dash');
    }
  };
  const free = () => {
    push(false);
    T.on = false;
    T.x = T.y = 0;
    base = null;
    stick.classList.remove('on');
    rest();
  };
  // while nobody holds it, it lies faintly where a left thumb falls, so that nobody has to be told
  const rest = () => {
    if (base) return;
    const r = reach() + 26;
    lay(r, innerHeight - r - 14, 0, 0);
  };
  addEventListener('resize', rest);
  rest();
  const down = (e) => {
    if (!hands.live || hands.held || e.pointerType === 'mouse') return;
    e.preventDefault();
    touched();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    const left = e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.24;
    if (left && !base && !(hands.tilt !== null && play.ride)) {
      base = { id: e.pointerId, x: e.clientX, y: e.clientY };
      fingers.set(e.pointerId, { what: 'stick' });
      lay(base.x, base.y, 0, 0);
      stick.classList.add('on');
      T.on = true;
    } else fingers.set(e.pointerId, { what: 'look', x: e.clientX, y: e.clientY });
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    // a thumb that lay there before one could walk (while arriving, under a panel) counts from where it is now, not only once it is lifted
    if (!f) return void (e.pointerType === 'touch' && down(e));
    hands.at = 0;
    if (f.what === 'look') {
      T.lx += e.clientX - f.x;
      T.ly += e.clientY - f.y;
      f.x = e.clientX;
      f.y = e.clientY;
      return;
    }
    const r = reach();
    let dx = e.clientX - base.x,
      dy = e.clientY - base.y;
    const d = hypot(dx, dy);
    if (d > r) {
      // the thumb has gone further than the stick: the stick comes along, so that turning back answers at once
      const k = (d - r) / d;
      base.x += dx * k;
      base.y += dy * k;
      dx -= dx * k;
      dy -= dy * k;
    }
    lay(base.x, base.y, dx, dy);
    const dead = 0.12,
      q = min(1, hypot(dx, dy) / r),
      k = q < dead ? 0 : (q - dead) / (1 - dead) / q;
    // once running it takes less to go on than it took to begin
    push(!play.ride && dy < -r * (T.dash ? 0.55 : 0.8) && hypot(dx, dy) > r * (T.dash ? 0.7 : 0.97));
    T.x = (dx / r) * k;
    T.y = (-dy / r) * k;
  });
  const up = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (f.what === 'stick') free();
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
  const touched = () => {
    hands.at = 0;
    if (hands.kind !== 'touch') {
      hands.kind = 'touch';
      root.dataset.hand = 'touch';
    }
  };

  // ---- the buttons: a thumb may slide from one to the next, as a foot does from pedal to pedal ----
  let set = '',
    buttons = [];
  const on = new Map(); // pointer -> button
  const press = (b, yes, id) => {
    if (!b) return;
    b.held = max(0, b.held + (yes ? 1 : -1));
    b.e.classList.toggle('down', b.held > 0);
    if (b.wish) {
      if (yes && b.held === 1) (tap(b.wish), buzz(0.2, 20));
    } else {
      const v = b.held > 0;
      T[b.field] = b.field === 'gas' || b.field === 'back' ? (v ? 1 : 0) : v;
    }
    if (yes) on.set(id, b);
    else on.delete(id);
  };
  const under = (x, y) => {
    let best = null,
      near = 14; // a little beside it still counts
    for (const b of buttons) {
      if (b.e.hidden) continue;
      const r = b.e.getBoundingClientRect(),
        d = max(r.left - x, x - r.right, r.top - y, y - r.bottom);
      if (d < near) ((near = d), (best = b));
    }
    return best;
  };
  // The sound is off until somebody asks for it, and whoever sounds a horn has asked. Once only: after that they know where it is switched off. (As the finger
  // leaves the glass: an iPhone starts a page's sound only then)
  let asked = false;
  const loud = () => {
    const snd = document.getElementById('snd');
    if (!asked && snd?.getAttribute('aria-pressed') === 'false') snd.click();
    asked = true;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button) return;
    e.preventDefault();
    touched();
    const b = under(e.clientX, e.clientY);
    if (!b) return;
    try {
      box.setPointerCapture(e.pointerId);
    } catch {}
    press(b, true, e.pointerId);
  });
  box.addEventListener('pointermove', (e) => {
    const was = on.get(e.pointerId);
    if (!was || was.wish) return;
    const b = under(e.clientX, e.clientY);
    if (b === was || !b || b.wish) return;
    press(was, false, e.pointerId);
    press(b, true, e.pointerId);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    box.addEventListener(n, (e) => {
      const b = on.get(e.pointerId);
      press(b, false, e.pointerId);
      if (n === 'pointerup' && b?.word === 'horn') loud();
    });
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  // for a keyboard or a reader's voice, which press without a finger
  box.addEventListener('click', (e) => {
    if (e.detail) return;
    const b = buttons.find((q) => q.e === e.target.closest('button'));
    if (b?.wish) tap(b.wish);
  });
  const build = (name) => {
    for (const [id, b] of on) press(b, false, id);
    set = name;
    buttons = (SETS[name] || []).map(([word, size, does]) => {
      const e = el('button', `pad ${size} p-${word}`);
      e.type = 'button';
      if (SIGNS[word]) e.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${SIGNS[word]}"/></svg>`;
      return { e, word, held: 0, wish: does[0] === '!' ? does.slice(1) : null, field: does };
    });
    // the one that says what "use" would do
    const e = el('button', 'pad use');
    e.type = 'button';
    e.hidden = true;
    e.append(el('span', ''));
    // and a second one above it, for a seat that has an offer of its own
    const e2 = el('button', 'pad use also');
    e2.type = 'button';
    e2.hidden = true;
    e2.append(el('span', ''));
    buttons.push({ e: e2, word: 'also', held: 0, wish: null }, { e, word: 'use', held: 0, wish: 'use' });
    box.replaceChildren(...buttons.map((b) => b.e));
    box.className = 'pads for-' + name;
    words();
  };
  const words = () => {
    for (const b of buttons)
      if (b.word !== 'use' && b.word !== 'also') {
        b.e.setAttribute('aria-label', t(b.word));
      }
  };
  let offered = '';
  const drop = () => {
    fingers.clear();
    for (const [id, b] of on) press(b, false, id);
    free();
  };
  // a call comes in, another app, another tab: nobody tells the page that the fingers have gone
  addEventListener('blur', drop);
  document.addEventListener('visibilitychange', () => document.hidden && drop());
  return {
    words: () => ((offered = ''), words()),
    free: drop,
    /** mode: which set of buttons; offer: what "use" would do, as words, or ''; also: { words, wish } what else one can do there */
    show(mode, offer, also) {
      const name = play.ride?.guest ? 'guest' : SETS[mode] ? mode : mode === 'boat' ? 'boat' : play.ride ? 'drive' : 'foot';
      if (name !== set) (build(name), (offered = ''));
      stick.classList.toggle('rest', name !== 'guest' && !(hands.tilt !== null && play.ride));
      const can = play.ride?.can;
      for (const b of buttons) if (b.word !== 'use' && b.word !== 'also') b.e.hidden = can?.[b.word === 'hand' ? 'brake' : b.word] === false || (kept.set.pedals === 'stick' && /gas|back/.test(b.word)); // prettier-ignore
      const two = buttons[buttons.length - 2];
      two.wish = also?.wish || null;
      two.e.hidden = !also;
      if (also && two.said !== also.words) two.e.firstChild.textContent = two.said = also.words;
      const words = offer || '';
      if (words !== offered) {
        offered = words;
        const b = buttons[buttons.length - 1];
        b.e.hidden = !words;
        if (words) b.e.firstChild.textContent = own(words);
        if (b.e.offsetWidth) two.e.style.setProperty('--beside', b.e.offsetWidth + 10 + 'px'); // on a low screen the second stands left of it
      }
    },
  };
}
