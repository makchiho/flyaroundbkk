// The great chedi of Wat Chalong: three storeys that draw in, a terrace on each, small spires at the corners, a gilded chedi on top. 61 metres.
import { roof, pediment, section, STYLE } from '../kit/roof.js';
import { wall, frame, column } from '../kit/halls.js';
import { chattra } from '../kit/chedi.js';
import { indented, square } from '../kit/outline.js';
const { max, round } = Math;
const CREAM = 0xf5ecdb, ROSE = 0xc98a72, RED = 0x7e2018; // prettier-ignore
export const BASE = 1.5; // the floor of the first storey
// half width, floor, height of the walls
export const STOREYS = [[8.6, BASE, 6.0], [7, BASE + 6.6, 5.2], [5.4, BASE + 12.4, 4.6]]; // prettier-ignore
export const EDGE = STOREYS[0][0] + 2; // half width of the lowest terrace
const TOP = BASE + 17.6;
const cream = (g, o) => g.ink('wash', CREAM, { age: 0.22, glow: 0.8, ...o });
const gold = (g) => g.ink('gold', undefined, { glow: 0.9, age: 0.15 });
/** a small gilded spire on its white foot, one metre high, for the corners of the terraces */
export function corner(g) {
  cream(g).loft([[0.14, 0], [0.14, 0.06], [0.11, 0.08], [0.11, 0.14], [0.13, 0.17], [0.13, 0.2], [0.09, 0.24], [0.1, 0.28]], g.fine ? indented(2, 2, 0.13) : square(2)); // prettier-ignore
  gold(g).loft([[0.085, 0.28], [0.075, 0.34], [0.066, 0.42], [0.05, 0.48], [0.055, 0.5], [0.03, 0.53]], g.fine ? indented(2, 2, 0.13) : square(2)); // prettier-ignore
  const r = []; // rings, then a needle
  if (g.fine)
    for (let i = 0; i < 6; i++) { const a = 0.036 - i * 0.0042, y = 0.53 + i * 0.035; r.push([a * 0.8, y], [a, y + 0.012], [a, y + 0.022], [a * 0.75, y + 0.034]); } // prettier-ignore
  else r.push([0.036, 0.53], [0.014, 0.74]);
  g.round([...r, [0.011, 0.75], [0.006, 0.88], [0.012, 0.9], [0.003, 0.93], [0, 1]], g.sides(10, 4));
}
// a parapet along x, l long, its face to +z
function parapet(g, l) {
  cream(g, { glow: 0.6 }).box(0, 0, 0, l, 0.16, 0.3, { no: 'xX' }).box(0, 0.92, 0, l, 0.12, 0.34, { no: 'xX', under: true });
  if (!g.fine) return void g.ink('wash', 0xd8c8b0).box(0, 0.16, 0, l, 0.76, 0.1, { no: 'xXyY' });
  const n = max(1, round(l / 2));
  for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * l, 0, 0, 0.26, 1.12, 0.36);
  g.solid(false).ink('paint', ROSE, { age: 0.2 });
  const m = round(l / 0.26);
  for (let i = 0; i < m; i++) { const x = ((i + 0.5) / m - 0.5) * l; g.close ? g.at(x, 0.16, 0, 0, 1, (g) => g.round([[0.05, 0], [0.04, 0.1], [0.075, 0.26], [0.035, 0.52], [0.055, 0.76]], 6)) : g.box(x, 0.16, 0, 0.1, 0.76, 0.1, { no: 'yY' }); } // prettier-ignore
  g.solid(true);
}
/** roof() with one step in front. On a phone, from the middle distance, only a gable that is worth it is carved (carved: the outer one is);
 *  the one behind it, and that inside the wall, carry their pattern flat */
