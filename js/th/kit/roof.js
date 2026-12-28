// Roofs of halls. The ridge runs along z, the front gable looks at +z; all heights are over the 0 of the frame in use.
//   roof(g, { w, l, y, h, style, laps, front, back, ... })   a whole roof in the manner of a region, see STYLE and README.md
//   chofa, hanghong, bargeboard, pediment, pyramid, gableEnd   its parts, for roofs of your own
import { EDGE } from './mats.js';
import { mix } from './mesh.js';
import { tendrils } from './scroll.js';
const { hypot, max, min, round, sin, cos, PI, abs } = Math;
// the four manners. cross-section as shares of the half width and of the rise, from the ridge down: [out, up, out, up] for each lap
const LAPS = {
  1: [[0, 1, 1, 0]],
  2: [[0, 1, 0.6, 0.36], [0.55, 0.31, 1, 0]],
  3: [[0, 1, 0.45, 0.47], [0.41, 0.42, 0.74, 0.17], [0.7, 0.13, 1, 0]],
  4: [[0, 1, 0.36, 0.55], [0.33, 0.51, 0.58, 0.3], [0.55, 0.265, 0.8, 0.12], [0.77, 0.09, 1, 0]],
}; // prettier-ignore
export const STYLE = {
  // steep and tall, glazed tiles with a border of another colour, gilded boards with a comb of flames, a chofa on every peak
  central: { mat: 'tile', field: 0xc65a1e, border: 'green', bw: 0.55, laps: 3, front: 2, back: 2, drop: 0.075, run: 0.1, thin: 0.015, board: 'gold', comb: 1, chofa: 'garuda', gable: 'gable', ground: 0x6e1a16, age: 0.15 }, // prettier-ignore
  // low and wide, eaves near the ground, narrow porches in front, plain tiles or shingles
  lanna: { mat: 'shingle', field: 0x94694a, border: 'none', bw: 0, laps: 2, front: 2, back: 1, drop: 0.085, run: 0.15, thin: 0.12, board: 'mosaic', comb: 0.55, chofa: 'bird', gable: 'kanok', ground: 0x5a1c12, age: 0.55 }, // prettier-ignore
  // small, very steep above, a broad wing below
  isan: { mat: 'shingle', field: 0x70604e, border: 'none', bw: 0, laps: 2, front: 1, back: 1, drop: 0.09, run: 0.17, thin: 0.02, board: 'teak', comb: 0.4, chofa: 'plain', gable: 'carving', ground: 0x5e3a22, age: 0.6 }, // prettier-ignore
  south: { mat: 'tile', field: 0xb14a2a, border: 'green', bw: 0.4, laps: 2, front: 1, back: 1, drop: 0.07, run: 0.12, thin: 0.02, board: 'stucco', comb: 0.8, chofa: 'garuda', gable: 'stucco', ground: 0x2c4a78, age: 0.35 }, // prettier-ignore
  // houses, markets, sheds
  plain: { mat: 'iron', field: 0xa8a49a, border: 'none', bw: 0, laps: 1, front: 0, back: 0, drop: 0, run: 0, thin: 0, board: 'teak', comb: 0, chofa: null, gable: 'teak', ground: 0x7a5636, age: 0.5 }, // prettier-ignore
};
// a slope hangs a little between its edges
const hang = (t, k, s = 0.1) => {
  const [a, b, c, d] = t, l = hypot(c - a, d - b), e = s * l * k * (1 - k); // prettier-ignore
  return [a + (c - a) * k - (e * (b - d)) / l, b + (d - b) * k - (e * (c - a)) / l];
};
const ink = (g, kind, o = {}) => {
  if (kind === 'gold') return g.ink('gold', undefined, { ...o, age: o.age ?? 0.15 });
  if (kind === 'mosaic') return g.ink('mosaic', o.colour ?? 0x2c6a4a, o);
  if (kind === 'stucco') return g.ink('stucco', o.colour, o);
  return g.ink(kind, o.colour, o);
};
/** The bird-like finial of a gable: slender, bends forward and up. It stands at 0, 0, 0 and leans to +z. kind: garuda, bird, naga, plain */
export function chofa(g, h, kind = 'garuda', mat = 'gold', o = {}) {
  ink(g, mat, { glow: 0.8, ...o });
  if (!g.shows(h * 0.15)) return g.tri([-h * 0.06, 0, 0], [h * 0.06, 0, 0], [0, h, h * 0.16], { E: false }).tri([h * 0.06, 0, 0], [-h * 0.06, 0, 0], [0, h, h * 0.16], { E: false }); // prettier-ignore
  const P = {
    // heel, breast, neck, beak that points forward, and the long tip
    garuda: [[0, -0.05, -0.16, 0.06], [0, 0.06, 0.02, 0.075], [0, 0.17, 0.13, 0.078], [0, 0.29, 0.17, 0.06], [0, 0.42, 0.12, 0.042], [0, 0.62, 0.06, 0.026], [0, 0.82, 0.07, 0.016], [0, 1, 0.13, 0]],
    bird: [[0, -0.05, -0.1, 0.05], [0, 0.1, 0.04, 0.062], [0, 0.24, 0.14, 0.05], [0, 0.4, 0.15, 0.034], [0, 0.62, 0.1, 0.022], [0, 0.82, 0.11, 0.013], [0, 1, 0.18, 0]],
    naga: [[0, -0.05, -0.14, 0.07], [0, 0.08, 0.06, 0.09], [0, 0.24, 0.2, 0.085], [0, 0.4, 0.18, 0.09], [0, 0.52, 0.1, 0.07], [0, 0.72, 0.14, 0.035], [0, 0.9, 0.26, 0]],
    plain: [[0, -0.05, -0.06, 0.05], [0, 0.2, 0.05, 0.05], [0, 0.5, 0.1, 0.035], [0, 0.8, 0.1, 0.02], [0, 1, 0.16, 0]],
  }[kind].map((p) => p.map((q) => q * h)); // prettier-ignore
  g.tube(P, 6, { smooth: g.close && h * g.scale > 1.1 ? 3 : 2, flat: 0.62, up: [0, 0, 1] });
  if (g.shows(h * 0.05)) {
    if (kind === 'garuda')
      g.tube(
        [
          [0, 0.25, 0.2, 0.05],
          [0, 0.29, 0.29, 0.026],
          [0, 0.27, 0.36, 0],
        ].map((p) => p.map((q) => q * h)),
        5,
        { flat: 0.6 },
      ); // the beak
    if (kind === 'naga') g.tube([[0, 0.42, 0.2, 0.05], [0, 0.4, 0.32, 0.035], [0, 0.45, 0.4, 0]].map((p) => p.map((q) => q * h)), 5); // prettier-ignore
    // small leaf behind the neck
    if (kind !== 'plain') g.tube([[0, 0.3, 0.1, 0.03], [0, 0.42, 0.0, 0.02], [0, 0.55, -0.05, 0]].map((p) => p.map((q) => q * h)), 4, { flat: 0.5 }); // prettier-ignore
  }
  return g;
}
/** the end of a bargeboard: a naga's or a swan's head that curls up. It starts at 0, 0, 0 and runs out along +x */
export function hanghong(g, s, heads = 1, mat = 'gold', o = {}) {
  ink(g, mat, { glow: 0.7, ...o });
  if (!g.shows(s * 0.35)) return g;
  const one = (k, lean) => g.at(0, 0, lean * s * 0.16, 0, k, (g) => {
    g.tube([[-0.25, 0.02, 0, 0.13], [0.12, -0.03, 0, 0.16], [0.42, 0.16, 0, 0.16], [0.5, 0.46, 0, 0.13], [0.38, 0.74, 0, 0.12], [0.44, 0.94, 0, 0.08], [0.62, 1.2, 0, 0.03], [0.6, 1.45, 0, 0]].map((p) => p.map((q) => q * s)), 5, { smooth: g.close && s * g.scale > 0.9 ? 2 : 1, flat: 0.6 });
    if (g.shows(s * 0.12)) g.tube([[0.42, 0.78, 0, 0.09], [0.64, 0.74, 0, 0.055], [0.78, 0.82, 0, 0]].map((p) => p.map((q) => q * s)), 5, { flat: 0.7 }); // the snout
  }); // prettier-ignore
  one(1, 0);
  if (heads > 1 && g.fine) for (const k of [-1, 1]) one(0.78, k);
  return g;
}
/** Board along one slope of a gable, on the +x side, facing +z at the frame's z = 0: t = [x upper, y upper, x lower, y lower]. w: its height; comb: length of its flames against w;
 *  glass: colour of the mosaic between its gilded rims */
