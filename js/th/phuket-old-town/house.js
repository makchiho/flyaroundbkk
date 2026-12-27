// A shophouse of Phuket: two storeys on a long narrow plot, the upper one built out over a covered way (the "five-foot way") behind arches,
// stucco in the manner of Penang and Amoy, a tiled roof with its ridge along the street, an air well, and a second house behind it.
// The front stands at z = 0 and looks to +z, 0 is the street. The sides and the back follow the real plot.
import { inside } from './shops.js';
const { cos, sin, PI, min, max, round, hypot, abs, floor } = Math;
export const WAY = 2.5; // depth of the covered way
const FLOOR = 0.2; // its floor over the street

// ---- pieces ----
const arc = (x, y, a, rise, n) => Array.from({ length: n + 1 }, (_, i) => [x - a * cos((i / n) * PI), y + rise * sin((i / n) * PI)]); // prettier-ignore
/** the front of the covered way: openings [{ x, w, y: springing, rise }]; joined: the arches meet on round columns, else on piers of wall */
function arches(g, w, h, ops, joined, t = 0.4) {
  const out = [[-w / 2, 0]],
    n = g.sides(12, 4);
  ops.forEach((o, i) => {
    if (i === 0 || !joined) out.push([o.x - o.w / 2, 0]);
    if (o.rise) out.push(...arc(o.x, o.y, o.w / 2, o.rise, n));
    else {
      const c = min(0.35, o.w * 0.12); // straight, with small brackets in the corners
      out.push([o.x - o.w / 2, o.y - c], [o.x - o.w / 2 + c * 0.35, o.y - c * 0.35], [o.x - o.w / 2 + c, o.y], [o.x + o.w / 2 - c, o.y], [o.x + o.w / 2 - c * 0.35, o.y - c * 0.35], [o.x + o.w / 2, o.y - c]); // prettier-ignore
    }
    if (i === ops.length - 1 || !joined) out.push([o.x + o.w / 2, 0]);
  });
  out.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  g.plate(out.filter((p, i) => !i || abs(p[0] - out[i - 1][0]) + abs(p[1] - out[i - 1][1]) > 1e-4), -t / 2, t); // prettier-ignore
}
/** a wall seen from outside only, with holes [{ x, y, w, h, rise }] and the depth t of their reveals */
function pierced(g, w, h, holes, t = 0.22) {
  const n = g.sides(9, 4),
    H = holes.map((o) => (o.rise ? [[o.x + o.w / 2, o.y], [o.x - o.w / 2, o.y], ...arc(o.x, o.y + o.h - o.rise, o.w / 2, o.rise, n)] : [[o.x - o.w / 2, o.y], [o.x - o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y]])), // prettier-ignore
    out = [[-w / 2, 0]];
  // doors are cut into the outline from below
  for (const o of holes.filter((o) => o.y < 0.02).sort((a, b) => a.x - b.x)) out.push([o.x - o.w / 2, 0], [o.x - o.w / 2, o.h], [o.x + o.w / 2, o.h], [o.x + o.w / 2, 0]); // prettier-ignore
  out.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  g.plate(out, 0, 0, { holes: H.filter((_, i) => holes[i].y >= 0.02), back: false, w: 0 });
  for (const q of H)
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length]; // prettier-ignore
      if (a[1] < 0.02 && b[1] < 0.02) continue;
      g.quad([b[0], b[1], 0], [a[0], a[1], 0], [a[0], a[1], -t], [b[0], b[1], -t], { E: false, ao: 0.75 });
    }
}
// a moulding along the front from x0 to x1 at height y: sec [[out, up], ...] from below upwards
const mould = (g, x0, x1, y, sec, z = 0) => g.sweep(sec, [[x0, y, z], [x1, y, z]]); // prettier-ignore
const STRING = [[0, 0], [0.05, 0.02], [0.05, 0.08], [0.14, 0.13], [0.14, 0.2], [0, 0.23]]; // prettier-ignore
const CORNICE = [[0, 0], [0.06, 0.03], [0.06, 0.12], [0.16, 0.2], [0.16, 0.26], [0.34, 0.34], [0.34, 0.44], [0, 0.47]]; // prettier-ignore
/** a raised band round an arch, k wide */
function archivolt(g, o, k = 0.13, z = 0.045) {
  const n = g.sides(12, 5), A = arc(o.x, o.y, o.w / 2, o.rise, n), B = arc(o.x, o.y, o.w / 2 + k, o.rise + k, n); // prettier-ignore
  for (let i = 0; i < n; i++) {
    g.quad([...A[i], z], [...A[i + 1], z], [...B[i + 1], z], [...B[i], z], { E: false });
    g.quad([...B[i], z], [...B[i + 1], z], [...B[i + 1], 0], [...B[i], 0], { E: false });
    if (g.close) g.quad([...A[i + 1], z], [...A[i], z], [...A[i], -0.03], [...A[i + 1], -0.03], { E: false });
  }
}
/** a garland of flowers w wide between two knots, hanging d deep, with its ribbons */
export function swag(g, w, d, fat = 0.07) {
  const n = g.close ? 10 : 6,
    P = Array.from({ length: n + 1 }, (_, i) => ((t) => [(t - 0.5) * w, -d * (1 - (2 * t - 1) ** 2), 0.03, fat * (0.45 + 0.75 * sin(t * PI))])(i / n)); // prettier-ignore
  g.tube(P, 6, { flat: 0.7, caps: false });
  g.both((g) => {
    g.ball(w / 2, 0, 0.03, fat * 0.95, fat * 0.95, fat * 0.7, 6);
    if (g.close) g.tube([[w / 2, 0, 0.03, fat * 0.4], [w / 2 + 0.03, -d * 0.7, 0.03, fat * 0.45], [w / 2 - 0.02, -d * 1.25, 0.03, 0.01]], 4); // prettier-ignore
  });
}
/** one leaf of a shutter from its hinge at x = 0 towards s, with real slats when you stand before it */
function leaf(g, s, w, h, colour, slats = true) {
  g.ink('teak', colour, { age: 0.25, q: 1, glow: 0.35 });
  if (!g.close || !slats) {
    g.box((s * w) / 2, 0, 0, w - 0.02, h, 0.05, { no: 'z' });
    if (!g.close) return;
    for (const [a, b] of [[0.08, 0.42], [0.5, 0.92]]) g.box((s * w) / 2, h * a, 0.02, w * 0.68, h * (b - a), 0.03, { no: 'z', under: true }); // prettier-ignore
    return;
  }
  const f = 0.065, a = s > 0 ? f : -w + f, b = s > 0 ? w - f : -f; // prettier-ignore
  g.box((s * f) / 2, 0, 0, f, h, 0.05).box(s * (w - f / 2), 0, 0, f, h, 0.05);
  for (const y of [0, h * 0.48, h - 0.09]) g.box((s * w) / 2, y, 0, w - 2 * f, 0.09, 0.048, { under: true });
  const n = max(4, round((h - 0.2) / 0.1));
  for (let i = 0; i < n; i++) {
    const y = 0.09 + ((h - 0.18) * i) / n;
    g.quad([a, y, 0.02], [b, y, 0.02], [b, y + 0.085, -0.02], [a, y + 0.085, -0.02], { E: false });
  }
}
/** a glazed sash w x h: bars nx by ny, a frame, the pane behind */
function sash(g, w, h, nx, ny, colour, seed, z = -0.12) {
  g.ink('glass', 0x5a7078, { p: 0.9, seed }).quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, h, z], [-w / 2, h, z]);
  g.ink('teak', colour, { age: 0.2, glow: 0.3 });
  const f = 0.055, Z = z + 0.03; // prettier-ignore
  const bar = (x0, y0, x1, y1) => g.quad([x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z], { E: false });
  bar(-w / 2, 0, -w / 2 + f, h), bar(w / 2 - f, 0, w / 2, h), bar(-w / 2, 0, w / 2, f), bar(-w / 2, h - f, w / 2, h); // prettier-ignore
  for (let i = 1; i < nx; i++) ((x) => bar(x - 0.018, f, x + 0.018, h - f))(-w / 2 + (w * i) / nx);
  for (let i = 1; i < ny; i++) ((y) => bar(-w / 2 + f, y - 0.018, w / 2 - f, y + 0.018))((h * i) / ny);
}
const PANES = [0xb8a060, 0x5a7a6a, 0x66808c, 0x96685c]; // stained glass of the fanlights
/** the fanlight of an arch: panes like the slices of a cake, coloured in some houses */
function fanlight(g, a, rise, colour, stained, seed, z = -0.12) {
  const n = 5, A = arc(0, 0, a, rise, n); // prettier-ignore
  for (let i = 0; i < n; i++) {
    g.ink('glass', stained ? PANES[(i + (seed | 0)) % 4] : 0x5a7078, { p: 0.9, seed: (seed * 0.37) % 1 });
    g.tri([0, 0, z], [...A[i + 1], z], [...A[i], z], { E: false });
  }
  g.ink('teak', colour, { age: 0.2 });
  g.quad([-a, -0.04, z + 0.05], [a, -0.04, z + 0.05], [a, 0.04, z + 0.05], [-a, 0.04, z + 0.05], { E: false });
  for (let i = 1; i < n; i++) {
    const [x, y] = A[i], l = hypot(x, y), u = (y / l) * 0.02, v = (-x / l) * 0.02; // prettier-ignore
    g.quad([-u, -v, z + 0.03], [u, v, z + 0.03], [x + u, y + v, z + 0.03], [x - u, y - v, z + 0.03].map((q) => q), { E: false }); // prettier-ignore
  }
}
/** balusters between x0 and x1, h high: glazed green bottles of porcelain, or plain ones */
function balusters(g, x0, x1, h, { mat = 'glaze', colour = 0x2f7a5a, every = 0.2, z = 0 } = {}) {
  const n = max(2, round((x1 - x0) / every)), r = min(0.062, every * 0.33); // prettier-ignore
  g.ink(mat, colour, { age: 0.2, glow: 0.4 });
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    if (g.close) g.at(x, 0, z, 0, 1, (g) => g.round([[r * 0.8, 0], [r * 0.55, h * 0.12], [r * 1.15, h * 0.38], [r * 0.5, h * 0.78], [r * 0.85, h * 0.9], [r * 0.85, h]], 8)); // prettier-ignore
    else g.quad([x - r, 0, z + r * 0.4], [x + r, 0, z + r * 0.4], [x + r * 0.7, h, z + r * 0.4], [x - r * 0.7, h, z + r * 0.4], { E: false }); // prettier-ignore
  }
}
/** a pilaster k wide and h high on the wall, with foot and capital; kind 'flat' | 'fluted' | 'round' */
function pilaster(g, x, k, h, kind, z = 0) {
  if (kind === 'round')
    g.push()
      .move(x, 0, z + k * 0.1)
      .round([[k * 0.44, 0.2], [k * 0.46, h * 0.3], [k * 0.38, h - 0.32]], 14)
      .pop(); // prettier-ignore
  else g.box(x, 0, z, k, h, 0.12, { no: 'z' });
  if (kind === 'fluted' && g.close) for (const s of [-0.3, 0, 0.3]) g.box(x + s * k, 0.32, z + 0.06, k * 0.14, h - 0.72, 0.05, { no: 'z', under: true }); // prettier-ignore
  g.box(x, 0, z, k * 1.2, 0.2, 0.2, { no: 'z' });
  g.box(x, h - 0.12, z, k * 1.35, 0.12, 0.24, { no: 'z', under: true });
  if (g.close) {
    // leaves of a capital, somewhere between Corinth and Canton
    g.box(x, h - 0.36, z, k * 1.08, 0.05, 0.17, { no: 'z', under: true });
    for (const s of [-1, 0, 1]) g.tube([[x + s * k * 0.3, h - 0.31, z + 0.06, 0.04], [x + s * k * 0.36, h - 0.2, z + 0.09, 0.05], [x + s * k * 0.5, h - 0.14, z + 0.13, 0.02]], 5); // prettier-ignore
  } else g.box(x, h - 0.3, z, k * 1.1, 0.18, 0.17, { no: 'z', under: true, top: [1.2, 1.2] });
}
/** the floor of the covered way: cement tiles in patterns of three colours, each house its own */
function patterned(g, x0, x1, z0, z1, [a, b, c], kind) {
  g.ink('tiles', a, { age: 0.25 });
  if (!g.close) return g.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]);
  const nx = round((x1 - x0) / 0.4), nz = round((z1 - z0) / 0.4), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz; // prettier-ignore
  g.ink('terrazzo', a, { age: 0.3 }).quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]);
  const Y = 0.004, dia = (x, z, r, y = Y) => g.quad([x, y, z + r * sz], [x + r * sx, y, z], [x, y, z - r * sz], [x - r * sx, y, z], { E: false }), box = (x, z, r, y = Y) => g.quad([x - r * sx, y, z + r * sz], [x + r * sx, y, z + r * sz], [x + r * sx, y, z - r * sz], [x - r * sx, y, z - r * sz], { E: false }); // prettier-ignore
  g.solid(false);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz, rim = !i || !j || i === nx - 1 || j === nz - 1; // prettier-ignore
      if (rim) {
        g.ink('terrazzo', b, { age: 0.3 }), box(x, z, 0.5), g.ink('terrazzo', c, { age: 0.3 }), dia(x, z, 0.3, Y * 2); // prettier-ignore
      } else if (kind === 0) {
        g.ink('terrazzo', b, { age: 0.3 }), dia(x, z, 0.5), g.ink('terrazzo', c, { age: 0.3 }), box(x, z, 0.16, Y * 2); // prettier-ignore
      } else if (kind === 1) {
        if ((i + j) & 1) g.ink('terrazzo', c, { age: 0.3 }), box(x, z, 0.5); // prettier-ignore
      } else if (kind === 2) {
        g.ink('terrazzo', c, { age: 0.3 }), box(x, z, 0.36), g.ink('terrazzo', a, { age: 0.3 }), dia(x, z, 0.3, Y * 2), g.ink('terrazzo', b, { age: 0.3 }), box(x, z, 0.1, Y * 3); // prettier-ignore
      } else {
        // stars of eight points
        g.ink('terrazzo', b, { age: 0.3 }), box(x, z, 0.27), dia(x, z, 0.4, Y * 1.5), g.ink('terrazzo', c, { age: 0.3 }), dia(x, z, 0.17, Y * 2.5); // prettier-ignore
      }
    }
  return g.solid(true);
}

