// What every near house is put together from: colours, windows, doors, roofs, stairs. The colours and the way walls are divided are those of
// js/shade/low.js, so a painted house and the built one that takes its place look the same from the street.
//
// A house `b` as js/th/houses/plot.js hands it over (metres; x east and z south from the middle of the cell):
//   k, st, s, reg   kind, style, seed, part of the country (rules.js)       H, f   height and the shape of its roof: form()
//   x, y, z, yaw    middle, height of the floor, and for a box the way its length points          L, W   length and width
//   drop            how far the ground falls away below the floor            rc     colour of the roof from the air, linear
//   walls           { x, z, nx, nz, l, yaw, face, front, kerb, free, edge }: middle, outward normal, length; kerb: metres to the street, 99 for none;
//                   free: metres to the next house, up to 9
//   tris            for outlines: corners of the flat roof
import { M } from './mason.js';
import { h11, roofLook, S0, S1, S2, S5, SHEET_INK } from './rules.js';
import * as T from './things.js';
import { rnd, unitKey, lay, upperStyle, owner, HIGH } from '../../shade/low.js';
export { M, S0, S1, S2, S5, h11, rnd, unitKey, lay, upperStyle, owner, HIGH };
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const dim = (c, k) => c.map((v) => v * k);
const frac = (v) => v - Math.floor(v);
export const h21 = (x, y) => {
  let a = frac(x * 0.1031),
    b = frac(y * 0.1031),
    c = a;
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return frac((a + b) * c);
};
// ---- colours of low.js, linear ----
const PAINT = [[0.74, 0.69, 0.56], [0.72, 0.58, 0.38], [0.64, 0.64, 0.61], [0.8, 0.64, 0.36], [0.5, 0.7, 0.55], [0.78, 0.54, 0.47], [0.44, 0.63, 0.74], [0.79, 0.78, 0.73], [0.74, 0.7, 0.46], [0.48, 0.47, 0.45], [0.68, 0.44, 0.28], [0.71, 0.62, 0.55], [0.33, 0.58, 0.55]]; // prettier-ignore
export const housePaint = (r) => PAINT[Math.min(12, Math.floor(r * 13))];
export const woodPaint = (r) => (r < 0.22 ? [0.1, 0.22, 0.16] : r < 0.4 ? [0.26, 0.13, 0.06] : r < 0.54 ? [0.12, 0.24, 0.32] : r < 0.68 ? [0.44, 0.32, 0.18] : r < 0.84 ? [0.38, 0.44, 0.38] : [0.55, 0.5, 0.4]); // prettier-ignore
export const timber = (r) => (r < 0.3 ? [0.24, 0.13, 0.07] : r < 0.55 ? [0.32, 0.25, 0.185] : r < 0.72 ? [0.17, 0.1, 0.065] : r < 0.84 ? [0.36, 0.22, 0.12] : r < 0.92 ? [0.26, 0.34, 0.3] : [0.42, 0.47, 0.5]); // prettier-ignore
export const TRIM = [[0.52, 0.53, 0.53], [0.1, 0.09, 0.08], [0.42, 0.33, 0.2]]; // prettier-ignore

// ---- what the walls are made of ----
export const plaster = (m, b, c, dirt = 0.7) => {
  const s = Math.floor(b.s * 65535);
  return m.ink(c, M.wall, s >> 8, s & 255, Math.min(255, b.f.wt * 4), Math.min(139, dirt * 127));
};
// the bare side of a row: brick shows through where the render has gone
// in the country more than half of them were painted with the house, two in five of those darker up to the hip; the same in shopWall() of low.js
export const kept = (b) => b.reg > 0 && h11(b.s * 29.3 + 2.1) < 0.6;
export const party = (m, b) => {
  const s = Math.floor(b.s * 65535);
  if (kept(b)) return plaster(m, b, mix(housePaint(h11(b.s * 47 + 1)), [0.47, 0.45, 0.42], 0.18), 0.85);
  return m.ink(mix(housePaint(h11(b.s * 47 + 1)), [0.47, 0.45, 0.42], 0.55), M.wall, s >> 8, s & 255, Math.min(255, b.f.wt * 4), 146); // prettier-ignore
};
export const boards = (m, b, c, w = 19, old = 95) => m.ink(c, M.wood, b.s * 255, w, old);
// one of the leaves an old wooden front is closed with, some 40 cm wide, its boards upright: the i-th from the left, from a = [x, z] to b.
// c: colour as bytes, seed: 0 .. 255. Shut for good it is drawn by shops.js, on its way by roll.js: both must look the same
export const LEAF = 0.42;
export const leaves = (half) => Math.max(2, Math.round(half / LEAF)); // to each side
export function leaf(m, [ax, az], [bx, bz], y0, y1, c, i, seed, w = LEAF) {
  const u = i * LEAF + seed / 40,
    k = 0.8 + 0.4 * h11(seed * 0.37 + i * 5.3);
  m.ink(
    c.map((v) => k * (v / 255) ** 2.2),
    M.wood,
    seed,
    13,
    120,
  );
  m.quad([bx, y0, bz], [bx, y1, bz], [ax, y1, az], [ax, y0, az], [y0, u, y1, u + w * 0.97]);
}
export const iron = (m, c, s, rust = 150, rib = 19) => m.ink(c, M.sheet, s * 255, rust, rib);
export const concrete = (m, c = [0.4, 0.385, 0.355]) => m.ink(c, M.yard, 0);
// glass with a room behind it: r picks the room, as upstairs() in low.js does
export const glass = (m, r, tint = 0, kind = 0) => {
  const q = Math.floor(Math.max(0, Math.min(0.9999, r)) * 65535);
  return m.ink(0xffffff, M.pane, q >> 8, q & 255, tint, kind);
};