export function bargeboard(
  g,
  t,
  w,
  { mat = 'gold', comb = 1, end = true, heads = 1, sag = 0.1, glass = mat === 'gold' ? 0x1f5f48 : 0, o = {} } = {},
) {
  const n = g.sides(4, 1), P = Array.from({ length: n + 1 }, (_, i) => hang(t, i / n, sag)), d = w * 0.42, len = hypot(t[2] - t[0], t[3] - t[1]); // prettier-ignore
  ink(g, mat, { glow: 0.7, ...o });
  let run = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    const lo = -w * 0.45, hi = w * 0.55; // prettier-ignore
    // near by: a rim below and above, rounded off, and a sunken field of glass between them
    const F = g.close && w > 0.15 ? [[-0.45, 0], [-0.42, 0.09], [-0.27, 0.09], [-0.23, 0], [0.31, 0], [0.35, 0.09], [0.51, 0.09], [0.55, 0]] : glass && g.fine ? [[-0.45, 0], [-0.25, 0], [0.33, 0], [0.55, 0]] : [[-0.45, 0], [0.55, 0]]; // prettier-ignore
    for (let k = 0; k + 1 < F.length; k++) {
      const [[y0, z0], [y1, z1]] = [F[k], F[k + 1]].map(([y, z]) => [y * w, d + z * w]), field = glass && k * 2 + 2 === F.length && F.length > 2; // prettier-ignore
      if (field) g.push().ink('mosaic', glass, { glow: 0.5, ...o });
      g.quad([a[0], a[1] + y0, z0], [b[0], b[1] + y0, z0], [b[0], b[1] + y1, z1], [a[0], a[1] + y1, z1], { U: [[run, y0 - lo], [run + l, y0 - lo], [run + l, y1 - lo], [run, y1 - lo]], s: [run, len - run - l, 0, 0], E: F.length > 2 ? false : undefined }); // prettier-ignore
      if (field) g.pop();
    }
    if (g.fine) {
      g.quad([a[0], a[1] + hi, d], [b[0], b[1] + hi, d], [b[0], b[1] + hi, -d * 0.3], [a[0], a[1] + hi, -d * 0.3], { E: false });
      g.quad([b[0], b[1] + lo, d], [a[0], a[1] + lo, d], [a[0], a[1] + lo, -d * 0.3], [b[0], b[1] + lo, -d * 0.3], { E: false });
    }
    run += l;
  }
  if (comb && g.shows(w * comb * 0.8)) {
    // leaves of flame that all lean up the slope
    const m = max(3, round(len / (w * 0.85))), h = w * 1.25 * comb, z = d * 0.4; // prettier-ignore
    for (let i = 0; i < m; i++) {
      const a = hang(t, (i + 0.08) / m, sag),
        b = hang(t, (i + 0.98) / m, sag),
        u = [a[0] - b[0], a[1] - b[1]],
        l = hypot(...u),
        e = [u[0] / l, u[1] / l],
        f = [-e[1], e[0]]; // up the slope, and out of it
      const Q = (s, k) => [b[0] + e[0] * s * l + abs(f[0]) * k * h, b[1] + e[1] * s * l + abs(f[1]) * k * h + w * 0.5];
      const out = g.close ? [Q(0, 0), Q(1, 0), Q(1.08, 0.5), Q(1.34, 1.02), Q(0.86, 0.72), Q(0.3, 0.34)] : [Q(0, 0), Q(1, 0), Q(1.3, 1), Q(0.45, 0.46)]; // prettier-ignore
      g.plate(out, z, g.close ? w * 0.16 : 0, { back: true });
    }
  }
  if (end) g.at(t[2], t[3], d * 0.3, 0, 1, (g) => hanghong(g, w * 1.35, heads, mat, o));
  return g;
}
// the lacquer that shows between the carving
const GROUND = { gable: 0x6a1812, kanok: 0x5a1c12 };
/** the wall in a gable: from the ridge down along the laps to the height foot, at the frame's z = 0, facing +z.
 *  art: tendrils that grow out of a wheel instead of the repeated pattern (as a rule for the materials of GROUND); bands: rails of a panelled gable, where there is no art;
 *  behind: most of it is hidden by a lower roof before it: on phones only the small foliage of the ground is drawn, not the carving on it */
