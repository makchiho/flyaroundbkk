// Rows of shophouses (kind 0, and the blocks and sheds that sell): bay by bay the same front that shopWall() in js/shade/low.js paints,
// with the same lots, so that nothing changes its place when the built house takes over from the painted one.
import { TURN, burning } from '../../shade/opening.js';
import { NINE, WIDES } from '../../mod/boardgrid.js';
import { M, board, S0, FLOOR, h11, h21, rnd, unitKey, lay, upperStyle, owner, HIGH, pick, mix, dim, housePaint, woodPaint, timber, TRIM, plaster, party, kept, boards, leaf, leaves, iron, concrete, glass, window, door, bars, shutterInk, steps, railing, roof, gables, flat, traced, facing, plinth } from './parts.js'; // prettier-ignore
import { SHEET_INK } from './rules.js';
import * as T from './things.js';
import { terrace } from './terrace.js';
import { room } from './rooms.js';
import { backdoor, entrance, WAY } from './entry.js';
const frac = (v) => v - Math.floor(v);
const GLAZED = new Set([1, 5, 7, 10, 15]); // trades behind glass
const TINT = [[0.3, 0.44, 0.42], [0.34, 0.42, 0.52], [0.46, 0.38, 0.28]]; // prettier-ignore
const GREEN_TILES = [[0.3, 0.42, 0.34], [0.56, 0.52, 0.44], [0.42, 0.24, 0.18], [0.54, 0.58, 0.58]]; // prettier-ignore
const CLAD = [[0.62, 0.64, 0.66], [0.12, 0.2, 0.42], [0.52, 0.08, 0.06], [0.1, 0.3, 0.2], [0.72, 0.7, 0.64]]; // prettier-ignore

// what one bay looks like: the lots of shopWall()
function bay(b, w, i, L, env) {
  const { s, st } = b,
    key = unitKey(s, w.l, w.face, i),
    u = (n) => rnd(key, n),
    same = h11(s * 19.3 + 4) < 0.45,
    paint = dim(housePaint(same ? h11(s * 31.7 + 2) : u(1)), 0.88 + 0.2 * u(2)),
    home = st === S0.TOWN && b.k === 0 ? true : b.k === 0 && st === S0.PLAIN,
    style = upperStyle(same && u(4) < 0.7 ? rnd(unitKey(s, w.l, w.face, 0), 3) : u(3), b.town, b.f.wt, b.k === 0 ? st : 0),
    first = home ? -1 : owner(s, w.l, w.face, i, L.n, b.f.wt), // of two bays with one shop in them
    own = first < 0 ? key : unitKey(s, w.l, w.face, first),
    o = (n) => rnd(own, n),
    hs = o(21),
    jt = o(23),
    t16 = Math.floor(o(22) * 16),
    // no workshop for motorbikes on an island that has none: massage
    ty = b.town && t16 === 11 ? (jt < 0.5 ? 2 : 12) : t16 === 9 && !T.here.ways.bikes ? 7 : t16,
    // the first of the three boards of a home says that the house is to let: that one is shut
    opn =
      home || (ty === 8 && o(25) < 1 / 3) ? 0 : Math.max(0, Math.min(1, ((ty === 14 ? env.late : env.shops[TURN[ty]]) - hs) * 9)),
    dirt = u(6) * 0.75 + 0.35,
    row = b.k === 0 ? st : 0,
    folds = row === S0.WOODROW || u(30) < 0.25; // leaves that fold to the sides stand open or are shut, never half way up
  let wall = (m) => plaster(m, b, paint, dirt);
  if (row === S0.WOODROW) {
    const c = dim(timber(same ? h11(s * 23) : u(16)), 0.95);
    wall = (m) => boards(m, b, c, 17, 120);
  } else if (row === S0.SINO) {
    const c = dim(mix(housePaint(u(1)), [0.8, 0.78, 0.7], 0.25), 0.9 + 0.15 * u(2));
    wall = (m) => plaster(m, b, c, dirt * 0.8);
  } else if (u(5) < 0.22) {
    const tr = u(5),
      c = GREEN_TILES[tr < 0.06 ? 0 : tr < 0.11 ? 1 : tr < 0.16 ? 2 : 3];
    wall = (m) => m.ink(c, M.tile, s * 255, tr < 0.11 ? 10 : 20, 70, 90);
  }
  return {
    key,
    u,
    o,
    wide: first < 0 ? 0 : first === i ? 1 : 2, // 1: the bay the board over both begins at
    paint,
    home,
    style,
    hs,
    jt,
    ty,
    opn: folds ? Math.round(opn) : opn,
    wall,
    same,
    row,
    bw: L.bw,
  };
}

