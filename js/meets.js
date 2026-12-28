// Where the roads of a tile meet those of the tiles next door. A road belongs to one tile as a whole and may end hundreds of metres inside the next
// one, at a junction only that one knows. Both lay their roads for themselves (js/roadbed.js), so both must hold such a place at the same height, or
// there is a step across the road, up to six metres of it. Everything here is told from the two maps as they are, so that both find the same.
//   meets(T, tx, ty, around)   T: the table of tile tx, ty; around: [[u, v, table], ...] of those next door, -1..1
//   -> { knots: [[east, north, bridge, rise, touch, ramps]], guests: [line, ...] }
//      knots   bridge: 1 if one of them is a bridge that ends there, then the place lies as high as that; rise: what the bridge has of its own there
//              touch: 1 if a road ends there beside another one, not at one of its ends
//              ramps: [[east, north, metres], ...] ends of bridges from which a road leads down to there, and how far that is
//      guests  bridges next door that go on from one of this tile, as far as they go: a bridge is one straight line from bank to bank
import { BRIDGE, TUNNEL } from './roadbed.js';
import { CITY } from './city.js';
const S = 1250,
  Q = 8, // metres, of the squares in which ends are looked up
  SAME = 0.4, // ends this close are one junction, as in js/roadbed.js
  RAMP = 30, // metres in which a road comes down from a bridge
  BESIDE = 3; // and this close to another road they belong to it
