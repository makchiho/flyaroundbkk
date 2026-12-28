// What stands and lies between the towers: halls without roofs, walls round a temple, grass at their feet.
import { lotus, square } from '../kit/outline.js';
import { image } from './images.js';
import { dice, lerp, noise, old, wallLine, worn, wornColumn, wornStair } from './worn.js';
const { max, min, round, hypot, abs } = Math;
/** What is left of a hall w wide (x) and l long (z), its front towards +z: a plinth with steps, a floor of brick and turf, broken walls, stumps of two rows of columns, the altar.
 *  floor: height of the plinth, wall: height of the walls where they still stand, low: how far down they are, columns: height of the tallest, fallen: 1: every height is as likely as another, 3: most are stumps, front, rear: share of its height, gate: width of one way in through the middle instead of two at the sides left of the front wall, image: height of
 *  a seated image left on the altar; ink: [plaster, grass, age, mat, colour] of the walls */
export function* hallRuin(
  g,
  w,
  l,
  { seed = 1, floor = 0.8, wall = 2.2, low = 0.1, columns = 2.4, fallen = 2.6, sides = 8, thick = 0.8, stairs = 2, back = 1, every = 3.6, altar = true, image: img = 0, imageOf, windows = false, front = 1, rear = 1, gate = 0, ink = [0.35, 0.45] } = {}, // prettier-ignore
) {
  const r = dice(seed * 7 + 3), iw = w - 1.4 - thick, il = l - 1.6 - thick; // prettier-ignore
  old(g, 0.08, 0.6);
  yield* worn(g, square(w - 0.4, l - 0.4), [[0.2, 0], [0.2, floor * 0.34], [0, floor * 0.42], [0, floor * 0.8], [0.14, floor * 0.86], [0.14, floor]], { seed, lid: 'kerb', wear: 0.14, cell: 1 }); // prettier-ignore
  // turf has grown over half of the floor
  const turf = r() < 0.5;
  turf ? g.ink('lawn', 0x6b7a38, { p: 0.4, age: 0.4 }) : g.ink('brick', 0x95583c, { p: 0.05, q: 0.75, age: 0.85 });
  g.flat(square(w - 0.4, l - 0.4), floor - 0.05);
  old(g, 0.05, 0.45);
  const door = w > 9 && !gate ? w * 0.27 : 0, gaps = door ? [[-door - 1, -door + 1, 0.1], [door - 1, door + 1, 0.1]] : [[-(gate || 2) / 2, (gate || 2) / 2, 0.1]]; // prettier-ignore
  for (const a of [0, 180]) {
    if (a && !back) continue;
    for (const x of door ? [-door, door] : [0]) g.at(0, 0, 0, a, 1, (g) => g.at(x, 0, l / 2 - 0.05, 0, 1, (g) => wornStair(g, 2, floor - 0.04, floor * 1.5, { seed: seed + a + x, cheeks: 0.32, rise: 0.22 }))); // prettier-ignore
  }
  old(g, ...ink);
  g.push().move(0, floor - 0.08, 0);
  const X = iw / 2, Z = il / 2, o = { low, wear: 0.08, cell: g.level ? 0.9 : 1.5 }; // prettier-ignore
  // slits between the piers let in light instead of windows
  const slits = (n) => (windows ? Array.from({ length: n }, (_, i) => [-n * 1.4 + i * 2.8 + 1.2, -n * 1.4 + i * 2.8 + 1.6, 0.9]) : []); // prettier-ignore
  yield* wallLine(g, [[-X, Z], [X, Z]], front * wall * lerp(0.7, 1.3, r()), thick, { seed: seed + 1, ...o, gaps }); // prettier-ignore
  yield* wallLine(g, [[X, Z], [X, -Z]], wall * lerp(0.4, 1.2, r()), thick, { seed: seed + 2, ...o, gaps: slits(4) }); // prettier-ignore
  yield* wallLine(g, [[X, -Z], [-X, -Z]], rear * wall * lerp(0.7, 1.6, r()), thick, { seed: seed + 3, ...o, gaps: back ? gaps : [] }); // prettier-ignore
  yield* wallLine(g, [[-X, -Z], [-X, Z]], wall * lerp(0.4, 1.2, r()), thick, { seed: seed + 4, ...o, gaps: slits(4) }); // prettier-ignore
  if (columns && w > 7) {
    const n = max(1, round((il - 7) / every)), x = w * 0.2, R = min(0.55, w * 0.035); // prettier-ignore
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        if (r() < 0.2) continue;
        const share = 0.1 + 0.5 * r(), lean = (r() - 0.5) * 5, h = 0.3 + columns * r() ** fallen; // prettier-ignore
        if (!g.level && h < 2) continue; // from afar stumps are lost in the grass
        old(g, share, 0.35);
        g.push()
          .move(s * x, 0, Z - 2.6 - i * every)
          .roll(lean);
        yield* wornColumn(g, R, h, { seed: seed + i * 2 + s, sides });
        g.pop();
      }
  }
  if (altar && (g.level || img > 2)) {
    const aw = w * 0.36, ad = min(4.4, l * 0.12), ah = 0.7 + 0.5 * r(); // prettier-ignore
    old(g, 0.28, 0.35);
    g.push().move(0, 0, -Z + ad * 0.5 + 1.6);
    yield* worn(g, square(aw, ad), lotus(ah, 0.16), { seed: seed + 6, wear: 0.09 });
    if (img) {
      g.push().move(0, ah - 0.05, 0);
      yield* image(g, img, { seed: seed % 5, ...imageOf });
      g.pop();
    }
    g.pop();
  }
  g.pop();
}
/** What is left of a small chapel, w by l, open towards +z: a plinth and three walls or fewer */
export function* chapelRuin(g, w, l, { seed = 1, wall = 2.4, floor = 0.7, ink = [0.3, 0.5] } = {}) {
  const r = dice(seed * 5 + 1), X = w / 2 - 1, Z = l / 2 - 1, h = () => wall * lerp(0.25, 1.2, r()), o = { low: 0.15, cell: g.level ? 1.1 : 1.9, wear: 0.09 }; // prettier-ignore
  old(g, 0.08, 0.6);
  yield* worn(g, square(w - 0.3, l - 0.3), [[0.15, 0], [0.15, floor * 0.4], [0, floor * 0.5], [0, floor]], { seed, wear: 0.14, cell: 1.3, lid: 'kerb' }); // prettier-ignore
  g.ink('lawn', 0x6b7a38, { p: 0.4, age: 0.4 }).flat(square(w - 0.3, l - 0.3), floor - 0.05);
  old(g, 0.04, 0.5);
  if (g.level)
    g.at(0, 0, l / 2 - 0.1, 0, 1, (g) => wornStair(g, 1.8, floor - 0.03, floor * 1.5, { seed, cheeks: 0.3, rise: 0.23 }));
  old(g, ...ink);
  g.push().move(0, floor - 0.08, 0);
  yield* wallLine(g, [[-X, Z], [X, Z]], h(), 0.8, { seed: seed + 1, ...o, gaps: [[-1.1, 1.1, 0.1]] }); // prettier-ignore
  for (const [i, L] of [[[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]].entries()) if (r() > 0.12) yield* wallLine(g, L, h() * (i === 1 ? 1.3 : 1), 0.8, { seed: seed + 2 + i, ...o }); // prettier-ignore
  g.pop();
}
/** Broken walls along lines of points, all in one part; list: [line, height, seed, low share] each; open: [[x, z], ...] where a way goes through, wide: how wide */
export const enclosures = (P, name, list, { open = [], wide = 3.4, thick = 0.85, ink = [0.22, 0.6], ...o } = {}) =>
  P.part(name, { near: 110, close: 9, ...o }, function* (g) {
    old(g, ...ink);
    for (const [line, h, seed = 1, low = 0.25] of list)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], len = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], w = wide / 2; // prettier-ignore
        let from = 0;
        const cut = open.map(([x, z]) => [(x - a[0]) * u[0] + (z - a[1]) * u[1], abs((z - a[1]) * u[0] - (x - a[0]) * u[1])]).filter(([t, d]) => d < 1 && t > 0.1 - w && t < len + w - 0.1).sort((p, q) => p[0] - q[0]); // prettier-ignore
        for (const [t] of [...cut, [len + w]]) {
          const e = min(len, t - w);
          if (e - from > 0.6) yield* wallLine(g, [[a[0] + u[0] * from, a[1] + u[1] * from], [a[0] + u[0] * e, a[1] + u[1] * e]], h, thick, { seed: seed + i * 5, low, cell: g.level ? 1 : 2, piece: g.level ? 12 : 40 }); // prettier-ignore
          from = max(0, t + w);
        }
      }
  });
