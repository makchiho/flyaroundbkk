// Where on a rock trees find hold and dripstone hangs (ledges and edges of karst-field.js). It takes seconds for a coast, and a place cannot
// stand before it is known: so it is worked out beforehand and lies in hold.js beside the place (made by tools/dev/andaman/hold.mjs, run it after
// every change of a rock or of karst-field.js). What is not found there, a worker looks for, and where there is none the page.
import { ledges, edges } from './karst-field.js';
export const KEEP = new Map();
const books = new Map(),
  open = new Map();
let worker = null,
  count = 0,
  rest = 0;
// all that was asked for is worked out by the page after all
const lost = () => {
  worker = false;
  for (const no of open.values()) no(null);
  open.clear();
};
function ask(what, body, a) {
  if (worker === null)
    try {
      worker = new Worker(new URL('./karst-worker.js', import.meta.url), { type: 'module' });
      worker.onerror = lost;
      worker.onmessage = ({ data }) => {
        open.get(data.n)?.(data.o || null);
        open.delete(data.n);
        // nobody needs it for a while: its memory goes back
        clearTimeout(rest);
        if (!open.size) rest = setTimeout(() => !open.size && (worker?.terminate(), (worker = null)), 20000);
      };
    } catch {
      worker = false;
    }
  if (!worker) return null;
  return new Promise((ok) => {
    open.set(++count, ok);
    worker.postMessage({ n: count, what, body, a });
  });
}
const NONE = {};
/** `yield book(id)` before the first rock of a place: brings its hold.js */
export async function book(id) {
  if (!books.has(id)) books.set(id, await import(`./${id}/hold.js`).then((m) => m.default, () => NONE)); // prettier-ignore
}
// a short name for a long question
export const short = (s) => {
  let a = 2166136261, b = 5381; // prettier-ignore
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 16777619);
    b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
};
// five numbers a row in sixteenths, two bytes each
export const pack = (rows) => {
  const b = new Uint8Array(Int16Array.from(rows.flat(), (v) => Math.round(v * 16)).buffer);
  let s = '';
  for (const v of b) s += String.fromCharCode(v);
  return btoa(s);
};
const unpack = (t) => {
  const v = new Int16Array(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)).buffer), rows = []; // prettier-ignore
  for (let i = 0; i < v.length; i += 5) rows.push([v[i] / 16, v[i + 1] / 16, v[i + 2] / 16, v[i + 3] / 16, v[i + 4] / 16]);
  return rows;
};
// two bytes in sixteenths reach 2048 m: what lies further out has come round to the other side, and the box of the rock tells which side it was on
const near = (rows, { box: [x0, , z0, x1, , z1] }) => {
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; // prettier-ignore
  for (const r of rows) ((r[0] += 4096 * Math.round((mx - r[0]) / 4096)), (r[2] += 4096 * Math.round((mz - r[2]) / 4096)));
  return rows;
};
const edgesOf = ([roofs, lips]) => ({ roofs, lips });
/** yield* seek(id of the place, 'ledges' or 'edges', the rock as it was given to fielding(), F = its body, ...what the function wants besides) */
export function* seek(id, what, body, F, ...a) {
  const key = JSON.stringify([what, body, a]);
  if (KEEP.has(key)) return KEEP.get(key);
  const known = books.get(id)?.[short(key)];
  if (known) return what === 'edges' ? edgesOf(known.map((t) => near(unpack(t), F))) : near(unpack(known), F);
  let o = null;
  const p = typeof Worker === 'undefined' ? null : ask(what, body, a);
  if (p) yield p.then((r) => (o = r));
  o ||= yield* (what === 'edges' ? edges : ledges)(F, ...a);
  if (KEEP.size > 60) KEEP.delete(KEEP.keys().next().value);
  KEEP.set(key, o);
  return o;
}
