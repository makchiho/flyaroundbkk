// What stands on the sand in the south: the veranda of a hut on posts (HUT), and the bar under palm leaf with its lamps (BAR). The painted ones
// are in houseWall() of js/shade/low.js: same posts, same railing, same counter.
import {
  M,
  h11,
  rnd,
  pick,
  dim,
  timber,
  boards,
  concrete,
  facing,
  railing,
  stairs,
  alongside,
  risers,
  meets,
  roof,
  gables,
} from './parts.js';
import { veranda as deepOf } from './rules.js';
import { BOARDS } from './names.js';
import * as T from './things.js';

const BRIGHT = [[0.5, 0.07, 0.06], [0.06, 0.24, 0.42], [0.62, 0.36, 0.05], [0.07, 0.34, 0.3], [0.6, 0.56, 0.48]]; // prettier-ignore
/** what a front and its two sides lose to the veranda: walls as wall() of homes.js takes them, the front standing back */
export const behind = (b) => {
  const f = b.main,
    d = deepOf(f.face < 2 ? b.L : b.W);
  return b.walls.map((w) => {
    if (w === f) return { ...w, main: true, x: w.x - w.nx * d, z: w.z - w.nz * d };
    if (Math.abs(w.nx * f.nx + w.nz * f.nz) > 0.5) return w;
    return { ...w, l: w.l - d, x: w.x - (f.nx * d) / 2, z: w.z - (f.nz * d) / 2 };
  });
};
// split bamboo, the canes side by side along x
const canes = (m, x0, x1, y0, y1, z, seed) => {
  const n = Math.max(2, Math.round((x1 - x0) / 0.09)),
    st = (x1 - x0) / n;
  for (let i = 0; i < n; i++) m.ink(dim([0.42, 0.31, 0.16], 0.7 + 0.5 * h11(i * 3.1 + seed)), M.plain, 9, 90).box(x0 + i * st + 0.004, x0 + (i + 1) * st - 0.004, y0, y1, z - 0.03, z, 'bdu'); // prettier-ignore
};
// lamps on a wire that hangs between two points of the eaves
function string(m, x0, x1, y, z, seed) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.7)),
    at = (t) => [x0 + (x1 - x0) * t, y - 0.09 * Math.sin(((t * Math.max(1, Math.round((x1 - x0) / 3.5))) % 1) * Math.PI), z];
  for (let i = 0; i < n; i++) {
    m.ink(0x1a1a1a, M.plain).rod(at(i / n), at((i + 1) / n), 0.006, 3);
    const p = at((i + 0.5) / n);
    m.ink(pick([0xffc070, 0xffc070, 0xffb050, 0xff8a5a], h11(i * 7.7 + seed)), M.lamp, 255).lathe([[0.001, p[1] - 0.13], [0.05, p[1] - 0.08], [0.016, p[1]]], 6, p[0], 0, p[2]); // prettier-ignore
  }
}
// a shade of woven cane round its lamp, hung on a wire from y1
const basket = (m, x, y, z, y1, R = 0.2) => {
  m.ink(0x1a1a1a, M.plain).rod([x, y + R, z], [x, y1, z], 0.007, 3);
  m.ink(0xffc987, M.lamp, 150).lathe([[0.001, y - 0.08], [0.06, y - 0.03], [0.05, y + 0.05], [0.001, y + 0.08]], 7, x, 0, z); // prettier-ignore
  m.ink([0.5, 0.36, 0.19], M.bars, 9, 5, 5, 0);
  const P = [[R * 1.05, y - 0.1], [R, y + 0.04], [R * 0.6, y + 0.15], [0.03, y + 0.2]]; // prettier-ignore
  for (const s of [0, 1])
    for (let i = 0; i < 9; i++)
      for (let k = 1; k < P.length; k++) {
        const [a, c] = [(i / 9) * 6.2832, ((i + 1) / 9) * 6.2832],
          q = (t, [r, h]) => [x + Math.cos(t) * r, h, z + Math.sin(t) * r];
        s ? m.quad(q(a, P[k - 1]), q(c, P[k - 1]), q(c, P[k]), q(a, P[k])) : m.quad(q(c, P[k - 1]), q(a, P[k - 1]), q(a, P[k]), q(c, P[k])); // prettier-ignore
      }
};
const highStool = (m, c) => {
  m.ink(c, M.wood, 60, 9, 60).lathe([[0.001, 0.72], [0.17, 0.72], [0.17, 0.765], [0.001, 0.765]], 10, 0, 0, 0, true); // prettier-ignore
  m.ink(dim(c, 0.8), M.wood, 60, 9, 60);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.rod([x * 0.17, 0, z * 0.17], [x * 0.11, 0.73, z * 0.11], 0.018, 4);
  for (const s of [-1, 1]) m.rod([-0.155, 0.26, s * 0.155], [0.155, 0.26, s * 0.155], 0.011, 3).rod([s * 0.155, 0.32, -0.155], [s * 0.155, 0.32, 0.155], 0.011, 3); // prettier-ignore
};
// a cushion in the shape of a wedge on a mat, a low table: where one lies and looks at the sea
const lounge = (m, r) => {
  const c = pick(BRIGHT, r(1));
  m.ink([0.45, 0.35, 0.2], M.thatch, 40, 1).block(0, 0, 0, 1.9, 0.025, 1.7);
  for (const s of [-1, 1])
    m.put(s * 0.6, 0.025, -0.25, 0, (m) => {
      m.ink(c, M.cloth, 30, 2).block(0, 0, 0.35, 0.56, 0.07, 1.0);
      m.quad([-0.28, 0.07, 0.02], [0.28, 0.07, 0.02], [0.28, 0.42, -0.3], [-0.28, 0.42, -0.3]).quad([0.28, 0, -0.32], [-0.28, 0, -0.32], [-0.28, 0.42, -0.3], [0.28, 0.42, -0.3]); // prettier-ignore
      for (const e of [-1, 1]) m.quad(...(e > 0 ? [[0.28, 0, 0.02], [0.28, 0, -0.32], [0.28, 0.42, -0.3], [0.28, 0.07, 0.02]] : [[-0.28, 0, -0.32], [-0.28, 0, 0.02], [-0.28, 0.07, 0.02], [-0.28, 0.42, -0.3]])); // prettier-ignore
    });
  m.ink([0.24, 0.14, 0.07], M.wood, 9, 12, 60).block(0, 0.28, 0.1, 0.46, 0.04, 0.7, '');
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.38]) m.block(x, 0.02, z, 0.05, 0.27, 0.05, 'du');
  T.bulb(m, 0, 0.42, 0.1, 60);
};
// a surfboard leaning against something behind it, nose up
const surfboard = (m, c) => {
  const P = [[0.1, 0], [0.2, 0.25], [0.26, 0.9], [0.24, 1.5], [0.14, 2], [0.02, 2.25]], // prettier-ignore
    at = ([w, y], s, d) => [s * w, y, -0.13 * y + d];
  for (let i = 1; i < P.length; i++) {
    const [a, q] = [P[i - 1], P[i]];
    m.ink(i === 3 ? [0.75, 0.74, 0.7] : c, M.plain, 9, 170).quad(at(a, -1, 0.03), at(a, 1, 0.03), at(q, 1, 0.03), at(q, -1, 0.03)).quad(at(a, 1, -0.03), at(a, -1, -0.03), at(q, -1, -0.03), at(q, 1, -0.03)); // prettier-ignore
    m.quad(at(a, 1, 0.03), at(a, 1, -0.03), at(q, 1, -0.03), at(q, 1, 0.03)).quad(
      at(a, -1, -0.03),
      at(a, -1, 0.03),
      at(q, -1, 0.03),
      at(q, -1, -0.03),
    );
  }
};

