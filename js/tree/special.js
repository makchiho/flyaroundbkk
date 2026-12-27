// Kinds that do not branch like a broad-leaved tree: palms, banana, bamboo, the mast tree, frangipani, shrubs, casuarina and pine.
import { Model, frond, sheetLeaf, way2, add, mul, dot, cross, len, unit, mix, lerp, clamp, UP, TAU } from './model.js';
import { tile, GREEN } from './mesh.js';
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const GOLD = 2.39996; // each leaf stands this much further round than the one below

/** a stem with a slight bend: o.lean at the top as a share of its height, o.curve how the bend is spread */
function stem(M, o, h) {
  const a = M.T.r() * TAU,
    n = 14,
    P = [];
  for (let i = -1; i <= n; i++) {
    const q = Math.max(0, i) / n,
      b = o.lean * h * Math.pow(q, 1.7) * (1 - 0.35 * q),
      w = (o.wave ?? 0.006) * h * Math.sin(q * 6 + a);
    P.push({
      p: [Math.cos(a) * b + Math.sin(a) * w, i < 0 ? -0.6 : q * h, Math.sin(a) * b - Math.cos(a) * w],
      r:
        o.trunk *
        (1 +
          o.flare * Math.exp((-q * h) / (o.foot ?? 0.45)) +
          (o.belly || 0) * Math.sin(Math.min(1, q * 1.15) * Math.PI) -
          (o.taper ?? 0.3) * q),
    });
  }
  M.tube(P, { bark: o.bark, sides: undefined });
  return P[P.length - 1].p;
}
function palm(o) {
  return (seed) => {
    const M = new Model(o.H, seed),
      T = M.T,
      c = stem(M, o, o.H - o.top);
    let b = c;
    if (o.shaft) {
      // the smooth green sheath of the royal palm
      M.tube(way2([c, add(c, UP, o.shaft * 0.5), add(c, UP, o.shaft)], [o.trunk * 0.8, o.trunk * 0.78, o.trunk * 0.3]), {
        skin: { tone: 0.75 },
        sides: 9,
      });
      b = add(c, UP, o.shaft * 0.9);
    }
    for (let i = 0; i < o.fronds; i++) {
      const q = (i + 0.5) / o.fronds,
        az = i * GOLD + T.u(-0.15, 0.15);
      frond(M, {
        ...o.frond,
        base: add(add(b, UP, 0.35 * (1 - q) * (o.crown ?? 1)), [Math.cos(az), 0, Math.sin(az)], o.trunk * 0.7),
        az,
        el: lerp(1.38, o.low, Math.pow(q, 0.85)) + T.u(-0.1, 0.1),
        L: o.frond.L * T.u(0.85, 1.1) * (q < 0.12 ? 0.8 : 1),
        droop: o.frond.droop * T.u(0.8, 1.2),
        dry: q > 0.94 && o.dead ? 0.6 : 0,
      });
    }
    for (let i = 0; i < (o.dead || 0); i++) {
      const az = T.r() * TAU;
      frond(M, {
        ...o.frond,
        base: add(b, [Math.cos(az), 0, Math.sin(az)], o.trunk * 0.7),
        az,
        el: T.u(-1.2, -0.85),
        L: o.frond.L * 0.8,
        W: o.frond.W * 0.55,
        droop: 0.7,
        dry: 1,
        blades: Math.round((o.frond.blades || 0) * 0.6),
      });
    }
    // the heart: old sheaths and fibre round the top of the stem
    if (!o.shaft)
      M.tube(
        way2([add(b, UP, -0.35), add(b, UP, 0.05), add(b, UP, 0.55)], [o.trunk * 0.9, Math.max(0.19, o.trunk * 1.35), 0.07]),
        {
          skin: { tone: 0.6, dry: 0.45 },
          sides: 7,
        },
      );
    if (o.nuts)
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + T.u(-0.3, 0.3),
          s = add(b, [Math.cos(a) * 0.38, -0.2, Math.sin(a) * 0.38]);
        M.tube(way2([b, add(mix(b, s, 0.5), UP, 0.16), s], [0.03, 0.025, 0.015]), { skin: { tone: 0.8 }, sides: 4 }, [0]);
        // the whole bunch as one lump, for the lighter models
        M.tube(
          way2([add(s, UP, 0.02), add(s, UP, -0.2), add(s, UP, -0.42)], [0.08, 0.22, 0.05]),
          { skin: { tone: 0.8, dry: k > 2 ? 0.7 : 0.1 }, sides: 5 },
          [1, 2],
        );
        for (let i = 0; i < o.nuts; i++) {
          const p = add(s, [T.u(-0.17, 0.17), -0.05 - T.u(0, 0.32), T.u(-0.17, 0.17)]),
            g = o.nut ?? 0.12;
          M.tube(
            way2(
              [add(p, UP, g * 1.15), add(p, UP, g * 0.75), p, add(p, UP, -g * 0.7), add(p, UP, -g * 1.1)],
              [g * 0.2, g * 0.78, g, g * 0.75, g * 0.1],
            ),
            { skin: { tone: T.u(0.75, 1), dry: k > 2 ? 0.7 : T.u(0, 0.25) }, sides: 7 },
            [0],
          );
        }
      }
    o.more?.(M, b);
    return M.finish();
  };
}
const COCO = {
  H: 13,
  top: 1.2,
  trunk: 0.15,
  flare: 0.95,
  foot: 0.35,
  lean: 0.16,
  bark: 5,
  fronds: 27,
  low: -0.72,
  frond: { L: 4.9, W: 0.95, tile: 24, droop: 1.5, blades: 44, hang: 0.75, stalk: 0.04 },
  nuts: 6,
  dead: 3,
};

