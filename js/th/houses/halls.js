// Flats, offices and schools (kind 2), sheds, mills, markets and workshops (kind 5), plain temple halls (7) and roofs on posts (8): walls
// divided as blockWall(), shedWall() and hallWall() in js/shade/low.js paint them, and what stands in and before them.
import { M, board, S2, S5, FLOOR, h11, h21, rnd, unitKey, pick, mix, dim, housePaint, woodPaint, timber, plaster, iron, concrete, glass, window, door, steps, railing, roof, gables, flat, traced, facing, plinth } from './parts.js'; // prettier-ignore
import { FIRMS, SHOWN, roofLook, isPublic } from './rules.js';
import { front } from './front.js';
import { court } from './court.js';
import { templeRoof, BAND, LINE } from '../kit/roofs.js';
import { dinner } from './beach.js';
import * as T from './things.js';
import { terrace } from './terrace.js';
import { yard, garden } from './yard.js';
import { look } from './homes.js';
import { stair, shop, tower, firstFlight, letShop, doorPaint } from './entry.js';

// ---- flats, offices, schools ----
export function block(m, b, env, detail) {
  const fine = detail > 1,
    { s, st } = b,
    school = isPublic(st),
    hotel = st === S2.HOTEL,
    flats = st === S2.FLATS || hotel,
    hs = h11(s * 57),
    clinic = st === S2.CLINIC,
    seat = st > S2.CLINIC, // the authorities, and what has no name
    paint = clinic
      ? mix([0.8, 0.82, 0.79], housePaint(hs), 0.1)
      : seat
        ? mix([0.82, 0.77, 0.64], housePaint(hs), 0.14)
        : school
          ? mix([0.8, 0.77, 0.68], housePaint(hs), 0.3)
          : flats
            ? mix(housePaint(hs), hotel ? [0.86, 0.83, 0.74] : [0.74, 0.73, 0.69], hotel ? 0.2 : 0.5)
            : mix([0.78, 0.77, 0.74], housePaint(hs), 0.5),
    trim = clinic
      ? pick([[0.1, 0.36, 0.26], [0.14, 0.34, 0.52]], hs) // prettier-ignore
      : seat
        ? hs < 0.4 ? [0.42, 0.14, 0.09] : hs < 0.7 ? [0.36, 0.24, 0.12] : [0.14, 0.3, 0.24] // prettier-ignore
        : school
          ? hs < 0.4 ? [0.12, 0.26, 0.46] : hs < 0.7 ? [0.44, 0.2, 0.1] : [0.12, 0.36, 0.22] // prettier-ignore
          : [0.46, 0.47, 0.47],
    old = hotel ? 0.12 : clinic ? 0.1 : seat ? 0.15 : school && b.reg > 0 ? 0.2 : 0.75, // how much the rains have left on the walls
    rail = school && b.reg > 0 && h11(s * 17.3) < 0.6 ? mix(paint, trim, 0.5) : paint, // every second one has its parapets painted
    H = b.f.wt,
    floors = Math.max(1, Math.floor(H / (flats ? 2.95 : 3.5) + 0.4)),
    fh = H / floors,
    render = (m) => plaster(m, b, paint, old),
    lived = flats && !hotel, // stairs and shops: entry.js
    leaf = lived && b.reg > 0 ? doorPaint(s, paint) : woodPaint(h11(s * 7.7));
  for (const w of b.walls) {
    const n = Math.max(1, Math.floor(w.l / (school ? 4 : 3.6) + 0.5)),
      bw = w.l / n,
      open = w.front && (school || flats) && bw > 2.6,
      near = fine && (w.front || w.free > 3);
    facing(m.push(), b, w);
    const high = w.front && terrace(m, b, w, fine, 2);
    if (!high) plinth(m, b, w, 0.03);
    for (let j = 0; j < floors; j++) {
      const y = j * fh;
      if (open) {
        // an open corridor along the front, the rooms behind it
        const dp = school ? 2.2 : 1.35,
          top = fh - 0.32,
          holes = [],
          rooms = [],
          ground = j === 0,
          yf = ground ? FLOOR : y + 0.01;
        for (let i = 0; i < n; i++) {
          const x = -w.l / 2 + i * bw,
            key = unitKey(s, w.l, w.face, i + 16 * j);
          holes.push([x + 0.13, x + bw - 0.13, y, y + top]);
          rooms.push({ x, key, way: (lived || school) && stair(b, i, n), sells: lived && shop(b, i, j, n) });
        }
        render(m).pierced(-w.l / 2, w.l / 2, y, y + fh, 0, holes, 0.2);
        if (school) m.ink(trim, M.plain, 9, 20).wall(-w.l / 2, w.l / 2, y + fh - 0.3, y + fh - 0.06, 0.012);
        const sky = m.sky;
        m.sky = hotel ? -0.03 : sky * 0.6; // a guest house keeps lamps burning on its galleries
        m.ink([0.4, 0.37, 0.33], M.tile, s * 255, 30, 20, 60).top(-w.l / 2, w.l / 2, -dp, -0.0, yf);
        if (ground)
          concrete(m, [0.42, 0.4, 0.37])
            .wall(-w.l / 2, w.l / 2, 0, FLOOR, 0.012)
            .solid(-w.l / 2, w.l / 2, -dp, 0, -0.3, FLOOR, 2);
        m.ink([0.62, 0.61, 0.57], M.plain, 9, 10).under(-w.l / 2, w.l / 2, -dp, -0.2, y + top + 0.02);
        const back = rooms.flatMap(({ x, way, sells }) => way ? (ground && fine ? [[x + bw / 2 - 0.65, x + bw / 2 + 0.65, y, y + 2.25]] : []) : sells ? [[x + 0.3, x + bw - 0.3, y, 2.45]] : [[x + 0.35, x + 1.2, y, y + 2.05], [x + 1.5, x + bw - 0.35, y + 0.95, y + 2.1]]); // prettier-ignore
        render(m).pierced(-w.l / 2, w.l / 2, y, y + top + 0.02, -dp, back, fine ? 0.08 : 0);
        if (school) m.ink(dim(trim, 0.75), M.plain, 9, 30).wall(-w.l / 2, w.l / 2, yf, yf + 0.11, -dp + 0.01);
        rooms.forEach(({ x, key, way, sells }, i) => {
          if (way) return void (ground && fine && firstFlight(m, x, bw, FLOOR, -dp));
          if (sells) return void letShop(m, b, w, x, bw, i, dp, near);
          const z = -dp - (fine ? 0.08 : -0.014);
          m.put(x + 0.35, y, 0, 0, (m) =>
            door(m, 0, 0.85, 2.05, z, leaf, {
              r: rnd(key, 3),
              fine: near && j < 3,
            }),
          );
          if (school)
            m.ink(mix(trim, [0.5, 0.48, 0.42], 0.5), M.shutter, rnd(key, 4) * 255, 30, 2).wall(
              x + 1.5,
              x + bw - 0.35,
              y + 0.95,
              y + 2.1,
              z,
            );
          else
            window(m, x + 1.5, x + bw - 0.35, y + 0.95, y + 2.1, z, {
              trim: [0.36, 0.36, 0.36],
              n: 2,
              r: rnd(key, 7),
              fine: near && j < 3,
            });
          if (hotel) i % 2 || T.bulb(m, x + bw / 2, y + top - 0.12, -dp / 2, 150);
          else if (i % 2 === 0) T.tube(m, x + bw / 2, y + top, -dp / 2, 0.6);
          if (!near || j > 2) return;
          const r = (q) => rnd(key, q + 30);
          if (school) {
            if (i % 2) m.put(x + bw / 2 + 0.4, yf, -dp + 0.35, 0, (m) => T.bench(m, 1.6));
            if (r(1) < 0.4) m.put(x + 1.35, y, -dp + 0.02, 0, (m) => m.ink(0xffffff, M.poster, 56, 0).wall(-0.45, 0.45, 1.2, 1.8, 0.01, true)); // prettier-ignore
          } else {
            if (hotel) r(2) < 0.6 && m.put(x + bw - 1, yf, -dp + 0.45, 0.4, (m) => T.chair(m, 0xe6e2d6));
            else if (r(2) < 0.5) T.washing(m, x + 1.4, x + bw - 0.4, y + 1.95, -dp + 0.6, (q) => r(q + 9));
            if (r(3) < 0.5) m.put(x + 0.75, yf, -dp + 0.3, 0, (m) => T.shoes(m, r, 3));
            if (r(4) < 0.3) m.put(x + bw - 0.6, yf, -dp + 0.35, 0, (m) => T.plant(m, r, 0.7));
          }
        });
        m.sky = sky;
        if (!ground) {
          if (hs < 0.6 || school)
            for (const [x0, x1] of holes) plaster(m, b, rail, old).wall(x0, x1, y, y + 1.02, -0.02).back(x0, x1, y, y + 1.02, -0.14).top(x0, x1, -0.14, -0.02, y + 1.02); // prettier-ignore
          else for (const [x0, x1] of holes) railing(m, x0, x1, y, -0.07, [0.4, 0.4, 0.4], 1.02);
        } else {
          for (const [x0] of holes) m.solid(x0 - 0.26, x0, -0.2, 0, y, y + fh);
          if (school && b.reg > 0) {
            m.ink(trim, M.plain, 9, 20);
            for (const [x0] of holes) m.wall(Math.max(x0 - 0.26, -w.l / 2), x0, FLOOR, 0.95, 0.014);
          }
          m.solid(-w.l / 2, w.l / 2, -dp - 0.1, -dp, 0, H);
          if (fine && b.drop > 0.12 && !high) m.put(0, FLOOR, 0, 0, (m) => steps(m, 0, 0, Math.min(w.l, 6), b.drop));
        }
      } else {
        const band = !flats && !school,
          holes = [],
          put = [];
        for (let i = 0; i < n; i++) {
          const key = unitKey(s, w.l, w.face, i + 16 * j),
            x = -w.l / 2 + i * bw,
            way = band && w.front && j === 0 && i === Math.floor(n / 2),
            h = way ? [x + 0.2, x + bw - 0.2, y, y + 2.6] : band ? [x + 0.1, x + bw - 0.1, y + 0.95, y + fh - 0.55] : school ? [x + 0.35, x + bw - 0.35, y + 1, y + 2.3] : [x + bw / 2 - 0.8, x + bw / 2 + 0.8, y + 0.95, y + 2.1]; // prettier-ignore
          if (!(band || school || rnd(key, 1) > 0.15) || h[1] - h[0] < 0.5) continue;
          holes.push(h);
          put.push([h, key, way]);
        }
        render(m).pierced(-w.l / 2, w.l / 2, y, y + fh, 0, holes, fine ? 0.16 : 0);
        for (const [h, key, way] of put) {
          const z = fine ? -0.16 : 0.014;
          window(m, h[0], h[1], h[2], h[3], z, { trim, n: way ? 4 : band ? 3 : 4, r: rnd(key, 3), tint: band ? 80 : 0, fine: near && j < 4, light: way ? 0.5 : 0 }); // prettier-ignore
          if (way && fine) {
            // steps, a canopy, the plate with the name
            if (!high) steps(m, (h[0] + h[1]) / 2, 0, 3, 0.16 + b.drop, undefined, Math.min(w.free, w.kerb));
            concrete(m, [0.6, 0.6, 0.57]).box(h[0] - 0.5, h[1] + 0.5, 2.75, 2.95, 0, 1.9, 'b');
            for (const x of [h[0] - 0.3, h[1] + 0.3])
              m.block(x, 0, 1.65, 0.22, 2.75, 0.22, 'du').solid(x - 0.11, x + 0.11, 1.54, 1.76, 0, 2.75);
            m.put(h[0] - 0.7, 0, 0, 0, (m) => m.ink(0xffffff, M.poster, 51, 0).wall(-0.45, 0.35, 1.35, 1.75, 0.02, true)); // prettier-ignore
          }
        }
        if (band)
          m.ink(dim(paint, 1.05), M.plain, 9, 10).box(
            -w.l / 2,
            w.l / 2,
            y + fh - 0.49,
            y + fh - 0.35,
            0,
            fine ? 0.45 : 0.1,
            'blr',
          );
        else if (j) m.ink(dim(paint, 0.95), M.plain, 9, 10).box(-w.l / 2, w.l / 2, y - 0.06, y + 0.06, 0, 0.05, 'blr');
      }
    }
    if (open && (lived || school))
      for (let i = 0; i < n; i++)
        if (stair(b, i, n)) tower(m, b, w, -w.l / 2 + i * bw, bw, fh, floors, paint, near && !high, school && { trim, old });
    if (!open) m.solid(-w.l / 2, w.l / 2, -0.12, 0, -b.drop - 0.4, H);
    if (b.f.par > 0) render(m).wall(-w.l / 2, w.l / 2, H, H + b.f.par, 0);
    if (fine)
      for (const x of [-w.l / 2 + 0.3, w.l / 2 - 0.3])
        m.ink([0.6, 0.59, 0.55], M.plain, 9, 90).rod([x, 0.1, 0.06], [x, H, 0.06], 0.05, 6);
    m.pop();
  }
  top(m, b, fine, render);
  if (school && b.reg > 0) (front(m, b, detail, trim, paint, fh), court(m, b, detail, trim, paint));
  else if (school && fine && b.main.kerb > 9) flagpole(m, b);
  if (hotel) guests(m, b, fine);
  if (b.dine) dinner(m, b, fine);
}
// what makes a guest house of a block of rooms: the reception under a little roof with the name over it, pots, motorbikes for hire, a pool behind
function guests(m, b, fine) {
  const { s, main: w } = b,
    r = (n) => rnd(Math.floor(s * 1e6), n + 700),
    wood = [0.3, 0.17, 0.09],
    named = b.name >= 0, // else it is one of the blocks behind: names.js
    X = named ? Math.min(2.1, w.l / 2 - 0.3) : 0,
    low = -b.drop, // the ground, where the steps end
    up = b.drop > 0.25 ? -0.95 : 0, // above steps the desk and the pots stand back on the gallery
    // a cell of the sheet holds several names one above the other: number i of n
    plate = (cell, i, n, x0, x1, y0, y1, z, lit) =>
      m
        .ink(0xffffff, M.poster, cell, lit)
        .quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0.01, 1 - (i + 0.98) / n, 0.99, 1 - (i + 0.02) / n]);
  facing(m.push(), b, w);
  if (named) {
    iron(m, [[0.42, 0.16, 0.1], [0.14, 0.29, 0.2], [0.3, 0.2, 0.14]][Math.floor(r(1) * 2.99)], s, 30).quad([-X, 2.5, 1.5], [X, 2.5, 1.5], [X, 3, 0], [-X, 3, 0], null, true); // prettier-ignore
    m.ink(wood, M.plain, 9, 40);
    for (const x of [-X + 0.12, X - 0.12])
      m.block(x, low, 1.36, 0.13, 2.52 - low, 0.13, 'du').solid(x - 0.07, x + 0.07, 1.29, 1.43, low, 2.5);
    const y = 2.62,
      h = 0.5 * X;
    // a frame, open in front: from across the street a board behind the plate would show through it
    m.box(-X, X, y - 0.05, y + h + 0.05, 1.4, 1.5, 'f');
    for (const q of [y - 0.05, y + h]) m.box(-X, X, q, q + 0.05, 1.5, 1.54, 'b');
    for (const q of [-X, X - 0.05]) m.box(q, q + 0.05, y, y + h, 1.5, 1.54, 'bud');
    plate(64 + (b.name >> 2), b.name & 3, 4, -X + 0.05, X - 0.05, y, y + h, 1.53, 70);
  }
  if (fine) {
    if (named) {
      m.ink(wood, M.wood, 9, 14, 60).block(-X + 1.05, 0, 0.62 + up, 1.5, 1.02, 0.45, 'd');
      m.ink([0.72, 0.68, 0.6], M.plain, 9, 120).block(-X + 1.05, 1.02, 0.62 + up, 1.62, 0.05, 0.55, '');
      m.solid(-X + 0.3, -X + 1.8, 0.4 + up, 0.85 + up, 0, 1.05);
      m.keeper(-X + 1.05, 0.1 + up * 0.85);
      // paper globes under the little roof
      for (const x of [-X + 0.55, X - 0.7]) m.ink(0xffd9a0, M.lamp, 170).lathe([[0.001, 2.05], [0.11, 2.1], [0.16, 2.21], [0.11, 2.32], [0.001, 2.37]], 8, x, 0, 1); // prettier-ignore
    }
    if (b.dine !== w) garden(m, b, 0, 1.9, named ? 2 : 1.3);
    for (let i = 0, n = Math.min(8, Math.floor(w.l / 2.6)); i < n; i++) {
      const x = -w.l / 2 + 0.7 + i * 2.6;
      if (Math.abs(x) > X + 0.4 && r(i + 10) < 0.7)
        m.put(x, 0, 0.45 + up * 0.8, 0, (m) => T.plant(m, (k) => r(k + i * 11 + 30), 1.15));
    }
    if (named && w.l > 14 && w.free > 3 && r(3) < 0.6) {
      const x = w.l / 2 - 0.8;
      for (let i = 0; i < 3; i++) m.put(x - 0.85 - i * 0.85, low, 1.6, 0.15, (m) => T.scooter(m, (k) => r(k + i * 17 + 130)));
      m.ink([0.35, 0.35, 0.34], M.steel).block(x, low, 2, 0.05, 1.5, 0.05, 'd');
      m.ink(wood, M.plain, 9, 40).box(x - 0.42, x + 0.42, low + 1.1, low + 1.56, 1.98, 2.02, 'f');
      plate(52, 0, 2, x - 0.42, x + 0.42, low + 1.1, low + 1.56, 2.03, 0);
    }
  }
  m.pop();
  // planted beds along the other walls
  if (fine)
    for (const q of b.walls) {
      if (q === w || q.free < 2 || q.l < 5 || r(q.x + q.z) > 0.8) continue;
      facing(m.push(), b, q);
      const X = q.l / 2 - 0.4;
      if (q.face === (w.face ^ 1) && !b.tris && q.l > 13)
        (T.bed(m, -X, -5.2, b.drop, r), T.bed(m, 5.2, X, b.drop, (n) => r(n + 99))); // the pool may lie between
      else T.bed(m, -X, X, b.drop, (n) => r(n + 200 + q.face * 50));
      m.pop();
    }
  const back = b.tris || b.dine ? null : b.walls[w.face ^ 1];
  if (!back || back.free < 7.5 || back.l < 17 || b.drop > 0.8 || r(4) > 0.75) return;
  // the pool: a terrace of pale tiles, a rim, water, and loungers along it
  facing(m.push(), b, back);
  const y1 = 0.12,
    feet = [[-4.8, 0.9], [4.8, 0.9], [4.8, 7.1], [-4.8, 7.1], [0, 7.1]].map(([x, z]) => m.ground(x, z, -b.drop)), // prettier-ignore
    foot = Math.min(...feet, -b.drop);
  // its terrace reaches the ground at every corner; where that would make a wall of it, or the slope rises over the water, there is none
  if (foot < -1 || Math.max(...feet) > 0.1) return void m.pop();
  m.tread(-5.2, 5.2, 0, 7.5);
  m.ink([0.6, 0.55, 0.46], M.tile, s * 255, 40, 25, 50)
    .box(-4.8, 4.8, foot - 0.4, y1, 0.9, 7.1, 'd')
    .solid(-4.8, 4.8, 0.9, 7.1, foot - 0.4, y1, 2);
  m.ink([0.7, 0.7, 0.66], M.plain, 9, 60);
  for (const [x0, x1, z0, z1] of [[-3.5, 3.5, 3.2, 3.5], [-3.5, 3.5, 6.4, 6.7], [-3.5, -3.2, 3.5, 6.4], [3.2, 3.5, 3.5, 6.4]]) m.box(x0, x1, y1, y1 + 0.08, z0, z1, 'd'); // prettier-ignore
  m.ink([0.03, 0.3, 0.36], M.water).top(-3.2, 3.2, 3.5, 6.4, y1 + 0.04);
  if (fine)
    for (let i = 0; i < 4; i++)
      m.put(-3 + i * 2, y1, 2, 0, (m) => {
        m.ink([0.8, 0.78, 0.72], M.cloth, 9, 0).box(-0.3, 0.3, 0.26, 0.34, -0.3, 0.95, '');
        m.quad([-0.3, 0.34, -0.3], [0.3, 0.34, -0.3], [0.3, 0.8, -0.85], [-0.3, 0.8, -0.85], null, true);
        m.ink(wood, M.plain, 9, 40);
        for (const x of [-0.26, 0.26]) for (const z of [-0.25, 0.88]) m.block(x, 0, z, 0.05, 0.26, 0.05, 'du');
        if (i % 2) return;
        m.ink([0.45, 0.42, 0.36], M.steel).rod([1, 0, 0], [1, 2.3, 0], 0.03, 5);
        m.ink([[0.12, 0.3, 0.42], [0.55, 0.2, 0.1], [0.6, 0.56, 0.45]][Math.floor(r(5) * 2.99)], M.cloth, 9, 0).lathe([[1.25, 2], [0.001, 2.45]], 8, 1, 0, 0); // prettier-ignore
      });
  m.pop();
}
function top(m, b, fine, ink) {
  if (b.tris) return traced(m, b);
  m.push().at(b.x, b.y, b.z, b.yaw);
  roof(m, b, fine);
  gables(m, b, ink);
  return m.pop();
}
// the pole every school has before its middle door, on a stepped foot
export function flagpole(m, b, x = 0) {
  const w = b.main;
  facing(m.push(), b, w).move(x, 0, Math.min(w.free - 1, 7));
  m.move(0, m.ground(0, 0, -b.drop), 0);
  concrete(m, [0.72, 0.71, 0.68]).block(0, 0, 0, 2, 0.2, 2).block(0, 0.2, 0, 1.4, 0.2, 1.4).block(0, 0.4, 0, 0.8, 0.25, 0.8);
  m.solid(-1, 1, -1, 1, 0, 0.2, 1).solid(-0.4, 0.4, -0.4, 0.4, 0, 0.65);
  m.ink([0.75, 0.75, 0.74], M.steel).rod([0, 0.6, 0], [0, 8.5, 0], 0.05, 7, 0.03);
  m.ink(0xc9a13a, M.gilt).lathe([[0.001, 8.5], [0.08, 8.56], [0.08, 8.64], [0.001, 8.7]], 7); // prettier-ignore
  // the flag of the country: red, white, blue, white, red
  const R = [[0xa51931, 1], [0xf4f5f8, 1], [0x2d2a4a, 2], [0xf4f5f8, 1], [0xa51931, 1]]; // prettier-ignore
  let y = 8.35;
  for (const [c, k] of R) {
    const h = (k * 1.0) / 6;
    m.ink(c, M.cloth, 7, 0);
    for (let i = 0; i < 3; i++) {
      const z = (q) => 0.07 * Math.sin(q * 2.1),
        sag = (q) => -0.05 * q * q;
      m.quad([0.05 + i * 0.5, y - h + sag(i / 3), z(i)], [0.55 + i * 0.5, y - h + sag((i + 1) / 3), z(i + 1)], [0.55 + i * 0.5, y + sag((i + 1) / 3), z(i + 1)], [0.05 + i * 0.5, y + sag(i / 3), z(i)], null, true); // prettier-ignore
    }
    y -= h;
  }
  m.pop();
}

