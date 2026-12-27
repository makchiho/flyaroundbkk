// Hair of passers-by: one closed shape with soft edges, on which the shader draws the strands, and loose ends only at the tips. The player's
// own (js/play/hero/hair.js) is laid lock by lock; with the few locks that somebody two to ten metres away can afford one looks between them.
// make(look, detail, { hair: mane }) finds it. Same terms as there: hands parts to the rack, returns the soft bones of what hangs.
import { PI, TAU, abs, atan2, clamp, cross, dot, hypot, mad, max, min, mix, sin, cos, square, ss, sub, unit, acos_ } from '../../play/hero/maths.js'; // prettier-ignore
import { BODY, BONE } from "../../play/hero/rig.js";
import { HEAD } from "../../play/hero/face.js";
import { lines, net, slope } from "../../play/hero/mesh.js";
import { chart } from "../../play/hero/chart.js";
import { melt, both } from "../../play/hero/shapes.js";
import { STYLES, above as edge } from "../../play/hero/hair.js";

const H = HEAD[1],
  MID = [0, H + 0.018, -0.02],
  at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]],
  // how the surface rises and falls across the strands: tresses two to four centimetres wide, never quite parallel
  tress = (u, v) =>
    0.6 * sin(u * 310 + 1.7 * sin(v * 19 + u * 30)) +
    0.4 * sin(u * 168 + 1.1 + 2.2 * sin(v * 11));

