// Detached houses (kind 1, and the big dwellings among the blocks): the walls divided as houseWall() in js/shade/low.js paints them, and what
// makes each style: posts and stairs of the stilt houses, crossed gables of the north, porches, terraces, walls of patched tin.
import { M, S1, h11, h21, rnd, unitKey, pick, mix, dim, housePaint, woodPaint, timber, plaster, boards, iron, concrete, glass, window, door, bars, steps, risers, meets, alongside,
  stairs, railing, roof, gables, traced, facing, plinth } from './parts.js'; // prettier-ignore
import { HOUSES } from './rules.js';
import * as T from './things.js';
import { yard } from './yard.js';
import { veranda, behind, bar } from './beach.js';

const TIMBER = new Set([S1.STILT, S1.TEAK, S1.POLES, S1.GRANARY]);
export function look(b) {
  const st = b.k === 2 ? S1.VILLA : b.st,
    s = b.s,
    hs = h11(s * 57),
    cube = st === S1.CUBE,
    paint = mix(housePaint(hs), [0.72, 0.7, 0.65], cube ? 0.8 : 0.35),
    wood = timber(h11(s * 5.1)),
    foot = HOUSES[st][5],
    y0 = foot > 0.6 ? foot : 0,
    upright = st === S1.SHACK || h11(s * 77) < 0.3;
  return {
    st, s, hs, cube, paint, wood, y0, upright,
    // is this floor of boards?
    boarded: (j) => TIMBER.has(st) || st === S1.SHACK || st === S1.BUNGALOW || st === S1.HUT || (st === S1.HALF && j > 0),
    plank: (m) => {
      boards(m, b, wood, 19, 110);
      return m;
    },
    render: (m) => plaster(m, b, paint, cube ? 0.35 : 0.6),
  }; // prettier-ignore
}
// boards lie or stand; the texture runs along u, so upright ones are drawn with u and v changed over
function clad(m, x0, x1, y0, y1, z, upright) {
  if (!upright) return m.wall(x0, x1, y0, y1, z);
  if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return m;
  return m.face([x0, y0, z], [x1, y0, z], [x1, y1, z], [[y0, x0], [y0, x1], [y1, x1]]).face([x0, y0, z], [x1, y1, z], [x0, y1, z], [[y0, x0], [y1, x1], [y1, x0]]); // prettier-ignore
}
// a wall with openings, in boards
function planks(m, x0, x1, y0, y1, holes, deep, upright, ink) {
  ink(m);
  const X = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b);
  for (let i = 1; i < X.length; i++) {
    const c = (X[i - 1] + X[i]) / 2,
      h = holes.find((h) => h[0] < c && h[1] > c);
    if (!h) clad(m, X[i - 1], X[i], y0, y1, 0, upright);
    else (clad(m, X[i - 1], X[i], y0, h[2], 0, upright), clad(m, X[i - 1], X[i], h[3], y1, 0, upright));
  }
  if (deep)
    for (const h of holes) m.side(h[0], -deep, 0, h[2], h[3], 1).side(h[1], -deep, 0, h[2], h[3], -1).under(h[0], h[1], -deep, 0, h[3]).top(h[0], h[1], -deep, 0, h[2]); // prettier-ignore
}

