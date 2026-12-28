// What a concrete pier is made of: the floor, a white rail with little columns, the piles with what the tide leaves on them, the ramp from the land.
// Its plan is a list of rectangles, see pier-plan.js.
import { hash } from '../../land/noise.js';
const { round, ceil, hypot, atan2, PI, max, min, sin, cos } = Math;
export const WHITE = 0xe6e2d6;
/** floors: [x0, x1, z0, z1], the first one the long road out; edges: from pier-plan.js; top: height of the floor; rail: how high */
export function deck(P, { floors, edges, top, rail = 1.02, white = WHITE, line = true }) {
  // ---- the floor, its edge beam ----
  floors.forEach(([a, b, c, d], k) => {
    const n = ceil((d - c) / 60);
    for (let i = 0; i < n; i++)
      P.part(`floor ${k} ${i}`, { near: 90, far: 2200 }, (g) => {
        const z0 = c + ((d - c) * i) / n, z1 = c + ((d - c) * (i + 1)) / n, m = g.fine ? round((z1 - z0) / 6) : 1; // prettier-ignore
        for (let j = 0; j < m; j++) {
          const [p, q] = [z0 + ((z1 - z0) * j) / m, z0 + ((z1 - z0) * (j + 1)) / m];
          g.ink('concrete', [0xa8a294, 0xa09a8c, 0xaea899][Math.floor(3 * hash(j, i, k))], { age: 0.4 }).quad(
            [a, top, q],
            [b, top, q],
            [b, top, p],
            [a, top, p],
          );
          if (g.fine)
            g.ink('plain', 0x4a463e).quad(
              [a, top + 0.012, q],
              [b, top + 0.012, q],
              [b, top + 0.012, q - 0.03],
              [a, top + 0.012, q - 0.03],
            );
        }
        g.solid(false)
          .ink('concrete', 0x6e695e)
          .quad([a, top - 0.45, z0], [b, top - 0.45, z0], [b, top - 0.45, z1], [a, top - 0.45, z1])
          .solid(true);
        // the white line down the middle of the road
        if (line && !k && g.fine) for (let z = z0 + 2; z < z1; z += 7) g.ink('plain', 0xd8d4c4).quad([-0.06, top + 0.013, z + 3], [0.06, top + 0.013, z + 3], [0.06, top + 0.013, z], [-0.06, top + 0.013, z]); // prettier-ignore
      });
  });
  // ---- the rail in lengths of some three metres: a post, a broad coping, little columns under it ----
  const bays = [], posts = []; // prettier-ignore
  for (const [a, b, c, d] of edges) {
    const l = hypot(c - a, d - b), n = max(1, round(l / 3)), t = (atan2(c - a, d - b) * 180) / PI; // prettier-ignore
    for (let i = 0; i < n; i++) bays.push([a + ((c - a) * i) / n, top, b + ((d - b) * i) / n, t, [1, 1, l / n / 3], white]); // prettier-ignore
    posts.push([c, top, d, t, 1, white]);
  }
  const post = (g) => {
    g.box(0, -0.5, 0, 0.24, rail + 0.46, 0.24).box(0, rail - 0.04, 0, 0.32, 0.06, 0.32);
    if (g.close) g.ball(0, rail + 0.02, 0, 0.1, 0.06, 0.1, 8);
  };
  P.copies('rail', { near: 60, close: 16, far: 1700, solid: true }, (g) => {
    g.ink('concrete', 0xff00ff, { age: 0.35 });
    if (!g.fine) return void g.box(0, -0.5, 1.5, 0.12, 0.62, 3).box(0, rail - 0.12, 1.5, 0.2, 0.12, 3).box(0, 0, 0, 0.24, rail, 0.24); // prettier-ignore
    post(g);
    g.box(0, -0.5, 1.5, 0.14, 0.62, 3).box(0, rail - 0.12, 1.5, 0.22, 0.12, 3, { under: true });
    g.solid(false);
    for (let i = 0; i < 9; i++) {
      const z = 0.36 + i * 0.285;
      g.at(0, 0, z, 0, 1, (g) => (g.close ? g.round([[0.05, 0.12], [0.075, 0.3], [0.035, 0.62], [0.06, 0.9]], 7) : g.box(0, 0.12, 0, 0.09, 0.78, 0.09))); // prettier-ignore
    }
    // a wall no foot gets through
    g.solid(true);
  }, bays); // prettier-ignore
  P.copies('last posts', { near: 60, close: 16, far: 900, solid: true }, (g) => { g.ink('concrete', 0xff00ff, { age: 0.35 }); post(g); }, posts); // prettier-ignore
}
/** what it stands on: piles [x, z], heads [z, width] over a row of them; bed and sea: heights */
export function legs(P, { piles, heads, top, bed, sea }) {
  P.copies('piles', { near: 90, close: 20, far: 900, solid: true }, (g) => {
    const h = top - 0.4 - bed;
    g.ink('concrete', 0x8c867a, { age: 0.8 });
    g.close ? g.round([[0.26, 0], [0.26, h]], 12) : g.box(0, 0, 0, 0.46, h, 0.46);
    // what the tide leaves on them
    if (g.fine) g.ink('mud', 0x3c3a2c).round([[0.29, sea - bed - 0.9], [0.33, sea - bed - 0.3], [0.3, sea - bed + 0.45], [0.262, sea - bed + 0.62]], g.close ? 12 : 6);
  }, piles.map(([x, z]) => [x, bed, z, 0])); // prettier-ignore
  P.copies('heads', { near: 90, far: 700, solid: true }, (g) => g.ink('concrete', 0x8c867a, { age: 0.7 }).box(0, top - 0.95, 0, 1, 0.5, 0.6, { under: true }), heads.map(([z, w]) => [0, 0, z, 0, [w, 1, 1]])); // prettier-ignore
}
/** the way up from the shore: from foot to head along z, wide to each side */
export function ramp(P, { foot, head, wide, top, white = WHITE }) {
  P.part('ramp', { near: 120, far: 900 }, (g) => {
    const n = 14, Y = (z) => { const k = min(1, max(0, (z - foot) / (head - foot))), e = k * k * (3 - 2 * k), u = P.ground(0, foot); return u + 0.04 + (top - u - 0.04) * e; }; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const p = foot + ((head - foot) * i) / n, q = foot + ((head - foot) * (i + 1)) / n, [u, v] = [Y(p), Y(q)]; // prettier-ignore
      g.ink('concrete', i % 2 ? 0xa39d8f : 0xaaa496, { age: 0.45 }).quad(
        [-wide, v, q],
        [wide, v, q],
        [wide, u, p],
        [-wide, u, p],
      );
      for (const s of [-1, 1]) {
        const A = [s * wide, u, p], B = [s * wide, v, q], a = [s * (wide + 0.3), -1, p], b = [s * (wide + 0.3), -1, q]; // prettier-ignore
        g.ink('concrete', 0x99938a, { age: 0.7 });
        s > 0 ? g.quad(a, A, B, b) : g.quad(b, B, A, a);
        if (i > 2)
          g.ink('concrete', white, { age: 0.35 }).beam(
            [s * (wide - 0.1), u + 0.35, p],
            [s * (wide - 0.1), v + 0.35, q],
            0.16,
            0.7,
          );
      }
    }
  });
}
/** a landing stage for boats beside the pier: twelve steps down along its edge from a gap in the rail (2.2 to 4.4 m after its near end), a floor of
 *  concrete, tyres. stage: [x0, x1, z0, z1], the pier on the side of x1, whose floor begins 0.2 m beyond x1 */