export function pediment(
  g,
  T,
  foot,
  { mat = 'gable', colour, glow = 0.8, p, age = 0.2, frame = 'gold', bands = 0, art = mat in GROUND, behind = false } = {},
) {
  const P = [];
  // along the underside of the slopes, which hang a little
  const m = g.sides(3, 1);
  for (const t of T) for (let i = 0; i <= m; i++) P.push([hang(t, i / m)[0], hang(t, i / m)[1] - (g.fine ? 0.09 : 0.02)]);
  if (foot < P[P.length - 1][1] - 0.02) P.push([P[P.length - 1][0], foot]);
  // a foot over the eaves (headroom in a porch): the outline is cut there
  while (P.length > 2 && P[P.length - 2][1] <= foot) P.pop();
  const [u, v] = P.slice(-2);
  if (v[1] < foot && u[1] > v[1]) P[P.length - 1] = mix(u, v, (u[1] - foot) / (u[1] - v[1]));
  const tall = P[0][1] - foot, half = P[P.length - 1][0]; // prettier-ignore
  const grown = art && g.fine && tall > (g.close ? 1 : 1.8) && half > 1; // near by the carving is one composition over small foliage, from afar the pattern will do
  g.push().ink(grown ? 'gable' : mat, colour ?? (grown ? GROUND[mat] : undefined), {
    glow: grown ? glow * 0.4 : glow,
    age,
    p: grown ? 0 : (p ?? max(0, min(1, tall / 9 - 0.25))),
    q: grown ? 0.72 : 0,
  });
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = P[i], [c, d] = P[i + 1]; // prettier-ignore
    if (b - d < 0.02) continue;
    const o = { E: false, U: [[-c, d - foot], [c, d - foot], [a, b - foot], [-a, b - foot]] }; // prettier-ignore
    if (a < 0.02)
      g.tri([-c, d, 0], [c, d, 0], [0, b, 0], { E: false, U: [[-c, d - foot], [c, d - foot], [0, b - foot]] }); // prettier-ignore
    else g.quad([-c, d, 0], [c, d, 0], [a, b, 0], [-a, b, 0], o);
  }
  if (grown && !(behind && g.thrift))
    (g.ink('gilt', undefined, { glow, age }), tendrils(g, P, foot + tall * 0.03, tall * 0.97, g.close && !behind));
  if (frame && g.fine) {
    // posts and rails, as in the panelled gables of the north
    ink(g, frame, { glow, age });
    const at = (y) => { for (let i = 0; i + 1 < P.length; i++) if (y <= P[i][1] && y >= P[i + 1][1]) return mix(P[i], P[i + 1], (P[i][1] - y) / (P[i][1] - P[i + 1][1] || 1))[0]; return half; }; // prettier-ignore
    const s = max(0.07, tall * 0.022);
    g.box(0, foot - s * 0.6, 0.03, max(0.1, at(foot + s * 0.9) - 0.05) * 2, s * 1.5, s, { under: true }); // no wider than the slope is at its upper edge
    for (let k = 1; k <= (grown ? 0 : bands); k++) {
      const y = foot + ((tall * 0.86) / (bands + 1)) * k, a = at(y + s) - 0.05; // prettier-ignore
      g.box(0, y, 0.02, a * 2, s, s * 0.8, { under: true });
      const m = max(1, round((a * 2) / (tall / (bands + 1)) / 0.9));
      for (let i = 1; i < m; i++) {
        const x = -a + (2 * a * i) / m;
        g.box(x, y - (tall * 0.86) / (bands + 1), 0.02, s * 0.8, (tall * 0.86) / (bands + 1), s * 0.7);
      }
    }
  }
  return g.pop();
}
// one lap of the slope on the +x side, from z0 (back) to z1 (front)
function lap(g, t, z0, z1, o, inset = [0, 0]) {
  const n = g.sides(3, 1), len = hypot(t[2] - t[0], t[3] - t[1]); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const [xu, yu] = hang(t, i / n), [xl, yl] = hang(t, (i + 1) / n), up = (len * i) / n, low = (len * (n - 1 - i)) / n,
      nr = (k) => { const a = hang(t, max(0, k - 0.05)), b = hang(t, min(1, k + 0.05)); return [a[1] - b[1], b[0] - a[0], 0]; },
      N = [nr((i + 1) / n), nr((i + 1) / n), nr(i / n), nr(i / n)]; // prettier-ignore
    o.top(g);
    g.quad([xl, yl, z1 + inset[1]], [xl, yl, z0 + inset[0]], [xu, yu, z0], [xu, yu, z1], { N, U: [[-z1, low], [-z0, low], [-z0, low + len / n], [-z1, low + len / n]], s: [0, 0, low, up] }); // prettier-ignore
    if (g.fine && o.soffit) {
      o.soffit(g);
      const e = 0.09;
      g.quad([xl, yl - e, z0], [xl, yl - e, z1], [xu, yu - e, z1], [xu, yu - e, z0], { ao: 0.45, U: [[z0, low], [z1, low], [z1, low + len / n], [z0, low + len / n]] }); // prettier-ignore
    }
  }
}
/** the cross-section of a roof: laps from the ridge down as [x upper, y upper, x lower, y lower] */
export const section = (half, y, rise, laps) =>
  LAPS[laps].map(([a, b, c, d]) => [a * half, y + b * rise, c * half, y + d * rise]);
