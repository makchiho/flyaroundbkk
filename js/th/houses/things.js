// What people keep in and around a house, each a function of the mason (js/th/houses/mason.js) that builds it round 0, 0 of the frame,
// standing on y = 0, its back to -z. r(n) gives the numbers it varies by, always the same ones for the same place.
import { ANY } from '../../traffic/isles.js';
import { M, lin } from './mason.js';
const { plain, wood, steel, goods, cloth, leaf, bars, lamp, sheet, pane, poster, tile, brick, yard } = M;
const shade = (c, k, to = [0, 0, 0]) => lin(c).map((v, i) => v * (1 - k) + to[i] * k);
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const STOOL = [0xc23327, 0x2c5fa8, 0x2f8a5a, 0xd9d6cc, 0xd98a2a, 0x4a4a4c],
  POT = [0x9a5236, 0xb8b2a4, 0x30486e, 0x4a4640, 0x7b3f2c];

export const stool = (m, c = 0xc23327) =>
  m.ink(c, plain, 0, 150).lathe([[0.165, 0], [0.13, 0.4], [0.15, 0.44], [0.001, 0.445]], 7); // prettier-ignore
export const chair = (m, c = 0x2c5fa8) => {
  m.ink(c, plain, 0, 130).block(0, 0.42, 0, 0.42, 0.035, 0.42).block(0, 0.48, -0.19, 0.4, 0.36, 0.03);
  m.ink(0x8a8d90, steel);
  for (const x of [-0.18, 0.18])
    for (const z of [-0.18, 0.18]) m.rod([x, 0, z], [x * 0.92, z < 0 ? 0.8 : 0.42, z * 0.95], 0.011, 4);
  return m;
};
export const table = (m, l = 0.95, w = 0.65, h = 0.74, c = 0xc9ccce) => {
  m.ink(c, steel).block(0, h - 0.03, 0, l, 0.03, w, '');
  m.ink(0x85888a, steel);
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.rod([x * (l / 2 - 0.06), 0, z * (w / 2 - 0.05)], [x * (l / 2 - 0.06), h - 0.03, z * (w / 2 - 0.05)], 0.013, 4); // prettier-ignore
  return m;
};
export const woodTable = (m, l = 1.2, w = 0.7, h = 0.72, c = 0x7a5230) => {
  m.ink(c, wood, 40, 14, 60).block(0, h - 0.05, 0, l, 0.05, w, '');
  for (const x of [-1, 1])
    for (const z of [-1, 1]) m.block(x * (l / 2 - 0.08), 0, z * (w / 2 - 0.07), 0.06, h - 0.05, 0.06, 'du');
  return m.solid(-l / 2, l / 2, -w / 2, w / 2, 0, h);
};
// folding table with stools, a caddy of sauces, a napkin box and a water jug
export function eating(m, r) {
  table(m);
  m.ink(0xb3261c, plain, 0, 180).lathe([[0.03, 0.74], [0.032, 0.88], [0.012, 0.93], [0.012, 0.96]], 6, -0.12, 0, 0.05); // prettier-ignore
  m.ink(0x2c6b34, plain, 0, 180).lathe(
    [
      [0.028, 0.74],
      [0.03, 0.87],
      [0.01, 0.92],
    ],
    6,
    -0.03,
    0,
    0.12,
  );
  m.ink(0xe8e4d6, plain, 0, 180).block(0.12, 0.74, 0, 0.13, 0.08, 0.1);
  m.ink(0xc7a15a, plain, 0, 90).lathe(
    [
      [0.045, 0.74],
      [0.05, 0.86],
      [0.05, 0.87],
    ],
    7,
    -0.28,
    0,
    -0.1,
  );
  m.ink(0xb9dcea, plain, 0, 220).lathe(
    [
      [0.06, 0.74],
      [0.075, 0.95],
      [0.05, 0.98],
    ],
    8,
    0.32,
    0,
    0.12,
  );
  const c = pick(STOOL, r(1));
  for (const [x, z] of [[-0.3, 0.55], [0.32, 0.6], [-0.28, -0.56], [0.34, -0.6]]) if (r(x * 9 + z * 5 + 20) < 0.85) m.put(x + 0.1 * (r(x + 3) - 0.5), 0, z, 0, (m) => stool(m, c)); // prettier-ignore
  return m;
}
export const bench = (m, l = 1.5, c = 0x6e5236) => {
  m.ink(c, wood, 90, 12, 120);
  for (const z of [-0.12, 0, 0.12]) m.block(0, 0.42, z, l, 0.03, 0.105, '');
  for (const x of [-l / 2 + 0.15, l / 2 - 0.15]) m.block(x, 0, 0, 0.05, 0.42, 0.34, 'du');
  return m;
};
// marble-chip table with benches, in every yard and in front of every village shop
export const marble = (m, r = () => 0.5) => {
  const c = pick([0xc9c1b2, 0xb9b3a8, 0xc4a99a], r(1));
  m.ink(c, tile, 60, 3, 160, 0).block(0, 0.7, 0, 1.25, 0.07, 0.62, '');
  for (const x of [-0.4, 0.4]) m.block(x, 0, 0, 0.12, 0.7, 0.42, 'du');
  for (const z of [-0.68, 0.68]) {
    m.block(0, 0.38, z, 1.2, 0.07, 0.3, '');
    for (const x of [-0.42, 0.42]) m.block(x, 0, z, 0.11, 0.38, 0.22, 'du');
  }
  return m.solid(-0.62, 0.62, -0.31, 0.31, 0, 0.77);
};
// bamboo or plank platform to sit, eat and sleep on (khrae)
export const platform = (m, l = 1.9, w = 1.35, c = 0x8c7046) => {
  m.ink(c, wood, 30, 5, 150).block(0, 0.42, 0, l, 0.045, w, '');
  m.ink(0x5a4630, wood, 9, 9, 160);
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) m.block(x * (l / 2 - 0.08), 0, z * (w / 2 - 0.08), 0.08, 0.42, 0.08, 'du');
  for (const z of [-1, 1]) m.block(0, 0.33, z * (w / 2 - 0.08), l, 0.09, 0.06, '');
  return m;
};
// earthenware jar with a lid for rain water (ong); glazed brown with dragons, or bare cement
export const jar = (m, h = 1.1, c = 0x6e3a1e) => {
  m.ink(c, plain, 0, c === 0x6e3a1e ? 190 : 30).lathe([[0.22, 0], [0.4, 0.22], [0.47, 0.5], [0.44, 0.74], [0.3, 0.94], [0.32, 1]].map(([a, b]) => [a * h, b * h]), 12); // prettier-ignore
  m.ink(0x9a9d9f, steel).lathe([[0.34 * h, h], [0.1, h + 0.07], [0.001, h + 0.09]], 10); // prettier-ignore
  return h < 0.7 ? m : m.solid(-0.4 * h, 0.4 * h, -0.4 * h, 0.4 * h, 0, h); // the small one stands at the foot of a stair
};
// a bowl with a handle for scooping water, upside down on the lid of the jar at y
export const dipper = (m, y, c = 0xb9bdc0) => {
  m.ink(c, steel).lathe([[0.085, y + 0.02], [0.075, y + 0.09], [0.05, y + 0.105], [0.001, y + 0.107]], 10, 0.06); // prettier-ignore
  return m.rod([0.13, y + 0.035, 0.02], [0.33, y + 0.02, 0.1], 0.011, 4);
};
// a loom: four posts, the warp from the far beam to the web on the near one, reeds, a bench
export const loom = (m, r) => {
  const dye = pick([0x7a1f2e, 0x27406e, 0x5a2a5e, 0x2c5a40, 0x9a5a1c], r(60)),
    post = (x, z, h) => m.block(x, 0, z, 0.075, h, 0.075, 'd');
  m.ink(0x6e5238, wood, 40, 9, 120);
  for (const x of [-0.6, 0.6]) {
    (post(x, -1, 1.55), post(x, 0.55, 1.55));
    m.block(x, 0.62, -0.22, 0.05, 0.08, 1.6, '').block(x, 1.5, -0.22, 0.05, 0.07, 1.6, '');
  }
  m.block(0, 0.42, 0.95, 1.1, 0.04, 0.28, '');
  for (const x of [-0.5, 0.5]) post(x, 0.95, 0.42);
  for (const [y, z] of [[1.53, -0.5], [1.53, 0.1], [0.74, -0.98], [0.74, 0.5]]) m.rod([-0.68, y, z], [0.68, y, z], 0.03, 6); // prettier-ignore
  // threads, and what is woven already
  m.ink(0xd9cfb8, cloth, 5, 2).quad([-0.46, 0.79, 0.16], [0.46, 0.79, 0.16], [0.46, 0.79, -0.96], [-0.46, 0.79, -0.96], null, true); // prettier-ignore
  m.ink(dye, cloth, 9, 4).quad([-0.46, 0.79, 0.52], [0.46, 0.79, 0.52], [0.46, 0.79, 0.16], [-0.46, 0.79, 0.16], null, true); // prettier-ignore
  m.rod([-0.47, 0.74, 0.5], [0.47, 0.74, 0.5], 0.06, 8);
  // two harnesses and the beater on their strings
  for (const [z, c] of [[-0.22, 0xe4dcc6], [-0.12, 0xe4dcc6], [0.1, 0x5a4028]]) m.ink(c, cloth, 5, 1).quad([-0.5, 0.68, z], [0.5, 0.68, z], [0.5, 0.92, z], [-0.5, 0.92, z], null, true); // prettier-ignore
  m.ink(0x4a3624, plain);
  for (const x of [-0.42, 0.42])
    for (const z of [-0.22, -0.12, 0.1]) m.rod([x, 0.92, z], [x, 1.52, z < 0 ? -0.18 : 0.1], 0.006, 3);
  return m.solid(-0.64, 0.64, -1.04, 0.6, 0, 1.55).solid(-0.55, 0.55, 0.8, 1.1, 0, 0.46);
};
export const tank = (m, c = 0xaeb4b8, h = 1.75) => {
  m.ink(0x5b554b, plain);
  for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) m.block(x, 0, z, 0.06, 0.62, 0.06, 'du');
  m.block(0, 0.6, 0, 1, 0.05, 1, '');
  m.ink(c, steel).lathe([[0.52, 0.66], [0.52, 0.66 + h], [0.16, 0.86 + h], [0.14, 0.94 + h], [0.001, 0.95 + h]], 12); // prettier-ignore
  m.ink(0x5a5d60, steel).lathe([[0.53, 0.66 + h * 0.33], [0.53, 0.69 + h * 0.33]], 12).lathe([[0.53, 0.66 + h * 0.66], [0.53, 0.69 + h * 0.66]], 12); // prettier-ignore
  m.ink(0x4678ad, plain).pipe([[0.45, 0.8, 0.25], [0.62, 0.8, 0.3], [0.62, 0, 0.3]], 0.022, 4); // prettier-ignore
  return m.solid(-0.5, 0.5, -0.5, 0.5, 0, 0.9 + h);
};
// a creeper that has climbed a wall, from x0 to x1 and up to h
export const creeper = (m, x0, x1, h, r) => {
  const c = [0x33591f, 0x3f6b2a, 0x2a4c22],
    st = 0.42,
    cx = (x0 + x1) / 2;
  // patches of small leaves over one another, flat on the wall, the wider the higher; the edge is ragged of itself
  for (let y = 0, j = 0; y < h; y += st, j++) {
    const half = ((x1 - x0) / 2) * (0.25 + 0.75 * Math.sqrt(y / h)) * (0.8 + 0.4 * r(300 + j));
    for (let x = -half, i = 0; x <= half; x += st, i++) {
      const q = (n) => r(340 + j * 57 + i * 5 + n),
        k = 0.42 + 0.22 * q(0),
        X = cx + x + (q(1) - 0.5) * 0.3,
        Y = y + (q(2) - 0.5) * 0.3,
        z = 0.03 + 0.08 * q(3);
      m.ink(c[(i + j * 2) % 3], leaf, (i * 37 + j * 91) % 255, 9 + ((i + j) % 4), 0);
      m.quad(
        [X - k, Math.max(Y - k, 0), z + 0.03],
        [X + k, Math.max(Y - k, 0), z + 0.05],
        [X + k, Y + k, z],
        [X - k, Y + k, z + 0.015],
        [0, 0, 1, 1],
      );
    }
  }
  return m;
};
// water pump with its pressure tank, blue box over it
export const pump = (m) => {
  m.ink(0x2f62a0, plain, 0, 120).block(0, 0.06, 0, 0.36, 0.34, 0.3).ink(0xdadbd8, plain, 0, 120).lathe([[0.15, 0.4], [0.15, 0.62], [0.08, 0.72], [0.001, 0.74]], 9); // prettier-ignore
  return m.ink(0x4678ad, plain).pipe([[0.18, 0.2, 0], [0.4, 0.2, 0], [0.4, 0.05, -0.25]], 0.02, 4); // prettier-ignore
};
const bush = (m, n, r, rad, h, y0, kind = 0, c = 0x4a7a32, cells = 5) => {
  m.ink(c, leaf, r(90) * 255, cells, kind);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + r(91) * 3,
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad;
    m.quad([-x, y0, -z], [x, y0, z], [x, y0 + h, z], [-x, y0 + h, -z], [0, 0, 1, 1], true);
  }
  return m;
};
// potted plant: leafy, spiky (sansevieria, crown of thorns), palm-like or in flower
export const plant = (m, r, s = 1) => {
  const c = pick(POT, r(2)),
    k = r(3),
    w = (0.14 + 0.07 * r(4)) * s;
  m.ink(c, plain, 0, c === 0x30486e ? 190 : 40).lathe([[w * 0.75, 0], [w * 1.05, w * 1.5], [w * 0.9, w * 1.45]], 8); // prettier-ignore
  const y = w * 1.2;
  if (k < 0.5) bush(m, 3, r, w * 2.4, w * 4.4, y, 0, pick([0x3f7030, 0x55853a, 0x35602f, 0x6c8c3c], r(5)), 4);
  else if (k < 0.75) bush(m, 3, r, w * 1.7, w * 4.8, y, 1, pick([0x5f8a4c, 0x7e9440], r(5)), 3);
  else if (k < 0.9) {
    bush(m, 3, r, w * 2.2, w * 3.6, y, 0, 0x476f34, 5);
    bush(m, 2, (n) => r(n + 7), w * 1.9, w * 3.7, y + w * 0.7, 0, pick([0xc23a5c, 0xd8662a, 0xe0c040, 0xd9d2dc], r(6)), 6);
  } else bush(m, 4, r, w * 3.4, w * 7, y, 1, 0x4f7f38, 3);
  return m;
};
// a bed along a wall from x0 to x1: an edge of bricks filled with earth, flowering shrubs and tall leaves in it. drop: how far the ground lies below
export const bed = (m, x0, x1, drop, r) => {
  const w = 0.75;
  const w0 = Math.min(0, m.ground(x0, w, -drop) + drop, m.ground(x1, w, -drop) + drop); // on a slope its lower end is a wall, and goes deep: see DEEP in terrace.js
  if (w0 < -0.9) return m;
  m.ink(0xb8a894, brick, r(1) * 255, r(2) < 0.5 ? 0 : 1).box(x0, x1, w0 - drop - (m.land ? 1.6 : 0.3), 0.1 - drop, 0.02, w, 'd');
  m.ink([0.09, 0.055, 0.035], yard, 1).top(x0 + 0.09, x1 - 0.09, 0.1, w - 0.09, 0.105 - drop);
  const n = Math.max(1, Math.round((x1 - x0) / 0.75)),
    kind = r(3);
  for (let i = 0; i < n; i++) {
    const q = (k) => r(k + 13 * i + 20),
      tall = q(1) < 0.18;
    m.put(x0 + ((i + 0.5) * (x1 - x0)) / n, 0.08 - drop, w * (0.4 + 0.2 * q(2)), q(3) * 6, (m) => {
      if (tall) return bush(m, 3, q, 0.42, 1.5 + 0.5 * q(4), 0, 1, 0x4f8038, 3);
      bush(m, 3, q, 0.42 + 0.12 * q(5), 0.65 + 0.35 * q(4), 0, 0, pick([0x3f7030, 0x4c7d35, 0x35602f], q(6)), 7);
      if (kind < 0.7)
        bush(m, 2, (k) => q(k + 5), 0.36, 0.5, 0.32, 0, pick([0xc23a5c, 0xd8662a, 0xe0c040, 0xd9d2dc], kind * 1.4), 9);
    });
  }
  return m;
};
// a clipped hedge along x from x0 to x1, h high, its middle at z = 0: a dark core with sheets of small leaves on all sides of it
export const hedge = (m, x0, x1, h, r) => {
  const n = Math.max(1, Math.round((x1 - x0) / 0.7)),
    st = (x1 - x0) / n,
    c = pick([0x3f7030, 0x4c7d35, 0x35602f, 0x5a7f2e], r(0)),
    k = st * 0.72;
  if (x1 - x0 < 0.4) return m;
  const y = Array.from({ length: n + 1 }, (_, i) => m.ground(x0 + i * st, 0)); // it goes up and down with the ground
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * st,
      q = (j) => r(1 + i * 5 + j),
      t = h + 0.1 * (q(0) - 0.5);
    m.push().move(0, (y[i] + y[i + 1]) / 2, 0);
    m.ink([0.05, 0.1, 0.025], plain, 0, 10).box(
      x - st / 2,
      x + st / 2,
      -0.3,
      h - 0.05,
      -0.19,
      0.19,
      (i ? 'l' : '') + (i < n - 1 ? 'r' : '') + 'd',
    );
    m.ink(c, leaf, q(1) * 255, 11, 0);
    for (const e of [1, -1])
      m.quad(
        [x - e * k, -0.05, e * 0.27],
        [x + e * k, -0.05, e * 0.27],
        [x + e * k, t + 0.06, e * 0.19],
        [x - e * k, t + 0.06, e * 0.19],
        [0, 0, 1, 1],
      );
    m.quad([x - k, t - 0.05, 0.36], [x + k, t - 0.05, 0.36], [x + k, t - 0.02, -0.36], [x - k, t - 0.02, -0.36], [0, 0, 1, 1]);
    m.pop();
  }
  return m.solid(x0, x1, -0.22, 0.22, Math.min(...y) - 0.3, Math.max(...y) + h);
};
export const plants = (m, r, l, n = 4) => {
  for (let i = 0; i < n; i++) m.put((i + 0.5) * (l / n) - l / 2 + (r(i + 40) - 0.5) * 0.15, 0, (r(i + 50) - 0.5) * 0.15, r(i + 60) * 6, (m) => plant(m, (q) => r(q * 7 + i * 13), 0.75 + r(i + 70) * 0.7)); // prettier-ignore
  return m;
};
// air conditioner, outside part, on brackets; its pipe climbs up and goes in
export const cooler = (m, r = () => 0.5, up = 0.9) => {
  m.ink(0xd9d7cd, plain, 0, 60).block(0, 0, 0.21, 0.82, 0.56, 0.29, '');
  m.ink(0xffffff, poster, 57).wall(-0.4, 0.4, 0.01, 0.55, 0.357, true);
  m.ink(0x4b4d4f, plain).box(-0.34, -0.3, -0.05, 0, 0, 0.4, 'u').box(0.3, 0.34, -0.05, 0, 0, 0.4, 'u');
  return m.ink(0xcfcbbd, plain).pipe([[0.43, 0.14, 0.14], [0.52, 0.18, 0.06], [0.52, up, 0.035], [0.4, up + 0.08, -0.05]], 0.026, 5); // prettier-ignore
};
// a rail or line with washing, from x0 to x1 at height y
export const washing = (m, x0, x1, y, z, r) => {
  m.ink(0x9a9d9f, steel).rod([x0, y, z], [x1, y, z], 0.012, 4);
  let x = x0 + 0.12;
  for (let i = 0; x < x1 - 0.3 && i < 14; i++) {
    const k = r(i + 100),
      w = k < 0.45 ? 0.46 : k < 0.75 ? 0.3 : 0.62,
      h = k < 0.45 ? 0.62 : k < 0.75 ? 0.85 : 0.75,
      c = pick([0xd6d4cc, 0x2b3a5e, 0x8e2f2c, 0xc79a3c, 0x3c6f7d, 0xb9788a, 0x26292c, 0x7fa0b8, 0x5b7d4a], r(i + 120));
    if (x + w > x1) break;
    m.ink(c, cloth, r(i + 130) * 255, k > 0.9 ? 6 : 0);
    if (k < 0.45) {
      // a shirt: body and two short sleeves
      m.hung([x + 0.08, y - h, z], [x + w - 0.08, y - h, z], [x + w - 0.08, y - 0.04, z], [x + 0.08, y - 0.04, z]);
      m.hung([x, y - 0.24, z], [x + 0.08, y - 0.27, z], [x + 0.08, y - 0.05, z], [x + 0.06, y - 0.05, z], 110);
      m.hung([x + w - 0.08, y - 0.27, z], [x + w, y - 0.24, z], [x + w - 0.06, y - 0.05, z], [x + w - 0.08, y - 0.05, z], 110);
    } else m.hung([x, y - h, z + 0.02], [x + w, y - h * (0.96 + 0.06 * r(i)), z + 0.02], [x + w, y, z], [x, y, z]);
    x += w + 0.05 + 0.12 * r(i + 140);
  }
  return m;
};
// what gets about where the house stands that is being built: ways() of js/traffic/isles.js, set by work.js
export const here = { ways: ANY };
// a wheel at z, seen from the side: tyre, rim, spokes
const spoked = (m, x, y, z, R, w, n = 14) =>
  m.put(x, y, z, Math.PI / 2, (m) => {
    const P = (t, q, z) => [Math.cos(t) * q, Math.sin(t) * q, z];
    m.ink(0x1a1b1d, plain, 0, 60);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        q = R - w * 1.6;
      m.quad(P(a, R, w), P(b, R, w), P(b, q, w * 0.8), P(a, q, w * 0.8)).quad(
        P(b, R, -w),
        P(a, R, -w),
        P(a, q, -w * 0.8),
        P(b, q, -w * 0.8),
      );
      m.quad(P(a, R, -w), P(b, R, -w), P(b, R, w), P(a, R, w)).quad(P(b, q, -w), P(a, q, -w), P(a, q, w), P(b, q, w));
    }
    m.ink(0x9a9da0, steel).rod([0, 0, -w * 1.5], [0, 0, w * 1.5], R * 0.1, 5);
    for (let i = 0; i < 5; i++) m.rod([Math.cos(i * 0.628) * (R - w), Math.sin(i * 0.628) * (R - w), 0], [-Math.cos(i * 0.628) * (R - w), -Math.sin(i * 0.628) * (R - w), 0], 0.004, 3); // prettier-ignore
  });