function clad(m, u) {
  const rb = u(17),
    c = CLAD[rb < 0.3 ? 0 : rb < 0.5 ? 1 : rb < 0.65 ? 2 : rb < 0.8 ? 3 : 4];
  return rb < 0.55 ? iron(m, c, u(17), 50, 18) : m.ink(c, M.tile, 9, 110, 12, 25);
}
// An arch of half width w that rises h above y about x, at z. out 0: the wall in the corners over it; else the moulding along it, as far as out
function arch(m, x, w, out, y, h, z, fine) {
  const n = fine > 1 || out ? 8 : 4,
    P = (i, w, h) => [x + w * Math.cos((1 - i / n) * Math.PI), y + h * Math.sin((1 - i / n) * Math.PI), z];
  for (let i = 0; i < n; i++) {
    const [a, b] = [P(i, w, h), P(i + 1, w, h)],
      [d, c] = out ? [P(i, out, h + 0.1), P(i + 1, out, h + 0.1)] : [[a[0], y + h, z], [b[0], y + h, z]]; // prettier-ignore
    m.quad(a, b, c, d, [a[0], Math.min(a[1], b[1]), c[0], c[1]]);
  }
}
// one upper floor of one bay, in a frame whose corner is the lower left one of the bay's recess; hh: its height without the slab
function upper(m, b, B, j, fh, fine, r, near) {
  const { u, bw, style, paint, wall, key } = B,
    x0 = 0.11,
    x1 = bw - 0.11,
    top = fh - 0.16,
    z = -0.22,
    trim = u(20) < 0.6 ? TRIM[0] : u(20) < 0.8 ? TRIM[1] : TRIM[2],
    r1 = h11(u(8 + j) + 0.013),
    sky = m.sky;
  m.sky = sky * 0.85;
  if (style === 0) {
    const O = [0.42, bw - 0.42, 1.02, top - 0.42];
    wall(m).pierced(x0, x1, 0, top, z, [O], fine ? 0.13 : 0);
    window(m, O[0], O[1], O[2], O[3], z - (fine ? 0.13 : -0.014), { trim, n: near ? 4 : 2, r: r1, fine, light: near ? 0.36 : 0 });
    if (fine) m.ink(dim(paint, 1.05), M.plain, 9, 20).box(O[0] - 0.08, O[1] + 0.08, O[2] - 0.09, O[2], z, z + 0.09, 'b');
  } else if (style === 6) {
    m.ink(mix(paint, [0.4, 0.47, 0.52], 0.55), M.plain, 9, 60).wall(x0, x1, 0, 0.92, z);
    window(m, x0, x1, 0.92, top - 0.12, z, { trim, n: near ? 4 : 2, r: r1, tint: 90, fine });
    wall(m).wall(x0, x1, top - 0.12, top, z);
  } else if (style === 1) {
    // a balcony over a metre deep: parapet or railing, a door and a window behind
    const back = z - 1.15,
      left = u(10) < 0.5,
      X = (a) => (left ? a : bw - a),
      span = (a, c) => (left ? [a, c] : [bw - c, bw - a]),
      [d0, d1] = span(0.42, 1.22),
      [w0, w1] = span(1.55, bw - 0.45);
    wall(m);
    m.sky = sky * 0.5;
    m.pierced(x0, x1, 0, top, back, [[d0, d1, 0, 2.05], [w0, w1, 0.85, 2.05]], fine ? 0.08 : 0); // prettier-ignore
    m.side(x0, back, z, 0, top, 1).side(x1, back, z, 0, top, -1);
    m.ink([0.56, 0.55, 0.52], M.plain, 5, 10).under(x0, x1, back, 0, top);
    m.ink([0.34, 0.24, 0.19], M.tile, u(33) * 255, 20, 30, 70).top(x0, x1, back, 0, 0.0);
    const q = fine ? back - 0.08 : back + 0.014;
    door(m, d0, d1, 2.05, q, woodPaint(h11(r1 * 7)), { r: r1, fine });
    if (w1 - w0 > 0.5) window(m, w0, w1, 0.85, 2.05, q, { trim, n: 3, r: r1, fine });
    if (u(9) < 0.55) {
      wall(m);
      m.sky = sky;
      m.wall(x0, x1, 0, 0.92, 0.0).back(x0, x1, 0, 0.92, -0.1).top(x0, x1, -0.1, 0.0, 0.92);
      m.solid(x0, x1, -0.1, 0, 0, 0.92);
    } else {
      m.sky = sky;
      railing(m, x0, x1, 0, -0.04, u(11) < 0.5 ? [0.1, 0.1, 0.1] : [0.5, 0.5, 0.48], 0.97, false, fine);
    }
    if (fine) {
      m.sky = sky * 0.7;
      if (r(j + 1) < 0.55) T.washing(m, x0 + 0.3, x1 - 0.3, Math.min(2.1, top - 0.3), -0.42, (n) => r(n + j * 7));
      if (r(j + 2) < 0.5) m.put(X(0.4), 0, -0.4, 0, (m) => T.plant(m, r, 0.7));
      if (r(j + 3) < 0.35) m.put(X(bw - 0.55), 0, -0.55, 0, (m) => T.carton(m));
      if (r(j + 4) < 0.35) m.put(X(1.6), 0, -0.35, 0, (m) => T.plants(m, r, 1, 3));
      T.tube(m, bw / 2, top, back + 0.35, 0.6);
    }
  } else if (style === 2) {
    // a balcony closed in with glass and aluminium
    const t = u(12) < 0.4 ? 0 : u(12) < 0.7 ? 1 : 2;
    (u(13) < 0.5 ? m.ink(mix([0.55, 0.55, 0.55], TINT[t], 0.4), M.sheet, 9, 20, 10) : wall(m)).wall(x0, x1, 0, 0.88, z);
    window(m, x0, x1, 0.88, top, z, {
      trim,
      n: near ? 4 : 2,
      r: r1,
      tint: 60 + t * 60,
      light: near ? Math.max(top - 2.05, 0.2) : 0,
      fine,
    });
  } else if (style === 3) {
    // pierced blocks, a dim room behind
    m.ink([0.05, 0.05, 0.045], M.plain).wall(x0, x1, 0, top, z - 0.1);
    m.ink(dim(paint, 1.05), M.brick, u(15) * 255, 2, u(14) < 0.5 ? 19.5 : 30).wall(x0, x1, 0, top, z);
  } else if (style === 4) {
    // tall shutters under fanlights
    const cw = (x1 - x0) / 2,
      wd = woodPaint(B.same ? h11(b.s * 23) : u(16)),
      y0 = 0.3,
      y1 = Math.min(2.18, top - 0.5),
      round = b.town && h11(b.s * 5.3) < 0.5 ? Math.min(0.45, top - 0.3 - y1 - 0.05) : 0, // the rise of an arch over the fanlight
      yt = round > 0 ? y1 + 0.05 + round : Math.min(y1 + 0.39, top - 0.12),
      at = [0, 1].map((c) => x0 + (c + 0.5) * cw);
    wall(m).pierced(x0, x1, 0, top, z, at.map((x) => [x - 0.56, x + 0.56, y0, yt]), fine ? 0.1 : 0); // prettier-ignore
    at.forEach((x, c) => {
      const r2 = h21(c, j + r1 * 17),
        q = z - (fine ? 0.1 : -0.014),
        leaf = (a, d, zz) => m.ink(dim(wd, 0.95), M.shutter, r2 * 255, 40, 2).wall(a, d, y0, y1, zz);
      window(m, x - 0.56, x + 0.56, y1 + 0.03, yt, q, { trim: dim(wd, 0.8), n: 3, r: r2, fine: false });
      if (round > 0) (wall(m), arch(m, x, 0.57, 0, yt - round, round, fine ? z : z + 0.06, near ? 2 : 1));
      if (r2 > 0.62) {
        glass(m, r2).quad(
          [x - 0.56, y0, q + 0.01],
          [x + 0.56, y0, q + 0.01],
          [x + 0.56, y1, q + 0.01],
          [x - 0.56, y1, q + 0.01],
          [0, 0, 1, 0.8],
        );
        const o = Math.min(0.53, cw / 2 - 0.58);
        leaf(x - 0.58 - o, x - 0.58, z + 0.045);
        leaf(x + 0.58, x + 0.58 + o, z + 0.045);
      } else {
        leaf(x - 0.555, x - 0.005, q + 0.03);
        leaf(x + 0.005, x + 0.555, q + 0.03);
      }
      if (fine) {
        // mouldings round the opening
        m.ink(mix(paint, [0.85, 0.84, 0.8], 0.5), M.plain, 9, 20);
        m.box(x - 0.66, x - 0.56, y0, yt + 0.1 - (round > 0 ? round + 0.1 : 0), z, z + 0.035, 'bd').box(
          x + 0.56,
          x + 0.66,
          y0,
          yt + 0.1 - (round > 0 ? round + 0.1 : 0),
          z,
          z + 0.035,
          'bd',
        );
        if (round > 0) arch(m, x, 0.56, 0.66, yt - round, round, z + 0.035, 1);
        else m.box(x - 0.56, x + 0.56, yt, yt + 0.1, z, z + 0.035, 'blr');
        m.box(x - 0.7, x + 0.7, y0 - 0.1, y0, z, z + 0.08, 'b');
      }
    });
    if (fine) m.ink(mix(paint, [0.8, 0.8, 0.76], 0.4), M.plain, 9, 20).box(x0, x1, top - 0.22, top - 0.1, z, z + 0.06, 'blr');
  } else {
    // steel or panels over the old front, and the name again in large letters
    clad(m, u).wall(x0, x1, 0, top, z);
    if (u(27) < 0.7 && j % 2) {
      const h = (bw - 0.56) * 0.27,
        y = fh * 0.32;
      board(m, 0.24, bw - 0.24, y - 0.04, y + h + 0.04, z, 0.14, Math.floor(u(22) * 16) * NINE + Math.floor(u(28) * NINE), u(28) < 0.7 ? 1 : 0); // prettier-ignore
    }
  }
  m.sky = sky;
  if (style !== 5 && style !== 3 && u(18) < 0.34) bars(m, x0, x1, style === 1 || style === 2 ? 0.85 : 0.8, top, -0.02, key, fine);
}

