// Pieces of rock that were worked out beforehand: far and near (levels 0 and 1) as files, th/karst/, made by tools/karst.mjs. The closest level is
// always made on the spot. A piece is known by a short name of all that shapes it, the code included (karst-stamp.js): what has changed since the
// files were made is simply not found, and the worker makes it as it does without files. No three.js here: it runs in the worker and in Node.
import { short } from './karst-seek.js';
import { STAMP } from './karst-stamp.js';
import { grab } from '../data.js';
const { round } = Math;
/** steps in metres that places are kept in, by level. All pieces count them from the zero of the place: so those side by side still meet */
export const STEP = [0.05, 0.02];
export const nameOf = (body, box, cell, unit, level) => short(STAMP + JSON.stringify([body, box, cell, unit, level]));
const zig = (d) => (d << 1) ^ (d >> 31),
  zag = (z) => (z >>> 1) ^ -(z & 1);
/** { n, P, N, O, H, I } -> bytes, laid out so that they pack well: corners in the order in which they are first used, differences, bytes by weight */
export function pack(m, level) {
  const step = STEP[level], is = new Int32Array(m.n).fill(-1), V = [], ix = []; // prettier-ignore
  for (const k of m.I) {
    if (is[k] < 0) (V.push(k), (is[k] = V.length - 1), ix.push(0));
    else ix.push(V.length - is[k]);
  }
  const n = V.length, out = [new Uint8Array(new Uint32Array([n, ix.length]).buffer)]; // prettier-ignore
  const put = (a, wide) => {
    for (let b = 0; b < wide; b++) out.push(Uint8Array.from(a, (q) => (q >>> (8 * b)) & 255));
  };
  const steps = (a) => a.map((q, i) => zig(q - (i ? a[i - 1] : 0)));
  for (let a = 0; a < 3; a++) put(steps(V.map((k) => round(m.P[k * 3 + a] / step))), 3);
  for (let a = 0; a < 3; a++) put(steps(V.map((k) => round(m.N[k * 3 + a] * 127))), 1 + 1);
  put(V.map((k) => round(m.O[k] * 63)), 1); // prettier-ignore
  put(V.map((k) => round(m.H[k] * 31)), 1); // prettier-ignore
  put(ix, 3);
  const o = new Uint8Array(out.reduce((s, a) => s + a.length, 0));
  let p = 0;
  for (const a of out) (o.set(a, p), (p += a.length));
  return o;
}
export function unpack(b, level) {
  const [n, m] = new Uint32Array(b.slice(0, 8).buffer),
    step = STEP[level],
    o = { n, P: new Float32Array(n * 3), N: new Float32Array(n * 3), O: new Float32Array(n), H: new Float32Array(n), I: new Uint32Array(m) }; // prettier-ignore
  let p = 8;
  const get = (len, wide, f) => {
    for (let i = 0; i < len; i++) {
      let q = 0;
      for (let w = 0; w < wide; w++) q |= b[p + w * len + i] << (8 * w);
      f(q, i);
    }
    p += len * wide;
  };
  const run = (wide, f) => {
    let was = 0;
    get(n, wide, (q, i) => f((was += zag(q)), i));
  };
  for (let a = 0; a < 3; a++) run(3, (q, i) => void (o.P[i * 3 + a] = q * step));
  for (let a = 0; a < 3; a++) run(2, (q, i) => void (o.N[i * 3 + a] = q / 127));
  get(n, 1, (q, i) => void (o.O[i] = q / 63));
  get(n, 1, (q, i) => void (o.H[i] = q / 31));
  let high = 0;
  get(m, 3, (q, i) => void (o.I[i] = q ? high - q : high++));
  return o;
}
// ---- in the worker ----
let base = '', index = null; // prettier-ignore
const asked = new Map();
/** where the files lie: the address of the folder karst/, or nothing */
export function from(url) {
  if (url && url !== base) ((base = url), (index = null));
}
const brought = async (name) => {
  const r = await grab(base + name, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return r;
};
const open = async (blob) =>
  new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const list = () => (index ??= brought('index.json').then((r) => r.json()).catch(() => ({ far: {}, near: [] }))); // prettier-ignore
const whole = new Map(); // the far pieces of a place lie in one file
/** the piece of that name, or null where there is no file: a promise */
export function ask(name, level) {
  if (!base || level > 1) return null;
  if (!asked.has(name))
    asked.set(
      name,
      (async () => {
        try {
          const l = await list();
          if (level) return l.near.includes(name) ? unpack(await open(await (await brought(name + '.bin')).blob()), 1) : null;
          const at = l.far[name];
          if (!at) return null;
          const [file, a, b] = at;
          if (!whole.has(file)) whole.set(file, brought(file + '.bin').then((r) => r.blob())); // prettier-ignore
          return unpack(await open((await whole.get(file)).slice(a, b)), 0);
        } catch {
          return null;
        }
      })(),
    );
  return asked.get(name);
}
/** it has been drawn: its memory goes back */
export const done = (name) => void asked.delete(name);
export const tally = { file: 0, made: 0 };