/** how high the underside of such a cross-section hangs at the distance x from the ridge: for walls that reach up to a roof */
export function under(T, x, thick = 0.1) {
  let y = 1e9;
  for (const t of T)
    for (let i = 0, p = hang(t, 0); i < 12; i++) {
      const q = hang(t, (i + 1) / 12);
      if (x >= p[0] - 1e-6 && x <= q[0] + 1e-6) y = min(y, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1));
      p = q;
    }
  return (y > 1e8 ? T[T.length - 1][3] : y) - thick;
}
/** A whole roof in the manner of a region.
 *  w: width over the eaves, l: length over the gables, y: height of the lowest eaves, h: rise from there to the ridge (default by style)
 *  front, back: how often the ridge steps down on its way out (0..4); runs: [front, back] metres of each step; head: the last gable's wall ends no lower than this; laps: 1..4 down the slope; every value of STYLE may be given as well.
 *  -> { ridge: height, peaks: [[z, y, way]], laps, foot(k): height of the lowest eaves of step k } */
export function roof(g, o) {
  const S = { ...STYLE[o.style || 'central'], ...o }, half = S.w / 2, rise = S.h ?? half * { central: 1.12, lanna: 0.92, isan: 1.05, south: 0.95, plain: 0.55 }[o.style || 'central'],
    T0 = o.section || section(half, S.y, rise, S.laps), drop = S.drop * S.w, run = S.run * S.l, runF = S.runs?.[0] ?? run, runB = S.runs?.[1] ?? run, bw = min(1, S.bw / 1.2), q = (EDGE[S.border] ?? 8) / 255,
    high = max(0.16, S.w * 0.026), bh = S.boardHeight ?? (high > 0.34 ? 0.34 + (high - 0.34) * 0.4 : high) /* carpenters do not make it broader for a wider hall */, F = S.front, B = S.back, z1 = S.l / 2 - F * runF, z0 = -S.l / 2 + B * runB; // prettier-ignore
  const top = (g) => g.ink(S.mat, S.field, { p: S.mat === 'iron' ? 0 : bw, q, age: S.age, glow: 0.12 }),
    soffit =
      S.soffit === null
        ? null
        : (g) => g.ink(S.soffit || 'teak', S.soffitColour ?? (S.style === 'central' ? 0x7a1f14 : 0x5a3a22), { q: 0, age: 0.1 });
  const steps = [[z0, z1, 0, 0]]; // from, to, number of the step, which way
  for (let k = 1; k <= max(F, B); k++) {
    if (k <= F) steps.push([z1 + (k - 1) * runF, z1 + k * runF, k, 1]);
    if (k <= B) steps.push([z0 - k * runB, z0 - (k - 1) * runB, k, -1]);
  }
  const peaks = [],
    shape = (k) =>
      T0.map((t) => [t[0] * (1 - S.thin * k), t[1] - drop * k, t[2] * (1 - S.thin * k), t[3] - drop * k * (S.level ?? 1)]);
  for (const [a, b, k, way] of steps) {
    const T = shape(k),
      over = 0.5 * min(1, way < 0 ? runB : runF),
      A = way > 0 ? a - over : a,
      Z = way < 0 ? b + over : b; // reaches a little under the one above
    g.both((g) => {
      T.forEach((t, i) => {
        lap(g, t, A, Z, { top, soffit });
        if (!g.fine) return;
        // the edge of the eaves: a moulded board under the last tiles, and what closes the gap between two laps
        ink(g, S.eave || (S.style === 'central' || S.style === 'south' ? 'wash' : 'teak'), {
          colour: S.eaveColour,
          age: S.age,
          glow: 0.2,
        });
        const e = max(0.08, S.w * 0.008);
        g.quad([t[2], t[3] - e, Z], [t[2], t[3] - e, A], [t[2], t[3] + 0.015, A], [t[2], t[3] + 0.015, Z], { E: false });
        if (i) {
          const u = T[i - 1], y = u[3] + ((u[2] - t[0]) * (u[1] - u[3])) / (u[2] - u[0]); // prettier-ignore
          g.quad([t[0], t[1] - 0.05, Z], [t[0], t[1] - 0.05, A], [t[0], y, A], [t[0], y, Z], { E: false, ao: 0.6 });
        }
      });
    });
    // ridge
    const r = max(0.09, S.w * 0.011);
    ink(g, S.cap || (S.board === 'gold' ? 'wash' : S.board === 'mosaic' ? 'wash' : S.board === 'stucco' ? 'wash' : S.mat), {
      colour: S.capColour,
      age: S.age,
      glow: 0.2,
    });
    // under it a beam, where the two slopes of boards meet: no line of daylight or of white ridge between them
    if (g.fine && soffit && !T[0][0]) {
      const y = hang(T[0], 0.02)[1] - 0.09, x = hang(T[0], 0.02)[0]; // prettier-ignore
      soffit(g);
      g.quad([-x * 1.3, y - 0.015, A], [x * 1.3, y - 0.015, A], [x * 1.3, y - 0.015, Z], [-x * 1.3, y - 0.015, Z], { ao: 0.45 });
      ink(g, S.cap || (S.board === 'gold' || S.board === 'mosaic' || S.board === 'stucco' ? 'wash' : S.mat), { colour: S.capColour, age: S.age, glow: 0.2 }); // prettier-ignore
    }
    if (g.fine)
      g.tube([[0, T[0][1] + r * 0.4, A], [0, T[0][1] + r * 0.4, Z]], 6, { r, up: [0, 1, 0] }); // prettier-ignore
    else g.box(0, T[0][1] - r, (A + Z) / 2, r * 2, r * 2.2, Z - A, { top: [0.4, 1] });
    // the gables that show: at the outer end of each piece
    for (const e of way ? [way] : [1, -1]) {
      const n = e > 0 ? F : B, z = e > 0 ? Z : A; // prettier-ignore
      const last = k === n, foot = last ? max(S.head ?? -1e9, S.foot ?? T[T.length - 1][3] - 0.1) : T[T.length - 1][3] + drop * 0.2; // prettier-ignore
      g.push().move(0, 0, z);
      if (e < 0) g.turn(180);
      if (S.board)
        g.both((g) => T.forEach((t, i) => bargeboard(g, t, bh, { mat: S.board, comb: S.comb, heads: S.heads ?? (S.style === 'lanna' ? 1 : 1), end: S.comb > 0 || S.style === 'lanna', o: { colour: S.boardColour, age: S.age * 0.6 } }))); // prettier-ignore
      g.push().move(0, 0, -max(0.25, bh * 1.2));
      if (S.gable)
        pediment(g, T, foot, { behind: !last, mat: S.gable, colour: S.ground, age: S.age * 0.6, frame: S.frame === undefined ? (S.board === 'mosaic' ? 'gold' : S.board) : S.frame, bands: S.bands ?? (S.style === 'lanna' ? 3 : 0) }); // prettier-ignore
      g.pop();
      if (S.chofa)
        g.at(0, T[0][1] + bh * 0.4, 0, 0, 1, (g) =>
          chofa(
            g,
            S.chofaHeight ?? (S.boardHeight ?? high) * 5.4,
            S.chofa,
            S.chofaMat || (S.board === 'mosaic' ? 'gold' : S.board),
            {
              colour: S.boardColour,
            },
          ),
        );
      g.pop();
      peaks.push([z, T[0][1], e]);
    }
  }
  return { ridge: T0[0][1], peaks, laps: T0, steps, shape, drop, run, foot: (k) => shape(k)[T0.length - 1][3] };
}
/** Hipped roof over a rectangle w x l, all round: from the eaves at y up to an upper edge (or a point) W x L at y + h. o: as roof(); ribs: gilded or plain corners */
export function pyramid(g, w, l, y, h, W = 0, L = 0, o = {}) {
  const S = { ...STYLE[o.style || 'central'], ...o }, a = [w / 2, l / 2], b = [W / 2, L / 2], bw = min(1, S.bw / 1.2), q = (EDGE[S.border] ?? 8) / 255; // prettier-ignore
  const O = [[a[0], a[1]], [a[0], -a[1]], [-a[0], -a[1]], [-a[0], a[1]]], I = [[b[0], b[1]], [b[0], -b[1]], [-b[0], -b[1]], [-b[0], b[1]]]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, [p, r, s, t] = [O[i], O[j], I[j], I[i]], n = g.sides(3, 1), sg = S.sag ?? 0.06; // prettier-ignore
    const at = (u, v, k) => { const e = sg * h * k * (1 - k) * 4 * 0.25; return [u[0] + (v[0] - u[0]) * k, y + h * k - e, u[1] + (v[1] - u[1]) * k]; }; // prettier-ignore
    g.ink(S.mat, S.field, { p: S.mat === 'iron' ? 0 : bw, q, age: S.age, glow: 0.12 });
    for (let k = 0; k < n; k++) {
      const c = [at(p, t, k / n), at(r, s, k / n), at(r, s, (k + 1) / n), at(p, t, (k + 1) / n)];
      const up = (hypot(h, a[0] - b[0]) * k) / n;
      hypot(c[2][0] - c[3][0], c[2][2] - c[3][2]) < 0.02
        ? g.tri(c[0], c[1], c[2], { w: up })
        : g.quad(...c, { w: up, s: [0, 0, up, 99] });
    }
    if (g.fine) {
      g.ink('teak', S.soffitColour ?? 0x5a3a22, { age: 0.1 }).quad([r[0], y - 0.08, r[1]], [p[0], y - 0.08, p[1]], [t[0], y + h - 0.12, t[1]], [s[0], y + h - 0.12, s[1]], { ao: 0.45 }); // prettier-ignore
      ink(g, S.eave || 'wash', { age: S.age }).quad([p[0], y - 0.14, p[1]], [r[0], y - 0.14, r[1]], [r[0], y + 0.015, r[1]], [p[0], y + 0.015, p[1]], { E: false }); // prettier-ignore
      const e = max(0.05, w * 0.008);
      ink(g, S.rib || (S.board === 'gold' ? 'wash' : S.mat), { age: S.age, glow: 0.2 }).tube([0, 0.33, 0.66, 1].map((k) => [...at(p, t, k), e]), 5); // prettier-ignore
      if (S.comb && S.board) g.at(p[0], y, p[1], i % 2 ? 45 : -45, 1, (g) => (g.turn([0, 90, 180, -90][i] + [-0, 0, 0, 0][i]), hanghong(g, max(0.3, w * 0.05), 1, S.board, { age: S.age }))); // prettier-ignore
    }
  }
  return g;
}
/** wooden bracket under eaves, against a wall at z = 0: a naga or a plain scroll, h high, d out */
export function bracket(g, h, d, mat = 'gold', o = {}) {
  ink(g, mat, { glow: 0.4, ...o });
  if (!g.shows(h * 0.2)) return g;
  g.tube([[0, 0, 0.03, 0.03], [0, 0.2, 0.16, 0.06], [0, 0.48, 0.24, 0.075], [0, 0.72, 0.5, 0.065], [0, 0.9, 0.82, 0.05], [0, 1, 1, 0.03]].map(([x, y, z, r]) => [x, y * h, z * d, r * h]), 5, { smooth: 2, flat: 0.55 }); // prettier-ignore
  if (g.shows(h * 0.1)) g.tube([[0, 0.5, 0.26, 0.05], [0, 0.42, 0.5, 0.04], [0, 0.54, 0.62, 0]].map(([x, y, z, r]) => [x, y * h, z * d, r * h]), 4, { flat: 0.5 }); // prettier-ignore
  return g;
}
void [sin, cos, PI];
