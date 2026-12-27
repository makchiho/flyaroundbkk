// A tree put together by hand, for the kinds that do not branch: stems, fronds and leaves are named once and go into the three weights together.
import { add, mul, dot, cross, len, unit, mix, lerp, clamp, Luck, UP, TAU } from './maths.js';
import { Mesh, lightField, tile, GREEN, wanted } from './mesh.js';
export class Model {
  constructor(H, seed) {
    this.H = H;
    this.T = new Luck(seed);
    this.tubes = [];
    this.cards = [[], [], []];
    this.quads = [[], [], []];
  }
  /** w: the weights it is part of */
  tube(P, o = {}, w = [0, 1, 2]) {
    this.tubes.push({ P, o, w });
  }
  card(c, w) {
    for (const i of w) this.cards[i].push(c);
  }
  quad(q, w) {
    for (const i of w) this.quads[i].push(q);
  }
  finish(thick) {
    const B = { r: 0, y: 0 },
      see = (p) => {
        B.r = Math.max(B.r, Math.hypot(p[0], p[2]));
        B.y = Math.max(B.y, p[1]);
      },
      leaves = [];
    for (const c of this.cards[1]) {
      for (const [x, y] of [
        [0, 1],
        [0.7, 0.7],
        [-0.7, 0.7],
      ])
        see(add(add(c.foot, c.Y, y), c.X, x));
      const a = len(c.X) * len(c.Y) * 0.9;
      for (const q of [0.3, 0.6, 0.9]) leaves.push({ p: add(c.foot, c.Y, q), a: a / 3 });
    }
    for (const q of this.quads[1]) {
      q.p.forEach(see);
      leaves.push({
        p: mul(add(add(q.p[0], q.p[1]), add(q.p[2], q.p[3])), 0.25),
        a: len(cross(add(q.p[1], q.p[0], -1), add(q.p[3], q.p[0], -1))) * 0.55,
      });
    }
    const light = lightField(leaves, B.r, B.y, thick),
      out = [0, 1, 2].map((w) => {
        if (!wanted.weights.includes(w)) return null;
        const M = new Mesh(light, w, this.H);
        for (const t of this.tubes) if (t.w.includes(w)) M.tube(t.P, t.o);
        for (const c of this.cards[w]) M.card(c);
        for (const q of this.quads[w]) M.quad(q);
        return M.done();
      });
    return { r: B.r, y: B.y, arm: out[0], near: out[1], mid: out[2] };
  }
}
export const way2 = (points, radius) =>
  points.map((p, i) => ({ p, r: typeof radius === 'function' ? radius(i / (points.length - 1)) : radius[i] }));

/**
 * A frond: a stalk bent by its own weight with leaflets left and right. At arm's length every leaflet is a blade of its own, further away the frond is
 * a pair of strips with its picture on them.
 * o: { base, az, el (angle above the level), L, W, droop, tile (two wide), blades: pairs of leaflets, dry, tone, fold, lift, ruffle }
 */
