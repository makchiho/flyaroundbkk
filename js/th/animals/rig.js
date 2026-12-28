// How a body moves: from a handful of numbers that describe a posture (a pose) and four places for the feet to one matrix for every bone.
// Pure arithmetic without a single allocation once running, tested in Node (tools/test/animals.mjs).
//
// Frames: the animal's own (rest pose: x forward, y up, z right), turned by yaw into the scene. Yaw 0 looks along +x, positive turns left
// (towards -z), as everywhere in the city. All lengths of a pose are shares of the animal's height, all angles radians.
//
// pose[P.x ..]: x, y       the trunk moved forward and up          pitch, roll     nose up; onto the right side
//               arch, bend back rounded; body curved to the left   neck, nod       neck and head raised (+) or lowered (-)
//               look, tilt head turned to the left; head on one side   jaw, ear    open; laid back
//               tail, curl, side   root of the tail raised, each further part more raised, swung to the left     trunk, coil: elephants
//               wave, beat amplitude and phase of a wave that runs down the tail (wagging, lizards)
//               open, flap, flex, sweep   wings: 0 folded to 1 open; raised; elbow and wrist bent as in the upstroke; swept back
//               own        0: feet belong to the ground, 1: feet belong to the body (lying on one side, jumping)
// and for each foot (right fore, left fore, right hind, left hind) F.x, F.y, F.z (from its place at rest: forward, up, outwards),
//               F.toe (heel raised), F.can (cannon leans forward), F.out (knee or elbow turned outwards)
import { hypot } from './sum.js';
export const P = Object.fromEntries('x y pitch roll arch bend neck nod look tilt jaw ear tail curl side trunk coil wave beat open flap flex sweep own'.split(' ').map((n, i) => [n, i])); // prettier-ignore
const N0 = Object.keys(P).length;
export const F = { x: 0, y: 1, z: 2, toe: 3, can: 4, out: 5 },
  FEET = ['rf', 'lf', 'rh', 'lh'],
  foot = (i) => N0 + i * 6, // where the numbers of foot i begin: x, y, z, toe, can, out
  POSE = N0 + 24;
export const newPose = () => new Float64Array(POSE);
// { y: -.5, rf: { x: .1 }, fore: {...}, hind: {...}, all: {...} } -> numbers
export function posture(o) {
  const p = newPose(),
    each = { fore: [0, 1], hind: [2, 3], all: [0, 1, 2, 3], rf: [0], lf: [1], rh: [2], lh: [3] };
  for (const [k, v] of Object.entries(o))
    if (k in P) p[P[k]] = v;
    else if (each[k]) for (const i of each[k]) for (const [q, w] of Object.entries(v)) p[foot(i) + F[q]] = w;
    else throw new Error('posture: ' + k);
  return p;
}
export const blend = (out, a, b, t) => {
  for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
};
const { sin, cos, sqrt, min, max, abs, acos } = Math;

// ---- small matrices: 3 x 3 in rows, inside longer arrays ----
const mul = (A, a, B, b, C, c) => {
  // C = A B
  const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = [
    A[a],
    A[a + 1],
    A[a + 2],
    A[a + 3],
    A[a + 4],
    A[a + 5],
    A[a + 6],
    A[a + 7],
    A[a + 8],
  ];
  const b0 = B[b], b1 = B[b + 1], b2 = B[b + 2], b3 = B[b + 3], b4 = B[b + 4], b5 = B[b + 5], b6 = B[b + 6], b7 = B[b + 7], b8 = B[b + 8]; // prettier-ignore
  C[c] = a0 * b0 + a1 * b3 + a2 * b6;
  C[c + 1] = a0 * b1 + a1 * b4 + a2 * b7;
  C[c + 2] = a0 * b2 + a1 * b5 + a2 * b8;
  C[c + 3] = a3 * b0 + a4 * b3 + a5 * b6;
  C[c + 4] = a3 * b1 + a4 * b4 + a5 * b7;
  C[c + 5] = a3 * b2 + a4 * b5 + a5 * b8;
  C[c + 6] = a6 * b0 + a7 * b3 + a8 * b6;
  C[c + 7] = a6 * b1 + a7 * b4 + a8 * b7;
  C[c + 8] = a6 * b2 + a7 * b5 + a8 * b8;
};
// turned about y by yaw (left), then z by pitch (nose up), then x by roll (right side down)
const T = new Float64Array(9);
const turn = (yaw, pitch, roll) => {
  const cy = cos(yaw), sy = sin(yaw), cz = cos(pitch), sz = sin(pitch), cx = cos(roll), sx = sin(roll); // prettier-ignore
  T[0] = cy * cz;
  T[1] = -cy * sz * cx + sy * sx;
  T[2] = cy * sz * sx + sy * cx;
  T[3] = sz;
  T[4] = cz * cx;
  T[5] = -cz * sx;
  T[6] = -sy * cz;
  T[7] = sy * sz * cx + cy * sx;
  T[8] = -sy * sz * sx + cy * cx;
  return T;
};