// the ground floor of one bay: opening, shutter, and the shop or the house behind it
function ground(m, b, B, g, w, env, fine, deep, r) {
  const { u, bw, jt, hs, opn, wall, home, ty, row } = B,
    a = 0.17,
    c = bw - 0.17,
    top = Math.min(2.95, g - 0.45),
    rec = deep < 0.1 ? 0.1 : 0.2,
    skirt = jt > 0.5 ? 1.1 : 0;
  // the wall round the opening, with a skirt of darker render
  wall(m).pierced(0, bw, skirt, g, 0, [[a, c, 0, top]], rec);
  if (skirt)
    plaster(m, b, dim([0.36, 0.33, 0.3], 0.8 + 0.3 * jt), 1)
      .wall(0, a, 0, skirt, 0)
      .wall(c, bw, 0, skirt, 0);
  if (skirt) m.side(a, -rec, 0, 0, skirt, 1).side(c, -rec, 0, 0, skirt, -1);
  m.ink([0.42, 0.4, 0.37], M.tile, jt * 255, 30, 20, 60).top(a, c, -rec, 0, FLOOR);
  concrete(m, [0.4, 0.38, 0.35]).wall(a, c, 0, FLOOR, 0);
  const edge = opn > 0.98 ? top - 0.26 : opn * (top - 0.26),
    // what one bumps into: the piers, as deep as the room between them, and the wall at its end
    piers = (d) => m.solid(0, a, -d, 0, 0, top).solid(c, bw, -d, 0, 0, top),
    q = -rec,
    y0 = Math.max(edge, FLOOR), // the lower end of the shutter
    upright = home || row === S0.WOODROW || u(30) < 0.25,
    rust = 120 + 135 * u(29);
  // open or not: a shutter that has moved until the next time is seen to roll, by roll.js
  if (fine && !home) {
    if (row === S0.WOODROW) wall(m);
    else m.ink(shutterInk(hs, jt), M.shutter, u(29) * 255, rust);
    m.roll((a + c) / 2, q + 0.09, (c - a) / 2, y0, top, row === S0.WOODROW ? 2 : upright ? 1 : 0);
  }
  if (edge < top - 0.02) {
    if (row === S0.WOODROW) {
      // boards that are lifted out one by one
      wall(m);
      const n = fine ? 2 * leaves((c - a) / 2) : 1,
        ink = [m.r, m.g, m.b],
        seed = m.d0,
        x = (i) => a + ((c - a) * i) / n;
      for (let i = 0; i < n; i++) leaf(m, [x(i), q], [x(i + 1), q], y0, top, ink, i, seed, fine ? undefined : c - a);
    } else m.ink(shutterInk(hs, jt), M.shutter, u(29) * 255, rust, upright ? 1 : 0).wall(a, c, y0, top, q);
    if (fine) {
      const s = m.sky;
      if (edge > FLOOR)
        m.back(a, c, edge, top, q - 0.01)
          .ink([0.3, 0.3, 0.3], M.steel)
          .box(a, c, edge - 0.04, edge + 0.02, q - 0.03, q + 0.03, 'lr');
      else if (upright && row !== S0.WOODROW) {
        m.ink([0.3, 0.3, 0.3], M.steel)
          .box(a, c, FLOOR, FLOOR + 0.05, q, q + 0.05, 'dlr')
          .box(a, c, top - 0.07, top, q, q + 0.06, 'ulr');
        m.ink([0.55, 0.52, 0.4], M.steel).block((a + c) / 2, 0.95, q + 0.05, 0.05, 0.16, 0.05, 'b');
      }
      m.sky = s;
    }
  }
  if (edge < top - 0.02) m.solid(a, c, q - 0.05, q, edge < 0.4 ? 0 : edge, top);
  if (edge < FLOOR + 0.02) return void piers(rec);
  const d = Math.min(deep, 3.6 + 3.9 * h11(jt * 7));
  if (deep > 2.6 && fine && edge > 0.7) {
    m.put(bw / 2, FLOOR, q, 0, (m) => room(m, { ty, w: c - a, d, h: top - FLOOR, r, sign: Math.floor(B.o(25) * NINE), fine })); // prettier-ignore
    // whoever minds the shop, a step inside, beside the way in
    if (edge > 1.9 && !home) m.put(bw / 2, FLOOR, q, 0, (m) => m.keeper((r(91) < 0.5 ? -0.2 : 0.2) * (c - a), -0.7));
    piers(rec + d);
    m.solid(a, c, q - d, 0, -0.3, FLOOR, 2).solid(a, c, q - d - 0.1, q - d, 0, top);
  } else {
    const warm = m.sky;
    m.sky = -0.95;
    const d = deep > 2.6 ? 2.6 : Math.min(deep, 0.3);
    m.put(bw / 2, FLOOR, q, 0, (m) => {
      const x = (c - a) / 2,
        h = top - FLOOR;
      m.ink(0xffffff, M.shop, ty).wall(-x, x, 0, h, -d, true);
      m.ink([0.75, 0.75, 0.75], M.shop, ty).quad([-x, 0, 0], [-x, 0, -d], [-x, h, -d], [-x, h, 0], [0.1, 0, 0.6, 1]).quad([x, 0, -d], [x, 0, 0], [x, h, 0], [x, h, -d], [0.4, 0, 0.9, 1]); // prettier-ignore
      m.ink([0.42, 0.4, 0.36], M.tile, 9, 40, 20, 60).top(-x, x, -d, 0, 0).ink([0.6, 0.6, 0.57], M.plain).under(-x, x, -d, 0, h);
    });
    piers(rec + d);
    m.solid(a, c, q - d - 0.1, q - d, 0, top);
    if (d > 0.6) m.solid(a, c, q - d, 0, -0.3, FLOOR, 2);
    m.sky = warm;
  }
  if (edge > 1.2 && (GLAZED.has(ty) || (ty === 2 && jt < 0.5))) {
    // clean glass is not seen, its frames are; the door in the middle stands open
    const f = (x0, x1, y0, y1) => m.box(x0, x1, y0, y1, q + 0.02, q + 0.07, fine ? 'du' : 'dulrb');
    m.ink([0.4, 0.41, 0.41], M.steel);
    const n = 4,
      e = (c - a) / n;
    // the door between the panes stands open: no post in it, only in the light above
    for (const i of [0, 1, 2, 3, 4])
      f(a + i * e - (i ? 0.025 : 0), a + i * e + (i < n ? 0.025 : 0), i === 2 ? 2.15 : FLOOR, edge);
    // the frosted band at the height of the eyes that tells people there is glass
    if (fine) for (const [x0, x1] of [[a, a + e], [c - e, c]]) m.ink([0.72, 0.76, 0.76], M.plain, 9, 60).wall(x0 + 0.03, x1 - 0.03, 1.32, 1.4, q + 0.045, true).ink([0.4, 0.41, 0.41], M.steel); // prettier-ignore
    for (const [x0, x1] of [[a, a + e], [c - e, c]]) (fine ? m.box(x0, x1, FLOOR, 0.25, q + 0.02, q + 0.07, 'dlr').box(x0, x1, 0.95, 0.99, q + 0.03, q + 0.06, 'lr') : m).solid(x0, x1, q + 0.02, q + 0.07, 0, 2.15); // prettier-ignore
    m.box(a, c, 2.12, 2.18, q + 0.02, q + 0.07, fine ? 'lr' : 'lrudb');
  }
}

