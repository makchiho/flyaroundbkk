// Puts a person together: make(look, detail) -> plain typed arrays, ready to be drawn or packed together with others. No three.js, no page.
// Every figure is a grown person and is dressed: whatever a look leaves out is a T-shirt and shorts.
import { thin } from './thin.js';
import { PI, TAU, abs, atan2, clamp, cos, dice, hypot, max, min, mix, ss, unit, cross, sub } from './maths.js';
import { BONE, HAND, MAN, WOMAN, four, handFrame, rest, weigher, EYE } from './rig.js';
import { form } from './form.js';
import { FACE, HEAD, BALL, EAR, covered, eyelid, face, inside as within, mouth, uneven } from './face.js';
import { both, melt } from './shapes.js';
import { cut, lines, mirror, net, normals } from './mesh.js';
import { Shell, drape, follow, hemmed, hold, tailor, takeBack } from './cloth.js';
import { Frame, skinned } from './pose.js';
import * as cutting from './garments.js';
import { sandals, surface, trainers } from './shoes.js';
import { FALLS } from './falls.js';
import { P3, chart, pick } from './chart.js';
import { above, hair } from './hair.js';
import { gear } from './gear.js';

// What a corner is made of; the shader knows how each takes light
export const STUFF = { skin: 0, eye: 1, knit: 2, linen: 3, denim: 4, rubber: 5, leather: 6, sport: 7, plastic: 8, straw: 9, metal: 10, glass: 11, strap: 12, hair: 13, gum: 14, tooth: 15, scalp: 16 }; // prettier-ignore
// Whose colour it takes
export const SLOT = { body: 0, hand: 1, face: 2, ear: 3, top: 4, legs: 5, shoe: 6, lining: 7, sole: 8, lace: 9, hair: 10, hat: 11, bag: 12, under: 13, gear: 14, trim: 15 }; // prettier-ignore

/** how open the surroundings of a point on a solid are, 0..1 */
const openness = (f, x, y, z, n, reach = 0.02) => {
  let o = 0;
  for (const [h, w] of [[0.2, 0.3], [0.5, 0.35], [1, 0.35]]) o += w * clamp(f(x + n[0] * reach * h, y + n[1] * reach * h, z + n[2] * reach * h) / (reach * h)); // prettier-ignore
  return o;
};
/** collects the parts */
class Rack {
  parts = [];
  /** m: { P, N, I, bones, shares }; uv, ao, hem, extra: per corner; folds: [with the arms up, in the lap] from the cloth, by m.from1 */
  hang(m, stuff, slot, o = {}) {
    const k = typeof stuff === 'number' ? stuff : 0;
    this.parts.push({ m, stuff, slot, group: k === STUFF.hair ? 2 : k <= 1 ? 0 : 1, ...o }); // skin, cloth or hair: a program each
    return m;
  }
  pack() {
    const n = this.parts.reduce((t, p) => t + p.m.P.length / 3, 0),
      ni = this.parts.reduce((t, p) => t + p.m.I.length, 0),
      A = {
        pos: new Float32Array(n * 3),
        nrm: new Int8Array(n * 4), // the fourth: how open to the sky
        uv: new Float32Array(n * 2),
        bones: new Uint8Array(n * 4),
        shares: new Uint8Array(n * 4),
        info: new Uint8Array(n * 4), // stuff, colour slot, distance to the hem (1/4 mm), girth (mm to one radian) or what the stuff needs
        foldA: new Int16Array(n * 4), // moves with the arms raised and in the lap, in 1/100 mm
        foldB: new Int16Array(n * 4),
        turnA: new Int8Array(n * 4),
        turnB: new Int8Array(n * 4),
        index: new Uint32Array(ni),
        groups: [],
      },
      of = (q, i) => (typeof q === 'function' ? q(i) : q);
    let v = 0,
      q = 0;
    for (const p of this.parts.sort((a, b) => (a.group ?? 0) - (b.group ?? 0))) {
      const { m } = p,
        k = m.P.length / 3,
        kind = p.group ?? 0;
      A.pos.set(m.P, v * 3);
      for (let i = 0; i < k; i++) {
        const j = (v + i) * 4;
        for (let e = 0; e < 3; e++) A.nrm[j + e] = clamp(Math.round(m.N[i * 3 + e] * 127), -127, 127);
        A.nrm[j + 3] = Math.round(clamp(p.ao ? p.ao(i) : 1) * 127);
        A.info[j] = of(p.stuff, i);
        A.info[j + 1] = of(p.slot, i);
        A.info[j + 2] = p.hem ? min(255, p.hem(i) * 4000) : 255;
        A.info[j + 3] = clamp(p.extra ? p.extra(i) : 0, 0, 255);
        if (p.loose) A.foldA[j + 3] = clamp(p.loose(i)) * 1000;
        if (p.way) for (let e = 0; e < 3; e++) A.turnA[j + e] = Math.round(p.way(i)[e] * 127);
        if (p.uv) {
          const w = p.uv(i);
          A.uv[(v + i) * 2] = w[0];
          A.uv[(v + i) * 2 + 1] = w[1];
        }
        const f = m.from1 ? m.from1[i] : i;
        (p.folds ?? []).forEach((F, w) => {
          if (!F) return;
          const D = w ? A.foldB : A.foldA,
            T = w ? A.turnB : A.turnA;
          for (let e = 0; e < 3; e++) {
            D[j + e] = clamp(Math.round(F.P[f * 3 + e] * 1e5), -32000, 32000);
            T[j + e] = clamp(Math.round(F.N[f * 3 + e] * 63), -127, 127);
          }
        });
        let left = 255;
        for (let e = 3; e >= 0; e--) {
          A.bones[j + e] = m.bones[i * 4 + e];
          A.shares[j + e] = e ? Math.round(m.shares[i * 4 + e] * 255) : max(0, left);
          left -= A.shares[j + e];
        }
      }
      for (let i = 0; i < m.I.length; i++) A.index[q + i] = m.I[i] + v;
      const g = A.groups.at(-1);
      if (g && g.kind === kind) g.count += m.I.length;
      else A.groups.push({ kind, start: q, count: m.I.length });
      v += k;
      q += m.I.length;
    }
    return A;
  }
}
/** every corner held by the same bones: [name, share], ... */
export const rigid = (m, ...list) => {
  const n = m.P.length / 3;
  m.bones = new Uint8Array(n * 4);
  m.shares = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) list.forEach(([b, w], k) => ((m.bones[i * 4 + k] = BONE[b] ?? b), (m.shares[i * 4 + k] = w)));
  return m;
};
/** a flat band along points with normals: width across (may depend on how far along), thick */
export function ribbon(pts, width, thick) {
  const n = pts.length,
    P = [],
    N = [],
    I = [],
    uvs = [];
  let l = 0;
  const S = [[-0.5, 0], [-0.42, 1], [0, 1.12], [0.42, 1], [0.5, 0]]; // prettier-ignore
  pts.forEach(({ p, n: u }, i) => {
    const d = unit(sub(pts[min(n - 1, i + 1)].p, pts[max(0, i - 1)].p)),
      s = unit(cross(d, u)),
      w = typeof width === 'function' ? width(i / (n - 1)) : width;
    if (i) l += hypot(...sub(p, pts[i - 1].p));
    for (const [x, y] of S) {
      const rim = abs(x) > 0.45;
      P.push(...p.map((q, k) => q + s[k] * x * w + u[k] * y * thick));
      N.push(...unit(s.map((q, k) => q * x * (rim ? 2.6 : 1.2) + u[k] * (rim ? 0.5 : 1))));
      uvs.push([x * w, l]);
    }
    if (!i) return;
    for (let k = 0; k < 4; k++) {
      const q = (i - 1) * 5 + k;
      I.push(q, q + 1, q + 5, q + 1, q + 6, q + 5);
    }
  });
  return { P: Float32Array.from(P), N: Float32Array.from(N), I, uvs };
}
/** a smooth line through points, in n steps */
export function smooth(pts, n) {
  const out = [],
    g = (j) => pts[clamp(j, 0, pts.length - 1)];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (pts.length - 1),
      k = min(t | 0, pts.length - 2),
      u = t - k,
      [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)];
    out.push(
      a.map(
        (_, e) =>
          0.5 *
          (2 * b[e] +
            (c[e] - a[e]) * u +
            (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u +
            (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u ** 3),
      ),
    );
  }
  return out;
}

