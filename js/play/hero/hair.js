// Hair: a close cap over the skull that carries the drawing of the strands, and locks laid over it that give it depth and an outline.
// Each style says which way the hair runs from its root, how thick it lies and how long the locks are.
import {
  PI,
  TAU,
  abs,
  acos_,
  atan2,
  clamp,
  cross,
  curve,
  dot,
  hypot,
  mad,
  max,
  min,
  mix,
  sin,
  cos,
  square,
  ss,
  sub,
  unit,
} from './maths.js';
import { BODY, BONE } from './rig.js';
import { BALL, HEAD, rim } from './face.js';
import { lines, net, slope } from './mesh.js';
import { chart } from './chart.js';
import { ball, melt } from './shapes.js';

const H = HEAD[1],
  MID = [0, H + 0.018, -0.02]; // the middle of the skull
// height of the hairline round the head, from the forehead (0) past the ear to the nape (pi)
const LINE = curve([[0, 0.0645], [0.45, 0.063], [0.72, 0.054], [0.93, 0.04], [1.08, 0.01], [1.2, -0.02], [1.34, -0.024], [1.44, 0.024], [1.62, 0.031], [1.82, 0.026], [2.0, -0.022], [2.2, -0.046], [2.6, -0.06], [3.15, -0.063]], 200); // prettier-ignore
/** metres above the hairline (roughly), negative on bare skin */
export const above = (x, y, z, fem = 0) => {
  const a = atan2(abs(x), z);
  return (y - H - LINE(a) + 0.003 * fem * ss(1, 0, a) - 0.006 * (1 - fem) * Math.exp(-(((a - 0.72) / 0.2) ** 2))) * 0.8;
};
/** metres from the hairline, square to it: beside the ear it runs steeply, and straight up is a long way round */
const inside = (x, y, z, fem) => {
  const a = atan2(abs(x), z),
    steep = (LINE(a + 0.03) - LINE(a - 0.03)) / 0.06 / 0.088;
  return above(x, y, z, fem) / hypot(1, steep);
};
// ways to lay strands out flat: from or to a point on the skull, or away from a parting
const polar = (k, girth = 0.075, twist = 0) => {
  const a = square([0, 1, 0.01], k),
    b = cross(k, a);
  return (p) => {
    const q = unit(sub(p, MID)),
      t = acos_(dot(q, k));
    return [(atan2(dot(q, b), dot(q, a)) + twist * t) * girth, t * 0.092, girth];
  };
};
const G = [0, 0, 0, 1];
export const STYLES = {
  buzz: { thick: () => 0.0024, from: unit([0.1, 0.85, -0.5]), locks: 0 },
  short: {
    from: unit([0.16, 0.86, -0.42]),
    twist: 0.5,
    thick: (x, y, z) => mix(0.0055, 0.0175, ss(0.02, 0.075, y - H)) + 0.004 * ss(0.02, 0.07, z),
    locks: 340,
    long: (r, y, z) => mix(0.034, 0.058, ss(0.02, 0.08, y)) * (0.65 + 0.7 * r) * (1 + 0.1 * ss(0.0, 0.07, z)),
    lift: 0.75,
    width: 0.0125,
    // over the forehead it falls to one side
    way: (d, p) => mad(d, [0.55, 0.15, 0.25], ss(0.02, 0.08, p[2]) * ss(0.03, 0.07, p[1] - H)),
  },
  crop: {
    // brushed up in front, short at the sides
    from: unit([0.1, 0.8, -0.55]),
    thick: (x, y, z) => mix(0.0028, 0.02, ss(0.035, 0.08, y - H)) + 0.008 * ss(0.0, 0.07, z) * ss(0.05, 0.08, y - H),
    locks: 400,
    only: 0.04,
    long: (r, y, z) => 0.034 * (0.7 + 0.6 * r) * (1 + 0.3 * ss(0, 0.06, z)),
    lift: 1.1,
    width: 0.0135,
    way: (d, p) => mad(d, [0.25, 0.75, -0.2], ss(0.03, 0.08, p[2])),
  },
  bun: {
    to: [0, 0.052, -0.098],
    thick: () => 0.0085,
    locks: 150,
    long: () => 0.16,
    lift: 0.1,
    width: 0.017,
    bun: true,
    wisps: 5,
  },
  tail: {
    to: [0, 0.045, -0.1],
    thick: () => 0.0085,
    locks: 150,
    long: () => 0.16,
    lift: 0.1,
    width: 0.017,
    tail: 0.27,
    wisps: 4,
  },
  long: { part: 0.018, thick: (x, y) => mix(0.011, 0.0145, ss(0.04, 0.09, y - H)), locks: 190, long: (r) => 0.27 + 0.07 * r, lift: 0.18, width: 0.030, falls: true }, // prettier-ignore
  bob: { part: -0.02, thick: (x, y) => mix(0.013, 0.0165, ss(0.04, 0.09, y - H)), locks: 175, long: (r) => 0.138 + 0.022 * r, lift: 0.22, width: 0.028, falls: true }, // prettier-ignore
};

