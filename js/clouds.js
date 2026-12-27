// After a jump the picture stays in the cloud (js/veil.js) until the place it goes to can be seen, instead of showing open sea where the
// land is still on its way. A small line says what is missing, for whoever waits longer than a moment.
//   need(id, words, ready)   one more thing that has to stand first: words [English, Thai], ready(x, z) in scene metres -> true when it is there;
//                            most: seconds it may hold the picture up by itself
//   missing(x, z)            the first that is not there yet: { id, words }, or null. In Bangkok's own ground always null: it is there at once
//   cover(x, z)              shuts the picture until nothing is missing there, MOST seconds at the longest -> a promise of that moment
//   step()                   js/controls.js calls it with every picture
//   clock()                  -> f: f() is the real seconds since then. A slow machine's own seconds are far longer, and a page in the back stands still
import { toCountry, toScene } from './land/frame.js';
import { land } from './land/index.js';
import { old } from './border.js';
import { veil, into } from './veil.js';
import { t, own } from './play/hud/say.js';
export const MOST = 25;
const needs = [];
export function need(id, words, ready, most = MOST) {
  const k = needs.findIndex((n) => n.id === id);
  needs.splice(k < 0 ? needs.length : k, k < 0 ? 0 : 1, { id, words, ready, most });
}
need('land', ['the land', 'ผืนดิน'], (x, z) => land.ready(x, z) && land.shown(x, z));
need('wood', ['the trees', 'ต้นไม้'], (x, z) => land.planted(x, z, 150), 6);
export function missing(x, z, spent = {}) {
  if (old(...toCountry(x, z))) return null;
  for (const n of needs)
    try {
      if (!((spent[n.id] || 0) >= n.most) && !n.ready(x, z)) return n;
    } catch (e) {
      console.error('clouds', n.id, e.stack || e); // what cannot say whether it is there holds nobody up
    }
  return null;
}
export function clock() {
  let was = performance.now(),
    sum = 0;
  return () => {
    const t = performance.now();
    sum += Math.min(5, (t - was) / 1000); // a page that comes back from behind has not used up its patience
    was = t;
    return sum;
  };
}
let now = null, // { E, N, past, k, done, all }: country metres, seconds in the cloud, how thick it is, whoever waits for it
  line = null;
/** the small line in the cloud; null: none */
export function tell(n) {
  const s = n ? t('waits_for', { what: own(n.words) }) : '';
  if (!line) {
    if (!s) return;
    line = document.createElement('div');
    line.setAttribute('role', 'status');
    line.style.cssText =
      'position:fixed;left:0;right:0;bottom:22%;text-align:center;pointer-events:none;color:#fff;font:500 15px/1.4 inherit;font-family:inherit;text-shadow:0 0 2px rgba(20,30,50,.7),0 1px 9px rgba(20,30,50,.75);transition:opacity .4s;opacity:0';
    into(line);
  }
  if (s) line.textContent = s;
  line.style.opacity = s ? 0.92 : 0;
}
export const covered = () => !!now && !now.done;
export function cover(x, z) {
  if (typeof document === 'undefined' || !document.getElementById('c') || !missing(x, z)) return Promise.resolve();
  const [E, N] = toCountry(x, z);
  if (now && !now.done) Object.assign(now, { E, N, spent: {} });
  else now = { E, N, past: clock(), was: 0, k: 1, done: false, all: [], spent: {} };
  now.k = 1;
  veil(1);
  return new Promise((r) => now.all.push(r));
}
export function step() {
  if (!now) return;
  const t = now.past(),
    dt = t - now.was;
  now.was = t;
  if (!now.done) {
    const n = missing(...toScene(now.E, now.N), now.spent);
    if (n) now.spent[n.id] = (now.spent[n.id] || 0) + dt;
    if (n && t < MOST) return void (t > 1.5 && tell(n));
    now.done = true;
    tell(null);
    for (const r of now.all) r();
  }
  now.k -= Math.min(dt, 0.15) / 1.1;
  veil(now.k);
  if (now.k <= 0) now = null;
}