export const LEAN = 0.6; // the trunk follows a slope to the side only so far
export class Rig {
  // names, up, at as grow() answers them; K: the kind
  constructor(K, { bones, up, at }) {
    this.K = K;
    this.n = bones.length;
    this.no = Object.fromEntries(bones.map((b, i) => [b, i]));
    this.up = Int16Array.from(up);
    this.at = Float64Array.from(at.flat());
    this.R = new Float64Array(this.n * 9); // turns
    this.X = new Float64Array(this.n * 3); // places
    this.h = K.height;
    const no = this.no,
      chain = (r) => r.filter((b) => b in no).map((b) => no[b]);
    this.spine = chain(['hips', 'loin', 'chest']);
    this.neck = chain(['neck1', 'neck2', 'neck3', 'neck4', 'head']);
    this.tail = chain(['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6']);
    this.nose = chain(['trunk1', 'trunk2', 'trunk3', 'trunk4', 'trunk5', 'trunk6']);
    this.jaw = no.jaw ?? -1;
    this.ears = chain(['earR', 'earL']);
    this.wings = [chain(['wing1R', 'wing2R', 'wing3R']), chain(['wing1L', 'wing2L', 'wing3L'])];
    this.folded = chain(['foldR', 'foldL']);
    // how the bend of a long neck is shared out
    this.ess = K.ess || null;
    this.legs = [
      ['armR', 'elbowR', 'wristR', 'handR'],
      ['armL', 'elbowL', 'wristL', 'handL'],
      ['thighR', 'kneeR', 'hockR', 'footR'],
      ['thighL', 'kneeL', 'hockL', 'footL'],
    ].map((c, i) => new Leg(this, chain(c), i));
    // bones that only hang on their parent
    const led = new Set([
      ...this.spine,
      ...this.neck,
      ...this.tail,
      ...this.nose,
      this.jaw,
      ...this.ears,
      ...this.wings.flat(),
      ...this.folded,
      ...this.legs.flatMap((l) => l.b),
    ]);
    this.rest = bones.map((_, i) => i).filter((i) => !led.has(i));
    // what the trunk turns about: half way between hips and shoulders
    const b = this.legs[2].b.length ? this.legs[2].A0 : [0, 0, 0],
      a = this.legs[0].b.length ? this.legs[0].A0 : b;
    this.C0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0];
    this.Y = new Float64Array(9); // heading
    this.B = new Float64Array(9); // trunk
    this.short = 0; // how far some foot is out of reach, metres
  }
  // hangs bone i on its parent, turned by angles in the parent's own frame
  hang(i, yaw, pitch, roll) {
    const p = this.up[i],
      { R, X, at } = this;
    turn(yaw, pitch, roll);
    mul(R, p * 9, T, 0, R, i * 9);
    const x = at[i * 3] - at[p * 3],
      y = at[i * 3 + 1] - at[p * 3 + 1],
      z = at[i * 3 + 2] - at[p * 3 + 2],
      o = p * 9;
    X[i * 3] = X[p * 3] + R[o] * x + R[o + 1] * y + R[o + 2] * z;
    X[i * 3 + 1] = X[p * 3 + 1] + R[o + 3] * x + R[o + 4] * y + R[o + 5] * z;
    X[i * 3 + 2] = X[p * 3 + 2] + R[o + 6] * x + R[o + 7] * y + R[o + 8] * z;
  }
  // p: pose; yaw; slope: the ground rises so much ahead (radians), lean: to the right; feet: 12 numbers, where the soles stand (from the
  // animal's own point, turned as the scene), or null: under the body. out: 12 numbers a bone, rows of a 3 x 4 matrix, from `o` on.
  solve(p, yaw, slope, lean, feet, out, o = 0) {
    const { R, X, at, h, spine, C0, B, Y } = this,
      S = this.K.sway || 1;
    turn(yaw, 0, 0);
    Y.set(T);
    this.ahead = Math.tan(slope);
    this.right = Math.tan(-lean / LEAN);
    turn(yaw, slope + p[P.pitch], lean + p[P.roll]);
    B.set(T);
    // spine: the hips turn one way, the chest the other, and the middle stays where it is
    const [hips, loin, chest] = spine,
      arch = p[P.arch],
      bend = p[P.bend];
    turn(-bend * 0.5, arch * 0.5, 0);
    mul(B, 0, T, 0, R, hips * 9);
    X[hips * 3] = X[hips * 3 + 1] = X[hips * 3 + 2] = 0;
    this.hang(loin, bend * 0.5, -arch * 0.5, 0);
    this.hang(chest, bend * 0.5, -arch * 0.5, 0);
    // middle of the trunk as it is now: halfway between where hips and chest carry it
    let mx = 0,
      my = 0,
      mz = 0;
    for (const b of [hips, chest]) {
      const x = C0[0] - at[b * 3],
        y = C0[1] - at[b * 3 + 1],
        q = b * 9;
      mx += (X[b * 3] + R[q] * x + R[q + 1] * y) / 2;
      my += (X[b * 3 + 1] + R[q + 3] * x + R[q + 4] * y) / 2;
      mz += (X[b * 3 + 2] + R[q + 6] * x + R[q + 7] * y) / 2;
    }
    const fx = C0[0] + p[P.x] * h,
      cx = Y[0] * fx - mx,
      cy = C0[1] + p[P.y] * h - my,
      cz = Y[6] * fx - mz;
    this.mid = cy + my;
    for (const b of spine) {
      X[b * 3] += cx;
      X[b * 3 + 1] += cy;
      X[b * 3 + 2] += cz;
    }
    // neck and head share the turning; the head makes up for some of the pitch of the trunk
    const N = this.neck,
      m = N.length,
      level = -(p[P.pitch] + slope) * (this.K.level ?? 0.5);
    for (let i = 0; i < m; i++) {
      const last = i === m - 1;
      this.hang(
        N[i],
        (p[P.look] - bend * 0.5) / m,
        (last ? p[P.nod] + level * 0.5 : (p[P.neck] + level * 0.5) / (m - 1)) + (this.ess ? this.ess[i] * p[P.coil] : 0),
        last ? p[P.tilt] : 0,
      );
    }
    if (this.jaw >= 0) this.hang(this.jaw, 0, -p[P.jaw], 0);
    for (let i = 0; i < this.ears.length; i++) {
      const s = i ? -1 : 1;
      // laid back, or for wide ears fanned
      this.hang(this.ears[i], s * p[P.ear] * (this.K.fan ?? 0.6), p[P.ear] * (this.K.fold ?? 0.9), 0);
    }
    for (let i = 0; i < this.tail.length; i++) {
      const k = i ? p[P.curl] : p[P.tail];
      const w = p[P.wave] ? p[P.wave] * sin(p[P.beat] - i * 0.8) * (0.6 + 0.25 * i) : 0;
      const side = -p[P.side] * (i ? 0.45 : 1) * S + w;
      this.hang(this.tail[i], side, -k, 0);
      // it comes to lie on the ground instead of going into it, unless the animal sits on a wall or a branch
      const b = this.tail[i],
        c = this.tail[i + 1] ?? this.up[b],
        l = hypot(at[c * 3] - at[b * 3], at[c * 3 + 1] - at[b * 3 + 1], at[c * 3 + 2] - at[b * 3 + 2]),
        q = b * 9,
        x = X[b * 3],
        z = X[b * 3 + 2],
        // how high this joint is over the slope
        up = X[b * 3 + 1] - (x * Y[0] + z * Y[6]) * this.ahead - (x * Y[2] + z * Y[8]) * this.right;
      if (this.over || up > l * 1.5) continue;
      // the way this piece points: at rest from its joint to the next one, turned
      const e = i + 1 < this.tail.length ? 1 : -1,
        dx = (e * (at[c * 3] - at[b * 3])) / l,
        dy = (e * (at[c * 3 + 1] - at[b * 3 + 1])) / l,
        back = -Y[0] * (R[q] * dx + R[q + 1] * dy) - Y[6] * (R[q + 6] * dx + R[q + 7] * dy),
        now = Math.atan2(-R[q + 3] * dx - R[q + 4] * dy, back), // how steeply it points down, past the vertical too
        rise = Math.atan(this.ahead),
        // the steepest it may, before its end touches a ground that itself falls away behind
        most = rise + Math.asin(max(-1, min(1, ((up - this.K.height * 0.03) / l) * cos(rise))));
      if (now > most && X[hips * 3 + 1] > 0) this.hang(b, side, -k - (now - most), 0);
    }
    for (let i = 0; i < this.nose.length; i++) {
      const u = i / (this.nose.length - 1);
      this.hang(this.nose[i], p[P.look] * 0.08, i ? p[P.coil] * (0.25 + 1.1 * u) : p[P.trunk], 0);
    }
    if (this.wings[0].length) this.fly(p);
    this.short = 0;
    for (const l of this.legs) if (l.b.length) l.solve(p, feet);
    // ears that hang over at half their length, each its own way
    for (const i of this.rest)
      this.hang(i, 0, this.tips && i === this.no.tipR ? -this.tips[0] : this.tips && i === this.no.tipL ? -this.tips[1] : 0, 0);
    write(this, out, o);
    return out;
  }
  // Folded wings lie on the body as one closed shell; to fly they change places with the open ones within a tenth of a second.
  fly(p) {
    const open = p[P.open],
      grown = open < 0.35 ? 0.001 : min(1, 0.25 + (open - 0.35) * 1.6),
      shut = open < 0.35 ? 1 : max(0.001, 1 - (open - 0.35) * 5),
      flap = p[P.flap],
      flex = p[P.flex],
      sweep = p[P.sweep];
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1,
        w = this.wings[k];
      this.hang(w[0], -s * (sweep * 0.5 - flex * 0.35 + (1 - open) * 0.9), 0, -s * flap * 0.8);
      this.scale(w[0], grown);
      this.hang(w[1], -s * (flex * 0.75 - sweep * 0.2 - (1 - open) * 1.6), 0, -s * (flap * 0.3 - flex * 0.35));
      this.hang(w[2], -s * (sweep * 0.7 + flex * 0.55 + (1 - open) * 1.9), 0, -s * (flap * 0.25 - flex * 0.55));
      if (this.folded.length) {
        this.hang(this.folded[k], 0, 0, 0);
        this.scale(this.folded[k], shut);
      }
    }
  }
  scale(i, s) {
    for (let k = 0; k < 9; k++) this.R[i * 9 + k] *= s;
  }
}
// Bodies without walking legs, or with too many: every bone swings about its parent as the kind tells it to.
// K.swing: { bone: { yaw, pitch, roll } }, each a list [of waves, still part, share of bend, share of open]: waves [amplitude, lag, harmonic]
export class Loose {
  constructor(K, { bones, up, at }) {
    this.K = K;
    this.n = bones.length;
    this.no = Object.fromEntries(bones.map((b, i) => [b, i]));
    this.up = Int16Array.from(up);
    this.at = Float64Array.from(at.flat());
    this.R = new Float64Array(this.n * 9);
    this.X = new Float64Array(this.n * 3);
    this.h = K.height;
    this.legs = [];
    this.short = 0;
    this.turns = bones.map((b) => {
      const left = b.endsWith('L') && !(b in (K.swing || {})),
        s = K.swing?.[left ? b.slice(0, -1) + 'R' : b] || {};
      return ['yaw', 'pitch', 'roll'].map((k, q) => {
        const [amp = 0, lag = 0, still = 0, bend = 0, open = 0, sweep = 0, up2 = 0] = s[k] || [],
          m = left && q !== 1 ? -1 : 1;
        return [amp * m, lag + (left ? (s.lagL ?? 0) : 0), still * m, bend * (q === 1 ? 1 : 1), open * m, sweep * m, up2 * m];
      });
    });
    this.puff = bones.map((b) => K.swing?.[b]?.puff || null);
  }
  hang(...a) {
    Rig.prototype.hang.apply(this, a);
  }
  // pose: x, y, pitch, roll as for the others; beat: the phase of the swing, wave: how strong (1 as modelled); bend: turning; open, sweep
  solve(p, yaw, slope, lean, feet, out, o = 0) {
    const { R, X, at, h } = this,
      ph = p[P.beat],
      amp = p[P.wave];
    const swing = (q) =>
      q[2] + q[0] * amp * sin(ph - q[1]) + q[3] * p[P.bend] + q[4] * p[P.open] + q[5] * p[P.sweep] + q[6] * p[P.flap];
    for (let i = 0; i < this.n; i++) {
      const [a, b, c] = this.turns[i];
      if (this.up[i] < 0) {
        turn(yaw, slope + p[P.pitch] + swing(b), lean + p[P.roll] + swing(c));
        if (this.K.swing) {
          const y = swing(a);
          if (y) {
            M9.set(T);
            turn(y, 0, 0);
            mul(M9, 0, T, 0, R, i * 9);
          } else R.set(T, i * 9);
        } else R.set(T, i * 9);
        X[i * 3] = cos(yaw) * (p[P.x] * h + at[i * 3]);
        X[i * 3 + 1] = at[i * 3 + 1] + p[P.y] * h;
        X[i * 3 + 2] = -sin(yaw) * (p[P.x] * h + at[i * 3]);
      } else this.hang(i, swing(a), swing(b), swing(c));
      const f = this.puff[i];
      if (f) {
        // swells and shrinks: bells of jellyfish, throats of frogs
        const s = 1 + f[0] * amp * sin(ph - f[1]);
        for (const k of [1, 2, 4, 5, 7, 8]) R[i * 9 + k] *= s;
      }
    }
    write(this, out, o);
    return out;
  }
}
const M9 = new Float64Array(9);
// turns and places of all bones as matrices that move points given in the rest pose
function write({ n, R, X, at }, out, o) {
  for (let i = 0; i < n; i++) {
    const q = i * 9,
      w = o + i * 12,
      x = at[i * 3],
      y = at[i * 3 + 1],
      z = at[i * 3 + 2];
    for (let r = 0; r < 3; r++) {
      const a = R[q + r * 3],
        b = R[q + r * 3 + 1],
        c = R[q + r * 3 + 2];
      out[w + r * 4] = a;
      out[w + r * 4 + 1] = b;
      out[w + r * 4 + 2] = c;
      out[w + r * 4 + 3] = X[i * 3 + r] - (a * x + b * y + c * z);
    }
  }
}
// a leg: upper bone, lower bone, cannon (metacarpals or metatarsals), foot. The cannon follows the foot, the two above bend to meet it.
class Leg {
  constructor(rig, b, i) {
    this.rig = rig;
    this.b = b;
    this.i = i;
    this.rest = [0, 0, 0];
    this.D = new Float64Array(3);
    if (!b.length) return;
    const at = (k) => [0, 1, 2].map((q) => rig.at[b[k] * 3 + q]);
    [this.A0, this.B0, this.C0, this.D0] = [0, 1, 2, 3].map(at);
    this.side = i % 2 ? -1 : 1;
    const d = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      len = (v) => hypot(...v);
    this.L1 = len(d(this.A0, this.B0));
    this.L2 = len(d(this.B0, this.C0));
    this.L3 = len(d(this.D0, this.C0));
    // which way the knee points at rest
    const ac = d(this.A0, this.C0),
      ab = d(this.A0, this.B0),
      t = (ab[0] * ac[0] + ab[1] * ac[1] + ab[2] * ac[2]) / (ac[0] ** 2 + ac[1] ** 2 + ac[2] ** 2),
      q = [ab[0] - ac[0] * t, ab[1] - ac[1] * t, ab[2] - ac[2] * t],
      own = rig.K.knees?.[i >> 1];
    this.pole = own
      ? [own[0], own[1], own[2] * this.side]
      : len(q) > 0.004 * rig.h
        ? q.map((x) => x / len(q))
        : [i < 2 ? -1 : 1, 0, 0];
    this.base = [
      this.frame(d(this.A0, this.B0), this.pole),
      this.frame(d(this.B0, this.C0), this.pole),
      this.frame(d(this.C0, this.D0), [1, 0, 0]),
    ];
    this.rest = [this.D0[0], 0, this.D0[2]]; // the sole
    this.toe = rig.K.toes?.[i >> 1] ?? 0.05 * rig.h; // from there to the tip on which the foot rolls
    this.reach = (this.L1 + this.L2) * 0.9985;
    this.knee = 0; // angle at the knee, for the tests
  }
  // axes: along the bone, across the plane of the leg, and the third; as columns
  frame(u, pole) {
    const l = hypot(...u),
      a = u.map((x) => x / l),
      n = [a[1] * pole[2] - a[2] * pole[1], a[2] * pole[0] - a[0] * pole[2], a[0] * pole[1] - a[1] * pole[0]],
      k = hypot(...n),
      b = n.map((x) => x / k),
      c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return Float64Array.of(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); // rows, that is the transpose
  }
  // turn of a bone: from its axes at rest to those along (ux, uy, uz) with the plane towards (px, py, pz)
  aim(bone, base, ux, uy, uz, px, py, pz) {
    const l = 1 / (sqrt(ux * ux + uy * uy + uz * uz) || 1e-9);
    ux *= l;
    uy *= l;
    uz *= l;
    let nx = uy * pz - uz * py,
      ny = uz * px - ux * pz,
      nz = ux * py - uy * px;
    const k = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1e-9);
    nx *= k;
    ny *= k;
    nz *= k;
    const M = AXES;
    M[0] = ux;
    M[3] = uy;
    M[6] = uz;
    M[1] = nx;
    M[4] = ny;
    M[7] = nz;
    M[2] = uy * nz - uz * ny;
    M[5] = uz * nx - ux * nz;
    M[8] = ux * ny - uy * nx;
    mul(M, 0, base, 0, this.rig.R, bone * 9);
  }
  solve(p, feet) {
    const { rig, b, rest, side } = this,
      { R, X, Y, B, h, up, at, C0: M0 } = rig,
      o = foot(this.i),
      own = p[P.own];
    // the joint at the top
    const u = up[b[0]],
      q = u * 9,
      ax = at[b[0] * 3] - at[u * 3],
      ay = at[b[0] * 3 + 1] - at[u * 3 + 1],
      az = at[b[0] * 3 + 2] - at[u * 3 + 2],
      Ax = X[u * 3] + R[q] * ax + R[q + 1] * ay + R[q + 2] * az,
      Ay = X[u * 3 + 1] + R[q + 3] * ax + R[q + 4] * ay + R[q + 5] * az,
      Az = X[u * 3 + 2] + R[q + 6] * ax + R[q + 7] * ay + R[q + 8] * az;
    // the sole: where it stands, or its place under the body, moved by the pose
    const mx = p[o] * h,
      my = p[o + 1] * h,
      mz = p[o + 2] * h * side;
    let Gx = Y[0] * (rest[0] + mx) + Y[2] * (rest[2] + mz),
      Gy = my,
      Gz = Y[6] * (rest[0] + mx) + Y[8] * (rest[2] + mz);
    if (feet) {
      const f = this.i * 3;
      Gx = feet[f] + Y[0] * mx + Y[2] * mz;
      Gy = feet[f + 1] + my + mx * rig.ahead + mz * rig.right; // a folded leg lies along the slope
      Gz = feet[f + 2] + Y[6] * mx + Y[8] * mz;
    }
    if (own > 0) {
      // carried by the trunk
      const x = rest[0] + mx - M0[0],
        y = rest[1] + my - M0[1],
        z = rest[2] + mz,
        fx = M0[0] + p[P.x] * h;
      Gx += (Y[0] * fx + B[0] * x + B[1] * y + B[2] * z - Gx) * own;
      Gy += (rig.mid + B[3] * x + B[4] * y + B[5] * z - Gy) * own;
      Gz += (Y[6] * fx + B[6] * x + B[7] * y + B[8] * z - Gz) * own;
    }
    // directions of the leg's own plane: ahead and up, of the heading or of the trunk
    const Hx = Y[0] + (B[0] - Y[0]) * own, Hy = B[3] * own, Hz = Y[6] + (B[6] - Y[6]) * own, // prettier-ignore
      Ux = B[1] * own, Uy = 1 + (B[4] - 1) * own, Uz = B[7] * own; // prettier-ignore
    // the foot rolls over its toes
    const toe = p[o + 3],
      ct = cos(toe),
      st = sin(toe),
      ty = this.D0[1],
      dx = -this.toe * ct + ty * st + this.toe,
      dy = this.toe * st + ty * ct;
    const Dx = Gx + Hx * dx + Ux * dy, Dy = Gy + Hy * dx + Uy * dy, Dz = Gz + Hz * dx + Uz * dy; // prettier-ignore
    // cannon
    const cx0 = this.C0[0] - this.D0[0],
      cy0 = this.C0[1] - this.D0[1],
      cz0 = this.C0[2] - this.D0[2],
      ca = p[o + 4] + toe * 0.35,
      cc = cos(ca),
      cs = sin(ca),
      cx = cx0 * cc + cy0 * cs,
      cy = -cx0 * cs + cy0 * cc;
    const Zx = Uy * Hz - Uz * Hy, Zy = Uz * Hx - Ux * Hz, Zz = Ux * Hy - Uy * Hx; // prettier-ignore
    let Cx = Dx + Hx * cx + Ux * cy - Zx * cz0,
      Cy = Dy + Hy * cx + Uy * cy - Zy * cz0,
      Cz = Dz + Hz * cx + Uz * cy - Zz * cz0;
    let vx = Cx - Ax,
      vy = Cy - Ay,
      vz = Cz - Az,
      L = sqrt(vx * vx + vy * vy + vz * vz);
    const { L1, L2, reach } = this,
      least = abs(L1 - L2) + 0.12 * min(L1, L2);
    if (L > reach || L < least) {
      const k = (L > reach ? reach : least) / (L || 1e-9);
      if (L > reach) rig.short = max(rig.short, L - reach);
      vx *= k;
      vy *= k;
      vz *= k;
      L *= k;
      Cx = Ax + vx;
      Cy = Ay + vy;
      Cz = Az + vz;
    }
    // the knee: along the line from hip to hock, then sideways towards the pole
    const a = (L1 * L1 - L2 * L2 + L * L) / (2 * L),
      r = sqrt(max(0, L1 * L1 - a * a)),
      // pole, given in the animal's rest frame, turned with the trunk and spread by F.out
      po = this.pole,
      out = p[o + 5],
      c1 = cos(out),
      s1 = sin(out);
    const lx = po[0] * c1, ly = po[1], lz = po[2] * c1 + side * s1; // prettier-ignore
    let px = R[q] * lx + R[q + 1] * ly + R[q + 2] * lz,
      py = R[q + 3] * lx + R[q + 4] * ly + R[q + 5] * lz,
      pz = R[q + 6] * lx + R[q + 7] * ly + R[q + 8] * lz;
    const ix = vx / L, iy = vy / L, iz = vz / L, g = px * ix + py * iy + pz * iz; // prettier-ignore
    px -= ix * g;
    py -= iy * g;
    pz -= iz * g;
    const pl = 1 / (sqrt(px * px + py * py + pz * pz) || 1e-9);
    px *= pl;
    py *= pl;
    pz *= pl;
    const Bx = Ax + ix * a + px * r, By = Ay + iy * a + py * r, Bz = Az + iz * a + pz * r; // prettier-ignore
    this.knee = acos(max(-1, min(1, (L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2))));
    const put = (i, x, y, z) => ((X[i * 3] = x), (X[i * 3 + 1] = y), (X[i * 3 + 2] = z));
    put(b[0], Ax, Ay, Az);
    put(b[1], Bx, By, Bz);
    put(b[2], Cx, Cy, Cz);
    this.aim(b[0], this.base[0], Bx - Ax, By - Ay, Bz - Az, px, py, pz);
    this.aim(b[1], this.base[1], Cx - Bx, Cy - By, Cz - Bz, px, py, pz);
    this.aim(b[2], this.base[2], Dx - Cx, Dy - Cy, Dz - Cz, Hx, Hy, Hz);
    // the foot lies flat on its frame, heel raised by toe
    const e = b[3] * 9;
    put(b[3], Cx + (Dx - Cx) * 1, Cy + (Dy - Cy) * 1, Cz + (Dz - Cz) * 1);
    // columns: ahead, up, right; turned by -toe about the right
    const fx = Hx * ct - Ux * st, fy = Hy * ct - Uy * st, fz = Hz * ct - Uz * st, gx = Hx * st + Ux * ct, gy = Hy * st + Uy * ct, gz = Hz * st + Uz * ct; // prettier-ignore
    R[e] = fx;
    R[e + 3] = fy;
    R[e + 6] = fz;
    R[e + 1] = gx;
    R[e + 4] = gy;
    R[e + 7] = gz;
    R[e + 2] = -Zx;
    R[e + 5] = -Zy;
    R[e + 8] = -Zz;
    this.D[0] = Gx;
    this.D[1] = Gy;
    this.D[2] = Gz;
  }
}
const AXES = new Float64Array(9);
export const rigOf = (K, A) => (K.shape && !K.swing ? new Rig(K, A) : new Loose(K, A));
