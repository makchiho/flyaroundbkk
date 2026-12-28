// Bua Tong, the sticky waterfall: three levels of pale lime over which a thin skin of water runs, and one walks up in it.
// The shape is in rock.js, which the land and the feet read as well; the look in water.js. Falls, spring, car park and roads lie where the open map has
// them. The three levels, the brook, the stairs, the ropes and the stalls are arranged as such places are, not surveyed.
import { boulder, grid } from '../erawan-falls/rock.js';
import { bench } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { shed, stall } from '../kit/houses.js';
import { curve } from '../kit/mesh.js';
import { place } from './place.js';
import { EDGE, LEVELS, POOLS, back, film, middle, steep, surface, wet, width } from './rock.js';
import { skin } from './water.js';
import { BELOW, BROOK, PATH, SPRING, STAIRS, TO_SPRING } from './ways.js';
export { place };
const { hypot, max, min, round, abs, atan2, PI, sin, cos, floor } = Math;
const LIME = 0xc4ad82;
// how far it is down the slope to z: the pattern is laid along the rock, not along the map
const RUN = [0];
for (let i = 1; i <= 860; i++) RUN.push(RUN[i - 1] + hypot(0.2, 0.19 * steep(-84 + i / 5)));
const run = (z) => {
  const k = max(0, min(859.99, (z + 84) * 5)), i = floor(k); // prettier-ignore
  return RUN[i] + (RUN[i + 1] - RUN[i]) * (k - i);
};
const CUTS = [-70, -56, -43, -30, -18.5, -6, 6.5, 19, 33, 56, 74.5];
export function build(P) {
  P.skin(skin());
  for (let i = 1; i < CUTS.length; i++) {
    const [a, b] = [CUTS[i - 1], CUTS[i]];
    // soft: the feet find this ground by themselves (js/land/patch.js), and in it the water
    P.part('lime ' + i, { near: 120, close: 16, solid: false }, (g) => {
      const side = [1.5, 0.3, g.thrift ? 0.18 : 0.14][g.level], W = max(width(a), width((a + b) / 2), width(b)) + EDGE, n = round((2 * W) / side), m = round((run(b) - run(a)) / side); // prettier-ignore
      g.ink('rock', LIME, { age: 0 });
      grid(g, n, m, (k, j) => {
        const z = b + ((a - b) * j) / m, s = (k / n) * 2 - 1, x = middle(z) + s * (width(z) + EDGE), e = 0.06; // prettier-ignore
        const y = surface(x, z), N = [surface(x - e, z) - surface(x + e, z), 2 * e, surface(x, z - e) - surface(x, z + e)], w = wet(x, z); // prettier-ignore
        // at its rim it goes down into the forest floor
        const rim = max(0, abs(s) * (width(z) + EDGE) - width(z) - EDGE + 0.5);
        return [[x, y - 0.9 * rim, z], N, x, run(z), w, [w, steep(z), min(1, film(x, z)), 0.55 + 0.4 * back(x, z)]];
      });
    });
  }
  POOLS.forEach(([a, b, y], i) => {
    P.part('pool ' + (i + 1), { near: 90, solid: false }, (g) => {
      g.ink('water', 0x8cc7ae, { q: 1 });
      const n = g.fine ? 36 : 10, m = g.fine ? 24 : 6; // prettier-ignore
      grid(g, n, m, (k, j) => {
        const z = b + 1.4 + ((a - b - 1.4) * j) / m, x = middle(z) + ((k / n) * 2 - 1) * (width(z) + 2.9), bed = surface(x, z); // prettier-ignore
        // over the rim it goes along with the rock and ends in it
        const t = max(0, (z - b + 0.9) / 2.3), Y = t > 0 ? min(y, bed + 0.05 - 0.16 * t) : y; // prettier-ignore
        return [[x, Y, z], [0, 1, 0], x, -z, 0, [max(0.02, min(1.2, Y - bed)), max(0, 2.6 - 1.4 * max(0, z - LEVELS[i][1])), 0.3 + 0.4 * min(1, t), 1]]; // prettier-ignore
      });
    });
    P.still(middle((a + b) / 2) - 6, a, middle((a + b) / 2) + 6, b, y);
    P.sound('water film', 0, y + 1.5, LEVELS[i][1] - 3, { r: 50 });
  });
  P.sound('wet rock', 0, 0, 0, { r: 95 }); // what the feet say: js/mod/sound.js
  // ---- ropes at the steep parts, tied to iron pins in the lime ----
  P.part('ropes', { near: 70, close: 14, solid: false }, (g) => {
    LEVELS.forEach(([a, b], i) => {
      for (const X of [-4.6, 3.4]) {
        const at = (z, up) => { const x = X + 0.25 * sin(z * 1.1 + i) + 0.5 * middle(z); return [x, surface(x, z) + up, z]; }; // prettier-ignore
        const from = a - 0.6 + i * 0.3, to = b - 0.6, n = g.fine ? 22 : 5, L = []; // prettier-ignore
        for (let k = 0; k <= n; k++)
          L.push(at(from + ((to - from) * k) / n, 0.06 + 0.34 * sin(PI * min(1, (k / n) * 1.12)) ** 0.6));
        g.ink('rope', 0xd9ceb0).tube(L.map((p) => [...p, 0.017]), 6, { smooth: 2 }); // prettier-ignore
        // knots for the hands
        if (g.fine) for (let k = 2; k < n; k += 2) g.ball(...L[k], 0.042, 0.042, 0.042, 6);
        const p = at(from, 0);
        g.ink('iron', 0x5b4a3c, { age: 0.8 }).tube([[p[0], p[1] - 0.3, p[2], 0.022], [p[0], p[1] + 0.34, p[2] - 0.05, 0.022]], 6); // prettier-ignore
      }
    });
  });
  // ---- the wooden stairs through the forest ----
  // the treads only carry: so steep, their fronts would stop whoever climbs
  for (const rail of [false, true])
    P.part(rail ? 'rail of the stairs' : 'stairs', { near: 140, close: 14, solid: rail || 'floor' }, (g) => {
      const L = [STAIRS[0]];
      for (let i = 1; i < STAIRS.length; i++) {
        const [a, b] = [STAIRS[i - 1], STAIRS[i]], n = round(hypot(b[0] - a[0], b[1] - a[1]) / 4.4); // prettier-ignore
        for (let k = 1; k <= n; k++) L.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      }
      for (let i = 1; i < L.length; i++) flight(P, g, L[i - 1], L[i], rail);
    });
  P.part('ways', { near: 220, solid: false }, (g) => {
    P.path(g, PATH, 1.9, { mat: 'mud', colour: 0x8a6e50, lift: 0.05, step: 1.4 });
    P.path(g, TO_SPRING, 1.4, { mat: 'mud', colour: 0x84694c, lift: 0.05, step: 1.4 });
  });
  // ---- the spring of seven colours, and the brook that comes from it ----
  for (const bed of [true, false])
    P.part(bed ? 'bed of the brook' : 'brook', { near: bed ? 130 : 200, solid: bed && 'floor' }, (g) => {
      brook(P, g, BROOK, bed);
      brook(P, g, BELOW, bed);
    });
  spring(P);
  woods(P);
  guests(P);
}
// a small brook in a bed of lime it has built for itself: a lip at both sides, clear water between
function brook(P, g, line, bed) {
  const Q = g.level ? curve(line, [0, 2, 4][g.level]) : line.filter((_, i) => i % 3 === 0 || i === line.length - 1), n = Q.length; // prettier-ignore
  const N = Q.map((_, i) => { const a = Q[max(0, i - 1)], b = Q[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); // prettier-ignore
  const Y = Q.map(([x, z], i) => max(...[-0.7, 0, 0.7].map((s) => P.ground(x + N[i][0] * s, z + N[i][1] * s))) + 0.05);
  for (let i = n - 2; i >= 0; i--) Y[i] = max(Y[i], Y[i + 1] + 0.002);
  const run = [0]; // prettier-ignore
  for (let i = 1; i < n; i++) run.push(run[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const wide = (i) => 0.5 + 0.3 * sin(run[i] * 0.21) * sin(run[i] * 0.083 + 1);
  const out = (i, s) => 0.2 + 0.16 * sin(run[i] * 0.9 + s) + 0.12 * sin(run[i] * 0.37 - 2 * s);
  // across it, from the bed over the lip into the ground: [metres from the edge of the water, height over it]
  const ROW = [[-0.5, -0.16], [-0.12, -0.1], [0.02, 0.03], [0.16, 0.09], [0.4, 0.03], [0.9, -0.3]]; // prettier-ignore
  if (bed) g.ink('rock', LIME, { age: 0 });
  for (const s of bed ? [-1, 1] : [])
    grid(g, 5, n - 1, (k, j) => {
      const i = s > 0 ? n - 1 - j : j, [o, y] = ROW[k], S = s * (max(0, wide(i) + o) + (k > 2 ? out(i, s) * (k - 2) * 0.4 : 0)), t = [0, -0.2, -0.8, 0.1, 0.5, 0.7][k] * s; // prettier-ignore
      const e = [k < 2 ? 0.7 : k === 2 ? 0.4 : 0, 0.1, 0, 0.75 + 0.15 * sin(run[i] * 2.3 + k)];
      return [[Q[i][0] + N[i][0] * S, Y[i] + y + (k > 2 ? 0.04 * sin(run[i] * 1.9 + k * 2) : 0), Q[i][1] + N[i][1] * S], [N[i][0] * t, 1, N[i][1] * t], S, run[i], e[0], e]; // prettier-ignore
    });
  if (bed) return;
  g.ink('water', 0x54705c, { q: 1 });
  const base = g.n;
  for (let i = 0; i < n; i++) {
    const drop = min(1, max(0, (Y[i] - (Y[i + 1] ?? Y[i])) / ((run[i + 1] ?? run[i] + 1) - run[i]) - 0.08) * 4); // where it falls it is white
    for (const s of [-1, 0, 1]) g.v([Q[i][0] + N[i][0] * s * (wide(i) + 0.03), Y[i] + 0.01, Q[i][1] + N[i][1] * s * (wide(i) + 0.03)], [0, 1, 0], s * wide(i), -run[i], [s ? 0.04 : 0.22, drop, 0.35, 1]); // prettier-ignore
  }
  for (let i = 0; i + 1 < n; i++) for (const k of [0, 1]) { const a = base + i * 3 + k; g.face(a, a + 1, a + 4); g.face(a, a + 4, a + 3); } // prettier-ignore
}
const deg = (dx, dz) => (atan2(dx, dz) * 180) / PI;
const tread = (P, x, z) => max(...[-0.9, 0, 0.9].flatMap((a) => [-0.5, 0.5].map((b) => P.ground(x + a, z + b)))) + 0.2;
// one flight from landing to landing: treads on two beams, posts and a rail on the side of the water
function flight(P, g, [x0, z0], [x1, z1], rail) {
  const l = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, W = 1.5; // prettier-ignore
  const top = tread(P, x0, z0), foot = tread(P, x1, z1), n = max(2, round((l - 1.2) / 0.34), Math.ceil((top - foot) / 0.21)), rise = (top - foot) / n; // prettier-ignore
  const px = -uz,
    pz = ux,
    s = px * -x0 > 0 ? 1 : -1; // to the water
  g.at(x0, top, z0, deg(ux, uz), 1, (g) => {
    if (!rail) {
      g.ink('teak', 0x7c6246, { age: 0.8 });
      g.box(0, -0.06, 0, W + 0.2, 0.06, 1.3);
      for (let k = 1; k < n; k++) g.box(0, -k * rise - 0.05, 0.6 + (k - 0.5) * ((l - 1.2) / n), W, 0.05, (l - 1.2) / n + 0.05);
    }
    if (!g.fine) return;
    const drop = foot - top;
    if (!rail)
      for (const q of [-1, 1]) g.beam([q * (W / 2 - 0.1), -0.2, 0.5], [q * (W / 2 - 0.1), drop - 0.2, l - 0.5], 0.09, 0.2);
    if (!rail) return;
    const side = -s * (W / 2 + 0.05); // (the frame is turned: its x points away from px)
    const high = (z) => -min(1, max(0, (z - 0.6) / (l - 1.2))) * -drop;
    g.ink('bark', 0x6a5440, { age: 0.7 });
    for (let k = 0; k <= 4; k++) {
      const z = (l * k) / 4, y = high(z), x = side; // prettier-ignore
      const X = x0 + ux * z, Z = z0 + uz * z, under = min(y - 0.4, P.ground(X, Z) - top - 0.3); // prettier-ignore
      g.tube([[x, under, z, 0.05], [x, y + 0.98, z, 0.045]], 7); // prettier-ignore
      g.tube([[-x, under, z, 0.05], [-x, y - 0.06, z, 0.05]], 7); // prettier-ignore
    }
    for (const h of [0.5, 0.95]) g.tube([[side, high(0) + h, 0, 0.036], [side, high(0.6) + h, 0.6, 0.036], [side, high(l - 0.6) + h, l - 0.6, 0.036], [side, high(l) + h, l, 0.036]], 6); // prettier-ignore
  });
}
// the pool out of which the water comes, turquoise from the lime in it, with a rail one looks over
function spring(P) {
  const { x, z, r } = SPRING, y = max(...Array.from({ length: 13 }, (_, i) => P.ground(x + (i && r * sin(i / 1.9)), z + (i && r * cos(i / 1.9))))) + 0.1, rim = (a) => r * (1 + 0.12 * sin(a * 2 + 1) + 0.07 * sin(a * 5)); // prettier-ignore
  P.part('spring', { near: 100, close: 18, solid: false }, (g) => {
    const n = g.fine ? 48 : 16, m = g.fine ? 9 : 3, base = g.n; // prettier-ignore
    g.ink('water', 0x3fa89b, { q: 1 });
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 2 * PI, k = j / m, R = rim(a) * k; // prettier-ignore
        g.v([x + sin(a) * R, y, z + cos(a) * R], [0, 1, 0], sin(a) * R, -cos(a) * R, [0.05 + 2.6 * (1 - k * k) ** 1.5, max(0, 1.6 - 5 * k), 0.1, 1]); // prettier-ignore
      }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, d = a + n + 1; g.face(a, d, d + 1); if (j) g.face(a, d + 1, a + 1); } // prettier-ignore
  });
  P.part('rim of the spring', { near: 100, close: 18 }, (g) => {
    g.ink('rock', LIME, { age: 0 });
    // open where the brook leaves
    const out = (a) => { const d = abs(((a - 4.05 + 3 * PI) % (2 * PI)) - PI); return max(0, 1 - d / 0.3); }; // prettier-ignore
    const ROW = [[0.86, -0.7], [0.95, -0.2], [1, 0.02], [1.04, 0.11], [1.1, 0.15], [1.18, 0.08], [1.28, -0.12], [1.4, -0.7]]; // prettier-ignore
    grid(g, g.fine ? 90 : 20, 7, (i, j) => {
      const n = g.fine ? 90 : 20, a = (i / n) * 2 * PI, [k, h] = ROW[7 - j], K = k > 1 ? 1 + (k - 1) * (1 + 0.45 * sin(a * 7) * sin(a * 3 + 1)) : k, R = rim(a) * K, t = [0.9, 0.8, 0.5, 0, -0.5, -0.9, -0.9, -0.9][7 - j]; // prettier-ignore
      const e = [h < 0.05 && k < 1.02 ? 0.8 : 0, 0.1, 0, 0.75 + 0.18 * sin(a * 31 + j)];
      return [[x + sin(a) * R, y + h - 0.22 * out(a) + 0.04 * sin(a * 9) * (k > 1 ? 1 : 0), z + cos(a) * R], [-sin(a) * t, 1, -cos(a) * t], a * r, k * r, e[0], e]; // prettier-ignore
    });
    // a rail of wood where one stands
    g.ink('bark', 0x6a5440, { age: 0.6 });
    const post = (a) => [x + sin(a) * r * 1.62, z + cos(a) * r * 1.62];
    for (let k = 0; k <= 6; k++) {
      const [X, Z] = post(4.5 + k * 0.28), Y = P.ground(X, Z); // prettier-ignore
      g.tube([[X, Y - 0.3, Z, 0.055], [X, Y + 1, Z, 0.05]], 7); // prettier-ignore
      if (k < 6) { const [U, V] = post(4.5 + k * 0.28 + 0.28), W = P.ground(U, V); for (const h of [0.5, 0.93]) g.tube([[X, Y + h, Z, 0.035], [U, W + h, V, 0.035]], 6); } // prettier-ignore
    }
  });
  P.still(x - r, z - r, x + r, z + r, y);
}
// a fern as they stand on wet lime: fronds that rise, arch over and hang, each folded a little along its rib
function fern(g) {
  g.solid(false).ink('plain', 0x47702c, { age: 0.2 });
  const n = g.close ? 13 : g.fine ? 9 : 5, m = g.close ? 6 : g.fine ? 4 : 2; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const q = 0.5 + 0.5 * sin(i * 5.3), long = 0.5 + 0.35 * q, up = 0.5 - 0.3 * ((i * 0.618) % 1); // prettier-ignore
    g.at(0, 0, 0, i * 137.5, 1, (g) => {
      const at = (t) => [0.02 + up * sin(t * 2.5) + 0.02, long * t ** 0.9, 0.085 * sin(PI * min(1, 0.12 + t * 0.92)) ** 0.7 * (1 - 0.35 * t)]; // prettier-ignore
      for (let j = 0; j < m; j++) {
        const [y, z, w] = at(j / m), [Y, Z, W] = at((j + 1) / m); // prettier-ignore
        g.quad([-w, y + w * 0.35, z], [0, y, z], [0, Y, Z], [-W, Y + W * 0.35, Z], { E: false });
        g.quad([0, y, z], [w, y + w * 0.35, z], [W, Y + W * 0.35, Z], [0, Y, Z], { E: false });
      }
    });
  }
}
// the edge of the forest leans over the water; under it ferns, creepers and blocks of old rock
function woods(P) {
  const r = dice(77), KIND = ['fig', 'angsana', 'tamarind', 'rain', 'angsana', 'fig', 'bamboo']; // prettier-ignore
  for (let i = 0; i < 34; i++) {
    const s = i & 1 ? 1 : -1, z = -74 + 4.1 * i + r() * 3, o = 4.6 + r() * 4.2, x = middle(z) + s * (width(z) + o), kind = KIND[(r() * 7) | 0]; // prettier-ignore
    if (s < 0 && abs(x - stairsAt(z)) < (kind === 'bamboo' ? 5.5 : 3.8)) continue;
    P.tree(kind, x, z, kind === 'bamboo' ? 9 + r() * 4 : 13 + r() * 9, { wide: 7 + r() * 4, lamp: 0 });
  }
  const ferns = [], blocks = []; // prettier-ignore
  for (let i = 0; i < 420; i++) {
    const s = r() < 0.5 ? 1 : -1, z = -76 + r() * 154, o = r() < 0.6 ? 2 + r() * 2 : 3.4 + r() * 8, x = middle(z) + s * (width(z) + o); // prettier-ignore
    if (abs(x - stairsAt(z)) < 1.1) continue;
    const y = o < EDGE - 0.4 ? surface(x, z) : P.ground(x, z);
    ferns.push([x, y - 0.05, z, i * 77, 0.9 + 1.3 * r() ** 2, [0x4c7a30, 0x3d6a2c, 0x2f5a26][i % 3]]);
  }
  for (let i = 0; i < 30; i++) {
    const s = i & 1 ? 1 : -1, z = -60 + r() * 130, o = EDGE - 0.6 + r() * 2.4, x = middle(z) + s * (width(z) + o); // prettier-ignore
    const y = min(P.ground(x - 0.7, z), P.ground(x + 0.7, z), P.ground(x, z - 0.7), P.ground(x, z + 0.7)); // on a steep bank none can lie
    if (abs(x - stairsAt(z)) > 1.6 && P.ground(x, z) - y < 0.4) blocks.push([x, y, z, 0.35 + 0.8 * r() ** 2, i]);
  }
  P.copies('fern', { near: 26, far: 130, cast: false }, fern, ferns);
  P.part('blocks', { near: 90 }, (g) => {
    if (g.fine) for (const [x, y, z, R, i] of blocks) boulder(g, x, y + R * 0.1, z, R, i, i % 3 ? 0x8d8676 : LIME);
  });
  for (const [x, z] of [[-24, -30], [22, 0], [-20, 40], [100, -160]]) P.sound('birds', x, P.ground(x, z) + 9, z, { r: 100 }); // prettier-ignore
}
const stairsAt = (z) => {
  for (let i = 1; i < STAIRS.length; i++) {
    const [a, b] = [STAIRS[i - 1], STAIRS[i]];
    if (z >= a[1] - 2 && z <= b[1] + 2) return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]);
  }
  return 1e4;
};
// who is there: some climb, some sit at the pools, some eat above
function guests(P) {
  const day = [8, 17];
  // up through the water and down by the stairs
  for (const X of [-3.8, 0.4, 2.6]) {
    const L = [];
    for (let z = 27; z >= -46; z -= 1) { const x = X * min(1, width(z) / 6) + middle(z); L.push([x, surface(x, z), z]); } // prettier-ignore
    P.walk(L, { width: 0.5, perMetre: 0.035, hours: day });
  }
  POOLS.forEach(([a, b, y], i) => {
    for (let k = 0; k < 4; k++) {
      const s = k & 1 ? 1 : -1, z = a + 3 + ((b - a - 4) * (k >> 1)) / 1.6, x = middle(z) + s * (width(z) - 0.9 - (k % 3) * 0.5); // prettier-ignore
      P.crowd(x, z, 1, 0.1, { y: surface(x, z), turn: 180 + s * 40 + i * 20, hours: day });
    }
  });
  P.part('mats', { near: 90, solid: false }, (g) => {
    for (const [x, z, a, c] of [[-31, -80, 20, 0xb8452f], [-38, -84, -15, 0x2f6a8a], [-27, -88, 70, 0x3c7a4a]]) g.at(x, P.ground(x, z) + 0.08, z, a, 1, (g) => g.ink('cloth', c, { age: 0.2 }).box(0, 0, 0, 2.6, 0.03, 1.8)); // prettier-ignore
  });
  P.seat([[-31.5, -80.3, 40], [-30.4, -79.4, 200], [-38.4, -84.3, 60], [-37.4, -83.6, 230]].map(([x, z, t]) => [x, P.ground(x, z) + 0.12, z, t]), { hours: day }); // prettier-ignore
  // the last stalls and a roof beside the car park
  P.roof(-66, -158, 100, 5, 9, P.ground(-66, -158) + 3);
  P.part('stalls', { near: 130, close: 18 }, (g) => {
    g.at(-66, P.ground(-66, -158) + 0.1, -158, 100, 1, (g) => {
      g.ink('concrete', 0xa8a294, { age: 0.5 }).box(0, -0.6, 0, 6, 0.62, 10);
      shed(g, 5, 9, { h: 2.8, colour: 0x4c5a3c, posts: 3 });
      for (const z of [-2.6, 0, 2.6]) g.at(0, 0.02, z, 0, 1, (g) => bench(g, 2, 'teak', 0x7a5a3a));
    });
    [[-55, -151, 40, 'fruit', 0x3a6a3a], [-51, -146, 40, 'food', 0xb8542a], [-47, -141, 45, 'fruit', 0x2f5f8a]].forEach(([x, z, a, goods, colour], i) => g.at(x + 4, P.ground(x + 4, z), z, a - 90, 1, (g) => stall(g, 2.2, { goods, colour, seed: i, cover: 'awning' }))); // prettier-ignore
    g.at(-36, P.ground(-36, -98), -98, -25, 1, (g) => {
      g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(1, -0.5, 0, 0.13, 2.3, 0.13));
      g.ink('teak', 0x6a4a2c, { age: 0.5, q: 1 }).box(0, 0.85, 0, 2.4, 0.95, 0.07);
      P.sign(g.move(0, 0.9, 0.045), ['น้ำตกบัวตอง   น้ำพุเจ็ดสี', 'BUA TONG FALLS   SPRING 250 m'], 2.2, 0.85, {
        back: 0x5a3c22,
        ink: 0xf4e2b0,
      });
    });
  });
  P.walk(PATH, { width: 1.2, perMetre: 0.03, hours: day });
  P.crowd(-52, -141, 5, 2, { hours: day });
  // ---- to find ----
  P.point({ id: 'top', name: 'The lip of the falls', local: 'ยอดน้ำตกบัวตอง', x: middle(-43), y: surface(middle(-43), -43), z: -43, r: 6, kind: 'view', about: { en: 'Whoever stands here has come up through the water, on foot. The lime is so rough that no moss gets a hold where it runs.', th: 'ถึงตรงนี้ได้ด้วยการเดินทวนน้ำขึ้นมา หินปูนสากจนตะไคร่เกาะไม่ได้ในทางน้ำไหล' } }); // prettier-ignore
  P.point({ id: 'spring', name: 'Namphu Chet Si', local: 'น้ำพุเจ็ดสี', x: 188, y: P.ground(188, -212), z: -212, r: 8, kind: 'view', about: { en: 'The spring of seven colours. All the water of the falls comes out of the ground here, full of lime; when the sun stands right the pool shimmers.', th: 'น้ำพุเจ็ดสี น้ำทั้งหมดของน้ำตกผุดขึ้นจากใต้ดินตรงนี้ เต็มไปด้วยหินปูน เมื่อแดดส่องถูกมุม ผิวน้ำจะเป็นประกายหลายสี' } }); // prettier-ignore
}