// ---- openings ----
// A window in its frame at z: n wings side by side, light: height of a row of fanlights over them, fine: with a frame one can touch.
// Glass and frame are two layers when seen from afar.
export function window(
  m,
  x0,
  x1,
  y0,
  y1,
  z,
  { trim = TRIM[0], n = 2, r = 0.5, tint = 0, kind = 0, light = 0, fine = true, w = 0.05 } = {},
) {
  const yl = light ? y1 - light : y1,
    st = (x1 - x0) / n,
    Z = z + 0.012;
  const pane = (a, b, c, d, q) => {
    const u0 = (a - x0) / (x1 - x0),
      u1 = (b - x0) / (x1 - x0),
      v0 = (c - y0) / (y1 - y0),
      v1 = (d - y0) / (y1 - y0);
    glass(m, q, tint, kind).quad([a, c, Z], [b, c, Z], [b, d, Z], [a, d, Z], [u0, v0, u1, v1]);
  };
  for (let i = 0; i < n; i++) {
    const a = x0 + i * st + w * 0.7,
      b = x0 + (i + 1) * st - w * 0.7;
    pane(a, b, y0 + w, yl - w, r);
    if (light) pane(a, b, yl + w * 0.6, y1 - w, r);
  }
  m.ink(trim, M.plain, 0, 90);
  if (!fine) {
    // from afar the frame lies beside the glass, not behind it: at a hundred metres nobody can tell which of two layers is in front
    for (let i = 0; i <= n; i++) m.wall(i ? x0 + i * st - w * 0.7 : x0, i < n ? x0 + i * st + w * 0.7 : x1, y0, y1, Z);
    for (let i = 0; i < n; i++) {
      const a = x0 + i * st + w * 0.7,
        b = x0 + (i + 1) * st - w * 0.7;
      m.wall(a, b, y0, y0 + w, Z).wall(a, b, y1 - w, y1, Z);
      if (light) m.wall(a, b, yl - w, yl + w * 0.6, Z);
    }
    return m;
  }
  const t = 0.035;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * st;
    m.box(i ? x - w * 0.7 : x0, i < n ? x + w * 0.7 : x1, y0, y1, z, z + t + (i % 2) * 0.02, 'dub');
  }
  m.box(x0, x1, y0, y0 + w, z, z + t, 'dblr').box(x0, x1, y1 - w, y1, z, z + t, 'ublr');
  if (light) m.box(x0, x1, yl - w * 0.6, yl + w * 0.6, z, z + t, 'blr');
  return m;
}
// a door of n leaves with panels, y1 high, at z, looking out
export function door(m, x0, x1, y1, z, c, { n = 1, r = 0.4, fine = true, open = 0 } = {}) {
  const st = (x1 - x0) / n;
  // the dark behind the joints: through the bare gap one saw the daylight on the far side of the house
  if (fine && !open) m.ink([0.03, 0.028, 0.025], M.plain).wall(x0, x1, 0, y1 + 0.02, z - 0.012);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * st,
      left = i < n / 2;
    if (open && fine) {
      // ajar: a dark room behind, the leaf turned inwards, and before it the steel grille that is always locked: one sees in and does not walk in
      m.ink([0.03, 0.028, 0.025], M.plain).wall(a, a + st, 0, y1, z - 0.02);
      m.put(left ? a : a + st, 0, z, left ? 1.35 : -1.35, (m) => m.ink(c, M.wood, r * 255, 14, 40, 255).box(left ? 0 : -st, left ? st : 0, 0.01, y1, -0.03, 0.01)); // prettier-ignore
      continue;
    }
    m.ink(c, M.wood, r * 255, 14, 40, 255).wall(a + 0.006, a + st - 0.006, 0.01, y1, z);
    if (!fine) continue;
    for (const [p, q] of [
      [0.12, 0.44],
      [0.5, 0.94],
    ])
      // prettier-ignore
      m.ink(dim(c, 0.72), M.wood, r * 255, 14, 40, 255).box(a + st * 0.17, a + st * 0.83, y1 * p, y1 * q, z, z + 0.014, 'db');
    m.ink(0x9a8a5a, M.steel).block(left && n > 1 ? a + st - 0.07 : a + (n > 1 ? 0.07 : st - 0.08), 0.98, z + 0.03, 0.03, 0.12, 0.05, 'b'); // prettier-ignore
  }
  if (open && fine) bars(m, x0, x1, 0.02, y1, z + 0.02, Math.floor(r * 9999), false);
  return m;
}
export const bars = (m, x0, x1, y0, y1, z, key, two = true) => {
  const k = rnd(key, 19),
    c = k < 0.3 ? [0.55, 0.55, 0.53] : k < 0.6 ? [0.07, 0.07, 0.07] : [0.12, 0.22, 0.17];
  m.ink(c, M.bars, k * 255, 11.5, 46, k < 0.4 ? 1 : 0).wall(x0, x1, y0, y1, z);
  if (two) m.back(x0, x1, y0, y1, z - 0.004);
  return m;
};
export const SHUTTER = [[0.4, 0.41, 0.42], [0.14, 0.25, 0.4], [0.15, 0.3, 0.24], [0.52, 0.47, 0.38], [0.44, 0.16, 0.12]]; // prettier-ignore
export const shutterInk = (hs, jt) => SHUTTER[hs < 0.34 || jt < 0.35 ? 0 : jt < 0.55 ? 1 : jt < 0.72 ? 2 : jt < 0.86 ? 3 : 4];