const lamp = (b) => rnd(unitKey(b.s, b.L, 5, 3), 70) < 0.72;
function wall(m, b, w, A, detail) {
  const fine = detail > 1,
    { st, s, y0, hs } = A,
    H = b.f.wt - y0,
    n = Math.max(1, Math.floor(w.l / 3.5 + 0.5)),
    bw = w.l / n,
    floors = Math.max(1, Math.floor(H / 3.05 + 0.35)),
    fh = H / floors,
    main = w === b.main || w.main,
    mid = Math.floor(n / 2);
  let doorAt = null;
  facing(m.push(), b, w).move(0, y0, 0);
  const sky = m.sky;
  for (let j = 0; j < floors; j++) {
    const wood = A.boarded(j),
      holes = [],
      put = [];
    for (let i = 0; i < n; i++) {
      const key = unitKey(s, w.l, w.face, i + 16 * j),
        kind = rnd(key, 1),
        r = rnd(key, 2),
        c = -w.l / 2 + (i + 0.5) * bw,
        way = w.front && j === 0 && i === mid && bw > 1.5,
        tall = j === 0 && kind > 0.8;
      if (way) {
        const h = [c - 0.5, c + 0.5, j * fh + 0.02, 2.1];
        holes.push(h);
        put.push({ h, key, r, kind: 'way' });
        doorAt ??= c;
      } else if (kind > 0.2 && fh > 2.2 && bw > 2.4) {
        const e = tall ? 0.95 : 0.5 + 0.55 * r,
          h = [c - e, c + e, j * fh + (tall ? 0.05 : 0.95), j * fh + (tall ? 2.25 : Math.min(2.25, fh - 0.35))];
        holes.push(h);
        put.push({ h, key, r, kind: tall ? 'tall' : 'win' });
      }
    }
    const deep = fine ? 0.12 : 0,
      y = j * fh,
      top = y + fh;
    if (st === S1.SHACK) patched(m, b, w, y, top, holes, deep);
    else if (wood) planks(m, -w.l / 2, w.l / 2, y, top, holes, deep, A.upright, A.plank);
    else {
      A.render(m).pierced(-w.l / 2, w.l / 2, y, top, 0, holes, deep);
      // a skirt of brick or tiles round the ground floor of some
      if (hs > 0.55 && j === 0 && !A.cube) {
        m.ink([0.42, 0.34, 0.27], M.brick, hs * 255, 1);
        let x = -w.l / 2;
        for (const h of [...holes.filter((h) => h[2] < 0.5), [w.l / 2, w.l / 2]]) (m.box(x, h[0], -0.05, 1, 0, 0.035, 'db'), (x = h[1])); // prettier-ignore
      }
      if (j && !wood)
        m.ink([0.62, 0.6, 0.56], M.plain, 9, 10).box(-w.l / 2 - 0.03, w.l / 2 + 0.03, y - 0.02, y + 0.1, 0, 0.05, 'b');
    }
    for (const { h, key, r, kind } of put) {
      const z = fine ? -deep : 0.014,
        trim = wood ? [0.2, 0.11, 0.06] : r < 0.5 ? [0.6, 0.6, 0.58] : [0.12, 0.1, 0.09],
        two = h[1] - h[0] > 1.5;
      if (kind === 'way') {
        door(m, h[0], h[1], h[3], z, wood ? dim(A.wood, 0.75) : woodPaint(h11(s * 7.7)), {
          r,
          fine,
          n: wood ? 2 : 1,
          open: main && r < 0.3 ? 1 : 0,
        });
      } else if (wood && r > 0.4) {
        m.ink(woodPaint(h11(s * 7.7)), M.shutter, r * 255, 60, 2).wall(h[0], h[1], h[2], h[3], z);
        if (fine)
          m.ink(dim(woodPaint(h11(s * 7.7)), 0.7), M.plain).box(
            (h[0] + h[1]) / 2 - 0.02,
            (h[0] + h[1]) / 2 + 0.02,
            h[2],
            h[3],
            z,
            z + 0.03,
            'dub',
          );
      } else {
        window(m, h[0], h[1], h[2], h[3], z, { trim, n: two ? 4 : 2, r: rnd(key, 3), fine });
        if (rnd(key, 4) < 0.45) bars(m, h[0], h[1], h[2], h[3], -0.01, key, false);
      }
      if (fine) {
        // the frame round it, a sill, a small roof over the ones that catch the rain
        wood ? m.ink(trim, M.wood, 9, 12, 40, 255) : m.ink(trim, M.plain, 9, 60); // (two more numbers and plain things turn like fans)
        const f = 0.075;
        m.box(h[0] - f, h[0], h[2], h[3] + f, 0, 0.03, 'bd')
          .box(h[1], h[1] + f, h[2], h[3] + f, 0, 0.03, 'bd')
          .box(h[0], h[1], h[3], h[3] + f, 0, 0.03, 'blr');
        if (kind === 'win') m.box(h[0] - 0.1, h[1] + 0.1, h[2] - f, h[2], 0, 0.08, 'b');
        if (kind === 'win' && r > 0.62 && !A.cube && w.free > 1 && h[3] < H - 0.25 - (1.2 * b.f.hr) / Math.min(b.L, b.W)) {
          // else it would come through a steep roof
          const c = pick([[0.42, 0.42, 0.4], [0.13, 0.25, 0.36], [0.3, 0.17, 0.1]], h11(s * 8.8)); // prettier-ignore
          iron(m, c, s, 90, 8).quad(
            [h[0] - 0.2, h[3] + 0.02, 0.6],
            [h[1] + 0.2, h[3] + 0.02, 0.6],
            [h[1] + 0.2, h[3] + 0.26, 0],
            [h[0] - 0.2, h[3] + 0.26, 0],
            null,
            true,
          );
          m.ink([0.3, 0.3, 0.29], M.steel)
            .rod([h[0], h[3] - 0.35, 0.01], [h[0], h[3] + 0.03, 0.55], 0.012, 3)
            .rod([h[1], h[3] - 0.35, 0.01], [h[1], h[3] + 0.03, 0.55], 0.012, 3);
        }
      }
    }
  }
  m.sky = sky;
  // the lamp that burns by the door; its light on the ground is a `spill` of js/mod/signs.js, by the same lot
  if (doorAt !== null && w.face === b.main.face && lamp(b)) m.ink([0.3, 0.3, 0.29], M.steel).box(doorAt - 0.05, doorAt + 0.05, 2.36, 2.46, 0, 0.1, 'b') && T.bulb(m, doorAt, 2.32, 0.09, 200); // prettier-ignore
  if (fine) {
    if (y0 === 0 && w.face === b.main.face)
      m.put(-w.l / 2 + 0.35, 0, 0, 0, (m) => (T.meter(m, 1.7), T.number(m, Math.floor(h11(s * 87.3) * 31.99), 1.48)));
    // corner posts of timber houses, corner beads of the others
    if (A.boarded(floors - 1)) {
      const y = st === S1.HALF ? fh : 0;
      m.ink(dim(A.wood, 0.7), M.wood, 60, 20, 90);
      for (const x of [-w.l / 2, w.l / 2]) m.box(x - 0.07, x + 0.07, y, H, -0.02, 0.05, 'db');
      m.box(-w.l / 2, w.l / 2, y, y + 0.14, 0, 0.06, 'b');
    }
  }
  m.solid(-w.l / 2, w.l / 2, -0.12, 0, -(y0 ? 0.2 : b.drop + 0.4), H);
  if (y0 === 0) plinth(m, b, w, 0.04);
  m.pop();
  return doorAt;
}
// walls of whatever sheets were at hand
function patched(m, b, w, y, top, holes, deep) {
  const n = Math.max(1, Math.ceil(w.l / 0.76)),
    s = b.s;
  boards(m, b, timber(h11(s * 5.1)), 15, 160);
  for (const h of holes)
    if (deep) m.side(h[0], -deep, 0, h[2], h[3], 1).side(h[1], -deep, 0, h[2], h[3], -1).under(h[0], h[1], -deep, 0, h[3]);
  for (let i = 0; i < n; i++)
    for (let r = 0, a = y; a < top - 0.05; r++, a += 1.9) {
      const x0 = -w.l / 2 + i * 0.76,
        x1 = Math.min(x0 + 0.76, w.l / 2),
        t = h21(i - Math.floor(n / 2), r + s * 31);
      if (t < 0.5) boards(m, b, dim(timber(h11(s * 5.1)), 0.8 + 0.4 * h21(i, 7)), 15, 160);
      else
        iron(
          m,
          t > 0.8 ? [0.12, 0.22, 0.34] : mix([0.46, 0.47, 0.46], [0.3, 0.16, 0.09], h21(i, r + 3)),
          t,
          t > 0.8 ? 60 : 190,
          8,
        );
      const z = (h21(i, r + 11) - 0.5) * 0.03,
        cut = holes.filter((h) => h[0] < x1 && h[1] > x0 && h[2] < a + 1.9 && h[3] > a);
      m.pierced(x0, x1, a, Math.min(a + 1.92, top), z, cut);
    }
}