export function measures(look) {
  const b = { ...(look.sex === 'f' ? WOMAN : MAN), ...look.body };
  return { b, at: rest(b) };
}
/** no one goes without: a T-shirt and shorts stand in for whatever is missing */
export const dressed = (look) => ({ ...look, top: look.top ?? {}, legs: look.legs ?? {} });

const MOST = 35000; // triangles of the player
/** look: see wardrobe.js. detail 1: the player, at most 35,000 triangles where that does not show; 0.35 and 0.15 for people further off. own: more cuts, by look.top.kind */
export function make(look, detail = 1, own = {}) {
  look = dressed(look);
  const { b, at } = measures(look),
    F = form(b, at),
    fc = face({ ...FACE, fem: b.fem, old: b.old ?? 0, plain: detail < 0.7, ...look.face }),
    weigh = weigher(at),
    R = new Rack(),
    s = detail > 0.7 ? 1.4 : detail > 0.25 ? 1.7 : 2.6, // how much coarser than drawn up
    sh = detail > 0.7 ? 1.14 : s, // the head less so
    C = { look, detail, b, at, F, fc, weigh, R, s, sh, rnd: dice(look.seed ?? 7) },
    layers = [];
  // ---- the body in one piece: clothes fall on it in a few poses, then only what shows of it is kept ----
  const skin = hold(
      net(F.body, lines(-0.62, 0.62, 0.0145 * s), lines(0.05, 1.5, 0.0165 * s), lines(-0.2, 0.2, 0.0135 * s)),
      weigh,
      null,
      1,
    ),
    falls = Object.entries(FALLS).map(([name, pose]) => {
      const frame = new Frame(at).bend(pose()),
        S = skinned(skin, frame.m);
      return { name, frame, shell: detail > 0.3 || (detail > 0.2 && name === 'stand') ? new Shell().add(S.P, S.N) : null };
    });
  const wear = (g, stuff, slot) => {
    const st = g.step * s,
      m = tailor(g, lines(-0.66, 0.66, st), lines(0, 1.52, st), lines(-0.36, 0.42, st), detail);
    // the inside of a trouser leg belongs to its own leg, however near the other one is
    const own_ =
      g.kind !== 'legs'
        ? weigh
        : ([x, y, z], part) => weigh([(x < 0 ? -1 : 1) * max(abs(x), 0.06 * ss(0.735, 0.655, y)), y, z], part);
    hold(m, own_, null, detail > 0.7 ? 6 : 2, g.kind === 'legs' ? 0.7 : 0);
    for (const l of layers) if (g.over) follow(m, l.m);
    m.pin = Float32Array.from({ length: m.P.length / 3 }, (_, k) => g.pinned(abs(m.P[k * 3]), m.P[k * 3 + 1], m.P[k * 3 + 2]));
    let folds = [];
    if (detail > 0.2) {
      const X = falls.map(({ name, frame, shell }) => {
        if ((name === 'reach' && g.kind !== 'top') || (name !== 'stand' && detail < 0.3)) return null;
        const places = drape(m, frame, shell, {
          rounds: detail > 0.7 ? 90 : 45,
          off: layers.length ? 0.003 + 0.0025 * (s - 1) : 0.003,
          ...g.drape,
        });
        if (name === 'stand' || !g.over) shell.add(places, normals(places, m.I)); // the next garment lies on this one, and long hair
        return places;
      });
      if (g.over && layers.length) {
        // now that it lies, once more: held by what is really below
        const lain = { ...m, P: takeBack(m, falls[0].frame, X[0]).P };
        for (const l of layers) follow(lain, l.m);
      }
      if (g.over) loosen(m);
      const [stand, reach, lap] = X.map((x, i) => x && takeBack(m, falls[i].frame, x));
      folds = [reach, lap].map((f) => f && { P: f.P.map((q, i) => q - stand.P[i]), N: f.N.map((q, i) => q - stand.N[i]) });
      m.P = stand.P;
      m.N = stand.N;
    }
    layers.push({ g, m, folds, stuff: STUFF[stuff], slot });
  };
  const { top, legs, dress } = look;
  if (dress) wear(cutting.skirt(F, at, { bodice: true, ...dress.cut }), dress.stuff ?? 'linen', SLOT.top);
  else {
    const { hem = 0.5 } = legs.cut ?? {},
      coat = top.cut?.hem ?? 1;
    // shorts that end near the edge of a long coat are cut a little shorter: they would only come through it
    const under = !legs.skirt && coat < 0.8 && hem > coat - 0.18 ? { ...legs.cut, hem: Math.max(hem, coat + 0.05) } : legs.cut;
    wear(
      legs.skirt ? cutting.skirt(F, at, legs.cut) : cutting.legs(F, at, { ...under, coarse: s }),
      legs.stuff ?? 'denim',
      SLOT.legs,
    );
    wear((own[top.kind] ?? cutting.top)(F, at, top.cut), top.stuff ?? 'knit', SLOT.top); // it falls over the waistband
  }
  for (const l of layers) if (!l.g.over) tuck(l, layers);
  body(C, skin, (x, y, z) =>
    layers.some(
      ({ g }) => g.hems.every((h, i) => h(x, y, z) > (g.slips?.[i] ?? 0.022)) && g.solid(x, y, z) < (y < 1.02 ? 0.014 : 0.004),
    ),
  );
  head(C);
  feet(C);
  for (const l of layers) sheet(C, l, layers);
  gear(Object.assign(C, { falls }), STUFF, SLOT, { rigid, ribbon, smooth });
  const soft = (own.hair ?? hair)(C, STUFF, SLOT);
  const A = R.pack();
  return { ...(detail > 0.7 ? thin(A, MOST) : A), soft, rest: at, body: b, wide: fc.wide };
}

