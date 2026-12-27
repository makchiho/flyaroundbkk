// The way into a block that many people live in: a stair behind a lattice, letter boxes, a guard's table, a little roof, a path, motorbikes. In the
// country only (b.reg > 0). Flats with galleries have a stair every fifth bay and a shop below; js/shade/low.js paints the same: blockWall()
import { M, FLOOR, h11, pick, mix, dim, housePaint, plaster, concrete, iron, door, steps, board, facing } from './parts.js';
import { isPublic } from './rules.js';
import { room } from './rooms.js';
import { NINE } from '../../mod/boardgrid.js';
import * as T from './things.js';

// a school, a hospital has one behind its porch, and in a very long front one more every ten bays
export const stair = (b, i, n) =>
  b.reg > 0 && (isPublic(b.st) ? n > 6 && i && i < n - 1 && (i - (n >> 1)) % 7 === 0 : n > 3 && i % 5 === 2);
export const shop = (b, i, j, n) => b.reg > 0 && !j && n > 5 && h11(b.s * 23) < 0.55 && i < (n > 8 ? 2 : 1);
// doors in a colour of their own: warm ones in a cool wall, cool ones in a warm wall
export const doorPaint = (s, c) => {
  const a = h11(s * 7.7) < 0.5;
  return c[2] > c[0] ? (a ? [0.4, 0.13, 0.08] : [0.46, 0.3, 0.13]) : a ? [0.08, 0.25, 0.37] : [0.1, 0.28, 0.17];
};
const HEAD = 2.3; // the height of the way in