// the name of a bar on two posts in the sand, painted on planks or on an old surfboard: n counts from 0 in BARS of names.js, 12 cells of the
// sheet lie before it. y: the ground
const NAMED = 76;
function nameboard(m, n, wood, long, fine) {
  const c = parseInt(BOARDS[n % BOARDS.length][0].slice(1), 16),
    W = 0.92,
    y0 = 1.28,
    y1 = y0 + W / 2,
    mid = (y0 + y1) / 2;
  m.ink(dim(wood, 0.8), M.wood, 30, 30, 140);
  for (const s of [-1, 1]) m.rod([s * 0.66, -0.4, 0], [s * 0.66 + s * 0.02, y1 + 0.16, 0], 0.045, fine ? 6 : 4);
  m.solid(-0.72, 0.72, -0.06, 0.1, 0, y1 + 0.1);
  if (long) {
    // lying on its side, nose to the right
    const P = [[-1.32, 0.08], [-1.2, 0.2], [-0.7, 0.29], [0.1, 0.31], [0.8, 0.27], [1.15, 0.16], [1.36, 0.02]]; // prettier-ignore
    m.ink(c, M.plain, 9, 170);
    for (let i = 1; i < P.length; i++) {
      const [[a, p], [e, q]] = [P[i - 1], P[i]];
      m.quad([a, mid - p, 0.11], [e, mid - q, 0.11], [e, mid + q, 0.11], [a, mid + p, 0.11]).quad([e, mid - q, 0.05], [a, mid - p, 0.05], [a, mid + p, 0.05], [e, mid + q, 0.05]); // prettier-ignore
      m.quad([a, mid + p, 0.11], [e, mid + q, 0.11], [e, mid + q, 0.05], [a, mid + p, 0.05]).quad([e, mid - q, 0.11], [a, mid - p, 0.11], [a, mid - p, 0.05], [e, mid - q, 0.05]); // prettier-ignore
    }
  } else m.ink(dim(wood, 0.9), M.wood, 60, 30, 30).box(-W - 0.05, W + 0.05, y0 - 0.05, y1 + 0.05, 0.05, 0.11, '');
  const [i, g] = [n & 3, 0.012],
    [x, h] = long ? [0.86, 0.215] : [W, W / 2];
  m.ink(0xffffff, M.poster, NAMED + (n >> 2), 40).quad([-x, mid - h, 0.135], [x, mid - h, 0.135], [x, mid + h, 0.135], [-x, mid + h, 0.135], [g, 1 - (i + 0.98) / 4, 1 - g, 1 - (i + 0.02) / 4]); // prettier-ignore
  // three bulbs over it
  if (fine) string(m, -0.66, 0.66, y1 + 0.17, 0.02, n);
}

