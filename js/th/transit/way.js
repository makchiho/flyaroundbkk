// The permanent way: ballast, sleepers, rails, bank, bridges and viaducts of one stretch of a line, as a Shape around the middle of the
// stretch. Pure sums, runs in Node.
//   stretch(line, a, b, top, ground) -> { shape, E, N, h, ties: [E, N, h, heading, ...] }
//     top(s): height of the rails above the sea; ground(s, left): of the land so many metres to the left of the line
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { bored } from './grade.js';
import { furnish, timbers, shared } from './points.js';
export const TIE = 0.62; // metres from sleeper to sleeper
const RAIL = 0.535; // from the middle of a track to that of a rail, metre gauge
/** the deck where a train stands on the water: how far one can walk to either side of the middle */
export const WALK = 4.1;
export const halted = (line, s) => !!line.hand?.halt && s > line.hand.halt[0] && s < line.hand.halt[1];
const DECK = 3.4; // from this height above the ground a line runs on a viaduct and not on a bank
const P = [0, 0, 0, 0, 0];

/** does it run there on a viaduct that is built with the city, see `slab` in lines.js? */
export const slabbed = (line, s) => !!line.hand?.slab && s < line.hand.slab.at(-1)[0] && line.raised(s) > 1;
/** where that ends */
export const slabEnd = (line) => {
  if (!line.hand?.slab) return 1e9;
  if (line.slabEnd) return line.slabEnd;
  let s = line.hand.slab.at(-1)[0];
  while (s > 0 && !slabbed(line, s)) s--;
  return (line.slabEnd = s);
};
const within = (L, s) => {
  for (let i = 0; i < L.length; i++) if (s > L[i][0] && s < L[i][1]) return true;
  return false;
};
// what carries the line there: 'bank', 'bridge' (steel, over water or a road), 'trestle' (timber), 'deck' (concrete), 'tunnel'
export function carried(line, s) {
  if (slabbed(line, s)) return 'deck';
  if (line.tunnel && within(line.tunnel, s)) return 'tunnel';
  if (line.trestles && within(line.trestles, s)) return 'trestle';
  if (line.raised(s) > DECK) return 'deck';
  for (let i = 0; i < line.bridge.length; i++) {
    const q = line.bridge[i],
      long = q[1] - q[0];
    if (q[2] > 0 && s > q[0] && s < q[1] && long > 9) return long > 700 ? 'deck' : 'bridge';
  }
  return 'bank';
}
// where others have built what carries the rails
export const theirs = (line, s) => {
  const { bare = 1e9, rails: r } = line.hand || {};
  return s >= bare - 0.1 || (!!r && s > r[0] - 0.1 && s < r[1] + 0.1);
};
const spanOf = (line, s) => line.bridge.find(([a, b, l]) => l > 0 && s > a && s < b);

