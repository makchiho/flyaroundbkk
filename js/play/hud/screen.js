// What stands on the picture while you play: the small map's place, the name of the street, speed, corners, hints, the job at hand.
// Only the elements and how to write into them; what they say is decided in index.js. Nothing is touched unless its words have changed.
import { t, own, other, lang, dress, tongueOf } from './say.js';
export const ARROWS = {
  // drawn in a square of 48: the way you come from below, the way you go in full white
  straight: 'M24 42V9M14 19 24 8l10 11',
  left: 'M31 42V24a8 8 0 0 0-8-8H9M18 6 8 16l10 10',
  right: 'M17 42V24a8 8 0 0 1 8-8h14M30 6l10 10-10 10',
  keepleft: 'M29 42V30L17 14M16 27l-1-15 14 5',
  keepright: 'M19 42V30l12-16M32 27l1-15-14 5',
  uturn: 'M15 42V19a9 9 0 0 1 18 0v15M24 26l9 10 9-10',
  arrive: 'M24 44c8-11 13-17 13-24a13 13 0 0 0-26 0c0 7 5 13 13 24ZM24 25a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
};
const HTML = `
<div class="h-caption" role="status"><b></b><span></span><small></small></div>
<button type="button" class="h-mini" data-t-label="map"><canvas aria-hidden="true"></canvas></button>
<p class="h-road"><b></b><span></span><small></small></p>
<p class="h-dial" aria-hidden="true"><b></b><i></i><small></small><em></em></p>
<div class="h-top"><p class="h-now"><b></b><span></span></p><p class="h-money" role="status"><b></b><span></span></p></div>
<div class="h-turn"><svg viewBox="0 0 48 48" aria-hidden="true"><path/></svg><p><b></b><span></span></p></div>
<div class="h-task"><b></b><span></span><i></i><button type="button" class="h-quit" data-t="give_up"></button></div>
<div class="h-slip" role="status"></div>
<div class="h-stamp" role="status"></div>
<p class="h-ask" role="status"><kbd></kbd><span></span><kbd hidden></kbd><span hidden></span></p>
<ul class="h-keys"></ul>
<p class="h-heard" role="log"></p>
<p class="h-line" role="status"></p>
<button type="button" class="h-menu" data-t-label="menu"><i></i><i></i></button>
<button type="button" class="h-photo" data-t-label="photo"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 16h8l3-5h10l3 5h8v21H8ZM24 32a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"/></svg></button>
<button type="button" class="h-tuk" data-t-label="fetch"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 17c5-5 12-7 20-7s14 2 18 6l-1 3H5ZM8 19v13M35 19l5 11M8 26h12v6M18 37h13M6 32h27l2-4h6l4 5v4h-3"/><circle cx="12" cy="37" r="5"/><circle cx="37" cy="37" r="5"/></svg><kbd></kbd></button>`;
export function screen() {
  const root = document.createElement('div');
  root.id = 'hud';
  root.hidden = true;
  root.lang = lang();
  root.innerHTML = HTML;
  document.body.append(root);
  dress(root);
  const $ = (q) => root.querySelector('.h-' + q),
    was = new Map();
  /** Writes words into an element, or hides it when there are none */
  const write = (e, s = '') => {
    if (was.get(e) === s) return false;
    was.set(e, s);
    e.textContent = s;
    e.hidden = !s;
    return true;
  };
  const show = (e, on) => {
    if (was.get(e) === on) return;
    was.set(e, on);
    e.classList.toggle('on', on);
  };
  const S = { root, $, write, show };
  /** For whoever listens instead of looking: only what is new, not every metre and second */
  S.tell = (words) => words && write($('heard'), words);

  const cap = $('caption');
  let capEnd = 0;
  /** The name of where you have just come to, large, for a few seconds */
  S.caption = (name, under, sec = 5) => {
    write(cap.children[0], own(name));
    write(cap.children[1], other(name));
    cap.children[1].lang = tongueOf(other(name));
    write(cap.children[2], under || '');
    show(cap, true);
    capEnd = performance.now() + sec * 1000;
  };
  const road = $('road');
  S.road = (name, area) => {
    write(road.children[0], own(name));
    write(road.children[1], other(name));
    write(road.children[2], area || '');
  };
  /** Gone from there, and far: neither name holds any longer */
  S.left = () => {
    capEnd = 0;
    show(cap, false);
    S.road(null, '');
  };
  const dial = $('dial');
  S.dial = (n, unit, gear, revs) => {
    show(dial, n !== null);
    if (n === null) return;
    write(dial.children[0], String(n));
    write(dial.children[1], gear == null ? '' : String(gear));
    write(dial.children[2], unit);
    const r = revs == null ? -1 : Math.round(revs * 50) / 50;
    if (was.get(dial.children[3]) !== r) {
      was.set(dial.children[3], r);
      dial.children[3].hidden = r < 0;
      dial.children[3].style.transform = `scaleX(${Math.max(0, r)})`;
      dial.children[3].classList.toggle('hot', r > 0.86);
    }
  };
  const turn = $('turn'),
    path = turn.querySelector('path');
  /** kind: a key of ARROWS or null for nothing */
  S.turn = (kind, far, words) => {
    show(turn, !!kind);
    if (!kind) return;
    if (was.get(path) !== kind) (was.set(path, kind), path.setAttribute('d', ARROWS[kind] || ARROWS.straight));
    write(turn.querySelector('b'), far);
    const span = turn.querySelector('span');
    if (write(span, words) && kind !== 'straight') S.tell(`${far} ${words}`);
  };
  const ask = $('ask');
  /** What the key does here, and what a second one does (a seat with an offer of its own: jump to stand up) */
  S.ask = (key, words, key2 = '', also = '') => {
    show(ask, !!words);
    if (!words) return;
    for (const [i, w] of [key, words, also && key2, also].entries()) {
      ask.children[i].hidden = !w;
      write(ask.children[i], w);
    }
  };
  const tuk = $('tuk');
  let tukEnd = 0;
  /** The tuk-tuk that can be sent for, at the edge of the picture for so many seconds; key: what does it without a finger */
  S.tuk = (sec) => {
    show(tuk, !!sec);
    tukEnd = sec ? performance.now() + sec * 1000 : 0;
  };
  S.tukKey = (key) => write(tuk.lastChild, key);
  S.tukOn = () => !!tukEnd;
  const line = $('line');
  let lineEnd = 0,
    held = null; // the words that wait for a stamp, and for how many seconds they are to stand
  S.line = (words, sec = 5) => {
    held = null;
    // a stamp has just come down: what is to be read next waits until it has gone
    if (words && markEnd) return void (held = [words, sec]);
    if (words || !sec) line.textContent = words || ''; // without seconds it goes at once, not in a fade
    show(line, !!words);
    lineEnd = performance.now() + sec * 1000;
  };
  const keys = $('keys');
  let keysEnd = 0,
    keysFrom = 0;
  /** rows: [[['W','A','S','D'], 'walk'], ...]; or one line of words for thumbs */
  S.keys = (rows, sec = 12) => {
    if (rows)
      keys.replaceChildren(
        ...rows.map(([caps, words]) => {
          const li = document.createElement('li');
          for (const c of caps) li.append(Object.assign(document.createElement('kbd'), { textContent: c }));
          li.append(words);
          return li;
        }),
      );
    show(keys, !!rows);
    keysFrom = performance.now();
    keysEnd = keysFrom + sec * 1000;
  };
  /** Whoever is under way has found the keys: they go, once they have been there long enough to be read */
  S.moving = (t0) => (keysEnd = Math.min(keysEnd, Math.max(keysFrom + 2500, t0 + 700)));
  const now = $('now');
  S.now = (clock, sky) => (write(now.children[0], clock), write(now.children[1], sky));
  const cash = $('money');
  let cashEnd = 0;
  S.money = (n, change, why) => {
    write(cash.children[0], n);
    write(cash.children[1], [change, why].filter(Boolean).join('  '));
    show(cash, true);
    cashEnd = performance.now() + 5000;
  };
  const task = $('task');
  S.task = (o) => {
    show(task, !!o);
    if (!o) return;
    write(task.children[0], o.title);
    if (write(task.children[1], o.words)) S.tell(`${o.title}: ${o.words}`);
    write(task.children[2], o.clock || '');
    task.children[2].classList.toggle('late', !!o.late);
    write(task.children[3], o.quit === false ? '' : o.quit || t('give_up'));
    S.leave = o.leave || null;
  };
  const slip = $('slip');
  let slipEnd = 0;
  /** What a job was worth: { title, rows: [[words, number], ...], total } */
  S.slip = (o, sec = 7) => {
    const line = (cls, a, b) => {
      const p = document.createElement('p');
      p.className = cls;
      p.append(
        Object.assign(document.createElement('span'), { textContent: a }),
        Object.assign(document.createElement('b'), { textContent: b }),
      );
      return p;
    };
    slip.replaceChildren(
      Object.assign(document.createElement('h3'), { textContent: o.title }),
      ...o.rows.map(([a, b]) => line('', a, b)),
      ...(o.total ? [line('sum', t('paid'), o.total)] : []),
    );
    show(slip, true);
    slipEnd = performance.now() + sec * 1000;
  };
  const mark = $('stamp');
  let markEnd = 0,
    last = null;
  const waiting = []; // stamps that come down when nobody is speaking and nothing else is to be read
  const BUSY = '.h-talk.on,.h-slip.on,.h-card.on,.h-beat.on,.h-wide.on,.h-title.on,.h-again.on,.h-caption.on';
  /** true while one climbs, on foot or up stairs: no stamp then */
  S.hush = false;
  /** A new stamp comes down on a corner of paper. svg: see panes.js */
  S.stamp = (...a) => waiting.push(a);
  const press = (svg, name, sight) => {
    mark.innerHTML = svg;
    mark.append(Object.assign(document.createElement('span'), { textContent: t('stamp_got', { name }) }));
    mark.classList.toggle('sight', !!sight);
    show(mark, false);
    // laid out in the one picture, seen in the next: both at once held the picture up
    requestAnimationFrame(() => requestAnimationFrame(() => markEnd && show(mark, true)));
    markEnd = performance.now() + 3000;
  };
  /** Is anything written that wants to be read? */
  S.busy = () => !!(lineEnd || held || waiting.length || markEnd || keysEnd || root.querySelector(BUSY));
  let drawn = 0;
  S.tick = (t0) => {
    // words have a time to be read. While the picture stood still, behind a click that builds half a town, nobody read them
    const lost = drawn ? Math.max(0, t0 - drawn - 250) : 0;
    drawn = t0;
    if (lost) {
      if (slipEnd) slipEnd += lost;
      if (markEnd) markEnd += lost;
      if (capEnd) capEnd += lost;
      if (lineEnd) lineEnd += lost;
      if (tukEnd) tukEnd += lost;
      if (keysEnd) keysEnd += lost;
    }
    if (slipEnd && t0 > slipEnd) ((slipEnd = 0), show(slip, false));
    if (markEnd && t0 > markEnd) ((markEnd = 0), show(mark, false));
    if (held && !markEnd) S.line(...held);
    if (waiting.length || markEnd) {
      const busy = S.hush || root.querySelector(BUSY) || (!markEnd && lineEnd);
      if (busy && markEnd) {
        // words that come while it lies there go first; if it was only just put down, it comes again
        // (once: on a slope one climbs and does not climb in turns)
        if (markEnd - t0 > 1800 && !last.again) ((last.again = true), waiting.unshift(last));
        ((markEnd = 0), show(mark, false));
      } else if (!busy && !markEnd) press(...(last = waiting.shift()));
    }
    if (capEnd && t0 > capEnd) ((capEnd = 0), show(cap, false));
    if (tukEnd && t0 > tukEnd) S.tuk(0);
    if (lineEnd && t0 > lineEnd) ((lineEnd = 0), show(line, false));
    if (keysEnd && t0 > keysEnd) ((keysEnd = 0), show(keys, false));
    if (cashEnd && t0 > cashEnd) ((cashEnd = 0), show(cash, false));
  };
  return S;
}