function banana(seed) {
  const M = new Model(4.5, seed),
    T = M.T;
  for (let i = 0; i < 7; i++) {
    const a = i * GOLD + 0.4,
      q = i ? T.u(0.4, 0.95) : 0,
      young = i > 4,
      h = (i ? T.u(0.5, 0.9) : 1) * 2.8 * (young ? 0.45 : 1),
      b = [Math.cos(a) * q, 0, Math.sin(a) * q],
      t = [b[0] * 1.3, h, b[2] * 1.3];
    M.tube(
      way2(
        [add(b, UP, -0.3), add(b, UP, 0.1), mix(b, t, 0.5), t],
        [0.15, 0.13, 0.1, 0.05].map((r) => r * (young ? 0.6 : 1)),
      ),
      { skin: { tone: 0.6, dry: 0.42 }, sides: 9 },
    );
    const n = young ? 5 : 9;
    for (let j = 0; j < n; j++) {
      const old = j > n - 3 && !young;
      sheetLeaf(M, {
        base: add(t, UP, -0.12 * (j / n)),
        az: j * GOLD + i,
        el: old ? T.u(-1.1, -0.7) : lerp(1.45, 0.5, j / n),
        L: (young ? 1.5 : 2.4) * T.u(0.8, 1.1),
        W: (young ? 0.62 : old ? 0.5 : 0.95) * T.u(0.85, 1.1),
        droop: old ? 0.5 : 2.2,
        tone: T.u(0.45, 0.8),
        dry: old ? T.u(0.7, 1) : 0,
      });
    }
  }
  return M.finish();
}

// a clump: culms lean out from one foot, rise straight and bow at the end; leaves only from a third upward
function bamboo(seed) {
  const M = new Model(11, seed),
    T = M.T,
    H = 11;
  for (let i = 0; i < 34; i++) {
    const a = i * GOLD,
      q = Math.sqrt((i + 0.5) / 34),
      b = [Math.cos(a) * q * 0.95, 0, Math.sin(a) * q * 0.95],
      l = H * T.u(0.72, 1.12),
      out = 0.1 + 0.42 * q * T.u(0.6, 1.35),
      az = a + T.u(-0.5, 0.5),
      r = T.u(0.035, 0.055),
      n = 16,
      at = (s) => [
        b[0] + Math.cos(az) * out * l * Math.pow(s, 2.3),
        b[1] + l * (s - 0.62 * out * Math.pow(s, 3.4)),
        b[2] + Math.sin(az) * out * l * Math.pow(s, 2.3),
      ],
      P = [{ p: add(at(0), UP, -0.3), r }];
    // a swelling at every joint
    for (let j = 0; j <= n; j++) P.push({ p: at(j / n), r: r * (1 - 0.86 * (j / n)) + 0.004 });
    const brown = T.r() < 0.15;
    M.tube(P, { skin: { tone: brown ? 0.9 : T.u(0.7, 1), dry: brown ? 0.75 : T.u(0.05, 0.3) }, sides: 6, flex: 0.5 }, [0, 1]);
    M.tube(
      P.filter((_, k) => k % 4 === 1 || k === 0 || k === n + 1),
      { skin: { tone: 0.85, dry: 0.2 }, sides: 3, flex: 0.5 },
      i % 2 ? [] : [2],
    );
    if (i < 12)
      for (let j = 1; j < 9; j++) {
        const p = at(j / n);
        M.tube(
          [
            { p: add(p, UP, -0.02), r: r * 1.02 },
            { p, r: r * 1.35 },
            { p: add(p, UP, 0.02), r: r * 1.02 },
          ],
          { skin: { tone: 0.4, dry: 0.5 }, sides: 6 },
          [0],
        );
      }
    const put = (count, size, w, low = 0.24, top = 1) => {
      for (let j = 0; j < count; j++) {
        const s = lerp(low, top, Math.pow(T.r(), 0.8)),
          p = at(s),
          d = T.r() * TAU,
          Y = unit([Math.cos(d), T.u(-0.45, 0.35), Math.sin(d)]),
          f = unit(add(add(UP, T.dir(), 0.7), Y, -0.2)),
          face = unit(add(f, Y, -dot(f, Y))),
          k = size * T.u(0.75, 1.2) * (1.15 - 0.4 * s);
        M.card(
          {
            foot: p,
            Y: mul(Y, k),
            X: mul(unit(cross(Y, face)), k * 0.5),
            tile: 18,
            N: unit(add(add(mul(face, 0.6), [p[0], 0, p[2]], 0.16), UP, 0.5)),
            tone: T.u(0.25, 0.8),
            flex: 1,
            rank: T.r() * 0.98,
          },
          [w],
        );
      }
    };
    put(52, 0.95, 0);
    put(26, 1.3, 1);
    put(9, 2.0, 2);
    // young shoots round the foot: without them a clump ends in a straight edge, seen from the air
    if (i > 14) {
      put(9, 0.75, 0, 0.01, 0.2);
      put(5, 1.0, 1, 0.01, 0.2);
      put(3, 1.4, 2, 0.02, 0.2);
    }
  }
  return M.finish();
}