export function stretch(line, a, b, top, ground, streams = []) {
  const c = line.course,
    mid = (a + b) / 2;
  c.at(mid, P);
  const E0 = P[0],
    N0 = P[1],
    h0 = top(mid),
    S = new Shape(),
    ties = [];
  // where s, metres to the left of the line and metres above the rails come to lie
  const Q = [0, 0, 0, 0, 0],
    at = (s, left, up) => {
      c.at(s, Q);
      return [Q[0] - Q[3] * left - E0, top(s) + up - h0, -(Q[1] + Q[2] * left - N0)];
    };
  // stops: finer where the line bends or the tracks part
  const cuts = [a],
    borders = [line.hand?.bare ?? 1e9, ...(line.hand?.rails || []), ...(line.hand?.halt || []), slabEnd(line)];
  while (cuts[cuts.length - 1] < b - 0.01) {
    const s = cuts[cuts.length - 1],
      R = Math.abs(c.bend(s + 5)),
      parting = Math.abs(line.apart(s + 10) - line.apart(s)) > 0.01;
    let e = Math.min(b, s + (R < 600 ? 7 : R < 2500 || parting ? 10 : 20));
    for (const [p, q, l] of line.bridge) if (l > 0) for (const x of [p, q]) if (x > s + 0.3 && x < e) e = x;
    for (const x of borders) if (x > s + 0.3 && x < e) e = x;
    cuts.push(e);
  }
  for (let i = 0; i + 1 < cuts.length; i++) {
    if (slabbed(line, (cuts[i] + cuts[i + 1]) / 2)) continue; // iron.js
    const s0 = cuts[i],
      s1 = cuts[i + 1],
      how = carried(line, (s0 + s1) / 2),
      d0 = line.apart(s0),
      d1 = line.apart(s1),
      tracks = d0 > 0 || d1 > 0 ? [1, -1] : [0];
    // a strip between two profiles of points [left, up], one at either end
    const strip = (A, B, w = 0) => {
      const L = at(s0, A[0], A[1]),
        R = at(s0, B[0], B[1]),
        L1 = at(s1, A[2] ?? A[0], A[1]),
        R1 = at(s1, B[2] ?? B[0], B[1]);
      S.face([R, R1, L1, L], [[s0, w ? w : B[0]], [s1, w ? w : B[2] ?? B[0]], [s1, w ? -w : A[2] ?? A[0]], [s0, w ? -w : A[0]]]); // prettier-ignore
    };
    if (how === 'tunnel' && bored(line).some(([p, q]) => s1 > p && s0 < q)) {
      // the lining, from the right foot over the crown to the left
      const ring = [[-2.35, -0.7], [-2.5, 0.6], [-2.5, 2.6]]; // prettier-ignore
      for (let k = 1; k < 8; k++) ring.push([-2.5 * Math.cos((k / 8) * Math.PI), 2.6 + 2.6 * Math.sin((k / 8) * Math.PI)]);
      ring.push([2.5, 2.6], [2.5, 0.6], [2.35, -0.7]);
      S.ink(K.concrete, 0x3b3733, { light: 1 });
      for (let k = 0; k + 1 < ring.length; k++) strip(ring[k], ring[k + 1]);
    }
    if (theirs(line, (s0 + s1) / 2)) {
      // somebody else has laid the ground flush with the rails, or built the bridge
    } else if (how === 'bank' || how === 'tunnel') {
      const p = (o, up) => [
        [d0 + o, up, d1 + o],
        [-d0 - o, up, -d1 - o],
      ];
      const T = p(1.45, -0.19),
        F = p(2.15, -0.62),
        G = p(2.95, -0.9); // under the soil, which ends the strip in a natural line
      S.ink(K.ballast, 0x837a6e);
      strip(T[0], T[1]);
      strip(F[0], T[0]);
      strip(T[1], F[1]);
      S.ink(K.earth, 0x8a7a55);
      strip(G[0], F[0]);
      strip(F[1], G[1]);
      // Down to the land on each side, wherever that is. The land makes a bank of its own (js/cut.js: a metre down for 1.5 out, steeper on a
      // hillside): this one goes down behind it, or it would hang in the air over a slope
      const foot = (side) => {
        const o = (d) => side * (d + 2.95),
          low = [s0, s1].map((s, k) => {
            const drop = top(s) - 0.9 - ground(s, o(k ? d1 : d0));
            return Math.max(0.5, Math.min(12, drop + 0.5));
          }),
          A = at(s0, o(d0), -0.9),
          A1 = at(s1, o(d1), -0.9),
          B = at(s0, o(d0) + side * low[0] * 0.25, -0.9 - low[0]),
          B1 = at(s1, o(d1) + side * low[1] * 0.25, -0.9 - low[1]),
          q = side > 0 ? [B, A, A1, B1] : [A, B, B1, A1],
          uv = (s, v) => [s, side * (3 + v)];
        S.face(q, side > 0 ? [uv(s0, low[0] * 1.05), uv(s0, 0), uv(s1, 0), uv(s1, low[1] * 1.05)] : [uv(s0, 0), uv(s0, low[0] * 1.05), uv(s1, low[1] * 1.05), uv(s1, 0)]); // prettier-ignore
      };
      foot(1);
      foot(-1);
      for (const k of tracks) {
        S.ink(K.ties, 0x837a6e, { seed: k + 1 });
        strip([k * d0 + 1.12, -0.178, k * d1 + 1.12], [k * d0 - 1.12, -0.178, k * d1 - 1.12], 1.12);
      }
    } else if (how === 'deck') {
      // concrete box on single columns, ballast in a trough between low walls
      const o = 2.35,
        p = (x, up) => [
          [d0 + x, up, d1 + x],
          [-d0 - x, up, -d1 - x],
        ];
      S.ink(K.ballast, 0x837a6e);
      const T = p(o, -0.19);
      strip(T[0], T[1]);
      for (const k of tracks) {
        S.ink(K.ties, 0x837a6e, { seed: k + 1 });
        strip([k * d0 + 1.12, -0.178, k * d1 + 1.12], [k * d0 - 1.12, -0.178, k * d1 - 1.12], 1.12);
      }
      S.ink(K.concrete, 0xa9a59b);
      const wall = p(o, 0.55),
        out = p(o + 0.18, 0.55),
        low = p(o + 0.18, -0.75),
        soff = p(1.5, -1.0),
        web = p(1.2, -2.3);
      if (halted(line, (s0 + s1) / 2)) {
        // a walk on either side instead of the low wall, level with the ballast
        const lip = p(WALK, -0.12),
          edge = p(WALK, -0.4),
          root = p(o + 0.18, -0.95),
          kerb = p(o, -0.12);
        S.ink(K.paving, 0xb4aea2);
        (strip(lip[0], kerb[0]), strip(kerb[1], lip[1]));
        S.ink(K.concrete, 0xa9a59b);
        (strip(kerb[0], T[0]), strip(edge[0], lip[0]), strip(root[0], edge[0]), strip(soff[0], root[0]));
        (strip(T[1], kerb[1]), strip(lip[1], edge[1]), strip(edge[1], root[1]), strip(root[1], soff[1]));
      } else {
        (strip(wall[0], T[0]), strip(out[0], wall[0]), strip(low[0], out[0]), strip(soff[0], low[0]));
        (strip(T[1], wall[1]), strip(wall[1], out[1]), strip(out[1], low[1]), strip(low[1], soff[1]));
      }
      (strip(web[0], soff[0]), strip(soff[1], web[1]));
      strip(web[1], web[0]);
    }
    for (const k of tracks) rails(S, at, s0, s1, k * d0, k * d1);
    if (how === 'bridge' && !theirs(line, (s0 + s1) / 2) && spanOf(line, (s0 + s1) / 2)) {
      // timber walk between and beside the rails
      S.ink(K.mesh, 0x5d5a55, { more: 7 });
      for (const k of tracks) strip([k * d0 + 1.75, -0.15, k * d1 + 1.75], [k * d0 + 0.75, -0.15, k * d1 + 0.75]);
    }
  }
  for (let s = Math.ceil(a / TIE) * TIE; s < b; s += TIE) {
    if (theirs(line, s) || slabbed(line, s)) continue;
    const d = line.apart(s);
    c.at(s, Q);
    for (const k of d > 0 ? (d < 1.05 ? [0] : [1, -1]) : [0]) {
      const left = k * d;
      if (shared(line, s, left)) continue;
      const long = d > 0 && d < 1.05 ? 1 + d : 1; // under points the sleepers reach beneath both tracks
      ties.push(Q[0] - Q[3] * left, Q[1] + Q[2] * left, top(s), Math.atan2(Q[3], Q[2]), long);
    }
  }
  timbers(line, a, b, TIE, (p, left, long, s) =>
    ties.push(p[0] - p[3] * left, p[1] + p[2] * left, top(s) + 0.006, Math.atan2(p[3], p[2]), long),
  );
  furnish(S, line, a, b, at);
  columns(line, a, b, top, ground, S, at, streams);
  // the water in the hollow under a bridge (streams() of index.js): the ground rises out of it on all sides
  for (const { s, half, h } of streams)
    if (s >= a && s < b) {
      const y = h - top(s),
        w = half + 2,
        q = [[s - w, -13], [s + w, -13], [s + w, 13], [s - w, 13]].map(([u, o]) => at(u, o, y + top(s) - top(u))); // prettier-ignore
      S.ink(K.paint, 0x383a2b);
      S.face([q[0], q[1], q[2], q[3]]);
    }
  return { shape: S, E: E0, N: N0, h: h0, ties };
}
function rails(S, at, s0, s1, d0, d1) {
  for (const r of [RAIL, -RAIL]) {
    const q = (o, up) => [at(s0, d0 + r + o, up), at(s1, d1 + r + o, up)],
      [a, a1] = q(0.035, 0),
      [b, b1] = q(-0.035, 0),
      [c, c1] = q(0.035, -0.045),
      [d, d1_] = q(-0.035, -0.045),
      [e, e1] = q(0.012, -0.05),
      [f, f1] = q(-0.012, -0.05),
      [g, g1] = q(0.065, -0.165),
      [h, h1] = q(-0.065, -0.165);
    S.ink(K.rail, 0xa8a49c, { more: 1 }).face([b, b1, a1, a], [[s0, 0], [s1, 0], [s1, 1], [s0, 1]]); // prettier-ignore
    S.ink(K.rail, 0x4d3527);
    S.face([a, a1, c1, c]).face([d, d1_, b1, b]);
    S.face([e, e1, g1, g]).face([h, h1, f1, f]);
  }
}
// what stands under bridges and viaducts, and the steel above
function columns(line, a, b, top, ground, S, at, streams = []) {
  const c = line.course,
    Q = [0, 0, 0, 0, 0],
    low = (s, left = 0) => ground(s, left) - top(s),
    // built in the direction of the line at s, x along it, y from the rails, z to the right
    here = (s, f) => {
      const p = at(s, 0, 0);
      c.at(s, Q);
      S.put(p[0], p[1], p[2], Math.atan2(Q[3], Q[2]), f);
    };
  for (const [p, q, l] of line.bridge) {
    if (!(l > 0) || q - p <= 9 || q < a || p > b) continue;
    if (carried(line, (p + q) / 2) !== 'bridge' || theirs(line, (p + q) / 2)) continue;
    const L = q - p,
      arched = line.arched && p < line.arched[1] && q > line.arched[0],
      n = Math.max(1, Math.round(L / (arched ? 24 : L > 60 ? 42 : 22))),
      w = L / n,
      truss = w > 26 || arched;
    for (let i = 0; i <= n; i++) {
      const s = p + i * w;
      if (s < a || s >= b) continue;
      const d = line.apart(s),
        g = Math.min(streams.some((w) => w.s > p && w.s < q) ? -5.2 : -2.4, low(s) - 1.5),
        end = i === 0 || i === n;
      here(s, () => {
        const h = d + (truss ? 2.6 : 1.7),
          t = truss ? -1.25 : -1.35;
        S.ink(K.concrete, 0x9b968a);
        S.loft([[g, 0.95], [t - 0.7, 0.7], [t - 0.7, 0.95], [t, 0.95]].map(([y, x]) => [[x, y, h], [x, y, -h], [-x, y, -h], [-x, y, h]]), { sharp: 0.99, flip: false }); // prettier-ignore
        S.face([[-0.95, t, h], [0.95, t, h], [0.95, t, -h], [-0.95, t, -h]]); // prettier-ignore
        if (end) S.box(-0.9, g, -h - 0.8, 0.9, -0.7, h + 0.8, 'y');
      });
    }
    for (let i = 0; i < n; i++) {
      const s = p + (i + 0.5) * w;
      if (s < a || s >= b) continue;
      const d = line.apart(s);
      here(s, () =>
        truss
          ? trussSpan(S, w - 0.5, d + 2.45, arched ? { high: 4.7, curved: i === n >> 1 ? 0 : 1.5, colour: 0x2b2d2e } : {})
          : girders(S, w - 0.3, d),
      );
    }
  }
  for (const [p, q] of bored(line)) {
    if (p >= a && p < b) here(p, () => mouth(S));
    lid(S, line, p, 1, a, b, top, ground, at);
    lid(S, line, q, -1, a, b, top, ground, at);
    if (q >= a && q < b) here(q, () => S.put(0, 0, 0, Math.PI, () => mouth(S)));
  }
  for (const [p, q] of line.trestles || []) {
    for (let s = Math.ceil(Math.max(a, p) / 4.5) * 4.5; s < Math.min(b, q); s += 4.5)
      here(s, () => bent(S, low(s, 3), low(s, -3)));
  }
  // the rail along the walk of a halt on the water, in lengths of four metres, and across its ends
  if (line.hand?.halt) {
    const [p, q] = line.hand.halt,
      W = WALK - 0.12;
    for (let s = p + 2; s < q; s += 4) {
      if (s < a || s >= b) continue;
      here(s, () => {
        for (const m of [1, -1]) {
          S.ink(K.gear, 0xd8dcda);
          for (const x of [-2, 0]) S.box(x - 0.03, -0.12, m * W - 0.03, x + 0.03, 0.98, m * W + 0.03);
          for (const y of [0.98, 0.62, 0.28]) S.box(-2.03, y - 0.025, m * W - 0.025, 2.03, y + 0.025, m * W + 0.025);
          S.stop(-2.05, -0.4, m * W - 0.06, 2.05, 1.05, m * W + 0.06);
          for (const e of [p, q]) {
            const x = e === p ? -2 : 2;
            if (Math.abs(s + x - e) > 0.1) continue;
            for (const y of [0.98, 0.62, 0.28])
              S.box(x - 0.025, y - 0.025, m > 0 ? 2.4 : -W, x + 0.025, y + 0.025, m > 0 ? W : -2.4);
            S.box(x - 0.03, -0.12, m * 2.4 - 0.03, x + 0.03, 0.98, m * 2.4 + 0.03);
            S.stop(x - 0.06, -0.4, m > 0 ? 2.4 : -W, x + 0.06, 1.05, m > 0 ? W : -2.4);
          }
        }
      });
    }
  }
  // columns of a concrete viaduct every 30 m
  for (let s = Math.ceil(a / 30) * 30; s < b; s += 30) {
    if (carried(line, s) !== 'deck' || theirs(line, s)) continue;
    const g = Math.min(-3, low(s) - 1);
    here(s, () => {
      S.ink(K.concrete, 0xa39f94);
      const ring = (y, x, z) =>
        Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * 6.2832) * x, y, -Math.sin((i / 12) * 6.2832) * z]);
      S.loft([ring(g, 0.9, 1.1), ring(-4.2, 0.9, 1.1), ring(-2.3, 1.0, 1.9)]);
    });
  }
}
// The ground lies open for the first metres behind a mouth, or it would hang into the bore (bed.js): here the hill closes over them again, as high as it was,
// rising from the top of the wall. way: 1 into the hill along the line, -1 against it
const OPEN = 34,
  LEDGE = 6.9;