/** The hem of a shirt is one ring that hangs from the hips: the legs take it along only a little, and neither side alone */
function loosen(m) {
  const legs = new Set(['thigh', 'thighT', 'midThigh', 'shin', 'midKnee'].flatMap((n) => [BONE[n + 'L'], BONE[n + 'R']]));
  for (let i = 0; i < m.P.length / 3; i++) {
    if (m.P[i * 3 + 1] > 1.02) continue;
    const j = i * 4;
    let t = 0;
    const L = [];
    for (let e = 0; e < 4; e++) {
      const b = m.bones[j + e],
        w = m.shares[j + e];
      if (legs.has(b)) t += w;
      else if (w) L.push([b, w]);
    }
    if (!t) continue;
    const own = 0.5 + 0.5 * clamp(m.P[i * 3] / 0.15, -1, 1);
    L.push([BONE.hips, t * 0.62], [BONE.midThighL, t * 0.38 * own], [BONE.midThighR, t * 0.38 * (1 - own)]);
    const [b, s] = four(L);
    m.bones.set(b, j);
    m.shares.set(s, j);
  }
}
/** how freely a point of a garment swings */
const loose = (g, p) => {
  if (g.kind === 'top') return 0.95 * ss(1.1, 0.88, p[1]) * ss(0.36, 0.29, abs(p[0])); // not the cuffs
  return g.kind === 'skirt' ? ss(0.95, 0.4, p[1]) : 0;
};
/** The waistband under a shirt lies a little closer to the body, so that it does not come through while both move */
function tuck({ m }, layers) {
  for (const { g } of layers) {
    if (!g.over) continue;
    for (let i = 0; i < m.P.length; i += 3) {
      const depth = min(...g.hems.map((h) => h(m.P[i], m.P[i + 1], m.P[i + 2]))),
        by = 0.008 * ss(0, 0.018, depth);
      for (let q = 0; q < 3; q++) m.P[i + q] -= m.N[i + q] * by;
    }
  }
}
/** a garment: its flat pattern, its hems, and what lies under others left out */
function sheet({ R, at }, { g, m, folds, stuff, slot }, layers) {
  const S = at[BONE.armL],
    E = at[BONE.foreL],
    K = at[BONE.shinL],
    T = at[BONE.thighL],
    axis = unit(sub(E, S)),
    over = layers.filter((l) => l.g !== g && l.g.over);
  let M = m;
  if (over.length && !g.over) {
    // the waistband under a shirt that hangs over it goes, but not close to the shirt's hem, which may lift
    M = cut(m, (x, y, z) => !over.some((l) => l.g.hems.every((h) => h(x, y, z) > 0.04)));
    const f = M.from;
    M = {
      ...M,
      bones: pick(m.bones, 4, f),
      shares: pick(m.shares, 4, f),
      hem: f.map((i) => m.hem[i]),
      edge: f.map((i) => m.edge[i]),
    };
    folds = folds.map((o) => o && { P: pick(o.P, 3, f), N: pick(o.N, 3, f) });
  }
  const out = (p) => (abs(p[0]) - S[0]) * 0.75 + (p[1] - S[1]) * 0.66,
    region = (p) => {
      const arm =
          g.kind === 'top' &&
          (abs(p[0]) - S[0]) * 0.66 - (p[1] - S[1]) * 0.75 > 0.012 &&
          out(p) > -0.1 &&
          abs(p[0]) > S[0] - 0.06,
        leg = g.kind === 'legs' && p[1] < 0.86;
      return arm || leg ? (p[0] > 0 ? 1 : 2) : 0;
    },
    flat = (r, p) => {
      if (!r) return [atan2(p[0], p[2]) * 0.155, p[1], 0.155];
      const x = r === 1 ? p[0] : -p[0];
      if (g.kind === 'top') {
        const d = [x - S[0], p[1] - S[1], p[2] - S[2]],
          t = d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2];
        return [atan2(d[1] * axis[0] - d[0] * axis[1], d[2]) * 0.066, S[1] - t, 0.066];
      }
      const t = clamp((p[1] - K[1]) / (T[1] - K[1]), -1, 1);
      return [atan2(x - mix(K[0], T[0], t), p[2] - mix(K[2], T[2], t)) * 0.082, p[1], 0.082];
    };
  const q = chart(M, region, flat);
  R.hang(q, stuff, slot, {
    uv: (i) => q.uvs[i],
    hem: (i) => q.hem[i],
    extra: (i) => q.uvs[i][2] * 1000,
    loose: (i) => loose(g, P3(q.P, i)),
    folds,
    ao: (i) => 0.62 + 0.38 * ss(0, 0.03, q.hem[i]),
  });
  // Folded edges. The first ring sits on corners of the sheet itself: those are copied too
  const h = hemmed(M, g.thick),
    n = M.P.length / 3,
    used = [...new Set(h.I.filter((i) => i < n))],
    map = new Map(used.map((i, k) => [i, k])),
    k = used.length,
    from1 = [...used, ...h.copy],
    e = {
      P: Float32Array.from([...pick(M.P, 3, used), ...h.P]),
      N: Float32Array.from([...pick(M.N, 3, used), ...h.N]),
      I: h.I.map((i) => (i < n ? map.get(i) : i - n + k)),
      bones: pick(M.bones, 4, from1),
      shares: pick(M.shares, 4, from1),
      from1,
    };
  R.hang(e, stuff, slot, {
    uv: (i) => flat(region(P3(e.P, i)), P3(e.P, i)),
    hem: () => 0,
    loose: (i) => loose(g, P3(e.P, i)),
    folds,
    ao: (i) => (i < k ? 0.62 : [0.62, 0.46, 0.34][(i - k) % 3]),
  });
}

