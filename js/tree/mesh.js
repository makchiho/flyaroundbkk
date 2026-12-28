// Wood and leaves into triangles. A limb is one tube from where it leaves its mother branch to its tip: it begins inside the mother, bends out of her
// direction, is thickest at the collar and borrows her roundness there, so that no seam shows. Bark runs along the limb at its true size.
import { add, mul, dot, cross, len, unit, mix, lerp, clamp, smooth, UP, TAU } from './maths.js';
export const COLS = 8,
  ROWS = 4;
/** corners of a tile on the sheet of leaves (tools/leaves.py), w tiles wide */
export const tile = (i, w = 1) => [
  ((i % COLS) + 0.004) / COLS,
  (Math.floor(i / COLS) + 0.004) / ROWS,
  ((i % COLS) + w - 0.004) / COLS,
  (Math.floor(i / COLS) + 0.996) / ROWS,
];
// a bit of the banana leaf that is green all over, for blades and skins that need no picture of their own
const [bu, bv, bu1, bv1] = tile(23);
export const GREEN = (x, y) => [lerp(bu, bu1, lerp(0.457, 0.487, x)), lerp(bv, bv1, lerp(0.3, 0.6, y))];
const BARK = 0.8; // metres of bark on one tile of the sheet of barks
// what a weight of the model may cost. edge: length of a side of a tube, thin: limbs below this radius are left out, skip: every so manieth node
export const WEIGHTS = [
  { edge: 0.17, most: 20, least: 3, thin: 0.014, fine: 0.5, fold: true },
  { edge: 0.24, most: 12, least: 3, thin: 0.03, fine: 0.5, fold: false },
  { edge: 0.5, most: 7, least: 3, thin: 0.07, fine: 1.2, fold: false },
];
/** for phones: the model at arm's length may cost some 15,000 triangles there */
export const lighten = () => Object.assign(WEIGHTS[0], { edge: 0.36, most: 10, thin: 0.045, fine: 1.1, fold: false, slim: true });
/** which weights are asked for: phones never have all three made at once (js/trees.js). A weight left out is null */
export const wanted = { weights: [0, 1, 2] };
// the way a curve goes at b, between a and c: whichever is nearer counts for more. Where a short step meets a long one it must not swing past
const heading = (a, b, c) => {
  const x = add(b, a, -1),
    y = add(c, b, -1);
  return unit(add(mul(x, 1 / Math.max(1e-6, dot(x, x))), y, 1 / Math.max(1e-6, dot(y, y))));
};
/** the way of a limb: [{ p, r, m }], m: how much it still belongs to its mother (0..1), with her axis a -> b and radius R */
export function way(N, limb) {
  const P = [],
    { at, from } = limb;
  let mother = null;
  if (from >= 0) {
    const F = N[from],
      C = N[at[0]],
      heir = F.kids.reduce((a, k) => (N[k].r > N[a].r ? k : a), F.kids[0]),
      axis = unit(add(N[heir].p, F.up >= 0 ? N[F.up].p : F.p, -1)),
      gap = len(add(C.p, F.p, -1)),
      p0 = add(F.p, axis, -Math.min(F.r * 0.9, gap * 0.4)),
      t0 = mul(axis, gap * 0.9),
      t1 = mul(at.length > 1 ? heading(F.p, C.p, N[at[1]].p) : C.d, gap * 0.8),
      n = C.r < 0.012 ? 1 : F.r > 0.05 ? 4 : F.r > 0.02 ? 3 : 2;
    mother = { p: F.p, axis, R: F.r };
    for (let i = 0; i < n; i++) {
      const q = i / n,
        q2 = q * q,
        q3 = q2 * q,
        p = add(add(add(mul(p0, 2 * q3 - 3 * q2 + 1), t0, q3 - 2 * q2 + q), C.p, 3 * q2 - 2 * q3), t1, q3 - q2),
        v = add(p, F.p, -1),
        off = len(add(v, axis, -dot(v, axis))) / Math.max(F.r, 0.004);
      // where it is still inside her it must not come out at her far side
      const along = clamp(dot(v, axis) / gap),
        R = lerp(F.r, N[heir].r, along);
      // thickest just where it comes out, and hardly so where two of the same size part
      P.push({
        p,
        r: Math.min(C.r * (1 + 0.7 * (1 - C.r / F.r) * Math.exp(-(((off - 1.1) / 0.45) ** 2))), 0.93 * R + off * F.r * 0.8),
      });
    }
  }
  for (const j of at) P.push({ p: N[j].p, r: N[j].r });
  P.mother = mother;
  return P;
}
// between the nodes the limb is a curve, not a corner
const between = (P, i, t) => {
  const b = P[i].p,
    c = P[i + 1].p,
    way = add(c, b, -1),
    l = len(way),
    u = i ? heading(P[i - 1].p, b, c) : unit(way),
    v = i < P.length - 2 ? heading(b, c, P[i + 2].p) : unit(way),
    t2 = t * t,
    t3 = t2 * t;
  return add(add(mul(b, 2 * t3 - 3 * t2 + 1), u, l * (t3 - 2 * t2 + t)), add(mul(c, 3 * t2 - 2 * t3), v, l * (t3 - t2)));
};
export class Mesh {
  constructor(light, weight, H) {
    Object.assign(this, { light, w: WEIGHTS[weight], weight, H, p: [], n: [], u: [], l: [], k: [], I: [], tubes: 0, cards: 0 });
  }
  // one corner. rank: which go first when the model hands over to a lighter one (0) and which last (1)
  vert(q, N, uv, L, tone, flex, kind, dry, rank) {
    const s8 = (x) => Math.max(-127, Math.min(127, Math.round(x * 127))),
      c8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    this.p.push(q[0], q[1], q[2]);
    this.n.push(s8(N[0]), s8(N[1]), s8(N[2]), s8(rank));
    this.u.push(Math.round(clamp(uv[0]) * 65535), Math.round(clamp(uv[1]) * 65535));
    this.l.push(c8(L[1] * 0.5 + 0.5), c8(L[2] * 0.5 + 0.5), c8(L[3] * 0.5 + 0.5), c8(L[0]));
    this.k.push(c8(tone), c8(flex), kind, c8(dry));
  }
  /**
   * P: [{ p, r }]; o.bark: sort of bark; o.flex: 0 stiff .. 1; o.swell(angle, height above ground, r): radius of a trunk with its roots;
   * o.rank: when it goes
   */
  tube(P, { bark = 0, flex = 0, swell, rank = 1, sides, fine, skin } = {}) {
    const W = this.w,
      m = P.length;
    let rMax = 0;
    for (const q of P) rMax = Math.max(rMax, q.r);
    if (rMax < W.thin || m < 2) return;
    // rings: at every node, and between them where the limb is thick enough for its bends to be seen
    const Q = [],
      K = [];
    fine ??= rMax > 0.1 ? Math.max(W.fine, rMax * 0.95) : 9;
    const arm = !this.weight && !W.slim,
      // lighter models leave out nodes that lie close together
      drop = this.weight === 2 ? 1.6 : this.weight ? 0.8 : rMax < 0.02 ? (arm ? 0.25 : 0.5) : arm && rMax < 0.06 ? 0.12 : 0;
    let since = 0,
      last = null; // the way the limb went at the last node that was kept
    for (let i = 0; i < m; i++) {
      if (i) since += len(add(P[i].p, P[i - 1].p, -1));
      const next = i < m - 1 ? unit(add(P[i + 1].p, P[i].p, -1)) : null,
        turn = last && next ? dot(last, next) : 1;
      // a node may go where the limb runs straight; where it bends it stays, or the bend becomes a corner
      if (i && next && !(P.mother && i < 4 && !this.weight && rMax > 0.03))
        if (since < drop * (turn > 0.97 ? 2.2 : turn > 0.88 || rMax < 0.025 ? 1 : 0.45)) continue;
      since = 0;
      last = next;
      K.push(P[i]);
    }
    for (let i = 0; i < K.length; i++) {
      Q.push(K[i]);
      if (this.weight || i === K.length - 1 || (drop && !arm)) continue;
      const { r } = K[i],
        way = (j) => unit(add(K[j + 1].p, K[j].p, -1)),
        l = len(add(K[i + 1].p, K[i].p, -1)),
        turn = i ? dot(way(i - 1), way(i)) : 1,
        on = i < K.length - 2 ? dot(way(i), way(i + 1)) : 1,
        k = Math.min(6, Math.floor(l / (r > 0.06 || swell ? fine : 9))),
        // a limb that bends here or at the next node gets the curve too, however thin: at arm's length every corner shows. Most of the bend
        // lies close to the nodes, and so do these rings
        bend = !arm || k > 2 || r < 0.007 || l < 0.05 ? 1 : Math.min(turn, on),
        ts =
          bend < 0.9
            ? [0.12, 0.35, 0.65, 0.88]
            : bend < 0.98
              ? [0.2, 0.8]
              : Array.from({ length: k }, (_, j) => (j + 1) / (k + 1));
      for (const t of ts) Q.push({ p: between(K, i, t), r: lerp(r, K[i + 1].r, t) });
    }
    const S = sides ?? Math.round(clamp((TAU * rMax) / (W.edge * (rMax > 0.1 ? 1.35 : 1)), W.least, W.most)),
      n = Q.length,
      reps = Math.max(1, Math.round((TAU * rMax * (swell ? 0.8 : 1)) / BARK)),
      M = P.mother,
      b0 = this.p.length / 3,
      V = [],
      D = [];
    // round the foot of a trunk the corners stand closer where its roots go out
    let turn = Array.from({ length: S + 1 }, (_, j) => j / S);
    if (swell?.crowd) {
      const sum = [0];
      for (let i = 0; i < 360; i++) sum.push(sum[i] + swell.crowd(-((i + 0.5) / 360) * TAU));
      let i = 0;
      turn = turn.map((q) => {
        while (i < 359 && sum[i + 1] < q * sum[360]) i++;
        return (i + (q * sum[360] - sum[i]) / (sum[i + 1] - sum[i])) / 360;
      });
    }
    let X = null,
      v = this.tubes++ * 0.37; // no two limbs show the same stretch of bark
    v -= Math.floor(v);
    for (let i = 0; i < n; i++) {
      const d = unit(add(Q[Math.min(n - 1, i + 1)].p, Q[Math.max(0, i - 1)].p, -1));
      D.push(d);
      if (!X) X = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : UP;
      X = unit(add(X, d, -dot(X, d)));
      const Y = cross(d, X),
        row = [];
      for (let j = 0; j <= S; j++) {
        const a = turn[j] * TAU,
          e = add(mul(X, Math.cos(a)), Y, Math.sin(a)),
          r = swell ? swell(Math.atan2(e[2], e[0]), Q[i].p[1], Q[i].r) : Q[i].r;
        let p = add(Q[i].p, e, r);
        // on the inner side of a tight bend a ring must not dip below the one before it, or the bark folds over itself
        if (i && r > 0.05) {
          const u = V[i - 1][j].p,
            under = dot(add(p, u, -1), D[i - 1]);
          if (under < 0) p = add(p, D[i - 1], 0.01 - under);
        }
        row.push({ p, e });
      }
      V.push(row);
    }
    for (let i = 0; i < n; i++) {
      if (i) v += (len(add(Q[i].p, Q[i - 1].p, -1)) * reps) / (TAU * Math.max(0.012, (Q[i].r + Q[i - 1].r) / 2));
      const L = this.light(Q[i].p, [0, 0, 0], Q[i].r);
      for (let j = 0; j <= S; j++) {
        let { p, e } = V[i][j];
        if (swell) {
          // the slope of the flutes and of the spreading foot
          const s = add(V[i][(j + 1) % S || (j + 1 > S ? 1 : 0)].p, V[i][j ? j - 1 : S - 1].p, -1),
            t = add(V[Math.min(n - 1, i + 1)][j].p, V[Math.max(0, i - 1)][j].p, -1),
            c = unit(cross(s, t));
          e = dot(c, e) < 0 ? mul(c, -1) : c;
        }
        if (M) {
          // near the mother: her roundness, so that light passes from her to the limb without a crease
          const q = add(p, M.p, -1),
            out = add(q, M.axis, -dot(q, M.axis)),
            k = 1 - smooth(0.9, 1.9, len(out) / M.R);
          if (k > 0) e = unit(add(mul(e, 1 - 0.85 * k), unit(out), 0.85 * k));
        }
        const f = flex * (0.35 + 0.65 * (i / (n - 1)));
        // skin: green stalks, stems and fruit are lit like leaves
        if (skin) this.vert(p, e, GREEN(j / S, (i / 4) % 1), L, skin.tone, f, 0, skin.dry || 0, rank);
        else this.vert(p, e, [(turn[j] * reps) / 16, v / 256], L, 0.5, f, 40 + 20 * bark, 0, rank);
      }
      if (i) {
        const b = b0 + (i - 1) * (S + 1);
        for (let j = 0; j < S; j++) this.I.push(b + j, b + j + S + 1, b + j + 1, b + j + 1, b + j + S + 1, b + j + S + 2);
      }
    }
  }
  /** a card that hangs on its twig: foot, Y along it (its whole length), X half its width, face the way it looks */
  card(c) {
    const [u0, v0, u1, v1] = tile(c.tile),
      L = this.light(add(c.foot, c.Y, 0.55), c.N, 0),
      um = (u0 + u1) / 2,
      b = this.p.length / 3,
      put = (x, y, uv, N) => this.vert(add(add(c.foot, c.Y, y), c.X, x), N, uv, L, c.tone, c.flex, 0, c.dry || 0, c.rank);
    // one leaf in three is enough: the flat ones between them do not show
    if (this.w.fold && this.cards++ % 3 === 0) {
      // folded along the twig like a half open book, and the tip hangs a little
      const f = unit(cross(c.X, c.Y)),
        up = f[1] < 0 ? mul(f, -1) : f,
        w = len(c.X),
        l = len(c.Y),
        at = (x, y, uv) => {
          const p = add(add(add(c.foot, c.Y, y), c.X, x), up, w * (0.16 - 0.34 * Math.abs(x)) * (c.bend ?? 1) - l * 0.1 * y * y);
          this.vert(p, unit(add(c.N, c.X, (x * 0.3) / w)), uv, L, c.tone, c.flex * (0.6 + 0.4 * y), 0, c.dry || 0, c.rank);
        };
      at(-1, 0, [u0, v1]);
      at(0, 0, [um, v1]);
      at(1, 0, [u1, v1]);
      at(-1, 1, [u0, v0]);
      at(0, 1, [um, v0]);
      at(1, 1, [u1, v0]);
      this.I.push(b, b + 1, b + 4, b, b + 4, b + 3, b + 1, b + 2, b + 5, b + 1, b + 5, b + 4);
    } else {
      put(-1, 0, [u0, v1], c.N);
      put(1, 0, [u1, v1], c.N);
      put(1, 1, [u1, v0], c.N);
      put(-1, 1, [u0, v0], c.N);
      this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  /** a strip of a frond: four corners */
  quad(q) {
    const m = mul(add(add(q.p[0], q.p[1]), add(q.p[2], q.p[3])), 0.25),
      L = this.light(m, q.N, 0),
      b = this.p.length / 3;
    q.p.forEach((v, i) => this.vert(v, q.Ns?.[i] || q.N, q.uv[i], L, q.tone, q.flex, q.kind || 0, q.dry || 0, q.rank ?? 1));
    this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  done() {
    const n = this.p.length / 3;
    return {
      p: new Float32Array(this.p),
      n: new Int8Array(this.n),
      u: new Uint16Array(this.u),
      l: new Uint8Array(this.l),
      k: new Uint8Array(this.k),
      i: n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I),
    };
  }
}
// ---- light: how much gets through to a point from every side, kept as an average and a direction ----
const DIRS = Array.from({ length: 18 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 18,
    a = i * 2.39996,
    q = Math.sqrt(1 - y * y);
  return [Math.cos(a) * q, y, Math.sin(a) * q];
});
/** leaves: [{ p, a }] places and area of the foliage; R, H: how far the tree reaches */
export function lightField(leaves, R, H, thick = 0.36) {
  const G = 28;
  R *= 1.05;
  const cell = [(2 * R) / G, (H * 1.05) / G],
    d = new Float32Array(G * G * G),
    V = cell[0] * cell[1] * cell[0],
    at = (x, y, z) => {
      const i = Math.floor((x + R) / cell[0]),
        j = Math.floor(y / cell[1]),
        k = Math.floor((z + R) / cell[0]);
      return i < 0 || j < 0 || k < 0 || i >= G || j >= G || k >= G ? -1 : (j * G + k) * G + i;
    };
  for (const { p, a } of leaves) {
    const i = at(p[0], p[1], p[2]);
    if (i >= 0) d[i] += a / V;
  }
  const st = Math.min(cell[0], cell[1]) * 1.05,
    known = new Map();
  return (p, N) => {
    const o = add(p, N, st * 0.35),
      // one number: a tree asks some ten thousand times, and as many strings are megabytes
      key = ((Math.round(o[0] * 8) + 4096) * 8192 + Math.round(o[1] * 8) + 4096) * 8192 + Math.round(o[2] * 8) + 4096,
      old = known.get(key);
    if (old) return old;
    let a = 0;
    const b = [0, 0, 0];
    for (const w of DIRS) {
      let s = 0;
      for (let i = 0; i < 26; i++) {
        const k = st * (i + 0.6),
          j = at(o[0] + w[0] * k, o[1] + w[1] * k, o[2] + w[2] * k);
        if (j < 0) break;
        s += d[j];
      }
      const t = Math.exp(-s * st * thick);
      a += t / 18;
      for (let c = 0; c < 3; c++) b[c] += (3 * t * w[c]) / 18;
    }
    const r = [a, b[0], b[1], b[2]];
    known.set(key, r);
    return r;
  };
}