/** C: what build.js hands on. Hangs the parts on the rack and returns the soft bones: [{ bone, parent, at, tip }] */
export function hair(C, STUFF, SLOT) {
  const { look, detail, fc, R, sh: s, rnd, b, falls } = C,
    kind = look.hair?.kind ?? 'short';
  if (kind === 'none' || look.covered) return [];
  const st = STYLES[kind],
    fem = b.fem,
    hat = look.head?.brim ?? 9, // a hat presses the hair flat from this height up
    k = st.to ? unit(sub([st.to[0], H + st.to[1], st.to[2]], MID)) : (st.from ?? [0, 1, 0]),
    sign = st.to ? -1 : 1,
    thick = (x, y, z) => {
      const e = above(x, y, z, fem),
        t = st.thick(x, y, z) * ss(-0.004, 0.022, e);
      return min(t, mix(0.03, 0.0035, ss(hat - 0.034, hat - 0.006, y - H)));
    },
    soft = [],
    skull = (x, y, z) => fc.skull(x, y, z),
    // as in head() of build.js
    bare = (x, y, z) =>
      y < 1.61
        ? melt(fc.skin(x, y, z), C.F.neck(abs(x), y, z) + 0.05 * min(1, max(0, (y - 1.56) / 0.05)) ** 2, 0.02)
        : fc.skin(x, y, z);
  // the direction in which hair runs at p on the skull with normal n
  const flow = (p, n) => {
    let d;
    if (st.part !== undefined) {
      // the parting ends at the crown: behind it the hair fans out and falls straight over the nape, or it would gape there
      const back = ss(-0.03, -0.075, p[2]),
        side = back ? clamp((p[0] - st.part * (1 - back)) / (0.001 + 0.11 * back), -1, 1) : p[0] > st.part ? 1 : -1,
        low = ss(0.07, 0.02, p[1] - H);
      d = [
        side * (0.25 + ss(0.03, 0.09, p[1] - H)) * (1 - 0.5 * back),
        -0.35 - 1.1 * max(low, back),
        -0.35 * ss(-0.02, 0.08, p[2]) - 0.5 * back * ss(0.06, 0.1, p[1] - H),
      ];
    } else {
      d = mad(k, unit(sub(p, MID)), -dot(k, unit(sub(p, MID)))).map((q) => -q * sign);
      if (st.twist) d = mad(d, cross(n, d), st.twist);
      d = unit(d);
      if (st.way) d = st.way(d, p);
    }
    return square(unit(d), n);
  };
  const out = (p) => {
    slope(skull, p[0], p[1], p[2], G);
    return [G[0], G[1], G[2]];
  };
  // ---- the cap ----
  const g = (st.falls ? 0.013 : 0.0115) * s, // it hardly shows below the locks
    lid = net(
      (x, y, z) => {
        const s = skull(x, y, z) - thick(x, y, z) * 0.82,
          e = above(x, y, z, fem);
        // at its edge it stays a hair's breadth above the skin until it has thinned out: where it dived under, the skin would cut it off
        return e > 0.03 || e < -0.03 ? s : min(s, bare(x, y, z) - 0.0013 * ss(-0.012, -0.006, e));
      },
      lines(-0.105, 0.105, g),
      lines(H - 0.1, H + 0.14, g),
      lines(-0.14, 0.12, g),
      {
        keep: (x, y, z) => above(x, y, z, fem) > -0.008,
      },
    );
  // a parting runs straight, and there the hair lies to neither side
  if (st.part !== undefined) {
    const { P, I } = lid,
      top = (i) => P[i * 3 + 1] > MID[1],
      off = (i) => P[i * 3] - st.part;
    for (let i = 0; i < P.length / 3; i++) if (top(i) && abs(off(i)) < g * 0.5) P[i * 3] = st.part;
    // no triangle may reach across: half-way the strands of both sides would cancel out, a black spot
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < I.length; i++) {
        const a = I[i],
          b = I[i % 3 === 2 ? i - 2 : i + 1];
        if (top(a) && top(b) && off(a) * off(b) < -1e-12) P[(abs(off(a)) < abs(off(b)) ? a : b) * 3] = st.part;
      }
  }
  const flat =
      st.part !== undefined
        ? (r, p) => [atan2(p[2] + 0.02, p[1] - MID[1]) * 0.09, abs(p[0] - st.part) + max(0, MID[1] - p[1]), 0.09]
        : (
            (f) => (r, p) =>
              f(p)
          )(polar(k, 0.075, st.twist ?? 0)),
    n = lid.P.length / 3;
  lid.bones = new Uint8Array(n * 4).fill(BONE.head);
  lid.shares = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) lid.shares[i * 4] = 1;
  const cap = chart(lid, () => 0, flat),
    at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]],
    ways = cap.from1.map((_, i) => {
      const p = at(cap.P, i),
        n = at(cap.N, i);
      return st.part !== undefined && abs(p[0] - st.part) < 1e-5 && p[2] > -0.04 ? square([0, 0.7, -1], n) : flow(p, n);
    });
  R.hang(cap, STUFF.hair, SLOT.hair, {
    uv: (i) => cap.uvs[i],
    way: (i) => ways[i],
    hem: (i) => max(0, inside(...at(cap.P, i), fem) + 0.004),
    extra: () => 0,
    ao: (i) => 0.55 + 0.35 * ss(0, 0.02, above(...at(cap.P, i), fem)),
  });
  // ---- locks ----
  const W = { P: [], N: [], I: [], uv: [], way: [], id: [], ao: [], bones: [], shares: [], kind: [] };
  /** pts: [{ p, n, w: half the width, b: [[bone, share], ...], ao }] from root to tip */
  const lock = (pts, sort = 1) => {
    const m = pts.length,
      id = (rnd() * 255) | 0,
      lean = (rnd() - 0.5) * 0.16, // no two catch the light alike
      first = W.P.length / 3;
    pts.forEach((q, i) => {
      const t = unit(sub(pts[min(m - 1, i + 1)].p, pts[max(0, i - 1)].p)),
        side = unit(cross(t, q.n)),
        B = q.b ?? [[BONE.head, 1]];
      for (const e of [-1, 0, 1]) {
        W.P.push(...q.p.map((a, j) => a + side[j] * e * q.w + q.n[j] * (e ? -0.12 : 0.1) * q.w));
        W.N.push(...unit(q.n.map((a, j) => a + side[j] * (e * 0.3 + lean))));
        W.uv.push([e, i / (m - 1)]);
        W.way.push(t);
        W.id.push(id);
        W.kind.push(sort);
        W.ao.push(q.ao ?? 0.6 + 0.4 * (i / (m - 1)));
        for (let j = 0; j < 4; j++) (W.bones.push(B[j]?.[0] ?? 0), W.shares.push(B[j]?.[1] ?? 0));
      }
      if (i) for (const e of [0, 1]) {
          const a = first + (i - 1) * 3 + e;
          W.I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        } // prettier-ignore
    });
  };
  const roots = (count, ok) => {
    // evenly over the skull, a little shaken
    const out_ = [],
      all = count * 2.1;
    for (let i = 0; i < all; i++) {
      const y = 1 - (2 * (i + 0.5)) / all,
        a = i * 2.399963 + rnd() * 0.5,
        r = Math.sqrt(1 - y * y),
        d = [cos(a) * r, y, sin(a) * r];
      let t = 0.06;
      for (let j = 0; j < 9; j++) t -= skull(MID[0] + d[0] * t, MID[1] + d[1] * t, MID[2] + d[2] * t);
      const p = mad(MID, d, t);
      if (above(...p, fem) > 0.003 && ok(p)) out_.push(p);
    }
    return out_;
  };
  // far off only hair that hangs needs its locks: fewer, and broader for it
  const few = detail > 0.7 ? 1 : detail > 0.3 ? (st.falls ? 0.8 : 0.85) : st.falls ? 0.26 : 0,
    broad = few < 0.3 ? 2 : 1,
    steps = detail > 0.7 ? (st.falls ? 0.75 : 1) : 0.6;
  // chains for hair that falls free of the head
  const chains = [];
  const chain = (points, parent) => {
    const c = points.slice(0, -1).map((p, i) => ({
      bone: BODY + soft.length + i,
      parent: i ? BODY + soft.length + i - 1 : parent,
      at: p,
      tip: points[i + 1],
    }));
    soft.push(...c);
    chains.push(c);
    return c;
  };
  if (st.falls) {
    const low = -(st.long(0.5) - 0.025); // as far down as the lowest locks reach: what hangs below a chain would swing too far
    for (const a of [0.95, 1.55, 2.15, 2.8]) for (const m of [1, -1]) {
        const x = Math.sin(a) * 0.083 * m,
          z = Math.cos(a) * 0.088 - 0.012;
        chain([[x, H - 0.045, z], [x, H + mix(-0.045, low - 0.06, 0.5), z], [x, H + low - 0.06, z]], BONE.head);
      } // prettier-ignore
  }
  const onChains = (p) => {
    // held by the two nearest chains, more and more by their lower bones
    const t = ss(H - 0.03, H - 0.075, p[1]);
    if (t <= 0 || !st.falls) return [[BONE.head, 1]];
    const D = chains.map((c) => [c, hypot(p[0] - c[0].at[0], p[2] - c[0].at[2])]).sort((a, b) => a[1] - b[1]),
      u = D[1][1] / (D[0][1] + D[1][1] + 1e-6),
      e = ss(D[0][0][1].at[1] + 0.03, D[0][0][1].at[1] - 0.03, p[1]),
      main = u * t;
    return [[BONE.head, 1 - t], [D[0][0][0].bone, main * (1 - e)], [D[0][0][1].bone, main * e], [D[1][0][e > 0.5 ? 1 : 0].bone, (1 - u) * t]]; // prettier-ignore
  };
  if (few && st.locks)
    for (const r0 of roots(st.locks * few, (p) => p[1] - H > (st.only ?? -1) && p[1] - H < hat - 0.012)) {
      const r = rnd(),
        edge = st.falls || st.to ? 1 : ss(0.001, 0.02, inside(...r0, fem)), // at the temples and the nape hair grows finer and shorter
        L = st.long(r, r0[1] - H, r0[2]) * mix(0.55, 1, edge),
        m = max(3, Math.round((st.falls ? 9 : st.to ? 7 : 3.4) * steps)),
        pts = [];
      let p = r0,
        nn = out(p),
        d = flow(p, nn);
      const tilt = (rnd() - 0.5) * (st.falls ? 0.35 : 0.2); // more, and short hair looks woven
      d = unit(mad(d, cross(nn, d), tilt));
      const under = rnd(); // some lie deeper than others
      for (let i = 0; i <= m; i++) {
        const t = i / m,
          // a lock comes out from under the others: along a parting its root would stand up as a ledge
          rise = st.part !== undefined ? mix(0.55, 1, ss(0, 0.3, t)) : 1,
          high =
            (thick(...p) * mix(0.55, 1.08, under) + 0.0015) * rise +
            L * st.lift * 0.3 * t * t * (0.5 + r) * mix(0.3, 1, ss(0.01, 0.07, p[1] - H));
        const place = p;
        nn = out(p);
        const free = st.falls ? ss(H - 0.02, H - 0.07, p[1]) : 0;
        pts.push({ p: free > 0.99 ? place : mad(place, nn, high * (1 - free * 0.4)), n: nn, w: broad * st.width * 0.5 * mix(0.8, 1, sin(t * PI)) * mix(1, st.falls ? 0.85 : 0.55, t ** 3) * (0.8 + 0.5 * r) * mix(0.5, 1, edge), b: onChains(place), ao: mix(0.5, 1, under) * mix(0.75, 1, ss(0, 0.3, t)) }); // prettier-ignore
        if (i === m) break;
        const l = L / m;
        let w = flow(p, nn);
        w = unit(mad(w, cross(nn, w), tilt * (1 - t)));
        if (st.to && hypot(...sub(p, [st.to[0], H + st.to[1], st.to[2]])) < 0.03) break;
        if (free > 0)
          w = unit([
            w[0] * (1 - free) + 0.0,
            w[1] * (1 - free) - free,
            w[2] * (1 - free) - (0.12 + 0.55 * ss(-0.02, 0.03, p[2])) * free,
          ]);
        d = unit(mad(mul_(d, 0.35), w, 0.65));
        p = mad(p, d, l);
        // back on to the skull, or clear of the neck once below it
        const e = skull(...p),
          // behind the ears it falls straight from the widest part of the head: pressed to the skull it would be waisted there
          plumb = st.falls ? ss(-0.03, -0.065, p[2]) * ss(H + 0.035, H + 0.005, p[1]) : 0;
        if (free < 1) p = mad(p, out(p), -e * (1 - free) * (e > 0 ? 1 - plumb : 1));
        if (free > 0) {
          const [cx, cz] = [0, -0.02],
            q = hypot(p[0] - cx, p[2] - cz),
            least = 0.079 + 0.012 * ss(H - 0.09, H - 0.18, p[1]) + (r - 0.5) * 0.012;
          if (q < least) ((p[0] = cx + ((p[0] - cx) / q) * least), (p[2] = cz + ((p[2] - cz) / q) * least));
          // it frames the face, it does not hang over it
          if (p[2] > 0.02) p[0] = Math.sign(p[0] || 1) * max(abs(p[0]), 0.064 + 0.1 * (p[2] - 0.02));
          // and lies on the shoulders and on what is worn there
          const deep = p[1] < H - 0.1 && falls[0].shell ? falls[0].shell.at(...p, G) - 0.007 - 0.006 * r : 0;
          if (deep < 0) p = mad(p, [G[0], G[1] * 0.3, G[2]], min(0.03, -deep));
        }
      }
      lock(pts);
    }
  // Under the fewer locks of people further off lies a curtain of broad ones, edge over edge, or one looks through between them
  if (st.falls && detail < 0.7)
    for (const far of [0, 1])
      for (let i = 0; i < 13; i++) {
        const a = (i / 6 - 1) * 1.98 + PI + (rnd() - 0.5) * 0.1 + far * 0.15,
          r = rnd(),
          L = st.long(r) - 0.06 + 0.025 * far,
          pts = [];
        for (let j = 0; j <= 7; j++) {
          const t = j / 7,
            y = H + 0.012 - L * t,
            R0 = 0.083 + 0.006 * far + 0.01 * ss(H - 0.06, H - 0.17, y) - 0.006 * ss(0.8, 1, t);
          let p = [sin(a) * R0, y, cos(a) * R0 * 1.05 - 0.016];
          // on the skull it lies on the skull
          for (let n_ = 0; n_ < 3 && y > H - 0.075; n_++) {
            const e = skull(...p);
            if (e < 0.006) p = mad(p, [sin(a), 0, cos(a)], 0.006 - e);
          }
          if (p[2] > 0.02) p[0] = Math.sign(p[0]) * max(abs(p[0]), 0.066 + 0.1 * (p[2] - 0.02));
          const deep = y < H - 0.1 && falls[0].shell ? falls[0].shell.at(...p, G) - 0.006 - 0.003 * far : 0;
          if (deep < 0) p = mad(p, [G[0], G[1] * 0.3, G[2]], min(0.03, -deep));
          pts.push({ p, n: unit([sin(a), 0.1, cos(a)]), w: 0.0195 * mix(1, 0.7, t ** 4), b: onChains(p), ao: 0.55 + 0.25 * far });
        }
        lock(pts);
      }
  // ---- what is tied at the back ----
  if (st.to) {
    const K = mad(MID, k, 0.112),
      a = square([0, 1, 0.01], k),
      c = cross(k, a);
    if (st.bun) {
      const mid = mad(K, k, 0.016),
        knot = (x, y, z) => {
          const q = sub([x, y, z], mid),
            u = dot(q, k),
            r = hypot(dot(q, a), dot(q, c));
          return (hypot(u / 0.027, r / 0.037) - 1) * 0.029 - 0.0014 * sin(atan2(dot(q, a), dot(q, c)) * 3 + u * 130);
        },
        ball_ = net(
          knot,
          lines(-0.06, 0.06, g),
          lines(mid[1] - 0.05, mid[1] + 0.05, g),
          lines(mid[2] - 0.055, mid[2] + 0.055, g),
        );
      ball_.bones = new Uint8Array((ball_.P.length / 3) * 4).fill(BONE.head);
      ball_.shares = Float32Array.from({ length: (ball_.P.length / 3) * 4 }, (_, i) => (i % 4 ? 0 : 1));
      const around = (p) => {
        const q = sub(p, mid),
          f = atan2(dot(q, a), dot(q, c)),
          t = dot(q, k);
        return unit(mad(mad(mul_(a, cos(f)), c, -sin(f)), k, 0.25 * cos(f * 2) - t * 6));
      };
      const w = Array.from({ length: ball_.P.length / 3 }, (_, i) => around(at(ball_.P, i)));
      R.hang(ball_, STUFF.hair, SLOT.hair, {
        uv: (i) => { const q = sub(at(ball_.P, i), mid); return [dot(q, k) + 0.5 * hypot(dot(q, a), dot(q, c)), 0.3]; },
        way: (i) => w[i],
        hem: () => 0.05,
        extra: () => 0,
        ao: (i) => 0.55 + 0.45 * ss(-0.01, 0.02, dot(sub(at(ball_.P, i), mid), k)),
      }); // prettier-ignore
      if (few) for (let i = 0; i < 26 * few; i++) {
          const f0 = rnd() * TAU,
            t0 = (rnd() - 0.35) * 0.9,
            turn = 1.6 + rnd() * 1.4,
            pts = [];
          for (let j = 0; j <= 7; j++) {
            const f = f0 + (turn * j) / 7,
              t = t0 + 0.35 * sin(f * 1.5 + i),
              nn = unit(mad(mad(mul_(a, sin(f) * cos(t)), c, cos(f) * cos(t)), k, sin(t))),
              r = 0.0385 - 0.009 * abs(sin(t)) + rnd() * 0.0012;
            pts.push({ p: mad(mid, nn, r), n: nn, w: 0.0062 * (0.4 + 0.6 * sin((j / 7) * PI)), ao: 0.85 });
          }
          lock(pts);
        } // prettier-ignore
    }
    if (st.tail) {
      // out of the band a little up and back, then down
      const L = st.tail,
        O = mad(MID, k, 0.106),
        path = (t) => [
          0,
          O[1] + 0.02 * sin(min(1, t / 0.2) * PI * 0.62) - L * max(0, t - 0.03) ** 1.3,
          O[2] - 0.03 * ss(0, 0.2, t) + 0.04 * ss(0.25, 1, t),
        ],
        c4 = chain([0, 0.27, 0.52, 0.76, 1].map(path), BONE.head),
        N_ = Math.round(70 * max(few, 0.35));
      for (let i = 0; i < N_; i++) {
        const f = i * 2.4 + rnd(),
          r0 = Math.sqrt((i + 0.5) / N_),
          end = 0.8 + 0.2 * rnd(),
          pts = [];
        for (let j = 0; j <= 9; j++) {
          const t = (j / 9) * end,
            q = path(t),
            to = path(t + 0.02),
            run = unit([0, to[1] - q[1], to[2] - q[2]]),
            up = [0, run[2], -run[1]],
            fat = 0.0075 + 0.0155 * ss(0, 0.17, t) * (1 - 0.75 * ss(0.4, 1.05, t)),
            nn = [cos(f), up[1] * sin(f), up[2] * sin(f)],
            x = [];
          c4.forEach((e, z) => {
            const s0 = z * 0.25,
              w = max(0, 1 - abs(t - s0 - 0.13) / 0.25);
            if (w > 0) x.push([e.bone, w]);
          });
          if (t < 0.13) x.push([BONE.head, 1 - t / 0.13]);
          const sum = x.reduce((u, e) => u + e[1], 0);
          pts.push({ p: [q[0] + nn[0] * fat * r0 * 1.15, q[1] + nn[1] * fat * r0, q[2] + nn[2] * fat * r0], n: nn, w: 0.008 * (0.5 + 0.5 * ss(0, 0.25, t)) * mix(1, 0.6, t), b: x.map((e) => [e[0], e[1] / sum]).slice(0, 4), ao: 0.45 + 0.55 * r0 }); // prettier-ignore
        }
        lock(pts);
      }
      // the band
      const ring = net(
        (x, y, z) => melt(ball(x, y, z, O[0], O[1] + 0.003, O[2] - 0.004, 0.0125, 0.0125, 0.0085), 9, 0.001),
        lines(-0.02, 0.02, 0.005 * s),
        lines(O[1] - 0.02, O[1] + 0.024, 0.005 * s),
        lines(O[2] - 0.022, O[2] + 0.014, 0.005 * s),
      );
      ring.bones = new Uint8Array((ring.P.length / 3) * 4).fill(BONE.head);
      ring.shares = Float32Array.from({ length: (ring.P.length / 3) * 4 }, (_, i) => (i % 4 ? 0 : 1));
      R.hang(ring, STUFF.rubber, SLOT.trim, { uv: () => [0, 0] });
    }
    // a few short ones that have come loose at the temples and the nape
    if (few > 0.6) for (let i = 0; i < st.wisps; i++) {
        const back = i % 2,
          m = i % 4 < 2 ? 1 : -1,
          a0 = back ? 2.75 + rnd() * 0.3 : 0.98 + rnd() * 0.2,
          y0 = H + LINE(a0) + 0.006,
          L = back ? 0.028 : 0.05 + 0.03 * rnd(),
          pts = [];
        let q = [Math.sin(a0) * 0.07 * m, y0, Math.cos(a0) * 0.085 - 0.012];
        for (let j = 0; j < 12; j++) q = mad(q, out(q), -skull(...q));
        for (let j = 0; j <= 5; j++) {
          const t = j / 5,
            nn = out(q);
          pts.push({ p: mad(q, nn, 0.0035 + 0.004 * t + 0.004 * sin(t * 4 + i)), n: nn, w: 0.0021 * (1 - 0.6 * t), ao: 0.9 });
          q = mad(q, [0.02 * m * (back ? 0.2 : 0.15), -1, back ? -0.1 : -0.18 + 0.3 * t], L / 5);
          q = mad(q, out(q), -min(0, skull(...q)));
        }
        lock(pts);
      } // prettier-ignore
  }
  // ---- lashes ----
  if (detail > 0.7)
    for (const m of [1, -1])
      for (const up of [1, -1]) {
        const pts = 14,
          first = W.P.length / 3;
        for (let i = 0; i <= pts; i++) {
          const u = mix(-0.93, 0.99, i / pts),
            x = 0.0318 + fc.wide * u,
            [hi, lo] = fc.lids(x),
            y = up > 0 ? hi : lo,
            z = rim(fc.skin, x, y, BALL + 0.0012, 0.0012),
            L = (up > 0 ? mix(0.0052, 0.0082, fem) * (0.65 + 0.35 * ss(-0.6, 0.7, u)) : 0.0028 * mix(0.5, 1, fem)) * ss(-1, -0.6, u),
            root = [x * m, y + H, z + 0.0002],
            out = u * 0.5 + 0.1,
            bone = [[BONE[(up > 0 ? 'lid' : 'sag') + (m > 0 ? 'L' : 'R')], 1]],
            // forward from the edge of the lid first, then in a curve upwards
            curl = up > 0 ? [[0, 0, 0], [0.16 * out, -0.03, 0.34], [0.55 * out, 0.12, 0.72], [out, 0.5, 0.92]] : [[0, 0, 0], [0.16 * out, -0.05, 0.3], [0.5 * out, -0.25, 0.65], [0.8 * out, -0.55, 0.85]]; // prettier-ignore
          curl.forEach((c, e) => {
            W.P.push(root[0] + c[0] * m * L, root[1] + c[1] * L, root[2] + c[2] * L);
            W.N.push(0, 0.3 * up, 0.95);
            W.uv.push([(i / pts) * 4, e / 3]);
            W.way.push(unit([c[0] * m + 0.01, c[1], c[2] + 0.1]));
            W.id.push(0);
            W.kind.push(2);
            W.ao.push(0.6);
            for (let j = 0; j < 4; j++) (W.bones.push(bone[j]?.[0] ?? 0), W.shares.push(bone[j]?.[1] ?? 0));
          });
          if (i) for (let e = 0; e < 3; e++) { const a = first + i * 4 - 4 + e; W.I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
        }
      } // prettier-ignore
  if (W.P.length)
    R.hang({ P: Float32Array.from(W.P), N: Float32Array.from(W.N), I: W.I, bones: Uint8Array.from(W.bones), shares: Float32Array.from(W.shares) }, STUFF.hair, SLOT.hair, {
      uv: (i) => W.uv[i],
      way: (i) => W.way[i],
      hem: (i) => W.id[i] / 4000,
      extra: (i) => W.kind[i],
      ao: (i) => clamp(W.ao[i]),
    }); // prettier-ignore
  return soft;
}
const mul_ = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