// ashok, the mast tree: a green column, all leaves hanging
function mast(seed) {
  const H = 13,
    M = new Model(H, seed),
    T = M.T;
  M.tube(
    way2(
      [-0.5, 0, 0.4, 1.5, 4, 7, 10, 12.6].map((y, i) => [0.05 * Math.sin(i), y, 0.05 * Math.cos(i * 1.7)]),
      [0.26, 0.24, 0.17, 0.15, 0.13, 0.09, 0.05, 0.015],
    ),
    { bark: 1 },
  );
  for (const [n, size, w] of [
    [2700, 0.42, 0],
    [1350, 0.62, 1],
    [460, 1.1, 2],
  ])
    for (let i = 0; i < n; i++) {
      const q = Math.pow((i + T.r()) / n, 0.9),
        y = H * (0.12 + 0.86 * q),
        a = i * GOLD + T.u(-0.3, 0.3),
        wide =
          H *
          0.115 *
          Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + q * 0.87)), 0.55) *
          (1 - 0.35 * q) *
          (0.86 + 0.2 * Math.sin(a * 3 + y * 1.9)),
        d = [Math.cos(a), 0, Math.sin(a)],
        r = wide * T.u(0.6, 1.05),
        s = size * T.u(0.8, 1.2),
        f = unit(add(add(d, UP, T.u(-0.1, 0.4)), T.dir(), 0.35)),
        Y = unit(add(add(UP, d, -0.35), f, -dot(UP, f) * 0.8));
      if (w === 0 && i % 9 === 0)
        M.tube(
          way2([[0, y + 0.3, 0], add([0, y + 0.25, 0], d, r * 0.55), add([0, y - 0.05, 0], d, r)], [0.025, 0.018, 0.008]),
          { bark: 1, sides: 3 },
          [0],
        );
      M.card(
        {
          foot: add([d[0] * r, y, d[2] * r], Y, -s * 0.8),
          Y: mul(Y, s),
          X: mul(unit(cross(Y, f)), s * 0.5 * (i % 2 ? 1 : -1)),
          tile: 16,
          N: unit(add(d, UP, 0.3 + 0.5 * q)),
          tone: T.u(0.25, 0.75),
          flex: 0.7,
          bend: 0.5,
          rank: T.r() * 0.98,
        },
        [w],
      );
    }
  return M.finish();
}

// thick blunt shoots that fork in threes, a rosette of leaves with flowers in it at each end
function frangipani(seed) {
  const M = new Model(5, seed),
    T = M.T,
    ends = [];
  const go = (p, d, l, r, k) => {
    const e = add(p, d, l),
      m = add(mix(p, e, 0.5), [T.u(-0.05, 0.05), -0.04 * l, T.u(-0.05, 0.05)]);
    M.tube(
      way2([add(p, d, -r * 0.6), p, m, add(m, d, l * 0.35), e], [r * 1.04, r * 1.04, r * 0.95, r * 0.9, r * 0.98]),
      { bark: 1, flex: k * 0.12, sides: k < 2 ? 12 : 8, fine: 9 },
      k < 4 ? [0, 1, 2] : [0, 1],
    );
    if (k >= 4) return ends.push([e, d]);
    const n = k ? (T.r() < 0.45 ? 3 : 2) : 3,
      a = T.r() * TAU;
    for (let i = 0; i < n; i++) {
      const b = a + (i / n) * TAU + T.u(-0.3, 0.3);
      go(e, unit(add(add(mul(d, 0.55), [Math.cos(b), 0, Math.sin(b)], 0.75), UP, 0.42)), l * T.u(0.72, 0.92), r * 0.76, k + 1);
    }
  };
  M.tube(
    way2(
      [
        [0, -0.4, 0],
        [0, 0, 0],
        [0, 0.25, 0],
      ],
      [0.24, 0.2, 0.16],
    ),
    { bark: 1 },
  );
  go([0, 0.1, 0], unit([0.1, 1, 0.05]), 1.15, 0.15, 0);
  for (const [e, d] of ends)
    for (let j = 0; j < 5; j++) {
      const a = j * 1.4 + T.u(-0.3, 0.3),
        f = j < 4 ? unit([Math.cos(a), 0.75, Math.sin(a)]) : unit([0.1, 1, 0.12]),
        X = unit(cross(UP, f)),
        Y = unit(cross(f, X)),
        s = T.u(1.0, 1.25);
      const c = {
        foot: add(add(e, Y, -s * 0.52), f, 0.03),
        Y: mul(Y, s),
        X: mul(X, s * 0.5),
        tile: 17,
        N: unit(add(add(UP, d, 0.5), [e[0], 0, e[2]], 0.25)),
        tone: T.u(0.35, 0.7),
        flex: 0.5,
        bend: 0.3,
        rank: 0.98 * T.r(),
      };
      M.card(c, j < 4 ? [0, 1, 2] : [0, 1]);
    }
  return M.finish();
}

