// Tunnels go through their hills and not over them, their mouths can be seen from outside, and everybody in the bus has a place in it:
// node tools/test/transit-tunnels.mjs
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url),
  js = (f) => import(new URL('js/th/transit/' + f, root).href),
  { readLines } = await js('lines.js'),
  { bored, knot, railTop } = await js('grade.js'),
  { stretch } = await js('way.js'),
  { bus, SEATS, WALK, FLOOR, DOOR } = await js('bus.js'),
  read = async (f) => {
    const b = await readFile(new URL('js/th/transit/data/' + f, root));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
let bad = 0,
  tunnels = 0;
const fault = (...a) => (bad++, console.log('FAULT', ...a));
for (const l of await readLines(read)) {
  if (l.city || !l.tunnel?.length) continue;
  await l.load(read);
  for (const [a, b] of bored(l)) {
    tunnels++;
    // a hill of 150 m between a mouth at 500 m and one that lies a hundredth of the way higher
    const rise = (b - a) * 0.01,
      hill = (s) =>
        500 +
        rise * Math.max(0, Math.min(1, (s - a) / (b - a))) +
        (s > a && s < b ? 150 * Math.sin(((s - a) / (b - a)) * Math.PI) : 0),
      q = [0, 0, 0, 0, 0],
      P = [];
    for (let s = a - 900; s < b + 900; s += 5) (l.course.at(s, q), P.push([q[0], q[1], s]));
    const where = (E, N) => P.reduce((m, p) => (Math.hypot(p[0] - E, p[1] - N) < Math.hypot(m[0] - E, m[1] - N) ? p : m))[2],
      H = { water: () => null, even: (E, N) => hill(where(E, N)) },
      K = new Map(),
      h = (i) => K.get(i) ?? K.set(i, knot(l, i, H)).get(i),
      top = (s) => railTop(l, s, h);
    h.land = () => 0;
    for (let s = a - 200; s < b + 200; s += 10) {
      if (top(s) > 500 + rise + 6 || top(s) < 494)
        fault(l.id, s, 'rails at', top(s).toFixed(1), 'between mouths at 500 and', (500 + rise).toFixed(1));
      if (Math.abs(top(s + 10) - top(s)) > 0.35) fault(l.id, s, 'steeper than 35 in a thousand');
    }
    // the wall round the mouth looks at the train that comes
    const from = Math.floor(a / 100) * 100,
      S = stretch(l, from, from + 100, top, hill).shape;
    l.course.at(a, q);
    let front = 0,
      back = 0;
    l.course.at(from + 50, P[0]);
    for (let i = 0; i < S.i.length; i += 3) {
      const [u, v, w] = [0, 1, 2].map((k) => S.p.slice(S.i[i + k] * 3, S.i[i + k] * 3 + 3)),
        e = v.map((x, k) => x - u[k]),
        f = w.map((x, k) => x - u[k]),
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        m = [0, 1, 2].map((k) => (u[k] + v[k] + w[k]) / 3),
        // country metres of the middle, measured from the mouth along the way
        d = [m[0] + P[0][0] - q[0], -m[2] + P[0][1] - q[1]],
        along = d[0] * q[2] + d[1] * q[3],
        side = Math.abs(-d[0] * q[3] + d[1] * q[2]),
        look = (n[0] * q[2] - n[2] * q[3]) / (Math.hypot(...n) || 1);
      if (Math.abs(along + 0.6) < 0.03 && side < 8 && Math.abs(look) > 0.98)
        look < 0 ? (front += Math.hypot(...n) / 2) : (back += Math.hypot(...n) / 2);
    }
    if (front < 80 || back > 1) fault(l.id, a, 'mouth: looks out', front.toFixed(1), 'm2, in', back.toFixed(1));
  }
}
const text = () => [0, 0, 1, 1, 3];
for (const s of SEATS)
  if (Math.abs(s.hip[2]) > 1.05 || Math.abs(s.hip[0]) > 5.6 || s.hip[1] < FLOOR + 0.4 || s.hip[1] > FLOOR + 0.7)
    fault('seat outside the bus', s.hip);
if (SEATS.filter((s) => s.crew).length !== 1 || !SEATS[0].crew) fault('one driver, and first in the list');
if (!WALK.some(([a, z, c]) => DOOR[0] > a && DOOR[0] < c && z < -1)) fault('no way to the door');
const tris = [0, 1, 2].map((lod) => bus(lod, text).tris);
if (tris[0] > 12000 || tris[1] > tris[0] || tris[2] > 1200) fault('triangles of the bus', tris);
// the same for the cooled ones: everybody inside, one driver, a way to the middle door, no seat in front of it, and nothing wider than the lane
const { COOL } = await js('cool.js');
for (const [k, m] of Object.entries(COOL)) {
  for (const s of m.seats)
    if (Math.abs(s.hip[2]) > 1.05 || Math.abs(s.hip[0]) > 5.6 || s.hip[1] < m.floor + 0.4) fault(k, 'seat outside', s.hip);
  if (m.seats.filter((s) => s.crew).length !== 1 || !m.seats[0].crew) fault(k, 'one driver, and first in the list');
  if (m.seats.some((s) => s.hip[2] < 0 && Math.abs(s.hip[0] - m.door[0]) < m.door[1] + 0.2)) fault(k, 'a seat in the door');
  if (!m.walk.some(([a, z, c]) => m.door[0] > a && m.door[0] < c && z < -1)) fault(k, 'no way to the door');
  const S = [0, 1, 2].map((lod) => m.make(lod, text)),
    n = S.map((q) => q.tris);
  if (n[0] > 12000 || n[1] > 4000 || n[2] > 1200) fault(k, 'triangles', n);
  if (S[0].p.some((v) => !Number.isFinite(v)) || S[0].p.some((v, i) => i % 3 === 2 && Math.abs(v) > 1.36))
    fault(k, 'broken or too wide');
}
console.log(tunnels, 'tunnels;', SEATS.length, 'seats in the bus, triangles', tris.join(' '));
console.log(bad ? bad + ' faults' : 'all well');
process.exit(bad ? 1 : 0);