// A front nobody can step up to, because no street passes or the next house is too close: flat and cheap, no goods, no room, nothing loose
export const poor = (w) => w.front && (w.kerb > 14 || w.free < 2.4);
// ... from afar all of it in one plane: hole after hole in one wall with its window, shutter or painted shop in it
function sheer(m, b, w, L, env) {
  const H = b.f.wt;
  for (let i = 0; i < L.n; i++) {
    const B = bay(b, w, i, L, env),
      { u, bw, paint, style, wall, ty, jt, opn, hs } = B,
      a = 0.17,
      c = bw - 0.17,
      top = Math.min(2.95, L.g - 0.45),
      edge = opn > 0.98 ? top - 0.26 : opn * (top - 0.26),
      holes = [[a, c, 0, top]],
      floors = [];
    for (let y = L.g, j = 1; y < H - 0.05 && L.fh >= 2.2; y += L.fh, j++) {
      const t = Math.min(y + L.fh, H) - 0.16,
        q = style === 0 ? [[0.42, bw - 0.42, y + 1.02, t - 0.42]] : style === 4 ? [0.25, 0.75].map((k) => [0.11 + (bw - 0.22) * k - 0.56, 0.11 + (bw - 0.22) * k + 0.56, y + 0.3, Math.min(y + 2.57, t - 0.12)]) : [[0.11, bw - 0.11, y, t]]; // prettier-ignore
      if (q[0][3] - q[0][2] < 0.4) continue;
      holes.push(...q);
      floors.push([y, t, j, q]);
    }
    m.push().move(-w.l / 2 + i * bw, 0, 0);
    wall(m).pierced(0, bw, 0, H + b.f.par, 0, holes, 0);
    if (edge < top - 0.02) m.ink(shutterInk(hs, jt), M.shutter, u(29) * 255, 120 + 135 * u(29), 0).wall(a, c, edge, top, 0);
    if (edge > 0.02) {
      const s = m.sky;
      m.sky = -0.95;
      m.ink(0xffffff, M.shop, ty).wall(a, c, 0, edge, 0, true);
      m.sky = s;
    }
    const trim = u(20) < 0.6 ? TRIM[0] : u(20) < 0.8 ? TRIM[1] : TRIM[2],
      // two panes between three uprights
      pair = (x0, x1, y0, y1, r, tint = 0) => {
        const x = (x0 + x1) / 2;
        glass(m, r, tint)
          .wall(x0 + 0.05, x - 0.03, y0, y1, 0, true)
          .wall(x + 0.03, x1 - 0.05, y0, y1, 0, true);
        m.ink(trim, M.plain, 0, 90)
          .wall(x0, x0 + 0.05, y0, y1, 0)
          .wall(x - 0.03, x + 0.03, y0, y1, 0)
          .wall(x1 - 0.05, x1, y0, y1, 0);
      };
    for (const [y, t, j, q] of floors) {
      const r1 = h11(u(8 + j) + 0.013),
        [x0, x1, y0, y1] = q[0];
      if (style === 0) pair(x0, x1, y0, y1, r1);
      else if (style === 4)
        q.forEach(([x0, x1, y0, y1], k) => {
          const r2 = h21(k, j + r1 * 17);
          if (r2 > 0.62) glass(m, r2).wall(x0, x1, y0, y1, 0, true);
          else m.ink(dim(woodPaint(B.same ? h11(b.s * 23) : u(16)), 0.95), M.shutter, r2 * 255, 40, 2).wall(x0, x1, y0, y1, 0);
        });
      else if (style === 3) m.ink(dim(paint, 1.05), M.brick, u(15) * 255, 2, u(14) < 0.5 ? 19.5 : 30).wall(x0, x1, y0, y1, 0);
      else if (style === 5) clad(m, u).wall(x0, x1, y0, y1, 0);
      else {
        const sky = m.sky;
        if (style === 6) m.ink(mix(paint, [0.4, 0.47, 0.52], 0.55), M.plain, 9, 60);
        else wall(m);
        m.wall(x0, x1, y0, y0 + 0.9, 0);
        if (style === 1) m.sky = sky * 0.5; // the shade of the balcony
        pair(x0, x1, y0 + 0.9, y1, r1, style === 1 ? 0 : 80);
        m.sky = sky;
      }
    }
    const n = board1(B, L, H, env);
    if (n) m.ink(0xffffff, M.sign, ...n.ink).wall(0.08, n.x, n.y, n.y + n.sh, 0.05, true);
    m.pop();
  }
}
export function front(m, b, w, env, detail) {
  const H = b.f.wt,
    L = lay(w.l, H),
    far = poor(w),
    fine = detail > 1 && !far,
    main = w === b.main,
    // round the corner from the shop: its room, with shelves along the wall, begins right behind this front
    across = Math.abs(w.nx * b.main.nx + w.nz * b.main.nz) < 0.7,
    depth = b.tris ? Math.min(b.W, 6) : w.face < 2 ? b.L : b.W,
    // shops on both sides of a deep house share its depth
    shared = !b.tris && depth > 9 && w.front && b.walls[w.face ^ 1].front && (main || b.main === b.walls[w.face ^ 1]),
    deep = shared ? depth / 2 - 0.3 : main ? depth - 0.5 : across ? 0.04 : 0.3;
  if (H < 2.8) return side(m, b, w, detail);
  facing(m.push(), b, w);
  const high = terrace(m, b, w, fine);
  if (b.drop > 0.1 && !high) plinth(m, b, w);
  // seen from close by its shops are as open as they look (ground())
  if (far && detail < 2) m.solid(-w.l / 2, w.l / 2, -0.12, 0, 0, H);
  else if (w.front) m.solid(-w.l / 2, w.l / 2, -0.4, 0, 0, 2.5, 3);
  // the foundation, where the ground falls away before it
  if (b.drop > 0.1) m.solid(-w.l / 2, w.l / 2, -0.4, 0, -b.drop - 0.4, 0);
  if (far && detail < 2) {
    sheer(m, b, w, L, env);
    return void m.pop();
  }
  for (let i = 0; i < L.n; i++) {
    const B = bay(b, w, i, L, env),
      { u, wall, paint } = B,
      r = (n) => rnd(B.key, n + 100);
    m.push().move(-w.l / 2 + i * L.bw, 0, 0);
    ground(m, b, B, L.g, w, env, fine, deep, r);
    // floors above, each set back between fins and slabs
    const holes = [];
    let y = L.g,
      j = 1;
    for (; y < H - 0.05 && L.fh >= 2.2; y += L.fh, j++) holes.push([0.11, L.bw - 0.11, y, Math.min(y + L.fh, H) - 0.16]);
    if (!holes.length) {
      wall(m).wall(0, L.bw, L.g, H, 0);
      // one storey behind a tall front: blocks with holes let the hot air out above the board, a rib parts one house from the next
      const y0 = Math.ceil((L.g + 0.72) * 5) / 5,
        n = Math.floor(L.bw * (0.25 + 0.2 * r(60)) * 2.5),
        x0 = Math.round((L.bw / 2) * 5 - n) / 5,
        x1 = x0 + n * 0.4;
      if (fine && y0 + 0.55 < H + b.f.par && n > 1) {
        m.ink(dim(paint, 0.92), M.brick, 80 + r(61) * 175, 2).wall(x0, x1, y0, y0 + 0.4, 0.02);
        m.ink(dim(paint, 0.98), M.plain, 9, 10);
        for (const y of [y0 - 0.06, y0 + 0.4]) m.box(x0 - 0.06, x1 + 0.06, y, y + 0.06, 0, 0.05, 'b');
        for (const x of [x0 - 0.06, x1]) m.box(x, x + 0.06, y0, y0 + 0.4, 0, 0.05, 'bdu');
      }
      if (fine && i) m.ink(dim(paint, 0.9), M.plain, 9, 10).box(-0.05, 0.05, L.g + 0.56, H + b.f.par, 0, 0.06, 'b');
    } else {
      wall(m).pierced(0, L.bw, L.g, H, 0, holes, 0.22);
      holes.forEach((h, n) =>
        m.put(0, h[2], 0, 0, (m) => upper(m, b, B, n + 1, h[3] - h[2] + 0.16, fine, (q) => r(q + n * 19), detail > 1)),
      );
    }
    if (b.f.par > 0) {
      wall(m).wall(0, L.bw, H, H + b.f.par, 0);
      if (fine)
        m.ink(dim(paint, 0.95), M.plain, 9, 10)
          .box(0, L.bw, H - 0.06, H + 0.06, 0, 0.09, 'blr')
          .box(0, L.bw, H + b.f.par - 0.02, H + b.f.par + 0.05, -0.16, 0.05, 'lr');
    }
    sign(m, b, B, L, H, env, fine);
    if (fine) {
      if (b.drop > 0.12 && !high)
        m.put(0, FLOOR, 0, 0, (m) =>
          steps(m, L.bw / 2, 0, L.bw - 0.3, b.drop, [0.4, 0.38, 0.35], Math.min(w.free, w.edge ?? w.kerb)),
        );
      clutter(m, b, B, L, w, r);
      m.put(0.1, 0, 0, 0, (m) => T.number(m, Math.floor(h11(b.s * 87.3) * 31.99) + i, 1.46, 0.17));
    }
    m.pop();
  }
  // the bundle of cables stapled along the first slab
  if (H > 5 && !far && !(b.k === 0 && (b.st === S0.TOWN || b.st === S0.PLAIN))) {
    m.ink([0.035, 0.035, 0.035], M.plain, 0, 60);
    for (let q = 0; q < (fine ? 3 : 1); q++) {
      const sp = 2.1 + q * 0.73,
        n = Math.max(1, Math.round(w.l / sp)),
        y = L.g + 0.3 + 0.055 * q,
        k = fine ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const sag = 0.05 + 0.09 * h11(i * 3.7 + q),
          P = [];
        for (let e = 0; e <= k; e++)
          P.push([-w.l / 2 + ((i + e / k) * w.l) / n, y - sag * 4 * (e / k) * (1 - e / k), 0.03 + 0.012 * q]);
        m.pipe(P, fine ? 0.012 : 0.02, 3);
      }
    }
  }
  m.pop();
}
// the board over the door
function board1({ o, home, hs, ty, wide }, L, H, env) {
  const sr = home ? 1 : o(24) * (wide ? 0.8 : 1),
    across = wide ? L.bw * 2 : L.bw;
  if (sr >= 0.82 || H <= 3.4 || wide === 2) return null;
  const lit = sr < 0.6 && hs <= burning(env.shops[TURN[ty]], env.lit, env.shops[3]);
  return {
    x: across - 0.08,
    sh: Math.min((across - 0.16) * 0.235, wide ? HIGH : 0.98),
    y: L.g < 3.8 ? L.g - 0.42 : 3.02,
    ink: [ty * NINE + Math.floor(o(25) * NINE), lit ? 1 : 0],
  };
}
function sign(m, b, B, L, H, env, fine) {
  const n = board1(B, L, H, env);
  if (!n) return;
  // a low shop without a parapet: the board hangs under the eaves, not behind them
  const y = b.f.par > 0 || H > 5.2 ? n.y : Math.max(2.15, Math.min(n.y, H - 0.46 - n.sh));
  board(m, 0.08, n.x, y, y + n.sh, 0, y < n.y ? 0.26 : 0.13, ...n.ink, fine ? 0.04 : 0);
}
// what stands and hangs at the foot of a front
const ROADSIDE = 2.3;
function clutter(m, b, B, L, w, r) {
  const { opn, home, ty, bw } = B,
    // the first metres along the road belong to js/th/roadside: its carts, tables and scooters
    room = Math.min(w.free, w.front ? w.kerb - ROADSIDE : 9);
  m.put(0.085, 0, 0, 0, (m) => T.meter(m, 1.75));
  if (r(1) < 0.3) m.ink([0.5, 0.51, 0.52], M.steel).rod([0.07, 1.95, 0.05], [0.07, L.g + 0.2, 0.05], 0.014, 4);
  if (b.drop > 0.5) return; // nobody knows how deep the ground lies here
  if (home || opn < 0.5) {
    if (room > 0.7 && r(2) < 0.5) m.place(bw - 0.5, 0.4, 0, (m) => T.plants(m, r, 0.9, 3));
    if (room > 0.7 && r(3) < 0.35) m.place(0.75, 0.45, 0, (m) => T.bench(m, 1.1));
    if (r(4) < 0.4) m.place(bw / 2 + 0.6, 0.3, 0, (m) => T.shoes(m, r));
    if (r(5) < 0.25) m.put(0.22, 0, 0, 0, (m) => T.letterbox(m));
    return;
  }
  if (room < 0.6) return;
  if (r(2) < 0.35) m.place(0.45, 0.5, r(6) - 0.5, (m) => T.plant(m, r, 0.9));
  if (ty === 0 && room > 1.6) m.place(bw * 0.62, 0.95, 0, (m) => T.eating(m, (n) => r(n + 40)));
  else if (ty === 9 && room > 1.4) m.place(bw * 0.6, 0.95, 1.4, (m) => T.scooter(m, r));
  else if (ty === 6) m.place(bw - 0.6, 0.42, 0, (m) => T.crate(m, pick([0xb3261c, 0x2f6fb5, 0x2f7a4f], r(7))));
  if ((ty === 4 || ty === 6) && r(8) < 0.7) m.place(0.6, 0.35, 0, (m) => T.gas(m));
}