function gabled(g, o, carved) {
  if (!g.thrift || !g.fine || g.close) return roof(g, o);
  roof(g, { ...o, gable: null });
  const half = o.w / 2, T = section(half, o.y, half * 1.12, o.laps), run = o.runs[0], back = max(0.25, max(0.16, o.w * 0.026) * 1.2), S = STYLE.central; // prettier-ignore
  for (const k of [0, 1]) {
    const drop = S.drop * o.w * k, thin = 1 - S.thin * k, t = T.map((q) => [q[0] * thin, q[1] - drop, q[2] * thin, q[3] - drop]), low = t[t.length - 1][3]; // prettier-ignore
    g.at(0, 0, o.l / 2 - run * (1 - k) - back, 0, 1, (g) =>
      pediment(g, t, k ? low - 0.1 : low + S.drop * o.w * 0.2, {
        colour: S.ground,
        age: S.age * 0.6,
        art: k > 0 && carved,
        p: 0.12,
      }),
    );
  }
}
// the porch before a door: pillars and a roof in two steps, at a wall whose face is z = 0; w wide, out: how far it comes
function porch(g, w, h, out, carved) {
  const posts = [[w / 2 - 0.4, out - 0.4], [w / 2 - 0.4, 0.4]]; // prettier-ignore
  if (g.fine)
    g.both((g) =>
      posts.forEach(([x, z]) => g.at(x, 0, z, 0, 1, (g) => column(g, 0.27, h, { kind: 'redent', mat: 'wash', lotus: true }))),
    );
  else cream(g).both((g) => g.box(w / 2 - 0.4, 0, out - 0.4, 0.5, h, 0.5, { no: 'yY' }));
  g.ink('lacquer', RED).box(0, h - 0.1, out - 0.4, w - 0.4, 0.4, 0.34, { under: true }).both((g) => g.box(w / 2 - 0.4, h - 0.1, out / 2, 0.34, 0.4, out, { under: true })); // prettier-ignore
  g.at(0, 0, out / 2 + 0.15, 0, 1, (g) => gabled(g, { w: w + 1.3, l: out + 0.9, y: h + 0.1, laps: 2, front: 1, back: 0, field: 0xb8431c, border: 'green', runs: [1.5, 0] }, carved)); // prettier-ignore
}
/** outside of the building, its middle at 0, 0, 0: storey `only` with the terrace it stands on; side: one of its four alone */
export function shell(g, only, side = -1) {
  const round4 = (f) => (side < 0 ? g.ring(4, f) : g.at(0, 0, 0, side * 90, 1, f)),
    whole = side < 1; // what goes round all four sides belongs to the first

  if (!only) {
    // the base with a stair to each side
    if (whole) cream(g).courses(square(EDGE * 2), [[0.35, 0], [0.35, 0.3], [0.2, 0.36], [0.05, 0.6], [0.05, 1.05], [0.28, 1.25], [0.28, BASE]]); // prettier-ignore
    round4((g) => {
      g.ink('granite', undefined, { age: 0.3 });
      const z = EDGE + 0.28; // prettier-ignore
      for (let i = 0; i < 8; i++) g.box(0, 0, z + 1.2 - i * 0.15, 5, ((i + 1) * BASE) / 9, 2.4 - i * 0.3, { no: 'z' });
      cream(g).both((g) => g.box(2.75, 0, z + 1.2, 0.5, 0.75, 2.6).box(2.75, 0, z + 0.35, 0.5, BASE + 0.35, 0.9));
      // between the stairs a parapet runs round the lowest terrace
      g.both((g) => g.at((EDGE + 3) / 2, BASE, EDGE - 0.05, 0, 1, (g) => parapet(g, EDGE - 3)));
    });
  }
  STOREYS.forEach(([a, y, h], k) => {
    if (k !== only) return;
    const door = [2.3, 1.9, 1.6][k], dh = [3.7, 3.1, 2.8][k], t = 0.5, inside = k ? ['paint', 0xf0e6d0, { age: 0.12, glow: 0.4 }] : ['mural', 0x7a6a48, { age: 0.1 }]; // prettier-ignore
    g.push().move(0, y, 0);
    round4((g) => {
      g.push().move(0, 0, a);
      const xs = [-1, 1].flatMap((s) => (k ? [s * a * 0.62] : [s * a * 0.45, s * a * 0.77])), win = [1.25, 1.15, 1.05][k], wh = h * 0.42; // prettier-ignore
      if (g.fine) {
        wall(g, a * 2, h, t, [{ x: 0, y: 0, w: door, h: dh }, ...xs.map((x) => ({ x, y: h * 0.2, w: win, h: wh }))], { mat: 'wash', colour: CREAM, o: { age: 0.22, glow: 0.8 }, inside }); // prettier-ignore
        frame(g, door, dh, { crown: 'spire', leaves: 'open', t, sill: false });
        for (const x of xs)
          g.at(x, h * 0.2, 0, 0, 1, (g) => frame(g, win, wh, { crown: 'spire', leaves: k ? 'shut' : 'open', t }));
      } else {
        cream(g).quad([-a, 0, 0], [a, 0, 0], [a, h, 0], [-a, h, 0]);
        g.ink('room', 0x6a3a24, { seed: k * 0.3 }).quad(
          [-door / 2, 0, 0.02],
          [door / 2, 0, 0.02],
          [door / 2, dh, 0.02],
          [-door / 2, dh, 0.02],
        );
        for (const x of xs) g.ink('gold').quad([x - win / 2 - 0.15, h * 0.18, 0.02], [x + win / 2 + 0.15, h * 0.18, 0.02], [x + win / 2 + 0.15, h * 0.72, 0.02], [x - win / 2 - 0.15, h * 0.72, 0.02]); // prettier-ignore
      }
      // stepped pilasters at the corners, a foot and a band of red under the cornice
      cream(g);
      g.both((g) => g.box(a - 0.45, 0, 0.12, 0.95, h, 0.3, { no: 'zyY' }).box(a - 0.28, 0, 0.26, 0.56, h, 0.3, { no: 'zyY' }));
      g.solid(false).ink('paint', ROSE, { age: 0.25, glow: 0.6 }).both((g) => g.box((a + door / 2 + 0.6) / 2, 0, 0.05, a - door / 2 - 0.6, 0.5, 0.16, { no: 'z', top: [1, 0.6] })); // prettier-ignore
      g.ink('lacquer', RED, { glow: 0.6 }).box(0, h - 0.85, 0.04, a * 2, 0.34, 0.1, { no: 'zxX', under: true });
      if (g.fine) gold(g).box(0, h - 0.47, 0.06, a * 2, 0.07, 0.12, { no: 'zxX', under: true }).box(0, h - 0.93, 0.06, a * 2, 0.07, 0.12, { no: 'zxX', under: true }); // prettier-ignore
      g.solid(true);
      if (k < 1) porch(g, 5, 4.3, 2.9, true);
      else if (k < 2) g.at(0, 0, 0, 0, 1, (g) => porch(g, 3.4, 3.5, 1.5)); // prettier-ignore
      g.pop();
      // the parapet of the terrace above
      g.at(0, h + 0.6, a + 0.32, 0, 1, (g) => parapet(g, a * 2 + 0.4));
    });
    // the cornice, on which the next terrace lies
    if (whole) cream(g).push().move(0, h, 0).courses(square(a * 2), [[0, -0.1], [0.12, 0.02], [0.12, 0.14], [0.4, 0.32], [0.55, 0.38], [0.55, 0.58], [0, 0.6]], { lid: false }).pop(); // prettier-ignore
    g.pop();
  });
  // floors of the terraces: a ring round the storey above
  for (const [k, y] of [[0, BASE + 6.6], [1, BASE + 12.4]]) { if (k + 1 !== only) continue; const a = STOREYS[k][0] + 0.5, b = STOREYS[k + 1][0] - 0.3; g.ink('marble', 0xd8cfc0, { age: 0.25 }).ring(4, (g) => g.quad([-a, y, a], [a, y, a], [b, y, b], [-b, y, b])); } // prettier-ignore
}
/** the chedi on the roof, from y = 0 up */
export function spire(g) {
  const plan = g.fine ? indented(2, 3, 0.1) : square(2);
  g.push().move(0, TOP, 0);
  const k = 0.82, thin = (L) => L.map(([a, y]) => [a * k, y]); // prettier-ignore
  cream(g).loft(thin([[7.1, 0], [5.6, 0.05], [5.6, 0.8], [5.1, 1], [5.1, 1.6], [5.4, 1.9], [5.4, 2.3], [4.4, 2.9], [4.4, 3.6], [4.8, 4], [4.8, 4.4], [3.8, 5.2], [3.8, 5.8], [4.1, 6.1], [4.1, 6.6], [3.3, 7.2], [3.55, 7.6], [3.55, 7.9], [3, 7.95]]), plan); // prettier-ignore
  g.solid(false);
  if (g.fine) for (const [a, y] of [[5.44, 1.9], [4.84, 4.05], [4.14, 6.15]]) gold(g).loft(thin([[a, y], [a + 0.03, y + 0.05], [a + 0.03, y + 0.2], [a, y + 0.25]]), plan); // prettier-ignore
  if (g.fine) for (const [a, y, h] of [[5.05, 1.02, 0.55], [4.36, 2.95, 0.6], [3.76, 5.25, 0.5]]) g.ink('petal', undefined, { glow: 0.9 }).loft(thin([[a + 0.03, y], [a + 0.14, y + h]]), plan); // prettier-ignore
  // the bell on its three rings, and the box above it
  gold(g).loft(thin([[3.15, 7.95], [3.2, 8.25], [2.95, 8.4], [3.1, 8.7], [2.85, 8.9], [2.95, 9.2], [2.72, 9.4], [2.6, 10.4], [2.5, 11.4], [2.36, 12.6], [2.1, 13.8], [1.7, 14.7], [1.3, 15.1], [1.6, 15.35], [1.6, 16], [1.15, 16.2]]), plan); // prettier-ignore
  // cups of lotus one over another, then the needle
  const r = [], n = g.sides(13, 3), H = 11.5; // prettier-ignore
  for (let i = 0; i < n; i++) { const a = 1.05 - (0.62 * i) / n, y = 16.2 + (H * i) / n, s = H / n; r.push([a * 0.74, y], [a, y + s * 0.35], [a, y + s * 0.6], [a * 0.72, y + s * 0.95]); } // prettier-ignore
  g.round([...r, [0.46, 27.8], [0.4, 29], [0.26, 32.4], [0.17, 35.2], [0.34, 35.7], [0.16, 36.2], [0.09, 38.4]], g.sides(18, 6));
  g.at(0, 38, 0, 0, 1, (g) => chattra(g, 0.75, 3.6, 5));
  g.solid(true).pop();
  return TOP;
}