// ---- sheds ----
export const POST = [
  [0.46, 0.45, 0.42],
  [0.2, 0.32, 0.42],
  [0.5, 0.48, 0.42],
  [0.18, 0.32, 0.24],
]; // of roofs on posts: concrete or painted
const SHEET = [[0.13, 0.27, 0.42], [0.42, 0.42, 0.4], [0.15, 0.34, 0.22]]; // prettier-ignore
export function shed(m, b, env, detail) {
  const fine = detail > 1,
    { s, st } = b,
    H = b.f.wt,
    hs = h11(s * 57),
    low = st === S5.BARN ? 0.85 : 0,
    airy = st === S5.MARKET || st === S5.DOME || st === S5.BARN,
    col = mix(hs < 0.3 ? [0.56, 0.57, 0.56] : hs < 0.52 ? [0.66, 0.61, 0.48] : hs < 0.72 ? [0.4, 0.53, 0.42] : hs < 0.9 ? [0.24, 0.37, 0.5] : [0.5, 0.27, 0.19], b.rc, 0.18), // prettier-ignore
    steel = (m) => iron(m, col, s, 110, 20),
    blocks = (m) => m.ink([0.4, 0.39, 0.36], M.brick, s * 255, 1);
  for (const w of b.walls) {
    const n = Math.max(1, Math.floor(w.l / 5.5 + 0.5)),
      bw = w.l / n;
    facing(m.push(), b, w);
    plinth(m, b, w, 0.02);
    if (airy) {
      // a roof on posts, over a low wall for the animals
      const top = H - 0.7;
      steel(m)
        .wall(-w.l / 2, w.l / 2, top, H, 0)
        .back(-w.l / 2, w.l / 2, top, H, -0.02);
      m.ink(POST[Math.floor(h11(s * 29) * 3.99)], M.plain, 9, 20);
      for (let i = 0; i <= n; i++) {
        const x = Math.max(-w.l / 2 + 0.1, Math.min(w.l / 2 - 0.1, -w.l / 2 + i * bw));
        m.block(x, 0, -0.1, 0.2, top + 0.1, 0.2, 'du').solid(x - 0.1, x + 0.1, -0.2, 0, 0, H);
      }
      if (!low && w.front && w.l > 9 && h11(s * 19) < 0.7) {
        const l = Math.min(w.l * 0.6, 4.4);
        board(
          m,
          -l / 2,
          l / 2,
          H - 0.02 - l * 0.16,
          H - 0.02,
          0.03,
          0.05,
          FIRMS[Math.floor(h11(s * 3.1) * 7.99)],
          h11(s * 3.7) <= 0.6 ? 1 : 0,
        );
      }
      if (low) {
        blocks(m).box(-w.l / 2, w.l / 2, 0, low, -0.12, 0, 'dlr');
        m.solid(-w.l / 2, w.l / 2, -0.12, 0, 0, low);
        if (fine)
          m.ink([0.35, 0.36, 0.36], M.mesh, 25)
            .wall(-w.l / 2, w.l / 2, low, top, -0.06)
            .back(-w.l / 2, w.l / 2, low, top, -0.06);
      }
      m.pop();
      continue;
    }
    // block work to breast height, steel above, roller doors
    const holes = [],
      put = [],
      show = w.front && st === S5.FRONT, // a rendered front, glass and offices between the doors, a band for the name: show in shedWall(), js/shade/low.js
      panes = [];
    for (let i = 0; i < n; i++) {
      const key = unitKey(s, w.l, w.face, i),
        dr = rnd(key, 1),
        c = -w.l / 2 + (i + 0.5) * bw;
      if (show && dr >= 0.55) {
        const e = Math.min(dr < 0.8 ? 2.1 : 1.3, bw / 2 - 0.1);
        panes.push([[c - e, c + e, ...(dr < 0.8 ? [0.3, 3] : [1, 2.3])], key]);
        continue;
      }
      if (H <= 4 || (dr >= (w.front ? (st === S5.GARAGE ? 0.9 : 0.55) : 0.12) && !(w.front && !show && i === Math.floor(n / 2))))
        continue;
      const e = Math.min(1.9, bw / 2 - 0.1),
        h = [c - e, c + e, 0, Math.min(4.1, H - 1)];
      holes.push(h);
      put.push([h, key]);
    }
    if (show) {
      plaster(m, b, housePaint(h11(s * 31.7)), 0.6).pierced(
        -w.l / 2,
        w.l / 2,
        0,
        H,
        0,
        [...holes, ...panes.map(([h]) => h)].sort((p, q) => p[0] - q[0]),
        0.25,
      );
      for (const [h, key] of panes) window(m, h[0], h[1], h[2], h[3], fine ? -0.14 : 0.014, { n: 3, r: rnd(key, 3), fine });
      m.ink(SHOWN[Math.floor(h11(s * 8.3) * 4.99)], M.plain, 9, 40).box(
        -w.l / 2,
        w.l / 2,
        H - 1.35,
        H - 0.1,
        0,
        fine ? 0.1 : 0.03,
        fine ? 'b' : 'budlr',
      );
      if (w.l > 6) {
        const l = Math.min(w.l * 0.7, 6.6);
        board(
          m,
          -l / 2,
          l / 2,
          H - 0.2 - l * 0.16,
          H - 0.2,
          fine ? 0.1 : 0.03,
          fine ? 0.06 : 0.02,
          FIRMS[Math.floor(h11(s * 3.1) * 7.99)],
          h11(s * 3.7) <= 0.6 ? 1 : 0,
        );
      }
      // a roof of sheets over the doors, on struts
      if (w.free > 2.4)
        for (const [h] of put) {
          iron(m, SHEET[Math.floor(h11(s * 6.6) * 2.99)], s, 90, 12).quad(
            [h[0] - 0.3, H - 2.05, 1.6],
            [h[1] + 0.3, H - 2.05, 1.6],
            [h[1] + 0.3, H - 1.4, 0],
            [h[0] - 0.3, H - 1.4, 0],
            null,
            true,
          );
          if (fine)
            for (const x of [h[0] - 0.1, h[1] + 0.1])
              m.ink([0.35, 0.35, 0.35], M.steel).rod([x, H - 2.75, 0.02], [x, H - 2.03, 1.45], 0.02, 4);
        }
    } else {
      blocks(m).pierced(-w.l / 2, w.l / 2, 0, Math.min(1.15, H), 0.03, holes, 0.25);
      blocks(m).top(-w.l / 2, w.l / 2, 0, 0.03, Math.min(1.15, H));
      steel(m).pierced(-w.l / 2, w.l / 2, 1.15, H, 0, holes, 0.22);
    }
    // the gutter under the eaves and its pipes down the corners
    if (fine && !b.tris && w.face > 1) {
      const y = H - (b.f.hr * b.f.ov) / (b.W / 2) - 0.02;
      m.ink([0.6, 0.6, 0.58], M.steel).box(-w.l / 2, w.l / 2, y - 0.14, y, b.f.ov - 0.06, b.f.ov + 0.1, 'b');
      if (!show)
        for (const x of [-w.l / 2 + 0.25, w.l / 2 - 0.25])
          m.pipe(
            [
              [x, y - 0.14, b.f.ov],
              [x, y - 0.6, 0.1],
              [x, 0.1, 0.1],
            ],
            0.05,
            5,
          );
    }
    // louvres and clear sheets under the eaves
    if (H > 5 && !show) {
      m.ink([0.13, 0.14, 0.14], M.shutter, s * 255, 60, 2);
      const c = 3.2;
      for (let u = Math.ceil((-w.l / 2) / c) * c; u + c * 0.92 < w.l / 2; u += c) m.wall(u + c * 0.08, u + c * 0.92, H - 1.55, H - 0.55, 0.02); // prettier-ignore
    }
    for (const [h, key] of put) {
      const opn = Math.max(0, Math.min(1, (env.doors - rnd(key, 2)) * 8)),
        full = h[3] - 0.3,
        edge = opn > 0.98 ? full : full * opn,
        z = -0.25;
      m.ink(rnd(key, 3) > 0.6 ? [0.16, 0.26, 0.4] : [0.38, 0.39, 0.4], M.shutter, rnd(key, 5) * 255, 130, 0).wall(
        h[0],
        h[1],
        edge,
        h[3],
        z,
      );
      if (edge < h[3] - 0.1) m.solid(h[0], h[1], z - 0.05, z, edge < 0.4 ? 0 : edge, h[3]);
      if (edge < 1.2) continue;
      // what stands inside, as far as the light reaches
      const sky = m.sky,
        d = Math.min(9, (b.tris ? b.W : w.face < 2 ? b.L : b.W) - 1),
        x = (h[1] - h[0]) / 2,
        r = (q) => rnd(key, q + 50);
      m.put((h[0] + h[1]) / 2, 0, z, 0, (m) => {
        m.sky = w === b.main && fine ? -0.75 : -0.6;
        m.ink([0.3, 0.29, 0.27], M.yard, 0)
          .top(-x, x, -d, 0.25, FLOOR)
          .wall(-x, x, 0, FLOOR, 0.25)
          .ink([0.3, 0.31, 0.31], M.sheet, 9, 60, 20)
          .under(-x, x, -d, 0, h[3]);
        m.ink([0.75, 0.75, 0.75], M.shop, rnd(key, 4) < 0.6 ? 11 : 9).wall(-x, x, 0, h[3], -d, true);
        m.ink([0.33, 0.34, 0.34], M.sheet, 9, 80, 20).side(-x, -d, 0, 0, h[3], 1).side(x, -d, 0, 0, h[3], -1);
        m.solid(-x, x, -d - 0.1, -d, 0, 4).solid(-x, x, -d, 0.25, -0.3, FLOOR, 2);
        if (!fine || w !== b.main) return;
        if (st === S5.GARAGE) {
          m.put(-0.5, FLOOR, -1.6, 0.3, (m) => T.scooter(m, r));
          m.put(x - 0.5, FLOOR, -1, 0, (m) => T.tyre(m));
          m.put(-x + 0.35, FLOOR, -3, Math.PI / 2, (m) => T.woodTable(m, 2.2, 0.6, 0.86));
        } else
          for (let i = 0; i < 3; i++) m.put(-x + 0.6 + i * 1.2, FLOOR, -2.2 - r(i) * 2, r(i + 4), (m) => (st === S5.MILL ? [0, 1, 2, 3].forEach((k) => m.put(0, k * 0.24, 0, k * 0.4, (m) => T.sack(m, 0xe5dcc3))) : T.cartonPile(m, (q) => r(q + i * 9)))); // prettier-ignore
        T.tube(m, 0, h[3] - 0.05, -2.5, 1.5);
      });
      m.sky = sky;
    }
    // walls to bump into: between the doors
    let x = -w.l / 2;
    for (const h of [...holes, [w.l / 2, w.l / 2]])
      (h[0] - x > 0.05 && m.solid(x, h[0], -0.12, 0.03, -b.drop - 0.4, H), (x = h[1]));
    // the lamp over the door
    if (w.front && !airy && h11(s * 17) <= 0.7)
      T.bulb(m, -w.l / 2 + (Math.floor(n / 2) + 0.5) * bw, Math.min(4.45, H - 0.65), 0.12, 200);
    // the firm's name along the front
    if (s > 0.5 && w.front && !show && w.l > 12 && H > 5) {
      const l = Math.min(w.l * 0.5, 14);
      board(m, -l / 2 - 0.06, l / 2 + 0.06, H - 0.66 - l * 0.16, H - 0.54, 0, 0.1, FIRMS[Math.floor(h11(s * 3.1) * 7.99)], 0);
    }
    if (fine && w.free > 2 && !w.front && h11(s * 4.1 + w.face) < 0.5) m.put(w.l * 0.3, 0, 0.6, 0, (m) => T.cartonPile(m, (q) => h11(s * 9 + q))); // prettier-ignore
    m.pop();
  }
  b.open = airy;
  // an outline of its own shape keeps its things along the walls
  if (airy && b.tris && fine)
    for (const w of b.walls) {
      const n = Math.min(8, Math.floor((w.l - 3) / 3.4)),
        r = (k) => rnd(Math.floor(s * 1e6) + w.face * 31, k);
      facing(m.push(), b, w);
      for (let i = 0; i < n; i++) {
        const q = r(i * 7 + 100);
        if (q < 0.62) m.put((i - (n - 1) / 2) * 3.4, FLOOR, -1.7, 0, (m) => kept(m, r, q, i));
      }
      m.pop();
    }
  if (airy && !b.tris) inside(m, b, fine);
  top(m, b, fine, steel);
}
// something kept in the dry: a pile of sacks, crates, cartons, somebody's scooter
function kept(m, r, q, i) {
  if (q < 0.3)
    for (let k = 0; k < 9; k++)
      m.put(((k % 3) - 1) * 0.62, 0.02 + Math.floor(k / 6) * 0.25, k > 5 ? 0 : k > 2 ? 0.25 : -0.25, r(k + i) * 0.4, (m) =>
        T.sack(m),
      );
  else if (q < 0.42)
    for (let k = 0; k < 4; k++)
      m.put((k % 2) * 0.6 - 0.3, k > 1 ? 0.24 : 0, 0, 0, (m) => T.crate(m, pick([0xb3261c, 0x2f6fb5, 0x2f7a4f], r(i + k * 3))));
  else if (q < 0.54) T.cartonPile(m, (k) => r(k + i * 11));
  else T.scooter(m, (k) => r(k + i * 13));
}
const WARES = [0x4f8a2c, 0x2f6b2a, 0xe0851f, 0xc9301f, 0xe6c22e, 0x6b2f55, 0xd8d2bd, 0xa9c04a], // greens, oranges, chillies, mangoes, aubergines, garlic
  SLAB = [[0.66, 0.7, 0.68], [0.45, 0.62, 0.7], [0.5, 0.66, 0.54], [0.72, 0.62, 0.5]]; // prettier-ignore
