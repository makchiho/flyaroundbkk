// What stands about in the grounds of a temple, and round its edge: walls, gates, naga stairs, boundary stones, bells, drums, lanterns, flags.
import { naga } from './figures.js';
import { chedi } from './chedi.js';
import { chofa, pyramid, roof } from './roof.js';
import { column, hall } from './halls.js';
import { stair } from './grounds.js';
import { indented, lotus, polygon, square } from './outline.js';
const { abs, max, min, round, sin, cos, sqrt, PI, hypot, atan2 } = Math;
/** A wall that follows the land along points [x, z]. o: h, t: height and thickness; coping: 'round' | 'tile' | 'flat'; posts: metres between piers; niches; close: joins the ends; gaps: [[from, to], ...] metres along it that are left open */
export function precinct(
  P,
  g,
  line,
  {
    h = 1.8,
    t = 0.45,
    mat = 'wash',
    colour,
    ink = {},
    coping = 'tile',
    posts = 5,
    cap = 'bud',
    close = false,
    gaps = [],
    tile = 0xa8492a,
  } = {},
) {
  const L = close ? [...line, line[0]] : line;
  let run = 0;
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], len = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(len / posts)), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], turn = (atan2(-u[1], u[0]) * 180) / PI; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const s = (k / n) * len, e = ((k + 1) / n) * len; // prettier-ignore
      // what is left of this stretch once the gaps are taken out
      const G = gaps.find(([p, q]) => q > run + s + 0.01 && p < run + e - 0.01), spans = !G ? [[s, e]] : [[s, max(s, G[0] - run)], [min(e, G[1] - run), e]]; // prettier-ignore
      for (const [p, q] of spans) {
        if (q - p < 0.15) continue;
        const c = (p + q) / 2, x = a[0] + u[0] * c, z = a[1] + u[1] * c, y = min(P.ground(a[0] + u[0] * p, a[1] + u[1] * p), P.ground(a[0] + u[0] * q, a[1] + u[1] * q)); // prettier-ignore
        g.at(x, y, z, turn, 1, (g) => {
          g.ink(mat, colour, { age: 0.5, ...ink }).base(0);
          g.box(0, -0.5, 0, q - p, h + 0.5, t, { no: 'xXY' }).box(0, -0.5, 0, q - p, 0.8, t * 1.35, { no: 'xX' });
          if (coping === 'tile') (g.ink('pantile', tile, { age: 0.5 }), roofLet(g, q - p, t * 1.25, h, t * 0.6));
          else if (coping === 'round')
            g.push().move(0, h, 0).turn(90).round([[0, 0]], 3).pop().tube([[-(q - p) / 2, h, 0], [(q - p) / 2, h, 0]], 8, { r: t * 0.62 }); // prettier-ignore
          else g.box(0, h, 0, q - p, 0.14, t * 1.3, { under: true, no: 'xX' });
        });
      }
      if (!G || run + s < G[0] + 0.05 || run + s > G[1] - 0.05) {
        const x = a[0] + u[0] * s, z = a[1] + u[1] * s; // prettier-ignore
        g.at(x, P.ground(x, z), z, turn, 1, (g) => pier(g, h * 1.12, t * 1.5, { mat, colour, ink, cap }));
      }
    }
    run += len;
  }
  if (!close) { const e = L[L.length - 1]; g.at(e[0], P.ground(...e), e[1], 0, 1, (g) => pier(g, h * 1.12, t * 1.5, { mat, colour, ink, cap })); } // prettier-ignore
  return run;
}
const roofLet = (g, l, w, y, h) => g.quad([-l / 2, y, w / 2 + 0.05], [l / 2, y, w / 2 + 0.05], [l / 2, y + h, 0], [-l / 2, y + h, 0]).quad([l / 2, y, -w / 2 - 0.05], [-l / 2, y, -w / 2 - 0.05], [-l / 2, y + h, 0], [l / 2, y + h, 0]); // prettier-ignore
/** a pier of a wall with a bud, a ball or nothing on it */
export function pier(g, h, w, { mat = 'wash', colour, ink = {}, cap = 'bud' } = {}) {
  g.push()
    .ink(mat, colour, { age: 0.5, ...ink })
    .box(0, -0.5, 0, w, h + 0.5, w);
  if (cap && g.fine) {
    g.push().move(0, h, 0).courses(square(w * 0.9), [[w * 0.12, 0], [w * 0.12, w * 0.14], [0, w * 0.2], [-w * 0.1, w * 0.3]]).pop(); // prettier-ignore
    if (cap === 'bud')
      g.push().move(0, h + w * 0.28, 0).round([[0.22, 0], [0.4, 0.14], [0.44, 0.34], [0.32, 0.62], [0.12, 0.88], [0, 1.1]].map(([r, y]) => [r * w, y * w]), 10).pop(); // prettier-ignore
    else if (cap === 'ball') g.ball(0, h + w * 0.7, 0, w * 0.45);
  }
  return g.pop();
}
/** A gate in a wall, looking towards +z. kind: 'lanna' (a tower of brick and stucco in tiers with an arch, as at Lampang Luang), 'central' (a doorway under a crown like a prang), 'roof' (a gabled roof on posts), 'city' (of brick, for a town wall). w: width of the opening, h: to the tip */
export function gate(g, w = 3, h = 9, { kind = 'central', skin, d = w * 0.7, doors = true, o = {} } = {}) {
  if (kind === 'roof') {
    g.ink('wash', undefined, { age: 0.4, ...o }).both((g) => g.box(w / 2 + 0.35, 0, 0, 0.7, h * 0.55, 0.7));
    g.ink('teak', 0x5a3418, { q: 1 }).box(0, h * 0.5, 0, w + 1.4, 0.3, 0.4, { under: true });
    g.push().move(0, 0, 0).turn(90);
    roof(g, { style: 'lanna', w: d + 2, l: w + 2.6, y: h * 0.55, h: h * 0.3, laps: 2, front: 0, back: 0, ...o.roof });
    return g.pop();
  }
  const mat = skin || (kind === 'city' ? 'brick' : kind === 'lanna' ? 'stucco' : 'wash'), ink = (q) => g.ink(mat, undefined, { age: 0.45, glow: 0.9, p: 0.3, q: 0.4, ...o, ...q }); // prettier-ignore
  const pw = w * (kind === 'city' ? 1.1 : 0.42), H = kind === 'city' ? h : h * 0.5, oh = min(H * 0.78, w * 1.5), n = g.sides(10, 4), a = w / 2; // prettier-ignore
  const arch = kind === 'central' ? [[a, 0], [a, oh], [-a, oh], [-a, 0]] : [[a, 0], ...Array.from({ length: n + 1 }, (_, i) => [a * cos((i / n) * PI), oh - a * 0.9 + a * 0.9 * (kind === 'lanna' ? sin((i / n) * PI) ** 0.8 : sin((i / n) * PI))]), [-a, 0]]; // prettier-ignore
  const out = [[a + pw, 0], [a + pw, H], [-a - pw, H], [-a - pw, 0], ...[...arch].reverse()]; // prettier-ignore
  ink();
  g.plate(out, 0, d);
  if (kind === 'city') {
    // merlons shaped like bai sema along the top
    const m = max(3, round((w + 2 * pw) / 1.1));
    if (g.fine) for (const z of [d / 2 - 0.25, -d / 2 + 0.25]) for (let i = 0; i < m; i++) g.at(-a - pw + ((i + 0.5) * (w + 2 * pw)) / m, H, z, 0, 1, (g) => semaPlate(g, 0.8, 1.1, 0.35)); // prettier-ignore
    return g;
  }
  g.both((g) =>
    g
      .push()
      .move(a + pw / 2, 0, 0)
      .courses(square(pw * 1.02, d * 1.04), lotus(H * 0.24, pw * 0.09), { lid: false })
      .pop(),
  );
  g.push().move(0, H, 0).courses(square(w + pw * 2, d), [[0, 0], [pw * 0.1, H * 0.02], [pw * 0.22, H * 0.06], [pw * 0.22, H * 0.1], [0, H * 0.12]]).pop(); // prettier-ignore
  if (kind === 'central') {
    g.push().move(0, H * 1.12, 0);
    let y = 0, W = w * 0.9, D = d * 0.95; // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const t = (h - H * 1.12) * [0.2, 0.15, 0.11, 0.08][i];
      ink();
      g.push().move(0, y, 0).courses(indented(W, 2, 0.12, max(D, W * 0.6)), [[0, 0], [0, t * 0.55], [W * 0.05, t * 0.7], [W * 0.05, t * 0.82], [-W * 0.02, t]]).pop(); // prettier-ignore
      if (g.fine) for (const s of [0, 180]) g.at(0, y, 0, s, 1, (g) => g.at(0, 0, max(D, W * 0.6) / 2, 0, 1, (g) => g.plate([[-W * 0.18, 0], [W * 0.18, 0], [W * 0.14, t * 0.5], [0, t * 1.05], [-W * 0.14, t * 0.5]], 0.04, 0.1))); // prettier-ignore
      y += t;
      W *= 0.76;
      D *= 0.8;
    }
    g.at(0, y, 0, 0, 1, (g) =>
      chedi(g, h - H * 1.12 - y, { skin: 'gold', terraces: 0, base: 'square', ringCount: 7, foot: 0.5 }),
    );
    g.pop();
  } else {
    // tiers of little arches with nagas at their ends, a stupa on top
    let y = H * 1.12, W = w + pw * 1.7; // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const t = (h - H * 1.12) * [0.26, 0.21, 0.16, 0.12][i];
      ink();
      g.push().move(0, y, 0).courses(square(W, d * (0.86 - i * 0.14)), [[0, 0], [0, t * 0.6], [W * 0.025, t * 0.72], [W * 0.025, t * 0.84], [-W * 0.02, t]]).pop(); // prettier-ignore
      if (g.fine)
        for (const s of [0, 180])
          g.at(0, y, 0, s, 1, (g) => {
            // prettier-ignore
            const z = (d * (0.86 - i * 0.14)) / 2 + 0.05, A = Array.from({ length: 9 }, (_, k) => ((q) => [cos(q) * W * 0.26, sin(q) * t * 0.95 + 0.02, z, 0.05 + t * 0.03])((k / 8) * PI)); // prettier-ignore
            ink();
            g.tube(A, 6);
            g.both((g) => g.at(W * 0.27, 0.02, z, 0, 1, (g) => chofa(g.turn(90), t * 0.62, 'naga', mat, { age: 0.4 })));
            g.ink('mosaic', 0x2a5a8a, { glow: 0.8 }).ball(0, t * 0.4, z, W * 0.05, W * 0.05, 0.05, 8);
          });
      y += t;
      W *= 0.72;
    }
    g.at(0, y, 0, 0, 1, (g) => chedi(g, h - y, { skin: mat, terraces: 0, base: 'square', ringCount: 6 }));
  }
  if (doors && g.fine) for (const s of [-1, 1]) g.push().move(s * a, 0, -d * 0.3).turn(s * 84).ink('door', 0x5a1a12, { age: 0.4 }).box(-s * a * 0.5, 0.05, 0, a * 0.98, oh * 0.92, 0.07).pop(); // prettier-ignore
  return g;
}
const semaPlate = (g, w, h, t) => g.plate([[-w * 0.36, 0], [w * 0.36, 0], [w * 0.3, h * 0.18], [w * 0.42, h * 0.36], [w * 0.5, h * 0.56], [w * 0.4, h * 0.74], [w * 0.16, h * 0.9], [0, h], [-w * 0.16, h * 0.9], [-w * 0.4, h * 0.74], [-w * 0.5, h * 0.56], [-w * 0.42, h * 0.36], [-w * 0.3, h * 0.18]], 0, t); // prettier-ignore
/** a boundary stone on its lotus foot; house: under a little open shrine, as at great ubosots */
export function sema(g, h = 1, { mat = 'sandstone', colour, o = {}, foot = true } = {}) {
  g.push().ink(mat, colour, { age: 0.6, ...o });
  if (foot) g.courses(square(h * 0.62, h * 0.4), lotus(h * 0.34, h * 0.06)).move(0, h * 0.34, 0);
  semaPlate(g, h * 0.62, h, h * 0.13);
  if (g.shows(h * 0.1)) g.ink(mat, colour, { age: 0.8, ...o }).box(0, h * 0.1, 0, h * 0.05, h * 0.75, h * 0.16);
  return g.pop();
}
/** A stair between two nagas, up from the foot at 0, 0, 0 towards -z: n steps of rise and tread, w wide. landings: every so many steps a level stretch. The bodies are the balustrades, the heads at the foot look to +z.
 *  follow: f(d) -> height of the land d metres in, for a stair that lies on a slope. -> { l, h } what it covers */