/** the veranda of a hut before its wall, in place of a porch: posts, railing, hammock, the steps down. x: where the door is */
export function veranda(m, b, A, x, detail) {
  const w = b.main,
    fine = detail > 1,
    d = deepOf(w.face < 2 ? b.L : b.W),
    X = w.l / 2,
    H = b.f.wt - A.y0,
    c = dim(A.wood, 0.85),
    r = (n) => rnd(Math.floor(b.s * 1e6), n + 1500),
    n = Math.max(1, Math.floor(w.l / 3.5 + 0.5)),
    lit = r(3) < 0.7,
    sky = m.sky;
  facing(m.push(), b, w).move(0, A.y0, 0);
  boards(m, b, dim(A.wood, 1.05), 14, 150).box(-X, X, -0.12, 0, -d, 0, 'b');
  m.solid(-X, X, -d, 0, -A.y0 - b.drop, 0, 1); // nobody fits below
  m.sky = lit ? -0.07 : 0.4;
  boards(m, b, dim(A.wood, 0.7), 16, 60).under(-X, X, -d, 0, H - 0.07);
  m.sky = lit ? -0.05 : 0.8;
  m.ink(c, M.wood, 60, 20, 100).box(-X, X, H - 0.22, H - 0.06, -0.11, 0, '');
  for (const s of [-1, 1])
    m.box(s * X - (s > 0 ? 0.1 : 0), s * X + (s > 0 ? 0 : 0.1), H - 0.22, b.f.rl > 0.49 ? H : H - 0.06, -d, 0, '');
  for (let i = 0; i <= n; i++) {
    const p = Math.max(-X + 0.07, Math.min(X - 0.07, -X + (i * w.l) / n));
    m.ink(c, M.wood, 30, 30, 120)
      .rod([p, 0, -0.06], [p, H - 0.1, -0.06], 0.065, fine ? 7 : 5)
      .solid(p - 0.07, p + 0.07, -0.13, 0.01, 0, H);
  }
  for (const [a, e] of [[-X + 0.1, x - 0.6], [x + 0.6, X - 0.1]]) if (e - a > 0.25) railing(m, a, e, 0, -0.06, c, 0.9, true, fine); // prettier-ignore
  for (const s of [-1, 1]) m.put(s * (X - 0.06), 0, -d / 2, (s * Math.PI) / 2, (m) => railing(m, -d / 2 + 0.05, d / 2 - 0.1, 0, 0, c, 0.9, true, fine)); // prettier-ignore
  // the way down: straight out where there is room, else along the front
  const reach = Math.min(w.free, w.edge - 0.1, 9),
    out = alongside(w, 1);
  const base = -A.y0 - b.drop;
  let low = meets(m, base, (run) => [x, run]),
    run = risers(-low) * 0.24;
  if (reach > run + 0.5) stairs(m, x, run, 1.1, low, 0, c, { base });
  else {
    const s = x > 0 ? -1 : 1;
    low = meets(m, -A.y0 - b.drop, (run) => [x + s * (0.6 + run), out / 2]);
    run = risers(-low) * 0.24;
    boards(m, b, c, 14, 130).box(x - 0.6, x + 0.6, -0.08, 0, 0, out, 'b');
    m.solid(x - 0.6, x + 0.6, 0, out, base, 0, 1);
    for (const e of [-0.55, 0.55]) m.rod([x + e, -A.y0 - b.drop - 0.3, out - 0.07], [x + e, 0.9, out - 0.07], 0.05, 5);
    railing(m, x - 0.58, x + 0.58, 0, out - 0.05, c, 0.9, true, fine);
    m.put(x + s * 0.6, 0, out / 2, (s * Math.PI) / 2, (m) => stairs(m, 0, run, out - 0.1, low, 0, c, { base }));
  }
  if (fine) {
    const s = x - -X > X - x ? -1 : 1, // the wider side of the door
      wide = s > 0 ? X - x : x + X,
      mid = x + (s * (wide + 0.6)) / 2;
    m.sky = lit ? -0.07 : 0.7;
    if (wide > 2.6 && r(1) < 0.6)
      m.put(mid, 0, -d * 0.5, 0, (m) => T.hammock(m, Math.min(wide - 0.8, 2.6), pick([0x3f7f8d, 0xb5522e, 0xc9a24a, 0x7a3348], r(2)))); // prettier-ignore
    else if (wide > 1.7)
      m.put(mid, 0, -d + 0.55, 0, (m) => {
        for (const e of [-0.55, 0.55]) m.put(e, 0, 0, -e * 0.3, (m) => T.chair(m, 0x8a6238));
        m.ink([0.3, 0.19, 0.1], M.wood, 9, 9, 60).lathe([[0.03, 0], [0.03, 0.45], [0.22, 0.46], [0.22, 0.49], [0.001, 0.49]], 9, 0, 0, 0.05, true); // prettier-ignore
      });
    // towels dry on the railing
    for (const i of [0, 1])
      if (r(i + 4) < 0.6) {
        const u = mid + (i - 0.5) * 0.75;
        if (Math.abs(u - x) > 1 && Math.abs(u) < X - 0.35) m.ink(pick(BRIGHT, r(i + 6)), M.cloth, 40 * i, 3).box(u - 0.27, u + 0.27, 0.32, 0.925, -0.1, -0.015, 'd'); // prettier-ignore
      }
    m.put(x - s * 0.72, 0, -d + 0.3, 0, (m) => T.shoes(m, (k) => r(k + 20), 2));
    m.sky = 1;
    if (r(8) < 0.3 && wide > 2) m.put(x + s * (wide - 0.5), low, 0.42, 0, (m) => surfboard(m, pick(BRIGHT, r(9))));
  }
  if (lit) basket(m, x, H - 0.55, -d * 0.55, H, 0.16);
  m.sky = sky;
  m.pop();
}