// a colour as it looks thinned with lime
const tint = (c, k = 0.28) => { const w = [226, 218, 198], q = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v, i) => round(v * k + w[i] * (1 - k))); return (q[0] << 16) | (q[1] << 8) | q[2]; }; // prettier-ignore
// ---- the house ----
/** H: { w, bl: [x, z], br: [x, z]: the back corners; open: 1 left side free, 2 right; way: 'arch' | 'triple' | 'twin' | 'beam' | 'columns'; up: 'three' | 'venetian' | 'band' | 'deco' | 'loggia' | 'five' | 'pairs';
 *  round: arched windows; win: 'louvre' | 'sash'; rail: 'green' | 'white' | 'iron' | 'panel'; swags; top: 'eaves' | 'balusters' | 'pediment' | 'steps' | 'scroll'; pil: 'flat' | 'fluted' | 'round' | null;
 *  colour, trim, shutter, accent, tiles: [3 colours, pattern], shop, sign(g, kind), roofColour, age, seed, h1, h2 } */
export function house(g, H) {
  const { w, bl, br, seed: s } = H, d = -(bl[1] + br[1]) / 2, y1 = H.h1, y2 = y1 + H.h2, a = WAY, pick = (n, k) => floor((sin(s * 12.9898 + n * 78.233) * 43758.5453 % 1 + 1) % 1 * k); // prettier-ignore
  const wall = (o) => g.ink('paint', H.colour, { age: H.age, glow: 0.42, ...o }), trim = (o) => g.ink('paint', H.trim, { age: H.age * 0.8, glow: 0.5, ...o }); // prettier-ignore
  const L = (t) => -w / 2 + (bl[0] + w / 2) * min(1, t / -bl[1]) + 0.02, R = (t) => w / 2 + (br[0] - w / 2) * min(1, t / -br[1]) - 0.02; // prettier-ignore
  body(g, H, { d, y1, y2, a, wall, trim, L, R, pick });
  if (!g.fine) return front0(g, H, { y1, y2, wall, trim });
  way(g, H, { y1, a, wall, trim, L, R, pick });
  g.push().move(0, y1, 0);
  storey(g, H, { wall, trim, pick });
  g.pop();
  crown(g, H, { y2, wall, trim, pick });
  return undefined;
}
// from afar: pillars, the dark of the covered way, the upper windows, cornice and crown
function front0(g, H, { y1, y2, wall, trim }) {
  const { w } = H, p = 0.5, q = (x0, y0, x1, y3, z) => g.quad([x0, y0, z], [x1, y0, z], [x1, y3, z], [x0, y3, z], { E: false }); // prettier-ignore
  wall();
  q(-w / 2, 0, -w / 2 + p, y1 - 0.7, 0), q(w / 2 - p, 0, w / 2, y1 - 0.7, 0), q(-w / 2, y1 - 0.7, w / 2, y2, 0); // prettier-ignore
  g.ink('room', 0x5a4636, { seed: (H.seed * 0.137) % 1 });
  q(-w / 2, 0, w / 2, y1 - 0.7, -0.7);
  const W = windows(H);
  g.ink(H.up === 'deco' || H.win === 'sash' ? 'glass' : 'teak', H.up === 'deco' || H.win === 'sash' ? 0x5a7078 : H.shutter, { p: 0.9, seed: (H.seed * 0.31) % 1, age: 0.3 }); // prettier-ignore
  for (const o of W) q(o.x - o.w / 2, y1 + o.y, o.x + o.w / 2, y1 + o.y + o.h, 0.03);
  trim();
  g.box(0, y1 - 0.02, 0, w, 0.24, 0.3, { no: 'zxX' }).box(0, y2 - 0.1, 0, w, 0.45, 0.6, { no: 'zxXY' });
  const o = outline(H);
  if (o) wall(), g.plate(o.length > 14 ? o.filter((_, i) => i < 2 || i > o.length - 2 || i % 3 === 0) : o, -0.1, 0.2, { rim: false }); // prettier-ignore
}
// the windows of the upper storey, in metres over its floor
export function windows(H) {
  const { w, up, h2 } = H,
    row = (n, k, y, h, rise = 0) => Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * (w - 0.7), y, w: ((w - 0.7) / n) * k, h, rise })); // prettier-ignore
  const arch = (L) => L.map((o) => ({ ...o, rise: H.round ? o.w / 2 : 0 }));
  if (up === 'band') return row(w > 6.6 ? 6 : 5, 0.86, 1.05, h2 - 1.75);
  if (up === 'five') return arch(row(w > 8 ? 6 : 5, 0.6, 0.62, h2 - 1.45));
  if (up === 'pairs') return [-1, 1].flatMap((s) => [-1, 1].map((t) => ({ x: s * w * 0.23 + t * w * 0.085, y: 0.7, w: w * 0.145, h: h2 - 1.6, rise: H.round ? w * 0.0725 : 0 }))); // prettier-ignore
  if (up === 'deco') return row(w > 6.6 ? 3 : 2, 0.8, 0.95, h2 - 2.05);
  if (up === 'venetian') return [{ x: 0, y: 0.55, w: w * 0.3, h: h2 - 1.0, rise: w * 0.15 }, { x: -w * 0.32, y: 0.55, w: w * 0.17, h: h2 - 1.6, rise: 0 }, { x: w * 0.32, y: 0.55, w: w * 0.17, h: h2 - 1.6, rise: 0 }]; // prettier-ignore
  if (up === 'loggia') return row(3, 0.84, 0.1, h2 - 0.75, 0.55);
  return arch(row(w > 8.4 ? 4 : 3, 0.62, 0.62, h2 - 1.4));
}
// sides, roofs, the air well, the house behind
function body(g, H, { d, y1, y2, wall, trim, L, R, pick }) {
  const d1 = d < 17 ? d : 11 + pick(1, 4), over = H.top === 'eaves' ? 0.62 : -0.22, k = 0.47 + 0.03 * pick(2, 3), y0 = y2 + (H.top === 'eaves' ? 0.38 : 0.12); // prettier-ignore
  // party walls and backs are lime washed, with a breath of the colour of the front
  const side = (o) => (H.open ? g.ink('paint', tint(H.colour, 0.62), o) : g.ink('wash', tint(H.colour), o)); // prettier-ignore
  const block = (t0, t1, Y, o0, o1, open) => {
    // walls to both sides, the back, a roof whose ridge runs along the street, and the ridges of the party walls
    const m = (t0 + t1) / 2, rise = ((t1 - t0) / 2) * k, P = (X, t, y) => [X(t), y, -t]; // prettier-ignore
    side({ age: 0.14 + H.age * 0.3, glow: 0.1 });
    const z0 = t0 || 0.02;
    if (t0 || !g.fine)
      g.quad(P(L, t1, 0), P(L, z0, 0), P(L, z0, Y), P(L, t1, Y)).quad(P(R, z0, 0), P(R, t1, 0), P(R, t1, Y), P(R, z0, Y)); // prettier-ignore
    else {
      // the covered way runs through below
      const c = y1 - 0.21;
      for (const [f, y, Z] of [[WAY, 0, c], [0.02, c, Y]]) g.quad(P(L, t1, y), P(L, f, y), P(L, f, Z), P(L, t1, Z)).quad(P(R, f, y), P(R, t1, y), P(R, t1, Z), P(R, f, Z)); // prettier-ignore
    }
    g.tri(P(L, t1, Y), P(L, z0, Y), P(L, m, Y + rise)).tri(P(R, z0, Y), P(R, t1, Y), P(R, m, Y + rise));
    if (open) g.quad(P(R, t1, 0), P(L, t1, 0), P(L, t1, Y), P(R, t1, Y));
    if (t0) g.quad(P(L, t0, 0), P(R, t0, 0), P(R, t0, Y), P(L, t0, Y));
    g.ink('pantile', H.roofColour, { age: 0.45 + 0.1 * pick(3, 4), glow: 0 });
    const e0 = t0 - o0, e1 = t1 + o1, s0 = Y - o0 * k, s1 = Y - o1 * k, A = (X, t) => X(max(0, min(d, t))); // prettier-ignore
    g.quad([A(L, e0), s0, -e0], [A(R, e0), s0, -e0], P(R, m, Y + rise), P(L, m, Y + rise));
    g.quad([A(R, e1), s1, -e1], [A(L, e1), s1, -e1], P(L, m, Y + rise), P(R, m, Y + rise));
    if (g.fine) {
      const up = 0.16, b = 0.11, C = 'wash'; // prettier-ignore
      g.ink(C, 0xe8e0cc, { age: 0.6, glow: 0 });
      for (const [X, on] of [[L, 1], [R, H.open & 2]]) if (on) for (const [p, q, yp, yq] of [[e0 + 0.1, m, s0, Y + rise], [e1 - 0.1, m, s1, Y + rise]]) g.beam([A(X, p), yp + up / 2, -p], [X(q), yq + up / 2, -q], b * 2, up); // prettier-ignore
      g.ink('pantile', H.roofColour, { age: 0.8 }).beam([L(m), Y + rise + 0.03, -m], [R(m), Y + rise + 0.03, -m], 0.24, 0.14, { ends: false }); // prettier-ignore
      if (over > 0 && !t0) g.ink('teak', H.shutter, { age: 0.4 }).quad([L(0), s0 - 0.2, -e0 - 0.02], [R(0), s0 - 0.2, -e0 - 0.02], [R(0), s0 + 0.02, -e0 - 0.02], [L(0), s0 + 0.02, -e0 - 0.02]).quad([L(0), y0 - 0.02, 0], [R(0), y0 - 0.02, 0], [R(0), s0 - 0.02, -e0], [L(0), s0 - 0.02, -e0]); // prettier-ignore
    }
  };
  const blocks = [[0, d1]];
  block(0, d1, y0, over, 0.3, true);
  // beyond the air well another house, then a kitchen under iron
  let t = d1;
  while (d - t - 3.6 > 5 && blocks.length < 4) {
    const was = t;
    t += 3.6;
    const e = d - t > 17 ? t + 10 : d - t > 12 ? t + (d - t) * 0.62 : d;
    block(t, e, y2 - 0.5 - 0.35 * pick(4, 3) - 0.3 * (blocks.length - 1), 0.3, 0.3, true);
    blocks.push([t, e]);
    // low roofs to the sides of the well
    side({ age: 0.3, glow: 0 }), g.quad([L(t), 0, -t], [L(was), 0, -was], [L(was), y1, -was], [L(t), y1, -t]).quad([R(was), 0, -was], [R(t), 0, -t], [R(t), y1, -t], [R(was), y1, -was]); // prettier-ignore
    g.ink('iron', 0x9a948a, { age: 0.7 }).quad([L(t), y1 - 0.3, -t], [L(was), y1 - 0.3, -was], [L(was) * 0.3, y1 - 0.9, -was], [L(t) * 0.3, y1 - 0.9, -t].map((q) => q)); // prettier-ignore
    t = e;
  }
  if (d - t > 1.5) {
    const Y = y1 - 0.4;
    side({ age: 0.32, glow: 0 });
    g.quad([L(d), 0, -d], [L(t), 0, -t], [L(t), Y + 0.8, -t], [L(d), Y, -d]).quad([R(t), 0, -t], [R(d), 0, -d], [R(d), Y, -d], [R(t), Y + 0.8, -t]).quad([R(d), 0, -d], [L(d), 0, -d], [L(d), Y, -d], [R(d), Y, -d]); // prettier-ignore
    // the back door and the kitchen window, on the yard behind
    if (g.fine) {
      const b = (u) => L(d) + (R(d) - L(d)) * u, z = -d - 0.03, two = (p, q, y, h) => g.quad([b(q), y, z], [b(p), y, z], [b(p), y + h, z], [b(q), y + h, z]); // prettier-ignore
      (g.ink('teak', H.shutter > 0xd00000 ? 0x4a5a50 : H.shutter, { age: 0.6 }),
        two(0.16, 0.36, 0.05, 2.05),
        two(0.58, 0.82, 1.15, 0.95));
      (g.ink('iron', 0x9a8f80, { age: 0.7 }),
        g.quad([b(0.42), 2.25, z - 0.7], [b(0.1), 2.25, z - 0.7], [b(0.1), 2.5, z], [b(0.42), 2.5, z]));
    }
    g.ink('iron', [0x8a8a86, 0xa89a86, 0x7a8a8a][pick(5, 3)], { age: 0.8 }).quad([R(d), Y, -d - 0.2], [L(d), Y, -d - 0.2], [L(t), Y + 0.9, -t], [R(t), Y + 0.9, -t]); // prettier-ignore
  }
  // a side that stands free has windows and doors of its own, shut against the sun, and a band at the height of the floor
  for (const [bit, X, s] of [
    [1, L, -1],
    [2, R, 1],
  ]) {
    // prettier-ignore
    if (!(H.open & bit)) continue;
    const turn = (Math.atan2(s * d, s * (X(d) - X(0))) * 180) / PI, last = blocks[blocks.length - 1][1], shutter = H.shutter > 0xd00000 ? 0x4a5a50 : H.shutter; // prettier-ignore
    const put = (t, y, f) => g.push().move(X(t) + s * 0.03, y, -t).turn(turn) && (f(), g.pop()); // prettier-ignore
    if (g.fine) for (const [a, b, y] of [[WAY, last, y1 - 0.06], [WAY, last, 0]]) put((a + b) / 2, y, () => trim().box(0, 0, 0, b - a, y ? 0.2 : 0.4, y ? 0.12 : 0.06, { no: 'z', under: true })); // prettier-ignore
    for (const [a, b] of blocks) {
      const n = max(1, round((b - a - 1.4) / 2.7));
      for (let i = 0; i < n; i++) {
        const t = a + 0.7 + ((i + 0.5) * (b - a - 1.4)) / n;
        for (const up of [1, 0]) {
          const door = !up && (i + H.seed) % 4 === 2, h = up ? 1.75 : door ? 2.35 : 1.5, y = up ? y1 + 0.75 : door ? 0.1 : 1.05; // prettier-ignore
          if (!up && t < 4) continue;
          put(t, y, () => {
            if (!g.fine) return void g.ink('teak', shutter, { age: 0.3 }).quad([-0.5, 0, 0.02], [0.5, 0, 0.02], [0.5, h, 0.02], [-0.5, h, 0.02]); // prettier-ignore
            for (const e of [-1, 1]) g.push().move(e * 0.5, 0, 0.03), leaf(g, -e, 0.5, h, shutter), g.pop(); // prettier-ignore
            trim().box(0, h, 0, 1.3, 0.14, 0.24, { no: 'z', under: true });
            if (!door) g.box(0, -0.12, 0, 1.25, 0.12, 0.2, { no: 'z', under: true });
            else g.ink('granite', undefined, { age: 0.4 }).box(0, -0.1, 0.1, 1.3, 0.14, 0.4);
          });
        }
      }
    }
  }
}
// the covered way: arches to the street, an arch to each neighbour, tiles, the front of the shop
function way(g, H, { y1, a, wall, trim, L, R, pick }) {
  const { w } = H, p = H.way === 'beam' ? 0.42 : 0.5, W = w - 2 * p; // prettier-ignore
  const top = y1 - 0.72, ops = [], one = (x, w, rise) => ops.push({ x, w, rise, y: top - rise }); // prettier-ignore
  let joined = false;
  if (H.way === 'arch') one(0, W, min(1.25, W * 0.26));
  if (H.way === 'round') one(0, W, min(W / 2, 1.75));
  if (H.way === 'beam') one(0, W, 0);
  if (H.way === 'twin') for (const s of [-1, 1]) one((s * (W + 0.3)) / 4, (W - 0.3) / 2, min(1.0, W * 0.2)); // prettier-ignore
  if (H.way === 'triple' || H.way === 'columns') {
    const c = W * 0.46, e = (W - c) / 2 - 0.3; // prettier-ignore
    one(-(c / 2 + 0.3 + e / 2), e, min(e / 2, 0.8)), one(0, c, min(c / 2, 1.1)), one(c / 2 + 0.3 + e / 2, e, min(e / 2, 0.8)); // prettier-ignore
    if (H.way === 'columns') (joined = true), ops.forEach((o) => (o.y = top - 1.1)); // prettier-ignore
  }
  wall();
  arches(g, w, y1, ops, joined);
  trim();
  const gapsAt = ops.slice(1).map((o, i) => (o.x - o.w / 2 + ops[i].x + ops[i].w / 2) / 2);
  if (joined) for (const x of gapsAt) g.push().move(x, 0, -0.2).round([[0.24, 0], [0.24, 0.3], [0.2, 0.36], [0.16, 0.42], [0.165, ops[0].y * 0.5], [0.14, ops[0].y - 0.3], [0.15, ops[0].y - 0.24], [0.22, ops[0].y - 0.08], [0.26, ops[0].y - 0.06], [0.26, ops[0].y]], 14).pop(); // prettier-ignore
  g.solid(false);
  for (const o of ops) {
    if (o.rise) archivolt(g, o);
    else mould(g, -W / 2, W / 2, o.y, [[0, -0.02], [0.06, 0], [0.06, 0.1], [0, 0.12]]); // prettier-ignore
    if (o.rise && (o.w > 1.6 || g.close)) {
      // the keystone, a scroll in good houses
      const y = o.y + o.rise;
      g.box(o.x, y - 0.06, 0.02, 0.2, 0.34, 0.16, { under: true, no: 'z', top: [1.45, 1] });
      if (g.close && H.swags) g.push().move(o.x, y + 0.2, 0.1).roll(90).round([[0.07, -0.13], [0.07, 0.13]], 9).pop(); // prettier-ignore
    }
  }
  // stucco in the corners beside the arch
  if (H.swags && ops[0].rise && H.way === 'arch') {
    g.ink('stucco', H.accent ?? H.trim, { age: 0.25, glow: 0.5 });
    g.both((g) =>
      g.tri([-W / 2 + 0.05, y1 - 0.6, 0.02], [-W / 2 + 0.05 + W * 0.2, y1 - 0.2, 0.02], [-W / 2 + 0.05, y1 - 0.2, 0.02]),
    );
    trim();
  }
  if (H.pil) g.both((g) => pilaster(g, w / 2 - p * 0.5, p * 0.62, y1 - 0.04, H.pil === 'round' ? 'flat' : H.pil));
  else g.both((g) => g.box(w / 2 - p / 2, 0, 0, p, 0.55, 0.1, { no: 'z' }).box(w / 2 - p / 2, ops[0].y - 0.14, 0, p, 0.14, 0.12, { no: 'z', under: true })); // prettier-ignore
  g.solid(true);
  // the ways of all houses run on into each other through arches in the party walls
  const cross = (X, s) => {
    wall({ age: H.age * 0.6 });
    const n = g.sides(8, 4), y = 2.35, r = 0.75, b = a - 0.4, c = 0.4 + b / 2, h = b / 2 - 0.14, y3 = y1 - 0.2, x = X(0); // prettier-ignore
    const A = arc(0, y, h, r, n), Q = [[-b / 2, 0], [-h, 0], ...A.slice(0), [h, 0], [b / 2, 0], [b / 2, y3], [-b / 2, y3]]; // prettier-ignore
    g.push().move(x + s * 0.1, 0, -c).turn(90).plate(Q, 0, 0.2).pop(); // prettier-ignore
  };
  cross(L, 1);
  if (H.open & 2) cross(R, -1);
  // floor with a kerb of granite, ceiling on joists
  g.ink('granite', undefined, { age: 0.5 }).box(0, 0, 0.09, w, FLOOR, 0.26, { no: 'z' });
  g.push().move(0, FLOOR, 0);
  patterned(g, L(0), R(0), -a, -0.02, H.tiles[0], H.tiles[1]);
  g.pop();
  const yc = y1 - 0.22;
  g.solid(false).ink('teak', H.ceiling ?? 0xe6ddc8, { age: 0.3, q: 1, glow: 0.4 }).quad([L(0), yc, -a], [R(0), yc, -a], [R(0), yc, -0.3], [L(0), yc, -0.3], { ao: 0.6 }); // prettier-ignore
  const joists = g.close ? round(w / 0.7) : 0;
  for (let i = 0; i < joists; i++) g.box(-w / 2 + ((i + 0.5) * w) / joists, yc - 0.14, -(a + 0.3) / 2, 0.09, 0.14, a - 0.35, { under: true, no: 'zZY' }); // prettier-ignore
  g.solid(true);
  // the front of the shop
  g.push().move(0, FLOOR, -a);
  shopfront(g, H, { w: w - 0.06, h: yc - FLOOR, wall, trim, pick });
  g.pop();
  if (H.sign) H.sign(g, 'street', { y: y1 - 0.66, top });
}
function shopfront(g, H, { w, h, wall, trim, pick }) {
  const kind = H.shop.front, inner = ['paint', H.within ?? 0xf0e8d4, { age: 0.25, glow: 0.5 }]; // prettier-ignore
  const face = () => (H.within ? g.ink(...inner) : wall({ age: H.age * 0.5 }));
  if (kind === 'old') {
    // the front of a house one lives in: a door of two leaves between two barred windows, vents in the shape of bats and scrolls above
    const dw = min(1.5, w * 0.27), ww = min(1.25, w * 0.2), x = w * 0.33; // prettier-ignore
    face();
    pierced(g, w, h, [
      { x: 0, y: 0, w: dw, h: 2.5 },
      { x: -x, y: 0.95, w: ww, h: 1.5 },
      { x, y: 0.95, w: ww, h: 1.5 },
    ]);
    g.at(0, 0, -0.12, 0, 1, (g) => {
      g.ink('lacquer', H.shutter, { age: 0.3 }).box(0, 0, -0.05, dw, 2.5, 0.06, { no: 'z' });
      g.ink('door', H.shutter, { glow: 0.3 }).both((g) => {
        for (const [y, k] of [[0.16, 0.62], [0.92, 0.3], [1.34, 1]]) g.box(dw * 0.25, y, -0.01, dw * 0.38, k, 0.03, { no: 'z', under: true }); // prettier-ignore
      });
      g.ink('gold').both((g) => g.ball(0.1, 1.12, 0.03, 0.045, 0.045, 0.02, 7));
    });
    for (const s of [-1, 1])
      g.at(s * x, 0.95, 0, 0, 1, (g) => {
        sash(g, ww, 1.5, 2, 3, H.shutter, (H.seed * 0.17 + s * 0.2 + 1) % 1, -0.16);
        g.ink('metal', 0x3a3a38, { age: 0.3 });
        for (let i = 0; i < (g.close ? 7 : 4); i++) g.box(((i + 0.5) / (g.close ? 7 : 4) - 0.5) * ww, 0, -0.05, 0.022, 1.5, 0.022, { no: 'zY' }); // prettier-ignore
      });
    trim().box(0, 2.5, 0, dw + 0.5, 0.14, 0.2, { no: 'z', under: true });
    g.both((g) => g.box(x, 0.83, 0, ww + 0.2, 0.12, 0.18, { no: 'z', under: true }).box(x, 2.45, 0, ww + 0.2, 0.1, 0.14, { no: 'z', under: true })); // prettier-ignore
    g.solid(false).ink('glaze', H.accent ?? 0x2f7a5a, { age: 0.2 }); // prettier-ignore
    for (const s of [-1, 0, 1]) {
      const v = s ? ww * 0.8 : dw * 0.7;
      if (g.close) for (let i = 0; i < 5; i++) g.push().move(s * x + (i / 4 - 0.5) * v, 2.92, 0.01).tilt(90).round([[0.09, 0], [0.09, 0.04], [0.045, 0.045]], 8).pop(); // prettier-ignore
      else g.quad([s * x - v / 2, 2.84, 0.015], [s * x + v / 2, 2.84, 0.015], [s * x + v / 2, 3.02, 0.015], [s * x - v / 2, 3.02, 0.015]); // prettier-ignore
    }
    g.solid(true);
    if (H.sign) H.sign(g, 'door', { y: 2.72, w: dw });
    return;
  }
  if (kind === 'shut') {
    // boards folded shut, a small door among them
    const W = w * 0.84, n = round(W / 0.55); // prettier-ignore
    face();
    pierced(g, w, h, [{ x: 0, y: 0, w: W, h: 2.75 }]);
    g.ink('teak', H.shutter, { age: 0.35, glow: 0.3 });
    for (let i = 0; i < n; i++)
      g.box(((i + 0.5) / n - 0.5) * W, 0, -0.12 - (i % 2) * 0.03, W / n - 0.015, 2.75, 0.05, { no: 'z' });
    trim().box(0, 2.75, 0, W + 0.3, 0.14, 0.18, { no: 'z', under: true });
    vents(g, W, h, H);
    return;
  }
  // an open shop: folding doors pushed back to both sides, or glass in frames of timber
  const W = w * (kind === 'glass' ? 0.86 : 0.8), Y = 2.75; // prettier-ignore
  face();
  pierced(g, w, h, [{ x: 0, y: 0, w: W, h: Y }]);
  if (kind === 'glass') {
    const n = 4, dw = W / n; // prettier-ignore
    for (let i = 0; i < n; i++) {
      if (i === 1 + (H.seed % 2)) continue;
      if (H.shop.trade === 'cafe') { g.push().move(-W / 2 + (i + 0.5) * dw, 0, 0).ink('teak', H.shutter, { age: 0.25 }).both((g) => g.box(dw / 2 - 0.03, 0.75, -0.1, 0.05, Y - 0.75, 0.06)).box(0, 1.9, -0.1, dw - 0.06, 0.04, 0.05, { under: true }); } // the leaves of a coffee house stand without panes
      else g.push().move(-W / 2 + (i + 0.5) * dw, 0, 0), sash(g, dw, Y, 1, 3, H.shutter, 0.02, -0.1); // prettier-ignore
      g.ink('teak', H.shutter, { age: 0.25 })
        .box(0, 0, -0.1, dw - 0.03, 0.75, 0.07, { no: 'z' })
        .pop();
    }
  } else if (g.fine)
    g.both((g) => {
      g.ink('teak', H.shutter, { age: 0.35 });
      for (let i = 0; i < 3; i++) g.box(W / 2 - 0.04 - i * 0.075, 0, -0.02 - (i % 2) * 0.03 + 0.18, 0.05, Y, 0.42, { no: 'Y' });
    });
  trim().box(0, Y, 0, W + 0.3, 0.13, 0.17, { no: 'z', under: true });
  vents(g, W, h, H);
  inside(g, H, { w: w - 0.2, d: 6.5, h, pick });
}
const vents = (g, W, h, H) => {
  if (h < 3.25) return;
  g.solid(false).ink('glaze', H.accent ?? 0x2f7a5a, { age: 0.2 });
  for (const s of [-1, 0, 1]) {
    const x = s * W * 0.34, v = W * 0.2; // prettier-ignore
    if (g.close)
      for (let i = 0; i < 4; i++) g.box(x + (i / 3 - 0.5) * v * 0.8, 3.0, 0, v * 0.17, 0.16, 0.05, { no: 'z', under: true }); // prettier-ignore
    else g.quad([x - v / 2, 3.0, 0.015], [x + v / 2, 3.0, 0.015], [x + v / 2, 3.16, 0.015], [x - v / 2, 3.16, 0.015]);
  }
  g.solid(true);
};
// the upper storey: windows between pilasters, balusters below them, garlands above
function storey(g, H, { wall, trim, pick }) {
  const { w, h2: h, up } = H, W = windows(H); // prettier-ignore
  g.solid(false);
  wall();
  if (up === 'loggia') {
    // a veranda behind arches, its wall and doors set back
    pierced(g, w, h, W, 0.34);
    wall({ age: 0.2 }).quad([-w / 2, 0, -1.6], [w / 2, 0, -1.6], [w / 2, h, -1.6], [-w / 2, h, -1.6], { ao: 0.55 });
    for (const o of W) g.at(o.x, 0.1, -1.58, 0, 1, (g) => sash(g, o.w * 0.7, 2.2, 2, 4, H.shutter, (H.seed * 0.23) % 1, 0.02)); // prettier-ignore
  } else pierced(g, w, h, W, 0.2);
  trim();
  mould(g, -w / 2, w / 2, -0.04, STRING);
  if (H.pil) {
    const k = H.pil === 'round' ? 0.3 : 0.32;
    g.both((g) => pilaster(g, w / 2 - k * 0.62, k, h - 0.3, H.pil));
    if (up === 'three' || up === 'loggia') for (let i = 1; i < W.length; i++) pilaster(g, (W[i].x + W[i - 1].x) / 2, k * 0.72, h - 0.3, H.pil === 'round' ? 'round' : 'flat', up === 'loggia' ? 0.02 : 0); // prettier-ignore
    if (up === 'pairs') pilaster(g, 0, k * 0.8, h - 0.3, 'flat');
  }
  W.forEach((o, i) => {
    g.push().move(o.x, o.y, 0);
    const spring = o.h - (o.rise || 0), shut = (H.seed * 5 + i * 3) % 7; // prettier-ignore
    if (up === 'deco') {
      sash(g, o.w, o.h, 4, 4, 0xd8d8d0, (H.seed * 0.19 + i * 0.3) % 1);
      trim().box(0, o.h + 0.05, 0, o.w + 0.5, 0.12, 0.7, { no: 'z', under: true }).box(0, -0.12, 0, o.w + 0.16, 0.12, 0.2, { no: 'z', under: true }); // prettier-ignore
    } else if (up === 'loggia') {
      trim().box(0, 0.86, -0.12, o.w, 0.1, 0.2, { under: true, no: 'z' });
      g.push().move(0, 0.06, 0), balusters(g, -o.w / 2, o.w / 2, 0.8, { mat: 'paint', colour: H.trim, z: -0.12 }), g.pop(); // prettier-ignore
      trim(), archivolt(g, { x: 0, y: spring, w: o.w, rise: o.rise }, 0.1); // prettier-ignore
    } else {
      if (H.win === 'sash' || shut === 6) sash(g, o.w, spring, 2, o.h > 1.6 ? 4 : 3, H.shutter, (H.seed * 0.19 + i * 0.37) % 1);
      if (H.win === 'louvre') {
        // some leaves stand ajar, some shut, as people live
        const open = shut === 6 ? 172 : shut === 5 ? 64 : 0;
        if (!open || o.w > 0.5) for (const s of [-1, 1]) g.push().move((s * o.w) / 2, 0.02, open > 90 ? 0.03 : -0.08).turn(s * open), leaf(g, -s, o.w / 2, spring - 0.04, H.shutter), g.pop(); // prettier-ignore
        if (open === 64) g.ink('room', 0x4a3a2c, { seed: 0.4 }).quad([-o.w / 2, 0, -0.19], [o.w / 2, 0, -0.19], [o.w / 2, spring, -0.19], [-o.w / 2, spring, -0.19]); // prettier-ignore
      }
      if (o.rise) g.push().move(0, spring, 0), fanlight(g, o.w / 2, o.rise, H.shutter, H.stained, H.seed + i), g.pop(), trim(), archivolt(g, { x: 0, y: spring, w: o.w, rise: o.rise }, 0.085); // prettier-ignore
      trim();
      if (up !== 'band') g.box(0, -0.1, 0, o.w + 0.2, 0.1, 0.2, { no: 'z', under: true });
      if (!o.rise && up !== 'band') {
        // a moulded head, in some houses a small gable
        g.box(0, o.h + 0.02, 0, o.w + 0.12, 0.09, 0.09, { no: 'z' }).box(0, o.h + 0.11, 0, o.w + 0.26, 0.08, 0.18, { no: 'z', under: true }); // prettier-ignore
        if (H.hood) g.plate([[-o.w / 2 - 0.13, o.h + 0.19], [o.w / 2 + 0.13, o.h + 0.19], [0, o.h + 0.19 + o.w * 0.3]], 0.07, 0.12, { back: false }); // prettier-ignore
      }
    }
    // under the sill: balusters in a panel, or stucco
    if (o.y > 0.5 && up !== 'band' && up !== 'deco') {
      const q = o.w / 2 + 0.02;
      if (H.rail === 'green' || H.rail === 'white') {
        g.ink('room', 0x3a4a40, { seed: 0.9 }).quad([-q, -0.5, 0.012], [q, -0.5, 0.012], [q, -0.12, 0.012], [-q, -0.12, 0.012]);
        g.push().move(0, -0.49, 0.03), balusters(g, -q, q, 0.37, H.rail === 'green' ? {} : { mat: 'paint', colour: H.trim }), g.pop(); // prettier-ignore
      } else if (H.rail === 'iron') ironRail(g, o.w + 0.24, 0.72, -0.02);
      else if (H.swags)
        g.ink('stucco', H.accent ?? H.trim, { age: 0.25, glow: 0.5 }).box(0, -0.48, 0, o.w * 0.96, 0.34, 0.07, { no: 'z' }); // prettier-ignore
      else trim().box(0, -0.46, 0, o.w * 0.96, 0.3, 0.05, { no: 'z' });
    }
    g.pop();
  });
  if (up === 'band') {
    // a wall of timber: posts between the leaves, a row of vents below, as in the oldest houses
    g.ink('teak', H.shutter, { age: 0.35, glow: 0.3 }).box(0, 0.92, 0, w - 0.6, 0.13, 0.13, { no: 'z', under: true }).box(0, 1.05 + h - 1.75, 0, w - 0.6, 0.13, 0.13, { no: 'z', under: true }); // prettier-ignore
    trim().box(0, 0.24, 0, w - 0.9, 0.58, 0.05, { no: 'z' });
    g.push().move(0, 0.3, 0.05), balusters(g, -w / 2 + 0.6, w / 2 - 0.6, 0.46, { every: 0.24 }), g.pop(); // prettier-ignore
  }
  if (up === 'deco') {
    trim();
    for (const y of [0.3, 0.42, 0.54]) g.box(0, y, 0, w - 0.1, 0.05, 0.07, { no: 'z', under: true });
    for (const x of w > 6.6 ? [-w / 6 + 0.1, w / 6 - 0.1] : [0]) g.box(x, 0.1, 0, 0.24, h + 0.5, 0.42, { no: 'z', under: true });
  }
  if (up === 'venetian') {
    trim();
    for (const s of [-1, 1]) pilaster(g, s * w * 0.192, 0.2, h - 1.0 - w * 0.0, 'round', 0.02);
    ironRail(g, w * 0.86, 0.95, 0.5, true);
  }
  // garlands between the windows and the cornice
  if (H.swags && up !== 'band' && up !== 'deco') {
    g.ink('plain', H.accent ?? H.trim, { age: 0.2, glow: 0.5 });
    const Y = h - 0.42;
    if (up === 'venetian' || H.round)
      for (let i = 1; i < W.length; i++) g.at((W[i].x + W[i - 1].x) / 2, Y - 0.1, 0.02, 0, 1, (g) => H.pil ? g.ball(0, 0, 0.02, 0.01) : swag(g, 0.5, 0.22, 0.05)); // prettier-ignore
    else for (const o of W) g.at(o.x, Y - (H.hood ? -0.1 : 0.02), 0.02, 0, 1, (g) => swag(g, min(1.5, o.w * 1.15), 0.2));
  }
  void pick;
  g.solid(true);
}
// a balcony's rail of wrought iron, w wide, standing out from the wall; deep: a slab under it to stand on
function ironRail(g, w, h, out = 0, deep = false) {
  if (deep) {
    g.ink('paint', 0xe8e2d4, { age: 0.4, glow: 0.4 }).box(0, 0.32, out / 2, w, 0.12, out, { under: true, no: 'z' });
    for (const x of g.close ? [-0.42, 0, 0.42] : [-0.42, 0.42])
      g.box(x * w, 0.05, 0.14, 0.12, 0.27, 0.28, { no: 'zY', under: true });
  }
  g.push().move(0, deep ? 0.44 : 0, deep ? out - 0.04 : 0.12);
  g.ink('metal', 0x2a3432, { age: 0.2 });
  const n = round(w / (g.close ? 0.13 : 0.26));
  g.box(0, h - 0.04, 0, w, 0.04, 0.05, { under: true }).box(0, 0.05, 0, w, 0.025, 0.03, { under: true });
  for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * w, 0, 0, 0.018, h, 0.018, { no: 'zY' });
  if (g.close) for (let i = 0; i < n; i += 2) g.push().move(((i + 1) / n - 0.5) * w, h * 0.5, 0).tilt(90).round([[0.075, -0.008], [0.075, 0.008], [0.055, 0.008], [0.055, -0.008]], 8).pop(); // prettier-ignore
  if (deep) g.both((g) => g.beam([w / 2, h - 0.02, 0], [w / 2, h - 0.02, -out], 0.04, 0.04));
  g.pop();
}
// the outline of what stands over the cornice, or null
function outline(H) {
  const { w, h1, h2 } = H, y = h1 + h2 + 0.3, a = w / 2, k = min(1, w / 6); // prettier-ignore
  if (H.top === 'pediment') return [[-a, y], [a, y], [a, y + 0.75], [a * 0.52, y + 0.75], [a * 0.52, y + 0.95], ...arc(0, y + 0.95, a * 0.44, 0.95 * k, 8).reverse(), [-a * 0.52, y + 0.95], [-a * 0.52, y + 0.75], [-a, y + 0.75]]; // prettier-ignore
  if (H.top === 'steps') return [[-a, y], [a, y], [a, y + 0.7], [a * 0.62, y + 0.7], [a * 0.62, y + 1.05], [a * 0.32, y + 1.05], [a * 0.32, y + 1.5], [-a * 0.32, y + 1.5], [-a * 0.32, y + 1.05], [-a * 0.62, y + 1.05], [-a * 0.62, y + 0.7], [-a, y + 0.7]]; // prettier-ignore
  if (H.top === 'scroll') {
    const S = [[1, 0.6], [0.94, 0.78], [0.8, 0.72], [0.68, 0.76], [0.6, 0.98], [0.56, 1.22], [0.42, 1.3], [0.34, 1.36], [0.24, 1.6], [0.1, 1.78], [0, 1.82]]; // prettier-ignore
    return [[-a, y], [a, y], ...S.map(([x, q]) => [x * a, y + q * k]), ...S.slice(0, -1).reverse().map(([x, q]) => [-x * a, y + q * k])]; // prettier-ignore
  }
  return null;
}
function crown(g, H, { y2, wall, trim }) {
  const { w } = H, y = y2 + 0.3, a = w / 2; // prettier-ignore
  g.solid(false);
  trim();
  mould(g, -a, a, y2 - 0.14, CORNICE);
  if (g.close) {
    // a row of teeth under the cornice
    const n = round(w / 0.24);
    for (let i = 0; i < n; i++) g.box(((i + 0.5) / n - 0.5) * w, y2 - 0.14, 0.05, 0.11, 0.13, 0.1, { no: 'zY', under: true });
  }
  const P = outline(H);
  if (P) {
    wall();
    g.plate(P, -0.1, 0.2);
    trim();
    // the edge along its top stands out a little
    const E = P.slice(2);
    for (let i = 0; i + 1 < E.length; i++) {
      const [p, q] = [E[i], E[i + 1]];
      if (abs(p[0] - q[0]) < 0.02) continue;
      g.quad([q[0], q[1] - 0.1, 0.05], [p[0], p[1] - 0.1, 0.05], [p[0], p[1] + 0.04, 0.05], [q[0], q[1] + 0.04, 0.05], { E: false }); // prettier-ignore
      g.quad([q[0], q[1] + 0.04, 0.05], [p[0], p[1] + 0.04, 0.05], [p[0], p[1] + 0.04, -0.25], [q[0], q[1] + 0.04, -0.25], { E: false }); // prettier-ignore
    }
    if (H.top === 'steps') {
      for (const x of [-0.16, 0, 0.16]) g.box(x * w * 0.5, y + 0.1, 0, 0.12, 1.55, 0.14, { no: 'z', under: true });
      g.both((g) => g.box(a - 0.14, y, 0, 0.28, 0.95, 0.3));
    } else {
      // a wreath with ribbons, stucco leaves to its sides
      const cy = y + (H.top === 'scroll' ? 0.95 : 0.95), r = H.top === 'scroll' ? 0.3 : 0.32; // prettier-ignore
      g.ink('stucco', H.accent ?? H.trim, { age: 0.2, glow: 0.5 }).push().move(0, cy, 0).tilt(90).round([[r, 0], [r, 0.05], [r * 0.7, 0.09], [r * 0.62, 0.03], [0, 0.05]], 14).pop(); // prettier-ignore
      g.ink('plain', H.trim, { age: 0.2, glow: 0.5 });
      g.at(0, cy + 0.12, 0.03, 0, 1, (g) => swag(g, a * 0.72, 0.42, 0.06));
      g.both((g) => {
        g.at(a * 0.76, y + 0.42, 0.02, 0, 1, (g) => swag(g, a * 0.34, 0.16, 0.045));
        trim();
        // urns on the corner piers
        g.box(a - 0.17, y, 0, 0.34, 0.8 * (H.top === 'scroll' ? min(1, w / 6) * 0.78 : 1), 0.34);
        g.push().move(a - 0.17, y + 0.8 * (H.top === 'scroll' ? min(1, w / 6) * 0.78 : 1), 0).round([[0.09, 0], [0.06, 0.08], [0.17, 0.26], [0.16, 0.36], [0.08, 0.42], [0.05, 0.52], [0, 0.6]], 10).pop(); // prettier-ignore
      });
    }
  }
  if (H.top === 'balusters') {
    const n = w > 7 ? 3 : 2, q = w / n; // prettier-ignore
    trim();
    g.box(0, y, 0, w, 0.12, 0.26, { no: 'xX' }).box(0, y + 0.66, 0, w, 0.12, 0.3, { under: true, no: 'xX' });
    for (let i = 0; i <= n; i++) {
      const x = max(-a + 0.15, min(a - 0.15, -a + i * q));
      g.box(x, y, 0, 0.3, 0.86, 0.32);
      if (i % n === 0 || g.close) g.push().move(x, y + 0.86, 0).round([[0.09, 0], [0.06, 0.07], [0.16, 0.22], [0.13, 0.34], [0, 0.42]], 9).pop(); // prettier-ignore
      if (i < n) g.push().move(0, y + 0.12, 0), balusters(g, -a + i * q + 0.18, -a + (i + 1) * q - 0.18, 0.54, H.rail === 'green' ? {} : { mat: 'paint', colour: H.trim, every: 0.24 }), g.pop(), trim(); // prettier-ignore
    }
  }
  if (H.top === 'eaves' && g.close) {
    // the ends of the rafters under the eaves
    g.ink('teak', H.shutter, { age: 0.4 });
    const n = round(w / 0.6);
    for (let i = 0; i < n; i++) g.beam([((i + 0.5) / n - 0.5) * w, y2 + 0.3, 0.05], [((i + 0.5) / n - 0.5) * w, y2 + 0.05, 0.56], 0.07, 0.1); // prettier-ignore
  }
  g.solid(true);
}
