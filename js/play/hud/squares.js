// The map in squares, as pictures ready to be laid down: asks the drawing worker for those that are missing and shows what there is of
// the coarser ones meanwhile. Shared by the small map and the large one.
import { ask as put, drop, SMALL } from './helper.js';
export const SIZE = 256; // pixels of the screen
// a square is s * s * a quarter of a megabyte
const s = Math.min(SMALL ? 1.5 : 2, Math.max(1, Math.ceil((globalThis.devicePixelRatio || 1) - 0.25))),
  have = new Map(), // 'level/i/j' -> { b: picture or null while it is on its way, t: when it was last used }
  asked = new Map();
const FEW = SMALL ? 14 : 60, // kept for the small map
  MANY = SMALL ? 40 : 180; // and while the large one is open
let local = null,
  most = FEW;
export const level = (k) => Math.max(-1, Math.min(12, Math.round(Math.log2(k)))); // the whole power of two nearest to so many metres a pixel
const start = () => {
  // older browsers draw it here
  if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap)
    local ??= import('./ink-worker.js');
};
function arrived(key, b, more) {
  const was = have.get(key);
  was?.b?.close?.(); // the same square without its hills
  have.set(key, { ...was, b, more, t: performance.now() });
  fresh.n++;
}
/** For measuring: how many pictures are kept, and their bytes */
export const held = () => {
  const L = [...have.values()].filter((v) => v.b);
  return { n: L.length, bytes: L.reduce((a, v) => a + v.b.width * v.b.height * 4, 0) };
};
/** How many squares are still on their way */
export const awaited = () => asked.size;
export const fresh = { n: 0 }; // counts up whenever a square has arrived
function ask(key, z, i, j) {
  start();
  const v = { b: null, t: performance.now(), n: round };
  have.set(key, v);
  const k = 2 ** z,
    m = { E: i * SIZE * k, N: (j + 1) * SIZE * k, k, size: SIZE, s };
  if (!local) {
    const n = put(m, (d) => {
      if (!d.more) asked.delete(n);
      if (d.b) arrived(key, d.b, d.more);
      if (!d.err) return;
      const gone = () => have.get(key) === v && (v.b?.close?.(), have.delete(key));
      if (d.err === 'dropped') return void (have.get(key)?.b?.close?.(), have.delete(key));
      console.warn('map', d.err);
      setTimeout(gone, 5000); // asked for again when it is looked at again, but not with every picture
    });
    asked.set((v.id = n), key);
  } else
    local
      .then((L) =>
        L.square(
          m,
          (n) => Object.assign(document.createElement('canvas'), { width: n, height: n }),
          (c) => c && arrived(key, c),
        ),
      ) // prettier-ignore
      .then((later) => later?.())
      .catch((e) => console.warn('map', e));
}
let round = 0; // how many times a map has been laid
const tidy = () => {
  // what a flight over the country has asked for and left behind is not drawn any more: it would keep the place one goes to waiting
  if (!local)
    for (const v of have.values()) if ((!v.b || v.more) && v.id && !v.off && round - v.n > 4) ((v.off = true), drop(v.id)); // prettier-ignore
  // only pictures take room. What is on its way must not count, or it drives out those that are being looked at
  const all = [...have].filter(([, v]) => v.b),
    old = all.filter(([, v]) => v.n !== round); // what lies on the screen stays, however much it is
  if (all.length <= most) return;
  old.sort((a, b) => a[1].t - b[1].t);
  for (const [k, v] of old.slice(0, all.length - most)) (v.b.close?.(), have.delete(k));
};
/** The large map is open, or closed again: then nearly all of it is let go of */
export const large = (on) => {
  most = on ? MANY : SMALL ? 6 : FEW; // of the country seen from afar the small map has no use
  tidy();
  if (!on) most = FEW;
};
/** Orders the squares of a box without laying them: where a flight is going. The box asked for last is served first */
export function want(E0, N0, E1, N1, k) {
  const z = level(k),
    side = SIZE * 2 ** z;
  for (let j = Math.floor(N0 / side); j <= Math.floor(N1 / side); j++)
    for (let i = Math.floor(E0 / side); i <= Math.floor(E1 / side); i++) {
      const key = `${z}/${i}/${j}`,
        v = have.get(key);
      if (v) ((v.t = performance.now()), (v.n = round));
      else ask(key, z, i, j);
    }
}
/** Is there something to lay down everywhere in a box, however coarse? */
export function covered(E0, N0, E1, N1, k) {
  const z = level(k),
    side = SIZE * 2 ** z;
  for (let j = Math.floor(N0 / side); j <= Math.floor(N1 / side); j++)
    for (let i = Math.floor(E0 / side); i <= Math.floor(E1 / side); i++) {
      let any = false;
      for (let up = 0; up < 7 && !any; up++) any = !!have.get(`${z + up}/${i >> up}/${j >> up}`)?.b;
      if (!any) return false;
    }
  return true;
}
/** passing: on a flight, when nothing is asked for that one only flies over.
 * Lays the squares that cover a box onto g, whose axes are metres east and metres SOUTH; k: metres a pixel. -> whether all were there */
export function lay(g, E0, N0, E1, N1, k, ahead = 0, passing = false) {
  const z = level(k),
    now = performance.now(),
    side = SIZE * 2 ** z;
  let whole = true;
  round++;
  for (let j = Math.floor(N0 / side) - ahead; j <= Math.floor(N1 / side) + ahead; j++)
    for (let i = Math.floor(E0 / side) - ahead; i <= Math.floor(E1 / side) + ahead; i++) {
      const key = `${z}/${i}/${j}`,
        v = have.get(key),
        seen = i * side < E1 && (i + 1) * side > E0 && j * side < N1 && (j + 1) * side > N0;
      if (!v && !passing) ask(key, z, i, j);
      if (v) ((v.t = now), (v.n = round));
      if (!seen) continue;
      const E = i * side,
        N = (j + 1) * side;
      if (v?.b) {
        g.drawImage(v.b, E, -N, side * 1.002, side * 1.002);
        continue;
      }
      whole = false;
      // a coarser one in its place, cut to fit; or the finer ones, when the map has just drawn back
      let any = false;
      for (let up = 1; up < 7 && !any; up++) {
        const p = have.get(`${z + up}/${i >> up}/${j >> up}`);
        if (!p?.b) continue;
        const n = 1 << up,
          w = p.b.width / n;
        g.drawImage(p.b, (i & (n - 1)) * w, (n - 1 - (j & (n - 1))) * w, w, w, E, -N, side * 1.002, side * 1.002);
        any = true;
      }
      for (let down = 1; down < 3 && !any; down++) {
        const n = 1 << down,
          w = side / n;
        for (let a = 0; a < n * n; a++) {
          const x = a % n,
            y = Math.floor(a / n),
            p = have.get(`${z - down}/${i * n + x}/${j * n + y}`);
          if (p?.b) (g.drawImage(p.b, E + x * w, -(j * side + (y + 1) * w), w * 1.002, w * 1.002), (any = true));
        }
      }
      // nothing at all: one large square first (the newest question is answered first), it serves until the others come
      if (!any && !passing && z < 11) {
        const far = `${z + 2}/${i >> 2}/${j >> 2}`;
        if (!have.has(far)) ask(far, z + 2, i >> 2, j >> 2);
        else have.get(far).n = round;
      }
    }
  tidy();
  return whole;
}