// what carries a house that stands on posts, and what people keep in the shade below it
function under(m, b, A, detail) {
  const { L, W, s } = b,
    fine = detail > 1,
    { y0, st, wood } = A,
    brick = st === S1.HIP,
    wet = st === S1.POLES,
    down = -b.drop - (wet ? 2.2 : 0.4),
    nx = Math.max(1, Math.floor(L / 3.5 + 0.5)),
    nz = Math.max(1, Math.round(W / 3.4)),
    sky = m.sky,
    r = (n) => rnd(Math.floor(s * 1e6), n);
  m.sky = 0.3;
  boards(m, b, dim(wood, 0.6), 16, 90).under(-L / 2, L / 2, -W / 2, W / 2, y0 - 0.12);
  m.sky = 0.6;
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const x = -L / 2 + 0.1 + (i * (L - 0.2)) / nx,
        z = -W / 2 + 0.1 + (j * (W - 0.2)) / nz,
        edge = !i || !j || i === nx || j === nz;
      if (!edge && !fine) continue;
      if (brick) m.ink([0.46, 0.36, 0.28], M.brick, 9, 0).block(x, down, z, 0.34, y0 - down, 0.34, 'du');
      else if (h11(s * 6.6) < 0.45) concrete(m, [0.44, 0.42, 0.39]).block(x, down, z, 0.2, y0 - down, 0.2, 'du');
      else m.ink(dim(wood, 0.8), M.wood, 30, 30, 140).rod([x, down, z], [x, y0, z], 0.1, fine ? 7 : 5);
      m.solid(x - 0.12, x + 0.12, z - 0.12, z + 0.12, down, y0);
    }
  // beams under the floor
  m.ink(dim(wood, 0.55), M.wood, 40, 30, 90);
  for (const z of [-W / 2, W / 2]) m.box(-L / 2, L / 2, y0 - 0.16, y0 + 0.02, z - 0.06, z + 0.06, 'u');
  for (const x of [-L / 2, L / 2]) m.box(x - 0.06, x + 0.06, y0 - 0.16, y0 + 0.02, -W / 2, W / 2, 'u');
  if (fine) for (let i = 1; i < nx; i++) m.block(-L / 2 + (i * L) / nx, y0 - 0.3, 0, 0.09, 0.17, W, 'u');
  if (y0 > 1.7 && !wet && lamp(b)) T.tube(m, 0, y0 - 0.16, 0, 1.2, h11(s * 7.1) < 0.6);
  if (fine && y0 > 1.7 && !wet && st !== S1.GRANARY) {
    const cell = (n, f) => {
      const i = Math.floor(r(n) * nx),
        j = Math.floor(r(n + 1) * nz);
      m.put(-L / 2 + ((i + 0.5) * L) / nx, 0, -W / 2 + ((j + 0.5) * W) / nz, r(n + 2) < 0.5 ? 0 : Math.PI / 2, f);
    };
    cell(1, (m) => T.platform(m, 1.9, 1.3));
    cell(4, (m) => T.scooter(m, r));
    if (r(20) < 0.7) m.put(0, y0 - 0.9, -W / 4, 0, (m) => T.hammock(m, Math.min(2.6, L / nx))); // prettier-ignore
    cell(7, (m) => (T.jar(m, 1.05), T.dipper(m, 1.13), m.move(0.95, 0, 0.1), T.jar(m, 0.8)));
    if (st === S1.TEAK ? r(24) < 0.6 : r(24) < 0.2) cell(16, (m) => T.loom(m, r));
    if (r(21) < 0.6) cell(10, (m) => wood_(m, r));
    if (r(22) < 0.4) cell(13, (m) => T.tyre(m));
  }
  m.sky = sky;
}
const wood_ = (m, r) => {
  // split firewood in a stack
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) m.ink(pick([[0.3, 0.2, 0.12], [0.4, 0.29, 0.18], [0.24, 0.16, 0.1]], r(i * 7 + j)), M.wood, i * 40, 9, 60).block(-0.6 + i * 0.27, j * 0.17, 0, 0.21, 0.15, 0.7 + 0.1 * r(i + j), 'd'); // prettier-ignore
};

