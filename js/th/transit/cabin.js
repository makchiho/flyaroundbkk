// The airliner one sits in (journey.js): the body of planes.js with real windows, and behind them the cabin: three seats on either side of the aisle, lockers
// over them, blinds, here and there one half down. x forward, y up from the wheels, z to the right. Pure sums, runs in Node.
import { K } from './kinds.js';
import { airliner, JET } from './planes.js';
const { sqrt, abs, max, min, PI } = Math,
  { R, y: CY, line: LINE } = JET,
  INNER = 1.84,
  X0 = -8.275, // behind and in front of it stand the walls of the galleys
  X1 = 13.85,
  WALL0 = -8.05,
  WALL1 = 11.45,
  PANE = 0.533, // from window to window
  PITCH = 0.8;
export const FLOOR = 2.93;
const zAt = (r, y) => sqrt(max(0, r * r - (y - CY) ** 2)),
  DOOR = 12.16;
const ROWS = Array.from({ length: 23 }, (_, i) => 10.62 - i * PITCH),
  ACROSS = [1.5, 1.0, 0.5],
  // the middle of the nearest window, seen by somebody whose eyes are at x and who looks a little ahead
  pane = (x) => (Math.round((x + 0.12) / PANE - 0.5) + 0.5) * PANE,
  sees = (x, z) => {
    if (z < 1.4) return z > 0.8 ? 0.25 : 0.1;
    // the wing before one, with its whole back and the end that points up: that is the place
    return 0.55 + 0.35 * max(0, 1 - abs(x + 5.0) / 3.2) + 0.25 * max(0, 1 - abs(pane(x) - x - 0.12) / 0.27);
  };
export const SEATS = ROWS.flatMap((x) =>
  [1, -1].flatMap((s) => ACROSS.map((z) => ({ hip: [x, FLOOR + 0.5, s * z], f: 1, view: sees(x, z) }))),
);
const best = SEATS.reduce((a, b) => (b.view > a.view ? b : a)).hip[0];
export const WALK = [[WALL0 + 0.25, -0.2, WALL1 - 0.2, 0.2]];

// a sheet round the axis of the body between two heights, on both sides of it or over the roof: angles from straight up
function shell(S, x0, x1, a0, a1, r, n, out, ink) {
  S.ink(...ink);
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n,
      q = a0 + ((a1 - a0) * (i + 1)) / n,
      P = (x, a) => [x, CY + r * Math.cos(a), r * Math.sin(a)],
      N = (a) => [0, out * Math.cos(a), out * Math.sin(a)],
      f = [P(x0, p), P(x0, q), P(x1, q), P(x1, p)],
      m = [N(p), N(q), N(q), N(p)],
      s = [[x0, p * r], [x0, q * r], [x1, q * r], [x1, p * r]]; // prettier-ignore
    out > 0 ? S.face(f, s, m) : S.face(f.reverse(), s.reverse(), m.reverse());
  }
}
// the edge of a window with round corners, and the edge of the piece of wall round it, corner for corner
const rim = (M) => {
    const L = [];
    // closer together towards the corners, where it bends
    for (const side of [0, 1, 2, 3])
      for (let i = 0; i < M; i++) {
        const w = Math.sin((PI / 2) * (-1 + (2 * i) / M));
        L.push([[1, w], [-w, 1], [-1, -w], [w, -1]][side]); // prettier-ignore
      }
    return L.map(([u, v]) => {
      const k = (abs(u) ** 3.2 + abs(v) ** 3.2) ** (-1 / 3.2);
      return [u, v, u * k, v * k];
    });
  },
  ROUND = rim(12),
  ROUGH = rim(5);
const Y0 = LINE - 0.36,
  Y1 = LINE + 0.36;