export function nagaStair(
  g,
  n,
  w,
  {
    rise = 0.16,
    tread = 0.32,
    landings = 0,
    r = max(0.16, w * 0.055),
    head = max(1.6, w * 0.55),
    heads = 7,
    skin = 'scales',
    colour = 0x2f8a54,
    mat = 'bricks',
    trim = 'gold',
    body = 'wash',
  } = {},
) {
  const pts = [[0, 0]]; // depth, height
  let d = 0, y = 0; // prettier-ignore
  g.push().ink(mat, undefined, { age: 0.4 });
  const far = g.level === 0;
  let a = 0, b = 0; // prettier-ignore
  for (let i = 0; i < n; i++) {
    if (!far) stair(g, w, y, rise, -d, tread, n < 60);
    y += rise;
    d += tread;
    const rest = landings && (i + 1) % landings === 0 && i < n - 1;
    if (rest || i === n - 1) {
      if (far) g.quad([-w / 2, b, -a], [w / 2, b, -a], [w / 2, y, -d], [-w / 2, y, -d]);
      pts.push([d, y]);
      if (rest) {
        const e = d + 2.2;
        g.quad([-w / 2, y, -d], [w / 2, y, -d], [w / 2, y, -e], [-w / 2, y, -e]);
        d = e;
        pts.push([d, y]);
      }
      a = d;
      b = y;
    }
  }
  // balustrades of masonry with the bodies along their top
  const wall = 0.55;
  g.both((g) => {
    const x = w / 2 + r;
    g.ink(body, undefined, { age: 0.5 });
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]];
      for (const s of [-1, 1]) {
        const X = x + s * r * 0.8, A = [X, p[1] - 0.8, -p[0]], B = [X, q[1] - 0.8, -q[0]], C = [X, q[1] + wall, -q[0]], D = [X, p[1] + wall, -p[0]]; // prettier-ignore
        s > 0 ? g.quad(A, B, C, D) : g.quad(B, A, D, C);
      }
      g.quad(
        [x - r * 0.8, p[1] + wall, -p[0]],
        [x + r * 0.8, p[1] + wall, -p[0]],
        [x + r * 0.8, q[1] + wall, -q[0]],
        [x - r * 0.8, q[1] + wall, -q[0]],
      );
    }
    const L = pts.map(([d, y]) => [0, y + wall + r * 0.7, -d]).reverse(),
      Q = [L[0]];
    for (let i = 1; i < L.length; i++) { const k = max(1, round(hypot(L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]) / 3)); for (let j = 1; j <= k; j++) Q.push([0, L[i - 1][1] + ((L[i][1] - L[i - 1][1]) * j) / k, L[i - 1][2] + ((L[i][2] - L[i - 1][2]) * j) / k]); } // prettier-ignore
    Q.push([0, wall * 0.7 + r * 0.5, 0.5]);
    g.at(x, 0, 0, 0, 1, (g) => naga(g, Q, r, head, { heads, skin, colour, trim }));
    g.ink(body, undefined, { age: 0.5 }).box(x, -0.5, 0.5, r * 2.6, 0.5 + wall * 0.62, r * 3 + 0.6);
  });
  g.pop();
  return { l: d, h: y };
}
/** a bell of bronze that hangs, its top at 0, 0, 0; h high */
export function bell(g, h, o = {}) {
  g.ink('bronze', undefined, { age: 0.4, glow: 0.4, ...o })
    .push()
    .move(0, -h, 0)
    .size(h);
  g.round([[0.33, 0.03], [0.36, 0], [0.372, 0.02], [0.365, 0.06], [0.335, 0.1], [0.315, 0.19], [0.3, 0.3], [0.288, 0.45], [0.275, 0.6], [0.255, 0.74], [0.215, 0.84], [0.15, 0.895], [0.06, 0.915]], 18); // prettier-ignore
  if (!g.shows(0.02)) return g.round([[0.05, 0.9], [0.05, 1]], 6).pop(); // prettier-ignore
  // cast bands, the bosses where it is struck, and the loop it hangs by
  for (const [y, r] of [[0.115, 0.334], [0.145, 0.328], [0.63, 0.274], [0.665, 0.269]]) g.round([[r - 0.004, y - 0.009], [r + 0.008, y], [r - 0.004, y + 0.009]], 18); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2, c = cos(a), q = sin(a); // prettier-ignore
    g.ball(c * 0.325, 0.215, q * 0.325, 0.034, 0.034, 0.034, 8);
    if (g.close) for (let j = 0; j < 8; j++) { const b = (j * PI) / 4, u = cos(b) * 0.05, v = sin(b) * 0.05; g.ball(c * 0.313 - q * u, 0.215 + v, q * 0.313 + c * u, 0.015, 0.015, 0.015, 4); } // prettier-ignore
    g.tube([[c * 0.306, 0.27, q * 0.306, 0.008], [c * 0.289, 0.45, q * 0.289, 0.008], [c * 0.276, 0.62, q * 0.276, 0.008]], 4); // prettier-ignore
  }
  g.tube([[-0.06, 0.9, 0, 0.026], [-0.062, 0.965, 0, 0.026], [0, 1.01, 0, 0.026], [0.062, 0.965, 0, 0.026], [0.06, 0.9, 0, 0.026]], 6, { smooth: 2 }); // prettier-ignore
  return g.pop();
}
/** a frame with a row of bells to strike on the way round */
export function bells(g, n = 5, { gap = 0.9, h = 1.9 } = {}) {
  const l = n * gap;
  g.ink('teak', 0x7a2a1c, { age: 0.3 }).both((g) => g.box(l / 2 + 0.15, 0, 0, 0.14, h, 0.14));
  g.box(0, h - 0.12, 0, l + 0.7, 0.16, 0.16, { under: true });
  for (let i = 0; i < n; i++) g.at((i - (n - 1) / 2) * gap, h - 0.2, 0, 0, 1, (g) => bell(g, 0.62));
  return g;
}
/** the great drum on its trestle, d: its width */
export function drum(g, d = 1) {
  g.push().move(0, d * 1.1, 0);
  g.turn(90).push().roll(90).ink('lacquer', 0x8a1c14, { age: 0.3 }).round([[d * 0.46, -d * 0.65], [d * 0.55, -d * 0.3], [d * 0.57, 0], [d * 0.55, d * 0.3], [d * 0.46, d * 0.65]], 22); // prettier-ignore
  if (g.shows(0.05)) g.ink('gold').round([[d * 0.572, -d * 0.03], [d * 0.584, 0], [d * 0.572, d * 0.03]], 22); // prettier-ignore
  for (const e of [-1, 1]) {
    const ring = (P) => g.round(e > 0 ? P.map(([r, y]) => [r * d, y * d]) : P.map(([r, y]) => [r * d, -y * d]).reverse(), 22);
    // hide drawn over the rim and held by a row of pegs; in the middle the dark paste that tunes it
    g.ink('plain', 0xb99f74, { age: 0.3 });
    ring([[0.507, 0.53], [0.497, 0.56], [0.475, 0.645], [0.455, 0.662], [0.3, 0.664], [0, 0.664]]); // prettier-ignore
    g.ink('plain', 0x2a1c14);
    ring([[0.17, 0.665], [0.16, 0.669], [0, 0.671]]); // prettier-ignore
    if (g.shows(0.03)) {
      g.ink('teak', 0x3a2214);
      for (let i = 0, n = g.close ? 34 : 17; i < n; i++) {
        const a = (i / n) * 2 * PI, c = cos(a), q = sin(a); // prettier-ignore
        g.tube([[c * 0.492 * d, e * 0.585 * d, q * 0.492 * d, 0.011 * d], [c * 0.528 * d, e * 0.578 * d, q * 0.528 * d, 0.009 * d]], 4); // prettier-ignore
      }
    }
  }
  g.pop();
  g.pop();
  return g.ink('teak', 0x5a3418, { q: 1 }).both((g) => g.beam([d * 0.4, 0, d * 0.45], [d * 0.4, d * 0.75, d * 0.2], 0.1).beam([d * 0.4, 0, -d * 0.45], [d * 0.4, d * 0.75, -d * 0.2], 0.1).beam([d * 0.4, d * 0.5, -d * 0.4], [d * 0.4, d * 0.5, d * 0.4], 0.1)); // prettier-ignore
}
/** the tower for bell and drum: posts, two floors, a crossed or pyramid roof */
export function belfry(g, w = 3, h = 9, { style = 'central', walls = true } = {}) {
  g.ink('wash', undefined, { age: 0.4 }).courses(square(w * 1.25), lotus(h * 0.07, 0.12));
  const y = h * 0.07, f = h * 0.36, e = h * 0.64; // prettier-ignore
  if (walls) g.ink('wash', undefined, { age: 0.4 }).push().move(0, y, 0).courses(square(w * 0.94), [[0, 0], [0, f - 0.3], [0.2, f - 0.1], [0.2, f]]).pop(); // prettier-ignore
  else g.each([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [(a * w) / 2.2, y, (b * w) / 2.2]), (g) => column(g, 0.14, f, { mat: 'teak', lotus: false })); // prettier-ignore
  g.ink('teak', 0x6a3a1e, { age: 0.3 }).box(0, y + f, 0, w * 1.2, 0.14, w * 1.2, { under: true });
  g.each([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [(a * w) / 2.3, y + f + 0.14, (b * w) / 2.3]), (g) => column(g, 0.11, e - y - f, { mat: 'lacquer', colour: 0x7a1c14, lotus: false })); // prettier-ignore
  if (g.fine) for (let i = 0; i < 4; i++) g.at(0, y + f + 0.14, 0, i * 90, 1, (g) => (g.box(0, 0.55, w * 0.57, w * 1.1, 0.07, 0.07, { under: true }), [...Array(9)].forEach((_, k) => g.box((k / 8 - 0.5) * w * 1.08, 0, w * 0.57, 0.05, 0.55, 0.05)))); // prettier-ignore
  g.at(0, e - 0.1, 0, 0, 1, (g) => bell(g, h * 0.13));
  g.push().turn(90);
  pyramid(g, w * 1.75, w * 1.75, e, h * 0.13, w * 0.85, w * 0.85, { style, h: undefined });
  roof(g, { style, w: w * 1.05, l: w * 1.35, y: e + h * 0.14, h: h * 0.2, laps: 1, front: 0, back: 0 });
  return g.pop();
}
/** a paper lantern of the north that hangs from 0, 0, 0; d: width */
export function lantern(g, d = 0.4, colour = 0xf0d8a0) {
  const R = d / 2;
  g.push().solid(false).ink('lamp', colour, { glow: 0.6 });
  const belly = [[0.55, 0.35], [0.8, 0.45], [0.96, 0.62], [1, 0.85], [0.96, 1.08], [0.8, 1.25], [0.55, 1.35]].filter((_, i) => g.fine || i % 2 === 0).map(([r, y]) => [R * r, -d * y]).reverse(); // prettier-ignore
  if (g.close)
    g.round(belly, 24); // close by the paper is a curve, further off a few flat sides will do
  else g.loft(belly, polygon(1, g.sides(9, 6)));
  // hoops of gilt paper hold it above and below, and it hangs on a cord
  if (g.shows(d * 0.12)) {
    g.ink('gold', undefined, { glow: 0.5 });
    for (const y of [-0.35, -1.35]) g.round([[R * 0.57, d * (y - 0.045)], [R * 0.62, d * (y - 0.03)], [R * 0.62, d * (y + 0.03)], [R * 0.57, d * (y + 0.045)]], g.close ? 24 : g.sides(9, 6)); // prettier-ignore
    g.tube([[0, -d * 0.33, 0, d * 0.012], [0, 0, 0, d * 0.012]], 4); // prettier-ignore
  }
  g.ink('cloth', colour, { p: 0.1 });
  if (g.shows(d * 0.3)) for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90 + 45, 1, (g) => g.quad([-d * 0.1, -d * 2.1, R * 0.5], [d * 0.1, -d * 2.1, R * 0.5], [d * 0.1, -d * 1.3, R * 0.5], [-d * 0.1, -d * 1.3, R * 0.5], { p: [0.12, 0.12, 0, 0] })); // prettier-ignore
  return g.pop();
}
/** a tall banner (tung) on a pole that bends: h high, w wide */
export function tung(g, h = 6, w = 0.45, colour = 0xe8b84a) {
  g.push().solid(false).ink('bamboo', undefined, { age: 0.3 }).tube([[0, 0, 0, 0.05], [0, h * 0.6, 0, 0.04], [0, h * 0.92, h * 0.05, 0.03], [0, h, h * 0.14, 0.015]], 5, { smooth: 2 }); // prettier-ignore
  g.ink('cloth', colour);
  const n = g.sides(8, 3), z = h * 0.14, l = h * 0.72; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = h * 0.98 - (l * i) / n, b = h * 0.98 - (l * (i + 1)) / n; // prettier-ignore
    g.quad([-w / 2, b, z], [w / 2, b, z], [w / 2, a, z], [-w / 2, a, z], {
      p: [((i + 1) / n) * 0.7, ((i + 1) / n) * 0.7, (i / n) * 0.7, (i / n) * 0.7],
    });
  }
  return g.pop();
}
/** a flag on a pole: bands: colours from top to bottom with their shares */
export function flag(g, h = 5, w = 1.5, bands = [[0xf0b020, 1]], { pole = true } = {}) {
  g.push().solid(false);
  if (pole)
    g.ink('steel').tube(
      [
        [0, 0, 0, 0.035],
        [0, h, 0, 0.025],
      ],
      6,
    );
  const s = bands.reduce((a, b) => a + b[1], 0), H = w * 0.66, n = g.sides(5, 2); // prettier-ignore
  let y = h - 0.05;
  for (const [c, k] of bands) {
    const e = (H * k) / s;
    g.ink('cloth', c);
    for (let i = 0; i < n; i++) g.quad([0.03 + (w * i) / n, y - e, 0], [0.03 + (w * (i + 1)) / n, y - e, 0], [0.03 + (w * (i + 1)) / n, y, 0], [0.03 + (w * i) / n, y, 0], { p: [i / n, (i + 1) / n, (i + 1) / n, i / n] }); // prettier-ignore
    y -= e;
  }
  return g.pop();
}
/** a street lamp of a temple or a park: post, arm, globe. -> draws only; add P.lamp(x, y + h, z) for its light */
export function lampPost(g, h = 3.2, { style = 'globe', colour = 0x24402e } = {}) {
  g.ink('metal', colour, { age: 0.2 }).round([[0.13, 0], [0.13, 0.12], [0.07, 0.2], [0.045, 0.5], [0.035, h - 0.3], [0.07, h - 0.24], [0.05, h - 0.16]], 8); // prettier-ignore
  g.ink('lamp', 0xffe0b0);
  if (style === 'globe') {
    g.ball(0, h, 0, 0.17, 0.17, 0.17, 16);
    // it sits in a cup of metal, with a small cap on top
    if (g.fine) g.ink('metal', colour, { age: 0.2 }).round([[0.05, h - 0.2], [0.11, h - 0.17], [0.135, h - 0.115], [0.125, h - 0.11]], 14).round([[0.06, h + 0.158], [0.05, h + 0.185], [0.012, h + 0.2], [0, h + 0.23]], 12); // prettier-ignore
  }
  else g.loft([[0.1, h - 0.16], [0.17, h + 0.12]], square(2)).ink('metal', colour).loft([[0.22, h + 0.12], [0.03, h + 0.32], [0, h + 0.42]], square(2)); // prettier-ignore
  return g;
}
/** a large earthen jar */
export const jar = (g, h = 0.9, colour = 0x6a4a30) => g.ink('glaze', colour, { age: 0.4 }).round([[0.3, 0], [0.36, 0.08], [0.52, 0.4], [0.53, 0.6], [0.42, 0.82], [0.3, 0.9], [0.34, 1], [0.3, 1], [0.27, 0.9]].map(([r, y]) => [r * h, y * h]), 16); // prettier-ignore
/** a lotus or a plant in a pot */
export function pot(g, d = 0.7, plant = 0x3f6a30) {
  g.ink('glaze', 0x8a4a2c, { age: 0.3 }).round([[0.36, 0], [0.42, 0.06], [0.5, 0.5], [0.54, 0.56], [0.5, 0.58], [0.46, 0.5]].map(([r, y]) => [r * d, y * d]), 14); // prettier-ignore
  g.solid(false)
    .ink('mud', 0x4a3524, { age: 0.2 })
    .round(
      [
        [d * 0.475, d * 0.51],
        [d * 0.3, d * 0.53],
        [0, d * 0.54],
      ],
      12,
    ) // prettier-ignore
    .ink('bark')
    .tube(
      [
        [0, d * 0.5, 0, d * 0.035],
        [d * 0.02, d * 0.75, 0, d * 0.028],
      ],
      5,
    ) // prettier-ignore
    .ink('leaf', plant)
    .ball(0, d * 1.05, 0, d * 0.44, d * 0.4, d * 0.44, 9)
    .solid(true);
  if (!g.close) return g;
  // twigs that have grown since it was clipped: they break the outline
  g.solid(false).ink('leaf', plant);
  const n = 400, s = d * 0.074; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = sqrt(1 - y * y), a = i * 2.39996, k = 0.97 + 0.07 * abs(sin(i * 7.3)), N = [cos(a) * r, y, sin(a) * r], t = i * 1.7 + sin(i * 3.1); // prettier-ignore
    // each lies half against the ball, its tip out, and turned any way
    const A = [-sin(a), 0, cos(a)], B = [-y * cos(a), r, -y * sin(a)], c = cos(t), e = sin(t), D = [0, 1, 2].map((j) => A[j] * c + B[j] * e), S = [0, 1, 2].map((j) => B[j] * c - A[j] * e), o = 0.35 + 0.5 * abs(sin(i * 5.7)); // prettier-ignore
    const at = (l, w, h) =>
      [0, 1, 2].map(
        (j) => (j === 1 ? d * 1.05 : 0) + N[j] * d * (j === 1 ? 0.4 : 0.44) * k + (D[j] * l + S[j] * w + N[j] * h * o) * s,
      );
    g.quad(at(0, 0, 0), at(0.45, 0.3, 0.45), at(1.05, 0, 0.8), at(0.45, -0.3, 0.45), { E: false, N: [N, N, N, N] });
  }
  return g.solid(true);
}
/** a bench without a back, l long: of 'teak' boards on two trestles, or cast in 'terrazzo' or concrete */
export function bench(g, l = 1.6, mat = 'terrazzo', colour) {
  g.ink(mat, colour, { age: 0.3, q: 1 });
  if (!g.close) return g.box(0, 0.38, 0, l, 0.08, 0.42, { under: true }).both((g) => g.box(l * 0.38, 0, 0, 0.1, 0.38, 0.36)); // prettier-ignore
  if (mat === 'teak') {
    for (let i = 0; i < 4; i++) g.box(0, 0.425, (i - 1.5) * 0.107, l - 0.012 * (i % 2), 0.035, 0.097, { under: true });
    g.both((g) => {
      g.box(l * 0.38, 0.365, 0, 0.07, 0.06, 0.4, { under: true });
      for (const z of [-1, 1]) g.beam([l * 0.38, 0, z * 0.185], [l * 0.38, 0.37, z * 0.135], 0.06, 0.06);
      g.box(l * 0.38, 0.12, 0, 0.032, 0.05, 0.31, { under: true });
    });
    return g.box(0, 0.13, 0, l * 0.76 + 0.1, 0.05, 0.03, { under: true });
  }
  // the seat with a round nose, on two feet drawn in at the waist
  const nose = Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * PI; return [0.18 + 0.04 * cos(a), 0.42 + 0.04 * sin(a)]; }); // prettier-ignore
  g.push().turn(90).plate([...nose, ...nose.map(([x, y]) => [-x, 0.84 - y])], 0, l).pop(); // prettier-ignore
  return g.both((g) => g.push().move(l * 0.38, 0, 0).turn(90).plate([[-0.18, 0], [0.18, 0], [0.18, 0.05], [0.115, 0.1], [0.095, 0.2], [0.115, 0.3], [0.17, 0.38], [-0.17, 0.38], [-0.115, 0.3], [-0.095, 0.2], [-0.115, 0.1], [-0.18, 0.05]], 0, 0.1).pop()); // prettier-ignore
}
// a small roof of two slopes that sag, its ridge along z: w wide, l long, rise high, its eaves at y; for what is no bigger than a doll's house
function tinyRoof(g, w, l, y, rise, field) {
  const n = g.close ? 5 : 3, on = (v) => [(v * w) / 2, y + rise * (1 - v) ** 1.4]; // prettier-ignore
  g.ink('tile', field, { age: 0.15, glow: 0.7 });
  // the picture of a big roof, seven times smaller
  g.both((g) => g.sheet((u, v) => [...on(v), (0.5 - u) * l], 1, n, { thick: 0.014, U: (u, v) => [u * l * 7, (1 - v) * hypot(w / 2, rise) * 7] })); // prettier-ignore
  for (const e of [1, -1])
    g.at(0, 0, 0, e > 0 ? 0 : 180, 1, (g) => {
      const z = l / 2 - 0.012, P = Array.from({ length: n + 1 }, (_, i) => on(i / n)); // prettier-ignore
      g.ink('gable', 0x7a1c16, { glow: 0.6 });
      // the wall of the gable, in strips from the ridge down, on both sides of the middle
      const q = z - 0.02, v = (x, h) => g.v([x, h, q], [0, 0, 1], x * 5, (h - y) * 5); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const [a, b] = [P[i], P[i + 1]], k = [v(-b[0], b[1]), v(b[0], b[1]), v(a[0], a[1]), v(-a[0], a[1])]; // prettier-ignore
        g.face(k[0], k[1], k[2]);
        if (i) g.face(k[0], k[2], k[3]);
      }
      // gilt boards with their flames, the bird at the top and the curls at the feet
      g.ink('gilt', undefined, { glow: 0.8, age: 0.15 });
      g.both((g) => {
        g.tube(P.map(([x, h]) => [x, h + 0.008, z, 0.013]), 4); // prettier-ignore
        const f = P[n]; // prettier-ignore
        g.tube([[f[0] - 0.02, f[1] + 0.005, z, 0.013], [f[0] + 0.03, f[1] + 0.012, z, 0.014], [f[0] + 0.04, f[1] + 0.05, z, 0.008], [f[0] + 0.025, f[1] + 0.085, z, 0]], 4, { smooth: g.close ? 2 : 1 }); // prettier-ignore
        if (g.close)
          for (let i = 1; i < 7; i++) {
            const [x, h] = on(i / 7.5); // prettier-ignore
            g.tube([[x, h + 0.008, z, 0.011], [x + 0.004, h + 0.03, z, 0.009], [x - 0.008, h + 0.055, z, 0]], 3); // prettier-ignore
          }
      });
      g.tube([[0, y + rise - 0.01, z, 0.014], [0, y + rise + 0.05, z + 0.022, 0.013], [0, y + rise + 0.09, z + 0.008, 0.007], [0, y + rise + 0.17, z + 0.02, 0]], 4, { smooth: g.close ? 2 : 1 }); // prettier-ignore
    });
}
// the guardian of a spirit house, 1 high, facing +z: a pointed crown, a robe that flares, a sword in the right hand and a purse in the left
function guardian(g) {
  const gold = (g) => g.ink('gilt', undefined, { glow: 0.8, age: 0 }), body = (rows, sz) => g.round(rows, 14, { sz }); // prettier-ignore
  gold(g);
  body([[0.2, 0], [0.21, 0.02], [0.17, 0.045], [0.18, 0.06], [0, 0.06]], 0.8); // prettier-ignore
  g.both((g) => g.ball(0.06, 0.08, 0.06, 0.035, 0.025, 0.07, 7));
  g.ink('lacquer', 0x8a1c18, { glow: 0.5 });
  body([[0.155, 0.085], [0.15, 0.1], [0.12, 0.24], [0.112, 0.38], [0.098, 0.47]], 0.72); // prettier-ignore
  gold(g);
  body(
    [
      [0.158, 0.08],
      [0.163, 0.095],
      [0.15, 0.115],
    ],
    0.72,
  ); // the hem
  body([[0.098, 0.45], [0.116, 0.465], [0.116, 0.49], [0.1, 0.505], [0.122, 0.6], [0.138, 0.67], [0.11, 0.725], [0.05, 0.75], [0.04, 0.8]], 0.66); // prettier-ignore
  g.tube(
    [
      [0, 0.48, 0.085, 0.028],
      [0, 0.3, 0.1, 0.034],
      [0, 0.13, 0.125, 0.012],
    ],
    6,
    { smooth: 2 },
  );
  g.both((g) => g.tube([[0.03, 0.47, 0.078, 0.02], [0.075, 0.3, 0.1, 0.022], [0.12, 0.19, 0.115, 0]], 5, { smooth: 2 }).tube([[0.1, 0.7, 0, 0.034], [0.17, 0.715, 0, 0.022], [0.215, 0.77, -0.01, 0]], 6, { smooth: 2 })); // prettier-ignore
  body(
    [
      [0.05, 0.728],
      [0.105, 0.715],
      [0.11, 0.7],
      [0.1, 0.69],
    ],
    0.78,
  ); // the collar
  g.tube(
    [
      [-0.13, 0.685, 0, 0.036],
      [-0.19, 0.57, 0.02, 0.029],
      [-0.135, 0.5, 0.115, 0.022],
    ],
    7,
    { smooth: 2 },
  );
  g.tube(
    [
      [0.13, 0.685, 0, 0.036],
      [0.19, 0.57, 0.02, 0.029],
      [0.11, 0.51, 0.12, 0.022],
    ],
    7,
    { smooth: 2 },
  );
  g.ball(-0.13, 0.5, 0.125, 0.026, 0.028, 0.026, 7).ball(0.105, 0.51, 0.13, 0.026, 0.024, 0.026, 7);
  g.tube([[-0.128, 0.42, 0.135, 0.012], [-0.135, 0.55, 0.12, 0.012]], 5).tube([[-0.135, 0.55, 0.12, 0.022], [-0.137, 0.565, 0.118, 0.022]], 6).tube([[-0.137, 0.565, 0.118, 0.011], [-0.16, 0.8, 0.075, 0.014], [-0.175, 0.93, 0.05, 0]], 5); // prettier-ignore
  g.at(0.105, 0, 0.135, 0, 1, (g) =>
    g.round(
      [
        [0, 0.38],
        [0.04, 0.4],
        [0.046, 0.43],
        [0.02, 0.475],
        [0.03, 0.495],
      ],
      8,
    ),
  ); // the purse
  // face, ears and crown
  g.ball(0, 0.845, 0.004, 0.049, 0.062, 0.052, 10).ball(0, 0.838, 0.056, 0.009, 0.016, 0.01, 5);
  g.both((g) => g.tube([[0.05, 0.86, 0, 0.012], [0.056, 0.81, 0, 0.012], [0.05, 0.785, 0, 0]], 4).tube([[0.054, 0.88, 0, 0.012], [0.075, 0.92, -0.005, 0.01], [0.07, 0.96, -0.01, 0]], 4)); // prettier-ignore
  g.round([[0.052, 0.872], [0.062, 0.88], [0.06, 0.9], [0.046, 0.908], [0.05, 0.922], [0.034, 0.935], [0.036, 0.948], [0.02, 0.962], [0.022, 0.972], [0.01, 0.99], [0, 1.09]], 10); // prettier-ignore
}
// a little elephant of glazed clay, 1 long, facing +z
function clayElephant(g, colour) {
  g.ink('glaze', colour).ball(0, 0.5, -0.1, 0.23, 0.24, 0.36, 10).ball(0, 0.68, 0.3, 0.16, 0.18, 0.17, 9);
  g.both((g) => {
    for (const z of [-0.3, 0.1])
      g.at(0.12, 0, z, 0, 1, (g) =>
        g.round(
          [
            [0.085, 0],
            [0.075, 0.1],
            [0.09, 0.4],
          ],
          7,
        ),
      );
    g.ball(0.18, 0.66, 0.2, 0.035, 0.16, 0.11, 7);
  });
  g.tube(
    [
      [0, 0.66, 0.42, 0.075],
      [0, 0.45, 0.52, 0.055],
      [0, 0.25, 0.53, 0.04],
      [0, 0.18, 0.62, 0.03],
    ],
    6,
    { smooth: 2 },
  );
  g.ink('plain', 0xf0e8d4).both((g) =>
    g.tube(
      [
        [0.08, 0.56, 0.42, 0.022],
        [0.1, 0.48, 0.56, 0],
      ],
      4,
    ),
  );
  g.ink('cloth', 0xb01c28).ball(0, 0.55, -0.1, 0.236, 0.2, 0.2, 9);
}
/** A spirit house on its post, h high to the floor of its little palace and as much again to the tip as half of that: in the corner of nearly every yard.
 *  It looks to +z. field: colour of its tiles, wall: of its walls; gifts: what people have set down before it */
