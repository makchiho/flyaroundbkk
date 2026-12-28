// What is put on last: hats, scarf, helmet, glasses, bags and the life jacket. Hats and glasses go with the head, bags with the chest.
import { TAU, abs, atan2, cos, curve, hypot, max, min, mix, sin, ss, sub, unit } from './maths.js';
import { BONE } from './rig.js';
import { HEAD } from './face.js';
import { ball, bar, both, melt } from './shapes.js';
import { lines, net, normals } from './mesh.js';
import { hemmed, hold, tailor } from './cloth.js';

const H = HEAD[1];
/** A thin plate: at(u, v) gives the points of its upper side, u and v from 0 to 1; round: u closes on itself */
function plate(at, nu, nv, thick, { round = false, uv = (u, v) => [u, v] } = {}) {
  const P = [],
    I = [],
    uvs = [],
    w = nu + 1,
    id = (i, j) => j * w + i;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      P.push(...at(i / nu, j / nv));
      uvs.push(uv(i / nu, j / nv));
    }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); // prettier-ignore
  const top = Float32Array.from(P),
    N = normals(top, I),
    n = top.length / 3;
  if (round)
    for (let j = 0; j <= nv; j++) {
      const a = id(0, j) * 3,
        b = id(nu, j) * 3,
        m = unit([N[a] + N[b], N[a + 1] + N[b + 1], N[a + 2] + N[b + 2]]);
      N.set(m, a);
      N.set(m, b);
    }
  const low = top.map((q, i) => q - N[i] * thick),
    rim = [];
  // the edge: a narrow band between the two sides
  if (!round) for (let j = 0; j < nv; j++) rim.push([id(0, j + 1), id(0, j)], [id(nu, j), id(nu, j + 1)]);
  for (let i = 0; i < nu; i++) rim.push([id(i, nv), id(i + 1, nv)].reverse());
  if (!round) for (let i = 0; i < nu; i++) rim.push([id(i, 0), id(i + 1, 0)]);
  const P2 = [...top, ...low],
    N2 = [...N, ...N.map((q) => -q)],
    I2 = [...I];
  for (let t = 0; t < I.length; t += 3) I2.push(I[t] + n, I[t + 2] + n, I[t + 1] + n);
  const all = [...uvs, ...uvs];
  for (const [a, b] of rim) {
    const k = P2.length / 3,
      A = [a, b, a + n, b + n].map((i) => [P2[i * 3], P2[i * 3 + 1], P2[i * 3 + 2]]),
      d = sub(A[1], A[0]),
      e = [N[a * 3], N[a * 3 + 1], N[a * 3 + 2]],
      o = unit([d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]);
    for (const q of A) (P2.push(...q), N2.push(...o));
    all.push(uvs[a], uvs[b], uvs[a], uvs[b]);
    I2.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); // seen from both sides
  }
  return { P: Float32Array.from(P2), N: Float32Array.from(N2), I: I2, uvs: all, inner: (i) => i >= n && i < 2 * n };
}
/** a hat turned about the head: profile [[radius, height above the eyes], ...] from the middle of the crown to the edge of the brim */
function turned(
  profile,
  { deep = 1.2, thick = 0.003, bend = () => 0, back = -0.014, n = 40, m = 26, head = null, clear = 0.008 } = {},
) {
  const K = curve(profile.map(([r, y], i) => [i / (profile.length - 1), r, y]), 120); // prettier-ignore
  let long = 0,
    was = null;
  const L = Array.from({ length: m + 1 }, (_, j) => {
    const q = [K(j / m, 0), K(j / m, 1)];
    if (was) long += hypot(q[0] - was[0], q[1] - was[1]);
    was = q;
    return long;
  });
  return plate(
    (u, v) => {
      const a = u * TAU,
        r = K(v, 0),
        oval = mix(1, deep, ss(0.02, 0.07, r) * ss(0.26, 0.1, r)); // the head is longer than wide, the brim nearly round
      const p = [sin(a) * r, H + K(v, 1) + bend(a, r), back + cos(a) * r * oval];
      // no head is quite like another: where it is wider than the hat, the hat gives way
      if (head && p[1] > H + 0.02)
        for (let i = 0; i < 3; i++) {
          const far = clear - head(...p);
          if (far > 0) ((p[0] += sin(a) * far), (p[2] += cos(a) * far), p[1] > H + 0.11 && (p[1] += far * 0.5));
        }
      return p;
    },
    n,
    m,
    thick,
    { round: true, uv: (u, v) => [u * 0.55, L[Math.round(v * m)]] },
  );
}