// screw pine, on the last sand: a short grey stem on props, forked arms, and at the end of each a spiral of sword leaves that break and hang
function pandan(seed) {
  const M = new Model(5, seed),
    T = M.T,
    ends = [];
  const go = (p, d, l, r, k) => {
    const e = add(p, d, l),
      m = add(mix(p, e, 0.5), [T.u(-0.06, 0.06), -0.07 * l, T.u(-0.06, 0.06)]);
    M.tube(
      way2([add(p, d, -r * 0.5), p, m, e], [r, r, r * 0.88, r * 0.94]),
      { bark: 5, sides: k < 1 ? 10 : 7 },
      k < 3 ? [0, 1, 2] : [0, 1],
    );
    if (k >= 3 || (k === 2 && T.r() < 0.4)) return ends.push([e, d]);
    const n = k ? 2 : 3,
      a = T.r() * TAU;
    for (let i = 0; i < n; i++) {
      const b = a + (i / n) * TAU + T.u(-0.35, 0.35);
      go(e, unit(add(add(mul(d, 0.6), [Math.cos(b), 0, Math.sin(b)], 0.8), UP, 0.35)), l * T.u(0.62, 0.95), r * 0.76, k + 1);
    }
  };
  M.tube(way2([[0, -0.4, 0], [0, 0.3, 0], [0.06, 1.0, 0.03]], [0.08, 0.1, 0.13]), { bark: 5 }); // prettier-ignore
  go([0.06, 0.95, 0.03], unit([0.22, 1, 0.1]), 0.95, 0.13, 0);
  // the props: straight, as thick as a wrist, from the stem slantwise into the sand
  for (let i = 0; i < 13; i++) {
    const a = i * GOLD,
      y = 0.35 + 0.75 * (i / 13),
      x = 0.3 + 0.55 * y * T.u(0.8, 1.2),
      u = [Math.cos(a), 0, Math.sin(a)];
    M.tube(way2([add([0.04, y, 0.02], u, 0.04), add([0, y * 0.5, 0], u, x * 0.62), add([0, -0.25, 0], u, x)], [0.04, 0.036, 0.04]), { bark: 1, sides: 5 }, i % 2 ? [0, 1] : [0, 1, 2]); // prettier-ignore
  }
  const [u0, v0, u1, v1] = tile(23);
  for (const [e, d] of ends)
    for (const [n, w, bits, W] of [
      [40, 0, 5, 0.05],
      [26, 1, 3, 0.085],
      [13, 2, 2, 0.16],
    ])
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n,
          a = i * GOLD + T.u(-0.1, 0.1),
          L = T.u(0.95, 1.3) * (0.65 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.25 + q))),
          side = [-Math.sin(a), 0, Math.cos(a)];
        let el = lerp(1.35, -0.35, q),
          p = add(add(e, d, 0.16 * (1 - q)), [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05]);
        // many are kinked half way and the tip hangs straight down
        const kink = T.r() < 0.45 ? T.u(0.45, 0.7) : 2;
        const P = [];
        for (let j = 0; j <= bits; j++) {
          const t = j / bits,
            D = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)],
            U = cross(side, D),
            up = U[1] < 0 ? mul(U, -1) : U;
          P.push({ p, N: unit(add(up, UP, 0.25)), w: W * (1 - 0.75 * t * t), t });
          p = add(p, D, L / bits);
          el = Math.max(-1.5, el - 1.15 / bits - (t < kink && t + 1 / bits >= kink ? 0.9 : 0));
        }
        for (let j = 0; j < bits; j++) {
          const A = P[j],
            B = P[j + 1],
            va = lerp(v1, v0, 0.12 + 0.6 * A.t),
            vb = lerp(v1, v0, 0.12 + 0.6 * B.t);
          M.quad(
            {
              p: [add(A.p, side, -A.w), add(B.p, side, -B.w), add(B.p, side, B.w), add(A.p, side, A.w)],
              uv: [
                [lerp(u0, u1, 0.28), va],
                [lerp(u0, u1, 0.28), vb],
                [lerp(u0, u1, 0.72), vb],
                [lerp(u0, u1, 0.72), va],
              ],
              Ns: [A.N, B.N, B.N, A.N],
              N: A.N,
              tone: T.u(0.3, 0.75),
              flex: 0.3 + 0.5 * A.t,
              dry: q > 0.88 ? 0.85 : 0,
            },
            [w],
          );
        }
      }
  // a fruit like a wooden pineapple here and there
  for (let k = 0; k < Math.min(3, ends.length); k++) {
    const p = add(ends[k][0], [0.12, -0.28, 0.1]);
    M.tube(way2([add(p, UP, 0.12), add(p, UP, 0.05), add(p, UP, -0.06), add(p, UP, -0.14)], [0.03, 0.09, 0.09, 0.02]), { skin: { tone: 0.9, dry: 0.35 }, sides: 7 }, [0, 1]); // prettier-ignore
  }
  return M.finish();
}

function shrub(seed) {
  const M = new Model(3, seed),
    T = M.T,
    n = 11;
  for (let i = 0; i < n; i++) {
    const a = i * GOLD,
      q = Math.sqrt((i + 0.3) / n) * 1.25,
      c = [Math.cos(a) * q, T.u(0.9, 1.6) * (1.15 - 0.35 * q), Math.sin(a) * q],
      r = T.u(0.55, 0.85);
    M.tube(
      way2(
        [[c[0] * 0.2, -0.2, c[2] * 0.2], [c[0] * 0.25, 0.1, c[2] * 0.25], add(mul(c, 0.55), [0, 0.1, 0]), c],
        [0.035, 0.032, 0.024, 0.01],
      ),
      { bark: 1, sides: 5 },
      [0, 1],
    );
    for (const [m, s0, w] of [
      [90, 0.5, 0],
      [42, 0.72, 1],
      [16, 1.1, 2],
    ])
      for (let j = 0; j < m; j++) {
        const d = T.dir(-0.6, 1),
          p = add(c, [d[0] * r, d[1] * r * 1.05, d[2] * r], T.u(0.35, 0.9)),
          s = s0 * T.u(0.75, 1.2),
          f = unit(add(add(d, T.dir(), 0.7), UP, 0.3)),
          y = unit(add(d, UP, 0.4)),
          Y = unit(add(y, f, -dot(y, f) * 0.85));
        p[1] = Math.max(0.12, p[1]);
        M.card(
          {
            foot: add(p, Y, -s * 0.45),
            Y: mul(Y, s),
            X: mul(unit(cross(Y, f)), s * 0.5),
            tile: T.r() < 0.42 ? 22 : 19,
            N: unit(add(add(mul(d, 0.8), unit([c[0], 0.4, c[2]]), 0.35), UP, 0.25)),
            tone: clamp(0.42 + 0.25 * d[1] + T.u(-0.2, 0.2)),
            flex: 0.5,
            rank: T.r() * 0.98,
          },
          [w],
        );
      }
  }
  return M.finish();
}