/** one of them */
export const enclosure = (P, name, line, h, { seed, low, ...o } = {}) => enclosures(P, name, [[line, h, seed, low]], o);
/** rows for P.copies(…, tuft, rows): long grass where the mower does not reach, along lines of points */
export function tufts(lines, every = 1.1, seed = 810) {
  const q = dice(seed), rows = []; // prettier-ignore
  for (const L of lines)
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
      for (let d = 0; d < l; d += every * (0.4 + 1.2 * q())) rows.push([a[0] + ((b[0] - a[0]) * d) / l + (q() - 0.5) * 0.5, 0.02, a[1] + ((b[1] - a[1]) * d) / l + (q() - 0.5) * 0.5, q() * 360, 0.6 + q() * 0.9]); // prettier-ignore
    }
  return rows;
}
/** short grass along both edges of walks, for P.copies(…, tuft, rows): [line, width] each; not: (x, z) => true where none grows */
export function verge(ways, not = () => false, every = 0.55, seed = 820) {
  const q = dice(seed), rows = []; // prettier-ignore
  for (const [L, w] of ways)
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // prettier-ignore
      for (let d = 0; d < l; d += every * (0.3 + 1.4 * q())) {
        const s = (q() < 0.5 ? -1 : 1) * (w / 2 + 0.02 + 0.5 * q() ** 2), x = a[0] + u[0] * d - u[1] * s, z = a[1] + u[1] * d + u[0] * s; // prettier-ignore
        // none on another walk
        const on = ways.some(([M, v]) => M.some((c, k) => { if (!k) return false; const e = M[k - 1], m = hypot(c[0] - e[0], c[1] - e[1]), t = min(1, max(0, ((x - e[0]) * (c[0] - e[0]) + (z - e[1]) * (c[1] - e[1])) / m / m)); return hypot(x - e[0] - (c[0] - e[0]) * t, z - e[1] - (c[1] - e[1]) * t) < v / 2; })); // prettier-ignore
        const r = 0.22 + 0.3 * q(), y = q() * 360; // prettier-ignore
        if (!on && !not(x, z)) rows.push([x, 0.02, z, y, r]);
      }
    }
  return rows;
}
/** heaps of fallen bricks: [[x, z, how wide], ...] */
export const heaps = (g, list, seed = 800) => {
  if (!g.fine) return;
  g.push().solid(false);
  for (const [x, z, q] of list) {
    const r = dice(round(x * 31 + z * 7 + seed)), n = g.level > 1 ? 34 : 16; // prettier-ignore
    g.push().move(x, 0, z);
    // two or three lumps that still hold together, and round them single bricks, the more the nearer
    for (let i = 0; i < 3; i++) {
      const a = r() * 6.28, d = r() * q * 0.45, s = 0.32 + 0.3 * r(); // prettier-ignore
      old(g, 0.12, 0.7, 0.9);
      g.at(Math.cos(a) * d, -0.06, Math.sin(a) * d, r() * 360, 1, (g) => g.tilt(r() * 24 - 12).roll(r() * 30 - 15).box(0, 0, 0, s * 1.5, s * 0.75, s)); // prettier-ignore
    }
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, d = q * (0.12 + 0.9 * r() ** 1.3); // prettier-ignore
      old(g, 0, 0.3 + 0.4 * r(), 0.8);
      g.at(Math.cos(a) * d, r() < 0.3 && d < q * 0.5 ? 0.05 : -0.015, Math.sin(a) * d, r() * 360, 1, (g) => g.tilt(r() * 20 - 10).roll(r() * 24 - 12).box(0, 0, 0, r() < 0.4 ? 0.17 : 0.31, 0.065, 0.155)); // prettier-ignore
    }
    g.pop();
  }
  g.pop();
};
/** a square of points round 0, 0 for lines */
export const around = (a, b = a, x = 0, z = 0) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b], [x - a, z - b]]; // prettier-ignore
/** a small lamp on the ground that throws light on a ruin: model for P.copies; it shines towards -z */
export const floodlight = (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.3, 0.12, 0.2).box(0, 0.12, 0, 0.36, 0.28, 0.16).ink('lamp', 0xffc070).box(0, 0.15, -0.09, 0.3, 0.2, 0.02); // prettier-ignore
