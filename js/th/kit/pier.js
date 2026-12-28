// What a concrete pier is made of: the floor, a white rail with little columns, the piles with what the tide leaves on them, the ramp from the land.
// Its plan is a list of rectangles, see pier-plan.js.
import { hash } from '../../land/noise.js';
const { round, ceil, hypot, atan2, PI, max, min } = Math;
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