// ---- one leading stem with whorls of branches: casuarina and pine ----
function leader(o) {
  return (seed) => {
    const M = new Model(o.H, seed),
      T = M.T,
      top = stem(M, o, o.H * 0.97),
      axis = M.tubes[0].P,
      on = (y) => {
        let i = 1;
        while (i < axis.length - 2 && axis[i + 1].p[1] < y) i++;
        const t = clamp((y - axis[i].p[1]) / (axis[i + 1].p[1] - axis[i].p[1]));
        return { p: mix(axis[i].p, axis[i + 1].p, t), r: lerp(axis[i].r, axis[i + 1].r, t) };
      },
      shoots = [];
    for (let i = 0; i < o.branches; i++) {
      const q = (i + T.r()) / o.branches,
        y = o.H * lerp(o.low, 0.96, q),
        a = i * GOLD + T.u(-0.4, 0.4),
        { p, r } = on(y),
        l = o.reach * o.shape(q) * T.u(0.6, 1.2),
        el = lerp(o.el0, o.el1, q) + T.u(-0.15, 0.15),
        n = 6,
        P = [{ p, r: Math.min(r * 0.8, o.limb * 1.5) }];
      let c = p,
        e = el;
      for (let j = 1; j <= n; j++) {
        c = add(
          c,
          [Math.cos(a + 0.12 * Math.sin(j + i)) * Math.cos(e), Math.sin(e), Math.sin(a + 0.12 * Math.sin(j + i)) * Math.cos(e)],
          l / n,
        );
        e += o.curl / n;
        P.push({ p: c, r: lerp(Math.min(r * 0.62, o.limb), 0.008, j / n) });
        if (j > 1) shoots.push([c, a, j / n]);
        if (j > 1 && j < n)
          for (const g of [-1, 1]) {
            const b = a + g * T.u(0.6, 1.1),
              s = add(c, [Math.cos(b), Math.sin(e) + 0.15, Math.sin(b)], (l / n) * T.u(0.7, 1.5));
            M.tube(
              way2([c, add(mix(c, s, 0.5), UP, 0.03), s], [0.014, 0.011, 0.006]),
              { bark: o.bark, sides: 3, flex: 0.5 },
              [0],
            );
            shoots.push([s, b, j / n], [mix(c, s, 0.5), b, j / n]);
          }
      }
      M.tube(P, { bark: o.bark, flex: 0.35 }, r > 0.03 && i % 3 === 0 ? [0, 1, 2] : [0, 1]);
    }
    for (let k = 0; k < 5; k++) shoots.push([top, k * 1.26, 1]);
    o.leaf.count.forEach((count, w) => {
      for (let i = 0; i < count; i++) {
        const [p, a, q] = shoots[Math.floor(T.r() * shoots.length)],
          b = a + T.u(-1.3, 1.3),
          s = o.leaf.size[w] * T.u(0.75, 1.2),
          Y = unit([Math.cos(b), T.u(-0.3, 0.3) + o.leaf.rise, Math.sin(b)]),
          f0 = add(add(UP, T.dir(), 0.75), [Math.cos(a), 0, Math.sin(a)], 0.5),
          face = unit(add(f0, Y, -dot(f0, Y)));
        M.card(
          {
            foot: add(p, Y, -0.12 * s),
            Y: mul(Y, s),
            X: mul(unit(cross(Y, face)), s * 0.5),
            tile: o.leaf.tile,
            N: unit(add(add(mul(face, 0.5), [Math.cos(a), 0, Math.sin(a)], 0.6), UP, 0.45)),
            tone: clamp(0.5 + T.u(-0.25, 0.25)),
            flex: 1,
            bend: 0.6,
            rank: T.r() * 0.98,
          },
          [w],
        );
      }
    });
    return M.finish();
  };
}