function lid(S, line, m, way, a, b, top, ground, at) {
  const cols = [-26, -17, -9, -4, 0, 4, 9, 17, 26],
    raw = (s, o) => {
      const [x, y] = Math.abs(o) > 9 ? [Math.sign(o) * 9, Math.sign(o) * 26] : [0, Math.sign(o || 1) * 9],
        t = (Math.abs(o) - Math.abs(x)) / (Math.abs(y) - Math.abs(x));
      return ground(s, x) + (ground(s, y) - ground(s, x)) * t;
    },
    point = (d, o) => {
      const s = m + way * d,
        hill = raw(s, o) - top(s),
        // never into the bore, and at the edges just under the land that is there
        low = Math.abs(o) < 9 ? 5.7 : -2,
        y = Math.max(low, Math.min(hill, LEDGE + d * 1.5 + Math.max(0, Math.abs(o) - 7) * 1.1)) - (Math.abs(o) > 20 ? 0.5 : 0);
      return at(s, o, y);
    };
  S.ink(K.earth, 0x4e5a34);
  for (let d = 0.4; d < OPEN; d += 4.2) {
    // each piece belongs to the stretch it begins in
    const s = m + way * d;
    if (s < a || s >= b) continue;
    for (let k = 0; k + 1 < cols.length; k++) {
      const q = [point(d, cols[k]), point(d, cols[k + 1]), point(d + 4.2, cols[k + 1]), point(d + 4.2, cols[k])],
        // t: far from any ballast, so that grass grows all over it
        uv = [[d, 5 + Math.abs(cols[k])], [d, 5 + Math.abs(cols[k + 1])], [d + 4.2, 5 + Math.abs(cols[k + 1])], [d + 4.2, 5 + Math.abs(cols[k])]]; // prettier-ignore
      way > 0 ? S.face(q.reverse(), uv.reverse()) : S.face(q, uv);
    }
  }
}
// the mouth of a tunnel, seen by who comes along +x: a wall of dressed stone with a horseshoe in it, a ledge on top and wings into the slope
function mouth(S) {
  const W = 7.5,
    H = 7.6,
    n = 12,
    arch = [[-2.35, -0.7], [-2.5, 0.6], [-2.5, 2.6]]; // prettier-ignore
  for (let k = 1; k < n; k++) arch.push([-2.5 * Math.cos((k / n) * Math.PI), 2.6 + 2.6 * Math.sin((k / n) * Math.PI)]);
  arch.push([2.5, 2.6], [2.5, 0.6], [2.35, -0.7]);
  // straight out from the middle of the arch to the edge of the wall
  const out = arch.map(([z, y]) => {
    const dz = z,
      dy = y - 2.2,
      t = Math.min(W / Math.max(Math.abs(dz), 1e-3), dy > 0 ? (H - 2.2) / Math.max(dy, 1e-3) : 1e3);
    return dy <= 0 ? [Math.sign(z) * W, y] : [dz * t, 2.2 + dy * t];
  });
  const wall = (inner, outer) => {
    for (let k = 0; k + 1 < inner.length; k++) {
      const q = [inner[k], inner[k + 1], outer[k + 1], outer[k]];
      S.face(
        q.map(([z, y]) => [-0.6, y, z]),
        q,
      );
    }
  };
  // the corners between the two edges
  const lap = [[-W, 2.2], ...out.filter(([, y]) => y > 2.2), [W, 2.2]]; // prettier-ignore
  S.ink(K.concrete, 0x9a9184);
  wall(arch, out);
  for (let k = 0; k + 1 < lap.length; k++)
    if (Math.abs(lap[k][0]) === W && lap[k + 1][1] === H) S.face([[-0.6, H, lap[k + 1][0]], [-0.6, H, -W], [-0.6, lap[k][1], -W]]); // prettier-ignore
    else if (Math.abs(lap[k + 1][0]) === W && lap[k][1] === H) S.face([[-0.6, lap[k + 1][1], W], [-0.6, H, W], [-0.6, H, lap[k][0]]]); // prettier-ignore
  // the thickness of the arch, a ring of long stones round it, the ledge
  S.ink(K.concrete, 0x6f685e);
  for (let k = 0; k + 1 < arch.length; k++) S.face([[-0.6, arch[k][1], arch[k][0]], [0.4, arch[k][1], arch[k][0]], [0.4, arch[k + 1][1], arch[k + 1][0]], [-0.6, arch[k + 1][1], arch[k + 1][0]]]); // prettier-ignore
  S.ink(K.concrete, 0xb0a797);
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.06) / n) * Math.PI,
      b = ((k + 0.94) / n) * Math.PI,
      p = (r, w) => [-r * Math.cos(w), 2.6 + (r + 0.1) * Math.sin(w)],
      q = [p(2.52, a), p(2.52, b), p(3.15, b), p(3.15, a)];
    S.face(q.map(([z, y]) => [-0.68, y, z]));
  }
  S.box(-0.95, H - 0.1, -W - 0.2, 0.3, H + 0.35, W + 0.2);
  S.ink(K.concrete, 0x8f8779);
  for (const m of [1, -1]) {
    S.box(-0.9, -0.9, m > 0 ? W - 1 : -W, 0.2, H - 0.1, m > 0 ? W : -W + 1);
    // the wings hold back the sides of the cutting
    const z = m * W,
      e = m * (W + 5),
      q = [[-0.6, -0.9, z], [-9, -0.9, e], [-9, 1.6, e], [-0.6, H - 0.4, z]]; // prettier-ignore
    S.face(m > 0 ? q : q.slice().reverse()).face(m > 0 ? q.slice().reverse() : q);
  }
  S.stop(-0.6, -0.7, 2.5, 0.4, H, W).stop(-0.6, -0.7, -W, 0.4, H, -2.5);
}
function girders(S, w, d) {
  for (const k of d > 0.5 ? [1, -1] : [0])
    for (const z of [0.62, -0.62]) {
      const c = k * d + z;
      S.ink(K.gear, 0x3f464a).box(-w / 2, -1.2, c - 0.02, w / 2, -0.38, c + 0.02);
      S.box(-w / 2, -1.24, c - 0.16, w / 2, -1.2, c + 0.16).box(-w / 2, -0.4, c - 0.16, w / 2, -0.36, c + 0.16);
      for (let x = -w / 2 + 1; x < w / 2; x += 2) S.box(x - 0.03, -1.2, c - 0.14, x + 0.03, -0.4, c + 0.14, 'yY');
    }
}
// a through truss: chords, posts, diagonals, portal frames above the train
export function trussSpan(S, w, half, { high = 5.6, curved = 0, colour = 0x4a5458 } = {}) {
  const n = Math.max(4, Math.round(w / 5.5)),
    p = w / n,
    top = (i) => (i <= 0 || i >= n ? null : high + curved * (1 - ((2 * i) / n - 1) ** 2)),
    bar = (a, b, t) => {
      // a flat-sided bar: two crossed plates read as rolled steel and cost eight triangles
      const d = [b[0] - a[0], b[1] - a[1]],
        l = Math.hypot(...d) || 1,
        u = [(-d[1] / l) * t, (d[0] / l) * t],
        z = a[2];
      for (const o of [t * 0.8, -t * 0.8]) {
        const q = [[a[0] + u[0], a[1] + u[1], z + o], [a[0] - u[0], a[1] - u[1], z + o], [b[0] - u[0], b[1] - u[1], z + o], [b[0] + u[0], b[1] + u[1], z + o]]; // prettier-ignore
        S.face(o > 0 ? q : q.reverse());
      }
      for (const m of [1, -1]) {
        const q = [[a[0] + u[0] * m, a[1] + u[1] * m, z - t * 0.8], [a[0] + u[0] * m, a[1] + u[1] * m, z + t * 0.8], [b[0] + u[0] * m, b[1] + u[1] * m, z + t * 0.8], [b[0] + u[0] * m, b[1] + u[1] * m, z - t * 0.8]]; // prettier-ignore
        S.face(m > 0 ? q : q.reverse());
      }
    };
  S.ink(K.gear, colour);
  for (const z of [half, -half]) {
    bar([-w / 2, -0.75, z], [w / 2, -0.75, z], 0.24);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + i * p,
        a = top(i),
        b = top(i + 1);
      if (a === null) bar([x, -0.75, z], [x + p, b, z], 0.2);
      else if (b === null) bar([x, a, z], [x + p, -0.75, z], 0.2);
      else {
        bar([x, a, z], [x + p, b, z], 0.2);
        i < n / 2 ? bar([x, a, z], [x + p, -0.75, z], 0.12) : bar([x, -0.75, z], [x + p, b, z], 0.12);
      }
      if (a !== null) bar([x, -0.75, z], [x, a, z], 0.11);
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + i * p,
      a = top(i);
    S.box(x - 0.15, -1.1, -half, x + 0.15, -0.45, half);
    if (a !== null) S.box(x - 0.1, a - 0.35, -half, x + 0.1, a + 0.08, half);
  }
  for (const z of [0.62, -0.62]) S.box(-w / 2, -0.75, z - 0.12, w / 2, -0.36, z + 0.12);
}
// one bent of a timber trestle
function bent(S, left, right) {
  S.ink(K.boards, 0x6b5138);
  S.box(-0.17, -0.75, -2.3, 0.17, -0.4, 2.3);
  for (const z of [0.55, -0.55]) S.box(-2.3, -0.4, z - 0.17, 2.3, -0.17, z + 0.17);
  const g = Math.min(-1.2, Math.min(left, right) - 0.6);
  for (const [z, lean] of [[-1.9, -0.16], [-0.65, -0.04], [0.65, 0.04], [1.9, 0.16]]) S.rod([0, g, z - lean * g], [0, -0.7, z], 0.15, { n: 7 }); // prettier-ignore
  for (let y = -0.9; y > g + 2; y -= 3.2) {
    const e = Math.max(g, y - 3.2),
      z = (v) => 2 - 0.16 * v;
    S.box(0.13, e, -z(e), 0.2, e + 0.24, z(e));
    S.rod([0.17, y, -z(y)], [0.17, e, z(e)], 0.07, { n: 5 }).rod([-0.17, y, z(y)], [-0.17, e, -z(e)], 0.07, { n: 5 });
  }
}
// one sleeper, concrete with clips; stretched along z by the third number of its place
export function tie(timber = false) {
  const S = new Shape();
  S.ink(timber ? K.boards : K.concrete, timber ? 0x5b4a39 : 0x8f877a);
  S.loft([[-0.34, 0.14], [-0.17, 0.105]].map(([y, x]) => [[x, y, 1], [x, y, -1], [-x, y, -1], [-x, y, 1]]), { sharp: 0.99, flip: false }); // prettier-ignore
  S.face([[-0.105, -0.17, 1], [0.105, -0.17, 1], [0.105, -0.17, -1], [-0.105, -0.17, -1]]); // prettier-ignore
  for (const z of [1, -1]) S.face([[-0.14, -0.34, z], [0.14, -0.34, z], [0.105, -0.17, z], [-0.105, -0.17, z]].slice()[z > 0 ? 'slice' : 'reverse']()); // prettier-ignore
  S.ink(K.gear, 0x4a3a2e);
  for (const r of [RAIL, -RAIL])
    for (const o of [0.095, -0.095]) S.box(-0.05, -0.17, r + o - 0.03, 0.05, -0.135, r + o + 0.03, 'y');
  return S;
}