// a bicycle for errands on its stand, nose to +z: low frame, mudguards, a basket before the handlebar
export const bicycle = (m, r = () => 0.4) => {
  const c = pick([0x7a1f22, 0x27508f, 0x2b6e62, 0x1d2126, 0xb9682a], r(1));
  spoked(m, 0, 0.31, -0.52, 0.31, 0.018);
  spoked(m, 0, 0.31, 0.54, 0.31, 0.018);
  m.ink(c, steel)
    .rod([0, 0.3, -0.06], [0, 0.76, -0.2], 0.018, 5)
    .rod([0, 0.3, -0.06], [0, 0.62, 0.36], 0.02, 5)
    .rod([0, 0.42, -0.1], [0, 0.72, 0.34], 0.014, 5)
    .rod([0.05, 0.31, -0.52], [0.02, 0.62, -0.17], 0.01, 4)
    .rod([-0.05, 0.31, -0.52], [-0.02, 0.62, -0.17], 0.01, 4)
    .rod([0, 0.3, -0.06], [0, 0.31, -0.52], 0.013, 4)
    .rod([0.045, 0.31, 0.54], [0.02, 0.66, 0.38], 0.012, 4)
    .rod([-0.045, 0.31, 0.54], [-0.02, 0.66, 0.38], 0.012, 4);
  m.ink(0x909396, steel)
    .rod([0, 0.62, 0.36], [0, 0.98, 0.27], 0.013, 5)
    .rod([-0.28, 1.0, 0.16], [0, 0.98, 0.28], 0.011, 4)
    .rod([0.28, 1.0, 0.16], [0, 0.98, 0.28], 0.011, 4)
    .rod([-0.1, 0.3, -0.06], [0.1, 0.3, -0.06], 0.02, 5)
    .rod([-0.05, 0.3, -0.45], [-0.2, 0, -0.4], 0.009, 3)
    .block(0, 0.64, -0.52, 0.13, 0.015, 0.36, '');
  m.ink(0x17181a, plain, 0, 70).block(0, 0.78, -0.24, 0.15, 0.06, 0.25, '');
  m.ink(0x5a5d60, bars, 0, 4, 4).box(-0.17, 0.17, 0.68, 0.92, 0.42, 0.68, 'u');
  return m;
};
// the handcart that brings the luggage from the pier and the ice to the shops; its handle at -z
export const handcart = (m, r = () => 0.4) => {
  for (const x of [-0.44, 0.44]) spoked(m, x, 0.27, 0.1, 0.27, 0.025, 12);
  m.ink(pick([0x2f6fb5, 0x3f7f5a, 0xb3261c, 0x8a8d90], r(1)), steel);
  for (const x of [-0.36, 0.36]) {
    m.rod([x, 0.38, 0.8], [x, 0.38, -0.7], 0.018, 5).rod([x, 0.38, -0.7], [x, 0.92, -1.0], 0.018, 5);
    m.rod([x, 0.38, -0.55], [x, 0, -0.58], 0.016, 4).rod([x, 0.38, 0.8], [x, 0.78, 0.82], 0.016, 4);
  }
  m.rod([-0.36, 0.92, -1.0], [0.36, 0.92, -1.0], 0.018, 5).rod([-0.36, 0.78, 0.82], [0.36, 0.78, 0.82], 0.016, 4);
  m.ink(0x7a5a3a, wood, 4, 12).box(-0.4, 0.4, 0.39, 0.42, -0.68, 0.82, '');
  if (r(2) < 0.4) m.put(-0.05, 0.42, 0.35, 0.1, (m) => crate(m, pick([0xb3261c, 0x2f6fb5, 0x2f7a4f], r(3))));
  else if (r(2) < 0.7)
    m.put(0, 0.42, 0.3, 0.2, (m) => carton(m, 0.5, 0.4, 0.4, r(4))).put(0.05, 0.42, -0.25, -0.1, (m) =>
      carton(m, 0.42, 0.3, 0.36, r(5)),
    );
  return m;
};
// a small wooden boat hauled up for new paint, bow to +z, 3.9 m long
export const boat = (m, r = () => 0.4) => {
  const c = pick([0x2f6f8f, 0x3f7f5a, 0xb5462f, 0xd6cfbd], r(1)),
    N = 9,
    at = (i) => {
      const t = i / N, // from the stern to the bow
        w = 0.56 * Math.min(1, 0.78 + t) * Math.sqrt(Math.max(1 - Math.max(t - 0.35, 0) ** 2 * 2.32, 0.003));
      return {
        z: -1.75 + 3.9 * t,
        w,
        keel: 0.62 + 0.42 * Math.max(t - 0.6, 0) ** 1.6 * 2,
        rim: 1.1 + 0.5 * Math.max(t - 0.45, 0) ** 1.8,
      };
    };
  for (let i = 0; i < N; i++) {
    const a = at(i),
      b = at(i + 1);
    for (const s of [-1, 1]) {
      const A = [s * a.w * 0.62, a.keel + 0.09, a.z],
        B = [s * b.w * 0.62, b.keel + 0.09, b.z],
        Au = [s * a.w, a.rim, a.z],
        Bu = [s * b.w, b.rim, b.z],
        q = (p, v, u, w, two) => (s > 0 ? m.quad(p, v, u, w, null, two) : m.quad(v, p, w, u, null, two));
      m.ink(c, wood, 3, 6);
      q(B, A, Au, Bu, true);
      m.ink(0x5a2d22, wood, 3, 6); // the bottom, in red lead
      q([0, b.keel, b.z], [0, a.keel, a.z], A, B, true);
      m.ink(0xc9b48a, wood, 5, 14).rod(Au, Bu, 0.025, 4);
    }
  }
  const a = at(0);
  m.ink(c, wood, 3, 6).quad(
    [-a.w, a.rim, a.z],
    [a.w, a.rim, a.z],
    [a.w * 0.62, a.keel + 0.05, a.z],
    [-a.w * 0.62, a.keel + 0.05, a.z],
    null,
    true,
  );
  m.ink(0x9a7a50, wood, 7, 14);
  for (const [z, w] of [[-0.9, 0.4], [0.35, 0.43]]) m.box(-w, w, 0.95, 0.98, z - 0.12, z + 0.12, ''); // prettier-ignore
  m.ink(0x6a5236, wood, 9, 10); // two trestles
  for (const z of [-1.05, 0.95]) {
    m.block(0, 0.52, z, 1.0, 0.09, 0.09, '');
    for (const x of [-0.42, 0.42]) for (const e of [-1, 1]) m.rod([x, 0.54, z], [x * 1.15, 0, z + e * 0.24], 0.028, 4);
  }
  m.solid(-0.55, 0.55, -1.75, 2.1, 0, 1.2);
  if (r(2) < 0.6) m.put(0.85, 0, -0.6, 0, (m) => bucket(m, 0xd8d8d4));
  return m;
};
// a small motorcycle on its stand, nose to +z: the step-through that carries the country. On an island without any, what does its work there
export const scooter = (m, r = () => 0.4) => {
  if (!here.ways.bikes) return (r(3) < 0.55 ? bicycle(m, r) : handcart(m, (n) => r(n + 5))).solid(-0.2, 0.2, -0.8, 0.8, 0, 0.9);
  const c = pick([0xb3221d, 0x1d2126, 0x27508f, 0xd8d8d4, 0x2b6e62, 0x7a1f3a], r(1)),
    dark = 0x1a1b1d;
  const wheel = (z) => {
    m.put(0, 0.28, z, Math.PI / 2, (m) => {
      // a ring lying in the x, y plane
      const n = 12;
      for (const [ra, rb, w, col] of [
        [0.28, 0.215, 0.05, dark],
        [0.21, 0.19, 0.03, 0x9a9da0],
      ]) {
        // prettier-ignore
        m.ink(col, plain, 0, 60);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.2832,
            b = ((i + 1) / n) * 6.2832,
            P = (t, q, z) => [Math.cos(t) * q, Math.sin(t) * q, z];
          m.quad(P(a, ra, w), P(b, ra, w), P(b, rb, w * 0.8), P(a, rb, w * 0.8)).quad(P(b, ra, -w), P(a, ra, -w), P(a, rb, -w * 0.8), P(b, rb, -w * 0.8)); // prettier-ignore
          if (ra > 0.25) m.quad(P(a, ra, -w), P(b, ra, -w), P(b, ra, w), P(a, ra, w)); // the rim lies in the tyre
        }
      }
      m.ink(0x8d9093, steel).rod([0, 0, -0.06], [0, 0, 0.06], 0.045, 6);
      for (let i = 0; i < 5; i++) m.rod([0, 0, 0], [Math.cos(i * 1.257) * 0.2, Math.sin(i * 1.257) * 0.2, 0], 0.009, 3);
    });
  };
  wheel(-0.6);
  wheel(0.62);
  // engine, frame, exhaust, stand
  m.ink(0x54575a, plain, 0, 120).block(0, 0.22, -0.02, 0.2, 0.22, 0.34, '');
  m.ink(0x8d9093, steel)
    .rod([0.13, 0.3, 0.05], [0.15, 0.27, -0.75], 0.042, 6)
    .rod([-0.1, 0.3, -0.2], [-0.24, 0, -0.12], 0.012, 4);
  m.ink(0x2a2c2e, plain).block(0, 0.27, -0.42, 0.14, 0.09, 0.4, '');
  // body: tail, middle, leg shield and front, in slanted slabs
  const slab = (z0, y0, z1, y1, h0, h1, w0, w1, col) => {
    m.ink(col, plain, 0, 215);
    const P = [
        [-w0, y0, z0],
        [w0, y0, z0],
        [w1, y1, z1],
        [-w1, y1, z1],
      ],
      Q = P.map(([x, y, z], i) => [x * 0.8, y + (i < 2 ? h0 : h1), z]);
    m.quad(Q[1], Q[0], Q[3], Q[2]).quad(P[0], P[1], P[2], P[3]);
    m.quad(P[1], P[0], Q[0], Q[1]).quad(P[3], P[2], Q[2], Q[3]).quad(P[2], P[1], Q[1], Q[2]).quad(P[0], P[3], Q[3], Q[0]);
  };
  slab(-0.86, 0.66, -0.2, 0.45, 0.1, 0.22, 0.06, 0.12, c);
  slab(-0.22, 0.42, 0.3, 0.4, 0.16, 0.12, 0.1, 0.08, c);
  slab(0.24, 0.3, 0.42, 0.86, 0.1, 0.12, 0.2, 0.1, r(2) < 0.5 ? c : 0xd6d6d2);
  slab(0.4, 0.88, 0.56, 0.8, 0.16, 0.1, 0.1, 0.07, c);
  slab(0.42, 0.58, 0.86, 0.56, 0.03, 0.03, 0.055, 0.05, c);
  m.ink(dark, plain, 0, 90).rod([0, 0.86, 0.42], [0, 0.3, 0.62], 0.026, 5);
  m.ink(0x17181a, plain, 0, 70).block(0, 0.74, -0.4, 0.23, 0.09, 0.66, 'd');
  m.ink(0x909396, steel).rod([-0.3, 1.0, 0.34], [0.3, 1.0, 0.34], 0.012, 5);
  m.ink(dark, plain).rod([-0.36, 1.0, 0.33], [-0.22, 1.0, 0.34], 0.02, 5).rod([0.36, 1.0, 0.33], [0.22, 1.0, 0.34], 0.02, 5);
  m.ink(0xe8eaea, plain, 0, 250)
    .block(0, 0.9, 0.585, 0.13, 0.09, 0.03)
    .ink(0xb01712, plain, 0, 230)
    .block(0, 0.7, -0.885, 0.1, 0.06, 0.03);
  m.ink(0x2a2c2e, plain);
  for (const s of [-1, 1])
    m.rod([s * 0.2, 1.0, 0.36], [s * 0.27, 1.17, 0.33], 0.006, 3).block(s * 0.28, 1.16, 0.33, 0.1, 0.065, 0.02);
  m.ink(0xffffff, poster, 48 + Math.floor(r(3) * 2)).back(-0.1, 0.1, 0.48, 0.62, -0.9, true);
  if (r(4) < 0.4) {
    m.ink(0x8d9093, steel); // wire basket
    m.ink(0x5a5d60, bars, 0, 4, 4).box(-0.17, 0.17, 0.72, 0.93, 0.58, 0.82, 'du');
  }
  return m.solid(-0.2, 0.2, -0.86, 0.84, 0, 0.95); // the handlebar gives way
};
export const tyre = (m, y = 0, r = 0.3) =>
  m.ink(0x1b1b1c, plain).lathe([[r * 0.6, y], [r, y + 0.03], [r, y + 0.14], [r * 0.6, y + 0.17], [r * 0.6, y]], 10); // prettier-ignore