// what a roof on posts is for, L metres of it: mostly a market; else the rice buyer, the evening's badminton, chairs for the next fair, motorbikes
function under(m, b, L, r) {
  const { W } = b;
  const what = r(90),
    nx = Math.min(14, Math.floor((L - 1) / 3)),
    gap = (L - 1) / nx;
  for (let i = 0, n = Math.max(1, Math.round(L / 5.5)); i < n; i++)
    T.tube(m, (i - (n - 1) / 2) * (L / n), b.f.wt - 0.42, r(i + 60) < 0.5 ? -W / 5 : W / 5, 1.2);
  if (what > 0.9) {
    for (let i = 0; i < Math.min(8, nx * 2); i++)
      if (r(i + 91) < 0.8)
        m.put((i - 3.5) * 0.85, FLOOR, -W / 2 + 1.6, 1.4 + r(i + 99) * 0.3, (m) => T.scooter(m, (k) => r(k + i * 13)));
  } else if (what > 0.8) {
    for (let i = 0; i < Math.min(10, nx * 2); i++)
      m.put((i - 4.5) * 0.7, FLOOR, -W / 2 + 1.4, 0, (m) => {
        for (let k = 0, n = 3 + Math.floor(r(i + 91) * 6); k < n; k++) m.put(0, k * 0.09, k * 0.012, 0, (m) => m.ink([0xb3261c, 0x2c5fa8][i >> 2 & 1], M.plain, 0, 130).block(0, 0.42, 0, 0.42, 0.035, 0.42).block(0, 0.48, -0.19, 0.4, 0.36, 0.03)); // prettier-ignore
        T.chair(m, [0xb3261c, 0x2c5fa8][(i >> 2) & 1]);
      });
    for (const x of [-2.2, 0, 2.2]) m.put(x, FLOOR, 0, 0, (m) => T.table(m, 1.8, 0.75));
  } else if (what > 0.68 && W > 8 && L > 14) {
    // a net between two posts, and the lines of the court
    m.ink([0.3, 0.3, 0.3], M.steel).rod([0, 0, -3.1], [0, 1.6, -3.1], 0.025, 5).rod([0, 0, 3.1], [0, 1.6, 3.1], 0.025, 5);
    m.ink([0.75, 0.75, 0.7], M.mesh, 6).quad([0, 0.85, 3.1], [0, 0.85, -3.1], [0, 1.55, -3.1], [0, 1.55, 3.1], null, true);
    m.ink([0.85, 0.85, 0.82], M.plain, 9, 20);
    for (const x of [-6.7, -2, 2, 6.7]) m.top(x - 0.02, x + 0.02, -3.05, 3.05, FLOOR + 0.006);
    for (const z of [-3.05, 3.05]) m.top(-6.7, 6.7, z - 0.02, z + 0.02, FLOOR + 0.006);
    for (const x of [-1, 1]) m.put(x * (L / 2 - 1.2), FLOOR, W / 2 - 1, x, (m) => T.bench(m));
  } else if (what > 0.52) {
    // the rice buyer: sacks on both sides, the scale and a table before them
    for (let i = 0; i < nx; i++)
      for (const g of [-1, 1])
        if (r(i * 7 + g + 100) < 0.7)
          m.put((i - (nx - 1) / 2) * gap, FLOOR, g * (W / 2 - 1.5), g > 0 ? Math.PI : 0, (m) => kept(m, r, 0.1, i));
    m.put(0, FLOOR, 0, 0.3, (m) => (m.ink([0.2, 0.34, 0.5], M.plain, 0, 90).block(0, 0, 0, 0.6, 0.14, 0.8).block(0, 0.14, -0.36, 0.08, 0.95, 0.06).block(0, 1.05, -0.36, 0.34, 0.34, 0.1), m.ink([0.9, 0.9, 0.86], M.plain).box(-0.13, 0.13, 1.09, 1.35, -0.31, -0.305, ''))); // prettier-ignore
    m.put(1.6, FLOOR, 0.2, 0, (m) => T.table(m));
    m.put(1.6, FLOOR, -0.5, 0, (m) => T.chair(m));
  } else {
    // tiled slabs in rows, some with their goods laid out, some empty under a cloth
    const nz = Math.min(4, Math.floor(W / 3.4));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const q = r(i * 9 + j);
        m.put((-(nx - 1) / 2 + i) * gap, FLOOR, (-(nz - 1) / 2 + j) * 3.4, j % 2 ? Math.PI : 0, (m) => {
          m.ink(SLAB[Math.floor(h11(b.s * 23) * 3.99)], M.tile, 9, 15, 20, 80)
            .box(-1.1, 1.1, 0, 0.8, -0.55, 0.55, 'd')
            .solid(-1.1, 1.1, -0.55, 0.55, 0, 0.8);
          if (q < 0.68) {
            // four trays, a heap in each: one can see from every side what is sold
            for (let k = 0; k < 4; k++) {
              const x = -0.8 + k * 0.53,
                e = r(i * 31 + j * 7 + k + 200);
              m.ink(pick([0x2f6fb5, 0xb3261c, 0xd9d4c4], r(i + j + 300)), M.plain, 9, 60).box(
                x - 0.24,
                x + 0.24,
                0.8,
                0.88,
                -0.48,
                0.48,
                'd',
              );
              m.ink(pick(WARES, r(i * 17 + j * 3 + (k >> 1) + 400)), M.plain, 9, 30);
              for (const z of [-0.23, 0.23]) m.lathe([[0.22, 0.88], [0.16, 0.98 + 0.05 * e], [0.001, 1.05 + 0.09 * e]], 7, x, 0, z); // prettier-ignore
            }
            T.bulb(m, 0, 2.2, 0, 120);
          } else if (q < 0.86)
            m.ink(pick([0x3f6f8d, 0x9a3a2a, 0x3f7a4a], r(i + 77)), M.cloth, 9, 6).box(-1.12, 1.12, 0.45, 0.86, -0.57, 0.57, 'd');
          if (q < 0.4) m.put(0.7, 0, -0.95, 0, (m) => T.stool(m));
        });
      }
  }
}
// under an open roof: trusses, a floor, and the stalls of the market or the lines of the court
function inside(m, b, fine) {
  const { L, W, s, st, f } = b,
    r = (n) => rnd(Math.floor(s * 1e6), n),
    sky = m.sky;
  // the detail goes by the middle of a hall: a long one has its things from afar too, or one would stand beside its empty end
  fine ||= st !== S5.DOME && L > 36;
  m.push().at(b.x, b.y, b.z, b.yaw);
  m.sky = sky * 0.55;
  const court = st === S5.DOME;
  concrete(m, court ? [0.2, 0.33, 0.27] : [0.38, 0.36, 0.33])
    .box(-L / 2, L / 2, -b.drop - 0.4, FLOOR, -W / 2, W / 2)
    .solid(-L / 2, L / 2, -W / 2, W / 2, -b.drop - 0.4, FLOOR, 2);
  if (fine || st === S5.DOME) {
    m.ink([0.36, 0.37, 0.37], M.steel);
    for (let i = 0, n = Math.max(1, Math.round(L / 5.5)); i <= n; i++) {
      const x = -L / 2 + 0.1 + (i * (L - 0.2)) / n,
        y = f.wt - 0.35,
        k = court ? 6 : 4;
      if (!court) m.rod([x, y, -W / 2], [x, y, W / 2], 0.05, 4);
      for (let q = 0; q < k; q++) {
        const at = (e) => (court ? [x, y + Math.sin((e / k) * Math.PI) ** 0.8 * (f.hr + 0.1), -Math.cos((e / k) * Math.PI) * (W / 2)] : [x, y + (1 - Math.abs((e / k) * 2 - 1)) * f.hr, -W / 2 + (e / k) * W]); // prettier-ignore
        m.rod(at(q), at(q + 1), 0.045, 4);
        if (!court && q) m.rod([x, y, at(q)[2]], at(q), 0.03, 3);
      }
    }
  }
  if (court) {
    m.ink([0.85, 0.85, 0.82], M.plain, 9, 20);
    const l = Math.min(L / 2 - 1.2, 13),
      w = Math.min(W / 2 - 1, 7);
    for (const q of [-1, 0, 1]) m.top(q * l - 0.03, q * l + 0.03, -w, w, FLOOR + 0.006);
    for (const q of [-1, 1]) m.top(-l, l, q * w - 0.03, q * w + 0.03, FLOOR + 0.006);
    for (const q of [-1, 1])
      m.put(q * (l + 0.6), FLOOR, 0, (-q * Math.PI) / 2, (m) => {
        // hoop and board
        m.ink([0.2, 0.3, 0.5], M.steel).block(0, 0, 0, 0.16, 3.1, 0.16).solid(-0.1, 0.1, -0.1, 0.1, 0, 3);
        m.ink([0.86, 0.86, 0.84], M.plain).box(-0.9, 0.9, 2.8, 3.9, 0.35, 0.4, '').ink([0.75, 0.25, 0.08], M.plain, 0, 90);
        for (let e = 0; e < 8; e++) m.rod([Math.cos(e * 0.785) * 0.23, 3.02, 0.66 + Math.sin(e * 0.785) * 0.23], [Math.cos(e * 0.785 + 0.785) * 0.23, 3.02, 0.66 + Math.sin(e * 0.785 + 0.785) * 0.23], 0.012, 3); // prettier-ignore
      });
  } else if (st === S5.BARN && fine) {
    // what is kept in the dry: sacks in piles, crates, a barrow's worth of cartons, somebody's scooter; a way stays free down the middle
    const n = Math.min(18, Math.floor((L - 2) / 3.2)),
      gap = (L - 2) / n;
    for (let i = 0; i < n; i++)
      for (const g of [-1, 1]) {
        const q = r(i * 7 + g + 100);
        if (q > 0.62) continue;
        m.put((i - (n - 1) / 2) * gap, FLOOR, g * (W / 2 - 1.3), g > 0 ? Math.PI : 0, (m) => kept(m, r, q, i));
      }
  } else if (st === S5.MARKET && fine) {
    // a long roof has a use for every twenty metres
    const n = Math.min(7, Math.max(1, Math.round(L / 20)));
    for (let i = 0; i < n; i++) m.put((i - (n - 1) / 2) * (L / n), 0, 0, 0, (m) => under(m, b, L / n, (k) => r(k + i * 1009)));
  }
  m.sky = sky;
  m.pop();
}

