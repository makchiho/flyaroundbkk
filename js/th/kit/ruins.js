// Ruins of brick and laterite: walls with broken tops, stumps of columns, fallen bricks, and rows of things round a base.
const { max, min, round, sin, cos, PI } = Math;
/** a row of numbers from 0 to 1 that is always the same for the same seed */
export const dice = (seed = 1) => {
  let s = (seed * 7919 + 13) >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
};
/** A broken wall l long, its middle at 0, t thick, up to h high. low: how far down it may be broken (0..1); holes: [{ x, y, w, h, arch }] as in wall() of halls.js; plaster, grass: 0..1 */
export function ruinWall(
  g,
  l,
  h,
  t = 0.7,
  { seed = 1, low = 0.35, holes = [], mat = 'brick', colour, plaster = 0.35, grass = 0.5, bite = 1.1, foot = true } = {},
) {
  const r = dice(seed), n = max(3, round(l / bite)), P = []; // prettier-ignore
  // the broken edge goes in steps of whole courses, 13 cm each, and leaves openings that reach up to it alone
  let y = h * (0.75 + 0.25 * r());
  for (let i = 0; i < n; i++) {
    const a = l / 2 - (l * i) / n, b = l / 2 - (l * (i + 1)) / n, need = max(0, ...holes.filter((q) => q.x + q.w / 2 > b - 0.3 && q.x - q.w / 2 < a + 0.3).map((q) => q.y + q.h + 0.5)); // prettier-ignore
    y = min(h, max(need, h * low, y + (r() - 0.52) * h * 0.42));
    const Y = max(0.3, round(y / 0.13) * 0.13);
    if (!P.length || P[P.length - 1][1] !== Y) P.push([a, Y]);
    P.push([b, Y]);
  }
  const line = P.filter((p, i) => !i || p[0] !== P[i - 1][0] || p[1] !== P[i - 1][1]);
  const arch = ({ x, y, w, h: k, arch: a }) => {
    if (!a) return [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + k], [x - w / 2, y + k]]; // prettier-ignore
    // openings of old brickwork close by corbels: a pointed arch
    const s = k - w * 0.75;
    return [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + s], [x + w * 0.4, y + s + w * 0.3], [x, y + k], [x - w * 0.4, y + s + w * 0.3], [x - w / 2, y + s]]; // prettier-ignore
  };
  const feet = holes.filter((q) => q.y < 0.02).sort((a, b) => a.x - b.x),
    out = [[-l / 2, 0]];
  for (const q of feet) {
    const A = arch(q);
    out.push([A[0][0], 0], ...A.slice(2).reverse(), [A[1][0], 0]);
  }
  out.push([l / 2, 0], ...line);
  g.push().ink(mat, colour, { p: plaster, q: grass, age: 0.7, glow: 0.8 });
  g.plate(out, 0, t, { holes: holes.filter((q) => q.y >= 0.02).map(arch) });
  if (foot && g.fine) g.box(0, 0, 0, feet.length ? 0.01 : l, 0.35, t + 0.35, { top: [1, 0.86] });
  return g.pop();
}
/** what is left of a round or eight-sided column: r wide, h high, its top broken; capital: with its lotus still on it */
export function stump(g, r, h, { seed = 1, mat = 'laterite', colour, plaster = 0, grass = 0.4, sides = 14 } = {}) {
  const q = dice(seed),
    n = max(1, round(h / (r * 1.1)));
  g.push().ink(mat, colour, { p: plaster, q: grass, age: 0.8, glow: 0.8 });
  if (!g.fine)
    return g.round([[r, 0], [r * 0.95, h], [0, h]], 7).pop(); // prettier-ignore
  // drums of stone laid on one another, none quite over the last
  for (let i = 0; i < n; i++) {
    const a = (h * i) / n, b = (h * (i + 1)) / n - 0.012; // prettier-ignore
    g.push().move((q() - 0.5) * r * 0.08, 0, (q() - 0.5) * r * 0.08);
    g.round([[r * 0.97, a], [r, a + 0.03], [r, b - 0.03], [r * 0.96, b], [0, b + (i === n - 1 ? r * 0.12 : 0)]], sides).pop(); // prettier-ignore
  }
  return g.pop();
}
/** bricks and lumps that lie about, over a circle of radius r */
export function rubble(g, r, n = 14, { seed = 1, mat = 'brick', colour, size = 0.32, grass = 0.7 } = {}) {
  if (!g.fine) return g;
  const q = dice(seed);
  g.push().solid(false).ink(mat, colour, { p: 0.05, q: grass, age: 0.8 });
  for (let i = 0; i < n; i++) {
    const a = q() * 2 * PI, d = r * q() ** 0.7, s = size * (0.4 + q() ** 3 * 2.4); // prettier-ignore
    g.push().move(sin(a) * d, -s * 0.12, cos(a) * d).turn(q() * 360).tilt((q() - 0.5) * 26).roll((q() - 0.5) * 26); // prettier-ignore
    g.box(0, 0, 0, s * 1.3, s * 0.5, s * 0.7).pop();
  }
  return g.pop();
}
/** f(g, i, corner) n times along each side of a square w wide, looking outwards, 0, 0, 0 on its edge; corners: also on the corners, looking out along the diagonal */
export function round4(g, w, n, f, { corners = false, l = w } = {}) {
  for (let s = 0; s < 4; s++) {
    const [a, d] = s & 1 ? [l, w] : [w, l];
    for (let i = 0; i < n; i++)
      g.at(0, 0, 0, s * 90, 1, (g) => g.at(((i + 0.5) / n - 0.5) * a, 0, d / 2, 0, 1, (g) => f(g, s * n + i, false)));
    if (corners) g.at(0, 0, 0, s * 90, 1, (g) => g.at(a / 2, 0, d / 2, 45, 1, (g) => f(g, s, true)));
  }
  return g;
}
/** a low brick base with nothing left on it: w by l, h high in steps, its top grown over */
export function base(
  g,
  w,
  l,
  h,
  { steps = 3, mat = 'brick', colour, plaster = 0.12, grass = 0.7, floor = ['lawn', 0x6a6a38, { p: 0.5 }] } = {},
) {
  g.push().ink(mat, colour, { p: plaster, q: grass, age: 0.75, glow: 0.8 });
  const plan = [[w / 2, l / 2], [w / 2, -l / 2], [-w / 2, -l / 2], [-w / 2, l / 2]]; // prettier-ignore
  const out = [];
  for (let i = 0; i < steps; i++) out.push([-i * 0.32, (h * i) / steps], [-i * 0.32, (h * (i + 1)) / steps - 0.03], [-i * 0.32 - 0.03, (h * (i + 1)) / steps]); // prettier-ignore
  g.courses(plan, out, { lid: false });
  const k = (steps - 1) * 0.32 + 0.03;
  g.ink(...floor).flat(plan.map(([x, z]) => [x - Math.sign(x) * k, z - Math.sign(z) * k]), h); // prettier-ignore
  return g.pop();
}