export function gear(C, STUFF, SLOT, tools) {
  const { look, detail, s, R, F, fc, at, falls, weigh } = C,
    { rigid, ribbon, smooth } = tools,
    near = detail > 0.7,
    on = (m, stuff, slot, o = {}, held = [['head', 1]]) =>
      R.hang(rigid(m, ...held), STUFF[stuff], SLOT[slot], { uv: m.uvs ? (i) => m.uvs[i] : undefined, ao: m.inner ? (i) => (m.inner(i) ? 0.35 : 1) : undefined, ...o }); // prettier-ignore
  /** a sheet with thick hems, made from a solid */
  const cloth = (g, X, Y, Z, stuff, slot, weights) => {
    const m = tailor(g, X, Y, Z, detail),
      h = hemmed(m, g.thick, g.back),
      n = m.P.length / 3,
      e = { P: Float32Array.from([...m.P, ...h.P]), N: Float32Array.from([...m.N, ...h.N]), I: h.I };
    for (const q of [m, e]) {
      weights ? hold(q, weights, null, 0) : rigid(q, ['head', 1]);
      const inside = q === e ? (i) => (i < n ? 0.9 : [0.8, 0.45, 0.2][(i - n) % 3]) : g.ao;
      R.hang(q, STUFF[stuff], SLOT[slot], {
        uv: (i) => [atan2(q.P[i * 3], q.P[i * 3 + 2]) * (g.girth ?? 0.09), q.P[i * 3 + 1]],
        hem: q === m ? (i) => m.hem[i] : () => 0,
        extra: () => (g.girth ?? 0.09) * 1000,
        ao: inside,
      });
    }
    return m;
  };
  const head = look.head?.kind;
  const X = (a, st) => lines(-a, a, st * s),
    round = near ? 36 : 24;
  if (head === 'cap') {
    // six panels and a curved peak
    const seam = (x, z) => 0.0007 * Math.exp(-((sin(atan2(x, z + 0.014) * 3) / 0.09) ** 2)),
      crown = (x, y, z) => fc.skull(x, y, z) - 0.0125 - 0.009 * ss(0.05, 0.1, y - H) * ss(-0.06, 0.05, z) + seam(x, z);
    cloth({ solid: crown, hems: [(x, y, z) => y - H - 0.041 - 0.1 * z], thick: 0.0022, back: 0.012, girth: 0.085 }, X(0.1, 0.0085), lines(H, H + 0.15, 0.0085 * s), lines(-0.14, 0.13, 0.0085 * s), 'denim', 'hat'); // prettier-ignore
    const peak = plate(
      (u, v) => {
        const a = (u - 0.5) * 2.05,
          r0 = 0.0785 + 0.0085 * cos(a) ** 2,
          z0 = 0.0045 + cos(a) * (0.0975 - 0.001),
          x0 = sin(a) * r0,
          out = 0.071 * cos(a * 0.86) ** 0.55 * v,
          x = x0 * (1 + 0.1 * v),
          z = z0 + out;
        return [x, H + 0.0505 - 0.012 * v - 5.6 * x * x * (0.55 + 0.45 * v) + 0.006 * cos(a), z];
      },
      near ? 22 : 12,
      near ? 8 : 4,
      0.003,
      { uv: (u, v) => [u * 0.17, v * 0.07] },
    );
    on(peak, 'denim', 'hat', { hem: () => 0.012 });
    on(turned([[0.0005, 0.1395], [0.004, 0.139], [0.0062, 0.1365], [0.0066, 0.134]], { n: 12, m: 4, back: -0.008, deep: 1 }), 'denim', 'hat'); // prettier-ignore
  } else if (head === 'straw') {
    const wave = (a, r) =>
      0.006 * ss(0.1, 0.17, r) * (sin(a * 2 + 0.7) + 0.6 * sin(a * 3)) - 0.01 * ss(0.1, 0.17, r) * cos(a) ** 2;
    on(turned([[0.001, 0.136], [0.03, 0.137], [0.056, 0.134], [0.069, 0.118], [0.0755, 0.085], [0.079, 0.052], [0.088, 0.044], [0.115, 0.04], [0.15, 0.033], [0.166, 0.027]], { bend: wave, n: round, head: fc.skull, m: near ? 13 : 14 }), 'straw', 'hat'); // prettier-ignore
    on(turned([[0.0764, 0.079], [0.0785, 0.066], [0.0806, 0.052]], { n: round, head: fc.skull, clear: 0.0105, m: 2, thick: 0.0015 }), 'linen', 'trim'); // prettier-ignore
  } else if (head === 'field') {
    // the farmers' hat of palm leaf, standing on a ring above the head
    on(turned([[0.001, 0.172], [0.022, 0.17], [0.05, 0.158], [0.074, 0.134], [0.09, 0.112], [0.125, 0.09], [0.17, 0.057], [0.198, 0.03], [0.202, 0.024]], { deep: 1.04, n: round, head: fc.skull, m: near ? 13 : 12 }), 'straw', 'hat'); // prettier-ignore
    on(turned([[0.0765, 0.11], [0.0775, 0.08], [0.0785, 0.052]], { n: round, head: fc.skull, clear: 0.0105, m: 2, thick: 0.002 }), 'straw', 'trim'); // prettier-ignore
  } else if (head === 'bucket') {
    on(turned([[0.001, 0.133], [0.04, 0.1335], [0.066, 0.13], [0.073, 0.12], [0.078, 0.075], [0.0815, 0.046], [0.094, 0.03], [0.117, 0.006], [0.12, 0.002]], { deep: 1.18, n: round, head: fc.skull, m: near ? 13 : 14, thick: 0.0025 }), 'denim', 'hat'); // prettier-ignore
  } else if (head === 'helmet') {
    // open in front, as worn in town: a smooth shell, a soft lining at the edge, a strap under the chin
    const shell = (x, y, z) => ball(x, y, z, 0, H + 0.028, -0.014, 0.108, 0.122, 0.13),
      face = (x, y, z) =>
        z < -0.03 ? 1 : max(hypot(x * 0.55, (y - H + 0.03) * 1.0) - 0.0 - 0.071, 0.0) + (z < 0 ? (0 - z) * 0.9 : 0),
      hems = [(x, y, z) => y - H + 0.062 + 0.035 * ss(-0.02, -0.1, z) * 0, face];
    cloth({ solid: shell, hems, thick: 0.02, back: 0.012, girth: 0.11 }, X(0.14, 0.0105), lines(H - 0.12, H + 0.17, 0.0105 * s), lines(-0.17, 0.14, 0.0105 * s), 'plastic', 'hat'); // prettier-ignore
    const strap = (k) => smooth([[0.081 * k, H - 0.045, 0.004], [0.066 * k, H - 0.075, 0.018], [0.036 * k, H - 0.114, 0.044], [0, H - 0.1235, 0.054]], near ? 10 : 5).map((p) => ({ p, n: unit([p[0], -0.02 + (p[1] - H) * 0.6, 0.02]) })); // prettier-ignore
    for (const k of [1, -1])
      on(ribbon(strap(k), 0.016, 0.002), 'strap', 'gear', {}, [
        ['head', 0.5],
        ['jaw', 0.5],
      ]);
  } else if (head === 'scarf') {
    // laid round the head and over the shoulders, the face free
    const hang = (x, y, z) => {
        const a = atan2(x, z),
          low = ss(H - 0.06, 1.44, y);
        let q = fc.skull(x, y, z) - 0.0135;
        q = melt(q, fc.skin(x, y, z) - 0.008 + 0.05 * max(ss(0.05, 0.038, abs(x)), 0.5 * ss(H - 0.03, H - 0.115, y)), 0.012); // the cheekbones are wider than the skull
        q = melt(q, ball(x, y, z, 0, H - 0.1, 0.004, 0.071, 0.07, 0.078), 0.05);
        q = melt(q, bar(x, y, z, 0, 1.53, -0.012, 0, 1.44, -0.004, 0.077, 0.1), 0.05);
        q = melt(q, both(F.trunk(abs(x), y, z) - 0.024, 1.33 - y, 0.02), 0.06);
        return q + low * (0.0032 * sin(a * 5 + y * 38) + 0.002 * sin(a * 9 - y * 61 + 1));
      },
      open = (x, y, z) => (z < 0.0 ? 0.1 : (hypot(x / 0.063, (y - H + 0.031) / 0.0905) - 1) * 0.06);
    cloth(
      {
        solid: hang,
        hems: [open, (x, y, z) => y - 1.375 + 0.085 * ss(0.02, 0.1, z) * ss(0.13, 0.02, abs(x)) + 0.05 * ss(-0.02, -0.1, z)],
        thick: near ? 0.0022 : 0.006,
        back: 0.012,
        girth: 0.09,
      }, // prettier-ignore; on a coarse net a thin fold comes out through the front
      X(0.2, 0.011),
      lines(1.27, H + 0.15, 0.011 * s),
      lines(-0.17, 0.17, 0.011 * s),
      'linen',
      'hat',
      (p) => {
        const h = ss(1.49, 1.575, p[1] + max(0, p[2]) * 0.35),
          k = ss(1.43, 1.5, p[1]);
        return [[BONE.head, h], [BONE.neck, (1 - h) * k], [BONE.chest, (1 - h) * (1 - k)]]; // prettier-ignore
      },
    );
  }
  if (look.eyes) {
    // sunglasses: two bent lenses, a frame round each, a bridge and the arms to the ears
    const c = [0.0325, H - 0.0035, 0.0905],
      rim = (a, k, grow, dz) => {
        const e = 0.62,
          p = (q) => Math.sign(q) * abs(q) ** e,
          x = c[0] + p(cos(a)) * (0.0265 + grow) * 1,
          y = c[1] + p(sin(a)) * (0.0205 + grow) - 0.0022 * ss(0, 1, sin(a) * -1) * cos(a);
        return [x * k, y, c[2] - 7.5 * max(0, x - 0.012) ** 2 - 0.1 * (c[1] - y) * -0.6 + dz];
      };
    for (const k of [1, -1]) {
      const lens = plate(
        (u, v) => {
          const a = k * u * TAU,
            q = rim(a, k, 0, 0),
            m = [c[0] * k, c[1], c[2] - 7.5 * (c[0] - 0.012) ** 2 + 0.0008];
          return m.map((o, i) => mix(o, q[i], v));
        },
        near ? 26 : 14,
        near ? 4 : 2,
        0.0014,
        { round: true },
      );
      on(lens, 'glass', 'gear');
      const loop = Array.from({ length: (near ? 26 : 14) + 1 }, (_, i, l) => rim((i / (near ? 26 : 14)) * TAU, k, 0.0012, 0.0006)); // prettier-ignore
      on(ribbon(loop.map((p) => ({ p, n: unit([p[0] - c[0] * k, p[1] - c[1], 0.012]) })), 0.0042, 0.0018), 'plastic', 'trim'); // prettier-ignore
      const arm = smooth([[0.0592 * k, H + 0.0075, 0.0762], [0.0665 * k, H + 0.008, 0.066], [0.0735 * k, H + 0.007, 0.03], [0.0745 * k, H + 0.004, -0.004], [0.0745 * k, H - 0.014, -0.022]], near ? 12 : 6); // prettier-ignore
      on(
        ribbon(
          arm.map((p) => ({ p, n: [k, 0, 0.12] })),
          0.0044,
          0.002,
        ),
        'plastic',
        'trim',
      );
    }
    const bridge = smooth(
      [
        [0.0065, H + 0.001, 0.0905],
        [0, H + 0.0035, 0.0955],
        [-0.0065, H + 0.001, 0.0905],
      ],
      6,
    );
    on(
      ribbon(
        bridge.map((p) => ({ p, n: [0, 0.3, 1] })),
        0.004,
        0.002,
      ),
      'plastic',
      'trim',
    );
  }
  // ---- on the back and round the chest ----
  const back = look.back?.kind,
    shell = falls[0]?.shell,
    G = [0, 0, 0],
    trunk = (p) => weigh(p, 'trunk'),
    /** from outside on to the clothes */
    lay = (p, d, off = 0.0085) => {
      if (!shell) return p.map((q, i) => q + d[i] * 0.02);
      for (let t = 0.075; t > -0.03; t -= 0.003) {
        const q = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
        if (shell.at(...q, G) < off) return q;
      }
      return p.map((q, i) => q + d[i] * 0.012);
    };
  const belt = (pts, wide, thick, stuff, slot, steps = 26) => {
    const line = smooth(pts, near ? steps : steps >> 1).map((p) => {
      const d = unit([p[0] * 0.9, 1.6 * ss(1.3, 1.42, p[1]), p[2] + 0.02 > 0 ? 0.12 : -0.12]),
        q = lay(p, d);
      return { p: q, n: d };
    });
    // evened out, so that it does not follow every fold
    for (let r = 0; r < 3; r++) line.forEach((q, i) => i && i < line.length - 1 && (q.p = q.p.map((o, k) => o * 0.5 + (line[i - 1].p[k] + line[i + 1].p[k]) * 0.25))); // prettier-ignore
    const m = ribbon(line, wide, thick);
    hold(m, trunk, null, 0);
    R.hang(m, STUFF[stuff], SLOT[slot], { uv: (i) => m.uvs[i] });
  };
  if (back === 'pack' || back === 'small') {
    const k = back === 'pack' ? 1 : 0.82,
      cy = back === 'pack' ? 1.2 : 1.225,
      z0 = -0.128 - 0.062 * k,
      box = (x, y, z, cx, cy_, cz, a, b, c, r) => {
        const q = [abs(x - cx) - a + r, abs(y - cy_) - b + r, abs(z - cz) - c + r];
        return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - r;
      },
      body = (x, y, z) => {
        const u = y - cy;
        let q = box(x, y, z, 0, cy, z0 - 0.012 * ss(0.1, -0.15, u), 0.142 * k, 0.215 * k, 0.07 * k, 0.05);
        q = melt(q, box(x, y, z, 0, cy - 0.065 * k, z0 - 0.07 * k, 0.108 * k, 0.105 * k, 0.034 * k, 0.026), 0.008);
        q += 0.0015 * Math.exp(-(((u - 0.105 * k) / 0.004) ** 2)); // the zip round the top
        return q - 0.0022 * sin(y * 47 + 3 * sin(x * 19)) * ss(0.02, 0.1, abs(x));
      },
      m = net(body, X(0.18, 0.0135), lines(cy - 0.26, cy + 0.26, 0.0135 * s), lines(-0.33, -0.09, 0.0135 * s), { polish: 2 });
    rigid(m, ['chest', 0.8], ['spine2', 0.2]);
    R.hang(m, STUFF.sport, SLOT.bag, { uv: (i) => [m.P[i * 3] + m.P[i * 3 + 2], m.P[i * 3 + 1]], ao: (i) => 0.75 });
    for (const q of [1, -1])
      belt([[0.062 * q, cy + 0.17 * k, z0 + 0.055], [0.074 * q, 1.43, -0.09], [0.088 * q, 1.458, -0.03], [0.094 * q, 1.42, 0.045], [0.104 * q, 1.33, 0.09], [0.128 * q, 1.22, 0.075], [0.15 * q, 1.13, 0.015], [0.145 * q, cy - 0.13 * k, -0.07], [0.115 * q, cy - 0.17 * k, z0 + 0.04]], near ? 0.043 : 0.043, 0.007, 'strap', 'trim', 34); // prettier-ignore
  } else if (back === 'sling') {
    // a cotton bag on a long strap across the chest
    const m = net((x, y, z) => ball(x, y, z, -0.196, 0.87 + 0.012 * sin(x * 60 + z * 40), -0.025, 0.042, 0.125, 0.128) - 0.004 * sin(z * 70 + y * 25), lines(-0.3, -0.12, 0.012 * s), lines(0.7, 1.02, 0.012 * s), lines(-0.19, 0.15, 0.012 * s)); // prettier-ignore
    rigid(m, ['hips', 0.75], ['thighR', 0.25]);
    R.hang(m, STUFF.linen, SLOT.bag, { uv: (i) => [m.P[i * 3 + 2], m.P[i * 3 + 1]], ao: () => 0.85 });
    belt([[-0.2, 0.96, 0.05], [-0.165, 1.08, 0.09], [-0.05, 1.26, 0.13], [0.055, 1.38, 0.08], [0.092, 1.45, -0.02], [0.07, 1.4, -0.1], [-0.03, 1.25, -0.13], [-0.13, 1.09, -0.11], [-0.2, 0.96, -0.07]], 0.03, 0.0035, 'linen', 'bag', 36); // prettier-ignore
  } else if (back === 'vest') {
    // life jacket: cushions of foam, belts with buckles in front
    // How far the shirt stands off the body, by the way round and the height: the cushions go over all of it, however wide it falls
    const ROUND = 24,
      high = 14,
      worn = R.parts.filter((p) => p.slot === SLOT.top || p.slot === SLOT.legs),
      armhole = (x, y) => 0.172 - 0.035 * ss(1.2, 1.32, y) - abs(x) + max(0, 1.24 - y) * 0.7,
      wide = new Float32Array(ROUND * high).fill(0.022),
      bin = (x, y, z) => [((atan2(x, z) / TAU + 1) * ROUND) % ROUND, max(0, min(high - 1.001, (y - 0.94) / 0.045))];
    const arms = new Set(Object.keys(BONE).filter((k) => /arm|elbow|fore/i.test(k)).map((k) => BONE[k])), // prettier-ignore
      sleeve = (m, i) => [0, 1, 2, 3].reduce((t, e) => t + (arms.has(m.bones[i * 4 + e]) ? m.shares[i * 4 + e] : 0), 0) > 0.25;
    for (const { m } of worn)
      for (let i = 0; i < m.P.length; i += 3) {
        const [x, y, z] = [m.P[i], m.P[i + 1], m.P[i + 2]];
        if (y < 0.93 || y > 1.5 || abs(x) > 0.2 || armhole(x, y) < -0.01 || sleeve(m, i / 3)) continue;
        const [a, b] = bin(x, y, z),
          d = min(0.06, F.trunk(abs(x), y, z));
        for (const e of [0, 1]) for (const f of [0, 1]) { const k = ((Math.floor(a) + e) % ROUND) + ROUND * min(high - 1, Math.floor(b) + f); wide[k] = max(wide[k], d); } // prettier-ignore
      }
    for (let r = 0; r < 2; r++) {
      const w = wide.slice();
      for (let b = 0; b < high; b++)
        for (let a = 0; a < ROUND; a++) {
          const at = (i, j) => w[((a + i + ROUND) % ROUND) + ROUND * max(0, min(high - 1, b + j))];
          wide[a + ROUND * b] = max(w[a + ROUND * b] * 0.9, (2 * at(0, 0) + at(1, 0) + at(-1, 0) + at(0, 1) + at(0, -1)) / 6);
        }
    }
    const stands = (x, y, z) => {
        const [a, b] = bin(x, y, z),
          [i, j] = [Math.floor(a), Math.floor(b)],
          w = (p, q) => wide[((i + p) % ROUND) + ROUND * (j + q)];
        return mix(mix(w(0, 0), w(1, 0), a - i), mix(w(0, 1), w(1, 1), a - i), b - j);
      },
      // at the sides there is hardly any foam, only cloth and the belts, so that the arms can hang
      bare = (x, z) => ss(0.8, 0.97, abs(x) / (hypot(x, z) + 1e-6)),
      puff = (x, y, z) => {
        const u = abs(x),
          rows = 0.007 * abs(sin((y - 0.99) * 21)) ** 0.5,
          split = z > 0 ? 0.013 * Math.exp(-((x / 0.012) ** 2)) : 0;
        return (
          F.trunk(u, y, z) -
          mix(0.014 + stands(x, y, z), 0.038, bare(x, z) * ss(1.06, 1.15, y)) -
          rows * ss(1.42, 1.38, y) +
          split
        );
      },
      hems = [
        (x, y) => y - 0.985,
        (x, y, z) => (y < 1.3 ? 0.1 : (hypot(x / 0.082, (z + 0.03 - (y - 1.47) * 0.4) / (z > 0 ? 0.13 : 0.06)) - 1) * 0.07),
        armhole,
      ];
    const m = cloth({ solid: puff, hems, thick: 0.024, back: 0.016, girth: 0.15 }, X(0.26, 0.0135), lines(0.95, 1.52, 0.0135 * s), lines(-0.24, 0.26, 0.0135 * s), 'sport', 'bag', trunk); // prettier-ignore
    if (shell) shell.add(m.P, m.N);
    // what of the shirt lies well under it is left out: nothing can come through while both move. Not
    // near the armholes: raised arms pull the shirt out there
    const under = (P, i) => hems.every((h, k) => h(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) > [0.012, 0.035, 0.085][k]);
    for (const p of worn) {
      const { P, I } = p.m,
        keep = [];
      for (let i = 0; i < I.length; i += 3) if (![0, 1, 2].every((k) => under(P, I[i + k]))) keep.push(I[i], I[i + 1], I[i + 2]);
      p.m = { ...p.m, I: keep };
    }
    for (const y of [1.055, 1.19]) {
      const ring = Array.from({ length: 29 }, (_, i) => {
        const a = (i / 28) * TAU,
          d = unit([sin(a), 0, cos(a)]);
        // from outside on to the cushions, over the whole width of the belt
        let t = 0.32;
        while (t > 0.08 && min(...[-0.017, 0, 0.017].map((h) => puff(d[0] * t, y + h, d[2] * t))) > 0.0055) t -= 0.002;
        return { p: [d[0] * t, y, d[2] * t], n: d };
      });
      for (let r = 0; r < 2; r++) ring.forEach((q, i) => (q.p = q.p.map((o, k) => max(abs(o), abs(o * 0.5 + (ring[(i + 27) % 28].p[k] + ring[(i + 1) % 28].p[k]) * 0.25)) * Math.sign(o)))); // prettier-ignore
      ring[28] = ring[0];
      const b = ribbon(ring, 0.034, 0.003);
      hold(b, trunk, null, 0);
      R.hang(b, STUFF.strap, SLOT.trim, { uv: (i) => b.uvs[i] });
      const z = ring[0].p[2],
        buckle = net((x, y_, z_) => max(abs(x) - 0.03, abs(y_ - y) - 0.021, abs(z_ - z - 0.004) - 0.007), lines(-0.036, 0.036, 0.006), lines(y - 0.027, y + 0.027, 0.006), lines(z - 0.012, z + 0.02, 0.005)); // prettier-ignore
      rigid(buckle, [y > 1.1 ? 'chest' : 'spine1', 1]);
      R.hang(buckle, STUFF.plastic, SLOT.trim, { uv: () => [0, 0] });
    }
  }
}