// ---- a roof on posts ----
export function canopy(m, b, env, detail) {
  const { L, W, f, s } = b,
    y = f.foot,
    c = roofLook(8, 0, s, b.rc).ink;
  m.push().at(b.x, b.y, b.z, b.yaw);
  const y1 = y + f.hr,
    X = L / 2,
    Z = W / 2;
  if (f.hr > 0)
    iron(m, c, s, 110, 19).quad([-X, y, Z], [X, y, Z], [X, y1, 0], [-X, y1, 0], null, true).quad([X, y, -Z], [-X, y, -Z], [-X, y1, 0], [X, y1, 0], null, true); // prettier-ignore
  else
    iron(m, c, s, 110, 19)
      .top(-X, X, -Z, Z, y + 0.2)
      .under(-X, X, -Z, Z, y + 0.14);
  m.ink([0.4, 0.4, 0.39], M.steel);
  for (const z of [-Z, Z]) m.box(-X, X, y - 0.06, y + 0.12, z - 0.05, z + 0.05, 'u');
  const n = Math.max(1, Math.round(L / 5));
  for (let i = 0; i <= n; i++) {
    const x = -X + 0.15 + (i * (L - 0.3)) / n;
    m.block(x, y - 0.06, 0, 0.07, 0.12, W, 'u');
    for (const z of [-Z + 0.12, Z - 0.12])
      m.rod([x, -b.drop - 0.3, z], [x, y, z], 0.06, detail > 1 ? 7 : 4).solid(
        x - 0.07,
        x + 0.07,
        z - 0.07,
        z + 0.07,
        -b.drop - 0.3,
        y,
      );
  }
  // somebody keeps something under it: a scooter, a table to sit at, crates; more under a long one, the middle stays free
  if (detail > 1 && f.hr >= 0 && W > 2.6 && y < 6) {
    const r = (n) => rnd(Math.floor(s * 1e6), n + 200);
    for (let i = 0, k = Math.min(6, Math.floor(L / 3)); i < k; i++) {
      const q = r(i);
      if (q > 0.5) continue;
      m.put((i - (k - 1) / 2) * 3, -b.drop * 0.5, (r(i + 9) < 0.5 ? -1 : 1) * Math.max(0, W / 2 - 1.3), r(i + 20) * 0.5, (m) => {
        if (q < 0.2) T.scooter(m, (n) => r(n + i * 17));
        else if (q < 0.34) T.marble(m, (n) => r(n + i * 19));
        else T.cartonPile(m, (n) => r(n + i * 23));
      });
    }
  }
  m.pop();
}

