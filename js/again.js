// Where somebody was, for a page that has to begin anew without being asked to: the graphics card was taken away (phones do that to pages in
// the background), or the system closed the page for want of memory. What the page has given to the card it does not keep, so nothing can be put
// back: it loads again, and goes on at the same place. The note stays in this tab. Whoever leaves by himself takes it along: no note, no return.
import { LIGHT } from './shade/common.js';
import { O } from './land/frame.js';
const KEY = 'city-back',
  MOST = 2, // times in a row; if the place itself is too much, the third start is an ordinary one
  FINE = 90000; // ms after which a return has gone well
const box = () => globalThis.sessionStorage; // (some browsers inside other apps throw here)
const still = new URLSearchParams(globalThis.location?.search || '').has('still');
const put = (n) => {
  try {
    n ? box().setItem(KEY, JSON.stringify(n)) : box().removeItem(KEY);
  } catch {}
};
/** { mode: 'map' | 'fly' | 'foot' | 'drive', E, N, up, yaw, pit, d, v, ride, hour, follow, sky, tries } or null: an ordinary beginning */
export const back = still ? null : take();
function take() {
  try {
    const n = JSON.parse(box().getItem(KEY) || 'null');
    // js/main.js loads the page once more, with a lighter city: the note is for that one
    if (n && box().getItem('city-up') === '1' && LIGHT < 2) return null;
    put(null);
    return n && Number.isFinite(n.E) && Number.isFinite(n.N) && n.tries < MOST ? n : null;
  } catch {
    return null;
  }
}
const round = (v, k = 10) => Math.round(v * k) / k;
let read = null,
  since = 0,
  left = false; // on its way out: the browser says `hidden` once more after that
/** Writes it down now */
export function note() {
  if (!read || left) return;
  let n = null;
  try {
    n = read();
  } catch (e) {
    console.error('again', e);
  }
  put(n && { ...n, tries: performance.now() - since < FINE ? (back?.tries || 0) + 1 : 0 });
}
/** From now on, every few seconds. here: the parts of the page { E, C, mods } */
export function watch({ E, C, mods }) {
  since = performance.now();
  read = () => {
    const { play } = mods.play || {},
      { bird } = mods,
      mode = play?.mode || (bird?.flying?.() ? 'fly' : 'map'),
      all = {
        mode,
        hour: round(E.hour, 100),
        follow: E.following(),
        sky: document.querySelector('#sky [aria-checked=true]')?.dataset.k,
      },
      at = (x, z) => ({ E: round(x + O.x), N: round(-z - O.z) });
    if (mode === 'fly') {
      const S = bird.state;
      if (S.auto) return null; // the opening flight: that is an ordinary beginning
      return { ...all, ...at(S.p.x, S.p.z), up: round(S.p.y), yaw: round(S.yaw, 100), v: round(S.v) };
    }
    if (mode === 'map')
      return { ...all, ...at(C.t.x, C.t.z), up: round(C.h), d: round(C.d), yaw: round(C.yaw, 100), pit: round(C.pit, 100) };
    const { me, ride } = play;
    return {
      ...all,
      mode: mode === 'drive' ? 'drive' : 'foot',
      ...at(me.x, me.z),
      up: round(me.y),
      yaw: round(me.yaw, 100),
      ride: ride?.id,
    };
  };
  setInterval(() => document.hidden || note(), 4000);
}
/** The visitor is leaving. Pages that are only put aside come back as they were: pageshow */
export function forget() {
  left = true;
  put(null);
}
globalThis.addEventListener?.('pageshow', () => (left = false));
