// The library of palm leaf scriptures, all of wood, on stilts in the water. The front looks to +z; 0 is the bank. The outline of its eaves (9 by 10.4 m) is
// from the open map; heights, panels, windows, carving and what stands inside are made up after the manner of such houses.
import { wall, frame } from '../kit/halls.js';
import { roof, pyramid, bracket } from '../kit/roof.js';
export const FLOOR = 0.95, BED = -2.7; // prettier-ignore
const W = 6.8, L = 8.2, H = 2.75, WOOD = 0x6b4128, DARK = 0x4a2a1a, TILE = 0x7d5a46; // prettier-ignore
const IN = { w: 3.3, l: 4.7, z: -0.5, h: 2.6, y: 0.24 }; // the room of the books
const span = (n, l) => Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * l);
const LONG = span(4, L), WIDE = span(3, W); // prettier-ignore
/** a wall of framed panels, l long: its face at z = 0; holes as wall() of the kit takes them */
function panels(g, l, h, posts, holes, { low = 0.62, thick = 0.09 } = {}) {
  wall(g, l, h, thick, holes, {
    mat: 'teak',
    colour: WOOD,
    o: { age: 0.35, glow: 0.7 },
    inside: ['teak', 0x74492e, { age: 0.2 }],
  });
  if (!g.fine) return;
  const free = (x, y0, y1) => !holes.some((q) => Math.abs(x - q.x) < q.w / 2 + 0.05 && y0 < q.y + q.h && y1 > q.y);
  const rails = [0.06, low, h - 0.52, h - 0.08];
  // the carved field below, a band of carving under the eaves
  g.ink('carving', 0x7a4c2c, { age: 0.35, glow: 0.8 });
  for (let i = 1; i < posts.length; i++) {
    const [a, b] = [posts[i - 1], posts[i]],
      m = (a + b) / 2,
      w = b - a - 0.16;
    if (free(m, 0.1, low)) g.box(m, 0.1, 0.012, w, low - 0.14, 0.03, { no: 'z' });
    g.box(m, h - 0.48, 0.012, w, 0.38, 0.03, { no: 'z' });
  }
  g.ink('teak', DARK, { age: 0.3, glow: 0.7, q: 1 });
  for (let i = 1; i < posts.length; i++)
    for (const y of rails) {
      const m = (posts[i - 1] + posts[i]) / 2, w = posts[i] - posts[i - 1] - 0.1; // prettier-ignore
      if (free(m, y - 0.03, y + 0.03)) g.box(m, y - 0.035, 0.022, w, 0.07, 0.044);
      else {
        const q = holes.find((q) => q.x > posts[i - 1] && q.x < posts[i]), s = (w - q.w) / 2 - 0.02; // prettier-ignore
        for (const k of [-1, 1]) g.box(q.x + k * (q.w / 2 + s / 2 + 0.03), y - 0.035, 0.022, s, 0.07, 0.044);
      }
    }
  if (!g.close) return;
  g.ink('teak', DARK, { age: 0.3, glow: 0.7 });
  for (let i = 1; i < posts.length; i++)
    for (const k of [0.2, 0.4, 0.6, 0.8]) {
      const x = posts[i - 1] + (posts[i] - posts[i - 1]) * k;
      if (free(x, low, h - 0.5)) g.box(x, low + 0.03, 0.016, 0.055, h - 0.58 - low, 0.032);
    }
}
/** f draws k times as large as it is meant, so that a pattern of leaf gold comes out as small as it is on furniture */
const small = (g, k, f) => (g.push().size(k), f(g, 1 / k), g.pop());
/** a lacquered chest of drawers for the books, on feet, h high */
export function chest(g, w = 1.1, h = 1.5, d = 0.62, ground = 0x2a1410) {
  g.ink('lacquer', 0x4a120e, { age: 0.3 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.09, 0.32, 0.09, { top: 0.8 }); // prettier-ignore
  g.box(0, 0.28, 0, w + 0.06, 0.07, d + 0.06, { under: true }).box(0, h, 0, w + 0.1, 0.07, d + 0.1, { under: true });
  small(g, 0.36, (g, q) =>
    g.ink('stencil', ground, { age: 0.3 }).box(0, 0.35 * q, 0, w * q, (h - 0.35) * q, d * q, { top: 0.94 }),
  );
  if (g.close) g.ink('gilt').both((g) => g.box(0.03, 0.4, d / 2, 0.02, h - 0.48, 0.012)).ball(0.05, h * 0.6, d / 2, 0.018).ball(-0.05, h * 0.6, d / 2, 0.018); // prettier-ignore
}
/** palm leaves between boards, wrapped in cloth and tied: n bundles in a heap */
export function bundles(g, n = 6, seed = 0) {
  const C = [0xb8641c, 0x8a2a1c, 0xd8a43a, 0x3c5a4a, 0x9a4a5a, 0xc8b48a];
  for (let i = 0; i < n; i++) {
    const x = ((i % 3) - 1) * 0.13,
      y = Math.floor(i / 3) * 0.085;
    g.push().move(x, y, 0.02 * Math.sin(i * 7 + seed)).ink('cloth', C[(i * 5 + seed) % 6], { age: 0.4 }).box(0, 0, 0, 0.115, 0.08, 0.56); // prettier-ignore
    if (g.close) { g.ink('cloth', 0xe8dcc0); for (const z of [-0.18, 0, 0.18]) g.box(0, -0.002, z, 0.119, 0.085, 0.02); g.ink('plain', 0xe6d8b4).box(0.02, 0.03, 0.31, 0.03, 0.002, 0.09); } // prettier-ignore
    g.pop();
  }
}
export function stilts(g) {
  for (const z of LONG)
    for (const x of WIDE)
      g.at(x, BED, z, 0, 1, (g) => {
        g.ink('teak', 0x5a4030, { age: 0.75 }).round([[0.17, 0], [0.15, FLOOR - BED - 0.2]], 10); // prettier-ignore
      });
  g.ink('teak', DARK, { age: 0.55, q: 1 });
  for (const x of WIDE) g.box(x, FLOOR - 0.42, 0, 0.16, 0.22, L + 0.5);
  for (const z of LONG) g.box(0, FLOOR - 0.24, z, W + 0.5, 0.18, 0.14);
}
export function house(g) {
  // ---- the floor, and the carved belt round its edge ----
  g.ink('teak', 0x6d4a34, { age: 0.35 }).box(0, FLOOR - 0.08, 0, W + 0.5, 0.08, L + 0.5, { under: true });
  g.ink('carving', 0x74482a, { age: 0.45, glow: 0.8 });
  for (const [x, z, t, l] of [
    [0, L / 2 + 0.26, 0, W + 0.56],
    [0, -L / 2 - 0.26, 180, W + 0.56],
    [W / 2 + 0.26, 0, 90, L + 0.56],
    [-W / 2 - 0.26, 0, -90, L + 0.56],
  ])
    // prettier-ignore
    g.at(x, FLOOR - 0.36, z, t, 1, (g) => g.box(0, 0, 0, l, 0.34, 0.06, { top: [1, 2.2] }));
  // ---- outer walls ----
  const door = { x: 0, y: 0, w: 1.15, h: 1.95 }, win = (x) => ({ x, y: 0.72, w: 0.62, h: 1.12 }); // prettier-ignore
  const mid = (P) => P.slice(1).map((b, i) => (b + P[i]) / 2);
  for (const [x, z, t, l, posts] of [
    [W / 2, 0, 90, L, LONG],
    [-W / 2, 0, -90, L, LONG],
    [0, L / 2, 0, W, WIDE],
    [0, -L / 2, 180, W, WIDE],
  ])
    // prettier-ignore
    g.at(x, FLOOR, z, t, 1, (g) => {
      const front = t === 0, holes = mid(posts).map((x, i) => (front && i === 1 ? door : win(x))); // prettier-ignore
      panels(g, l, H, posts, holes);
      if (g.fine)
        for (const q of holes)
          g.at(q.x, q.y, 0.02, 0, 1, (g) =>
            frame(g, q.w, q.h, { crown: q === door ? 'spire' : 'flame', leaves: 'open', t: 0.09, skin: 'carving', colour: 0x8a5a34, sill: q !== door, age: 0.3, door: q === door ? 'door' : 'teak', doorColour: q === door ? undefined : 0x5c3622 }),
          ); // prettier-ignore
      // posts, and the brackets that carry the eaves
      for (const x of posts) {
        g.ink('teak', DARK, { age: 0.35, glow: 0.6 }).box(x, 0, 0, 0.19, H, 0.19);
        if (g.fine) g.at(x, H - 1.15, 0.1, 0, 1, (g) => bracket(g, 0.98, 0.84, 'carving', { colour: 0x93643a, age: 0.3 }));
      }
    });
  // ---- the room of the books in the middle, a gallery round it ----
  if (g.level) {
    g.push().move(0, FLOOR, IN.z);
    g.ink('teak', 0x6d4a34, { age: 0.25 }).box(0, 0, 0, IN.w + 0.3, IN.y, IN.l + 0.3);
    const P4 = span(3, IN.l), P3 = span(3, IN.w); // prettier-ignore
    for (const [x, z, t, l, posts] of [
      [IN.w / 2, 0, 90, IN.l, P4],
      [-IN.w / 2, 0, -90, IN.l, P4],
      [0, IN.l / 2, 0, IN.w, P3],
      [0, -IN.l / 2, 180, IN.w, P3],
    ])
      // prettier-ignore
      g.at(x, IN.y, z, t, 1, (g) => {
        const holes = t ? [] : [{ x: 0, y: 0, w: 0.98, h: 1.8 }];
        panels(g, l, IN.h - IN.y, posts, holes, { low: 0.7 });
        for (const x of [posts[0], posts[3]]) small(g, 0.3, (g, q) => g.ink('stencil', 0x5a1410, { age: 0.35 }).box(x * q, 0, 0, 0.2 * q, (IN.h - IN.y) * q, 0.2 * q));
        for (const q of holes) g.at(0, 0, 0.02, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'spire', leaves: 'open', t: 0.09, sill: false, age: 0.35 })); // prettier-ignore
      });
    small(g, 0.45, (g, q) =>
      g.ink('stencil', 0x5a1410, { age: 0.3 }).box(0, IN.h * q, 0, (IN.w + 0.2) * q, 0.05 * q, (IN.l + 0.2) * q, { under: true }),
    );
    g.push().move(0, IN.y, 0);
    for (const [x, z, t, h, c] of [[-1.15, -1.1, 90, 1.5, 0x2a1410], [1.15, -1.1, -90, 1.5, 0x5a1410], [0, -1.95, 0, 1.62, 0x2a1410], [-1.15, 0.45, 90, 1.35, 0x5a1410], [1.15, 0.45, -90, 1.35, 0x2a1410]]) // prettier-ignore
      g.at(x, 0, z, t, 1, (g) => (chest(g, 1.12, h, 0.62, c), g.at(0, h + 0.075, 0, 90, 1, (g) => bundles(g, g.fine ? 6 + ((x * 7 + z * 3) & 3) : 3, h * 100)))); // prettier-ignore
    g.pop().pop();
    // a ceiling of boards over the gallery
    g.ink('teak', 0x5a3a26, { age: 0.2 }).quad([-W / 2, FLOOR + H, -L / 2], [W / 2, FLOOR + H, -L / 2], [W / 2, FLOOR + H, L / 2], [-W / 2, FLOOR + H, L / 2], { ao: 0.5 }); // prettier-ignore
  }
}
export function roofs(g) {
  const o = { style: 'isan', mat: 'shingle', field: TILE, eave: 'teak', age: 0.45, board: 'teak', comb: 0.5 }, E = FLOOR + H - 0.28; // prettier-ignore
  // a skirt of tiles all round
  pyramid(g, 9, 10.4, E, 1.5, 5.4, 6.6, { ...o, soffitColour: 0x4a2e1e });
  // the drum between, of cut boards: the hot air goes out there
  for (const [x, z, t, l] of [[0, 3.2, 0, 5.2], [0, -3.2, 180, 5.2], [2.6, 0, 90, 6.4], [-2.6, 0, -90, 6.4]]) // prettier-ignore
    g.at(x, E + 1.3, z, t, 1, (g) => (g.ink('carving', 0x7a4c2c, { age: 0.35, glow: 0.8 }).box(0, 0, 0, l, 0.62, 0.08), g.fine && g.ink('teak', DARK, { age: 0.3, q: 1 }).box(0, 0.08, 0.03, l + 0.1, 0.09, 0.09).box(0, 0.5, 0.03, l + 0.1, 0.1, 0.09))); // prettier-ignore
  // a second skirt, narrow, and the steep saddle above it with one step at each end
  pyramid(g, 6.7, 8, E + 1.72, 0.62, 5.0, 6.3, { ...o, soffitColour: 0x4a2e1e });
  roof(g, { ...o, w: 5.7, l: 8.2, y: E + 2.42, h: 3.35, laps: 2, front: 1, back: 1, drop: 0.1, run: 0.13, gable: 'gable', ground: 0x4a1a14, board: 'teak', boardColour: 0x9a6a3a, chofa: 'naga', chofaMat: 'gold', chofaHeight: 1.25 }); // prettier-ignore
}
