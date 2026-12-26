// Draws the airports and their airliners. Who is where: air.js; what lies on the ground: field.js; what they look like: planes.js.
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { old } from '../../land/height.js';
import { lay } from '../../cut.js';
import { later } from '../../hooks.js';
import { Still } from './still.js';
import { readAir, PLANES } from './air.js';
import { pieces } from './field.js';
import { AIRCRAFT } from './planes.js';
import { livery } from './kinds.js';
import { emit } from './many.js';
let kit = null,
  ground = null,
  fields = [];
export async function init(k) {
  kit = k;
  fields = readAir(await k.json('air.json'));
  for (const f of fields) f.lazy = true;
  ground = new Still(70000, 45000, { name: 'transit airfields', shade: false });
  return fields;
}
export const shift = (dx, dz) => ground?.shift(dx, dz);
const NEAR = 24000, // metres from the airport within which its aeroplanes fly
  SEEN = 21000,
  half = (f) => f.runs[0].len / 2;
// Heights of a field that has not been surveyed yet: a straight slope through what the land says at both ends of the runway
function measure(f) {
  const r = f.runs[0],
    at = (s) => land.at(r.a[0] + r.ux * s - O.x, -(r.a[1] + r.uy * s) - O.z),
    m = (s) => (at(s - 60) + at(s) + at(s + 60)) / 3,
    [a, b] = [m(80), m(r.len - 80)],
    k = Math.max(-12, Math.min(12, ((b - a) / (r.len - 160)) * 1000)),
    u = ((r.a[0] - f.E) * r.ux + (r.a[1] - f.N) * r.uy) / 1000;
  f.h = [(a + b) / 2 - k * (u + r.len / 2000), k, 0];
}
// the land gives way to it as it does to a road
function flatten(f) {
  if (old(f.E, f.N)) return;
  const P = [],
    line = (a, b, w) => P.push(a[0], a[1], f.top(...a) - 0.05, b[0], b[1], f.top(...b) - 0.05, w);
  for (const r of f.runs)
    for (let s = 0; s < r.len; s += 200) {
      const at = (x) => [r.a[0] + r.ux * x, r.a[1] + r.uy * x];
      line(at(s ? s : -60), at(s + 200 >= r.len ? r.len + 60 : s + 200), r.w / 2 + 12);
    }
  for (const L of f.taxi) for (let i = 1; i < L.length; i++) line(L[i - 1], L[i], 16);
  // aprons in strips from side to side
  for (const A of f.apron) {
    const y0 = Math.min(...A.map((p) => p[1])),
      y1 = Math.max(...A.map((p) => p[1]));
    for (let y = y0 + 8; y < y1 + 8; y += 16) {
      const X = [];
      for (let i = 0, j = A.length - 1; i < A.length; j = i++)
        if (A[i][1] > y !== A[j][1] > y) X.push(A[i][0] + ((y - A[i][1]) / (A[j][1] - A[i][1])) * (A[j][0] - A[i][0]));
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) line([X[i], y], [X[i + 1], y], 9);
    }
  }
  lay('airfield ' + f.id, P);
}
function come(f) {
  f.near = true;
  if (!f.ready) kit.ask('airways', { field: f.id }).then((d) => f.take(d), kit.tell);
}
function open(f) {
  if (f.unsure) measure(f);
  f.pieces = pieces(f);
  later(() => flatten(f));
}
function close(f) {
  f.pieces = null;
  lay('airfield ' + f.id, null);
}
/** what lies on the ground within r metres: [distance, key, make] as index.js wants it */
export function things(E0, N0, r) {
  const out = [];
  for (const f of fields) {
    const d = Math.hypot(E0 - f.E, N0 - f.N) - half(f);
    if (d > r + 1500 && f.pieces) close(f);
    if (d > r) continue;
    // not before the land under it has come in
    if (!f.pieces && (!f.unsure || land.ready(E0 - O.x, -N0 - O.z))) open(f);
    f.pieces?.forEach((p, n) => {
      const q = Math.hypot(p.E - E0, p.N - N0);
      if (q < r) out.push([q + 200, p.key, () => build(f, p, n)]);
    });
  }
  return out;
}
async function build(f, p, n) {
  const d = await kit.ask('ground', { field: f.id, n, h: f.h });
  if (kit.wanted.get(p.key) !== 'asked') return;
  later(() => {
    if (kit.wanted.get(p.key) !== 'asked') return;
    if (!ground.add(p.key, d, p.E - O.x, p.h, -p.N - O.z)) console.warn('transit: no room for more of', f.en);
    kit.wanted.set(p.key, 'there');
  });
}
export const remove = (key) => ground?.remove(key);
const w = {};
/** livery and seed of a flight */
export const look = (kind, no) => {
  const L = AIRCRAFT[PLANES[kind].model].look;
  return [livery[L[((no % L.length) + L.length) % L.length]], (((no * 0.6180339) % 1) + 1) % 1];
};
/** the aeroplanes within r metres of a point: f(airport, number, place), h above the sea; those that sleep at their gates are left out */
export function passing(E0, N0, r, t, f) {
  for (const a of fields) {
    if (!a.ready || Math.hypot(E0 - a.E, N0 - a.N) > NEAR) continue;
    for (let no = a.first(t); no >= a.last(t); no--)
      if (a.where(no, t, w) && (w.stage !== 'stand' || w.run > 0.05) && Math.hypot(w.E - E0, w.N - N0) < r)
        f(a, no, { ...w, h: a.top(w.E, w.N) + w.h });
  }
}
export function update(eye, t) {
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  let count = 0;
  for (const f of fields) {
    const d = Math.hypot(E0 - f.E, N0 - f.N);
    if (d > NEAR) {
      f.near = false;
      continue;
    }
    if (!f.near) come(f);
    if (!f.ready) continue;
    for (let no = f.first(t); no >= f.last(t); no--) {
      if (!f.where(no, t, w)) continue;
      const h = f.top(w.E, w.N) + w.h,
        far = Math.hypot(w.E - E0, w.N - N0, h - eye.y);
      if (far > SEEN * kit.share || (w.stage === 'stand' && far > 7000 * kit.share)) continue;
      const P = PLANES[w.kind],
        lod = far < 130 * kit.share ? 0 : far < 800 * kit.share ? 1 : 2,
        p = kit.poolFor(P.model, lod);
      if (!p) continue;
      const [liv, seed] = look(w.kind, no),
        bright = w.stage === 'final' || w.stage === 'landed' || w.stage === 'run' || (w.stage === 'climb' && w.h < 900),
        flags = 1 + (bright ? 2 : 0) + (w.run > 0.05 ? 8 : 0) + (w.gear ? 0 : 32),
        spin = w.run > 0.4 ? (t * (w.kind === 'p' ? 21 : 13) + seed * 6) % 6.2832 : seed * 6;
      emit(p, w.E - O.x, h, -w.N - O.z, w.a, w.pitch, w.roll, liv, flags, seed, 0, spin);
      count++;
    }
  }
  return count;
}