// ---- plain temple halls: a white gallery on square pillars round a hall with gilded windows, roofs in tiers ----
export function hall(m, b, env, detail) {
  const fine = detail > 1,
    { s } = b,
    H = b.f.wt,
    base = Math.min(1.1, H * 0.2),
    cap = H - 0.55,
    white = (m) => plaster(m, b, [0.82, 0.8, 0.74], 0.3),
    gold = (m) => m.ink([0.8, 0.52, 0.13], M.gilt, s * 255);
  for (const w of b.walls) {
    const n = Math.max(1, Math.floor(w.l / 3.4 + 0.5)),
      bw = w.l / n,
      holes = Array.from({ length: n }, (_, i) => [-w.l / 2 + i * bw + 0.32, -w.l / 2 + (i + 1) * bw - 0.32, base, cap]),
      end = !b.tris && w.face < 2;
    facing(m.push(), b, w);
    plinth(m, b, w, 0.12);
    white(m).pierced(-w.l / 2, w.l / 2, 0, H, 0, holes, 0.34);
    m.box(-w.l / 2 - 0.1, w.l / 2 + 0.1, base - 0.14, base, 0, 0.1, 'b').box(
      -w.l / 2 - 0.1,
      w.l / 2 + 0.1,
      0,
      0.3,
      0,
      0.12,
      'bd',
    );
    gold(m).box(-w.l / 2, w.l / 2, cap + 0.12, cap + 0.24, 0, 0.06, 'blr');
    for (let i = 0; i <= n; i++) {
      // lotus capitals
      const x = Math.max(-w.l / 2 + 0.17, Math.min(w.l / 2 - 0.17, -w.l / 2 + i * bw)),
        a = i && i < n ? 0.34 : 0.19;
      m.box(x - a, x + a, cap - 0.75, cap - 0.55, 0, 0.03, 'b').box(
        x - a - 0.05,
        x + a + 0.05,
        cap - 0.55,
        cap - 0.05,
        0,
        0.09,
        'b',
      );
    }
    const sky = m.sky,
      dp = 1.5;
    m.sky = sky * 0.6;
    m.ink([0.42, 0.07, 0.04], M.plain, 9, 60)
      .under(-w.l / 2, w.l / 2, -dp, -0.34, cap)
      .ink([0.5, 0.46, 0.4], M.tile, 9, 40, 10, 40)
      .top(-w.l / 2, w.l / 2, -dp, -0.0, base);
    white(m).wall(-w.l / 2 + 0.3, w.l / 2 - 0.3, base, cap, -dp);
    for (let i = 0; i < n; i++) {
      const c = -w.l / 2 + (i + 0.5) * bw,
        gate = i === Math.floor(n / 2) || (end && i % 2 === 0),
        y0 = base + (gate ? 0 : 0.7),
        y1 = y0 + Math.min(H * 0.5, 2.6),
        z = -dp;
      gold(m)
        .box(c - 0.62, c - 0.44, y0, y1, z, z + 0.09, 'bd')
        .box(c + 0.44, c + 0.62, y0, y1, z, z + 0.09, 'bd')
        .box(c - 0.62, c + 0.62, y1 - 0.12, y1, z, z + 0.1, 'b');
      m.face([c - 0.78, y1, z + 0.08], [c + 0.78, y1, z + 0.08], [c, y1 + 1.05, z + 0.05]);
      m.ink([0.33, 0.035, 0.02], M.wood, s * 255, 44, 0, 255).wall(c - 0.44, c + 0.44, y0, y1 - 0.12, z + 0.03);
      if (fine) {
        gold(m).box(c - 0.015, c + 0.015, y0, y1 - 0.12, z + 0.03, z + 0.05, 'bdu');
        for (const q of [-0.22, 0.22]) for (let k = 0; k < 4; k++) { const y = y0 + 0.3 + (k * (y1 - y0 - 0.6)) / 3; m.quad([c + q, y - 0.13, z + 0.034], [c + q + 0.09, y, z + 0.034], [c + q, y + 0.13, z + 0.034], [c + q - 0.09, y, z + 0.034]); } // prettier-ignore
      }
    }
    m.sky = sky;
    // the hall itself is closed: nobody climbs about in it
    m.solid(-w.l / 2, w.l / 2, -0.34, 0, -b.drop - 0.4, H);
    if (w === b.main) {
      const x = holes[Math.floor(n / 2)];
      m.put(0, base, 0, 0, (m) =>
        steps(m, (x[0] + x[1]) / 2, 0.1, Math.min(bw, 3), base + b.drop, [0.7, 0.68, 0.63], w.free - 0.5),
      );
    }
    m.pop();
  }
  if (b.tris) return traced(m, b);
  m.push().at(b.x, b.y, b.z, b.yaw);
  tiers(m, b, fine, gold);
  m.pop();
}
// steep roofs, one lapped over the other, glazed tiles with a border, gilded gables with a tail at each corner
function tiers(m, b, fine, gold) {
  const { L, W, f, s } = b,
    R = templeRoof(b.reg, h11(s * 57.3 + 3)), // the same as TEMPLE_ROOF in js/shade/low.js
    lay = R.kind === 'clay' ? 0 : 2,
    rim = R.edge;
  const y1 = f.wt + f.hr,
    Z = W / 2 + f.ov,
    parts = [
      [L / 2 + f.ov * 0.6, 0, 0],
      [L * 0.34, 0.42, 0.9],
    ];
  for (const [X, up, k] of parts) {
    // two slopes on each side: the upper steep, the lower flatter
    const e = f.wt - (f.ov * f.hr) / (W / 2) + up,
      top = y1 + up,
      zm = Z * 0.56,
      ym = e + (top - e) * 0.36,
      P = [[Z, e], [Z - 1.05, e + ((ym - e) * 1.05) / (Z - zm)], [zm, ym], [zm - 0.12, ym + 0.22], [0, top]]; // prettier-ignore
    if (k) P.splice(0, 2);
    for (const g of [1, -1])
      for (let i = 1; i < P.length; i++) {
        const [a, c] = [P[i - 1], P[i]],
          q = (c1, x0, x1) => ((R.kind === 'metal' ? m.ink(c1, M.sheet, s * 255, 60, 19) : m.ink(c1, M.rooftile, s * 255, 30, lay)), g > 0 ? m.quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, c[1], c[0]], [x0, c[1], c[0]]) : m.quad([x1, a[1], -a[0]], [x0, a[1], -a[0]], [x0, c[1], -c[0]], [x1, c[1], -c[0]])); // prettier-ignore
        const band = i === 1 && !k; // the border runs along the eaves too
        q(R.edge, -X, -X + LINE);
        q(R.border, -X + LINE, -X + BAND);
        q(band ? R.border : R.field, -X + BAND, X - BAND);
        q(R.border, X - BAND, X - LINE);
        q(R.edge, X - LINE, X);
      }
    m.sky = 0.45;
    m.ink([0.42, 0.07, 0.04], M.plain, 9, 30);
    if (!k) for (const g of [1, -1]) g > 0 ? m.quad([X, e - 0.06, Z], [-X, e - 0.06, Z], [-X, f.wt, W / 2 - 0.02], [X, f.wt, W / 2 - 0.02]) : m.quad([-X, e - 0.06, -Z], [X, e - 0.06, -Z], [X, f.wt, -W / 2 + 0.02], [-X, f.wt, -W / 2 + 0.02]); // prettier-ignore
    m.sky = 1;
    for (const g of [-1, 1]) {
      // the gable: a gilded field in a frame that ends in a slender finial
      m.put(g * X, 0, 0, (g * Math.PI) / 2, (m) => {
        const [z0, h0] = P[0];
        const T2 = P.map(([z, y]) => [z * 0.97, y - 0.03]),
          at = ([z, y], q) => [q * z, y, -0.3],
          uv = ([z, y], q) => [q * z, y - h0];
        m.ink([0.8, 0.52, 0.13], M.gilt, s * 255, Math.min(255, (top - h0) * 12), h11(s * 6.3) < 0.7 ? 0 : 9); // the height for tendrils() in js/shade/low.js
        for (let i = 1; i < T2.length; i++) {
          const [a, c] = [T2[i - 1], T2[i]];
          m.face(at(a, -1), at(a, 1), at(c, 1), [uv(a, -1), uv(a, 1), uv(c, 1)]);
          if (c[0] > 0.01) m.face(at(a, -1), at(c, 1), at(c, -1), [uv(a, -1), uv(c, 1), uv(c, -1)]);
        }
        m.ink([0.35, 0.05, 0.03], M.plain, 9, 90);
        m.wall(-z0 * 0.97, z0 * 0.97, h0 - 0.45, h0 - 0.02, -0.29);
        gold(m);
        for (const q of [-1, 1]) {
          for (let i = 1; i < P.length; i++)
            m.rod([q * P[i - 1][0], P[i - 1][1] + 0.05, 0], [q * P[i][0], P[i][1] + 0.05, 0], 0.09, fine ? 5 : 4);
          m.rod([q * z0, h0 + 0.05, 0], [q * (z0 + 0.35), h0 + 0.5, 0], 0.08, 4, 0.01);
        }
        m.pipe([[0, top, 0], [0, top + 0.5, 0.12], [0, top + 0.95, 0.04]], 0.07, 5).rod([0, top + 0.95, 0.04], [0, top + 1.6, 0.14], 0.06, 5, 0.008); // prettier-ignore
      });
    }
    m.ink(rim, M.plain, 9, 90).rod([-X, top + 0.03, 0], [X, top + 0.03, 0], 0.1, 6);
  }
}

export default function halls(m, b, env, detail) {
  if (b.k === 2) return block(m, b, env, detail);
  if (b.k === 5) return shed(m, b, env, detail);
  if (b.k === 7) return hall(m, b, env, detail);
  return canopy(m, b, env, detail);
}