// letter boxes of sheet metal from x to the right, on a wall at z
function boxes(m, x, z, n) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const [a, y] = [x + i * 0.27, 0.95 + j * 0.21];
      m.ink([0.5, 0.52, 0.53], M.steel).box(a, a + 0.255, y, y + 0.195, z, z + 0.14, 'b');
      m.ink([0.04, 0.04, 0.04], M.plain).wall(a + 0.05, a + 0.2, y + 0.13, y + 0.155, z + 0.143);
    }
}
// somebody sits here by night, and one leaves the parcels here by day
function guard(m, x, z, r) {
  m.place(x, z, 0, (m) => {
    T.table(m, 0.95, 0.55, 0.74, r(1) < 0.5 ? 0x8a6a48 : 0xc9ccce);
    m.put(0.1, 0, -0.55, 0, (m) => T.chair(m, r(2) < 0.5 ? 0xb8302a : 0x2c5fa8));
    m.put(-0.25, 0.75, 0, 0.2, (m) => T.carton(m, 0.3, 0.2, 0.22));
  }, 0.6); // prettier-ignore
}
// the stair of a block of flats, in front of bay x .. x + bw of its galleries
// pub: of a public building, in the colour of its trim, with wider openings and neither letter boxes nor a guard
export function tower(m, b, w, x, bw, fh, floors, paint, fine, pub = null) {
  const H = b.f.wt,
    r = (n) => h11(b.s * 41.3 + x * 0.37 + n * 5.1),
    a = x + 0.08,
    e = x + bw - 0.08,
    c = x + bw / 2,
    // the stairs of a school stand out before the eaves and go up through them: a long wall and its roof are broken every 28 metres
    wide = pub && Math.min(w.free, w.kerb) > 3.4,
    Z = wide ? 1.25 : 0.4,
    sl = pub ? 1.1 : 0.55,
    tone = pub ? mix(paint, pub.trim, 0.6) : mix(paint, doorPaint(b.s, paint), 0.42),
    up = wide ? H + 1.7 : b.f.hr > 0 ? H - 0.02 : H + b.f.par + 0.3,
    slots = Array.from({ length: floors - 1 }, (_, j) => [
      c - sl,
      c + sl,
      (j + 1) * fh + fh * 0.33,
      (j + 1) * fh + fh * 0.33 + 1.25,
    ]),
    sky = m.sky;
  plaster(m, b, tone, pub ? pub.old * 0.8 : 0.75).pierced(a, e, 0, up, Z, [[c - 0.7, c + 0.7, 0, HEAD], ...slots], 0.14);
  m.box(a, e, -0.3 - b.drop, up, 0, Z, 'bfud');
  if (wide) m.box(a, e, H - 0.1, up, -2.6, 0, 'fud');
  if (wide || b.f.hr <= 0)
    concrete(m, [0.56, 0.55, 0.52]).box(a - 0.08, e + 0.08, up, up + 0.12, wide ? -2.68 : -0.5, Z + 0.1, '');
  m.sky = -0.11;
  // a lattice of fins, and behind it the landing
  for (const [x0, x1, y0, y1] of slots) {
    m.ink([0.34, 0.33, 0.3], M.plain).wall(x0, x1, y0, y1, 0.02);
    m.ink(dim(tone, 1.1), M.plain, 9, 20);
    for (let y = y0 + 0.1; y < y1; y += 0.2) m.box(x0, x1, y, y + 0.06, Z - 0.14, Z - 0.02, 'blr');
    m.box(c - 0.03, c + 0.03, y0, y1, Z - 0.13, Z - 0.03, 'bud');
  }
  m.sky = sky;
  for (const [p, q] of [[a, c - 0.7], [c + 0.7, e]]) m.solid(p, q, 0, Z, 0, H); // prettier-ignore
  concrete(m, [0.42, 0.4, 0.37])
    .box(c - 0.7, c + 0.7, -0.3 - b.drop, FLOOR, 0, Z, 'bd')
    .solid(c - 0.7, c + 0.7, 0, Z, -0.3, FLOOR, 2);
  m.lamp(c, 2.45, Z + 1.3, 0.12);
  if (!fine || pub) return;
  concrete(m, [0.58, 0.57, 0.54]).box(a, e, 2.45, 2.56, Z, Z + 1.15, 'b');
  T.tube(m, c, 2.45, Z + 0.5, 0.6);
  boxes(m, c + 0.8, Z, Math.floor((e - c - 0.85) / 0.27));
  m.ink([0.1, 0.2, 0.42], M.plain, 0, 90).box(c - 1.15, c - 0.83, 1.6, 1.82, Z, Z + 0.02, 'b');
  if (b.drop > 0.12 && b.drop < 0.6) m.put(c, FLOOR, Z, 0, (m) => steps(m, 0, 0, 1.4, FLOOR + b.drop - 0.13));
  if (Math.min(w.free, w.kerb) > 2.6 && b.drop < 0.6) m.put(0, -b.drop, 0, 0, (m) => guard(m, x - 0.6, 1.35, r));
}
// the way up, in the wall behind the gallery: the first flight, seen through the door of the tower
export function firstFlight(m, x, bw, y, z) {
  const c = x + bw / 2,
    sky = m.sky;
  m.sky = -0.15;
  m.ink([0.5, 0.49, 0.45], M.plain, 9, 60).wall(c - 0.65, c + 0.65, y, y + 2.25, z - 2.2);
  m.side(c - 0.65, z - 2.2, z, y, y + 2.25, 1)
    .side(c + 0.65, z - 2.2, z, y, y + 2.25, -1)
    .under(c - 0.65, c + 0.65, z - 2.2, z, y + 2.25);
  concrete(m, [0.45, 0.43, 0.4]);
  for (let i = 0; i < 9; i++)
    m.box(c - 0.65, c + 0.65, y, y + (i + 1) * 0.175, z - 0.2 - (i + 1) * 0.22, z - 0.2 - i * 0.22, 'blrd');
  m.sky = sky;
}
// a shop in the ground floor of flats: its room behind the gallery, its board on the beam
const LET = [0, 6, 7, 10]; // noodles, groceries, a hairdresser, coffee
export function letShop(m, b, w, x, bw, i, dp, fine) {
  const ty = LET[Math.floor(h11(b.s * 31 + i * 3.7) * 3.99)],
    r = (n) => h11(b.s * 77.1 + i * 9.3 + n * 3.17),
    d = b.tris ? 0 : Math.min((w.face < 2 ? b.L : b.W) - dp - 0.6, 5.5),
    sign = Math.floor(h11(b.s * 13 + i) * 8.99),
    [p, q] = [x + 0.3, x + bw - 0.3];
  if (d > 3 && fine) {
    m.put(
      x + bw / 2,
      FLOOR,
      -dp,
      0,
      (m) => (room(m, { ty, w: q - p, d, h: 2.45 - FLOOR, r, sign, fine }), m.keeper((q - p) * 0.2, -0.7)),
    );
    m.solid(p, q, -dp - d, -dp, -0.3, FLOOR, 2).solid(p, q, -dp - d - 0.1, -dp - d, 0, 2.45);
  } else m.ink(0xffffff, M.shop, ty).wall(p, q, FLOOR, 2.45, -dp - 0.05, true);
  const l = bw - 0.3;
  board(m, x + 0.15, x + bw - 0.15, 2.24, 2.24 + l * 0.235, 0.02, 0.1, ty * NINE + sign, 1);
}

// ---- the back of a high row that looks on open ground ----
const back = (w) => w.rear && w.l > 11 && w.free > 3.6;
// the one nearest to a street, and a second one if a street passes there too
export const backdoor = (b, w) =>
  b.reg > 0 &&
  b.f.wt > 8.8 &&
  b.drop < 0.6 &&
  b.walls
    .filter(back)
    .sort((p, q) => p.street - q.street || q.free - p.free)
    .slice(0, 2)
    .some((q, i) => q === w && (!i || q.street < 45));
