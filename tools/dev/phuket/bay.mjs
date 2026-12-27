// node tools/dev/phuket/bay.mjs : outlines and heights of the rocks far out in Phang Nga bay, from the survey of the game's own land, into
// js/th/phang-nga-rocks/survey.js. Needs the land tiles -10_-29, -11_-29 and their neighbours (th/land).
// The survey has every rock as a smooth hill: its dots lie thirty metres apart and a cliff between two of them becomes a slope. So whatever stands
// higher than a third of the summit next to it is lifted towards that summit, and the slope below stays: a wall with a wood on top.
import { writeFileSync } from 'node:fs';
await import('../../test/city.mjs');
const H = await import('../../../js/land/height.js'),
  { site } = await import('../../../js/th/site.js'),
  { place } = await import('../../../js/th/phang-nga-rocks/place.js');
// a summit of each in country metres, metres of land looked at round it, metres between two heights in the file, its grain from afar
const ROCKS = [
  ['long rock', -221166, -603880, 1500, 60, 34],
  ['north rock', -221791, -602955, 1500, 60, 34],
  ['saddle', -222566, -605430, 800, 45, 25],
  ['far rock', -221416, -599330, 900, 50, 30],
  ['little north', -222866, -602105, 500, 40, 22],
  ['needle', -223441, -605255, 260, 25, 12],
  ['stump', -222941, -608480, 320, 25, 13],
  ['south rock', -219666, -611830, 1100, 60, 34],
  ['gate', -223091, -610205, 400, 30, 15],
];
const S = site(place),
  STEP = 20,
  LOW = 12, // the contour that is the foot of the rock
  out = [];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
for (const [name, E, N, R, step, cell] of ROCKS) {
  await H.need(E - R - 300, N - R - 300, E + R + 300, N + R + 300);
  const n = Math.floor((2 * R) / STEP) + 1,
    at = (i, j) => H.at(E - R + i * STEP, N + R - j * STEP),
    h = Array.from({ length: n * n }, (_, k) => at(k % n, (k / n) | 0));
  // the rock that belongs to the summit
  const mine = new Uint8Array(n * n), st = [((n >> 1) * n + (n >> 1))]; // prettier-ignore
  mine[st[0]] = 1;
  while (st.length) {
    const k = st.pop(), i = k % n, j = (k / n) | 0; // prettier-ignore
    for (const [a, b] of [
      [i - 1, j],
      [i + 1, j],
      [i, j - 1],
      [i, j + 1],
    ])
      // prettier-ignore
      if (a > 0 && b > 0 && a < n - 1 && b < n - 1 && !mine[b * n + a] && h[b * n + a] > LOW) ((mine[b * n + a] = 1), st.push(b * n + a));
  }
  // round its edge, the rock on the left hand: the longest ring
  const v = (i, j) => (i < 0 || j < 0 || i >= n || j >= n || !mine[j * n + i] ? 0 : 1),
    next = new Map();
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      if (!v(i, j)) continue;
      const add = (a, b) => { const k = a.join(); next.set(k, [...(next.get(k) || []), b]); }; // prettier-ignore
      if (!v(i, j - 1)) add([i, j], [i + 1, j]);
      if (!v(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
      if (!v(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
      if (!v(i - 1, j)) add([i, j + 1], [i, j]);
    }
  let ring = [];
  while (next.size) {
    let k = next.keys().next().value;
    const r = [];
    for (;;) {
      const to = next.get(k);
      if (!to) break;
      const p = to.pop();
      if (!to.length) next.delete(k);
      r.push(p);
      k = p.join();
    }
    if (r.length > ring.length) ring = r;
  }
  // evened out, then as few points as carry the shape
  for (let t = 0; t < 3; t++) ring = ring.map((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); // prettier-ignore
  const thin = (q, e) => {
    if (q.length < 3) return q;
    const [a, b] = [q[0], q.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; // prettier-ignore
    let w = 0, at = 0; // prettier-ignore
    q.forEach((p, i) => { const d = l > 1e-3 && l !== 1 ? Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > w) ((w = d), (at = i)); }); // prettier-ignore
    return w < e ? [a, b] : [...thin(q.slice(0, at + 1), e).slice(0, -1), ...thin(q.slice(at), e)];
  };
  const half = ring.length >> 1,
    few = [...thin(ring.slice(0, half + 1), 0.45).slice(0, -1), ...thin([...ring.slice(half), ring[0]], 0.45).slice(0, -1)];
  // corners of the dots, not their middles: half a step back
  const land = ([i, j]) => [E - R + (i - 0.5) * STEP, N + R - (j - 0.5) * STEP],
    plan = few.map((p) => S.toPlace(...land(p)).map(Math.round));
  // the heights, the steep ones steeper
  const xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]), x = Math.min(...xs) - step, z = Math.min(...zs) - step, w = Math.ceil((Math.max(...xs) + step - x) / step) + 1, d = Math.ceil((Math.max(...zs) + step - z) / step) + 1, rows = []; // prettier-ignore
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) {
      const [e, m] = S.toCountry(x + i * step, z + j * step), g = H.at(e, m); // prettier-ignore
      let top = g;
      for (const r of [60, 120, 190]) for (let a = 0; a < 12; a++) top = Math.max(top, H.at(e + r * Math.cos(a / 1.9099), m + r * Math.sin(a / 1.9099))); // prettier-ignore
      const q = g / Math.max(top, 1);
      rows.push(
        Math.round(
          Math.max(
            g * (R < 450 ? 1.12 : 1.05) + 4,
            top * (0.2 + (R < 450 ? 0.42 : 0.6) * smooth(0.3, 0.66, q)) * smooth(0.1, 0.35, q),
          ),
        ),
      );
    }
  out.push({ name, cell, plan, relief: { x, z, step, w, rows }, h: Math.max(...rows) });
  console.log(name, plan.length, 'points', w, 'x', d, 'heights, highest', Math.max(...rows));
}
writeFileSync(
  new URL('../../../js/th/phang-nga-rocks/survey.js', import.meta.url),
  '// Written by node tools/dev/phuket/bay.mjs from the open survey of the land: the foot of each rock and the heights of its crown, metres of the place\n' +
    'export const ROCKS = [\n' + out.map((r) => '  ' + JSON.stringify(r) + ', // prettier-ignore\n').join('') + '];\n', // prettier-ignore
);