// Behind low rows in the country every second owner has put a roof of sheets on posts against the wall: there one cooks and washes
function kitchens(m, b, w, R, H, fine) {
  for (let i = 0; i < R.n; i++) {
    const key = unitKey(b.s, w.l, w.face, i),
      r = (n) => rnd(key, n);
    if (r(70) > 0.55) continue;
    const x0 = -w.l / 2 + i * R.bw + 0.12,
      x1 = x0 + R.bw - 0.24,
      z = 1.7 + 0.7 * r(71),
      y = Math.min(H - 0.12, 2.75),
      e = y - 0.16 * z;
    if (Math.abs(m.ground(x0, z)) > 0.6 || Math.abs(m.ground(x1, z)) > 0.6) continue;
    iron(m, SHEET_INK[Math.floor(r(72) * 5.99)], r(73), 60 + 190 * r(74));
    m.quad(
      [x0 - 0.1, e, z + 0.2],
      [x1 + 0.1, e, z + 0.2],
      [x1 + 0.1, y, 0.02],
      [x0 - 0.1, y, 0.02],
      [0, 0, x1 - x0 + 0.2, z + 0.2],
      true,
    );
    m.ink([0.24, 0.17, 0.11], M.wood, 40, 10, 160);
    for (const x of [x0, x1]) m.box(x - 0.04, x + 0.04, Math.min(0, m.ground(x, z)) - 0.1, e + 0.02, z - 0.04, z + 0.04, 'ud');
    m.box(x0 - 0.08, x1 + 0.08, e - 0.05, e + 0.02, z - 0.03, z + 0.03);
    if (!fine) continue;
    // a wall of sheets on one side, the hearth, the jar, the line with the washing
    if (r(75) < 0.5) {
      iron(m, SHEET_INK[Math.floor(r(76) * 5.99)], r(77), 90 + 160 * r(78));
      m.quad([x1, 0.05, z], [x1, 0.05, 0], [x1, 1.5, 0], [x1, 1.5, z], [0, 0, z, 1.45], true).solid(
        x1 - 0.04,
        x1 + 0.04,
        0,
        z,
        0,
        1.5,
      );
    }
    m.put(x1 - 0.55, 0, 0.6, 0, (m) => (r(79) < 0.5 ? T.gas(m) : T.jar(m, 0.95)));
    if (r(80) < 0.6) T.washing(m, x0 + 0.1, x1 - 0.1, e - 0.12, z - 0.12, (q) => r(q + 90));
  }
}
// a side or a back: bare render, brick where it has gone, now and then a window; the row's back doors
export function side(m, b, w, detail) {
  const H = b.f.wt,
    fine = detail > 1,
    { fh, g } = lay(w.l, H),
    s = b.s,
    holes = [],
    planks = b.k === 0 && b.st === S0.WOODROW, // the ends and the back of a row of timber are of boards as well
    n = Math.floor(w.l / 3.7);
  facing(m.push(), b, w);
  if (b.drop > 0.1) plinth(m, b, w, 0.02);
  // the back of a row: every owner has a kitchen and a bathroom window on each floor
  // an advert painted long ago
  const wide = (w.l - 2) * 0.25,
    told = w.l > 8 && (b.reg > 0 ? s > 0.6 && !w.rear && H - 1.4 - wide > 2.2 : s > 0.86 && H > 7) ? H - 1.2 - wide : 99;
  const R = lay(w.l, H),
    low = fh <= 2.2, // one storey: lay() has a strip of wall for its upper floor
    rear = w.rear,
    up = low ? g : fh, // from floor to floor
    baths = [];
  if (rear)
    for (let i = 0; i < R.n; i++)
      for (let j = 0, y = g - up; y + 0.8 < H - 1.4; j++, y += up) {
        const cr = h21(i + s * 37, j + s * 37),
          x = -w.l / 2 + i * R.bw;
        if (cr > 0.12) holes.push([x + 0.5, x + R.bw * 0.56, y + 1, Math.min(y + 2.1, H - 0.4), cr]);
        baths.push([x + R.bw - 1.15, x + R.bw - 0.55, y + 1.75, Math.min(y + 2.25, H - 0.3)]);
      }
  else if (b.reg > 0)
    // in the country every floor has its windows, some under a slab that keeps the rain off
    for (let i = 0; i < n; i++)
      for (let j = 0, y = Math.max(g - up, 0); y + 0.8 < H - 1.4; j++, y += up) {
        const cr = h21(i + s * 37, j + s * 37),
          x = -w.l / 2 + i * 3.7;
        if (cr > 0.36 && y + 2.2 < told) holes.push([x + 1.25, x + 2.45, y + 1, Math.min(y + 2.1, H - 0.4), cr]);
      }
  else
    for (let i = 0; i < n; i++)
      for (let j = 0; 1 + (j + 1) * fh < H - 0.6; j++) {
        const cr = h21(i + s * 37, j + s * 37);
        if (cr > 0.72 && (fh > 1.7 || j % 2 === 0))
          holes.push([-w.l / 2 + i * 3.7 + 1.4, -w.l / 2 + i * 3.7 + 2.25, 1 + j * fh + 0.5, 1 + j * fh + 1.5, cr]);
      }
  // back doors where there is room to open them
  const doors = [];
  if (fine && (w.rear || (!b.tris && w.face > 1)) && w.free > 1.5)
    for (let i = 0, u = lay(w.l, H); i < u.n; i++)
      if (h21(i + 7, s * 53) < 0.6) doors.push([-w.l / 2 + i * u.bw + 0.5, -w.l / 2 + i * u.bw + 1.35, 0, 2.02, h21(i, s * 91)]);
  // the way in for all who live above, where this back looks on open ground
  const at = rear && backdoor(b, w) ? -w.l / 2 + Math.floor((R.n - 1) / 2) * R.bw + 1.25 : null;
  if (at !== null) {
    for (let i = doors.length; i--;) if (Math.abs(doors[i][0] - at) < 3) doors.splice(i, 1);
    doors.push([at - WAY / 2, at + WAY / 2, FLOOR, FLOOR + 2.15, -1]);
  }
  // a wall of one storey has no other window for a kitchen with a door: a narrow one beside it
  if (rear && low)
    for (const h of holes) {
      const d = doors.find((d) => d[0] < h[1] && d[1] > h[0]);
      if (d && d[1] + 0.3 < h[1]) h[0] = d[1] + 0.25;
    }
  const open = [...doors, ...holes.filter((h) => !doors.some((d) => d[0] < h[1] && d[1] > h[0] && h[2] < 2.1))];
  if (rear) {
    const same = h11(s * 19.3 + 4) < 0.45;
    for (let i = 0; i < R.n; i++) {
      const x = -w.l / 2 + i * R.bw,
        mine = open.filter((h) => h[0] >= x - 0.01 && h[1] <= x + R.bw + 0.01),
        key = unitKey(s, w.l, w.face, i),
        c = mix(housePaint(same ? h11(s * 31.7 + 2) : rnd(key, 1)), [0.47, 0.45, 0.42], 0.22);
      (planks ? boards(m, b, dim(timber(same ? h11(s * 23) : rnd(key, 16)), 0.95), 17, 120) : plaster(m, b, c, 1.09)).pierced(
        x,
        x + R.bw,
        0,
        H + b.f.par,
        0,
        mine,
        fine ? 0.1 : 0,
      );
      // soot over the kitchen's fan, a clothes rail on two brackets
      if (fine && rnd(key, 50) < 0.5)
        m.ink([0.45, 0.46, 0.46], M.steel).pipe([[x + R.bw * 0.6, g - 0.9, 0], [x + R.bw * 0.6, g - 0.9, 0.22], [x + R.bw * 0.6, Math.min(g + 2, H), 0.22]], 0.09, 6); // prettier-ignore
      if (fine && w.free > 1.2 && rnd(key, 51) < 0.45 && g + 2.2 < H) {
        const k = g + fh * Math.floor(rnd(key, 52) * Math.max(1, Math.floor((H - g) / fh)));
        m.ink([0.5, 0.5, 0.48], M.steel).rod([x + 0.5, k + 0.95, 0], [x + 0.5, k + 0.95, 0.5], 0.012, 4).rod([x + R.bw * 0.56, k + 0.95, 0], [x + R.bw * 0.56, k + 0.95, 0.5], 0.012, 4); // prettier-ignore
        T.washing(m, x + 0.45, x + R.bw * 0.58, k + 0.97, 0.45, (q) => rnd(key, q + 53));
      }
    }
    for (const [x0, x1, y0, y1] of baths) m.ink([0.2, 0.22, 0.22], M.shutter, 9, 0, 0).wall(x0, x1, y0, y1, 0.014);
  } else if (!planks && kept(b) && h11(s * 61.7) < 0.4) {
    // a darker foot; a band of the wall itself, for what lies a finger's breadth before a wall flickers
    const c = mix(housePaint(h11(s * 47 + 1)), [0.47, 0.45, 0.42], 0.18);
    plaster(m, b, dim(c, 0.5), 0.85).pierced(-w.l / 2, w.l / 2, 0, 0.95, 0, open);
    party(m, b).pierced(-w.l / 2, w.l / 2, 0.95, H + b.f.par, 0, open);
    if (fine) m.reveals(open, 0, 0, 0.1);
  } else
    (planks ? boards(m, b, dim(timber(h11(s * 23)), 0.95), 17, 120) : party(m, b)).pierced(
      -w.l / 2,
      w.l / 2,
      0,
      H + b.f.par,
      0,
      open,
      fine ? 0.1 : 0,
    );
  if (planks && fine) {
    // the posts at the corners and between, and the beam under the upper floor
    const k = Math.max(1, Math.round(w.l / 3.4));
    boards(m, b, dim(timber(h11(s * 23)), 0.7), 17, 120);
    for (let i = 0; i <= k; i++) {
      const x = (i / k - 0.5) * (w.l - 0.14);
      if (!open.some((h) => h[0] < x + 0.12 && h[1] > x - 0.12)) m.box(x - 0.07, x + 0.07, 0, H, 0, 0.05, 'bud');
    }
    if (H > g + 1) m.box(-w.l / 2, w.l / 2, g - 0.09, g + 0.07, 0, 0.06, 'b');
  }
  for (const h of open) {
    if (h[4] === -1) continue;
    if (doors.includes(h)) {
      const c = pick(
        [
          [0.35, 0.36, 0.36],
          [0.2, 0.28, 0.24],
          [0.3, 0.2, 0.13],
        ],
        h[4],
      );
      door(m, h[0] + 0.045, h[1] - 0.045, h[3] - 0.045, -0.085, c, { r: h[4] });
      m.ink(dim(c, 0.8), M.wood, 9, 12, 40, 255);
      m.box(h[0], h[0] + 0.045, 0, h[3], -0.1, -0.045, 'b').box(h[1] - 0.045, h[1], 0, h[3], -0.1, -0.045, 'b');
      m.box(h[0] + 0.045, h[1] - 0.045, h[3] - 0.045, h[3], -0.1, -0.045, 'bu');
    } else {
      const z = fine ? -0.1 : 0.014;
      const [p, q, y, t] = [h[0] + 0.06, h[1] - 0.06, h[2] + 0.06, h[3] - 0.06];
      m.ink([0.42, 0.42, 0.4], M.plain)
        .wall(h[0], p, h[2], h[3], z)
        .wall(q, h[1], h[2], h[3], z)
        .wall(p, q, h[2], y, z)
        .wall(p, q, t, h[3], z);
      glass(m, h[4], 0, 2).wall(p, q, y, t, z, true);
      if (b.reg > 0 && !rear && !planks && h11(s * 83.1) < 0.6)
        concrete(m).box(h[0] - 0.12, h[1] + 0.12, h[3] + 0.06, h[3] + 0.14, 0, 0.42, 'b');
      if (fine && h[4] > 0.86) bars(m, h[0], h[1], h[2], h[3], -0.01, Math.floor(h[4] * 9999), false);
    }
  }
  if (rear && low && b.reg > 0 && at === null && w.free > 3.4 && H > 2.7) kitchens(m, b, w, R, H, fine);
  if (at !== null) entrance(m, b, w, at, detail);
  m.solid(-w.l / 2, w.l / 2, -0.12, 0, -b.drop - 0.4, H);
  if (w.free > 1.5 && w.l > 5 && at === null && h11(s * 5.3 + w.face) < 0.3) {
    const x = (h11(s * 6.1 + w.face) - 0.5) * (w.l - 4);
    T.creeper(m, x - 1.8, x + 1.8, Math.min(H - 0.5, 2.5 + 5 * h11(s * 8.3)), (n) => rnd(Math.floor(s * 1e6) + w.face, n));
  }
  if (told < 99)
    m.ink([0.55, 0.52, 0.48], M.sign, Math.floor(h11(s * 7) * WIDES), 0).wall(
      -w.l / 2 + 1,
      w.l / 2 - 1,
      told,
      told + wide,
      0.014,
      true,
    );
  for (let q = 0; q < 2; q++) {
    const p = q ? 0.035 : 0.055,
      u = (h11(s * 71 + q * 3.7) - 0.5) * w.l * 0.9,
      d = open.find((d) => u > d[0] - 0.1 && u < d[1] + 0.1), // beside a door or a window, not across it
      x = !d ? u : d[1] + 0.15 < w.l / 2 ? d[1] + 0.15 : d[0] - 0.15;
    m.ink(q ? [0.6, 0.59, 0.55] : [0.36, 0.47, 0.58], M.plain, 9, 90).rod(
      [x, 0.1, p + 0.015],
      [x, H - 0.5, p + 0.015],
      p,
      fine ? 6 : 4,
    );
  }
  if (fine && w.free > 1 && w.free < 9 && h11(s * 5.7) < 0.4) m.place(-w.l * 0.3, 0.45, 0, (m) => T.gas(m)); // prettier-ignore
  m.pop();
}
export default function shops(m, b, env, detail) {
  for (const w of b.walls) w.front ? front(m, b, w, env, detail) : side(m, b, w, detail);
  if (b.tris) return traced(m, b);
  m.push().at(b.x, b.y, b.z, b.yaw);
  roof(m, b, detail > 1);
  const s = b.s;
  gables(m, b, (m) => (b.k === 0 && b.st === S0.WOODROW ? boards(m, b, dim(timber(h11(s * 23)), 0.9), 17, 120) : party(m, b)));
  m.pop();
}
