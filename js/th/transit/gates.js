// Level crossings as shapes: planks between the rails, posts with the crossed boards, the keeper's hut, and what moves: booms and the masts
// with their red lamps. Built on the worker, runs in Node. Where they stand and when they close: crossing.js.
import { Shape } from './shape.js';
import { K } from './kinds.js';
const RED = 0xb3202a,
  WHITE = 0xece9e0,
  STEEL = 0x8d9294;
// a round-edged plate standing upright, its face towards +x
const plate = (S, y, z, r, colour, n = 14, x = 0.06) => {
  S.ink(K.paint, colour);
  const ring = Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    return [x, y + Math.sin(a) * r, z - Math.cos(a) * r];
  });
  S.face(ring);
  S.ink(K.gear, STEEL).face(ring.map((p) => [p[0] - 0.01, p[1], p[2]]).reverse());
};
// the crossed boards, white with red ends; towards +x
function cross(S, y, x = 0.08) {
  for (const t of [0.62, -0.62])
    S.put(x + (t > 0 ? 0.02 : 0), y, 0, Math.PI / 2, () => {
      const c = Math.cos(t),
        s = Math.sin(t),
        q = (u, v) => [u * c - v * s, u * s + v * c, 0],
        bar = (a, b, ink) => {
          S.ink(K.paint, ink);
          const f = [q(a, -0.085), q(b, -0.085), q(b, 0.085), q(a, 0.085)];
          S.face(f);
          S.face(f.map((p) => [p[0], p[1], -0.015]).reverse());
        };
      bar(-0.72, -0.5, RED);
      bar(-0.5, 0.5, WHITE);
      bar(0.5, 0.72, RED);
    });
}
const post = (S, h, r = 0.055) => {
  for (let y = 0, i = 0; y < h - 0.01; y += h / 6, i++)
    S.ink(K.paint, i & 1 ? WHITE : RED).rod([0, y, 0], [0, y + h / 6, 0], r, { n: 8, cap: i === 5 });
};
// a boom so long, lying along +x from its hinge at 0, 0; the weight behind it
const boom = (L, lod) => {
  const S = new Shape(),
    n = Math.round(L / 0.55);
  for (let i = 0; i < n; i++) {
    const a = 0.35 + ((L - 0.35) * i) / n,
      b = 0.35 + ((L - 0.35) * (i + 1)) / n,
      h = (x) => 0.075 - 0.035 * (x / L);
    S.ink(K.paint, i & 1 ? WHITE : RED);
    const q = [a, b].map((x) => [[x, -h(x), 0.03], [x, h(x), 0.03], [x, h(x), -0.03], [x, -h(x), -0.03]]); // prettier-ignore
    for (let k = 0; k < 4; k++) S.face([q[0][k], q[0][(k + 1) % 4], q[1][(k + 1) % 4], q[1][k]].reverse());
    if (i === n - 1) S.face([...q[1]].reverse());
  }
  S.ink(K.gear, 0x4b4f50).box(-0.75, -0.06, -0.05, 0.4, 0.06, 0.05);
  S.ink(K.gear, 0x2f3233).box(-1.0, -0.2, -0.12, -0.62, 0.16, 0.12);
  if (lod < 2)
    for (const x of [L * 0.5, L - 0.15])
      for (const z of [0.06, -0.06]) {
        S.ink(K.paint, 0x5a1014).box(x - 0.05, 0.05, z - 0.03, x + 0.05, 0.16, z + 0.03);
        glow(S, [x, 0.11, z * 1.7], 0xff2a18, 0.13, 7, 0);
      }
  return S;
};
// a lamp that is never lost in the distance; when: see lamp() in skin.js; phase 0..1
function glow(S, p, colour, r, when, phase) {
  S.ink(K.glow, colour, { seed: when, light: phase, more: Math.round(r * 50) });
  const a = S.at;
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.v(p, [0, 1, 0], s, t); // prettier-ignore
  S.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
}
// the mast at the side of the road: boards, two red lamps side by side, the bell on top, the box with the motor. Its face towards +x
const mast = (lod) => {
  const S = new Shape();
  post(S, 3.6);
  cross(S, 3.0);
  S.ink(K.gear, 0x1d1f20).box(0.02, 2.05, -0.5, 0.08, 2.35, 0.5);
  for (const [z, f] of [
    [-0.32, 0.5],
    [0.32, 1],
  ]) {
    plate(S, 2.2, z, 0.2, 0x151617, 16, 0.1);
    S.ink(K.lamp, 0xff2414, { light: f, seed: 7 });
    const ring = Array.from({ length: 12 }, (_, i) => [
      0.115,
      2.2 + 0.1 * Math.sin((i / 12) * 6.2832),
      z - 0.1 * Math.cos((i / 12) * 6.2832),
    ]);
    S.face(ring);
    if (lod < 2) {
      S.ink(K.gear, 0x151617); // the hood
      for (let i = 0; i < 6; i++) {
        const p = (k, x) => [x, 2.2 + 0.125 * Math.sin((k / 6) * Math.PI), z - 0.125 * Math.cos((k / 6) * Math.PI)];
        S.face([p(i, 0.1), p(i, 0.28), p(i + 1, 0.24), p(i + 1, 0.1)]);
      }
    }
    glow(S, [0.16, 2.2, z], 0xff2a18, 0.42, 7, f);
  }
  if (lod < 2) {
    S.ink(K.steel, 0xb9a15a);
    const ring = (y, r) =>
      Array.from({ length: 12 }, (_, i) => [r * Math.cos((i / 12) * 6.2832), y, -r * Math.sin((i / 12) * 6.2832)]);
    S.loft([ring(3.62, 0.16), ring(3.7, 0.15), ring(3.77, 0.09), ring(3.8, 0.01)]);
  }
  S.ink(K.paint, 0xc9ccc8).box(-0.3, 0, -0.26, 0.22, 1.12, 0.26, 'y');
  S.ink(K.gear, 0x6d7173).box(-0.33, 1.12, -0.29, 0.25, 1.17, 0.29, 'y');
  S.ink(K.concrete, 0x9b968a).box(-0.45, -0.5, -0.45, 0.4, 0.04, 0.45, 'y');
  return S;
};
// a signal of three lights on a mast with a ladder, its face towards +x: green above, then yellow, red below
const signal = (lod) => {
  const S = new Shape(),
    H = 4.6;
  S.ink(K.gear, 0xa9adac).rod([0, 0, 0], [0, H + 0.5, 0], 0.065, { n: lod ? 6 : 10, cap: true });
  S.ink(K.concrete, 0x9b968a).box(-0.35, -0.5, -0.35, 0.35, 0.12, 0.35, 'y');
  S.ink(K.paint, 0x141516).box(0.06, H - 0.72, -0.24, 0.16, H + 0.72, 0.24);
  for (const [y, colour, when] of [
    [H + 0.45, 0x2cff9a, 1],
    [H, 0xffb52a, 0],
    [H - 0.45, 0xff2414, 2],
  ]) {
    S.ink(K.lamp, colour, { light: 1, seed: when });
    S.face(
      Array.from({ length: 12 }, (_, i) => [0.165, y + 0.1 * Math.sin((i / 12) * 6.2832), -0.1 * Math.cos((i / 12) * 6.2832)]),
    );
    if (lod < 2) {
      S.ink(K.gear, 0x151617);
      const p = (k, x) => [x, y + 0.125 * Math.sin((k / 6) * Math.PI), -0.125 * Math.cos((k / 6) * Math.PI)];
      for (let i = 0; i < 6; i++) S.face([p(i, 0.15), p(i, 0.36), p(i + 1, 0.3), p(i + 1, 0.15)]);
    }
    glow(S, [0.24, y, 0], colour, 0.34, when, 1);
  }
  if (!lod) {
    // the ladder and its little platform
    S.ink(K.gear, 0x8d9294);
    for (const z of [-0.17, 0.17]) S.rod([-0.42, 0, z], [-0.3, H - 0.6, z], 0.016, { n: 5 });
    for (let y = 0.35; y < H - 0.7; y += 0.32)
      S.rod([-0.42 + (0.12 * y) / H, y, -0.17], [-0.42 + (0.12 * y) / H, y, 0.17], 0.011, { n: 4 });
    S.box(-0.52, H - 0.66, -0.3, -0.05, H - 0.62, 0.3);
    S.ink(K.paint, 0xc9ccc8).box(-0.8, 0.1, 0.55, -0.35, 1.15, 1.15, 'y');
  }
  return S;
};
// where the rails end: two old rails bent up out of the track, a beam across at the height of the buffers, a red lamp; trains come from -x. y = 0: rail top
const stopper = (lod) => {
  const S = new Shape(),
    n = lod ? 4 : 6;
  for (const z of [-0.54, 0.54]) {
    S.ink(K.rail, 0x5a3f30)
      .rod([-0.1, -0.05, z], [0.12, 1.28, z], 0.055, { n })
      .rod([2.1, -0.1, z], [0.12, 1.12, z], 0.055, { n });
    if (!lod) S.rod([-0.4, -0.02, z], [2.3, -0.02, z], 0.05, { n });
  }
  S.ink(K.wood, 0x7a5a3e).box(-0.22, 0.78, -1.15, 0.02, 1.2, 1.15);
  S.ink(K.paint, 0xb3261c).box(-0.245, 0.82, -1.1, -0.22, 1.16, 1.1);
  S.ink(K.paint, 0xe9e5da);
  for (const z of [-0.86, 0.86]) S.box(-0.26, 0.84, z - 0.17, -0.245, 1.14, z + 0.17);
  S.ink(K.gear, 0x2a2624).rod([0.05, 1.2, 0], [0.05, 1.5, 0], 0.025, { n: 5 });
  S.ink(K.lamp, 0xff2414, { light: 1, seed: 2 }).box(-0.03, 1.48, -0.08, 0.13, 1.68, 0.08);
  if (!lod) S.ink(K.concrete, 0x918b80).box(0.5, -0.5, -0.9, 2.2, 0.12, 0.9);
  glow(S, [-0.1, 1.58, 0], 0xff2414, 0.2, 2, 1);
  return S;
};
const kind = (make, half) => ({ make, half, walk: null });
export const GATES = {
  boom4: kind((l) => boom(4.2, l), 4),
  boom6: kind((l) => boom(6.2, l), 6),
  boom8: kind((l) => boom(8.4, l), 8),
  mast: kind(mast, 1),
  signal: kind(signal, 1),
  stopper: kind(stopper, 2),
};
export const BOOMS = [['boom4', 4.2], ['boom6', 6.2], ['boom8', 8.4]]; // prettier-ignore