// The pine of the high plateaus: a bent red stem, bare to the middle, a few limbs of very unequal length that turn up at their ends, and the
// needles in rounded pads with sky between them. Lopsided on purpose: turned about, one model gives many outlines.
function kesiya(seed) {
  const H = 22,
    M = new Model(H, seed),
    T = M.T,
    side = T.r() * TAU,
    n = 18,
    axis = [],
    pads = [];
  for (let i = -1; i <= n; i++) {
    const q = Math.max(0, i) / n,
      s = smooth(0.1, 0.35, q),
      b = 0.7 * s * Math.sin(q * 4.1) + 1.3 * q * q,
      w = 0.32 * s * Math.sin(q * 6.3 + 1.1);
    axis.push({
      p: [Math.cos(side) * b - Math.sin(side) * w, i < 0 ? -0.6 : q * H * 0.9, Math.sin(side) * b + Math.cos(side) * w],
      r: 0.29 * (1 + 0.4 * Math.exp((-q * H) / 0.5) - 0.78 * Math.pow(q, 1.3)),
    });
  }
  M.tube(axis, { bark: 7 });
  const top = axis[axis.length - 1].p;
  pads.push([add(top, UP, 0.5), 1.25], [add(top, [Math.cos(side), 0.1, Math.sin(side)], 1.3), 1.05]);
  // limbs: where on the stem, which way, how long, how steep at first
  const limbs = [
    [0.55, 0.3, 3.4, 0.1],
    [0.6, 2.9, 4.7, 0.2],
    [0.64, 5.0, 2.5, 0.3],
    [0.7, 1.2, 4.4, 0.35],
    [0.76, 3.6, 3.9, 0.45],
    [0.82, 5.6, 3.3, 0.5],
    [0.87, 2.1, 2.9, 0.65],
    [0.93, 4.2, 2.2, 0.8],
  ];
  limbs.forEach(([q, turn, l, rise], k) => {
    const at = axis[1 + Math.round(q * n)],
      far = l * 1.5,
      a0 = side + turn + T.u(-0.25, 0.25),
      r0 = Math.min(at.r * 0.62, 0.05 + l * 0.02),
      steps = 7,
      P = [{ p: at.p, r: r0 * 1.2 }];
    let c = at.p,
      a = a0,
      e = rise;
    for (let j = 1; j <= steps; j++) {
      a += T.u(-0.28, 0.28);
      e += T.u(-0.16, 0.12) + (j > steps - 3 ? 0.28 : 0);
      c = add(c, [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], far / steps);
      P.push({ p: c, r: lerp(r0, 0.02, j / steps) });
      if (j > 2 && j < steps) {
        // a side branch, now left, now right, with a pad of its own
        const b = a + (j % 2 ? 1 : -1) * T.u(0.6, 1.1),
          m = far * T.u(0.2, 0.38),
          tip = add(c, [Math.cos(b), T.u(0.35, 0.75), Math.sin(b)], m);
        M.tube(
          way2([c, add(mix(c, tip, 0.55), UP, -0.08 * m), tip], [r0 * 0.42, r0 * 0.3, 0.012]),
          { bark: 7, sides: 4, flex: 0.4 },
          [0, 1],
        );
        pads.push([tip, T.u(0.7, 1.1)], [mix(c, tip, 0.45), T.u(0.45, 0.7)]);
      }
    }
    M.tube(P, { bark: 7, flex: 0.3 }, [0, 1, 2]);
    pads.push([c, T.u(0.9, 1.25)]);
    // a dead stub below the crown here and there
    if (k < 3) {
      const g = axis[4 + k * 2],
        b = a0 + 2 + k,
        d = [Math.cos(b), 0.25, Math.sin(b)];
      M.tube(way2([g.p, add(g.p, d, 0.35), add(g.p, d, 0.75)], [0.05, 0.035, 0.012]), { bark: 7, sides: 4 }, [0]);
    }
  });
  const all = pads.reduce((m, [, r]) => m + r * r, 0),
    size = [0.8, 1.25, 1.75];
  [1700, 700, 300].forEach((count, w) => {
    for (const [p, r] of pads)
      for (let i = Math.round((count * r * r) / all); i > 0; i--) {
        // needles point out of the pad, more of them on its upper side; a pad is flatter than wide
        const d = unit(add(T.dir(), UP, 0.45)),
          foot = add(p, [d[0] * r, d[1] * r * 0.55, d[2] * r], 0.2 + 1.15 * Math.sqrt(T.r())),
          s = size[w] * T.u(0.75, 1.15),
          Y = unit(add(add(d, T.dir(), 0.95), UP, 0.35)),
          f0 = add(add(UP, T.dir(), 0.75), d, 0.4),
          face = unit(add(f0, Y, -dot(f0, Y)));
        M.card(
          {
            foot: add(foot, Y, -0.3 * s),
            Y: mul(Y, s),
            X: mul(unit(cross(Y, face)), s * 0.5),
            tile: 29,
            N: unit(add(add(mul(face, 0.35), d, 0.8), UP, 0.3)),
            tone: clamp(0.5 + 0.2 * d[1] + T.u(-0.22, 0.22)),
            flex: 1,
            bend: 0.6,
            rank: T.r() * 0.98,
          },
          [w],
        );
      }
  });
  return M.finish();
}