export function landing(P, { stage, top, low, bed }) {
  P.part('stage', { near: 110, close: 24, far: 700 }, (g) => {
    const [a, b, c, d] = stage, m = b - 1, z0 = c + 2.2, z1 = c + 4.4; // prettier-ignore
    g.ink('concrete', 0x9a9486, { age: 0.6 }).box((a + b) / 2, low - 0.35, (c + d) / 2, b - a, 0.35, d - c, { under: true });
    // the little landing at the gap in the rail, and the flight from there towards +z
    g.box(m, top - 0.3, (z0 + z1) / 2, 2.4, 0.3, 2.2, { under: true });
    const n = 11, h = (top - low) / n; // prettier-ignore
    for (let i = 1; i < n; i++) g.box(m, low, z1 + (i - 0.5) * 0.32, 2, top - low - i * h, 0.32);
    g.ink('steel', 0xd8dcd8, { age: 0.4 });
    for (const x of [m - 1.05, m + 0.95]) {
      g.beam([x, top + 0.95, z1], [x, low + 0.95, z1 + n * 0.32], 0.05, 0.05);
      for (let i = 0; i <= n; i += 2)
        g.beam([x, top - i * h - (i ? 0.2 : 0), z1 + i * 0.32], [x, top - i * h + 0.95, z1 + i * 0.32], 0.04, 0.04);
    }
    g.beam([m - 1.15, top + 0.95, z0], [m - 1.15, top + 0.95, z1], 0.05, 0.05).beam([m - 1.15, top + 0.95, z0], [m + 1.2, top + 0.95, z0], 0.05, 0.05).beam([m - 1.15, top, z0], [m - 1.15, top + 0.95, z0], 0.05, 0.05); // prettier-ignore
    g.ink('concrete', 0x8c867a, { age: 0.8 });
    for (const x of [a + 0.4, b - 0.4])
      for (const z of [c + 0.5, (c + d) / 2, d - 0.5]) g.box(x, bed, z, 0.4, low - 0.35 - bed, 0.4);
    g.ink('plain', 0x1c1c1e, { age: 0.4 });
    for (let i = 0; i < 6; i++) { const z = c + 1.5 + i * 3; g.tube(Array.from({ length: 13 }, (_, k) => [a - 0.12, low - 0.3 + 0.3 * sin((k * PI) / 6), z + 0.3 * cos((k * PI) / 6), 0.1]), g.sides(8, 5), { caps: false }); } // prettier-ignore
    g.ink('steel', 0x3a4044, { age: 0.6 });
    for (const z of [c + 3, d - 3]) g.box(a + 0.4, low, z, 0.14, 0.24, 0.14).box(a + 0.4, low + 0.2, z, 0.18, 0.07, 0.5);
    // a coil of rope, crates for the catch
    if (g.fine) for (let i = 0; i < 3; i++) g.ink('rope', 0xb8a888).tube(Array.from({ length: 19 }, (_, k) => [b - 0.8 + (0.36 - i * 0.06) * sin((k * PI) / 9), low + 0.04 + i * 0.06, d - 1.2 + (0.36 - i * 0.06) * cos((k * PI) / 9), 0.035]), 6, { caps: false }); // prettier-ignore
    for (const [x, z, y, blue] of [[b - 0.5, c + 16.6, 0, 0x2f6fae], [b - 0.55, c + 16.55, 0.3, 0xd8642e], [b - 0.5, c + 15.8, 0, 0x2f6fae]]) g.ink('plain', blue, { age: 0.4 }).box(x, low + y, z, 0.62, 0.28, 0.44); // prettier-ignore
  });
}