function window_(S, cx, s, outer, inner, RIM) {
  const at = (r, x, y) => [x, y, s * zAt(r, y)],
    N = (r, y, o) => [0, (o * (y - CY)) / r, (o * s * zAt(r, y)) / r],
    lap = (r, a, b, o, ink) => {
      S.ink(...ink);
      RIM.forEach((p, i) => {
        const q = RIM[(i + 1) % RIM.length],
          big = ([u, v]) => [cx + (u * PANE) / 2, LINE + v * 0.36],
          small = ([, , u, v]) => [cx + u * a, LINE + v * b],
          c = [big(p), big(q), small(q), small(p)],
          f = c.map(([x, y]) => at(r, x, y)),
          n = c.map(([, y]) => N(r, y, o)),
          w = s * o > 0;
        w ? S.face(f, c, n) : S.face(f.reverse(), c.slice().reverse(), n.reverse());
      });
    };
  lap(R, 0.162, 0.228, 1, outer);
  lap(INNER, 0.186, 0.262, -1, inner);
  // from the one to the other, a little step half way
  const T = [[INNER, 0.186, 0.262, 0.85], [INNER + 0.012, 0.18, 0.254, 0.85], [INNER + 0.04, 0.174, 0.246, 0.8], [INNER + 0.045, 0.166, 0.234, 0.7], [R, 0.162, 0.228, 0.35]]; // prettier-ignore
  for (let k = 0; k + 1 < T.length; k++) {
    const [r0, a0, b0, l] = T[k],
      [r1, a1, b1] = T[k + 1];
    S.ink(K.hull, k === 2 ? 0xb9b8b4 : 0xe4e1da, { light: l });
    RIM.forEach((p, i) => {
      const q = RIM[(i + 1) % RIM.length],
        P = ([, , u, v], r, a, b) => at(r, cx + u * a, LINE + v * b),
        f = [P(p, r0, a0, b0), P(q, r0, a0, b0), P(q, r1, a1, b1), P(p, r1, a1, b1)],
        n = [p, q, q, p].map(([, , u, v]) => [-u / 1.4, -v / 1.4, 0]);
      s < 0 ? S.face(f, null, n) : S.face(f.reverse(), null, n.reverse());
    });
  }
  S.ink(K.pane, 0xffffff, { light: 0.9, more: 6, seed: Math.round(cx * 7) & 63 });
  const g = [[-0.18, -0.25], [0.18, -0.25], [0.18, 0.25], [-0.18, 0.25]].map(([u, v]) => at(INNER + 0.05, cx + u, LINE + v)); // prettier-ignore
  S.face(s > 0 ? g : g.reverse());
}
// the blind of a window, pulled down so far (0 .. 1)
function blind(S, cx, s, k) {
  const y1 = LINE + 0.266,
    y0 = y1 - 0.52 * k,
    r = INNER + 0.022,
    P = (x, y) => [x, y, s * zAt(r, y)],
    f = [P(cx - 0.187, y0), P(cx + 0.187, y0), P(cx + 0.187, y1), P(cx - 0.187, y1)];
  S.ink(K.hull, 0xd8d4ca, { light: 0.6 }).face(s < 0 ? f : f.reverse());
  S.ink(K.hull, 0xc2beb4, { light: 0.6 }).box(cx - 0.08, y0, s * (zAt(r, y0) - 0.012) - 0.006, cx + 0.08, y0 + 0.022, s * (zAt(r, y0) - 0.012) + 0.006); // prettier-ignore
}
function seat(S, x, s, i) {
  const Y = FLOOR,
    cloth = [K.curtain, i % 7 === 3 ? 0x2a4a5e : 0x24405a, { light: 0.75, seed: i }],
    grey = [K.hull, 0x4b4f55, { light: 0.7 }],
    zs = ACROSS.map((z) => s * z);
  for (const z of zs) {
    S.ink(...cloth).put(x + 0.2, Y + 0.46, z, 0, () => S.box(-0.44, -0.12, -0.215, 0.03, 0, 0.215).box(0.03, -0.1, -0.2, 0.055, -0.015, 0.2), 0.07); // prettier-ignore
    // the back: a shell behind, the cushion before it, a cloth over the head
    S.put(x - 0.235, Y + 0.42, z, 0, () => {
      S.ink(...cloth).box(-0.005, 0, -0.215, 0.085, 0.5, 0.215);
      S.box(0.0, 0.5, -0.195, 0.095, 0.745, 0.195);
      S.box(0.085, 0.06, -0.21, 0.11, 0.42, -0.15).box(0.085, 0.06, 0.15, 0.11, 0.42, 0.21);
      S.ink(K.hull, 0xd9d6cd, { light: 0.8 }).box(-0.012, 0.56, -0.15, 0.102, 0.756, 0.15, 'y');
      S.ink(...grey).box(-0.03, 0.02, -0.2, -0.004, 0.72, 0.2);
      // the little table, folded up, its catch, and what is in the pocket
      S.ink(K.hull, 0xaeb0b0, { light: 0.7 }).box(-0.05, 0.27, -0.185, -0.03, 0.52, 0.185);
      S.ink(K.hull, 0x6d7074, { light: 0.7 }).box(-0.058, 0.505, -0.02, -0.03, 0.54, 0.02);
      S.ink(K.curtain, 0x1d2c3b, { light: 0.7 }).box(-0.06, 0.03, -0.17, -0.03, 0.22, 0.17);
      S.ink(K.hull, 0xe9e4d6, { light: 0.75 }).box(-0.05, 0.12, -0.13, -0.036, 0.265, 0.02);
      S.ink(K.hull, i & 1 ? 0xd9573a : 0x2a3f66, { light: 0.75 }).box(-0.052, 0.12, -0.09, -0.049, 0.25, 0.0);
    }, 0.15); // prettier-ignore
  }
  // arms between them, legs, the rail they stand on
  for (const z of [1.755, 1.25, 0.75, 0.245]) {
    S.ink(...grey).put(x - 0.16, Y + 0.6, s * z, 0, () => S.box(0, 0, -0.024, 0.36, 0.045, 0.024), 0.02);
    S.box(x - 0.17, Y + 0.38, s * z - 0.012, x - 0.08, Y + 0.62, s * z + 0.012);
  }
  S.ink(K.steel, 0x9a9da0, { light: 0.6 });
  for (const z of [1.45, 0.55]) {
    S.rod([x - 0.2, Y, s * z], [x - 0.02, Y + 0.33, s * z], 0.018, { n: 6 });
    S.rod([x + 0.16, Y, s * z], [x + 0.06, Y + 0.33, s * z], 0.018, { n: 6 });
  }
  S.box(x - 0.1, Y + 0.31, min(s * 0.28, s * 1.72), x + 0.12, Y + 0.34, max(s * 0.28, s * 1.72));
}
export function cabin(lod, text) {
  const S = airliner(JET, 0, text, true),
    white = [K.hull, 0xffffff, { slot: 1 }],
    lining = [K.hull, 0xe6e2da, { light: 0.72 }],
    angle = (y) => Math.acos((y - CY) / R),
    turn = (y, r) => Math.acos(min(1, (y - CY) / r));
  // windows, and between the last one and the walls plain sheets
  const n0 = Math.ceil(WALL0 / PANE + 0.2),
    n1 = Math.floor(WALL1 / PANE - 0.2),
    a = n0 * PANE,
    b = n1 * PANE;
  for (const s of [1, -1])
    for (let n = n0; n < n1; n++) {
      const cx = (n + 0.5) * PANE;
      window_(S, cx, s, white, lining, abs(cx - best) < 2.2 ? ROUND : ROUGH);
      const k = (((n * 7 + (s > 0 ? 3 : 0)) % 11) + 11) % 11;
      if (abs(cx - best) > 1.3 && k < 3) blind(S, cx, s, [0.35, 1, 0.55][k]);
    }
  // the outside: over the roof, and round below
  shell(S, X0, X1, -angle(Y1), angle(Y1), R, 14, 1, white);
  shell(S, X0, X1, angle(Y0), 2 * PI - angle(Y0), R, 16, 1, white);
  for (const s of [1, -1])
    for (const [p, q] of [[X0, a], [b, X1]]) shell(S, p, q, s > 0 ? angle(Y1) : -angle(Y0), s > 0 ? angle(Y0) : -angle(Y1), R, 5, 1, white); // prettier-ignore
  // the lower half of the belly, clear of the floor
  S.ink(K.hull, 0xb9bec2);
  const ring = (x, r) => Array.from({ length: 13 }, (_, i) => {
      const w = PI * (1 + i / 12);
      return [x, CY - R * 0.62 + Math.sin(w) * r * 0.92, -Math.cos(w) * r];
    }); // prettier-ignore
  S.loft([ring(-5.5, 0.15), ring(-3.5, 1.5), ring(6.5, 1.5), ring(8.5, 0.15)], { closed: false, sharp: 0.3 });
  // ---- inside ----
  const wall = [K.hull, 0xddd8ce, { light: 0.72 }],
    rim = zAt(INNER, FLOOR);
  for (const s of [1, -1]) {
    const w0 = turn(LINE + 0.9, INNER),
      w1 = turn(Y1, INNER),
      w2 = turn(Y0, INNER),
      w3 = turn(FLOOR, INNER);
    shell(S, WALL0, WALL1, s > 0 ? w0 : -w1, s > 0 ? w1 : -w0, INNER, 4, -1, lining);
    shell(S, WALL0, WALL1, s > 0 ? w2 : -w3, s > 0 ? w3 : -w2, INNER, 4, -1, wall);
    for (const [p, q] of [[WALL0, a], [b, WALL1]]) shell(S, p, q, s > 0 ? w1 : -w2, s > 0 ? w2 : -w1, INNER, 4, -1, lining); // prettier-ignore
    // where the wall meets the floor: a band with slots for the air
    S.ink(K.slats, 0xb9b6ae, { light: 0.6 }).box(WALL0, FLOOR, s * (rim - 0.01) - 0.02, WALL1, FLOOR + 0.14, s * (rim - 0.01) + 0.02); // prettier-ignore
    // lockers: a round belly over the seats, their lids side by side, and what one can press under them
    const P = [[zAt(INNER, 4.62), 4.62], [1.36, 4.585], [1.12, 4.6], [0.98, 4.67], [0.9, 4.8], [0.875, 4.94], [0.9, 5.06], [0.8, 5.12]]; // prettier-ignore
    const lids = Array.from({ length: 19 }, (_, i) => WALL0 + ((WALL1 - WALL0) * i) / 18);
    lids.slice(1).forEach((x1, i) => {
      const x0 = lids[i],
        r = (x) => P.map(([z, y]) => [x, y, s * z]);
      S.ink(K.hull, 0xefece5, { light: 0.85 }).loft([r(x0 + 0.006), r(x1 - 0.006)], { closed: false, flip: s < 0, sharp: 0.5 });
      S.ink(K.hull, 0x8c8a85, { light: 0.6 }).box(x1 - 0.006, 4.6, s * 1.1 - 0.12, x1 + 0.006, 5.06, s * 1.1 + 0.18);
      S.ink(K.hull, 0x9fa1a2, { light: 0.8 }).box(
        (x0 + x1) / 2 - 0.07,
        4.685,
        s * 0.968 - 0.008,
        (x0 + x1) / 2 + 0.07,
        4.715,
        s * 0.968 + 0.008,
      );
    });
    for (const x of ROWS) {
      S.ink(K.hull, 0xcfccc4, { light: 0.85 }).box(x - 0.02, 4.565, s * 1.0 - 0.0, x + 0.42, 4.59, s * 1.36 + 0.0);
      for (const z of [1.08, 1.18, 1.28]) S.ink(K.gear, 0x3a3c3f, { light: 0.8 }).rod([x + 0.1, 4.57, s * z], [x + 0.1, 4.553, s * z], 0.026, { n: 8, cap: true }); // prettier-ignore
      // no smoking, belts on: two small signs that are always lit
      S.ink(K.lamp, 0xffd9a0, { light: 0.25, seed: 3 }).box(x + 0.24, 4.56, s * 1.05 - 0.02, x + 0.3, 4.566, s * 1.05 + 0.02);
      S.ink(K.lamp, 0xffb060, { light: 0.25, seed: 3 }).box(x + 0.24, 4.56, s * 1.15 - 0.02, x + 0.3, 4.566, s * 1.15 + 0.02);
    }
    // the light along the ceiling
    S.ink(K.lamp, 0xfff1dc, { light: 0.45 }).box(WALL0, 5.125, s * 0.76 - 0.05, WALL1, 5.135, s * 0.76 + 0.05);
  }
  const top = [[0.8, 5.13], [0.62, 5.2], [0.3, 5.235], [0, 5.24], [-0.3, 5.235], [-0.62, 5.2], [-0.8, 5.13]]; // prettier-ignore
  S.ink(K.hull, 0xf0ede6, { light: 0.9 }).loft([WALL0, WALL1].map((x) => top.map(([z, y]) => [x, y, z])), { closed: false, sharp: 0.3 }); // prettier-ignore
  // carpet, a runner in the aisle, small lights along it
  S.ink(K.curtain, 0x2b3542, { light: 0.7 }).face([[WALL0, FLOOR, rim], [WALL1, FLOOR, rim], [WALL1, FLOOR, -rim], [WALL0, FLOOR, -rim]]); // prettier-ignore
  S.ink(K.curtain, 0x3a4654, { light: 0.7 }).box(WALL0, FLOOR, -0.21, WALL1, FLOOR + 0.004, 0.21, 'yxX');
  for (let i = 0; i < 24; i++) for (const s of [1, -1]) S.ink(K.lamp, 0xf4ffd8, { light: 0.12, seed: 3 }).box(WALL0 + 0.4 + i * 0.8, FLOOR + 0.004, s * 0.222 - 0.008, WALL0 + 0.52 + i * 0.8, FLOOR + 0.01, s * 0.222 + 0.008); // prettier-ignore
  ROWS.forEach((x, i) => (seat(S, x, 1, i), seat(S, x, -1, i + 3)));
  // the walls at both ends, with a curtain where one goes through
  for (const [x, d] of [
    [WALL1, -1],
    [WALL0, 1],
  ]) {
    for (const s of [1, -1]) {
      const L = [
        [0.3, FLOOR],
        [rim, FLOOR],
      ];
      for (let i = 1; i <= 8; i++) {
        const w = turn(FLOOR, INNER) * (1 - i / 9);
        L.push([INNER * Math.sin(w), CY + INNER * Math.cos(w)]);
      }
      const q = L.filter(([z]) => z > 0.3).concat([[0.3, CY + zAt(INNER, CY + 0.3)]]),
        f = [[x, FLOOR, s * 0.3], ...q.map(([z, y]) => [x, y, s * z])];
      S.ink(K.hull, 0xe9e5dc, { light: 0.75 }).face(s * d > 0 ? f.reverse() : f, null, [d, 0, 0]);
    }
    S.ink(K.hull, 0xe9e5dc, { light: 0.75 }).box(x - 0.01, 4.95, -0.31, x + 0.01, 5.3, 0.31);
    const c = [[x + d * 0.03, FLOOR + 0.05, 0.31], [x + d * 0.03, FLOOR + 0.05, -0.31], [x + d * 0.03, 4.96, -0.31], [x + d * 0.03, 4.96, 0.31]]; // prettier-ignore
    S.ink(K.curtain, 0xffffff, { slot: 4, light: 0.7 }).face(d < 0 ? c.reverse() : c, [[0, 0], [0.62, 0], [0.62, 2], [0, 2]]); // prettier-ignore
  }
  S.seats = SEATS;
  S.half = 19;
  return S;
}
export const CABIN = {
  cabin: { make: cabin, half: 11, side: 1.9, floor: FLOOR, seats: SEATS, walk: WALK, doors: null, door: [DOOR, 1.8], peep: 0.09 },
};