// at the foot of the stairs one leaves the shoes and rinses the feet
// tight: a street runs past
function arrive(m, b, tight) {
  const r = (n) => rnd(Math.floor(b.s * 1e6), n + 70),
    s = r(0) < 0.5 ? -1 : 1;
  concrete(m, [0.5, 0.48, 0.44]).block(0, -0.3, 0.42, 1.25, 0.34, 0.7);
  m.put(-0.12 * s, 0.04, 0.42, 0, (m) => T.shoes(m, (n) => r(n + 1), 2 + Math.floor(r(1) * 2.99)));
  if (!tight) m.put(s * 0.95, 0, 0.3, r(2) * 6, (m) => (T.jar(m, 0.62), T.dipper(m, 0.68, r(3) < 0.5 ? 0xb9bdc0 : 0xb8443a)));
  m.solid(-0.62, 0.62, 0.07, 0.77, -0.3, 0.04, 1);
}

const reachOf = (w) => Math.min(w.free - 0.5, w.edge - 0.2, 9);
// the way up to the door of a raised house
function climb(m, b, w, A, x) {
  const { y0, st } = A,
    c = dim(A.wood, 0.75);
  facing(m.push(), b, w);
  if (st === S1.HIP) {
    steps(m, x, 0, 1.5, y0 + b.drop, [0.45, 0.42, 0.38], reachOf(w));
    m.pop();
    return;
  }
  m.move(0, y0, 0);
  const reach = Math.min(w.free, w.edge - 0.1, 9), // nothing of it stands in the street
    out = alongside(w, 1.15);
  const base = -y0 - b.drop;
  let low = meets(m, base, (run) => [x, 1 + run]),
    run = risers(-low) * 0.24;
  if (reach > run + 1.4 && w.l < 9) {
    // straight out from a small landing
    boards(m, b, c, 14, 130).box(x - 0.75, x + 0.75, -0.08, 0, 0, 1, 'b');
    m.solid(x - 0.75, x + 0.75, 0, 1.02, -0.2, 0, 1);
    for (const e of [-0.7, 0.7]) m.rod([x + e, -y0 - b.drop - 0.3, 0.93], [x + e, 0.95, 0.93], 0.05, 5);
    railing(m, x - 0.75, x - 0.7, 0, 0.5, c, 0.9, true);
    stairs(m, x, 1 + run, 1, low, 0, c, { base });
    m.put(x, low, 1 + run, 0, (m) => arrive(m, b));
  } else {
    // along the wall
    const s = x > 0 ? -1 : 1,
      z = (out + 0.09) / 2;
    low = meets(m, -y0 - b.drop, (run) => [x + s * (0.7 + run), z]);
    run = risers(-low) * 0.24;
    boards(m, b, c, 14, 130).box(x - 0.7, x + 0.7, -0.08, 0, 0, out, 'b');
    m.solid(x - 0.72, x + 0.72, 0, out, -0.2, 0, 1);
    for (const e of [-0.65, 0.65]) m.rod([x + e, -y0 - b.drop - 0.3, out - 0.07], [x + e, 0.95, out - 0.07], 0.05, 5);
    railing(m, x - 0.68, x + 0.68, 0, out - 0.05, c, 0.9, true);
    m.put(
      x + s * 0.7,
      0,
      z,
      (s * Math.PI) / 2,
      (m) => (stairs(m, 0, run, out - 0.2, low, 0, c, { base }), m.put(0, low, run, 0, (m) => arrive(m, b, w.edge < 2.2))),
    );
  }
  m.pop();
}