// steps from a floor at y = 0 down to where the ground must be, going out from z0; w wide about x
/** Floors lie one low step above the ground, so that it never shows through them */
export const FLOOR = 0.13;
// Where the heights of the ground are known they reach it, whatever `down` says; further out than `room` they turn and go on along the wall
export function steps(m, x, z0, w, down, c = [0.42, 0.4, 0.37], room = 99) {
  if (m.land) {
    let n = 0;
    while (n < 40 && (n + 1) * -0.17 - 0.2 > m.ground(x, z0 + (n + 0.5) * 0.29, -down)) n++;
    if (n && n * 0.29 > room) {
      const L = Math.max(0.6, Math.min(1.1, room)),
        [dir] = way(m, x, z0 + L / 2, 0),
        X = x - (dir * w) / 2;
      concrete(m, c).box(x - w / 2, x + w / 2, m.ground(x, z0 + L / 2, -down) - 1.5, -0.01, z0, z0 + L, 'db');
      m.solid(x - w / 2, x + w / 2, z0, z0 + L, -down - 0.4, -0.01, 1);
      flight(m, X + dir * w, z0, L, 0, dir, c);
      return m;
    }
    concrete(m, c);
    for (let i = 0; i < Math.max(n, 1); i++) {
      const y = -i * 0.17 - 0.01,
        z = z0 + i * 0.29,
        low = Math.min(y - 0.2, m.ground(x - w / 2, z + 0.29, -down) - 1.5, m.ground(x + w / 2, z + 0.29, -down) - 1.5);
      m.box(x - w / 2, x + w / 2, low, y, i ? z : z0, z + 0.29, 'db');
      m.solid(x - w / 2, x + w / 2, z - 0.02, z + 0.29, low, y, 1);
    }
    return m;
  }
  if (down > 0.9 && w > 2) w = Math.max(1.6, w * 0.45); // up a high foundation goes a stair, not a grandstand
  const n = Math.max(1, Math.ceil(Math.min(down, 2.4) / 0.17));
  concrete(m, c);
  for (let i = 0; i < n; i++) {
    const y = -i * 0.17 - 0.01;
    m.box(
      x - w / 2,
      x + w / 2,
      y - 0.17 - (i === n - 1 ? 0.5 + Math.max(0, down - n * 0.17) : 0),
      y,
      z0,
      z0 + (i + 1) * 0.29,
      'db',
    );
    m.solid(x - w / 2, x + w / 2, z0 + i * 0.29 - 0.02, z0 + (i + 1) * 0.29, y - 0.17, y, 1); // no seam to fall through
  }
  return m;
}
// how many steps it takes along a wall from x at height y to the ground: [1 or -1, the shorter way; how many]
export function way(m, x, z, y, dir = 0) {
  const go = (d) => {
    let n = 0;
    while (n < 60 && y - (n + 1) * 0.18 - 0.1 > m.ground(x + d * (n + 0.5) * 0.28, z, -9)) n++;
    return n;
  };
  if (dir) return [dir, go(dir)];
  const a = go(1),
    b = go(-1);
  return a <= b ? [1, a] : [-1, b];
}
// a flight of solid steps along the wall from x, z0 to z0 + w, from y down to the ground, a rail on its outer side
export function flight(m, x, z0, w, y, dir, c = [0.42, 0.4, 0.37]) {
  const n = way(m, x, z0 + w / 2, y, dir)[1],
    X = (i) => x + dir * i * 0.28;
  concrete(m, c);
  for (let i = 0; i < n; i++) {
    const a = Math.min(X(i), X(i + 1)),
      e = a + 0.28,
      top = y - (i + 1) * 0.18,
      low = Math.min(top - 0.2, m.ground(a + 0.14, z0 + w, -9) - 1.5, m.ground(a + 0.14, z0, -9) - 1.5);
    m.box(a, e, low, top, z0, z0 + w, dir > 0 ? 'dbl' : 'dbr').solid(a - 0.01, e + 0.01, z0, z0 + w, low, top, 1);
  }
  if (n < 3) return n;
  m.ink([0.5, 0.51, 0.5], M.steel);
  const z = z0 + w - 0.06,
    at = (i) => y - i * 0.18;
  for (const h of [0.9, 0.5]) m.rod([X(0.5), at(0.5) + h, z], [X(n - 0.5), at(n - 0.5) + h, z], h > 0.8 ? 0.025 : 0.014, 5);
  for (let i = 0, k = Math.max(1, Math.round(n / 5)); i <= k; i++) {
    const q = 0.5 + ((n - 1) * i) / k;
    m.rod([X(q), at(q) - 0.2, z], [X(q), at(q) + 0.9, z], 0.02, 5);
  }
  return n;
}
export const risers = (h) => Math.max(2, Math.ceil(h / 0.21 - 0.01));
// where stairs from height 0 of the frame meet the ground, which lies at `low` at its lowest: at(run) is the place of their foot, [x, z]
// how far a landing with its stair along the wall comes out: narrower where the street runs close by
export const alongside = (w, most) => Math.max(0.72, Math.min(most, w.edge - 0.1));
export function meets(m, low, at) {
  let y = low;
  for (let i = 0; i < 6; i++) y = Math.min(-0.3, Math.max(low - 3, m.ground(...at(risers(-y) * 0.24), low) - 0.03));
  return y;
}
// open stairs of timber or concrete from the ground at y0 up to y1, climbing towards -z; foot at z0; rails on both sides. Returns where they end
export function stairs(m, x, z0, w, y0, y1, c, { run = 0.24, rail = true, solid = false, base = y0 } = {}) {
  base = Math.min(base, y0);
  const n = risers(y1 - y0), // two at once must stay below the highest step one takes (STEP in js/play/walk.js)
    h = (y1 - y0) / n,
    end = z0 - n * run;
  m.ink(c, solid ? M.yard : M.wood, solid ? 0 : 40, 24, 110);
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 1) * h,
      z = z0 - i * run;
    if (solid) m.box(x - w / 2, x + w / 2, y - h, y, z - run - 0.02, z, 'db');
    else {
      // the middle of every tread is worn bright by bare feet, fading out to its ends
      m.ink(c, M.wood, i * 23, 24, 110).box(x - w / 2, x + w / 2, y - 0.045, y, z - run - 0.02, z, 'u');
      const at = m.n,
        k = 0.25 + 0.2 * h11(i * 3.7);
      m.top(x - w / 2, x, z - run - 0.02, z, y).top(x, x + w / 2, z - run - 0.02, z, y);
      for (const e of [1, 2, 4, 7]) for (const [q, v] of [0.72, 0.66, 0.56].entries()) m.c[(at + e) * 4 + q] += (v * 255 - m.c[(at + e) * 4 + q]) * k; // prettier-ignore
    }
    m.solid(x - w / 2, x + w / 2, z - run - 0.02, z, base, y, 1); // base: the lowest ground, where the slope falls away under them
  }
  m.ink(c, solid ? M.yard : M.wood, solid ? 0 : 40, 24, 110);
  for (const s of [-1, 1]) {
    const X = x + (s * w) / 2;
    m.rod([X, y0 - 0.05, z0 + 0.03], [X, y1 - 0.03, end], 0.05, 4);
    if (!rail) continue;
    m.rod([X, y0 + 0.92, z0 - 0.05], [X, y1 + 0.9, end], 0.032, 5);
    for (let i = 0; i <= 3; i++) {
      const t = i / 3,
        z = z0 - 0.05 + (end - z0 + 0.05) * t,
        y = y0 + (y1 - y0) * t;
      m.rod([X, y - 0.02, z], [X, y + 0.92, z], i % 3 ? 0.02 : 0.04, 4);
    }
  }
  return end;
}
// railing from x0 to x1 at z, standing on y
export function railing(m, x0, x1, y, z, c, h = 0.95, wooden = false, fine = true) {
  const ink = () => (wooden ? m.ink(c, M.wood, 60, 9, 110) : m.ink(c, M.plain, 60, 110));
  if (!fine) {
    ink().box(x0, x1, y + h - 0.06, y + h, z - 0.03, z + 0.03, 'dlrb');
    m.ink(c, M.bars, 60, wooden ? 15 : 12, 200, 0).wall(x0, x1, y, y + h - 0.06, z);
    return m.solid(x0, x1, z - 0.05, z + 0.05, y, y + h);
  }
  ink()
    .box(x0, x1, y + h - 0.06, y + h, z - 0.03, z + 0.03, '')
    .box(x0, x1, y + 0.1, y + 0.14, z - 0.02, z + 0.02, '');
  const n = Math.max(1, Math.round((x1 - x0) / 1.6));
  for (let i = 0; i <= n; i++) m.block(x0 + ((x1 - x0) * i) / n, y, z, 0.07, h, 0.07, 'du');
  m.ink(c, M.bars, 60, wooden ? 15 : 12, 200, 0)
    .wall(x0, x1, y + 0.12, y + h - 0.05, z)
    .back(x0, x1, y + 0.12, y + h - 0.05, z);
  return m.solid(x0, x1, z - 0.05, z + 0.05, y, y + h);
}