// a tree fern of the cloud forest (Cyathea): a slender dark trunk of old stalks and roots, and one flat umbrella of fronds, each cut into feathers
// and each feather into teeth. The next fronds stand rolled up in the middle, last year's stalks stick out below
function treefern(seed) {
  const M = new Model(4.6, seed),
    T = M.T,
    top = stem(M, { trunk: 0.075, flare: 0.75, foot: 0.7, lean: 0.05, taper: 0.1, wave: 0.012, bark: 6 }, 3.9),
    n = 20,
    [u0, v0, u1, v1] = tile(24, 2),
    vm = (v0 + v1) / 2,
    half = (v1 - v0) * 0.44;
  M.tube(way2([add(top, UP, -0.45), add(top, UP, -0.1), add(top, UP, 0.12)], [0.07, 0.1, 0.045]), { bark: 6, sides: 9 });
  // stalks that have lost their fronds, brown and short
  for (let i = 0; i < 13; i++) {
    const a = i * GOLD + 1,
      d = unit([Math.cos(a), T.u(0.9, 2.2), Math.sin(a)]),
      p = add(top, UP, -0.2 - 0.055 * i),
      l = T.u(0.1, 0.24);
    M.tube(
      way2([p, add(p, d, l * 0.6), add(p, add(d, [Math.cos(a), 0, Math.sin(a)], 0.35), l)], [0.017, 0.012, 0.009]),
      { bark: 6, sides: 4 },
      [0],
    );
  }
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n,
      az = i * GOLD + T.u(-0.15, 0.15),
      L = 2.35 * T.u(0.88, 1.08) * (q < 0.15 ? 0.8 : 1),
      side = [-Math.sin(az), 0, Math.cos(az)],
      m = 14,
      P = [add(add(top, UP, 0.1 - 0.12 * q), [Math.cos(az), 0, Math.sin(az)], 0.045)],
      D = [],
      tone = T.u(0.35, 0.7);
    // up out of the crown, then level, and only the tip hangs: all together a table
    let e = lerp(1.0, 0.3, Math.pow(q, 0.7)) + T.u(-0.08, 0.08);
    const droop = (e + T.u(0.35, 0.6)) / m;
    for (let k = 0; k < m; k++) {
      const d = [Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)];
      D.push(d);
      P.push(add(P[k], d, L / m));
      e -= droop * (0.6 + 0.8 * (k / m));
    }
    M.tube(
      P.filter((_, k) => k % 2 === 0).map((p, k) => ({ p, r: lerp(0.017, 0.004, k / 7) })),
      { skin: { tone: 0.5, dry: 0 }, sides: 5, flex: 0.4 },
      [0],
    );
    for (const [pairs, cut, w] of [
      [31, 2, 0],
      [21, 1, 1],
    ])
      for (let j = 0; j < pairs; j++) {
        const s = lerp(0.13, 0.985, (j + 0.5) / pairs),
          at = Math.min(m - 1, Math.floor(s * m)),
          p = mix(P[at], P[at + 1], s * m - at),
          up0 = cross(side, D[at]),
          up = up0[1] < 0 ? mul(up0, -1) : up0,
          env = Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + 0.83 * s)), 0.75),
          // a feather is a little wider than its share of the stalk: the sky shows between the teeth
          wide = ((L * 0.87) / pairs) * 0.66 * Math.min(1, 0.45 + env);
        for (const g of [-1, 1]) {
          const ahead = lerp(0.12, 0.7, s * s) + T.u(-0.05, 0.05),
            l = 0.52 * env * T.u(0.92, 1.06) + 0.03,
            d = unit(add(add(mul(side, g * Math.cos(ahead)), D[at], Math.sin(ahead)), up, 0.16 + T.u(-0.05, 0.05))),
            x = unit(add(D[at], d, -dot(D[at], d))),
            N = unit(add(up, UP, 0.5));
          let a = p,
            f = d;
          for (let k = 0; k < cut; k++) {
            const b = add(a, f, l / cut),
              ua = lerp(u0, u1, lerp(0.42, 0.99, k / cut)),
              ub = lerp(u0, u1, lerp(0.42, 0.99, (k + 1) / cut));
            M.quad(
              {
                p: [add(a, x, -wide), add(a, x, wide), add(b, x, wide), add(b, x, -wide)],
                uv: [
                  [ua, vm - half],
                  [ua, vm + half],
                  [ub, vm + half],
                  [ub, vm - half],
                ],
                N,
                tone: clamp(tone + T.u(-0.1, 0.1)),
                flex: 0.3 + 0.7 * s,
                dry: 0,
              },
              [w],
            );
            a = b;
            f = unit(add(f, UP, -0.5));
          }
        }
      }
    // further off the whole frond is two strips with a picture
    for (const g of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const at = [
            [1, 5],
            [5, 9],
            [9, m],
          ][k],
          e = at.map((x) => add(add(P[x], side, g * 0.52), UP, -0.1)),
          u = at.map((x) => lerp(u0, u1, lerp(0.12, 1, x / m)));
        M.quad(
          {
            p: [P[at[0]], P[at[1]], e[1], e[0]],
            uv: [
              [u[0], vm],
              [u[1], vm],
              [u[1], g > 0 ? v1 : v0],
              [u[0], g > 0 ? v1 : v0],
            ],
            N: unit(add(mul(side, g * 0.3), UP)),
            tone,
            flex: 0.4 + 0.2 * k,
            dry: 0,
          },
          [2],
        );
      }
  }
  // the young ones: a stalk with its end rolled up like a bishop's staff, in brown wool
  for (let i = 0; i < 5; i++) {
    const a = i * 1.32 + T.u(-0.2, 0.2),
      o = [Math.cos(a), 0, Math.sin(a)],
      h = T.u(0.5, 1.15),
      P = [add(top, o, 0.03), add(add(top, o, 0.055), UP, 0.1 + h * 0.5), add(add(top, o, 0.075), UP, 0.1 + h)];
    let r = 0.05 + 0.045 * h,
      t = 0;
    const c = add(P[2], o, -r);
    for (let k = 1; k < 13; k++) {
      t += 0.62;
      r *= 0.87;
      P.push(add(add(c, o, r * Math.cos(t)), UP, r * Math.sin(t)));
    }
    M.tube(
      way2(P, (q) => lerp(0.022, 0.011, q)),
      { skin: { tone: 0.25, dry: 0.35 }, sides: 5 },
      [0],
    );
    M.tube(
      way2(P.slice(0, 5), (q) => lerp(0.018, 0.034, q)),
      { bark: 6, sides: 4 },
      [1],
    );
  }
  return M.finish();
}