export const WAY = 1.5; // metres: its door
export function entrance(m, b, w, x, detail) {
  const fine = detail > 1,
    r = (n) => h11(b.s * 91.3 + n * 7.7),
    c = housePaint(h11(b.s * 31.7 + 2)),
    lo = -b.drop,
    [p, q] = [x - 1.7, x + 1.7],
    ink = pick([[0.45, 0.17, 0.1], [0.14, 0.3, 0.42], [0.16, 0.32, 0.22]], r(1)); // prettier-ignore
  concrete(m, [0.45, 0.43, 0.4])
    .box(p, q, lo - 0.5, FLOOR, 0, 1.9, 'bd')
    .solid(p, q, 0, 1.9, -0.4, FLOOR, 2);
  m.box(x - 1.2, x + 1.2, lo - 0.5, FLOOR / 2, 1.9, 2.25, 'bd');
  m.ink(dim(c, 0.95), M.plain, 9, 40);
  for (const e of [p + 0.15, q - 0.15])
    m.block(e, 0, 1.72, 0.22, 2.75, 0.22, 'du').solid(e - 0.11, e + 0.11, 1.61, 1.83, 0, 2.75);
  iron(m, ink, b.s, 60, 19).quad([p - 0.2, 2.75, 2.2], [q + 0.2, 2.75, 2.2], [q + 0.2, 3.15, 0], [p - 0.2, 3.15, 0], null, true);
  m.ink(dim(ink, 0.7), M.plain, 9, 20).box(p - 0.2, q + 0.2, 2.62, 2.77, 2.12, 2.2, '');
  m.lamp(x, 2.7, 3.1, 0.17);
  if (!fine) m.ink(dim(doorPaint(b.s, c), 0.85), M.plain, 9, 30).wall(x - WAY / 2, x + WAY / 2, FLOOR, FLOOR + 2.15, 0.014);
  const sky = m.sky;
  m.sky = -0.13; // a tube burns under the little roof all night
  if (fine)
    m.put(0, FLOOR, 0, 0, (m) => {
      door(m, x - WAY / 2 + 0.05, x + WAY / 2 - 0.05, 2.13, -0.085, doorPaint(b.s, c), { n: 2, r: r(2) });
      m.ink([0.3, 0.27, 0.23], M.wood, 9, 12, 40, 255);
      for (const s of [-1, 1])
        m.box(x + s * (WAY / 2 - 0.03) - 0.03, x + s * (WAY / 2 - 0.03) + 0.03, 0, 2.15, -0.11, -0.03, 'b');
      m.box(x - WAY / 2, x + WAY / 2, 2.12, 2.15, -0.11, -0.03, 'b');
      boxes(m, x + WAY / 2 + 0.15, 0, 3);
      m.put(x - 1.2, 0, 0.35, 0, (m) => T.plant(m, r, 0.9));
    });
  m.ink([0.5, 0.48, 0.44], M.plain, 9, 30).top(p + 0.3, q - 0.3, 0.02, 1.88, FLOOR + 0.006);
  m.sky = sky;
  if (fine) T.tube(m, x, 2.72, 0.9, 1.1);
  m.put(0, lo, 0, 0, (m) => {
    if (fine) guard(m, q + 0.9, 1.2, r);
    // a path as far as the street, or into the yard
    const far = Math.min(w.free - 0.6, w.street < 16 ? w.street : 5),
      g = (x, z) => m.ground(x, z) + 0.05;
    m.tread(x - 1, x + 1, 2, far);
    concrete(m, [0.5, 0.48, 0.44]);
    m.sky = -0.03; // the tube reaches the path as well
    for (let z = 2.2; z + 0.4 < far; z += 1.5) {
      const e = Math.min(far, z + 1.46);
      m.quad(
        [x - 0.9, g(x - 0.9, e), e],
        [x + 0.9, g(x + 0.9, e), e],
        [x + 0.9, g(x + 0.9, z), z],
        [x - 0.9, g(x - 0.9, z), z],
        null,
        true,
      );
    }
    m.sky = sky;
    // the motorbikes of the house along the wall, under a roof of sheets
    const { cars, trucks } = T.here.ways,
      side = x > 0 ? -1 : 1,
      room = w.l / 2 + Math.abs(x) - 3.4, // from the porch to the far end of the wall
      n = Math.min(7, Math.floor(room / 0.8));
    if (n < 3 || (!cars && !trucks && r(4) < 0.5)) return;
    const x0 = x + side * (side > 0 ? 3.2 : 2.6),
      l = n * 0.8,
      [u, v] = side > 0 ? [x0, x0 + l] : [x0 - l, x0];
    if (Math.abs(m.ground(u, 1.2) - m.ground(v, 1.2)) > 0.5) return;
    for (let i = 0; fine && i < n; i++)
      if (r(10 + i) < 0.75) m.place(u + (i + 0.5) * 0.8, 1.25, (r(20 + i) < 0.5 ? 0 : Math.PI) + 0.12 * (r(30 + i) - 0.5), (m) => T.scooter(m, (k) => r(k + i * 13 + 40)), 0.5); // prettier-ignore
    iron(m, [0.44, 0.45, 0.45], b.s, 110, 19).quad([u, 2.05, 2.5], [v, 2.05, 2.5], [v, 2.4, 0.02], [u, 2.4, 0.02], null, true);
    m.ink([0.32, 0.34, 0.34], M.steel);
    if (fine) for (const e of [u + 0.1, (u + v) / 2, v - 0.1]) m.rod([e, m.ground(e, 2.4) - 0.1, 2.4], [e, 2.06, 2.4], 0.03, 5);
    m.rod([u, 2.04, 2.4], [v, 2.04, 2.4], 0.025, 4);
  });
}