const { x: GX, y: GY } = CITY.grid;
const known = new WeakMap(); // table -> its lines: { x0, .. y1, rows: [first number in rx, how many, cell, class, flags, first in rh or -1] }
function read(T) {
  let t = known.get(T);
  if (t) return t;
  const rows = [];
  let ri = 0,
    rv = 0,
    rh = 0,
    x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let k = 0; k < 16; k++) {
    const mx = ((k % 4) + 0.5) * S,
      my = ((k >> 2) + 0.5) * S;
    for (let i = 0; i < T.c[k][5]; i++, ri++) {
      const n = T.rn[ri],
        f = T.rf[ri];
      if (n > 1 && !(f & TUNNEL) && T.rc[ri] < 8) {
        rows.push([rv, n, k, T.rc[ri], f, f & 4 ? rh : -1]);
        for (let j = rv; j < rv + n; j++) {
          const x = mx + T.rx[j] / 10,
            y = my + T.ry[j] / 10;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      rv += n;
      if (f & 4) rh += n;
    }
  }
  known.set(T, (t = { T, rows, x0, x1, y0, y1 }));
  return t;
}
export function meets(T, tx, ty, around) {
  const own = { ...read(T), dx: 0, dy: 0 }, // dx, dy: metres from the corner of this tile
    all = [own, ...around.filter(([u, v, t]) => t && (u || v)).map(([u, v, t]) => ({ ...read(t), dx: u * 5000, dy: v * 5000 }))],
    X = (t, [, , k], j) => t.dx + ((k % 4) + 0.5) * S + t.T.rx[j] / 10,
    Y = (t, [, , k], j) => t.dy + ((k >> 2) + 0.5) * S + t.T.ry[j] / 10,
    knots = new Map(),
    guests = [],
    // the ends in a square of ground, of a tile: square -> [x, y, row, tile, number of the point]
    ends = (t, a, b, c, d, out = new Map()) => {
      for (const r of t.rows)
        for (const j of [r[0], r[0] + r[1] - 1]) {
          const x = X(t, r, j),
            y = Y(t, r, j);
          if (x < a || x > c || y < b || y > d) continue;
          const k = Math.floor(x / Q) * 8192 + Math.floor(y / Q);
          (out.get(k) || out.set(k, []).get(k)).push([x, y, r, t, j]);
        }
      return out;
    },
    at = (E, x, y, r) => {
      const L = [];
      for (let i = Math.floor((x - r) / Q); i <= Math.floor((x + r) / Q); i++)
        for (let j = Math.floor((y - r) / Q); j <= Math.floor((y + r) / Q); j++)
          for (const e of E.get(i * 8192 + j) || []) if ((e[0] - x) ** 2 + (e[1] - y) ** 2 < r * r) L.push(e);
      return L;
    },
    rise = ([, , r, t, j]) => (r[5] < 0 ? 0 : t.T.rh[r[5] + j - r[0]] / 4),
    knot = (x, y, L, touch) => {
      const k = Math.round(x * 2) + '_' + Math.round(y * 2),
        was = knots.get(k),
        over = L.filter((e) => e[2][4] & BRIDGE);
      if (was) return void (was[4] ||= touch);
      knots.set(k, [
        GX + tx * 5000 + x,
        GY + ty * 5000 + y,
        over.length ? 1 : 0,
        over.reduce((h, e) => Math.max(h, rise(e)), 0),
        touch,
        [],
      ]);
    };
  const whole = all.map(() => null), // all ends of a tile, only made for a bridge that goes on
    on = [];
  for (let n = 1; n < all.length; n++) {
    const t = all[n],
      // only where the two reach into each other
      a = Math.max(own.x0, t.x0 + t.dx) - BESIDE,
      b = Math.max(own.y0, t.y0 + t.dy) - BESIDE,
      c = Math.min(own.x1, t.x1 + t.dx) + BESIDE,
      d = Math.min(own.y1, t.y1 + t.dy) + BESIDE;
    if (a > c || b > d) continue;
    const mine = ends(own, a - RAMP, b - RAMP, c + RAMP, d + RAMP),
      theirs = ends(t, a - RAMP, b - RAMP, c + RAMP, d + RAMP);
    for (const L of mine.values())
      for (const e of L) {
        const to = at(theirs, e[0], e[1], SAME);
        if (!to.length) continue;
        const here = [...at(mine, e[0], e[1], SAME), ...to],
          plain = (q) => q[2][4] & BRIDGE && q[2][5] < 0;
        if (here.length === 2 && here.every(plain)) on.push(to[0]);
        else knot(e[0], e[1], here, 0);
      }
    // ends beside a road of the other tile. Paths come up to a road as they like, and nothing leads on to the middle of a bridge
    for (const [E, s] of [
      [mine, t],
      [theirs, own],
    ])
      for (const r of s.rows) {
        if (r[3] >= 6 || r[4] & (BRIDGE | 4)) continue;
        for (let j = r[0] + 1; j < r[0] + r[1]; j++) {
          const x0 = X(s, r, j - 1),
            y0 = Y(s, r, j - 1),
            dx = X(s, r, j) - x0,
            dy = Y(s, r, j) - y0;
          if (Math.max(x0, x0 + dx) < a || Math.min(x0, x0 + dx) > c || Math.max(y0, y0 + dy) < b || Math.min(y0, y0 + dy) > d)
            continue;
          const l = Math.hypot(dx, dy),
            m = Math.ceil(l / Q) || 1;
          for (let q = 0; q <= m; q++)
            for (const e of at(E, x0 + (dx * q) / m, y0 + (dy * q) / m, Q)) {
              if (e[2][3] >= 6 || e[2][4] & (BRIDGE | 4)) continue;
              const w = Math.max(0, Math.min(1, ((e[0] - x0) * dx + (e[1] - y0) * dy) / (l * l || 1)));
              if (Math.hypot(x0 + dx * w - e[0], y0 + dy * w - e[1]) < BESIDE) knot(e[0], e[1], [], 1);
            }
        }
      }
    // down from the bridges
    for (const E of [mine, theirs])
      for (const L of E.values())
        for (const [x, y, r, s, j] of L) {
          if (r[4] & (BRIDGE | 4) || r[3] >= 6) continue;
          if (![mine, theirs].some((M) => at(M, x, y, SAME).some((e) => e[2][4] & BRIDGE && e[2][5] < 0))) continue;
          const step = j === r[0] ? 1 : -1;
          for (let q = j, way = 0; way < RAMP && q + step >= r[0] && q + step < r[0] + r[1]; q += step) {
            const x0 = X(s, r, q),
              y0 = Y(s, r, q),
              dx = X(s, r, q + step) - x0,
              dy = Y(s, r, q + step) - y0,
              l = Math.hypot(dx, dy);
            for (const o of knots.values()) {
              const ex = o[0] - GX - tx * 5000 - x0,
                ey = o[1] - GY - ty * 5000 - y0,
                w = Math.max(0, Math.min(1, (ex * dx + ey * dy) / (l * l || 1)));
              if (Math.hypot(dx * w - ex, dy * w - ey) < BESIDE) o[5].push([GX + tx * 5000 + x, GY + ty * 5000 + y, way + l * w]);
            }
            way += l;
          }
        }
  }
  // from piece to piece, as long as nothing but the bridge goes on
  const taken = new Set();
  for (let e = on.pop(); e; e = on.pop()) {
    const [, , r, t] = e;
    if (t === own || taken.has(r)) continue;
    taken.add(r);
    const [v, n, k, c, f] = r;
    guests.push({
      x: Float32Array.from({ length: n }, (_, i) => t.T.rx[v + i] / 10),
      y: Float32Array.from({ length: n }, (_, i) => t.T.ry[v + i] / 10),
      h: null,
      c,
      f,
      ox: GX + tx * 5000 + t.dx + ((k % 4) + 0.5) * S,
      oy: GY + ty * 5000 + t.dy + ((k >> 2) + 0.5) * S,
    });
    for (const j of [v, v + n - 1]) {
      const x = X(t, r, j),
        y = Y(t, r, j),
        here = all.flatMap((s, i) =>
          x < s.x0 + s.dx - 1 || x > s.x1 + s.dx + 1 || y < s.y0 + s.dy - 1 || y > s.y1 + s.dy + 1
            ? []
            : at((whole[i] ??= ends(s, -1e9, -1e9, 1e9, 1e9)), x, y, SAME),
        );
      if (here.length === 2 && here.every((q) => q[2][4] & BRIDGE && q[2][5] < 0)) on.push(...here.filter((q) => q[2] !== r));
    }
  }
  return { knots: [...knots.values()], guests };
}
