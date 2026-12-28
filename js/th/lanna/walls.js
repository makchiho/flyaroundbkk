// The brick walls of the old town of Chiang Mai: stretches and gate towers built up again, corner forts that are half ruins, fountains in the moat.
import { dice, rubble } from '../kit/ruins.js';
const { atan2, cos, hypot, max, min, round, sin, PI } = Math;
const brick = (g, o = {}) => g.ink('brick', 0x8f6652, { p: 0.09, q: 0.2, age: 0.7, glow: 1, ...o });

/** A row of merlons l metres long, their feet at y = 0, middle at z = 0: broad teeth with shoulders cut off, a gap between two of them */
export function merlons(g, l, { h = 1, t = 0.5, w = 1.15, gap = 0.5, o } = {}) {
  brick(g, o);
  const n = max(1, round((l + gap) / ((w + gap) * (g.fine ? 1 : 2)))), step = (l + gap) / n, k = (step - gap * (g.fine ? 1 : 1.6)) / 2; // prettier-ignore
  g.box(0, 0, 0, l, h * 0.22, t);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step - (l + gap) / 2;
    if (g.fine)
      g.plate([[x - k, h * 0.22], [x + k, h * 0.22], [x + k, h * 0.72], [x + k * 0.55, h], [x - k * 0.55, h], [x - k, h * 0.72]], t / 2, t); // prettier-ignore
    else g.box(x, h * 0.22, 0, k * 2, h * 0.7, t);
  }
  return g;
}
/** Where a wall was mended: fields of paler and of darker brick a finger proud of its face (z), stepped like the courses. l wide, from y0 to y1, their number */
function mends(g, l, y0, y1, z, count, seed) {
  const r = dice(seed), TONE = [0xa58a74, 0xb09a84, 0x9a7a66, 0x6a4e42]; // prettier-ignore
  for (let i = 0; i < count; i++) {
    const w = 0.7 + r() * 2.1, x = (r() - 0.5) * (l - w - 0.8), rows = 2 + Math.floor(r() * 4), tone = TONE[Math.floor(r() * 4)], C = 0.065; // prettier-ignore
    let y = y0 + Math.floor((r() * (y1 - y0 - rows * 0.4)) / C) * C, a = x - w / 2, b = x + w / 2; // prettier-ignore
    g.ink('brick', tone, { p: 0.02 + r() * 0.14, q: 0.1, age: 0.45, glow: 1 });
    for (let k = 0; k < rows && b - a > 0.3; k++) {
      const h = C * (3 + Math.floor(r() * 4)),
        Y = min(y + h, y1);
      if (Y - y < 0.05) break;
      g.quad([a, y, z + i * 0.004], [b, y, z + i * 0.004], [b, Y, z + i * 0.004], [a, Y, z + i * 0.004], { u: a, w: y });
      y = Y;
      a += (r() - 0.45) * 0.6;
      b -= (r() - 0.45) * 0.6; // prettier-ignore
    }
  }
}
/** A stretch of the town wall as it was built up again: l long along x, h high to its walk, t thick, the town behind it (-z). ends: [left, right] whether the end is seen and gets merlons too */
export function townWall(g, l, h, t, { ends = [false, false], tooth = 1, seed = 1, o } = {}) {
  brick(g, o);
  const plan = [[l / 2, t / 2], [l / 2, -t / 2], [-l / 2, -t / 2], [-l / 2, t / 2]]; // prettier-ignore
  g.courses(plan, [[0.32, 0], [0.32, 0.4], [0.16, 0.52], [0.16, 0.95], [0, 1.1], [-0.08, h - 0.5], [0.06, h - 0.44], [0.06, h - 0.2], [-0.02, h - 0.16], [-0.02, h]], { lid: false }); // prettier-ignore
  g.ink('bricks', 0x86604e, { age: 0.7, q: 0.3 }).flat(plan, h);
  g.at(0, h, t / 2 - 0.3, 0, 1, (g) => merlons(g, l, { h: tooth, o }));
  g.at(0, h, -t / 2 + 0.22, 0, 1, (g) => brick(g, o).box(0, 0, 0, l, 0.45, 0.36));
  if (g.fine) mends(g, l, 1.2, h - 0.56, t / 2 + 0.03, round(l / 3.2), round(l * 7 + h * 3 + seed)); // prettier-ignore
  if (g.fine) for (const [i, s] of [[0, -1], [1, 1]]) if (ends[i]) g.at(s * (l / 2 - 0.3), h, 0.1, 90, 1, (g) => merlons(g, t - 1.1, { h: tooth, o })); // prettier-ignore
  return g;
}
/** One of the two square towers of a gate, w wide and d deep, h high, with its small square openings */
export function gateTower(g, w, d, h, { o } = {}) {
  brick(g, o);
  const plan = [[w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2], [-w / 2, d / 2]]; // prettier-ignore
  g.courses(plan, [[0.4, 0], [0.4, 0.5], [0.2, 0.65], [0.2, 1.2], [0, 1.35], [-0.06, h - 1], [0.1, h - 0.9], [0.1, h - 0.65], [0.22, h - 0.55], [0.22, h - 0.2], [0.1, h - 0.12], [0.1, h]], { lid: false }); // prettier-ignore
  g.ink('bricks', 0x86604e, { age: 0.7, q: 0.3 }).flat(plan, h);
  for (const [a, l, q] of [
    [0, w, d],
    [90, d, w],
    [180, w, d],
    [270, d, w],
  ])
    // prettier-ignore
    g.at(0, 0, 0, a, 1, (g) => {
      g.at(0, h, q / 2 - 0.2, 0, 1, (g) => merlons(g, l + 0.1, { h: 1.05, o }));
      if (!g.fine || a % 180) return;
      // a blind opening in a frame
      brick(g, o).box(0, h * 0.5, q / 2 - 0.02, 1.5, 1.4, 0.16, { under: true });
      g.ink('room', 0x1c1410).box(0, h * 0.5 + 0.28, q / 2 + 0.02, 0.84, 0.84, 0.14);
    });
  return g;
}
/** a leaf of a gate: w wide, h high, its hinge at x = 0, lying in the plane z = 0 towards +x: heavy planks, rails and studs of iron */
export function gateLeaf(g, w, h) {
  g.ink('teak', 0x4a2e1e, { age: 0.5, glow: 0.7 }).box(w / 2, 0.08, 0, w, h, 0.14, { under: true });
  if (!g.fine) return g;
  for (const s of [-1, 1]) {
    for (const y of [0.35, h * 0.35, h * 0.66, h - 0.3]) g.ink('teak', 0x3e2416, { age: 0.5, glow: 0.7 }).box(w / 2, y, s * 0.11, w - 0.06, 0.24, 0.08, { under: true }); // prettier-ignore
    g.ink('iron', 0x2a2624, { age: 0.5 });
    for (let i = 0; i < 6; i++) for (const y of [0.47, h * 0.35 + 0.12, h * 0.66 + 0.12, h - 0.18]) g.ball(((i + 0.5) / 6) * w, y, s * 0.16, 0.045, 0.045, 0.03, 5); // prettier-ignore
  }
  return g;
}
/** What is left of a wall or a fort over any outline: brick up to about h, grass on top, along its edges a parapet broken off at all heights. teeth: 0 no parapet, 1 much of it left */
export function remains(g, line, h, { seed = 1, teeth = 0.6, thick = 0.8, o, lid = ['lawn', 0x6f7a3a, { p: 0.35 }] } = {}) {
  const area = line.reduce((s, [x, z], i) => ((q) => s + x * q[1] - q[0] * z)(line[(i + 1) % line.length]), 0), P = area < 0 ? line : [...line].reverse(), r = dice(seed), ink = { p: 0.08, q: 0.35, age: 0.75, ...o }; // prettier-ignore
  brick(g, ink).courses(
    P,
    [
      [0.3, -0.4],
      [0.3, 0.45],
      [0.12, 0.6],
      [0.05, 1],
      [-0.1, h * 0.6],
      [-0.16, h],
    ],
    { lid: false },
  );
  g.ink(...lid).flat(P, h - 0.03);
  if (!teeth) return g;
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / (g.fine ? 1.3 : 4))), turn = (-atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; // prettier-ignore
    let y = 0.5;
    for (let k = 0; k < n; k++) {
      y = min(1, max(0, y + (r() - 0.5) * 0.9));
      if (y > teeth) continue;
      const t = (k + 0.5) / n, H = round((0.25 + (1 - y / teeth) * 1.25) / 0.13) * 0.13; // prettier-ignore
      g.at(a[0] + (b[0] - a[0]) * t, h - 0.06, a[1] + (b[1] - a[1]) * t, turn, 1, (g) =>
        brick(g, ink).box(0, 0, thick / 2 + 0.16, l / n + 0.01, H, thick, { top: g.fine ? [1, 0.9] : 1 }),
      );
    }
  });
  return g;
}
/** jets of water out of the moat: a ring of r metres falling inwards and one that goes up h metres; its foot at the surface */
export function fountain(g, r = 2.6, h = 5) {
  g.solid(false).ink('plain', 0xe4eef2, { glow: 1 });
  const arc = (a, R, k) => g.at(0, 0, 0, a, 1, (g) => g.tube([0, 0.2, 0.45, 0.7, 0.9, 1].map((t) => [0, 4 * k * t * (1 - t), R * (1 - t * 0.72), 0.03 + 0.05 * t]), 4)); // prettier-ignore
  if (g.fine) for (let i = 0; i < 14; i++) arc((i * 360) / 14, r, h * 0.5);
  g.round([[0.05, 0], [0.09, h * 0.55], [0.24, h * 0.86], [0.12, h], [0, h * 1.03]], g.fine ? 8 : 4); // prettier-ignore
  g.round([[r * 0.42, 0], [0.55, h * 0.35], [0.3, h * 0.62], [0.12, h * 0.8]], g.fine ? 10 : 5); // prettier-ignore
  return g.ink('concrete', 0x8a8880).round(
    [
      [r + 0.12, -0.1],
      [r + 0.12, 0.08],
      [r - 0.1, 0.08],
      [r - 0.1, -0.1],
    ],
    g.fine ? 24 : 8,
  );
}
/** fountains that rise and sink a little, each in its own time. rows: [x, y of the surface, z, size] */
export function fountains(P, rows) {
  const row = ([x, y, z, k = 1], i, t) => [x, y, z, i * 40, [k, k * (0.88 + 0.12 * sin(t * 0.7 + i * 1.7) + 0.02 * cos(t * 9 + i)), k]]; // prettier-ignore
  const set = P.copies('fountains', { near: 110, far: 900 }, (g) => fountain(g), rows.map((q, i) => row(q, i, 0))); // prettier-ignore
  P.tick((dt, eye, time) => rows.forEach((q, i) => hypot(eye.x - q[0], eye.z - q[2]) < 260 && set.set(i, row(q, i, time))));
  return set;
}
/** fallen bricks here and there: rows [x, y, z, radius, seed] */
export const litter = (g, rows) => rows.forEach(([x, y, z, r, s]) => g.at(x, y, z, 0, 1, (g) => rubble(g, r, 16, { seed: s })));