/** from the middle, along the road: where the rails beside it begin and where the masts stand, clear of the trains also where it goes off aslant */
export function posts(turn, w, d) {
  const from = (d + 2) / Math.sin(turn) + (w / 2 + 0.95) * Math.abs(Math.cos(turn) / Math.sin(turn));
  return { from, stands: from + 3.4 };
}
/** what of a crossing stands still. The line runs along x, its rails are at y = 0; the road goes off at `turn` radians to its left.
 *  apart: of the tracks from the middle, w: of the asphalt, guarded: booms, rank 0 path .. 5 main road, foot: ground beside the track */
export function crossing({ turn, w, apart: d, rank, guarded, hut, foot }, words) {
  const { from, stands } = posts(turn, w, d),
    S = new Shape(),
    st = Math.sin(turn),
    cot = Math.cos(turn) / st,
    // where the edge of the road (-1, 1) cuts a line z metres to the right of the middle
    X = (z, e) => -z * cot + (e * (w / 2 + 0.25)) / st,
    slab = (z0, z1, y, ink) => {
      S.ink(...ink);
      S.face([[X(z1, -1), y, z1], [X(z1, 1), y, z1], [X(z0, 1), y, z0], [X(z0, -1), y, z0]], [[X(z1, -1), z1], [X(z1, 1), z1], [X(z0, 1), z0], [X(z0, -1), z0]]); // prettier-ignore
    },
    deck = rank >= 3 ? [K.tarmac, 0x3b3a38] : [K.boards, 0x6d5a45];
  for (const c of d > 0.5 ? [d, -d] : [0]) {
    slab(c - 0.46, c + 0.46, -0.008, deck);
    for (const m of [1, -1]) {
      const [a, b] = [c + m * 0.6, c + m * 1.5];
      slab(Math.min(a, b), Math.max(a, b), -0.008, deck);
    }
  }
  if (d > 2) slab(-d + 1.5, d - 1.5, -0.012, [K.tarmac, 0x44423f]);
  if (rank < 1) return S;
  // from the middle: u along the road, v to the left of who goes there
  const at = (u, v, y, yaw, f) =>
    S.put(u * Math.cos(turn) - v * Math.sin(turn), y, -u * Math.sin(turn) - v * Math.cos(turn), turn + yaw, f);
  for (const q of [1, -1]) {
    // who comes this way sees it on the left
    const side = q * (w / 2 + 0.95);
    if (!guarded)
      at(-q * (stands - 0.2), side, foot, q > 0 ? Math.PI : 0, () => {
        post(S, 2.9);
        cross(S, 2.55);
        plate(S, 1.72, 0, 0.36, WHITE, 8, 0.07);
        plate(S, 1.72, 0, 0.33, RED, 8, 0.075);
        const uv = words('หยุด', 'stop'),
          h = 0.5 / uv[4];
        S.ink(K.text, RED);
        S.face([[0.08, 1.72 - h / 2, 0.25], [0.08, 1.72 - h / 2, -0.25], [0.08, 1.72 + h / 2, -0.25], [0.08, 1.72 + h / 2, 0.25]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
      });
    // rails beside the road from the mast to the track, so that nobody walks round the end of the boom
    if (rank >= 2)
      for (const e of [1, -1])
        at(-q * (from + 1.45), e * (w / 2 + 0.95), foot, 0, () => {
          const l = 1.4;
          for (const x of [-l, 0, l]) S.ink(K.paint, x ? RED : WHITE).rod([x, -0.4, 0], [x, 1.0, 0], 0.05, { n: 6, cap: true });
          for (const y of [0.55, 0.95]) S.ink(K.paint, y > 0.8 ? WHITE : RED).rod([-l, y, 0], [l, y, 0], 0.035, { n: 6 });
        });
  }
  if (hut) {
    // the keeper's: whitewashed, a tin roof, a window to the line, a bench and a water jar beside the door
    at(-(stands + 1.4), -(w / 2 + 4.2), foot, 0, () => {
      S.stop(-1.2, 0, -1.2, 1.2, 2.5, 1.2);
      S.ink(K.concrete, 0x9b968a).box(-1.4, -0.6, -1.4, 1.4, 0.14, 1.4, 'y');
      S.ink(K.boards, [0xe3d7b4, 0xb9cdbf, 0xc9d3dc][hut % 3]);
      S.box(-1.2, 0.14, -1.2, 1.2, 1.0, 1.2, 'yY');
      for (const [x0, z0, x1, z1] of [[-1.2, -1.2, -0.95, 1.2], [0.95, -1.2, 1.2, 1.2], [-1.2, -1.2, 1.2, -1.12]]) S.box(x0, 1.0, z0, x1, 2.45, z1, 'yY'); // prettier-ignore
      S.ink(K.dark, 0x15181a).box(-0.95, 1.0, 1.12, 0.95, 2.1, 1.16, 'y');
      S.ink(K.boards, 0x7a4a2c).box(-1.22, 2.1, 1.1, 1.22, 2.45, 1.22, 'y');
      S.ink(K.boards, 0x6b4a34).box(-0.4, 0.14, -1.24, 0.4, 2.1, -1.2, 'y');
      S.ink(K.sheet, [0xa0604c, 0x7d8f84, 0x9aa0a0][hut % 3], { seed: hut & 63 });
      const a = [[-1.7, 2.75, 1.9], [1.7, 2.75, 1.9], [1.7, 2.45, -1.7], [-1.7, 2.45, -1.7]]; // prettier-ignore
      S.face(a, a.map((p) => [p[0], p[2]])); // prettier-ignore
      S.face(a.map((p) => [p[0], p[1] - 0.03, p[2]]).reverse());
      S.ink(K.lamp, 0xf4f8ff, { light: 0.6, seed: 3 }).box(-0.3, 2.36, 1.3, 0.3, 2.42, 1.38);
      S.ink(K.boards, 0x5e4a38).box(-1.9, 0.38, -0.5, -1.45, 0.44, 0.9);
      for (const z of [-0.4, 0.8]) S.box(-1.85, -0.2, z - 0.03, -1.5, 0.38, z + 0.03, 'yY');
      S.ink(K.paint, 0x6d3b26);
      const ring = (y, r) =>
        Array.from({ length: 12 }, (_, i) => [1.75 + r * Math.cos((i / 12) * 6.2832), y, -0.6 - r * Math.sin((i / 12) * 6.2832)]);
      S.loft([ring(-0.1, 0.24), ring(0.2, 0.36), ring(0.5, 0.36), ring(0.72, 0.24), ring(0.78, 0.27)]);
      S.pole(1.75, -0.6, 0.36, 0, 0.8);
    });
  }
  return S;
}