export function frond(M, o) {
  const T = M.T,
    n = 12,
    P = [o.base],
    D = [],
    side = [-Math.sin(o.az), 0, Math.cos(o.az)],
    tone = o.tone ?? T.u(0.3, 0.75),
    dry = o.dry ?? 0,
    twist = T.u(-0.35, 0.35);
  let e = o.el;
  for (let i = 0; i < n; i++) {
    const d = [Math.cos(o.az) * Math.cos(e), Math.sin(e), Math.sin(o.az) * Math.cos(e)];
    D.push(d);
    P.push(add(P[i], d, o.L / n));
    e = Math.max(-1.45, e - o.droop * ((i + 1) / n) * (2 / n));
  }
  D.push(D[n - 1]);
  // left and right of the stalk; a long frond turns on edge toward its end
  const frame = (i) => {
    const u0 = cross(side, D[i]),
      up = u0[1] < 0 ? mul(u0, -1) : u0,
      a = twist * (i / n);
    return [add(mul(side, Math.cos(a)), up, Math.sin(a)), add(mul(up, Math.cos(a)), side, -Math.sin(a))];
  };
  M.tube(
    P.filter((_, i) => i % 2 === 0).map((p, i) => ({ p, r: lerp(o.stalk ?? 0.03, 0.006, i / (n / 2)) })),
    { skin: { tone: 0.72, dry }, flex: 0.5, sides: 4 },
    [0],
  );
  // from further off the bare foot of the stalk is one flat strip, or the heart of the palm would be a hole of sky
  if (o.blades) {
    const a = P[0],
      b = P[Math.ceil(n * 0.25)],
      wide = Math.max(0.05, (o.stalk ?? 0.03) * 1.8),
      [S, U] = frame(1);
    M.quad(
      {
        p: [add(a, S, -wide * 1.6), add(a, S, wide * 1.6), add(b, S, wide * 0.6), add(b, S, -wide * 0.6)],
        N: U,
        uv: [GREEN(0, 0), GREEN(1, 0), GREEN(1, 1), GREEN(0, 1)],
        tone: 0.72,
        flex: 0.2,
        dry,
      },
      [1, 2],
    );
  }
  if (o.blades) {
    for (let k = 0; k < o.blades; k++) {
      const s = lerp(o.first ?? 0.14, 0.995, (k + 0.5) / o.blades),
        i = Math.min(n - 1, Math.floor(s * n)),
        t = s * n - i,
        p = mix(P[i], P[i + 1], t),
        [S, U] = frame(i),
        env = Math.pow(Math.sin(Math.PI * Math.min(1, 0.17 + 0.78 * s)), 0.65);
      for (const g of [-1, 1]) {
        if (T.r() < (dry ? 0.35 : 0.03)) continue; // the wind has taken some
        const ahead = lerp(0.35, 1.05, s) + T.u(-0.1, 0.1),
          l = o.W * 1.12 * env * T.u(0.86, 1.08),
          lift = (o.lift ?? 0.12) + (o.ruffle ?? 0.1) * T.u(-1, 1),
          d0 = unit(add(add(mul(S, g * Math.cos(ahead)), D[i], Math.sin(ahead)), U, lift)),
          d1 = unit(add(d0, UP, -(o.hang ?? 0.55) * T.u(0.7, 1.3) - dry)),
          m = add(p, d0, l * 0.5),
          q = add(m, d1, l * 0.5),
          w = mul(unit(add(D[i], d0, -dot(D[i], d0))), (o.blade ?? 0.028) * (0.6 + 0.4 * env)),
          N0 = unit(cross(w, d0)),
          N = N0[1] < 0 ? mul(N0, -1) : N0,
          uv = (x, y) => GREEN(x, y),
          c = { N: unit(add(N, UP, 0.35)), tone: clamp(tone + T.u(-0.12, 0.12)), flex: 0.35 + 0.65 * s, dry };
        M.quad(
          {
            ...c,
            p: [add(p, w, -0.45), add(m, w, -1), add(m, w), add(p, w, 0.45)],
            uv: [uv(0, 0), uv(0, 0.5), uv(1, 0.5), uv(1, 0)],
          },
          [0],
        );
        M.quad({ ...c, p: [add(m, w, -1), q, q, add(m, w)], uv: [uv(0, 0.5), uv(0.5, 1), uv(0.5, 1), uv(1, 0.5)] }, [0]);
      }
    }
  }
  const [u0, v0, u1, v1] = tile(o.tile, 2),
    vm = (v0 + v1) / 2;
  for (const [segs, w] of [
    [6, o.blades ? [1] : [0, 1]],
    [3, [2]],
  ])
    for (const g of [-1, 1]) {
      const E = Array.from({ length: segs + 1 }, (_, k) => {
        const i = Math.round((k / segs) * n),
          [S, U] = frame(Math.min(i, n)),
          f = (o.fold ?? 0.42) + 0.22 * (k / segs) + dry * 0.6;
        return {
          p: P[i],
          q: add(add(P[i], S, g * o.W * Math.cos(f)), U, -o.W * Math.sin(f)),
          N: unit(add(add(U, S, g * 0.45), UP, 0.25)),
        };
      });
      for (let k = 0; k < segs; k++) {
        const a = k / segs,
          b = (k + 1) / segs,
          ve = g > 0 ? v1 : v0;
        M.quad(
          {
            p: [E[k].p, E[k + 1].p, E[k + 1].q, E[k].q],
            uv: [
              [lerp(u0, u1, a), vm],
              [lerp(u0, u1, b), vm],
              [lerp(u0, u1, b), ve],
              [lerp(u0, u1, a), ve],
            ],
            N: E[k].N,
            tone,
            flex: 0.25 + 0.75 * b,
            dry,
          },
          w,
        );
      }
    }
  return P;
}
/** a leaf in one piece on its stalk, such as the banana's */
export function sheetLeaf(M, o) {
  const T = M.T,
    P = [o.base],
    D = [],
    n = 6,
    side = [-Math.sin(o.az), 0, Math.cos(o.az)],
    [u0, v0, u1, v1] = tile(23),
    um = (u0 + u1) / 2;
  let e = o.el;
  for (let i = 0; i < n; i++) {
    const d = [Math.cos(o.az) * Math.cos(e), Math.sin(e), Math.sin(o.az) * Math.cos(e)];
    D.push(d);
    P.push(add(P[i], d, o.L / n));
    e = Math.max(-1.4, e - o.droop * ((i + 1) / n) * (2 / n));
  }
  D.push(D[n - 1]);
  const roll = T.u(-0.5, 0.5);
  for (const [skip, w] of [
    [1, [0, 1]],
    [2, [2]],
  ])
    for (const g of [-1, 1])
      for (let i = 0; i < n; i += skip) {
        const at = (j) => {
            const u = cross(side, D[j]),
              up = u[1] < 0 ? mul(u, -1) : u,
              f = (o.fold ?? 0.2) + 0.35 * (j / n) + g * roll * 0.5;
            return {
              p: P[j],
              q: add(add(P[j], side, g * o.W * Math.cos(f)), up, -o.W * Math.sin(f) + (g * roll > 0 ? 0.04 : 0)),
              N: unit(add(add(up, side, g * 0.4), UP, 0.2)),
            };
          },
          A = at(i),
          B = at(i + skip),
          va = lerp(v1, v0, i / n),
          vb = lerp(v1, v0, (i + skip) / n),
          ue = g > 0 ? u1 : u0;
        M.quad(
          {
            p: [A.p, B.p, B.q, A.q],
            uv: [
              [um, va],
              [um, vb],
              [ue, vb],
              [ue, va],
            ],
            Ns: [A.N, B.N, B.N, A.N],
            N: A.N,
            tone: o.tone,
            flex: 0.3 + 0.6 * (i / n),
            dry: o.dry ?? 0,
          },
          w,
        );
      }
}
export { add, mul, dot, cross, len, unit, mix, lerp, clamp, UP, TAU };