export const gas = (m, c = 0x2f7a4f) =>
  m.ink(c, plain, 0, 90).lathe([[0.15, 0], [0.17, 0.06], [0.17, 0.5], [0.1, 0.62], [0.04, 0.64], [0.1, 0.66], [0.1, 0.76]], 9); // prettier-ignore
export const sack = (m, c = 0xd9d2bd) =>
  m
    .ink(c, cloth, 40, 0)
    .block(0, 0, 0, 0.52, 0.2, 0.38)
    .ink(c, cloth, 40, 0)
    .block(0.02, 0.2, 0.01, 0.42, 0.05, 0.3)
    .solid(-0.26, 0.26, -0.19, 0.19, 0, 0.23);
// under: another stands on it, and its tape is not seen
export const carton = (m, l = 0.45, h = 0.36, w = 0.36, r = 0.5, under = false) => {
  m.ink(pick([0xa67c4e, 0x94693d, 0xb58a5a], r), plain, 0, 20).block(0, 0, 0, l, h, w);
  return under ? m : m.ink(0xc9b06a, plain, 0, 120).box(-l / 2, l / 2, h, h + 0.002, -0.03, 0.03, 'dlrbf');
};
// crate of bottles
export const crate = (m, c = 0xb3261c, col = 5) => {
  m.ink(c, plain, 0, 90).block(0, 0, 0, 0.42, 0.24, 0.32, 'u');
  return m.ink(0xffffff, goods, 7, 0).top(-0.2, 0.2, -0.15, 0.15, 0.22).solid(-0.21, 0.21, -0.16, 0.16, 0, 0.24);
};
export const bucket = (m, c = 0x2f6fb5) => m.ink(c, plain, 0, 130).lathe([[0.11, 0], [0.15, 0.28], [0.16, 0.28], [0.13, 0.03]], 9); // prettier-ignore
export const broom = (m) => {
  m.ink(0x9c7b4a, wood, 3, 5).rod([0, 0.3, 0.12], [0, 1.25, 0.01], 0.011, 4);
  return m
    .ink(0xc2a25c, M.thatch, 9)
    .quad([-0.13, 0, 0.17], [0.13, 0, 0.17], [0.03, 0.36, 0.11], [-0.03, 0.36, 0.11], null, true);
};
export const ladder = (m, h = 2.6, c = 0x9ea2a5) => {
  m.ink(c, steel);
  for (const x of [-0.2, 0.2]) m.rod([x, 0, 0.55], [x, h, 0], 0.018, 4);
  for (let y = 0.3; y < h; y += 0.3) m.rod([-0.2, y, 0.55 * (1 - y / h)], [0.2, y, 0.55 * (1 - y / h)], 0.013, 4);
  return m;
};
// upright glass fridge full of drinks, lit
export const fridge = (m, r = () => 0.3) => {
  const c = pick([0xc7ccd0, 0xa91d18, 0x1d4c94], r(1));
  m.ink(c, plain, 0, 170).block(0, 0.05, -0.32, 0.68, 1.95, 0.6, 'd');
  m.ink(0x1c1e20, plain, 0, 90).wall(-0.3, 0.3, 0.2, 1.66, -0.015);
  m.ink(0xffffff, goods, 5, 0, 70, 160).quad([-0.28, 0.23, -0.01], [0.28, 0.23, -0.01], [0.28, 1.63, -0.01], [-0.28, 1.63, -0.01], [0, 0, 1, 1]); // prettier-ignore
  return m.ink(0xffffff, poster, 40, 40).wall(-0.33, 0.33, 1.7, 1.98, -0.012, true).solid(-0.34, 0.34, -0.62, 0, 0, 2);
};
export const freezer = (m, r = () => 0.3) => {
  m.ink(0xdadfe2, plain, 0, 170).block(0, 0.06, -0.3, 1.2, 0.78, 0.6).ink(0xffffff, poster, 41, 0).wall(-0.55, 0.55, 0.14, 0.78, 0.002, true); // prettier-ignore
  return m.ink(0x9fb4be, plain, 0, 250).box(-0.56, 0.56, 0.84, 0.87, -0.56, -0.04).solid(-0.6, 0.6, -0.6, 0, 0, 0.87);
};
// television, fan, clock, calendar, altar: the walls of a room
export const tv = (m, w = 0.95) => {
  m.ink(0x111214, plain, 0, 200).block(0, 0, 0.03, w, w * 0.58, 0.05, 'b');
  return m.ink(0xffffff, poster, 42, 90, 1).wall(-w / 2 + 0.02, w / 2 - 0.02, 0.02, w * 0.58 - 0.02, 0.058, true);
};
export const fan = (m, stand = true) => {
  const y = stand ? 1.05 : 0;
  m.ink(0xc9ccc9, plain, 0, 130);
  if (stand) m.lathe([[0.2, 0], [0.18, 0.04], [0.02, 0.05]], 10).rod([0, 0.04, 0], [0, y - 0.1, 0], 0.017, 5); // prettier-ignore
  m.ink(0x3f6f9e, plain, 0, 150);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4;
    m.quad([0, y, 0.05], [Math.cos(a) * 0.17, y + Math.sin(a) * 0.17, 0.03], [Math.cos(a + 0.7) * 0.18, y + Math.sin(a + 0.7) * 0.18, 0.07], [Math.cos(a + 1) * 0.07, y + Math.sin(a + 1) * 0.07, 0.06], null, true); // prettier-ignore
  }
  m.ink(0xd9dbd8, bars, 0, 3, 3, 2);
  return m.quad([-0.21, y - 0.21, 0.1], [0.21, y - 0.21, 0.1], [0.21, y + 0.21, 0.1], [-0.21, y + 0.21, 0.1], null, true);
};
// a rack of shelves w wide against a wall; list: [column, row] of the goods sheet from below
export const shelves = (m, w, h, cells, dep = 0.36, c = 0xb9bcbd, r = () => 0.5) => {
  const n = Math.max(2, Math.round(h / 0.42)),
    st = h / n;
  m.ink(c, plain, 0, 90);
  m.wall(-w / 2, w / 2, 0, h, 0.01 - dep).back(-w / 2, w / 2, 0, h, -dep);
  for (const x of [-w / 2, w / 2 - 0.03]) m.box(x, x + 0.03, 0, h, -dep, 0.0, 'db');
  for (let i = 0; i <= n; i++)
    m.ink(c, plain, 0, 90).box(-w / 2, w / 2, i * st + 0.06, i * st + 0.085, -dep, 0, i ? 'blr' : 'blrd');
  for (let i = 0; i < n; i++) {
    const [a, b] = cells[i % cells.length],
      q = Math.max(1, Math.round(w / 0.62)),
      o = r(i + 300),
      z = -0.05 - 0.05 * r(i + 310),
      y = i * st + 0.085,
      t = y + (st - 0.03) * (0.72 + 0.22 * r(i + 320));
    m.ink(0xffffff, goods, a, b, 0, 90).quad([-w / 2 + 0.03, y, z], [w / 2 - 0.03, y, z], [w / 2 - 0.03, t, z], [-w / 2 + 0.03, t, z], [o, 0, o + q, 1]); // prettier-ignore
    m.quad([-w / 2 + 0.03, t, z], [w / 2 - 0.03, t, z], [w / 2 - 0.03, t, z - 0.2], [-w / 2 + 0.03, t, z - 0.2], [o, 0.8, o + q, 0.92]); // prettier-ignore
  }
  return m.solid(-w / 2, w / 2, -dep, 0, 0, h);
};
// glass counter w wide, front at z = 0
export const counter = (m, w, cell, h = 0.98, base = 0xd8d5cc, lit = 40) => {
  m.ink(base, plain, 0, 110).box(-w / 2, w / 2, 0, h * 0.42, -0.55, 0);
  const n = Math.max(1, Math.round(w / 0.6));
  // the goods lie on a slanted board with closed ends
  const X = w / 2 - 0.02,
    lo = h * 0.42 + 0.03,
    hi = h * 0.84;
  m.ink(0xffffff, goods, cell[0], cell[1], lit * 0.7, 200).quad([-X, lo, -0.05], [X, lo, -0.05], [X, hi, -0.46], [-X, hi, -0.46], [0, 0, n, 1]); // prettier-ignore
  m.ink(base, plain, 0, 110).face([X, lo, -0.05], [X, lo, -0.46], [X, hi, -0.46]).face([-X, lo, -0.46], [-X, lo, -0.05], [-X, hi, -0.46]); // prettier-ignore
  m.quad([X, lo, -0.46], [-X, lo, -0.46], [-X, hi, -0.46], [X, hi, -0.46]);
  m.ink(0xc5c8ca, steel);
  for (const x of [-w / 2, w / 2 - 0.02])
    m.box(x, x + 0.02, h * 0.42, h, -0.02, 0, 'du').box(x, x + 0.02, h - 0.02, h, -0.55, 0, 'd');
  m.box(-w / 2, w / 2, h - 0.02, h, -0.02, 0.003, 'b').box(-w / 2, w / 2, h * 0.42, h * 0.42 + 0.02, -0.02, 0.003, 'b');
  m.ink(0x9fb0b4, plain, 0, 250).top(-w / 2, w / 2, -0.55, -0.44, h - 0.005);
  return m.solid(-w / 2, w / 2, -0.55, 0, 0, h);
};
export const cartonPile = (m, r) => {
  let y = 0;
  for (let i = 0; i < 2 + r(1) * 3; i++) {
    const h = 0.26 + r(i + 5) * 0.16;
    m.put((r(i + 9) - 0.5) * 0.08, y, 0, (r(i + 12) - 0.5) * 0.3, (m) =>
      carton(m, 0.42 + r(i + 15) * 0.12, h, 0.36, r(i + 18), i + 1 < 2 + r(1) * 3),
    );
    y += h;
  }
  return m.solid(-0.27, 0.27, -0.2, 0.2, 0, y);
};
// light tube on a ceiling at y, along z
export const tube = (m, x, y, z, l = 1.2, warm = false) => {
  m.ink(0xd9dbda, plain, 0, 60).box(x - 0.035, x + 0.035, y - 0.03, y, z - l / 2, z + l / 2, 'u');
  return m
    .ink(warm ? 0xffd9a0 : 0xf2fffb, lamp, 130, 1)
    .box(x - 0.015, x + 0.015, y - 0.06, y - 0.032, z - l / 2 + 0.03, z + l / 2 - 0.03, 'u');
};
export const bulb = (m, x, y, z, k = 90, c = 0xffd08a) => m.ink(c, lamp, k).lathe([[0.001, y - 0.05], [0.035, y - 0.01], [0.012, y + 0.05]], 6, x, 0, z); // prettier-ignore
// the blue plate with the number of the house, i of 32: the next house has the next one; y: its middle, w: how wide
export const number = (m, i, y, w = 0.2) => {
  const [a, b] = [(i & 3) / 4, 1 - ((i >> 2) & 7) / 8],
    h = w / 4;
  return m
    .ink(0xffffff, poster, 91)
    .quad(
      [-w / 2, y - h, 0.012],
      [w / 2, y - h, 0.012],
      [w / 2, y + h, 0.012],
      [-w / 2, y + h, 0.012],
      [a, b - 1 / 8, a + 1 / 4, b],
    );
};
// electricity meter: round glass on its base, with the wires that come and go
export const meter = (m, y = 1.75) => {
  m.ink(0x55585a, plain, 0, 60).block(0, y, 0.03, 0.17, 0.24, 0.06, 'b').ink(0xd5d8d6, plain, 0, 240);
  m.put(0, y + 0.13, 0.06, 0, (m) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283,
        b = ((i + 1) / 8) * 6.283;
      m.face([0, 0, 0.09], [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.05], [Math.cos(b) * 0.075, Math.sin(b) * 0.075, 0.05]);
      m.quad([Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0], [Math.cos(b) * 0.08, Math.sin(b) * 0.08, 0], [Math.cos(b) * 0.075, Math.sin(b) * 0.075, 0.05], [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.05]); // prettier-ignore
    }
  });
  return m.ink(0x1d1e20, plain).pipe([[-0.04, y, 0.03], [-0.04, y - 0.14, 0.03], [-0.1, y - 0.16, 0.02], [-0.1, y + 0.7, 0.02]], 0.008, 3); // prettier-ignore
};
export const letterbox = (m, c = 0xb3261c) => m.ink(c, plain, 0, 120).block(0, 1.05, 0.07, 0.26, 0.3, 0.12, 'b').ink(0x1a1a1a, plain).wall(-0.09, 0.09, 1.27, 1.29, 0.132); // prettier-ignore
export const hammock = (m, l = 2.4, c = 0x3f7f8d) => {
  const n = 8;
  m.ink(c, cloth, 77, 0);
  let a = null;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1,
      y = 1.25 - 0.62 * (1 - t * t),
      w = 0.06 + 0.34 * (1 - t * t),
      b = [[(t * l) / 2, y + w * 0.35, -w], [(t * l) / 2, y - w * 0.1, 0], [(t * l) / 2, y + w * 0.35, w]]; // prettier-ignore
    if (a) m.quad(a[1], b[1], b[0], a[0], null, true).quad(a[2], b[2], b[1], a[1], null, true);
    a = b;
  }
  return m.ink(0xb9b3a0, plain).rod([-l / 2, 1.27, 0], [-l / 2 - 0.35, 1.7, 0], 0.008, 3).rod([l / 2, 1.27, 0], [l / 2 + 0.35, 1.7, 0], 0.008, 3); // prettier-ignore
};
// two bowls on the step for the dog, and its mat
export const bowls = (m) => {
  m.ink(0xb9bdc0, steel).lathe([[0.1, 0], [0.12, 0.05], [0.1, 0.05], [0.08, 0.02], [0.001, 0.02]], 8); // prettier-ignore
  m.ink(0x2f6fb5, plain, 0, 120).lathe([[0.09, 0], [0.11, 0.05], [0.09, 0.045], [0.001, 0.03]], 8, 0.28, 0, 0.04); // prettier-ignore
  return m.ink(0x7a4a3c, cloth, 3, 4).box(-0.9, -0.25, 0, 0.015, -0.2, 0.25);
};
export const shoes = (m, r, n = 3) => {
  for (let i = 0; i < n; i++)
    m.put(i * 0.3 - n * 0.15, 0, r(i + 7) * 0.12, (r(i + 8) - 0.5) * 0.8, (m) => {
      // sandals: a sole wider at the toes, two straps that meet between them
      const c = pick([0x2a2a2c, 0x7a4a2a, 0x2f5f9e, 0xb9b5ab, 0xa8323a], r(i + 9));
      for (const s of [-1, 1])
        m.put(s * (0.06 + 0.02 * r(i + 20)), 0, s * 0.03 * r(i + 21), s * (0.25 * r(i + 22) - 0.1), (m) => {
          const P = [[-0.03, -0.12], [-0.034, -0.05], [-0.044, 0.05], [-0.034, 0.11], [0, 0.13], [0.034, 0.11], [0.044, 0.05], [0.034, -0.05], [0.03, -0.12]], // prettier-ignore
            y = 0.024;
          m.ink(shade(c, 0.45), plain, 0, 40);
          P.forEach((p, k) => {
            const q = P[(k + 1) % P.length];
            m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]);
          });
          m.ink(shade(c, 0.35, [0.5, 0.45, 0.38]), plain, 0, 40);
          for (let k = 1; k < P.length - 1; k++)
            m.face([P[0][0], y, P[0][1]], [P[k][0], y, P[k][1]], [P[k + 1][0], y, P[k + 1][1]]);
          m.ink(c, plain, 0, 120);
          for (const e of [-1, 1])
            m.rod([e * 0.036, y, -0.01], [e * 0.02, y + 0.03, 0.035], 0.007, 3).rod(
              [e * 0.02, y + 0.03, 0.035],
              [0, y, 0.08],
              0.006,
              3,
            );
        });
    });
  return m;
};
// spirit house on its post in a corner of the yard; a plain one of the household gods
export const spirits = (m, r = () => 0.5) => {
  const c = pick([0xd9d2c0, 0xc79a3c, 0x9a3a2a, 0x7a5230], r(1));
  m.ink(0xc9c2b2, plain, 0, 40).block(0, 0, 0, 0.62, 0.12, 0.62).lathe([[0.09, 0.12], [0.07, 0.3], [0.07, 1.05], [0.13, 1.15]], 8).block(0, 1.15, 0, 0.74, 0.06, 0.74, ''); // prettier-ignore
  m.ink(c, plain, 0, 90);
  for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.18]) m.block(x, 1.21, z, 0.035, 0.36, 0.035, 'du');
  m.block(0, 1.21, -0.1, 0.34, 0.3, 0.16);
  m.ink(0xa03a1c, M.rooftile, 9, 0, 2);
  for (const [w, y0, y1, l] of [
    [0.34, 1.55, 1.82, 0.58],
    [0.2, 1.75, 2.02, 0.44],
  ])
    // prettier-ignore
    for (const s of [-1, 1])
      m.quad([(-s * l) / 2, y0, s * w], [(s * l) / 2, y0, s * w], [(s * l) / 2, y1, 0], [(-s * l) / 2, y1, 0], null, true);
  m.ink(0xc9962e, plain, 0, 180);
  for (const s of [-1, 1]) m.rod([s * 0.29, 1.8, 0], [s * 0.35, 2.05, 0], 0.012, 3).face([s * 0.27, 1.55, 0.3 * s], [s * 0.27, 1.55, -0.3 * s], [s * 0.27, 1.8, 0]); // prettier-ignore
  // garlands, red water glasses, incense
  m.ink(0xe0a020, plain, 0, 60).pipe([[-0.2, 1.5, 0.21], [-0.1, 1.38, 0.23], [0.02, 1.36, 0.23], [0.12, 1.4, 0.23], [0.2, 1.5, 0.21]], 0.016, 4); // prettier-ignore
  m.ink(0xa81d22, plain, 0, 230);
  for (const x of [-0.12, 0, 0.12])
    m.lathe(
      [
        [0.02, 1.21],
        [0.024, 1.27],
      ],
      6,
      x,
      0,
      0.27,
    );
  return m.solid(-0.35, 0.35, -0.35, 0.35, 0, 1.9);
};
// red floor shrine of a Chinese household
export const shrine = (m) => {
  m.ink(0xa3160f, plain, 0, 170)
    .block(0, 0, -0.2, 0.6, 0.62, 0.36, 'f')
    .ink(0x7a0f0a, plain, 0, 60)
    .wall(-0.27, 0.27, 0.04, 0.58, -0.3);
  m.ink(0xd9a53a, plain, 0, 180).block(0, 0.62, -0.17, 0.68, 0.05, 0.44, '').block(0, 0.67, -0.2, 0.4, 0.09, 0.05, '').block(-0.28, 0, -0.03, 0.04, 0.62, 0.04).block(0.28, 0, -0.03, 0.04, 0.62, 0.04); // prettier-ignore
  m.ink(0xff5a30, lamp, 60, 1).lathe([[0.02, 0.1], [0.028, 0.14], [0.001, 0.2]], 5, -0.16, 0, -0.1).lathe([[0.02, 0.1], [0.028, 0.14], [0.001, 0.2]], 5, 0.16, 0, -0.1); // prettier-ignore
  return m
    .solid(-0.34, 0.34, -0.39, 0.05, 0, 0.67)
    .ink(0xc99a3a, plain, 0, 150)
    .lathe(
      [
        [0.05, 0.05],
        [0.07, 0.12],
        [0.05, 0.13],
      ],
      7,
      0,
      0,
      -0.1,
    );
};
export { POT, STOOL, pane, sheet };
