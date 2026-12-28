// Where the land comes from: the files of the country (js/land/files.js), brought into the shape js/land/height.js and paint.js work with.
// Without files, or with ?made in the address, a made-up country (js/land/made.js) takes their place: for tests and new machines.
import * as made from './made.js';
import * as files from './files.js';
import { raise, raiseWide } from './hills.js';
import { scrap } from '../row.js';
import { again } from '../data.js';
const SIDE = 20000,
  WEST = -25500,
  SOUTH = -30000;
// a worker's addresses begin at its own file
if (typeof document === 'undefined' && globalThis.location) files.setRoot(new URL('../../th/land/', import.meta.url).href);
// A file that does not come is asked for again, twice: whoever took coarser heights instead would see another ground than the others
export { again };
let real = null; // index of the files, or false
const search = globalThis.location?.search || '',
  asked = /[?&]made\b/.test(search),
  any = { has: () => true };
export const index = () =>
  (real ??= asked
    ? Promise.resolve(false)
    : again(files.index).then(
        (i) => ({ ...i, has: new Set(i.tiles), hasWide: new Set(i.wide) }),
        () => /[?&]real\b/.test(search) && { has: any, hasWide: any }, // files that are still being made have no index
      ));
const metres = (h) => {
  const o = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) o[i] = files.BASE + files.UNIT * h[i];
  scrap(h);
  return o;
};
// The same for the wide sheets, which stay as whole numbers, half the memory: metres are made where they are read, wrap() in height.js
const coarse = (h) => ({ h, base: files.BASE, unit: files.UNIT });
// a file that has been read out: its lists go at once, not at the next big cleaning
const spent = (T) => {
  for (const k in T) scrap(T[k]);
};
const key = (A, B) => A + '_' + B;
/** Everything about a tile: h heights and nh how many in a row, w surface of the water and t what water it is (513 x 513), k cover, s shore */
export async function land(A, B) {
  const i = await index();
  if (!i) return made.land(A, B);
  if (!i.has.has(key(A, B))) return null;
  const T = await files.tile(A, B);
  if (!T) return null;
  const w = files.water(T),
    k = files.cover(T),
    ns = 2049,
    h = metres(files.heights(T, 1025)),
    s = files.shore(T, { n: ns, nodes: true });
  spent(T);
  return {
    ...{ h: await raise(h, 1025, A, B), nh: 1025, w: metres(w.level), t: w.kind },
    ...{ k, nk: Math.sqrt(k.length), s, ns, sUnit: 0.1 },
  };
}
/** only the heights, 513 x 513, as whole numbers like the wide sheets: { h, base, unit } */
export async function heights(A, B) {
  const i = await index();
  if (!i) return Promise.resolve(made.heights(A, B)).then((h) => h && { h, base: 0, unit: 1 });
  if (!i.has.has(key(A, B))) return null;
  const T = await files.tile(A, B, ['h']);
  if (!T) return T;
  const h = files.heights(T, 513);
  spent(T);
  return coarse(await raise(h, 513, A, B, 1 / files.UNIT));
}
// Whole country and squares of 80 km: { e, n, step, w (posts in a row), h }
let whole = null;
const farSheet = () => (whole ??= again(files.far).catch(() => null));
export async function far() {
  const i = await index();
  if (!i) return made.far();
  const T = await farSheet();
  if (!T) return null;
  const { e, n, step, cols, pe, pn, pstep, pcols } = T.c,
    shores = files.farShore(T),
    h = files.heights(T),
    k = T.k ? files.cover(T) : null;
  // asked for once (js/land/height.js keeps it): only T.c is wanted again, for the picture
  spent(T);
  T.h = T.k = T.d = T.s = null;
  return {
    ...shores,
    e,
    n,
    step,
    w: cols,
    ...coarse(h),
    k,
    pe,
    pn,
    pstep,
    nk: pcols,
  };
}
/** phone: the wide squares with half as fine a cover. Set before the first is asked for */
export const thrift = { phone: false };
export async function mid(a, b) {
  const i = await index();
  if (!i) return made.mid(a, b);
  if (!i.hasWide.has(key(a, b))) return null;
  const T = await files.wide(a, b, i.half && thrift.phone ? 'phone' : i.slim ? 'slim' : 'full');
  if (!T) return null;
  const k = T.k ? files.cover(T) : null,
    h = files.heights(T, 513);
  spent(T);
  return {
    ...{ e: WEST + a * 80000, n: SOUTH + b * 80000, step: 156.25, w: 513 },
    ...coarse(await raiseWide(h, 513, a, b, 1 / files.UNIT)),
    k,
    nk: k ? Math.sqrt(k.length) : 0,
  };
}
export const picture = async (A, B) => {
  const i = await index();
  return !i ? made.picture(A, B) : i.has.has(key(A, B)) ? files.picture(A, B) : null;
};
export const midPicture = async (a, b) => {
  const i = await index();
  return !i ? made.midPicture(a, b) : i.hasWide.has(key(a, b)) ? files.widePicture(a, b) : null;
};
/** where the picture of the whole country lies: { e, n, step, w, h: its dots } */
export async function farPlace() {
  const i = await index();
  if (!i) return made.farPicture().then((q) => q && { e: q.e, n: q.n, step: q.step, w: q.p.width, h: q.p.height });
  const { c } = (await farSheet()) ?? {};
  return c ? { e: c.pe, n: c.pn, step: c.pstep, w: c.pcols, h: c.prows } : null;
}
/** the picture, and where it lies: { p, e, n, step } */
export async function farPicture() {
  const i = await index();
  if (!i) return made.farPicture();
  const T = await farSheet(),
    p = T && (await files.farPicture());
  return p && { p, e: T.c.pe, n: T.c.pn, step: T.c.pstep };
}
