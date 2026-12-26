// All birds are built the same way, out of a short list of measures (see birds.js): body, neck and head as one skin, wings twice over (open, with
// every quill on its bone; folded, as shells of coverts lying on the flanks), a fan of tail feathers, scaly legs with four toes.
// Measures are metres. The body lies level at 0, 0 and is then tilted and lifted to where it stands; neck, head and legs are given in the
// standing bird.
import { ss, clamp, mix } from '../field.js';
import { smooth } from './buffalo.js';
const { sin, cos, PI } = Math;
export function bird(S) {
  const { body: [a, b, c], y0, tilt = 0.3, neck, head, bill, leg, wing, tail } = S, // prettier-ignore
    ct = cos(tilt),
    st = sin(tilt),
    T = ([x, y, z = 0, ...r]) => [x * ct - y * st, y0 + x * st + y * ct, z, ...r],
    [hx, hy, hr] = head,
    n = neck.length,
    names = neck.map((_, i) => 'neck' + (i + 1)).slice(0, 4);
  const sh = wing.at ?? [a * 0.62, b * 0.45, c * 0.8],
    { arm, fore, hand } = wing,
    el = [sh[0] - arm * 0.35, sh[1], sh[2] + arm * 0.93],
    wr = [el[0] + fore * 0.42, sh[1], el[2] + fore * 0.9],
    tip = [wr[0] - hand * 0.15, sh[1], wr[2] + hand * 0.98],
    root = [-a * 0.92, tail.y ?? b * 0.12, 0];
  const bones = {
    hips: [null, ...T([-a * 0.35, 0])],
    loin: ['hips', ...T([0, 0])],
    chest: ['loin', ...T([a * 0.35, 0])],
  };
  names.forEach((q, i) => (bones[q] = [i ? names[i - 1] : 'chest', neck[i][0], neck[i][1], 0]));
  Object.assign(bones, {
    head: [names.at(-1), hx - hr * 0.5, hy, 0],
    jaw: ['head', hx + hr * 0.5, hy - hr * 0.2, 0],
    tail1: ['hips', ...T(root)],
    foldR: ['chest', ...T(sh)],
    wing1R: ['chest', ...T(sh)],
    wing2R: ['wing1R', ...T(el)],
    wing3R: ['wing2R', ...T(wr)],
    thighR: ['hips', ...leg.hip],
    kneeR: ['thighR', ...leg.knee],
    hockR: ['kneeR', ...leg.hock],
    footR: ['hockR', ...leg.foot],
  });
  // legs in flight: trailing behind the tail, or tucked under it with the toes shut
  const out = S.legsOut,
    foot = T(out ? [-out, -b * 0.3] : [-a * 0.75, -b * 1.05]),
    H = S.height ?? hy,
    lean = PI / 2 - tilt - (out ? 0 : 0.35) - Math.atan2(leg.hock[0] - leg.foot[0], leg.hock[1] - leg.foot[1]),
    toe = PI - tilt - 0.1,
    trail = { x: (foot[0] - leg.foot[0]) / H, y: foot[1] / H, toe, can: lean - toe * 0.35 };
  const bare = leg.bare ?? 0.5, // from how far down the shank the leg is without feathers
    K = {
      size: S.size ?? a * 4,
      height: S.height ?? hy,
      cell: S.cell ?? Math.min(b, c) * 0.24,
      close: [[hx - hr * 1.2, hx + hr * 1.6, hy - hr * 1.2, hy + hr * 1.2, 0, hr * 1.1, hr * 0.24]],
      melt: b * 0.5,
      lods: [2400, 700, 150],
      trunk: [a, c],
      thin: true,
      level: 0,
      knees: [[-1, 0, 0], [1, 0, 0.15]], // prettier-ignore
      toes: [0.01, leg.toe * 0.8],
      gait: { top: [2.2, 4], walk: { duty: 0.6, lift: 0.07, roll: 0.05, bend: 0.06, nod: 0, bob: 0.01 }, trot: { down: [0, 0.5, 0.5, 0], duty: 0.42, lift: 0.1, roll: 0.05 }, long: 0.9, fold: 0.8, bird: true }, // prettier-ignore
      fur: S.fur ?? { n: 1400, len: a * 0.2, wide: 0.22, lift: 0.1 },
      shag: 0.6,
      sheds: 0.2,
      ess: S.ess,
      bird: S,
      bones,
      detail: (x, y) => (Math.hypot(x - hx, y - hy) < hr * 1.8 ? 9 : 1),
      paint(x, y, z, q) {
        // back into the frame of the body
        const u = x * ct + (y - y0) * st,
          w = -x * st + (y - y0) * ct,
          part = q.tag === 1 ? 'body' : q.tag === 2 ? 'neck' : q.tag === 3 ? 'head' : 'leg',
          t = S.paint?.(part, { u: u / a, v: w / b, x: (x - hx) / hr, y: (y - hy) / hr, z: z / hr, n: q.n, up: q.n[1] }) || {};
        t.flow ??= part === 'leg' ? [0, -1, 0] : part === 'neck' ? [-0.35, -1, 0.1] : [-ct, -st, 0];
        t.hair ??= part === 'head' ? 0.35 : 0.7;
        if (part === 'head') {
          // nothing hangs over the eye, and the skin round it is dark
          const [ex, ey, , er] = eye(S),
            d = Math.hypot(x - ex, y - ey) / er;
          t.hair *= 0.45 * ss(1.4, 2.6, d);
          if (d < 1.7 && !t.skin) ((t.skin = [0.05, 0.04, 0.035]), (t.own = ss(1.7, 1.1, d)));
        }
        return t;
      },
      shape(B) {
        const at = (p) => T(p);
        B.egg('chest', at([a * 0.22, -b * 0.04]), [a * 0.74, b * 0.98, c], [0, tilt - 0.06], { tag: 1 });
        B.egg('hips', at([-a * 0.38, b * 0.05]), [a * 0.62, b * 0.74, c * 0.78], [0, tilt + 0.1], { tag: 1, k: b * 0.7 });
        B.egg('hips', at([-a * 0.86, b * 0.1]), [a * 0.3, b * 0.36, c * 0.42], [0, tilt + 0.05], { tag: 1, k: b * 0.5 }); // under the tail
        const P = [T([a * 0.5, b * 0.2, 0, neck[0][2] * 1.25]), ...neck.map(([x, y, r]) => [x, y, 0, r]), [hx - hr * 0.45, hy - hr * 0.1, 0, neck[n - 1][2] * 0.95]]; // prettier-ignore
        for (let i = 1; i < P.length; i++) B.rod(i === 1 ? 'chest' : names[Math.min(i - 2, names.length - 1)], P[i - 1], P[i], P[i - 1][3], P[i][3], { tag: 2, k: i === 1 ? b * 0.6 : P[i][3] * 0.7 }); // prettier-ignore
        const [q1 = 1.15, q2 = 0.92, q3 = 0.86] = S.skull || [];
        B.egg('head', [hx, hy, 0], [hr * q1, hr * q2, hr * q3], [0, -0.1], { tag: 3, k: hr * 0.5 });
        // the face runs out into the bill
        B.rod('head', [hx + hr * 0.4, hy - hr * 0.08, 0], [bill.at[0], bill.at[1], 0], hr * 0.62, bill.r * 0.95, { tag: 3, k: hr * 0.35, flat: [[0, 0, 1], 0.9] }); // prettier-ignore
        S.shape?.(B, { hx, hy, hr, T });
        // thigh and feathered shank
        B.egg(
          'thighR',
          leg.hip.map((q, i) => mix(q, leg.knee[i], 0.4)),
          [a * 0.27, b * 0.36, c * 0.22],
          [0, 0.6],
          { tag: 4, k: b * 0.45 },
        );
        B.rod('thighR', leg.hip, leg.knee, b * 0.3, (leg.thigh ?? b * 0.24) * 0.9, {
          tag: 4,
          k: b * 0.4,
          flat: [[0, 0, 1], 0.75],
        });
        const E = leg.knee.map((q, i) => mix(q, leg.hock[i], bare));
        B.rod('kneeR', leg.knee, E, leg.thigh ?? b * 0.24, leg.r * 1.25, { tag: 4, k: b * 0.2 });
      },
      extras(F) {
        F.pair(() => {
          // the eyeball sits in the skin, wherever that is
          const [ex, ey, , r] = eye(S);
          let z = hr * 1.5;
          while (z > 0 && F.B.f(ex, ey, z) > 0) z -= hr * 0.02;
          F.eye('head', [ex, ey, z - r * 0.42], r, [0.25, 0.05, 1], S.eye?.colour ?? [0.02, 0.012, 0.008]);
          legs(F, S);
          open(F, S, T, { sh, el, wr, tip });
          folded(F, S, T, sh);
        });
        billOf(F, S);
        fan(F, S, T, root);
        S.extras?.(F, { hx, hy, hr, T });
      },
      poses: {
        stand: {},
        // level in the air, legs trailed or tucked up
        fly: { pitch: -tilt, open: 1, coil: S.coil ?? 0, neck: S.ess ? 0 : tilt, own: 1, tail: 0, hind: trail }, // prettier-ignore
        peck: { pitch: -tilt - 0.45, neck: -0.9, nod: -0.5, y: -0.02 },
        rest: { y: -0.0, neck: -0.1, coil: (S.coil ?? 0) * 0.8 },
        ...S.poses,
      },
    };
  return { ...K, ...S.also };
}
const eye = ({ head: [hx, hy, hr], eye: E = {} }) => {
  const [ex, ey] = E.at ?? [0.38, 0.14];
  return [hx + ex * hr, hy + ey * hr, 0, E.r ?? hr * 0.24];
};
// a quill's vane: from p along d, length l, width w; up: the side seen from above; over(t): shares of the colours along it
function quill(F, tie, p, d, l, w, up, over, { rows = 5, bend = 0.06, round = 0.7 } = {}) {
  const e = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]],
    cols = F.fine ? [-1, 1] : [-1, 0, 1],
    P = Array.from({ length: rows }, (_, i) => {
      const t = i / (rows - 1),
        s = t * l,
        wide =
          (w / 2) *
          (t < 0.12 ? 0.55 + t * 3.75 : t < round ? 1 : Math.sqrt(Math.max(0.02, 1 - ((t - round) / (1 - round)) ** 2)));
      return cols.map((j) =>
        [0, 1, 2].map((k) => p[k] + d[k] * s + e[k] * wide * j - up[k] * (bend * l * t * t + (j ? 0.1 * w : 0))),
      );
    });
  F.tied(tie);
  // one colour a row
  const k0 = F.pos.length / 3;
  F.coat([0, 0, 0], 6).sheet(P, {
    out: [p[0] - up[0] * 99, p[1] - up[1] * 99, p[2] - up[2] * 99],
    flat: true,
    uv: (i, j) => [cols[j], i / (rows - 1)],
  });
  const C = cols.length;
  for (let i = 0; i < rows; i++) {
    const o = over(i / (rows - 1));
    for (let j = 0; j < C; j++) for (let k = 0; k < 3; k++) F.col[(k0 + i * C + j) * 4 + k] = Math.round(clamp(o[k] || 0) * 255);
  }
}
function open(F, S, T, { sh, el, wr, tip }) {
  const W = S.wing,
    p0 = T([0, 0, 0]),
    vec = (v) => T(v).map((q, i) => q - p0[i]),
    up = vec([0, 1, 0]),
    share = [1, 0.62, 0.4][F.fine],
    ink = (part, i, t) => S.feathers?.(part, i, t) || [1, 0, 0],
    N = {
      tert: Math.max(1, Math.round(4 * share)),
      sec: Math.round((W.sec ?? 9) * share),
      prim: Math.round((W.prim ?? 10) * share),
    },
    chord = W.chord;
  const row = (kind, a, b, n, bone, ang, len) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        q = [0, 1, 2].map((k) => mix(a[k], b[k], t)),
        g = ang(t),
        l = len(t),
        d = vec([-cos(g), -0.03, sin(g)]),
        gap = Math.hypot(a[0] - b[0], a[2] - b[2]) / n;
      q[1] -= 0.004 * chord * i;
      quill(F, bone, T(q), d, l, (kind === 'prim' ? Math.max(gap, l * 0.055) * (W.slim ?? 2.7) : gap * 2.3), up, (s) => ink(kind, t, s), { rows: [5, 4, 3][F.fine], round: kind === 'prim' ? (W.taper ?? 0.6) : 0.75 }); // prettier-ignore
    }
  };
  row(
    'tert',
    [sh[0] - chord * 0.12, sh[1], sh[2] * 0.7],
    [el[0], el[1], el[2]],
    N.tert,
    'wing1R',
    () => 0.02,
    (t) => chord * mix(0.8, 0.95, t),
  );
  row(
    'sec',
    el,
    wr,
    N.sec,
    'wing2R',
    (t) => mix(0.02, 0.18, t),
    (t) => chord * mix(0.95, W.waist ?? 0.9, t),
  );
  const pr = W.long,
    P = W.shape || [0.62, 0.8, 0.93, 1, 0.97]; // lengths of the primaries from the inside out
  row(
    'prim',
    wr,
    tip,
    N.prim,
    'wing3R',
    (t) => mix(0.22, W.fan ?? 1.25, t ** 0.9),
    (t) => {
      const s = t * (P.length - 1),
        i = Math.min(Math.floor(s), P.length - 2);
      return pr * mix(P[i], P[i + 1], s - i);
    },
  );
  // the arm itself with its coverts, a thin aerofoil over the roots of the quills
  const st = [[sh, 0.75, 1, 'wing1R'], [[0, 1, 2].map((k) => mix(sh[k], el[k], 0.55)), 0.72, 1, 'wing1R'], [el, 0.62, 0.9, 'wing2R'], [[0, 1, 2].map((k) => mix(el[k], wr[k], 0.5)), 0.56, 0.8, 'wing2R'], [wr, 0.46, 0.75, 'wing3R'], [[0, 1, 2].map((k) => mix(wr[k], tip[k], 0.5)), 0.34, 0.5, 'wing3R'], [tip, 0.12, 0.2, 'wing3R']], // prettier-ignore
    sec = [[0.12, -0.02], [0.08, 0.07], [-0.1, 0.1], [-0.45, 0.06], [-1, 0.012], [-0.45, -0.035], [-0.05, -0.05], [0.12, -0.02]], // prettier-ignore
    rows = (F.fine === 2 ? [0, 2, 4, 6] : st.map((_, i) => i)).map((i) => st[i]),
    cols = F.fine ? [0, 2, 4, 6, 7] : sec.map((_, i) => i),
    k0 = F.pos.length / 3;
  F.coat([0, 0, 0], 6).sheet(
    rows.map(([p, w, h]) => cols.map((j) => T([p[0] + sec[j][0] * chord * w, p[1] + sec[j][1] * chord * h * 0.75, p[2]]))),
    { ties: (i) => [[rows[i][3], 1]], uv: (i, j) => [0.5, i / rows.length + sec[cols[j]][0] * 0.4] },
  );
  rows.forEach((_, i) => cols.forEach((j, q) => {
    const o = ink(sec[j][1] < 0 ? 'under' : 'cover', i / (rows.length - 1), -sec[j][0]);
    for (let k = 0; k < 3; k++) F.col[(k0 + i * cols.length + q) * 4 + k] = Math.round(clamp(o[k] || 0) * 255);
  })); // prettier-ignore
}
// the wing at rest: three shells, the tips of the primaries longest, each lying on the one behind
function folded(F, S, T, sh) {
  const [a, b, c] = S.body,
    L = S.wing.folded ?? a * 1.75,
    B = F.B,
    skin = (x, y) => {
      const p = T([x, y]);
      let lo = 0,
        hi = c * 1.8;
      if (B.f(p[0], p[1], 0) > 0) return 0;
      for (let i = 0; i < 14; i++) {
        const m = (lo + hi) / 2;
        B.f(p[0], p[1], m) < 0 ? (lo = m) : (hi = m);
      }
      return lo;
    },
    top = S.wing.high ?? 0.5;
  const layers = [
    { from: 0.16, to: 1, off: 0.03, part: 'prim' },
    { from: 0.05, to: 0.66, off: 0.06, part: 'sec' },
    { from: 0, to: 0.4, off: 0.085, part: 'cover' },
  ].slice(F.fine === 2 ? 0 : 0, F.fine === 2 ? 1 : 3);
  if (F.fine === 2) layers[0].from = 0;
  for (const { from, to, off, part } of layers) {
    const R = [10, 6, 5][F.fine],
      C = [6, 4, 2][F.fine],
      k0 = F.pos.length / 3,
      P = Array.from({ length: R + 1 }, (_, i) => {
        const s = i / R,
          t = mix(from, to, s);
        return Array.from({ length: C + 1 }, (_, j) => {
          const v = (j / C) * 2 - 1, // lower edge to upper edge
            w = b * 0.62 * ss(-0.12, 0.2, t) * (1 - ss(0.35, 1.02, t) * 0.93) * (part === 'cover' ? 0.92 : 1),
            // the rear edge of each shell is rounded
            back = s > 0.6 && part !== 'prim' ? (v * v * 0.16 * (s - 0.6)) / 0.4 : 0,
            x = sh[0] + a * 0.12 - (t - back) * L,
            y = b * mix(top - 0.12, tailY(S), ss(0.2, 1, t)) + v * w + (v < 0 ? 0.1 * b * ss(0.5, 0, t) : 0),
            z = Math.max(skin(x, y), c * (0.5 - 0.42 * ss(0.4, 1, t)) * (1 - 0.25 * v * v)) + c * off * (1 - v * v * 0.8) * (1 - 0.5 * ss(0.92, 1, s) * (part === 'prim' ? 0 : 1)); // prettier-ignore
          return T([x, y, z]);
        });
      });
    F.tied('foldR').coat([0, 0, 0], 6).sheet(P, { out: T([0, 0, -9]), flat: true, uv: (i, j) => [((j / C) * 6) % 2 - 1, mix(from, to, i / R)] }); // prettier-ignore
    for (let i = 0; i <= R; i++)
      for (let j = 0; j <= C; j++) {
        const o = S.feathers?.(part, part === 'prim' ? 0.75 : 0.5, i / R, 'folded', j / C) || [1, 0, 0];
        for (let k = 0; k < 3; k++) F.col[(k0 + i * (C + 1) + j) * 4 + k] = Math.round(clamp(o[k] || 0) * 255);
      }
  }
}
const tailY = (S) => (S.tail.y ?? S.body[1] * 0.12) / S.body[1] + 0.25;
function fan(F, S, T, root) {
  const { long, wide = 0.25, n = 10, fork = 0, over } = S.tail,
    p0 = T([0, 0, 0]),
    vec = (v) => T(v).map((q, i) => q - p0[i]),
    up = vec([0, 1, 0]),
    N = [n, Math.max(4, n >> 1), 3][F.fine];
  for (let i = 0; i < N; i++) {
    const t = N === 1 ? 0 : (i / (N - 1)) * 2 - 1,
      g = t * wide,
      l = long * (1 + fork * (Math.abs(t) - 0.5)) * (1 - 0.08 * (1 - Math.abs(t))),
      p = [root[0] + S.body[0] * 0.12, root[1] - Math.abs(t) * 0.02 * long, t * S.body[2] * 0.25];
    quill(F, 'tail1', T(p), vec([-cos(g), S.tail.rise ?? 0, sin(g)]), l, (S.tail.vane ?? 0.2) * long * (F.fine === 2 ? 2 : F.fine ? 1.6 : 1.15), up, (s) => over?.(Math.abs(t), s) || S.feathers?.('tail', Math.abs(t), s) || [1, 0, 0], { rows: [6, 4, 3][F.fine], bend: S.tail.bend ?? 0.05, round: 0.8 }); // prettier-ignore
  }
}
function legs(F, S) {
  const L = S.leg,
    seg = [7, 5, 3][F.fine],
    r = L.r,
    E = L.knee.map((q, i) => mix(q, L.hock[i], (L.bare ?? 0.5) - 0.12)),
    col = L.colour;
  F.ink(col, 2);
  F.tied('kneeR').tube(
    [
      [...E, r],
      [...L.hock, r * 1.15],
    ],
    seg,
  );
  F.tied('hockR').tube([[...L.hock, r * 1.2], [mix(L.hock[0], L.foot[0], 0.5), mix(L.hock[1], L.foot[1], 0.5), mix(L.hock[2], L.foot[2], 0.5), r * 0.9], [...L.foot, r * 1.05]], seg); // prettier-ignore
  F.tied('footR');
  const [x, y, z] = L.foot;
  for (const [g, l] of [
    [0.5, 0.85],
    [0, 1],
    [-0.45, 0.9],
    [PI + (L.zygo ?? 0), 0.55],
  ]) {
    const d = [cos(g), sin(g)],
      q = L.toe * l,
      k = r * (L.stout ?? 0.72);
    F.tube([[x, y, z, r * 0.9], [x + d[0] * q * 0.35, k * 1.6, z + d[1] * q * 0.35, k], [x + d[0] * q * 0.8, k, z + d[1] * q * 0.8, k * 0.85]], F.fine ? 3 : 5); // prettier-ignore
    if (F.fine < 2) F.ink(L.claw ?? [0.02, 0.018, 0.016]).tube([[x + d[0] * q * 0.78, k * 1.3, z + d[1] * q * 0.78, k * 0.7], [x + d[0] * q, k * (L.talon ?? 1.2), z + d[1] * q, k * 0.45], [x + d[0] * q * (1 + 0.12 * (L.talon ?? 1)), 0.0005, z + d[1] * q * (1 + 0.12 * (L.talon ?? 1)), 0.0002]], 4).ink(col); // prettier-ignore
  }
  if (S.spur) F.ink(col).tied('hockR').tube([[mix(L.hock[0], L.foot[0], 0.6), mix(L.hock[1], L.foot[1], 0.6), z - r, r * 0.6], [mix(L.hock[0], L.foot[0], 0.6) - r * 3, mix(L.hock[1], L.foot[1], 0.55), z - r * 1.8, r * 0.05]], 4); // prettier-ignore
}
function billOf(F, S) {
  const { at, long, r, drop = 0, hook = 0, colour, lower = colour, high = 1, flat = 1, gape = 0.3 } = S.bill,
    seg = [9, 6, 4][F.fine],
    n = [7, 4, 2][F.fine],
    line = (up) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          x = at[0] - r * 0.5 + (long + r * 0.5) * t,
          y = at[1] - drop * long * t * t - (up ? hook * long * ss(0.7, 1, t) * 0.35 : 0) + (up ? r * high * 0.3 : -r * gape),
          k = r * (up ? 0.8 * high : 0.62) * (1 - t ** (S.bill.blunt ?? 1.4) * 0.97);
        return [x + (hook ? -hook * long * 0.12 * ss(0.8, 1, t) : 0), y * 1 - (up ? 0 : hook * long * 0.02), 0, k];
      });
  F.tied('head')
    .ink(colour, 2)
    .tube(line(true), seg, { sq: flat / high, up: [0, 0, 1] });
  F.tied('jaw').ink(lower, 2).tube(line(false).map((p, i) => (i === n ? [p[0] - long * 0.06 * (1 + 2 * hook), p[1], 0, p[3]] : p)), seg, { sq: flat, up: [0, 0, 1] }); // prettier-ignore
}
export { smooth };