export function mane(C, STUFF, SLOT) {
  const { look, detail, fc, R, rnd, b, falls } = C,
    kind = look.hair?.kind ?? "short";
  if (kind === "none" || look.covered) return [];
  const st = STYLES[kind],
    fem = b.fem,
    fine = detail > 0.3,
    g = fine ? 0.0104 : 0.0158,
    hat = look.head?.brim ?? 9,
    k = st.to
      ? unit(sub([st.to[0], H + st.to[1], st.to[2]], MID))
      : (st.from ?? [0, 1, 0]),
    ka = square([0, 1, 0.01], k),
    kb = cross(k, ka),
    G = [0, 0, 0, 1],
    soft = [],
    skull = (x, y, z) => fc.skull(x, y, z),
    shell = falls[0].shell,
    long = st.falls ? st.long(0.5) : 0,
    low = H - long; // where the tips are
  // Swept back or parted, the hairline is an arch over the forehead, highest beside the parting, and thins out over two centimetres;
  // cut to a fringe it is thicker and ends sooner
  const swept = st.to || st.part !== undefined,
    thin = swept ? 0.4 : 0.75,
    above = (x, y, z, f) => {
      const e = edge(x, y, z, f);
      return swept
        ? e -
            0.017 *
              ss(0.058, 0.0, abs(x - (st.part ?? 0) * 0.7)) *
              ss(0.03, 0.07, z)
        : e -
            0.004 *
              ss(0.02, 0.06, z) *
              (1 + sin(x * 95 + 1) + 0.6 * sin(x * 210));
    };
  // flat: u across the strands, v along them, in metres
  const flat = (x, y, z) => {
    if (st.part === undefined) {
      const q = unit(sub([x, y, z], MID)),
        t = acos_(clamp(dot(q, k), -1, 1));
      return [
        (atan2(dot(q, kb), dot(q, ka)) + (st.twist ?? 0) * t) * 0.075,
        t * 0.092,
        0.075,
      ];
    }
    // combed from the parting over the side of the head, and straight down from there
    return [
      atan2(
        z + 0.02,
        hypot(x - st.part, max(0, y - MID[1]) * ss(-0.085, -0.01, z)),
      ) * 0.09,
      abs(x - st.part) + max(0, MID[1] - y),
      9,
    ];
  };
  const flow = (p, n) => {
    let d;
    if (st.part !== undefined) {
      const side = p[0] > st.part ? 1 : -1,
        free = ss(H + 0.0, H - 0.06, p[1]);
      d = [side * (0.25 + ss(0.03, 0.09, p[1] - H)) * (1 - free), -0.35 - 1.1 * ss(0.07, 0.02, p[1] - H), -0.35 * ss(-0.02, 0.08, p[2]) * (1 - free)]; // prettier-ignore
    } else {
      const q = unit(sub(p, MID));
      d = mad(k, q, -dot(k, q)).map((e) => (st.to ? e : -e));
      if (st.twist) d = mad(d, cross(n, d), st.twist);
      d = unit(d);
      if (st.way) d = st.way(d, p);
    }
    return square(unit(d), n);
  };
  const thick = (x, y, z) => {
    const e = above(x, y, z, fem),
      [u, v] = flat(x, y, z),
      t =
        st.thick(x, y, z) *
        (st.part === undefined && !st.to ? 1.12 : 1) *
        ss(-0.004, swept ? 0.04 : 0.024, e);
    return min(
      t * (1 + 0.16 * tress(u, v)),
      mix(0.03, 0.0035, ss(hat - 0.034, hat - 0.006, y - H)),
    );
  };
  // ---- the cap, and for long hair what hangs from it, in one ----
  const tip = (x, z) =>
    low + 0.011 * sin(x * 61 + 1) + 0.008 * sin((x + z) * 143);
  const hangs = (x, y, z) => {
    if (y > H + 0.06) return 9;
    const [u, v] = flat(x, y, z),
      up = max(0, y - tip(x, z)),
      full = ss(0, 0.09, up),
      wave = 0.0022 * tress(u, v) * ss(0, 0.05, H + 0.03 - y),
      // round the head and the neck, a little wider towards the shoulders
      wide =
        0.0915 +
        0.012 * ss(H - 0.02, H - 0.1, y) * full +
        (st.part < 0 ? 0.006 : 0) * ss(H, H - 0.08, y);
    let s = hypot(x, (z + 0.018) / 1.06) - wide - wave;
    // it frames the face and leaves the throat free
    s = both(s, z - mix(-0.045, 0.036, ss(0.056, 0.07, abs(x))), 0.008);
    // on the shoulders and the back it lies on what is worn there
    if (shell && y < H - 0.085) {
      const d = shell.at(x, y, z, G);
      s = melt(
        s,
        both(
          d - 0.004 - 0.013 * full - wave,
          max(abs(x) - 0.1 + 0.02 * ss(0.12, 0, up), z - 0.0),
          0.012,
        ),
        0.015,
      );
    }
    return both(both(s, tip(x, z) - y, 0.006), y - H - 0.05, 0.01);
  };
  // near its edge it stays a little above the skin until it has thinned out; where the two meet, the coarse skin would come through in spikes
  const clear = fine ? 0.0022 : 0.003,
    cap = (x, y, z) => {
      const q = skull(x, y, z) - thick(x, y, z),
        e = above(x, y, z, fem);
      return e > 0.04 || e < -0.03 ? q : min(q, fc.skin(x, y, z) - clear * ss(-0.014, -0.006, e));
    },
    lid = net(
      st.falls ? (x, y, z) => melt(cap(x, y, z), hangs(x, y, z), 0.006) : cap,
      lines(-0.135, 0.135, g),
      lines(st.falls ? low - 0.03 : H - 0.1, H + 0.14, g),
      lines(st.falls ? -0.235 : -0.14, 0.125, g),
      {
        keep: (x, y, z) => above(x, y, z, fem) > -0.004 || (!!st.falls && y < H + 0.06 && skull(x, y, z) > 0.0035 && !(shell && y < H - 0.085 && shell.at(x, y, z, G) < -0.002)),
      }, // prettier-ignore
    );
  // chains for hair that falls free of the head
  const chains = [],
    chain = (points, parent) => {
      const c = points.slice(0, -1).map((p, i) => ({ bone: BODY + soft.length + i, parent: i ? BODY + soft.length + i - 1 : parent, at: p, tip: points[i + 1] })); // prettier-ignore
      soft.push(...c);
      chains.push(c);
      return c;
    };
  if (st.falls)
    for (const a of [0.95, 1.55, 2.15, 2.8])
      for (const m of [1, -1]) {
        const x = sin(a) * 0.083 * m,
          z = cos(a) * 0.088 - 0.012,
          y1 = low + 0.025 - 0.06;
        chain([[x, H - 0.045, z], [x, mix(H - 0.045, y1, 0.5), z], [x, y1, z]], BONE.head); // prettier-ignore
      }
  const onChains = (p) => {
    const t = ss(H - 0.03, H - 0.075, p[1]);
    if (t <= 0 || !st.falls) return [[BONE.head, 1]];
    const D = chains
        .map((c) => [c, hypot(p[0] - c[0].at[0], p[2] - c[0].at[2])])
        .sort((q, r) => q[1] - r[1]),
      u = D[1][1] / (D[0][1] + D[1][1] + 1e-6),
      e = ss(D[0][0][1].at[1] + 0.03, D[0][0][1].at[1] - 0.03, p[1]),
      main = u * t;
    return [[BONE.head, 1 - t], [D[0][0][0].bone, main * (1 - e)], [D[0][0][1].bone, main * e], [D[1][0][e > 0.5 ? 1 : 0].bone, (1 - u) * t]]; // prettier-ignore
  };
  // hangs every corner of a net on bones
  const tie = (m, on) => {
    const n = m.P.length / 3;
    m.bones = new Uint8Array(n * 4);
    m.shares = new Float32Array(n * 4);
    for (let i = 0; i < n; i++)
      on(at(m.P, i)).forEach(
        ([bone, w], j) => (
          (m.bones[i * 4 + j] = bone),
          (m.shares[i * 4 + j] = w)
        ),
      );
    return m;
  };
  const sheet = chart(tie(lid, onChains), () => 0, (_, p) => flat(...p)), // prettier-ignore
    ways = sheet.from1.map((_, i) => flow(at(sheet.P, i), at(sheet.N, i))),
    // behind, long hair has no hairline: thinned out there, the skin of the nape would show in a row of dots
    free = (p) =>
      st.falls && (p[2] < -0.02 || (above(...p, fem) < 0.02 && skull(...p) > max(0, thick(...p)) + clear + 0.003)) ? 1 : 0;
  R.hang(sheet, STUFF.hair, SLOT.hair, {
    uv: (i) => sheet.uvs[i],
    way: (i) => ways[i],
    // the shader thins it out towards an edge: at the hairline, and further up from the tips
    hem: (i) => {
      const p = at(sheet.P, i);
      return max(
        max(0, above(...p, fem) + 0.004) * thin,
        free(p) ? 0.004 + 0.25 * max(0, p[1] - tip(p[0], p[2])) : 0,
      );
    },
    extra: () => 0,
    ao: (i) => {
      const p = at(sheet.P, i),
        [u, v] = flat(...p);
      return (
        (0.72 + 0.16 * tress(u, v)) *
        (free(p) ? 1 : 0.8 + 0.2 * ss(0, 0.02, above(...p, fem)))
      );
    },
  });
  // ---- loose ends ----
  const W = {
    P: [],
    N: [],
    I: [],
    uv: [],
    way: [],
    id: [],
    ao: [],
    bones: [],
    shares: [],
  };
  const lock = (pts) => {
    const m = pts.length,
      id = (rnd() * 255) | 0,
      first = W.P.length / 3;
    pts.forEach((q, i) => {
      const t = unit(sub(pts[min(m - 1, i + 1)].p, pts[max(0, i - 1)].p)),
        side = unit(cross(t, q.n)),
        B = q.b ?? [[BONE.head, 1]];
      for (const e of [-1, 0, 1]) {
        W.P.push(
          ...q.p.map(
            (a, j) => a + side[j] * e * q.w + q.n[j] * (e ? -0.12 : 0.1) * q.w,
          ),
        );
        W.N.push(...unit(q.n.map((a, j) => a + side[j] * e * 0.3)));
        W.uv.push([e, i / (m - 1)]);
        W.way.push(t);
        W.id.push(id);
        W.ao.push(q.ao ?? 0.85);
        for (let j = 0; j < 4; j++)
          (W.bones.push(B[j]?.[0] ?? 0), W.shares.push(B[j]?.[1] ?? 0));
      }
      if (i)
        for (const e of [0, 1]) {
          const a = first + (i - 1) * 3 + e;
          W.I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        }
    });
  };
  if (st.falls) {
    const n = fine ? 34 : 24;
    for (let i = 0; i < n; i++) {
      const a = PI + ((i + rnd() * 0.7) / (n - 1) - 0.5) * 3.7,
        top = 0.05 + 0.03 * rnd(),
        end = 0.02 * rnd() - 0.004,
        pts = [];
      for (let j = 0; j <= 4; j++) {
        const p = [0, 0, 0];
        p[1] = low + mix(top, -end, j / 4);
        // outwards until it lies on the closed hair
        let r = 0.06;
        for (let e = 0; e < 8; e++)
          r -= clamp(
            hangs(sin(a) * r, max(p[1], low + 0.03), cos(a) * r - 0.018),
            -0.02,
            0.02,
          );
        p[0] = sin(a) * r;
        p[2] = cos(a) * r - 0.018;
        pts.push({
          p,
          n: unit([sin(a), 0.1, cos(a)]),
          w: 0.0125 * mix(1, 0.7, j / 4),
          b: onChains(p),
        });
      }
      if (
        pts.every(
          (q) => q.p.every(Number.isFinite) && hypot(q.p[0], q.p[2]) < 0.24,
        )
      )
        lock(pts);
    }
  }
  // ---- what is tied at the back ----
  if (st.bun) {
    const mid = mad(MID, k, 0.126),
      parts = (p) => {
        const q = sub(p, mid);
        return [
          atan2(dot(q, ka), dot(q, kb)),
          dot(q, k),
          hypot(dot(q, ka), dot(q, kb)),
        ];
      },
      knot = tie(
        net(
          (x, y, z) => {
            const [f, u, r] = parts([x, y, z]);
            return (
              (hypot(u / 0.027, r / 0.038) - 1) * 0.029 -
              0.0016 * sin(f * 3 + u * 130)
            );
          },
          lines(-0.06, 0.06, g * 0.8),
          lines(mid[1] - 0.05, mid[1] + 0.05, g * 0.8),
          lines(mid[2] - 0.055, mid[2] + 0.055, g * 0.8),
        ),
        () => [[BONE.head, 1]],
      );
    R.hang(knot, STUFF.hair, SLOT.hair, {
      uv: (i) => { const [f, u, r] = parts(at(knot.P, i)); return [u + 0.5 * r + 0.004 * sin(f * 2), 0.3]; },
      way: (i) => { const [f, u] = parts(at(knot.P, i)); return unit(mad(mad(ka.map((q) => q * cos(f)), kb, -sin(f)), k, 0.25 * cos(f * 2) - u * 6)); },
      hem: () => 0.05,
      extra: () => 0,
      ao: (i) => { const [f, u] = parts(at(knot.P, i)); return (0.6 + 0.4 * ss(-0.01, 0.02, u)) * (0.9 + 0.1 * sin(f * 3 + u * 130)); },
    }); // prettier-ignore
  }
  if (st.tail) {
    const L = st.tail,
      O = mad(MID, k, 0.106),
      path = (t) => [0, O[1] + 0.02 * sin(min(1, t / 0.2) * PI * 0.62) - L * max(0, t - 0.03) ** 1.3, O[2] - 0.03 * ss(0, 0.2, t) + 0.04 * ss(0.25, 1, t)], // prettier-ignore
      c4 = chain([0, 0.27, 0.52, 0.76, 1].map(path), BONE.head),
      N = fine ? 14 : 9,
      M = fine ? 16 : 11,
      T = {
        P: [],
        N: [],
        I: [],
        uv: [],
        way: [],
        bones: [],
        shares: [],
        t: [],
      },
      on = (t) => {
        const x = c4
          .map((e, z) => [e.bone, max(0, 1 - abs(t - z * 0.25 - 0.13) / 0.25)])
          .filter((e) => e[1] > 0);
        if (t < 0.13) x.push([BONE.head, 1 - t / 0.13]);
        const sum = x.reduce((u, e) => u + e[1], 0);
        return x.map((e) => [e[0], e[1] / sum]);
      };
    for (let j = 0; j <= M; j++) {
      const t = j / M,
        q = path(t),
        to = path(t + 0.02),
        run = unit(sub(to, q)),
        up = [0, run[2], -run[1]],
        fat = (0.0085 + 0.0165 * ss(0, 0.17, t)) * (1 - 0.8 * ss(0.4, 1.05, t));
      for (let i = 0; i <= N; i++) {
        const f = (i / N) * TAU,
          n = [cos(f), up[1] * sin(f), up[2] * sin(f)],
          r = fat * (1 + 0.1 * sin(f * 3 + t * 5) + 0.06 * sin(f * 5 - t * 7));
        T.P.push(q[0] + n[0] * r * 1.15, q[1] + n[1] * r, q[2] + n[2] * r);
        T.N.push(...n);
        T.uv.push([f * 0.022, t * L]);
        T.way.push(run);
        T.t.push(t);
        const B = on(t);
        for (let e = 0; e < 4; e++)
          (T.bones.push(B[e]?.[0] ?? 0), T.shares.push(B[e]?.[1] ?? 0));
        if (j && i) {
          const a = j * (N + 1) + i;
          T.I.push(a - N - 2, a - 1, a - N - 1, a - N - 1, a - 1, a);
        }
      }
    }
    R.hang({ P: Float32Array.from(T.P), N: Float32Array.from(T.N), I: T.I, bones: Uint8Array.from(T.bones), shares: Float32Array.from(T.shares) }, STUFF.hair, SLOT.hair, { uv: (i) => T.uv[i], way: (i) => T.way[i], hem: (i) => 0.003 + 0.1 * (1 - T.t[i]), extra: () => 0, ao: (i) => 0.6 + 0.3 * ss(0, 0.2, T.t[i]) }); // prettier-ignore
    for (let i = 0; i < (fine ? 9 : 5); i++) {
      const f = (i * TAU) / (fine ? 9 : 5),
        pts = [0.72, 0.84, 0.95, 1.03 + 0.06 * rnd()].map((t) => {
          const q = path(t),
            r = 0.008 * (1.2 - t * 0.7);
          return {
            p: [q[0] + cos(f) * r, q[1], q[2] + sin(f) * r],
            n: [cos(f), 0, sin(f)],
            w: 0.006,
            b: on(min(1, t)),
          };
        });
      lock(pts);
    }
    const ring = tie(
      net((x, y, z) => hypot(x / 0.0125, (y - O[1] - 0.003) / 0.0125, (z - O[2] + 0.004) / 0.0085) * 0.01 - 0.01, lines(-0.02, 0.02, 0.0075), lines(O[1] - 0.02, O[1] + 0.024, 0.0075), lines(O[2] - 0.022, O[2] + 0.014, 0.0075)),
      () => [[BONE.head, 1]],
    ); // prettier-ignore
    R.hang(ring, STUFF.rubber, SLOT.trim, { uv: () => [0, 0] });
  }
  if (W.I.length)
    R.hang({ P: Float32Array.from(W.P), N: Float32Array.from(W.N), I: W.I, bones: Uint8Array.from(W.bones), shares: Float32Array.from(W.shares) }, STUFF.hair, SLOT.hair, { uv: (i) => W.uv[i], way: (i) => W.way[i], hem: (i) => W.id[i] / 4000, extra: () => 1, ao: (i) => W.ao[i] }); // prettier-ignore
  return soft;
}
