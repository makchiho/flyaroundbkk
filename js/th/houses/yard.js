// The ground that belongs to a house, up to its fence: what stands in the shade of the wall and between the door and the gate. Fences and
// gates themselves come from js/mod/signs.js, the verge beyond them from js/th/roadside.
import { M, S1, h11, rnd, pick, mix, dim, iron, concrete, facing } from './parts.js';
import { REGION } from './rules.js';
import * as T from './things.js';

export function yard(m, b, A, env, door) {
  const r = (n) => rnd(Math.floor(b.s * 1e6), n + 200),
    w = b.main,
    // where signs.js draws the fence: a metre inside the kerb
    room = Math.min(w.free - 0.5, w.front && w.kerb < 14 ? Math.min(w.kerb - 1.3, 3.5 + 2 * h11(b.s * 3.3)) : w.free - 0.5),
    X = w.l / 2,
    y = -b.drop; // things stand on the ground, not on the floor
  facing(m.push(), b, w).move(0, y, 0);
  const side = door > 0 ? -1 : 1, // the wider half of the front
    { st } = A;
  if (room > 1) {
    m.put(side * (X - 0.7), 0, 0.42, 0, (m) => T.plants(m, r, 1.2, 4));
    if (r(1) < 0.6) m.put(-side * (X - 0.4), 0, 0.45, 0, (m) => T.plant(m, r, 1.2));
    if (b.reg !== REGION.BANGKOK && r(2) < 0.65)
      m.put(-side * (X - 1.2), 0, 0.6, 0, (m) => (T.jar(m, 1.15), m.move(-side * -1, 0, 0), r(3) < 0.6 && T.jar(m, 1.0)));
    if (r(4) < 0.35) m.put(side * (X - 1.7), 0, 0.5, 0, (m) => T.bowls(m)); // the dog's
  }
  if (room > 2.6) {
    if (r(5) < 0.75) m.put(side * (X - 1.1), 0, 1.7, r(6) * 0.8 - 0.4, (m) => T.scooter(m, r));
    if (st !== S1.STILT && st !== S1.POLES && r(7) < 0.35)
      m.put(-side * (X - 1), 0, 1.7, r(8), (m) => (r(9) < 0.5 ? T.marble(m, r) : T.platform(m, 1.8, 1.2)));
  }
  // the spirit house in the corner of the lot, away from the shadow of the house
  if (room > 3.2 && st !== S1.SHACK && st !== S1.GRANARY && r(10) < 0.5)
    m.put(side * (X + 0.2), 0, room - 0.7, 0, (m) => T.spirits(m, r));
  // a roof for the car: sheets on four thin posts
  const shed =
    (st === S1.TWO || st === S1.LOW || st === S1.VILLA || st === S1.HALF || st === S1.CUBE) &&
    room > 3.4 &&
    w.l > 6 &&
    r(11) < 0.6;
  if (shed) {
    const l = Math.min(3, X - 0.6),
      x = -side * (X - l / 2),
      d = Math.min(room - 0.1, 5.2),
      h = Math.min(2.7, b.f.wt - 0.3) + b.drop,
      c = pick([[0.45, 0.46, 0.45], [0.16, 0.29, 0.38], [0.2, 0.33, 0.25], [0.4, 0.2, 0.13]], r(12)); // prettier-ignore
    if (Math.abs(x - door) > l / 2 + 0.3) {
      concrete(m, [0.46, 0.44, 0.41]).box(x - l / 2, x + l / 2, -0.3, 0.03, 0.05, d, 'db');
      iron(m, c, b.s, 70, 19).quad(
        [x - l / 2 - 0.15, h - 0.25, d + 0.2],
        [x + l / 2 + 0.15, h - 0.25, d + 0.2],
        [x + l / 2 + 0.15, h, 0],
        [x - l / 2 - 0.15, h, 0],
        null,
        true,
      );
      m.ink([0.3, 0.31, 0.31], M.steel);
      for (const e of [-1, 1]) {
        for (const z of [0.12, d - 0.1])
          m.rod([x + (e * l) / 2, 0, z], [x + (e * l) / 2, h - (0.25 * z) / d - 0.03, z], 0.035, 5);
        m.solid(x + (e * l) / 2 - 0.05, x + (e * l) / 2 + 0.05, d - 0.15, d - 0.05, 0, h);
        m.rod([x + (e * l) / 2, h - 0.05, 0.05], [x + (e * l) / 2, h - 0.3, d + 0.1], 0.03, 4);
      }
      if (r(13) < 0.5) m.put(x, 0.03, d * 0.55, r(14) < 0.5 ? 0.1 : Math.PI, (m) => T.scooter(m, (n) => r(n + 30)));
    }
  }
  m.pop();
  // a bed of flowers along the ends of the house
  if (b.reg !== REGION.BANGKOK && st !== S1.SHACK && st !== S1.STILT && st !== S1.POLES && st !== S1.GRANARY && r(40) < 0.5)
    for (const q of b.walls)
      if (q !== w && q.l > 4 && q.free > 2 && Math.abs(q.nx * w.nx + q.nz * w.nz) < 0.5) {
        facing(m.push(), b, q);
        T.bed(m, -q.l / 2 + 0.4, q.l / 2 - 0.4, b.drop, (n) => r(n + 60 + q.face * 90));
        m.pop();
      }
  // behind or beside the house: the line with the washing, the water tank and its pump, the gas
  const back = b.walls.filter((q) => q !== w && q.free > 1.6 && q.l > 2.5).sort((p, q) => q.free - p.free)[0];
  if (!back) return;
  facing(m.push(), b, back).move(0, y, 0);
  const l = Math.min(back.l - 0.8, 4);
  if (back.free > 2.4 && r(15) < 0.7) {
    m.ink([0.5, 0.5, 0.48], M.steel)
      .rod([-l / 2, 0, 1.6], [-l / 2, 1.85, 1.6], 0.022, 5)
      .rod([l / 2, 0, 1.6], [l / 2, 1.85, 1.6], 0.022, 5);
    T.washing(m, -l / 2, l / 2, 1.8, 1.6, (n) => r(n + 60));
  }
  // the tank at the end that is farther from the street, and never where another street runs past
  const g = back.nz * w.nx - back.nx * w.nz > 0 ? -1 : 1;
  if (r(16) < 0.6 && !A.y0 && back.street > 4) m.put(g * (back.l / 2 - 0.7), 0, 0.62, 0, (m) => (T.tank(m), m.move(-0.95 * g, 0, 0), T.pump(m)));
  if (r(17) < 0.4) m.put(-back.l / 2 + 0.4, 0, 0.3, 0, (m) => T.gas(m));
  if (r(18) < 0.3) m.put(-back.l / 2 + 1.2, 0, 0.3, 0, (m) => (T.bucket(m), m.move(0.45, 0, 0), T.broom(m)));
  m.pop();
}