function body({ R, F, s, at, detail, look }, skin, hidden) {
  const top = look.top?.cut ?? {};
  const hand = at[BONE.handL],
    H = handFrame(),
    past = (x, y, z) => (abs(x) < 0.3 ? -1 : (abs(x) - hand[0]) * H.a[0] + (y - hand[1]) * H.a[1] + (z - hand[2]) * H.a[2]),
    open = (q, f, reach) => (i) => openness(f, ...P3(q.P, i), P3(q.N, i), reach);
  const m = cut(skin, (x, y, z) => !hidden(x, y, z) && past(x, y, z) < 0.002 && y > 0.062);
  m.bones = pick(skin.bones, 4, m.from);
  m.shares = pick(skin.shares, 4, m.from);
  // at the top it dips under the neck, which goes on with the head. The light is worked out before: tucked in, the edge would draw a dark line
  const ao = Array.from({ length: m.P.length / 3 }, (_, i) => open(m, F.body, 0.03)(i));
  for (let i = 0; i < m.P.length; i += 3) {
    const y = m.P[i + 1],
      by = 0.004 * ss(1.45, 1.466, y) * (y > 1.48 ? 1 : ss(0.098, 0.084, hypot(m.P[i], m.P[i + 2] + 0.02)));
    for (let q = 0; q < 3; q++) m.P[i + q] -= m.N[i + q] * by;
  }
  // plain sports underwear is part of the body, should cloth ever part
  const under = (i) => {
    const [x, y] = P3(m.P, i);
    return (
      (y > 0.76 && y < 1.0 && abs(x) < 0.2) ||
      (y > 1.15 && y < 1.33 && abs(x) < Math.min(top.sleeve === 0 ? 0.128 : 0.17, 0.17 - 0.06 * ss(1.18, 1.23, y)))
    );
  };
  if (m.I.length)
    R.hang(m, (i) => (under(i) ? STUFF.knit : STUFF.skin), (i) => (under(i) ? SLOT.under : SLOT.body), { ao: (i) => ao[i] }); // prettier-ignore
  // hands: a grid that lies along the fingers
  const g = 0.0054 * s,
    fine = detail > 0.7 ? 0.0064 : g,
    h = net(
      F.limb,
      lines(-0.012, 0.2, (a) => (a > 0.07 ? fine : g * 1.25)),
      lines(-0.06, 0.09, fine * 1.08),
      lines(-0.03, 0.045, fine),
      {
        frame: { o: hand, x: H.a, y: H.b, z: H.c },
        polish: 3,
        keep: (x, y, z) => past(x, y, z) > -0.004,
      },
    );
  fingers(h, F);
  // where the nails are
  const up = HAND.map((_, j) => (j ? H.c.map((q) => -q) : unit(H.b.map((q, k) => q * 0.55 - H.c[k] * 0.6)))),
    nail = (i) => {
      const p = F.toHand(...P3(h.P, i)),
        n = P3(h.N, i);
      let k = 0;
      HAND.forEach((f, j) => {
        // the skin over a knuckle: darker, redder and creased, up to 140
        const back = ss(0.1, 0.7, n[0] * up[j][0] + n[1] * up[j][1] + n[2] * up[j][2]);
        for (const e of [1, 2]) k = max(k, 0.55 * back * ss(0.0085, 0.002, hypot(...sub(p, f[e])) - 0.0085));
        const l = unit(sub(f[3], f[2])),
          o = sub(p, f[3]),
          t = o[0] * l[0] + o[1] * l[1] + o[2] * l[2];
        if (t > -0.014 && t < 0.004 && hypot(...o) < 0.017)
          k = max(k, ss(0.35, 0.75, n[0] * up[j][0] + n[1] * up[j][1] + n[2] * up[j][2]));
      });
      return k * 255;
    };
  twice(R, h, STUFF.skin, SLOT.hand, {
    ao: (i) => mix(open(h, F.limb, 0.03)(i), open(h, F.limb, 0.02)(i), ss(0, 0.03, F.toHand(...P3(h.P, i))[0])),
    extra: nail,
    uv: (i) => F.toHand(...P3(h.P, i % (h.P.length / 3))),
  });
}
const NAMES = Object.keys(BONE);
/** the same bone on the other side */
export const other = Uint8Array.from({ length: 256 }, (_, i) => {
  const n = NAMES[i];
  return n && /[LR]$/.test(n) ? (BONE[n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L')] ?? i) : i;
});
/** a part of the left side, and its mirror image */
function twice(R, m, stuff, slot, o) {
  const M = mirror(m);
  M.bones = m.bones.map((q) => other[q]);
  M.shares = m.shares;
  R.hang(m, stuff, slot, o);
  R.hang(M, stuff, slot, o);
}
/** each finger's flesh to its own bones, softly at the joints */
function fingers(m, F) {
  const n = m.P.length / 3;
  m.bones = new Uint8Array(n * 4);
  m.shares = new Float32Array(n * 4);
  const seg = (p, a, b) => {
    const d = sub(b, a),
      q = sub(p, a),
      l = hypot(...d),
      t = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l,
      u = clamp(t, 0, l) / l;
    return [t, hypot(q[0] - d[0] * u, q[1] - d[1] * u, q[2] - d[2] * u)];
  };
  for (let i = 0; i < n; i++) {
    const p = F.toHand(...P3(m.P, i));
    let best = 9,
      j = 0;
    HAND.forEach((f, k) => {
      const d = min(...[0, 1, 2].map((e) => seg(p, f[e], f[e + 1])[1]));
      if (d < best) ((best = d), (j = k));
    });
    const f = HAND[j],
      name = ['thumb', 'index', 'middle', 'ring', 'little'][j],
      r = j ? 0.0085 : 0.012,
      a = ss(-r * (j ? 0.75 : 1.2), r * (j ? 1.0 : 0.6), seg(p, f[0], f[1])[0] - max(0, best - 0.014) * 2),
      b = ss(-r * 0.75, r * 0.75, seg(p, f[1], f[2])[0]),
      c = ss(-r * 0.65, r * 0.65, seg(p, f[2], f[3])[0]),
      wrist = ss(0.006, -0.02, p[0]);
    // the last joint and the wrist never meet, so they share the fourth place
    const B = ['hand', name + 0, name + 1, wrist > 0 ? 'foreT' : name + 2],
      W = [(1 - a) * (1 - wrist), a * (1 - b) * (1 - wrist), a * b * (1 - c) * (1 - wrist), wrist > 0 ? wrist : a * b * c];
    B.forEach((q, k) => ((m.bones[i * 4 + k] = BONE[q + 'L']), (m.shares[i * 4 + k] = W[k])));
  }
}

function head({ R, F, fc, sh: s, detail, look, b }) {
  const H = HEAD[1],
    solid = (x, y, z) =>
      y < 1.61 ? melt(fc.skin(x, y, z), F.neck(abs(x), y, z) + 0.05 * clamp((y - 1.56) / 0.05) ** 2, 0.02) : fc.skin(x, y, z),
    whole = (x, y, z) => (y < 1.5 ? melt(solid(x, y, z), F.body(x, y, z), 0.012) : solid(x, y, z)),
    under = covered(fc),
    round = (x, z) => hypot(x, z + 0.02),
    // finest at the nose
    // outwards from the middle: stepped from one ear to the other, a coarse net falls differently on either side and may reach over one eye
    half = lines(0, 0.1, (q) => (q < 0.0225 ? 0.0024 : 0.0068) * s),
    X = [
      ...half
        .slice(1)
        .reverse()
        .map((q) => -q),
      ...half,
    ],
    Y = lines(1.448, 1.74, (q) => (q > 1.556 && q < 1.582 ? 0.0024 : q > 1.5 && q < 1.66 ? 0.0062 : 0.0115) * s),
    Z = lines(-0.13, 0.13, (q) => (q > 0.076 ? 0.0027 : q > 0.055 ? 0.005 : 0.0105) * s),
    scalp = look.covered || (look.hair?.kind ?? 'short') === 'none' ? 9 : 0.02, // what lies deep under the hair is left out
    m = net(whole, X, Y, Z, {
      keep: (x, y, z) =>
        !under(x, y, z) &&
        !(look.covered && y > 1.53 && abs(x) > 0.05 && z < 0.058) &&
        above(x, y, z, b.fem) < scalp &&
        y > 1.455 &&
        round(x, z) < (y > 1.475 ? 0.125 : 0.088),
    });
  // the lower jaw: from the ear forward and down
  const jaw = (x, y, z) => ss(1.585, 1.52, y + 0.35 * max(0, 0.03 - z)) * ss(-0.01, 0.045, z) * ss(1.478, 1.5, y),
    near = (x, y, z, cx, cy, w, h) => Math.exp(-(((abs(x) - cx) / w) ** 2) - ((y - H - cy) / h) ** 2) * ss(0.04, 0.06, z);
  const attach = (q, jawAt, lid) => {
    const n = q.P.length / 3;
    q.bones = new Uint8Array(n * 4);
    q.shares = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = P3(q.P, i),
        h = ss(1.488, 1.545, y + max(0, z) * 0.5),
        k = ss(1.435, 1.487, y),
        side = x > 0 ? 'L' : 'R',
        l = lid ? lid[i] : 0,
        free = 1 - abs(l),
        j = (jawAt ? jawAt[i] : jaw(x, y, z)) * h * free,
        // the corners of the mouth, the middle left out so that the lips bend there and do not kink, and the cheeks that are pushed up by them
        smile =
          min(
            0.8,
            0.75 * ss(0, 0.02, abs(x)) * near(x, y, z, fc.mw + 0.004, -0.07, 0.019, 0.017) +
              0.45 * near(x, y, z, 0.041, -0.043, 0.017, 0.015),
          ) * free,
        brow = 0.85 * near(x, y, z, 0.03, 0.024, 0.024, 0.012) * free;
      const L =
          [['head', h * (1 - j) * (1 - smile) * (1 - brow) * free], ['jaw', j * (1 - smile)], ['smile' + side, smile * h], ['brow' + side, brow * h * (1 - smile)], [(l > 0 ? 'lid' : 'sag') + side, abs(l)], ['neck', (1 - h) * k], ['chest', (1 - h) * (1 - k)]] // prettier-ignore
            .filter((w) => w[1] > 0.002)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4),
        t = L.reduce((a, w) => a + w[1], 0);
      L.forEach(([b, w], e) => ((q.bones[i * 4 + e] = BONE[b]), (q.shares[i * 4 + e] = w / t)));
    }
    return q;
  };
  // under a hat there is less sky, to light the face and to be mirrored on it
  const dark = { straw: 0.25, field: 0.32, bucket: 0.22, cap: 0.2 }[look.head?.kind] ?? 0,
    brim = (x, y, z) => 1 - dark * ss(-0.12, 0.0, y - H) * ss(-0.02, 0.05, z);
  const open =
      (q, reach = 0.018) =>
      (i) =>
        openness(whole, ...P3(q.P, i), P3(q.N, i), reach) * brim(...P3(q.P, i)),
    inside = (q, cols, dark, reach) => (i) => (i < cols * dark.length ? dark[(i / cols) | 0] : open(q, reach)(i));
  // light and bones are worked out on the even face, then it is shifted a little
  const hang = (q, stuff, slot, o) => {
    const n = q.P.length / 3,
      ao = Array.from({ length: n }, (_, i) => o.ao(i));
    uneven(q.P);
    R.hang(q, stuff, slot, { ...o, ao: (i) => ao[i] });
  };
  const near_ = open(m),
    // towards its lower edge it takes the light of the body it goes on in, and the edge itself slips below the chest: the smallest step there draws
    // a dark line, since the picture's own shading looks for steps
    ao = Array.from({ length: m.P.length / 3 }, (_, i) =>
      mix(near_(i), openness(F.body, ...P3(m.P, i), P3(m.N, i), 0.03), ss(1.5, 1.462, m.P[i * 3 + 1])),
    );
  for (let i = 0; i < m.P.length; i += 3) {
    const [x, y, z] = [m.P[i], m.P[i + 1], m.P[i + 2]],
      by = 0.0032 * (y < 1.475 ? max(ss(1.468, 1.457, y), ss(0.076, 0.087, round(x, z))) : 0);
    for (let q = 0; q < 3; q++) m.P[i + q] -= m.N[i + q] * by;
  }
  // a shaved head is not bare skin: the roots of the hair darken it from the hairline up
  const roots = look.hair?.shaved && ((i) => 130 * ss(-0.003, 0.012, above(...P3(m.P, i), b.fem)));
  hang(attach(m), STUFF.skin, SLOT.face, { ao: (i) => ao[i], ...(roots && { extra: roots }) });
  const lid = eyelid(fc, detail),
    ml = mirror(lid),
    // where the lashes grow the edge of the lid is dark, the upper one far more than the lower
    line = (i) => {
      const r = (i / lid.cols) | 0,
        up = lid.lid[i % lid.cols],
        k = mix(0.75, 1, b.fem) * ss(0.15, 0.6, abs(up)); // none in the corners
      if (detail < 0.7 && up > 0) return ss(0.15, 0.6, up) * ([254, 254, 215, 90][r] ?? 0); // further off it takes more, or shut eyes have no line
      return k * (up > 0 ? ([200, 235, 110][r] ?? 0) : ([40, 50][r] ?? 0));
    };
  for (const q of [lid, ml])
    hang(attach(q, null, lid.lid), STUFF.skin, SLOT.face, { ao: inside(q, lid.cols, [0.25, 0.5], 0.018), extra: line });
  const lip = mouth(fc, jaw, detail);
  hang(attach(lip, lip.jaw), STUFF.skin, SLOT.face, {
    ao: inside(lip, lip.cols, [0, 0.12, 0.45], 0.018),
    // the dark between the lips fades towards the corners: carried right into them it looks like a cut
    extra: (i) =>
      ([255, 140, 20][(i / lip.cols) | 0] ?? 0) * (i < lip.cols ? 1 : ss(1, 0.72, abs(cos(((i % lip.cols) / lip.cols) * TAU)))),
  });
  const { hollow, teeth } = within(fc, detail);
  hang(rigid(hollow, ['head', 0.6], ['jaw', 0.4]), STUFF.skin, SLOT.face, { ao: (i) => hollow.ao[i], extra: () => 255 });
  hang(rigid(teeth, ['head', 1]), STUFF.eye, SLOT.ear, { uv: () => [9, 0], ao: (i) => teeth.ao[i] * (1 - dark) }); // drawn with the eyes; uv says what they are
  if (!look.covered) {
    const e = 0.004 * s * (detail > 0.7 ? 0.62 : 1), // the rolled rim is thin: a coarser net leaves teeth in it
      // without hair round them one sees how far they stand off
      off = look.hair?.shaved ? 0.56 : 0.36,
      ear = net(fc.ear, lines(-0.012, 0.02, e), lines(-0.046, 0.034, e), lines(-0.026, 0.024, e), {
        frame: { o: [EAR, H - 0.01, -0.004], x: [cos(off), 0, Math.sin(off)], y: [0, 1, 0], z: [-Math.sin(off), 0, cos(off)] },
        polish: detail > 0.7 ? 1 : 3,
        keep: (x, y, z) => fc.skin(x, y, z) > -0.004,
      });
    const shade_ = Array.from(
      { length: ear.P.length / 3 },
      (_, i) => 0.12 + 0.88 * openness(fc.ear, ...P3(ear.P, i), P3(ear.N, i), 0.012),
    );
    twice(R, rigid(ear, ['head', 1]), STUFF.skin, SLOT.ear, { ao: (i) => shade_[i] });
  }
  for (const [side, k] of [['L', 1], ['R', -1]]) {
    const e = eyeball([EYE[0] * k, EYE[1], EYE[2]], detail);
    R.hang(rigid(e, ['eye' + side, 1]), STUFF.eye, SLOT.ear, { uv: (i) => e.uvs[i], ao: () => 1 - dark });
  } // prettier-ignore
}
function eyeball(c, detail) {
  const rows = detail > 0.7 ? 10 : 6,
    cols = detail > 0.7 ? 28 : 10,
    P = [],
    N = [],
    I = [],
    uvs = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = (i / rows) ** 1.15 * PI * 0.62,
        t = (j / cols) * TAU,
        n = [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), Math.cos(a)],
        r = BALL + 0.0006 * ss(0.5, 0.2, a); // the clear part bulges
      N.push(...n);
      P.push(c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r);
      uvs.push([n[0] * BALL * 100, n[1] * BALL * 100]); // cm
      if (i < rows) {
        const q = i * cols + j,
          e = i * cols + ((j + 1) % cols);
        I.push(q, q + cols, e + cols, q, e + cols, e);
      }
    }
  return { P: Float32Array.from(P), N: Float32Array.from(N), I, uvs };
}

