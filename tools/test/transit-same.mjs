// Lines on the same rails: node tools/test/transit-same.mjs
// What lies on the rails of another line is built once, loses no station and no crossing, keeps to the rails, and no train runs inside another.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert';
import { readLines } from '../../js/th/transit/lines.js';
import { consist } from '../../js/th/transit/consist.js';
import { LOOP } from '../../js/th/transit/timetable.js';
const read = async (f) => {
  const b = await readFile(new URL('../../js/th/transit/data/' + f, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const L = (await readLines(read)).filter((l) => !l.city && l.cross);
for (const l of L) await l.load(read);
const by = Object.fromEntries(L.map((l) => [l.id, l])),
  P = [],
  Q = [];
let stations = 0,
  crossings = 0,
  metres = 0,
  off = 0;
for (const l of L) {
  for (const [a, b] of l.hand.never || [])
    for (const m of l.plan.meets) assert(m.s + LOOP / 2 + 70 <= a || m.s - LOOP / 2 - 70 >= b, `${l.id}: a loop at ${m.s}`);
  if (!l.on) continue;
  for (const q of l.stations) {
    const o = l.same(q.s);
    if (o && ++stations) assert(o[0].stations.some((p) => Math.abs(p.s - o[1]) < 150), `${l.id}: ${q.en} is lost`); // prettier-ignore
  }
  for (const [s] of l.cross) {
    const o = l.same(s);
    if (!o) continue;
    crossings++;
    assert(o[0].cross.some((p) => Math.abs(p[0] - o[1]) < 12), `${l.id}: the crossing at ${s} is lost`); // prettier-ignore
    let [r, x] = [l, s];
    for (let q; (q = r.same(x));) [r, x] = q;
    assert(r.kin(x).some(([k, y]) => k === l && Math.abs(y - s) < 8), `${l.id}: nobody closes the crossing at ${s} for it`); // prettier-ignore
  }
  for (let s = 0; s < l.len; s += 100) {
    const o = l.same(s);
    if (!o) continue;
    metres += 100;
    l.course.at(s, P);
    o[0].course.at(o[1], Q);
    off = Math.max(off, Math.hypot(P[0] - Q[0], P[1] - Q[1]));
    assert(Math.abs(l.apart(s) - o[0].apart(o[1])) < 0.01, `${l.id}: other tracks at ${s}`);
  }
}
assert(off < 4.5, 'not the same rails: ' + off);
// a day of trains
const len = (l, no, way) => consist(l, l.kindOf(no), no, way).len;
let guests = 0,
  worst = 0;
for (const [a, b] of [
  ['north', 'ubon'],
  ['north', 'nongkhai'],
  ['ubon', 'nongkhai'],
  ['north', 'pasak'],
  ['ubon', 'pasak'],
  ['buayai', 'pasak'],
  ['south', 'namtok'],
  ['east', 'pattaya'],
  ['south', 'padang'],
  ['south', 'kantang'],
  ['north', 'south'],
]) {
  // prettier-ignore
  const A = by[a],
    B = by[b];
  let n = 0,
    hit = 0;
  for (let t = 0; t < 86400; t += 90) {
    const T = [];
    A.each(t, 0, A.len, (no, way, k, s) => T.push([s, way, no]));
    B.each(t, 0, B.len, (no, way, k, s) => {
      let [l, x] = [B, s];
      for (let q; l !== A && (q = l.same(x));) [l, x] = q;
      if (l !== A) return;
      n++;
      if (T.some(([y, w, m]) => (w === way || A.apart(x) < 0.5) && Math.abs(y - x) < (len(A, m, w) + len(B, no, way)) / 2)) hit++; // prettier-ignore
    });
  }
  guests += n;
  worst = Math.max(worst, hit / Math.max(n, 1));
  assert(
    hit / Math.max(n, 1) < 0.012,
    `${b} on ${a}: ${((100 * hit) / Math.max(n, 1)).toFixed(1)} % of its trains inside another`,
  );
}
console.log(`${metres / 1000} km on the rails of others, at most ${off.toFixed(1)} m beside them; ${stations} stations and ${crossings} crossings built once; at worst ${(100 * worst).toFixed(1)} % of ${guests} trains inside another`); // prettier-ignore
console.log('all well');