// a porch before the door: slab roof or tiles on two posts
function porch(m, b, w, A, x) {
  const room = Math.min(w.free - 0.6, w.edge - 0.8, 9),
    { st } = A;
  if (room < 1.3) return;
  const d = Math.min(room, st === S1.BUNGALOW ? 2.2 : 1.8 + 0.8 * h11(b.s * 3.9)),
    wd = Math.min(w.l, st === S1.BUNGALOW ? w.l : 2.6 + 1.6 * h11(b.s * 2.9)),
    X = Math.max(-w.l / 2 + wd / 2, Math.min(w.l / 2 - wd / 2, x)),
    fl = Math.max(b.f.foot, 0.12),
    y = Math.min(2.65 + (A.y0 ? 0 : 0), b.f.wt - 0.35);
  facing(m.push(), b, w);
  concrete(m, [0.5, 0.48, 0.44]).box(X - wd / 2, X + wd / 2, -b.drop - 0.4, fl, 0, d, 'dbu');
  m.ink([0.46, 0.4, 0.34], M.tile, 90, 30, 30, 70).top(X - wd / 2, X + wd / 2, 0, d, fl);
  m.solid(X - wd / 2, X + wd / 2, 0, d, -b.drop - 0.4, fl, 1);
  if (fl > 0.2 || b.drop > 0.1) m.put(0, fl, 0, 0, (m) => steps(m, x, d, 1.4, fl + b.drop, undefined, reachOf(w) - d));
  const flat = A.cube || h11(b.s * 6.1) < 0.35;
  A.render(m);
  for (const q of [X - wd / 2 + 0.12, X + wd / 2 - 0.12]) {
    if (st === S1.BUNGALOW) m.ink(dim(A.wood, 0.8), M.wood, 9, 20, 80).rod([q, fl, d - 0.12], [q, y, d - 0.12], 0.07, 6);
    else m.block(q, fl, d - 0.12, 0.2, y - fl, 0.2, 'du');
    m.solid(q - 0.1, q + 0.1, d - 0.22, d - 0.02, fl, y);
  }
  if (flat) m.box(X - wd / 2 - 0.1, X + wd / 2 + 0.1, y, y + 0.18, 0, d + 0.1, 'b');
  else {
    const up = Math.min(0.55, b.f.wt - y - 0.02),
      c = pick([[0.36, 0.14, 0.08], [0.42, 0.42, 0.4], [0.14, 0.27, 0.36]], h11(b.s * 8.8)); // prettier-ignore
    iron(m, c, b.s, 100, 19).quad(
      [X - wd / 2 - 0.2, y, d + 0.25],
      [X + wd / 2 + 0.2, y, d + 0.25],
      [X + wd / 2 + 0.2, y + up, 0],
      [X - wd / 2 - 0.2, y + up, 0],
      null,
      true,
    );
    m.ink(dim(A.wood, 0.7), M.wood, 9, 12).box(X - wd / 2, X + wd / 2, y - 0.12, y, d - 0.16, d - 0.08, '');
  }
  T.bulb(m, X, y - 0.02, d / 2, 110);
  const r = (n) => rnd(Math.floor(b.s * 1e6), n + 40);
  m.put(x, fl, 0.22, 0, (m) => m.ink(0x6a4a34, M.cloth, 9, 3).box(-0.4, 0.4, 0, 0.012, 0, 0.45, 'dlrb'));
  m.put(x + 0.75, fl, 0.35, 0, (m) => T.shoes(m, r, 4));
  if (wd > 3) m.put(X + (x > X ? -1 : 1) * (wd / 2 - 0.75), fl, 0.45, 0, (m) => (st === S1.BUNGALOW ? T.chair(m, 0x8a6238) : r(1) < 0.5 ? T.marble(m, r) : T.bench(m, 1.2))); // prettier-ignore
  m.pop();
}