export function spiritHouse(g, h = 2.1, { field = 0xc4551f, wall = 0xf0e6d2, gifts = true } = {}) {
  const y = h * 0.56, white = (g) => g.ink('wash', undefined, { age: 0.2 }), gilt = (g) => g.ink('gilt', undefined, { glow: 0.8, age: g.close ? 0 : 0.15 }); // prettier-ignore
  // foot, post and capital
  white(g).courses(square(0.52), [[0, 0], [0, 0.07], [-0.05, 0.1], [-0.05, 0.16], [-0.14, 0.22], [-0.15, 0.26]]); // prettier-ignore
  g.round([[0.085, 0.24], [0.068, y * 0.55], [0.07, y - 0.2]], 12); // prettier-ignore
  if (!g.fine) {
    white(g).box(0, y - 0.06, 0, 0.92, 0.06, 0.92);
    gilt(g).box(0, y, -0.04, 0.4, 0.4, 0.4);
    return g.ink('tile', field).box(0, y + 0.4, -0.04, 0.62, 0.36, 0.56, { top: [0.05, 0.9] });
  }
  gilt(g).round([[0.07, y - 0.21], [0.09, y - 0.19], [0.08, y - 0.17]], 12); // prettier-ignore
  white(g).round([[0.08, y - 0.17], [0.13, y - 0.12], [0.22, y - 0.06]], 12); // prettier-ignore
  if (g.close)
    g.box(0, y - 0.06, 0, 0.82, 0.03, 0.82, { under: true }).courses(square(0.92), [[-0.055, y - 0.052], [-0.05, y - 0.045], [-0.012, y - 0.038], [0, y - 0.032], [0, y - 0.012], [-0.008, y - 0.004], [-0.02, y]], { lid: true }); // prettier-ignore
  else g.box(0, y - 0.06, 0, 0.92, 0.06, 0.92, { under: true });
  // scarves tied round the post
  g.solid(false);
  [0xe2447a, 0xf0c020, 0x2f8a4a].forEach((c, i) => {
    const s = y * 0.62 + i * 0.045;
    g.ink('cloth', c).round([[0.074, s], [0.083, s + 0.02], [0.074, s + 0.04]], 9).quad([-0.03, s - 0.16 - 0.02 * i, 0.088], [0.012, s - 0.17, 0.09], [0.014, s + 0.02, 0.084], [-0.014, s + 0.02, 0.084], { p: [0.15, 0.15, 0, 0] }); // prettier-ignore
  });
  // a railing with a gap in front
  gilt(g);
  const R = 0.42, rail = (a, b) => g.beam([a[0], y + 0.1, a[1]], [b[0], y + 0.1, b[1]], 0.014).beam([a[0], y + 0.045, a[1]], [b[0], y + 0.045, b[1]], 0.01); // prettier-ignore
  g.both((g) => {
    rail([R, R], [R, -R]);
    rail([0.17, R], [R, R]);
    rail([0, -R], [R, -R]);
    if (g.close) {
      // turned posts with a lotus bud, and thin balusters between them
      const turned = (x, z) => g.at(x, y, z, 0, 1, (g) => g.round([[0.021, 0], [0.021, 0.018], [0.012, 0.028], [0.017, 0.065], [0.011, 0.105], [0.019, 0.114], [0.019, 0.13], [0.01, 0.138], [0.019, 0.154], [0.013, 0.176], [0, 0.198]], 9)); // prettier-ignore
      const thin = (x, z) => g.at(x, y, z, 0, 1, (g) => g.round([[0.006, 0], [0.004, 0.018], [0.0085, 0.045], [0.004, 0.1]], 5));
      for (const [x, z] of [[R, R], [R, 0], [R, -R], [0.17, R]]) turned(x, z); // prettier-ignore
      for (let i = 1; i < 12; i++) if (i !== 6) thin(R, R * (1 - i / 6));
      for (let i = 1; i < 6; i++) (i < 4 && thin(0.17 + (R - 0.17) * (i / 4), R), thin((R * (i - 0.5)) / 5.5, -R));
    } else for (const [x, z] of [[R, R], [R, 0], [R, -R], [0.17, R]]) g.box(x, y, z, 0.028, 0.13, 0.028).box(x, y + 0.13, z, 0.034, 0.045, 0.034, { top: 0.05 }); // prettier-ignore
  });
  // the palace: a base in steps, a room open to the front, pillars, two roofs one over the other and a spire
  g.push().move(0, y, -0.06);
  g.courses(square(0.54), [[0, 0], [0, 0.03], [-0.03, 0.05], [-0.03, 0.075], [0, 0.09], [0, 0.11]]); // prettier-ignore
  g.ink('paint', wall, { age: 0.1, glow: 0.6 }).box(0, 0.11, -0.13, 0.36, 0.27, 0.02).both((g) => g.box(0.17, 0.11, 0, 0.02, 0.27, 0.26).box(0.125, 0.11, 0.13, 0.11, 0.27, 0.02)).box(0, 0.33, 0.13, 0.14, 0.05, 0.02, { under: true }); // prettier-ignore
  g.ink('lacquer', 0x7a1a14).box(0, 0.11, 0, 0.33, 0.006, 0.25).box(0, 0.374, 0, 0.5, 0.01, 0.46, { under: true });
  gilt(g).both((g) => {
    for (const z of [0.2, 0.13, -0.13, -0.2]) g.box(0.215, 0.11, z, 0.026, 0.265, 0.026);
    g.box(0.078, 0.11, 0.145, 0.018, 0.225, 0.014);
    if (!g.close) return void g.box(0.182, 0.17, 0, 0.006, 0.13, 0.1); // a blind window
    for (const z of [-0.054, 0.054]) g.box(0.184, 0.165, z, 0.012, 0.13, 0.011);
    g.box(0.186, 0.155, 0, 0.018, 0.011, 0.136).tube([[0.186, 0.294, -0.068, 0.006], [0.186, 0.312, -0.03, 0.008], [0.186, 0.352, 0, 0.004], [0.186, 0.312, 0.03, 0.008], [0.186, 0.294, 0.068, 0.006]], 5); // prettier-ignore
    g.box(0.185, 0.29, 0, 0.012, 0.012, 0.12).box(0.1835, 0.166, 0, 0.007, 0.124, 0.004);
    g.ink('lacquer', 0x7a1a14, { glow: 0.5 }).box(0.182, 0.166, 0, 0.005, 0.124, 0.098);
    gilt(g);
    for (const z of [-0.026, 0.026]) g.box(0.185, 0.182, z, 0.003, 0.034, 0.028).box(0.185, 0.228, z, 0.003, 0.05, 0.028);
  });
  g.tube([[-0.09, 0.335, 0.147, 0.01], [0, 0.4, 0.15, 0.012], [0.09, 0.335, 0.147, 0.01]], 4); // prettier-ignore
  // its guardian, standing in the shade
  if (g.close) g.at(0, 0.117, 0.02, 0, 0.19, guardian);
  else g.round([[0.03, 0.115], [0.034, 0.13], [0.022, 0.19], [0.03, 0.225], [0.012, 0.245]], 8).ball(0, 0.262, -0.02, 0.016, 0.02, 0.016, 6); // prettier-ignore
  tinyRoof(g, 0.64, 0.56, 0.38, 0.2, field);
  tinyRoof(g, 0.44, 0.36, 0.49, 0.22, field);
  gilt(g).courses(square(0.1), [[0, 0.68], [0, 0.72], [-0.015, 0.74], [-0.015, 0.76]]).round([[0.04, 0.76], [0.042, 0.785], [0.026, 0.82], [0.03, 0.83], [0.02, 0.85], [0.022, 0.858], [0.013, 0.88], [0.005, 0.98], [0, 1.04]], 9); // prettier-ignore
  g.pop();
  if (gifts && g.close) {
    // a garland, sticks of incense in their bowl, two candles, and a red drink with its straw
    // the garland hangs from post to post: jasmine buds close together, marigolds between them, a rose and a tassel at each end
    const hang = (t) => [(t * 2 - 1) * 0.165, y + 0.118 - (1 - (t * 2 - 1) ** 2) * 0.085, R + 0.024];
    for (let i = 0; i <= 44; i++) {
      const gold = i % 11 === 5, k = gold ? 0.0125 : 0.0078 + 0.0012 * (i % 3), [a, b, c] = hang(i / 44); // prettier-ignore
      g.ink('plain', gold ? 0xe8880a : 0xf4f1e4).ball(a, b, c + 0.0015 * ((i % 4) - 1.5), k, k * 0.9, k, gold ? 7 : 5);
    }
    g.both((g) => g.at(0.165, y + 0.112, R + 0.026, 0, 1, (g) => {
      g.ink('plain', 0xb0142c).ball(0, -0.004, 0, 0.0135, 0.012, 0.0135, 7).ink('plain', 0xf4f1e4);
      for (const x of [-0.008, 0, 0.008]) g.tube([[x * 0.4, -0.012, 0, 0.0032], [x, -0.05 - 40 * x * x, 0.003, 0.0042]], 4).ink('plain', 0xb0142c).ball(x, -0.055 - 40 * x * x, 0.003, 0.0052, 0.007, 0.0052, 5).ink('plain', 0xf4f1e4); // prettier-ignore
    })); // prettier-ignore
    g.at(0.335, y, 0.12, -14, 0.105, (g) => clayElephant(g, 0xe6e2d6)).at(-0.34, y, 0.1, 10, 0.105, (g) => clayElephant(g, 0x3a6a8c)); // prettier-ignore
    const at = (x, z, f) => g.at(x, y, z, 0, 1, f);
    at(0, 0.3, (g) => {
      g.ink('glaze', 0x2a5a9a).round([[0.026, 0], [0.042, 0.045], [0.036, 0.045], [0.03, 0.036], [0, 0.036]], 9).ink('plain', 0x8a2a20); // prettier-ignore
      for (const x of [-0.4, 0.05, 0.45]) g.tube([[x * 0.03, 0.03, 0, 0.0016], [x * 0.07, 0.17, 0.01, 0.0016]], 3); // prettier-ignore
    });
    g.both((g) => g.at(0.09, y, 0.31, 0, 1, (g) => g.ink('gilt').round([[0.018, 0], [0.008, 0.012], [0.012, 0.03]], 7).ink('plain', 0xf2e2b0).round([[0.006, 0.03], [0.006, 0.09], [0, 0.092]], 6))); // prettier-ignore
    at(0.2, 0.33, (g) => g.ink('glaze', 0xb01420).round([[0.018, 0], [0.021, 0.075], [0.012, 0.1], [0.012, 0.12], [0, 0.12]], 8).ink('plain', 0xf4f0e8).tube([[0, 0.06, 0, 0.0025], [0.012, 0.17, 0, 0.0025]], 4)); // prettier-ignore
    at(-0.2, 0.33, (g) => g.ink('glaze', 0xf0ede4).round([[0.02, 0], [0.045, 0.012], [0.043, 0.014], [0, 0.008]], 9).ink('plain', 0xd8762a).ball(0.012, 0.024, 0, 0.018).ball(-0.016, 0.023, 0.008, 0.016)); // prettier-ignore
  }
  return g.solid(true);
}
/** A library of scriptures (ho trai): a small hall of wood, gilded, high on a base of masonry; windows below are only painted on. w, l: of the hall; h: height of the base */
export function library(
  g,
  { style = 'lanna', w = 4.2, l = 6.2, h = 3.4, skin = ['stencil', 0x5a1410, { age: 0.25, glow: 0.8 }] } = {},
) {
  g.ink('wash', undefined, { age: 0.45, glow: 0.7 });
  g.courses(square(w * 1.5, l * 1.32), lotus(h * 0.3, 0.16));
  g.push().move(0, h * 0.3, 0).courses(square(w * 1.32, l * 1.22), [[0, 0], [0, h * 0.58], [0.12, h * 0.62], [0.12, h * 0.68], [0.02, h * 0.7]]).pop(); // prettier-ignore
  if (g.fine) for (const s of [90, 270]) for (const x of [-0.3, 0, 0.3]) g.at(0, h * 0.3, 0, s, 1, (g) => g.at(x * l * 1.22, h * 0.13, w * 0.66, 0, 1, (g) => g.ink('stucco', undefined, { age: 0.4, glow: 0.8 }).plate([[-0.34, 0], [0.34, 0], [0.34, h * 0.26], [0, h * 0.38], [-0.34, h * 0.26]], 0, 0.07))); // prettier-ignore
  g.at(0, h, 0, 0, 1, (g) => hall(g, { style, w, l, floor: 0.25, wall: 2.1, bays: 4, porch: [1, 0], aisles: 0, front: 1, steps: 0, walls: skin, inner: skin, base: 'stencil', windows: { w: 0.55, h: 1, y: 0.5 }, doors: { w: 0.9, h: 1.6 }, columns: { r: 0.11, mat: 'stencil' } })); // prettier-ignore
  // a stair as steep as a ladder
  const n = round(h / 0.24), z = (l * 1.22) / 2; // prettier-ignore
  g.ink('wash', undefined, { age: 0.45 });
  for (let i = 0; i < n; i++) g.box(0, 0, z + (n - i) * 0.11, 1, (h * (i + 1)) / n, (n - i) * 0.22, { no: 'z' });
  return g;
}
/** the props of carved and painted wood that people lean against a holy tree: n of them round it, r metres away */
export function props(g, n = 14, r = 2.6, h = 3) {
  const C = [0xc8402a, 0xe0a030, 0x3a7a4a, 0xd8d0b8, 0x2a5a8a, 0xb86a3a];
  g.push().solid(false);
  for (let i = 0; i < n; i++)
    g.at(0, 0, 0, (i * 360) / n + ((i * 37) % 11), 1, (g) => {
      const a = h * (0.8 + 0.1 * ((i * 5) % 4)), R = r * (0.9 + 0.05 * ((i * 3) % 5)); // prettier-ignore
      g.ink('plain', C[i % 6], { age: 0.4 }).beam([0, 0, R], [0, a, R * 0.32], 0.09);
      if (g.fine)
        g.beam([-0.16, a * 1.06, R * 0.3], [0, a * 0.93, R * 0.34], 0.07).beam(
          [0.16, a * 1.06, R * 0.3],
          [0, a * 0.93, R * 0.34],
          0.07,
        );
    });
  return g.pop();
}
/** a well with a kerb, a frame of wood and a bucket */
export function well(g, r = 0.7) {
  g.ink('brick', undefined, { p: 0.3, q: 0.3, age: 0.5 }).round([[r * 1.2, 0], [r * 1.2, 0.8], [r * 1.24, 0.82], [r * 1.24, 0.9], [r, 0.9], [r, 0.1]], 18); // prettier-ignore
  g.ink('room').round([[r, 0.12], [0, 0.12]], 14); // prettier-ignore
  g.ink('teak', undefined, { age: 0.7 })
    .both((g) => g.box(r * 1.35, 0, 0, 0.12, 2.1, 0.12))
    .box(0, 2.05, 0, r * 3.2, 0.12, 0.12, { under: true });
  g.push().turn(90);
  roof(g, { style: 'plain', mat: 'shingle', field: 0x70604e, gable: null, w: 1.6, l: r * 3.8, y: 2.1, h: 0.5 });
  g.pop();
  return g.ink('metal', 0x6a7074, { age: 0.6 }).round([[0.12, 1.1], [0.16, 1.4], [0.14, 1.4]], 9).ink('rope').tube([[0, 1.4, 0, 0.012], [0, 2.05, 0, 0.012]], 4); // prettier-ignore
}