/** a bar on the sand: posts, a roof of leaf, the counter towards the front, cushions beside it, lamps all round */
export function bar(m, b, env, detail) {
  const fine = detail > 1,
    { s, main: w } = b,
    wood = timber(h11(s * 5.1)),
    r = (n) => rnd(Math.floor(s * 1e6), n + 1600),
    H = b.f.wt,
    deep = w.face < 2 ? b.L : b.W,
    X = w.l / 2,
    fl = b.f.foot,
    sky = m.sky;
  m.push().at(b.x, b.y, b.z, b.yaw);
  roof(m, { ...b, open: true, lamps: -0.05 }, fine);
  gables(m, b, (m) => boards(m, b, wood, 19, 110));
  m.pop();
  facing(m.push(), b, w).move(0, 0, -deep / 2);
  const Z = deep / 2;
  m.sky = 0.9;
  boards(m, b, dim(wood, 0.8), 14, 150).box(-X, X, -b.drop - 0.4, fl, -Z, Z, 'ud');
  m.sky = -0.07;
  boards(m, b, dim(wood, 0.95), 14, 150).top(-X, X, -Z, Z, fl);
  m.solid(-X, X, -Z, Z, -b.drop - 0.4, fl, 1);
  m.tread(-X, X, -Z, Z + 1.2);
  const nx = Math.max(1, Math.floor(w.l / 3.5 + 0.5)),
    nz = Math.max(1, Math.floor(deep / 3.5 + 0.5));
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i && j && i < nx && j < nz) continue;
      const [x, z] = [-X + 0.09 + (i * (w.l - 0.18)) / nx, -Z + 0.09 + (j * (deep - 0.18)) / nz];
      m.ink(dim(wood, 0.8), M.wood, 30, 30, 140).rod([x, fl, z], [x + 0.03 * (r(i + 9 * j) - 0.5), H, z], 0.085, fine ? 7 : 5);
      m.solid(x - 0.09, x + 0.09, z - 0.09, z + 0.09, fl, H);
    }
  m.ink(dim(wood, 0.7), M.wood, 30, 25, 90);
  for (const z of [-Z, Z - 0.1]) m.box(-X, X, H - 0.25, H - 0.07, z, z + 0.1, '');
  for (const x of [-X, X - 0.1]) m.box(x, x + 0.1, H - 0.25, H - 0.07, -Z, Z, '');
  // the counter stands where the painted one is, behind it the shelf with the bottles
  const l = w.l > 7 ? w.l * 0.58 : w.l - 1.5,
    q = w.l > 7 ? (r(1) < 0.5 ? -1 : 1) * (X - l / 2 - 0.3) : 0,
    z0 = Math.max(Z - 1.15, -Z + 2);
  m.move(q, fl, 0);
  canes(m, -l / 2, l / 2, 0, 1.02, z0, s * 9);
  boards(m, b, dim(wood, 0.6), 30, 30).box(-l / 2, l / 2, 0, 1.02, z0 - 0.1, z0 - 0.03, 'f');
  m.ink(dim(wood, 1.25), M.wood, 50, 45, 25).box(-l / 2 - 0.12, l / 2 + 0.12, 1.02, 1.08, z0 - 0.48, z0 + 0.2, '');
  m.solid(-l / 2, l / 2, z0 - 0.48, z0 + 0.16, 0, 1.08);
  m.keeper(0, z0 - 0.95);
  m.put(0, 0.75, -Z + 0.5, 0, (m) => T.shelves(m, Math.min(l - 0.2, 3.2), 1.25, [[1, 0]], 0.3, 0x5a3a22, (n) => r(n + 50))); // prettier-ignore
  boards(m, b, dim(wood, 0.8), 19, 60).box(
    -Math.min(l - 0.2, 3.2) / 2,
    Math.min(l - 0.2, 3.2) / 2,
    0,
    0.75,
    -Z + 0.12,
    -Z + 0.55,
    'd',
  );
  m.solid(-l / 2, l / 2, -Z + 0.1, -Z + 0.55, 0, 2);
  if (fine) {
    const n = Math.max(2, Math.floor(l / 0.72));
    for (let i = 0; i < n; i++) if (r(i + 20) < 0.85) m.put(-l / 2 + ((i + 0.5) * l) / n, 0, z0 + 0.48, r(i + 30), (m) => highStool(m, dim(wood, 1.3))); // prettier-ignore
    // coconuts to drink, glasses, bottles
    for (let i = 0; i < 4; i++) m.ink([0.2, 0.33, 0.08], M.plain, 9, 60).lathe([[0.04, 1.08], [0.095, 1.14], [0.1, 1.2], [0.06, 1.27], [0.001, 1.28]], 8, -l / 2 + 0.2 + 0.2 * i, 0, z0 - 0.3 + 0.08 * (i % 2)); // prettier-ignore
    for (let i = 0; i < 5; i++) {
      const x = l * (0.45 * r(i + 40) - 0.05);
      m.ink(pick([0x3b1408, 0x1c3a16, 0xb8860b], r(i + 45)), M.plain, 9, 220).lathe([[0.032, 1.08], [0.034, 1.22], [0.012, 1.29], [0.013, 1.34]], 6, x, 0, z0 - 0.1 + 0.15 * r(i + 60)); // prettier-ignore
    }
  }
  for (let i = 0, n = Math.max(1, Math.round(l / 1.5)); i < n; i++)
    basket(m, -l / 2 + ((i + 0.5) * l) / n, 2.0, z0 - 0.15, H - fl, 0.2);
  m.move(-q, 0, 0);
  if (w.l > 7 && fine) {
    const o = -Math.sign(q) * (X - (w.l - l - 0.5) / 2);
    for (let i = 0, n = Math.max(1, Math.floor(deep / 2.4)); i < n; i++)
      if (w.l - l > 2.3) m.put(o, 0, Z - 1.25 - i * 2.3, 0, (m) => lounge(m, (k) => r(k + 80 + i * 9)));
      else m.put(o, 0, Z - 1 - i * 2, 0, (m) => T.woodTable(m, 0.8, 0.8));
  }
  // lamps under the eaves on all sides, one string out to a pole on the sand
  const e0 = b.f.ov * 0.45, // under the overhang, as high as the rafters let them
    y = H - fl - (e0 * b.f.hr) / (Math.min(b.L, b.W) / 2) - 0.24;
  string(m, -X - e0, X + e0, y, Z + e0, s);
  if (fine) {
    string(m, -X - e0, X + e0, y, -Z - e0, s + 1);
    for (const e of [-1, 1]) m.put(e * (X + e0), 0, 0, (e * Math.PI) / 2, (m) => string(m, -Z - e0, Z + e0, y, 0, s + 2 + e));
    const e = q < 0 ? -1 : 1;
    // at the corner of the counter, away from the nameboard; none where that is a surfboard itself
    if (b.main.free > 1.5 && !(b.name >= 0 && r(71) < 0.5)) m.put(e * (X - 0.45), m.ground(e * (X - 0.45), Z + 0.55, -fl - b.drop), Z + 0.55, 0, (m) => surfboard(m, pick(BRIGHT, r(70)))); // prettier-ignore
  }
  // steps down to the sand beside the counter, where the ground falls away
  const side = q < 0 ? 1 : -1,
    base = -fl - b.drop;
  m.put(side * Math.max(0, X - 2.8), 0, Z, 0, (m) => {
    m.sky = 0.9;
    const low = meets(m, base, (run) => [0, run]),
      run = risers(-low) * 0.24;
    if (low < -0.32 && b.main.free > run + 0.4) stairs(m, 0, run, 1.2, low, 0, dim(wood, 0.8), { base, rail: low < -0.9 });
  });
  if (b.name >= 0 && b.main.free > 2.2) {
    // before the outer corner
    const [x, z] = [side * Math.max(0.9, X - 0.6), Z + Math.min(1.7, b.main.free - 0.5)];
    m.sky = 1;
    m.put(x, m.ground(x, z, base), z, side * 0.12, (m) => nameboard(m, b.name, wood, r(71) < 0.5, fine));
  }
  m.sky = sky;
  m.pop();
}

