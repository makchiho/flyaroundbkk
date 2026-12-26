// The pieces of the bridge. All run along z, heights as said at each.
import { octagon } from '../kit/outline.js';
import { mix } from '../kit/mesh.js';
const { PI, sin, cos, round } = Math;
export const CREAM = 0xf3e6c8, WHITE = 0xf8f4ea, ROOF = 0xa8482c; // prettier-ignore
export const SPAN = 20; // one span of the long low bridge, 12 m wide, its deck at y = 0, from z = 0 to -20
const wash = (g, c = WHITE, o) => g.ink('wash', c, { age: 0.35, glow: 0.8, ...o });
const old = (g, o) => g.ink('concrete', 0xa8a294, { age: 0.6, ...o });
/** the parapet of the old bridge along z from 0 to -l at x = 0: posts and two bars of concrete */
function bars(g, l) {
  wash(g);
  for (const y of g.fine ? [0.42, 0.82] : [0.82]) g.box(0, y, -l / 2, 0.13, 0.16, l, { under: true, no: 'zZ' });
  if (!g.fine) return;
  const n = round(l / 2.5);
  for (let i = 0; i < n; i++) g.box(0, 0, -(i + 0.5) * (l / n), 0.22, 1.08, 0.24, { top: [0.7, 0.7] });
}
export function span(g) {
  const l = SPAN; // prettier-ignore
  old(g).box(0, -0.42, -l / 2, 12.1, 0.4, l, { under: true, no: 'zZ' });
  // the roadway of old, now paved for walkers, and a footway to each side
  g.ink('slabs', 0xb08a70, { age: 0.35 }).flat([[-3.9, 0], [3.9, 0], [3.9, -l], [-3.9, -l]], 0.0); // prettier-ignore
  g.both((g) => { g.ink('slabs', 0xc4bcac, { age: 0.4 }).box(4.95, -0.02, -l / 2, 2.1, 0.17, l, { no: 'zZyX' }); g.at(5.85, 0.15, 0, 0, 1, (g) => bars(g, l)); }); // prettier-ignore
  if (!g.fine) return void old(g).box(0, -1.35, -l / 2, 8.4, 0.95, l, { under: true, no: 'zZY' });
  old(g);
  for (const x of [-4.2, -1.4, 1.4, 4.2]) g.box(x, -1.35, -l / 2, 0.5, 0.95, l - 0.5, { under: true, no: 'Y' });
}
/** a row of piles under the low bridge: its cap at y = 0, w wide */
export function bent(g, w = 11, deep = 12) {
  old(g).box(0, -1, 0, w, 1, 1.3, { under: true });
  const n = g.fine ? 5 : 3;
  for (let i = 0; i < n; i++) g.at(((i + 0.5) / n - 0.5) * (w - 0.6), 0, 0, 0, 1, (g) => (g.fine ? g.round([[0.38, -deep], [0.38, -1]], 12) : g.box(0, -deep, 0, 0.75, deep - 1, 0.75, { no: 'yY' }))); // prettier-ignore
  // dark with weed and shells where the tide reaches
  if (g.fine) { g.ink('rock', 0x5a5a48, { q: 0.5, age: 0.8 }); for (let i = 0; i < n; i++) g.at(((i + 0.5) / n - 0.5) * (w - 0.6), 0, 0, 0, 1, (g) => g.round([[0.41, -deep], [0.42, -4.9], [0.385, -4.6]], 12)); } // prettier-ignore
}
// the edge of an arch between two pillars l apart, open w wide and h high to its crown, wall up to H: outline in x and y
const spandrel = (g, l, w, h, H) => { const n = g.sides(12, 4), r = w / 2, R = []; for (let i = 0; i <= n; i++) { const a = PI - (PI * i) / n; R.push([r * cos(a), h - r * 0.72 + r * 0.72 * sin(a)]); } return [[-l / 2, H], [-l / 2, h - r * 0.72], ...R, [l / 2, h - r * 0.72], [l / 2, H]].reverse(); }; // prettier-ignore
/** a face of an arcade, its outer side at z = 0: an arch with a raised rim and a keystone */
export function arch(g, l, w, h, H, t = 0.34, colour = CREAM) {
  wash(g, colour).plate(spandrel(g, l, w, h, H), -t / 2, t);
  if (!g.close && !g.fine) return;
  const r = w / 2, n = g.sides(12, 4); // prettier-ignore
  wash(g);
  const rim = Array.from({ length: n + 1 }, (_, i) => { const a = (PI * i) / n; return [(r + 0.06) * cos(a), h - r * 0.72 + (r * 0.72 + 0.06) * sin(a), 0.03]; }); // prettier-ignore
  g.solid(false).tube(rim.map((p) => [...p, 0.06]), 4, { caps: false }).box(0, h - 0.08, 0.04, 0.24, 0.36, 0.14, { top: [1.3, 1.1] }).solid(true); // prettier-ignore
}
// balusters under a hand rail along x, l long, the middle at 0
export function balustrade(g, l, h = 1) {
  wash(g)
    .box(0, 0, 0, l, 0.12, 0.24, { no: 'xX' })
    .box(0, h - 0.12, 0, l, 0.12, 0.28, { no: 'xX', under: true });
  if (!g.fine) return void g.ink('wash', 0xdcd2bc).box(0, 0.12, 0, l, h - 0.24, 0.08, { no: 'xXyY' });
  const n = round(l / 0.27);
  g.solid(false);
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * l; g.close ? g.at(x, 0.12, 0, 0, 1, (g) => g.round([[0.05, 0], [0.04, 0.08], [0.075, 0.24], [0.04, 0.48], [0.055, h - 0.24]], 7)) : g.box(x, 0.12, 0, 0.1, h - 0.24, 0.1, { no: 'yY' }); } // prettier-ignore
  g.solid(true)
    .ink('wash', WHITE)
    .box(0, 0.12, 0, l, h - 0.24, 0.02, { no: 'xXyYzZ' });
}
// a square pillar with foot and head
function post(g, h, a = 0.4) {
  wash(g).box(0, 0, 0, a, h, a, { no: 'yY' });
  if (g.fine) g.box(0, 0, 0, a + 0.14, 0.32, a + 0.14).box(0, h - 0.62, 0, a + 0.12, 0.14, a + 0.12, { under: true });
}
export const BAY = 4; // a bay of the roofed way over the passage: from z = 0 to -4, 4.7 m wide, floor at y = 0
export function bay(g) {
  const l = BAY, a = 2.2, H = 3.1; // prettier-ignore
  old(g).box(0, -0.35, -l / 2, 4.8, 0.33, l, { under: true, no: 'zZ' });
  g.ink('terrazzo', 0xb4745c, { age: 0.25 }).flat([[-2.2, 0], [2.2, 0], [2.2, -l], [-2.2, -l]], 0.0); // prettier-ignore
  old(g).both((g) => g.box(1.6, -1.25, -l / 2, 0.55, 0.92, l, { under: true, no: 'zZY' }));
  g.both((g) => {
    g.at(a, 0, 0, 0, 1, (g) => post(g, H));
    g.at(a, 0, -l / 2, 90, 1, (g) => { arch(g, l, l - 0.75, 2.75, H, 0.28); g.at(0, 0, 0, 0, 1, (g) => balustrade(g, l - 0.4)); }); // prettier-ignore
  });
  // roof of red tiles over it, boards beneath
  const e = 3.05, y = H - 0.12, r = 1.55; // prettier-ignore
  g.both((g) => {
    g.ink('pantile', ROOF, { age: 0.35 });
    const q = [[0, y + r, -l], [0, y + r, 0], [e, y, 0], [e, y, -l]]; // prettier-ignore
    g.quad(q[3], q[0], q[1], q[2], { E: false, w: 0 });
    if (g.fine) { g.ink('teak', 0xd8ccb0, { age: 0.2 }).quad([0, y + r - 0.12, 0], [0, y + r - 0.12, -l], [e, y - 0.12, -l], [e, y - 0.12, 0], { ao: 0.6 }); wash(g).box(e, y - 0.16, -l / 2, 0.06, 0.2, l, { under: true, no: 'zZ' }); } // prettier-ignore
  });
  g.ink('pantile', 0x8a3a24).tube(
    [
      [0, y + r, 0, 0.11],
      [0, y + r, -l, 0.11],
    ],
    g.sides(6, 3),
    { caps: false },
  );
  if (g.fine)
    g.ink('teak', 0x6a4a34)
      .box(0, H - 0.2, -0.02, 4.2, 0.16, 0.14, { under: true })
      .box(0, H - 0.05, -0.02, 0.12, r - 0.1, 0.12);
}
// a roof on eight sides in two tiers with a lantern between and a finial; r: its reach at the eaves, y = 0 at the eaves
function crown(g, r) {
  const o8 = octagon(2), tier = (r0, y0, r1, y1) => { g.ink('pantile', ROOF, { age: 0.35 }).loft([[r0, y0], [mix(r0, r1, 0.5), mix(y0, y1, 0.44)], [r1, y1]], o8); if (!g.fine) return; const c = 1 / cos(PI / 8); g.ink('wash', 0xe8dcc4); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4; g.tube([[r0, y0], [mix(r0, r1, 0.5), mix(y0, y1, 0.44)], [r1, y1]].map(([q, y]) => [q * c * cos(a), y + 0.03, q * c * sin(a), 0.085]), 5); } wash(g).loft([[r0 - 0.03, y0 - 0.2], [r0 + 0.02, y0 - 0.2], [r0 + 0.02, y0 + 0.02]], o8); }; // prettier-ignore
  tier(r, 0, r * 0.52, r * 0.36);
  wash(g, CREAM).loft(
    [
      [r * 0.48, r * 0.34],
      [r * 0.48, r * 0.36 + 0.95],
      [r * 0.52, r * 0.36 + 1.05],
    ],
    o8,
  );
  if (g.fine) for (let i = 0; i < 8; i++) g.push().turn(i * 45).move(0, r * 0.36 + 0.22, r * 0.48).ink('glass', 0x506a70, { p: 0.6 }).plate([[-0.5, 0], [0.5, 0], [0.5, 0.35], [0.3, 0.56], [0, 0.64], [-0.3, 0.56], [-0.5, 0.35]], 0.03, 0.02).pop(); // prettier-ignore
  tier(r * 0.66, r * 0.36 + 0.95, 0.12, r * 0.36 + 0.95 + r * 0.56);
  g.ink('bronze', 0xb89a50, { age: 0.2 }).round([[0.2, 0], [0.24, 0.15], [0.12, 0.3], [0.22, 0.5], [0.22, 0.6], [0.06, 0.8], [0.03, 1.7], [0, 1.75]].map(([a, b]) => [a, b + r * 0.92 + 0.85]), g.sides(8, 4)); // prettier-ignore
  if (g.fine)
    g.ink('teak', 0xd8ccb0).flat(
      octagon(2).map(([x, z]) => [x * r * 0.98, z * r * 0.98]),
      -0.12,
      { down: true, ao: 0.6 },
    );
}
/** the pavilion where the low bridge meets the high way: deck at y = 0, upper floor at y = up; the high way leaves it at -z, stairs arrive on both sides */
export function pavilion(g, up) {
  const R = 4.7, side = 2 * R * Math.tan(PI / 8), H = 3.5; // prettier-ignore
  const corner = (f) => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, c = R / cos(PI / 8) - 0.12; g.at(c * sin(a), 0, c * cos(a), (i + 0.5) * 45, 1, f); } }; // prettier-ignore
  const face = (f) => { for (let i = 0; i < 8; i++) g.at(R * sin((i * PI) / 4), 0, R * cos((i * PI) / 4), i * 45, 1, (g) => f(g, i)); }; // prettier-ignore
  // below: an open hall of arches one walks through
  corner((g) => post(g, up - 0.5, 0.62));
  face((g) => arch(g, side, side - 0.95, up - 1.5, up - 0.4, 0.42));
  const o8 = octagon(2);
  wash(g).loft(
    [
      [R + 0.02, up - 0.75],
      [R + 0.16, up - 0.62],
      [R + 0.16, up - 0.4],
      [R + 0.42, up - 0.22],
      [R + 0.42, up - 0.02],
    ],
    o8,
  );
  old(g).flat(o8.map(([x, z]) => [x * R, z * R]), up - 0.4, { down: true, ao: 0.7 }); // prettier-ignore
  g.ink('terrazzo', 0xb4745c, { age: 0.2 }).flat(o8.map(([x, z]) => [x * (R + 0.42), z * (R + 0.42)]), up); // prettier-ignore
  // above: a lighter one with a balustrade, open to the stairs and to the way
  g.push().move(0, up, 0);
  corner((g) => post(g, H, 0.46));
  face((g, i) => { arch(g, side, side - 0.8, H - 0.45, H, 0.32); if (![2, 4, 6].includes(i)) balustrade(g, side - 0.4); }); // prettier-ignore
  wash(g).loft(
    [
      [R + 0.02, H - 0.1],
      [R + 0.2, H + 0.05],
      [R + 0.2, H + 0.2],
    ],
    o8,
  );
  g.move(0, H + 0.12, 0);
  crown(g, R + 1.2);
  g.pop();
}
/** a stair along the side of the pavilion: from y = 0 at z = 0 up to up, climbing towards -z, w wide; then a landing d long */
export function flight(g, up, w, d) {
  const n = round(up / 0.174), t = 0.3, L = n * t; // prettier-ignore
  g.ink('granite', 0xb8a898, { age: 0.3 });
  if (g.fine) for (let i = 0; i < n; i++) g.box(0, 0, -(i + 0.5) * t, w, ((i + 1) * up) / n, t, { no: 'y' });
  else g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, up, -L], [-w / 2, up, -L]);
  g.box(0, up - 0.3, -L - d / 2, w, 0.3, d, { under: true });
  // walls under it with an arch at the high end, a sloping parapet on top
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.1), H = up; // prettier-ignore
    const arch = Array.from({ length: 9 }, (_, i) => { const a = (PI * i) / 8; return [L - 2.6 - 1.7 * cos(a), 2.5 + 1.5 * sin(a)]; }); // prettier-ignore
    g.push().move(x, 0, 0).turn(90);
    if (g.fine)
      wash(g, CREAM).plate([[0, 0], [L - 4.3, 0], ...arch, [L - 0.9, 0], [L, 0], [L, H], [0, 0.17]], -0.1, 0.2); // prettier-ignore
    else
      wash(g, CREAM).plate(
        [
          [0, 0],
          [L, 0],
          [L, H],
          [0, 0.17],
        ],
        -0.1,
        0.2,
      );
    wash(g).plate(
      [
        [-0.1, 0],
        [-0.1, 1.1],
        [0.2, 1.15],
        [L, H + 1],
        [L, H],
        [0.2, 0.17],
      ].reverse(),
      -0.1,
      0.2,
    );
    g.pop();
  }
  return L + d;
}
/** the little house in the middle, wider than the way, with a balcony to each side; floor at y = 0 */
export function middle(g) {
  const a = 4.2,
    l = 4.6,
    H = 3.6; // half width, half length, height
  old(g)
    .box(0, -0.35, 0, a * 2 + 0.4, 0.33, l * 2, { under: true })
    .box(0, -1.25, 0, 5.6, 0.92, l * 2, { under: true });
  g.ink('terrazzo', 0x9a5a48, { age: 0.2 }).flat([[-a - 0.1, l], [a + 0.1, l], [a + 0.1, -l], [-a - 0.1, -l]], 0.0); // prettier-ignore
  g.both((g) => {
    for (const z of [-l + 0.25, -l / 3 + 0.1, l / 3 - 0.1, l - 0.25]) g.at(a - 0.1, 0, z, 0, 1, (g) => post(g, H, 0.46));
    for (const z of [-l + 0.25, l - 0.25]) { g.at(2.35, 0, z, 0, 1, (g) => post(g, H, 0.46)); g.at(3.2, 0, z, z > 0 ? 0 : 180, 1, (g) => balustrade(g, 1.5)); } // prettier-ignore
    const w = (2 * l) / 3 - 0.23;
    for (const i of [-1, 0, 1]) g.at(a - 0.1, 0, i * w, 90, 1, (g) => { arch(g, w, w - 0.6, H - 0.45, H, 0.3); balustrade(g, w - 0.4); }); // prettier-ignore
  });
  for (const s of [0, 180])
    (g
      .push()
      .turn(s)
      .move(0, 0, l - 0.25),
      arch(g, 4.7, 4, H - 0.35, H, 0.3),
      g.pop());
  for (const s of [0, 180]) g.push().turn(s).both((g) => g.at(3.2, 0, l - 0.25, 0, 1, (g) => arch(g, 1.7, 1.15, H - 0.7, H, 0.3))).pop(); // prettier-ignore
  wash(g).courses([[a + 0.1, l], [a + 0.1, -l], [-a - 0.1, -l], [-a - 0.1, l]], [[0, H - 0.05], [0.18, H + 0.08], [0.18, H + 0.2]], { lid: false }); // prettier-ignore
  g.push().move(0, H + 0.15, 0);
  // a hipped skirt, and the crown on eight sides over it
  g.ink('pantile', ROOF, { age: 0.35 });
  const A = a + 1.1, B = l + 1.0, c = 2.9; // prettier-ignore
  const O = [[A, B], [A, -B], [-A, -B], [-A, B]], I = [[c, c], [c, -c], [-c, -c], [-c, c]]; // prettier-ignore
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad([O[i][0], 0, O[i][1]], [O[j][0], 0, O[j][1]], [I[j][0], 1.25, I[j][1]], [I[i][0], 1.25, I[i][1]]); } // prettier-ignore
  if (g.fine) g.ink('teak', 0xd8ccb0).flat(O, -0.12, { down: true, ao: 0.6 });
  wash(g, CREAM).box(0, 1.1, 0, 5.2, 0.7, 5.2, { no: 'yY' });
  g.move(0, 1.75, 0);
  crown(g, 3.6);
  g.pop();
}
/** a high pier under the roofed way: its top at y = 0, deep to the bed */
export function highPier(g, deep) {
  old(g).box(0, -0.9, 0, 5.2, 0.9, 1.6, { under: true });
  g.both((g) => g.box(1.7, -deep, 0, 1, deep - 0.9, 1.2, { no: 'yY' }));
  g.box(0, -deep * 0.52, 0, 2.6, 0.8, 0.8, { under: true }).box(0, -deep, 0, 6.4, deep - 11.4, 3.2);
}
/** a rod leaning on the parapet, its line, a bucket and a box beside it; the rail is at x = 0, the sea at +x */
export function rod(g) {
  g.solid(false)
    .ink('bamboo', 0x3a3a3c)
    .tube(
      [
        [-0.7, 0.05, 0, 0.02],
        [0.1, 1.05, 0, 0.016],
        [1.5, 2.7, 0, 0.006],
      ],
      4,
    );
  g.ink('rope', 0xe8e8e0).tube(
    [
      [1.5, 2.7, 0, 0.004],
      [2.2, -5.4, 0.2, 0.004],
    ],
    3,
  );
  g.ink('paint', 0x2a6aa8)
    .round(
      [
        [0.12, 0],
        [0.16, 0.28],
        [0.14, 0.28],
        [0.11, 0.03],
      ],
      10,
    )
    .ink('paint', 0xd84a3a)
    .box(-0.45, 0, 0.5, 0.45, 0.28, 0.3);
}
/** what the tide leaves on a row of piles whose head is DECK - 1.36 over the sea: black weed, over it a belt of oysters, rust that has run from the iron */
export function tide(g, w = 11) {
  const n = g.fine ? 5 : 3, sea = -3.24; // prettier-ignore
  if (!g.fine) return;
  for (let i = 0; i < n; i++)
    g.at(((i + 0.5) / n - 0.5) * (w - 0.6), sea, 0, i * 31, 1, (g) => {
      g.ink('rock', 0x2e3426, { q: 0.35, age: 0.5 }).round([[0.41, -1], [0.45, -0.1], [0.42, 0.35], [0.45, 0.5], [0.385, 0.72]], 11); // prettier-ignore
      g.ink('rock', 0xa8a08c, { age: 0.2 }).round([[0.4, 0.55], [0.46, 0.66], [0.42, 0.78], [0.455, 0.9], [0.385, 1.0]], 11); // prettier-ignore
    });
}
/** beside a rod: a bucket, a box for the catch, a mat, a bottle; k: which */
export function tackle(g, k) {
  const s = k % 2 ? 1 : -1;
  // a folding stool: two crossed frames and a piece of cloth
  g.ink('metal', 0x8a8c8a);
  for (const z of [-0.17, 0.17]) g.beam([-1.13, 0, z], [-0.77, 0.4, z], 0.025).beam([-0.77, 0, z], [-1.13, 0.4, z], 0.025);
  g.ink('cloth', [0x2f5a48, 0x8a3a2a, 0x2a4a7a][k % 3], { age: 0.4 }).box(-0.95, 0.39, 0, 0.42, 0.02, 0.38, { under: true });
  g.at(-0.55, 0, 0.55 * s, 0, 1, (g) => g.ink('plain', [0xe8e6dc, 0x2a5a9a, 0xc83a2a][k % 3]).round([[0.13, 0], [0.17, 0.3], [0.155, 0.3], [0.12, 0.03]], 12).ink('water', 0x4a5a58).flat(Array.from({ length: 10 }, (_, i) => [0.14 * cos(-i * 0.628), 0.14 * sin(-i * 0.628)]), 0.22)); // prettier-ignore
  if (k % 3 !== 1) g.at(-1.15, 0, -0.5 * s, 12 * k, 1, (g) => g.ink('plain', [0xd8402c, 0x2a7a8a][k % 2]).box(0, 0, 0, 0.58, 0.3, 0.36).ink('plain', 0xf0eee4).box(0, 0.3, 0, 0.6, 0.07, 0.38, { under: true })); // prettier-ignore
  if (k % 4 === 0) g.ink('cloth', [0x2f6a8a, 0xb04a3a][(k >> 2) % 2], { age: 0.5 }).box(-1.9, 0, 0.1, 0.9, 0.012, 1.8);
}