// a ball of stiff fans on a black pole, last year's leaves hanging below
function sugar(seed) {
  const M = new Model(17, seed),
    T = M.T,
    top = stem(M, { trunk: 0.19, flare: 0.9, foot: 0.4, belly: 0.05, lean: 0.02, taper: 0.15, bark: 6 }, 15.5),
    n = 32,
    old = 7,
    [u0, v0, u1, v1] = tile(23);
  // the heart: sheaths and fibre where the stalks begin
  M.tube(way2([add(top, UP, -0.4), add(top, UP, 0.1), add(top, UP, 0.75)], [0.2, 0.36, 0.1]), {
    skin: { tone: 0.55, dry: 0.5 },
    sides: 7,
  });
  for (let i = 0; i < n + old; i++) {
    const dead = i >= n,
      q = (i + 0.5) / n,
      az = i * GOLD + T.u(-0.2, 0.2),
      el = dead ? T.u(-1.5, -1.3) : lerp(1.45, -0.7, Math.pow(q, 0.85)),
      d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)],
      side = [-Math.sin(az), 0, Math.cos(az)],
      u = cross(side, d),
      up = u[1] < 0 ? mul(u, -1) : u,
      stalk = dead ? T.u(0.7, 1.15) : T.u(1.25, 1.8),
      c = add(add(top, d, stalk), UP, dead ? 0 : 0.12),
      L = T.u(1.4, 1.7) * (dead ? 0.75 : 1),
      open = dead ? 0.95 : 2.35, // a fan is all but a full round; dead it folds up along the trunk
      tone = T.u(0.3, 0.75),
      dry = dead ? 1 : q > 0.9 ? 0.5 : 0;
    M.tube(
      way2([top, add(mix(top, c, 0.5), UP, 0.05), c], [0.04, 0.026, 0.016]),
      { skin: { tone: 0.7, dry }, sides: 4, flex: 0.3 },
      [0],
    );
    // the stalk again as one strip, for the lighter models
    M.quad(
      {
        p: [add(top, side, -0.06), add(top, side, 0.06), add(c, side, 0.035), add(c, side, -0.035)],
        N: up,
        uv: [GREEN(0, 0), GREEN(1, 0), GREEN(1, 1), GREEN(0, 1)],
        tone: 0.7,
        flex: 0.2,
        dry,
      },
      [1, 2],
    );
    for (const [blades, w] of [
      [24, 0],
      [11, 1],
      [7, 2],
    ])
      for (let j = 0; j < blades; j++) {
        const a = lerp(-open, open, j / (blades - 1)),
          b = unit(add(add(mul(d, Math.cos(a)), side, Math.sin(a)), up, 0.2 + 0.2 * (j & 1))),
          s = unit(cross(b, up)),
          l = L * (1 - 0.08 * Math.abs(a)),
          // its fingers have grown together for two thirds of their length: a round leaf with teeth, no star
          whole = w === 0 ? 0.62 : 0.74,
          W = 2.1 * whole * l * Math.tan(open / (blades - 1)),
          tip = w === 0 ? 0.05 : 0.11,
          m = add(c, b, l * whole),
          e = add(add(c, b, l), UP, -0.16 * l);
        const N = unit(add(add(up, UP, 0.3), d, 0.5)),
          uv = w === 0 ? null : tile(23),
          at = (x, y) =>
            w
              ? [lerp(u0, u1, 0.31 + 0.38 * x), lerp(v1, v0, lerp(0.14, 0.99, y))]
              : [lerp(u0, u1, 0.457 + 0.03 * x), lerp(v0, v1, 0.3 + 0.3 * y)];
        M.quad(
          {
            p: [add(c, s, -W * 0.06), add(m, s, -W * 0.5), add(m, s, W * 0.5), add(c, s, W * 0.06)],
            uv: [at(0, 0), at(0, 0.55), at(1, 0.55), at(1, 0)],
            N,
            tone: clamp(tone + 0.12 * (j & 1)),
            flex: 0.4,
            dry,
          },
          [w],
        );
        M.quad(
          {
            p: [add(m, s, -W * 0.5), add(e, s, -W * tip), add(e, s, W * tip), add(m, s, W * 0.5)],
            uv: [at(0, 0.55), at(0.4, 1), at(0.6, 1), at(1, 0.55)],
            N,
            tone: clamp(tone + 0.12 * (j & 1)),
            flex: 0.6,
            dry,
          },
          [w],
        );
      }
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.8,
      p = add(top, [Math.cos(a) * 0.42, -0.35 - 0.15 * (i % 3), Math.sin(a) * 0.42]);
    M.tube(
      way2([add(p, UP, 0.11), add(p, UP, 0.06), add(p, UP, -0.05), add(p, UP, -0.1)], [0.03, 0.09, 0.09, 0.02]),
      { skin: { tone: 0.1, dry: 0.9 }, sides: 7 },
      [0],
    );
  }
  return M.finish();
}

export const SPECIAL = {
  coconut: palm(COCO),
  // by the sea: slender, with a sweep in the stem; js/shade/tree.js leans it toward the water
  beachpalm: palm({ ...COCO, trunk: 0.135, lean: 0.1, wave: 0.02, fronds: 24, low: -0.6 }),
  royal: palm({
    H: 14,
    top: 2.9,
    trunk: 0.25,
    flare: 0.4,
    foot: 0.4,
    belly: 0.22,
    lean: 0.01,
    bark: 5,
    shaft: 1.7,
    fronds: 17,
    low: -0.35,
    frond: { L: 3.9, W: 0.95, tile: 26, droop: 1.8, blades: 46, ruffle: 0.7, hang: 0.5, stalk: 0.045 },
    dead: 1,
  }),
  // short, stout, the trunk rough with the feet of cut leaves; long arching fronds in a dense head
  oilpalm: palm({
    H: 9,
    top: 2.2,
    trunk: 0.34,
    flare: 0.25,
    lean: 0.03,
    taper: 0.05,
    bark: 6,
    fronds: 40,
    low: -0.55,
    crown: 1.8,
    frond: { L: 5.2, W: 0.95, tile: 26, droop: 1.75, blades: 42, ruffle: 0.45, hang: 0.6, stalk: 0.06 },
    dead: 4,
  }),
  sugar,
  treefern,
  banana,
  bamboo,
  mast,
  frangipani,
  shrub,
  pandan,
  // on the beach: a loose, feathery cone, the twiglets hang and sigh in the wind
  casuarina: leader({
    H: 17,
    trunk: 0.24,
    flare: 0.5,
    lean: 0.05,
    wave: 0.01,
    taper: 0.93,
    bark: 4,
    branches: 62,
    low: 0.2,
    reach: 3.9,
    shape: (q) => Math.pow(1 - q, 0.55) * (0.45 + 1.3 * Math.min(q * 2.4, 0.42)),
    limb: 0.05,
    el0: 0.45,
    el1: 1.0,
    curl: 0.25,
    leaf: { tile: 28, size: [0.85, 1.5, 2.1], count: [2100, 640, 230], rise: -0.12 },
  }),
  // the pine of the high north (Pinus kesiya): bare red stem, a rounded open head of long needles in tufts
  pine: kesiya,
};
export { len };