// crossed boards at the gable ends of a northern house, carved at the tips
function galae(m, b, A) {
  const { L, f } = b,
    y = f.wt + f.hr,
    c = dim(A.wood, 0.7);
  for (const g of [-1, 1])
    m.put(g * (L / 2 + f.ov * 0.6 + 0.05), y - 0.1, 0, (g * Math.PI) / 2, (m) => {
      for (const s of [-1, 1]) {
        m.ink(c, M.wood, 9, 40, 60);
        const P = [[0, 0], [0.32, 0.5], [0.42, 0.85], [0.36, 1.15]]; // prettier-ignore
        for (let i = 1; i < P.length; i++) {
          const [a, p] = [P[i - 1], P[i]],
            t = 0.1 - i * 0.02,
            u = 0.1 - (i + 1) * 0.02,
            z = 0.02 * s;
          const q = [[s * (a[0] - t), a[1], z], [s * (a[0] + t), a[1], z], [s * (p[0] + u), p[1], z], [s * (p[0] - u), p[1], z]]; // prettier-ignore
          s > 0 ? m.quad(...q, null, true) : m.quad(q[1], q[0], q[3], q[2], null, true);
        }
      }
    });
}

export default function homes(m, b, env, detail) {
  if (b.st === S1.BAR) return bar(m, b, env, detail);
  const A = look(b),
    fine = detail > 1;
  let at = null;
  const hut = A.st === S1.HUT;
  for (const w of hut ? behind(b) : b.walls) {
    const x = wall(m, b, w, A, detail);
    if (w === b.main || w.main) at = x;
  }
  if (b.tris) traced(m, b);
  else {
    m.push().at(b.x, b.y, b.z, b.yaw);
    roof(m, b, fine);
    const top = A.boarded(9) || (A.st === S1.LOW && h11(b.s * 6.3) < 0.3);
    gables(m, b, (m) => (A.st === S1.SHACK ? iron(m, [0.4, 0.38, 0.35], b.s, 180, 8) : top ? A.plank(m) : A.render(m)));
    if (A.st === S1.TEAK) galae(m, b, A);
    if (A.y0) under(m, b, A, detail);
    m.pop();
  }
  const w = b.main;
  if (at === null) at = 0;
  if (A.y0) {
    if (b.tris) {
      // an outline on posts: a post under every corner bay
      for (const w of b.walls) {
        facing(m.push(), b, w);
        for (let i = 0, n = Math.max(1, Math.round(w.l / 3.5)); i < n; i++) m.ink(dim(A.wood, 0.8), M.wood, 30, 30, 140).rod([-w.l / 2 + 0.1 + (i * w.l) / n, -b.drop - 0.4, -0.12], [-w.l / 2 + 0.1 + (i * w.l) / n, A.y0, -0.12], 0.1, 5); // prettier-ignore
        m.pop();
      }
      m.push().at(0, b.y - b.f.wt + A.y0 - 0.1, 0, 0);
      m.sky = 0.3;
      boards(m, b, dim(A.wood, 0.6), 16, 90);
      const Q = b.tris;
      for (let i = 0; i < Q.length; i += 6) {
        const P = [0, 2, 4].map((j) => [Q[i + j], b.f.wt, Q[i + j + 1]]),
          up = (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]);
        if (up > 0) P.reverse();
        m.face(P[0], P[1], P[2]);
      }
      m.sky = 1;
      m.pop();
    }
    hut ? veranda(m, b, A, at, detail) : climb(m, b, w, A, at);
  } else if (fine) {
    if (A.st === S1.SHACK || A.st === S1.LOW ? h11(b.s * 4.7) < 0.55 : h11(b.s * 4.7) < 0.85) porch(m, b, w, A, at);
    else (facing(m.push(), b, w), steps(m, at, 0, 1.3, 0.16 + b.drop, undefined, reachOf(w)), m.pop());
  }
  if (fine) yard(m, b, A, env, at);
}