/** the tables a guest house sets on the sand towards evening, before its wall b.dine: bamboo poles with lamps on wires between them */
export function dinner(m, b, fine) {
  if (b.dine.free < 4) return; // no room between the wall and the next
  const w = b.dine,
    r = (n) => rnd(Math.floor(b.s * 1e6), n + 1900),
    X = Math.min(w.l - 0.6, 15) / 2,
    Z = Math.min(w.free - 0.4, 9),
    cloth = pick([...BRIGHT, [0.6, 0.57, 0.5]], r(1)),
    wood = timber(r(2)),
    low = r(3) < 0.4, // cushions on mats, else chairs
    sky = m.sky,
    door = w === b.main, // the desk, the pots and the motorbikes stand there, and people go in and out
    z0 = door ? 3 : 1.6;
  if (Z < z0 + 1.6) return;
  facing(m.push(), b, w);
  const at = (x, z) => m.ground(x, z, -b.drop),
    dry = (x, z) => m.y + at(x, z) > 0.75 || !m.land; // above what the tide reaches
  m.tread(-X, X, 0.6, Z);
  const nx = Math.max(2, Math.floor((X * 2) / 2.7)),
    nz = Math.max(1, Math.floor((Z - z0) / 2.5));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const k = 10 + i * 8 + j * 90,
        x = -X + ((i + 0.5) * X * 2) / nx + (r(k) - 0.5) * 0.4,
        z = z0 + ((j + 0.5) * (Z - z0)) / nz + (r(k + 1) - 0.5) * 0.4;
      if (r(k + 2) < 0.12 || !dry(x, z) || (door && Math.abs(x) < 1.7)) continue;
      m.put(x, at(x, z), z, (r(k + 3) - 0.5) * 0.4, (m) => {
        m.sky = -0.07;
        if (low) return void lounge(m, (n) => r(k + 200 + n));
        m.ink(cloth, M.cloth, 20, 1).block(0, 0.5, 0, 0.92, 0.23, 0.92, 'd');
        m.ink(wood, M.wood, 9, 14, 60).block(0, 0, 0, 0.1, 0.5, 0.1, 'du').solid(-0.45, 0.45, -0.45, 0.45, 0, 0.75);
        // the candle in its glass, and what it lights
        m.ink(0xffc070, M.lamp, 230).lathe(
          [
            [0.035, 0.73],
            [0.045, 0.8],
            [0.03, 0.86],
          ],
          7,
        );
        m.sky = -0.09;
        m.ink(dim(cloth, 1.15), M.cloth, 20, 1).top(-0.4, 0.4, -0.4, 0.4, 0.734);
        if (fine) for (const [u, v] of [[-0.24, 0.2], [0.25, -0.18]]) m.ink([0.75, 0.74, 0.7], M.plain, 9, 170).lathe([[0.001, 0.738], [0.11, 0.745]], 9, u, 0, v); // prettier-ignore
        m.sky = -0.07;
        for (let n = 0; n < (fine ? 4 : 2); n++)
          if (r(k + 4 + (n >> 1)) < 0.85) {
            const a = (n % 2 ? Math.PI : 0) + (n > 1 ? Math.PI / 2 : 0);
            m.put(-Math.sin(a) * 0.78, 0, -Math.cos(a) * 0.78, a, (m) => T.chair(m, dim(wood, 1.3)));
          }
      });
    }
  // the wires hang level from pole to pole, as high as the highest ground allows
  const P = [-X, X].flatMap((x) => [0.9, Z].map((z) => [x, z])),
    top = Math.max(...P.map(([x, z]) => at(x, z))) + 2.75;
  m.sky = 0.8;
  for (const [x, z] of [...P, [0, Z]]) {
    if (!dry(x, z)) continue;
    m.ink([0.45, 0.36, 0.17], M.wood, 30, 20, 140).rod([x, at(x, z) - 0.4, z], [x, top + 0.15, z], 0.04, fine ? 6 : 4);
    m.solid(x - 0.05, x + 0.05, z - 0.05, z + 0.05, at(x, z), top);
  }
  for (const z of nz > 1 ? [0.9, (Z + 0.9) / 2, Z] : [0.9, Z]) if (dry(0, z)) string(m, -X, X, top, z, b.s + z);
  for (const x of [-X, X]) if (dry(x, Z)) m.put(x, 0, (Z + 0.9) / 2, Math.PI / 2, (m) => string(m, -(Z - 0.9) / 2, (Z - 0.9) / 2, top, 0, b.s + x)); // prettier-ignore
  m.keeper(X * 0.4, 1.2);
  m.sky = sky;
  m.pop();
}