// ---- roofs ----
// one slope: corners [x, y, z], first two along the eaves, counter-clockwise from above
function plane(m, look, ...P) {
  const [a, c] = P,
    l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1,
    ux = (c[0] - a[0]) / l,
    uz = (c[2] - a[2]) / l,
    uv = P.map((p) => {
      const q = (p[0] - a[0]) * ux + (p[2] - a[2]) * uz;
      return [q, Math.hypot(p[0] - a[0] - ux * q, p[1] - a[1], p[2] - a[2] - uz * q)];
    }),
    top = Math.max(...uv.map((q) => q[1]));
  for (const q of uv) q[1] = top - q[1];
  look();
  for (let i = 2; i < P.length; i++) m.face(P[0], P[i - 1], P[i], [uv[0], uv[i - 1], uv[i]]);
}
// The roof of a box, in the frame of the house (x along its length, z across, y = 0 the floor), with the corners of BOX_VS in js/shade/box.js
export function roof(m, b, fine) {
  const { L, W, f, k, st, s } = b,
    { hr, rl, ov, wt } = f;
  if (hr <= 0) return flat(m, b, fine);
  const { sheet, thatch, kd, ink } = roofLook(k, st, s, b.rc, W),
    old = 0.4 + 0.6 * h11(s * 9.1),
    kind = k === 1 && st === S1.TEAK ? 2 : h11(s * 3.3) < 0.55 ? 1 : 0,
    wood = dim(timber(h11(s * 5.1)), 0.8),
    look = () => (thatch ? m.ink(ink, M.thatch, s * 255, 0) : sheet ? m.ink(ink, M.sheet, s * 255, Math.min(200 * old * (kd < 0.64 ? 1 : 0.6), W > 13 ? 95 : 255), 19) : m.ink(ink, M.rooftile, s * 255, 230 * old, kind)),
    under = () => (thatch ? m.ink(dim(ink, 0.7), M.thatch, s * 255, 0) : sheet ? m.ink([0.3, 0.3, 0.29], M.sheet, s * 255, 120, 19) : m.ink(wood, M.wood, 9, 16, 80)),
    gab = rl > 0.49,
    X = L / 2 + (gab ? ov * 0.6 : ov),
    Z = W / 2 + ov,
    y0 = wt - (ov * hr) / (W / 2),
    y1 = wt + hr,
    R = gab ? X : rl * L,
    sky = m.sky,
    t = thatch ? 0.16 : sheet ? 0.04 : 0.07,
    A = [-R, y1, 0],
    B = [R, y1, 0],
    E = [[-X, y0, Z], [X, y0, Z], [X, y0, -Z], [-X, y0, -Z]]; // prettier-ignore
  const curved = k === 5 && st === S5.DOME;
  if (curved) {
    // an arch of sheets, same feet and same crown
    const n = fine ? 12 : 8;
    let q = null;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI,
        p = [Math.cos(a) * Z, y0 + Math.sin(a) ** 0.8 * (y1 - y0)];
      if (q) {
        look();
        m.quad([-X, q[1], q[0]], [X, q[1], q[0]], [X, p[1], p[0]], [-X, p[1], p[0]]);
        under();
        m.sky = sky * 0.4;
        m.quad([X, q[1] - 0.1, q[0]], [-X, q[1] - 0.1, q[0]], [-X, p[1] - 0.1, p[0]], [X, p[1] - 0.1, p[0]]);
        m.sky = sky;
      }
      q = p;
    }
    return m;
  }
  plane(m, look, E[0], E[1], B, A);
  plane(m, look, E[2], E[3], A, B);
  if (!gab) {
    plane(m, look, E[1], E[2], B);
    plane(m, look, E[3], E[0], A);
  }
  // underneath: only the part outside the walls is seen, unless the house is open
  m.sky = b.lamps || sky * 0.45;
  under();
  if (b.open) {
    m.quad([X, y0 - t, Z], [-X, y0 - t, Z], [-R, y1 - t, 0], [R, y1 - t, 0]);
    m.quad([-X, y0 - t, -Z], [X, y0 - t, -Z], [R, y1 - t, 0], [-R, y1 - t, 0]);
  } else if (ov > 0) {
    const w = W / 2 - 0.02,
      yw = wt - t + 0.02;
    m.quad([X, y0 - t, Z], [-X, y0 - t, Z], [-X, yw, w], [X, yw, w]).quad(
      [-X, y0 - t, -Z],
      [X, y0 - t, -Z],
      [X, yw, -w],
      [-X, yw, -w],
    );
    if (gab)
      for (const [p, q] of [
        [L / 2, X],
        [-X, -L / 2],
      ])
        // prettier-ignore
        m.quad([q, yw, w], [p, yw, w], [p, y1 - t, 0], [q, y1 - t, 0]).quad([p, yw, -w], [q, yw, -w], [q, y1 - t, 0], [p, y1 - t, 0]);
    else
      for (const g of [-1, 1])
        m.quad([g * X, y0 - t, -g * Z], [g * X, y0 - t, g * Z], [(g * L) / 2, yw, g * w], [(g * L) / 2, yw, -g * w]);
  }
  m.sky = sky;
  // boards along the eaves and up the verges, caps on the ridge, gutters
  const edge =
      k === 5
        ? [0.45, 0.45, 0.43]
        : (sheet && st !== S1.VILLA) || (k === 1 && (st === S1.TEAK || st === S1.STILT))
          ? dim(wood, 0.9)
          : h11(s * 4.4) < 0.4
            ? [0.62, 0.6, 0.55]
            : wood,
    th = thatch ? 0.2 : sheet || (k === 1 && st === S1.TEAK) ? 0.13 : 0.18;
  thatch ? m.ink(dim(ink, 0.85), M.thatch, 30, 0) : m.ink(edge, M.wood, 30, 40, 60, 255);
  const lip = y0 + 0.018; // over the edge of the roof, or a line of daylight shows between them
  m.box(-X, X, y0 - th, lip, Z - 0.02, Z + 0.012, 'lr').box(-X, X, y0 - th, lip, -Z - 0.012, -Z + 0.02, 'lr');
  for (const g of [-1, 1]) {
    if (!gab) {
      const e = g * (X + 0.012);
      m.side(e, -Z, Z, y0 - th, lip, g);
      continue;
    }
    for (const q of [-1, 1]) {
      const at = (d) => [[g * (X + d), y0 - th, q * Z], [g * (X + d), y1 - th * 0.8, 0], [g * (X + d), y1 + 0.03, 0], [g * (X + d), y0 + 0.02, q * Z]], // prettier-ignore
        [p, c, d, e] = at(0.012);
      g * q > 0 ? m.quad(p, c, d, e) : m.quad(c, p, e, d);
      if (!fine) continue;
      const [p2, c2, d2, e2] = at(-0.035);
      g * q > 0 ? m.quad(c2, p2, e2, d2) : m.quad(p2, c2, d2, e2);
    }
  }
  const cap = thatch ? dim(ink, 0.75) : sheet ? dim(ink, 0.9) : mix(ink, [0.45, 0.43, 0.4], 0.45),
    line = (a, c) =>
      m.ink(cap, thatch ? M.thatch : M.plain, 9, thatch ? 0 : 30).rod(a, c, thatch ? 0.15 : sheet ? 0.07 : 0.1, fine ? 6 : 4);
  line([-R, y1 - 0.015, 0], [R, y1 - 0.015, 0]);
  if (!gab) for (const [e, a] of [[E[0], A], [E[3], A], [E[1], B], [E[2], B]]) line(thatch ? e.map((v, i) => v + (a[i] - v) * 0.05) : e, a); // prettier-ignore
  if (fine && k !== 7 && !thatch && h11(s * 17.7) < 0.5) {
    m.ink([0.5, 0.51, 0.5], M.plain, 20, 110);
    for (const g of [1, -1]) {
      m.box(-X, X, y0 - 0.12, y0 - 0.02, g > 0 ? Z + 0.012 : -Z - 0.13, g > 0 ? Z + 0.13 : -Z - 0.012, 'ub');
      const x = (h11(s * 7 + g) < 0.5 ? -1 : 1) * (L / 2 - 0.1),
        foot = f.foot > 0.9 ? f.foot : 0.1;
      m.pipe([[x, y0 - 0.1, g * (Z + 0.07)], [x, y0 - 0.25, g * (W / 2 + 0.06)], [x, foot, g * (W / 2 + 0.06)]], 0.04, 5); // prettier-ignore
    }
  }
  return m;
}
// triangles under a gable, flush with the end walls; ink() sets the material
export function gables(m, b, ink) {
  const { L, W, f } = b;
  if (f.hr <= 0 || f.rl < 0.49) return m;
  const y = f.wt,
    h = f.hr * 0.985;
  for (const g of [-1, 1])
    m.put((g * L) / 2, 0, 0, (g * Math.PI) / 2, (m) => {
      ink(m);
      m.face([-W / 2, y, 0], [W / 2, y, 0], [0, y + h, 0]);
      // a vent of slats near the top
      if (W > 4) m.ink([0.2, 0.19, 0.17], M.shutter, 9, 0, 0).wall(-0.32, 0.32, y + h * 0.42, y + h * 0.42 + 0.4, 0.02);
    });
  return m;
}
const SLAB = (r) => (r < 0.44 ? [0.4, 0.385, 0.355] : r < 0.6 ? [0.28, 0.27, 0.255] : r < 0.7 ? [0.2, 0.32, 0.25] : r < 0.82 ? [0.54, 0.53, 0.5] : r < 0.92 ? [0.38, 0.23, 0.17] : [0.25, 0.33, 0.4]); // prettier-ignore
// what stands on a flat roof: the tank, a shelter of sheets over the back, the washing, pots, the machine of an air conditioner
function onRoof(m, w, W, r, fine, far) {
  const back = r(1) < 0.5 ? -1 : 1,
    x = w / 2 - 0.9;
  if (r(2) < 0.36) {
    const c = r(3) < 0.6 ? 0xaeb4b8 : 0x2f5f9a,
      h = 1.4 + 0.5 * r(4);
    m.put(-x, 0, back * (W / 2 - 1.1), 0, (m) => m.ink(c, M.steel).lathe([[0.52, 0.3], [0.52, 0.66 + h], [0.001, 0.92 + h]], fine ? 10 : 6)); // prettier-ignore
  }
  if (r(5) < 0.34 && W > 8) {
    const z0 = back * 0.6,
      z1 = back * (W / 2 - 0.3),
      a = Math.min(z0, z1),
      e = Math.max(z0, z1),
      c = SHEET_INK[Math.floor(r(6) * 5.99)];
    iron(m, c, r(7), 170).quad(
      [-w / 2 + 0.2, back > 0 ? 2.1 : 2.5, e],
      [w / 2 - 0.2, back > 0 ? 2.1 : 2.5, e],
      [w / 2 - 0.2, back > 0 ? 2.5 : 2.1, a],
      [-w / 2 + 0.2, back > 0 ? 2.5 : 2.1, a],
      null,
      true,
    );
    m.ink([0.36, 0.36, 0.35], M.steel);
    for (const p of [-w / 2 + 0.3, w / 2 - 0.3]) for (const z of [a + 0.1, e - 0.1]) m.block(p, 0, z, 0.07, 2.15, 0.07, 'du');
  } else if (r(8) < 0.4) m.ink([0.62, 0.62, 0.59], M.plain, 9, 40).block(x - 0.2, 0.1, -back * (W * 0.2), 0.8, 0.6, 0.35, '');
  if (!fine) return;
  if (r(9) < (far ? 0.3 : 0.12)) T.washing(m, -w / 2 + 0.4, w / 2 - 0.4, 1.7, -back * W * 0.3, (k) => r(k + 20));
  if (r(10) < (far ? 0.3 : 0.1))
    for (let k = 0; k < (far ? 4 : 2); k++)
      m.put(x - k * 0.55, 0, -back * (W / 2 - 0.6), 0, (m) => T.plant(m, (q) => r(q + 40 + k * 9), 0.8));
}
// a flat roof behind its parapet, one owner's stretch after the other
export function flat(m, b, fine) {
  const { L, W, f, s } = b,
    { n, bw } = lay(L, 9),
    y = f.wt - 0.02,
    p = f.par,
    paint = mix(housePaint(h11(s * 47 + 1)), [0.47, 0.45, 0.42], 0.5);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + i * bw;
    concrete(m, mix(SLAB(b.k > 2.5 ? frac(s * 7.3) : h21(i * 1.7 + 3, s * 91)), b.rc, 0.35)).top(x, x + bw, -W / 2, W / 2, y);
    if (i && b.k < 2.5) plaster(m, b, paint, 1.1).block(x, y, 0, 0.12, Math.max(0.3, p), W - 0.2, 'dbf');
    if (b.k < 2.5 && W > 5 && bw > 2.8)
      m.put(x + bw / 2, y, 0, 0, (m) => onRoof(m, bw, W, (k) => h21(i * 3.1 + k, s * 57), fine, b.reg > 0));
  }
  if (p <= 0) return m;
  // inside and top of the parapet; its outside belongs to the walls
  plaster(m, b, paint, 1.1);
  const t = 0.13,
    X = L / 2,
    Z = W / 2;
  m.back(-X + t, X - t, y, y + p, Z - t).wall(-X + t, X - t, y, y + p, -Z + t);
  m.side(X - t, -Z + t, Z - t, y, y + p, -1).side(-X + t, -Z + t, Z - t, y, y + p, 1);
  for (const [a, c, d, e] of [[-X, X, Z - t, Z], [-X, X, -Z, -Z + t], [-X, -X + t, -Z + t, Z - t], [X - t, X, -Z + t, Z - t]]) m.top(a, c, d, e, y + p + 0.02); // prettier-ignore
  return m;
}
// the flat roof of an outline: its own triangles
export function traced(m, b) {
  const T = b.tris;
  m.push().at(0, b.y, 0, 0);
  concrete(m, mix(SLAB(frac(b.s * 7.3)), b.rc, 0.35));
  for (let i = 0; i < T.length; i += 6) {
    const P = [0, 2, 4].map((j) => [T[i + j], b.f.wt, T[i + j + 1]]),
      up = (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]);
    if (up < 0) P.reverse();
    m.face(P[0], P[1], P[2], P.map((p) => [p[0] % 100, p[2] % 100])); // prettier-ignore
  }
  return m.pop();
}
// the frame of a wall: x along it, z out of it, y from the floor
export const facing = (m, b, w) => m.at(w.x, b.y, w.z, w.yaw);
// the foot of a wall where the ground falls away
// what holds a house up on a slope, the same on all its sides
export function footing(m, b) {
  const s = h11(b.s * 91.7);
  if (s < 0.62) return m.ink(s < 0.4 ? [0.4, 0.385, 0.35] : [0.44, 0.24, 0.16], M.brick, b.s * 255, s < 0.4 ? 1 : 0);
  return plaster(m, b, mix(housePaint(h11(b.s * 13.1)), [0.36, 0.34, 0.31], 0.6), 1.09);
}
export const plinth = (m, b, w, out = 0.05) => {
  const X = w.l / 2 + out,
    low = -b.drop - 0.4;
  if (b.drop < 0.6 || w.l < 2) return concrete(m, [0.42, 0.4, 0.37]).box(-X, X, low, 0.02, -0.1, out, 'dblr');
  // a high one is built: blocks or bricks between pillars of concrete, or render with the stains of many rains, a ledge on top, pipes that let
  // the water out of the fill behind it, shrubs at its foot where nobody walks
  const n = Math.max(1, Math.round(w.l / 2.9)),
    st = (2 * X - 0.24) / n;
  footing(m, b);
  m.box(-X, X, low, 0.02, -0.1, out, 'dblr');
  concrete(m, [0.4, 0.385, 0.355]).box(-X - 0.03, X + 0.03, -0.12, 0.0, out, out + 0.05, 'b');
  for (let i = 0; i <= n; i++) m.box(-X + i * st, -X + i * st + 0.24, low, -0.12, out, out + 0.035, 'udb');
  m.ink([0.42, 0.5, 0.56], M.plain, 9, 60);
  for (let i = 0; i < n; i++) {
    const x = -X + (i + 0.5) * st + 0.12;
    m.rod([x, -b.drop * 0.62, out - 0.02], [x, -b.drop * 0.62 - 0.02, out + 0.09], 0.035, 6);
  }
  if (!w.front && w.free > 1.5 && w.l > 4 && h11(b.s * 7.7 + w.face) < 0.6)
    T.bed(m, -X + 0.4, X - 0.4, b.drop, (k) => rnd(Math.floor(b.s * 1e6), k + 640 + w.face * 90));
  return m;
};

// A board with lettering in a shallow steel box, d deep on a wall at z. The box is open in front and has a rim: lettering a few millimetres
// before a closed one flickers. n: which of the wide signs
export function board(m, x0, x1, y0, y1, z, d, n, lit, e = 0.04) {
  m.ink([0.36, 0.36, 0.36], M.steel).box(x0, x1, y0, y1, z, z + d, 'bf');
  if (e) m.wall(x0, x1, y0, y0 + e, z + d).wall(x0, x1, y1 - e, y1, z + d);
  if (e) m.wall(x0, x0 + e, y0 + e, y1 - e, z + d).wall(x1 - e, x1, y0 + e, y1 - e, z + d);
  return m.ink(0xffffff, M.sign, n, lit).wall(x0 + e, x1 - e, y0 + e, y1 - e, z + d - 0.004, true);
}