function feet({ R, F, at, look, s, detail }) {
  const A = at[BONE.footL],
    c = Math.cos(0.11),
    n = Math.sin(0.11),
    dir = (p) => [p[0] * c + p[2] * n, p[1], -p[0] * n + p[2] * c],
    out = (p) => [A[0] + p[0] * c + p[2] * n, p[1], A[2] - p[0] * n + p[2] * c],
    toFoot = (f) => (x, y, z) => f(...F.toFoot(x, y, z)),
    grid = (g, high) => [lines(A[0] - 0.06, A[0] + 0.09, g), lines(-0.004, high, g), lines(A[2] - 0.09, A[2] + 0.22, g)],
    kind = look.feet?.kind ?? 'trainers',
    stuff = STUFF[look.feet?.stuff ?? (kind === 'trainers' ? 'sport' : 'rubber')];
  // a sole from foot space to its place
  const tread = (m) => {
    for (let i = 0; i < m.P.length; i += 3) m.P.set(out([m.P[i], m.P[i + 1], m.P[i + 2]]), i);
    m.N = normals(m.P, m.I);
    return m;
  };
  const bend = (m, ankle = 0.35) => {
    const N = m.P.length / 3;
    m.bones = new Uint8Array(N * 4);
    m.shares = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const [, y, z] = F.toFoot(...P3(m.P, i)),
        t = ss(0.09, 0.155, z),
        u = ss(0.055, 0.115, y) * ankle;
      ['foot', 'toe', 'shin'].forEach(
        (b, k) => ((m.bones[i * 4 + k] = BONE[b + 'L']), (m.shares[i * 4 + k] = [(1 - t) * (1 - u), t * (1 - u), u][k])),
      );
    }
    return m;
  };
  const uv = (m) => (i) => {
      const [, y, z] = F.toFoot(...P3(m.P, i));
      return [z + 0.5, y];
    },
    low = (m, d) => (i) => 0.45 + 0.55 * ss(0, d, m.P[i * 3 + 1]),
    dressUp = (l, solid, k, y) => smooth(l, k).map(([x, z]) => ((x = surface(solid, x, z, y)), { p: out(x.p), n: dir(x.n) }));
  if (kind === 'trainers') {
    const T = trainers(look.feet?.cut),
      last = toFoot(T.upper),
      up = bend(
        tailor(
          {
            solid: (x, y, z) => melt(last(x, y, z), both(F.shank(x, y, z) - 0.0035, F.toFoot(x, y, z)[2] - 0.1, 0.02), 0.01),
            hems: [toFoot(T.collar)],
          },
          ...grid(0.0088 * s, 0.13),
          1,
        ),
      );
    twice(R, up, stuff, SLOT.shoe, { uv: uv(up), hem: (i) => up.hem[i], ao: low(up, 0.04) });
    const h = hemmed(up, 0.005, 0.02),
      k = up.P.length / 3,
      e = bend({ P: Float32Array.from([...up.P, ...h.P]), N: Float32Array.from([...up.N, ...h.N]), I: h.I });
    twice(R, e, STUFF.knit, SLOT.lining, { uv: uv(e), hem: () => 0, ao: (i) => (i < k ? 0.8 : [0.8, 0.5, 0.2][(i - k) % 3]) });
    const so = bend(tread(T.sole(detail > 0.7 ? 36 : 22)));
    twice(R, so, STUFF.rubber, SLOT.sole, { uv: (i) => so.uvs[i], ao: low(so, 0.02) });
    if (detail < 0.7) return;
    for (const l of T.laces) {
      const m = bend(ribbon(dressUp(l, T.upper, 8, 0.14), 0.0062, 0.0022));
      twice(R, m, STUFF.knit, SLOT.lace, { uv: (i) => m.uvs[i] });
    }
    return;
  }
  // the foot itself, standing on the sole
  const m = bend(net(F.shank, ...grid(0.0068 * s, 0.075 + 0.012 * s)), 1), // a little way up into the shin, so that no crack shows
    lift = kind === 'bare' ? 0 : 0.0165,
    ao = Array.from({ length: m.P.length / 3 }, (_, i) => openness(F.shank, ...P3(m.P, i), P3(m.N, i), 0.02));
  for (let i = 1; i < m.P.length; i += 3) m.P[i] += lift * ss(0.13, 0.03, m.P[i]);
  twice(R, m, STUFF.skin, SLOT.hand, { ao: (i) => ao[i] });
  if (kind === 'bare') return;
  const S = sandals(look.feet.cut),
    so = bend(tread(S.sole(detail > 0.7 ? 36 : 22)), 0);
  twice(R, so, STUFF.rubber, SLOT.sole, { uv: (i) => so.uvs[i], ao: low(so, 0.012) });
  const instep = (x, y, z) => F.shank(...out([x, y - lift, z]));
  for (const l of S.paths) {
    const pts = dressUp(l, instep, detail > 0.7 ? 14 : 7, 0.12);
    for (const q of look.feet.cut?.strap === 'wide' ? [pts[0], pts.at(-1)] : [pts.at(-1)]) q.p[1] = S.thick - 0.004;
    const b = bend(
      ribbon(pts, (t) => (look.feet.cut?.strap === 'wide' ? 0.026 : mix(0.0075, 0.013, t)), 0.0032),
      0,
    );
    twice(R, b, stuff, SLOT.shoe, { uv: (i) => b.uvs[i] });
  }
}
const SHOE = new Set([SLOT.shoe, SLOT.lining, SLOT.sole, SLOT.lace]);

/** what of a made body A belongs to its shoes, moved together to stand as a pair */
export function pairOf(A) {
  const is = (i) => SHOE.has(A.info[i * 4 + 1]) && A.pos[i * 3 + 1] < 0.25,
    index = [],
    groups = [];
  for (const g of A.groups) {
    const start = index.length;
    for (let i = g.start; i < g.start + g.count; i += 3)
      if (is(A.index[i])) index.push(A.index[i], A.index[i + 1], A.index[i + 2]);
    if (index.length > start) groups.push({ kind: g.kind, start, count: index.length - start });
  }
  if (!groups.length) return null;
  const pos = A.pos.slice();
  for (let i = 0; i < pos.length; i += 3) pos[i] -= Math.sign(pos[i]) * 0.03;
  return { ...A, pos, index: Uint32Array.from(index), groups };
}
