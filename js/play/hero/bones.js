// Any skinned person on this game's movements. A figure from elsewhere has bones with other names, other axes and other lengths. Here their
// names are found, their joints become a resting body as rig.js describes one, their recordings become poses as pose.js describes them, and
// a finished pose goes back on to their bones. So everything that works on a pose works for every figure: gestures, looking round, hands on
// a wheel, feet on the ground. Runs in Node too (tools/test/bones.mjs).
import { add, between, clamp, cross, dot, len, mix, ONE, qinv, qmul, slerp, square, ss, sub, turn, unit } from './maths.js';
import { BODY, BONE, PARENT, SIDES, rest } from './rig.js';
import { still } from './pose.js';
import { Chain } from './limbs.js';

const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'],
  TALL = 1.72; // the height all lengths of a resting body belong to
// our name -> theirs, in the ways most figures are named. # is the side, a list is tried in order
const TABLES = {
  biped: {
    test: /^bip\d* /,
    side: ['l', 'r'],
    hips: ['bip01 pelvis', 'bip001 pelvis'],
    spine1: 'spine', spine2: 'spine1', chest: ['spine3', 'spine2'], neck: 'neck', head: 'head',
    clav: '# clavicle', arm: '# upperarm', fore: '# forearm', hand: '# hand', thigh: '# thigh', shin: '# calf', foot: '# foot', toe: '# toe0',
    finger: (f, j) => `# finger${f}${j || ''}`,
  },
  // the spine counts downwards here: Hips, Spine02, Spine01, Spine, neck, Head
  downward: {
    test: /^spine0[12]$/,
    side: ['left', 'right'],
    hips: 'hips', spine1: 'spine02', spine2: 'spine01', chest: 'spine', neck: 'neck', head: 'head',
    clav: '#shoulder', arm: '#arm', fore: '#forearm', hand: '#hand', thigh: '#upleg', shin: '#leg', foot: '#foot', toe: '#toebase',
    finger: (f, j) => `#hand${['thumb', 'index', 'middle', 'ring', 'pinky'][f]}${j + 1}`,
  },
  mixamo: {
    test: /^mixamorig/,
    side: ['left', 'right'],
    hips: 'hips', spine1: 'spine', spine2: 'spine1', chest: 'spine2', neck: 'neck', head: 'head',
    clav: '#shoulder', arm: '#arm', fore: '#forearm', hand: '#hand', thigh: '#upleg', shin: '#leg', foot: '#foot', toe: '#toebase',
    finger: (f, j) => `#hand${['thumb', 'index', 'middle', 'ring', 'pinky'][f]}${j + 1}`,
  },
  humanoid: {
    test: /^(pelvis|spine_0\d|upperarm_[lr])$/,
    side: ['l', 'r'],
    hips: 'pelvis', spine1: 'spine_01', spine2: ['spine_03', 'spine_02'], chest: ['spine_05', 'spine_04', 'spine_03'], neck: 'neck_01', head: 'head',
    clav: 'clavicle_#', arm: 'upperarm_#', fore: 'lowerarm_#', hand: 'hand_#', thigh: 'thigh_#', shin: 'calf_#', foot: 'foot_#', toe: 'ball_#',
    finger: (f, j) => `${['thumb', 'index', 'middle', 'ring', 'pinky'][f]}_0${j + 1}_#`,
  },
}; // prettier-ignore
const plain = (n) => n.toLowerCase().replace(/^mixamorig\d*[:_]?/, '').replace(/^(bip\d*)[ _]/, '$1 '); // prettier-ignore

/** names of a skeleton -> { style, of: our name -> index in it }; throws when a bone that carries the body is missing */
export function named(names) {
  const low = names.map((n) => n.toLowerCase().replace(/^(bip\d*)[_]/, '$1 ')),
    style = Object.keys(TABLES).find((k) => low.some((n) => TABLES[k].test.test(n)));
  if (!style) throw new Error('no skeleton known by these names: ' + names.slice(0, 5).join(', '));
  const T = TABLES[style],
    own = low.map((n) => (style === 'biped' ? n : plain(n))),
    of = {},
    find = (want) => {
      for (const w of [want].flat()) {
        const i = own.findIndex((n) => n === w || (style === 'biped' && n.replace(/^bip\d* /, '') === w));
        if (i >= 0 && !Object.values(of).includes(i)) return i;
      }
      return -1;
    },
    put = (ours, want) => {
      const i = find(want);
      if (i >= 0) of[ours] = i;
    };
  for (const n of ['hips', 'chest', 'spine1', 'spine2', 'neck', 'head']) put(n, T[n]); // the chest first: a short spine lacks a middle, not a top
  SIDES.forEach((s, k) => {
    const sided = (w) => [w].flat().map((q) => q.replace('#', T.side[k]));
    for (const n of ['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe']) put(n + s, sided(T[n]));
    for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) put(FINGERS[f] + j + s, sided(T.finger(f, j)));
  });
  for (const n of [
    'hips',
    'chest',
    'head',
    ...SIDES.flatMap((s) => ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].map((b) => b + s)),
  ])
    if (of[n] === undefined) throw new Error(`${style} skeleton without ${n}`);
  return { style, of };
}

/**
 * One figure's skeleton. bones: [{ name, parent (index, -1), at: [x, y, z], turn: [x, y, z, w] }] as they stand in the pose the skin was
 * made in, both measured in the figure's own space: metres, y up, looking along z, soles at 0. tall: its height
 */
export class Skeleton {
  constructor(bones, tall) {
    this.bones = bones;
    this.tall = tall;
    this.k = tall / TALL;
    const { of, style } = named(bones.map((b) => b.name));
    this.of = of;
    this.style = style;
    // parents before children, whatever order the file has
    this.order = [];
    const done = new Set(),
      visit = (i) => {
        if (i < 0 || done.has(i)) return;
        visit(bones[i].parent);
        done.add(i);
        this.order.push(i);
      };
    bones.forEach((_, i) => visit(i));
    this.ours = new Array(bones.length).fill(-1); // their index -> ours
    for (const n in of) this.ours[of[n]] = BONE[n];
    this.rest = this.body();
    this.fix = this.align();
    this.m = new Float32Array(bones.length * 12);
    this.r = bones.map(() => [0.5, 0.5, 0.5, 0.5]);
    this.p = bones.map((b) => b.at.slice());
  }
  /** a resting body with this figure's lengths, standing as rig.js has it: its arms may be held out level in the file, here they hang */
  body() {
    const base = rest({ fem: 0, tall: TALL, sh: 1, hip: 1 }),
      out = base.map((p) => p.slice()),
      { of, bones, k } = this,
      at = (n) => (of[n] === undefined ? null : bones[of[n]].at.map((q) => q / k)),
      put = (n, p) => (out[BONE[n]] = p),
      far = (n, m) => len(sub(at(m), at(n))),
      way = (n, m) => unit(sub(base[BONE[m]], base[BONE[n]])),
      on = (n, m, l) => put(m, add(out[BONE[n]], way(n, m).map((q) => q * l))); // prettier-ignore
    for (const n of ['hips', 'chest', 'neck', 'head']) if (at(n)) put(n, at(n));
    const between_ = (n, a, b, t) => put(n, at(n) ?? out[BONE[a]].map((q, i) => mix(q, out[BONE[b]][i], t)));
    between_('spine1', 'hips', 'chest', 0.28);
    between_('spine2', 'hips', 'chest', 0.62);
    if (!at('neck')) between_('neck', 'chest', 'head', 0.7);
    // what only our own faces have goes along with the head
    const up = sub(out[BONE.head], base[BONE.head]);
    for (const n of ['jaw', ...SIDES.flatMap((s) => ['eye', 'lid', 'sag', 'brow', 'smile'].map((b) => b + s))])
      put(n, add(base[BONE[n]], up));
    for (const s of SIDES) {
      for (const n of ['clav', 'arm', 'thigh', 'shin', 'foot']) if (at(n + s)) put(n + s, at(n + s));
      on('arm' + s, 'fore' + s, far('arm' + s, 'fore' + s));
      on('fore' + s, 'hand' + s, far('fore' + s, 'hand' + s));
      const shift = sub(out[BONE['hand' + s]], base[BONE['hand' + s]]);
      for (const f of FINGERS)
        for (let j = 0; j < 3; j++) {
          const n = f + j + s,
            before = j ? f + (j - 1) + s : 'hand' + s;
          if (of[n] === undefined || of[before] === undefined) put(n, add(base[BONE[n]], shift));
          else on(before, n, far(before, n));
        }
      put('toe' + s, at('toe' + s) ?? add(out[BONE['foot' + s]], sub(base[BONE['toe' + s]], base[BONE['foot' + s]])));
      const half = (n, a, b, t = 0.5) => put(n + s, out[BONE[a + s]].map((q, i) => mix(q, out[BONE[b + s]][i], t))); // prettier-ignore
      half('armT', 'arm', 'fore');
      half('foreT', 'fore', 'hand');
      half('thighT', 'thigh', 'shin', 0.45);
      for (const [n, a] of [['midArm', 'arm'], ['midElbow', 'fore'], ['midThigh', 'thigh'], ['midKnee', 'shin']]) put(n + s, out[BONE[a + s]].slice()); // prettier-ignore
    }
    return out;
  }
  /** per bone of theirs the turn from how it lies in the file to how the same bone lies in the resting body */
  align() {
    const { of, bones, order } = this,
      out = bones.map(() => ONE),
      theirs = (a, b) => (of[a] === undefined || of[b] === undefined ? null : unit(sub(bones[of[b]].at, bones[of[a]].at))),
      own = (a, b) => unit(sub(this.rest[BONE[b]], this.rest[BONE[a]])),
      next = {};
    for (const s of SIDES) {
      Object.assign(next, {
        ['arm' + s]: 'fore' + s,
        ['fore' + s]: 'hand' + s,
        ['thigh' + s]: 'shin' + s,
        ['shin' + s]: 'foot' + s,
      });
      for (const f of FINGERS) for (let j = 0; j < 2; j++) next[f + j + s] = f + (j + 1) + s;
    }
    const name = {};
    for (const n in of) name[of[n]] = n;
    for (const i of order) {
      const n = name[i],
        up = bones[i].parent < 0 ? ONE : out[bones[i].parent];
      out[i] = up;
      if (!n) continue;
      if (/^(hips|spine|chest|neck|head|clav|foot|toe)/.test(n)) out[i] = ONE;
      else if (n.startsWith('hand')) {
        const s = n.slice(-1),
          a = theirs(n, 'middle0' + s),
          b = theirs('little0' + s, 'index0' + s);
        if (a && b) out[i] = pair(a, b, own(n, 'middle0' + s), own('little0' + s, 'index0' + s));
      } else if (next[n]) {
        const a = theirs(n, next[n]);
        if (a) out[i] = qmul(between(turn(up, a), own(n, next[n])), up);
      }
    }
    return out;
  }
  /** a pose of ours (bent by a Frame of this.rest) on to their bones: this.m, three rows of four per bone, for corners as the file has them */
  take(frame, at = frame.p[0]) {
    const { bones, order, ours, fix, r, p, m, k } = this;
    // (into the lists that are there: it is done for every figure close by, in every picture)
    for (let j = 0; j < order.length; j++) {
      const i = order[j],
        b = bones[i].at,
        o = ours[i],
        u = bones[i].parent,
        R = r[i],
        P = p[i];
      // the arm and the thigh of a Frame are written with part of their twist left out: whole() has all of it
      if (o >= 0) {
        const a = frame.whole(o),
          f = fix[i];
        R[0] = a[3] * f[0] + a[0] * f[3] + a[1] * f[2] - a[2] * f[1];
        R[1] = a[3] * f[1] - a[0] * f[2] + a[1] * f[3] + a[2] * f[0];
        R[2] = a[3] * f[2] + a[0] * f[1] - a[1] * f[0] + a[2] * f[3];
        R[3] = a[3] * f[3] - a[0] * f[0] - a[1] * f[1] - a[2] * f[2];
      } else {
        const a = u < 0 ? ONE : r[u];
        for (let e = 0; e < 4; e++) R[e] = a[e];
      }
      if (o === 0) for (let e = 0; e < 3; e++) P[e] = b[e] + (at[e] - this.rest[0][e]) * k;
      else if (u < 0) for (let e = 0; e < 3; e++) P[e] = b[e];
      else {
        const q = r[u],
          c = bones[u].at,
          x = b[0] - c[0],
          y = b[1] - c[1],
          z = b[2] - c[2],
          tx = 2 * (q[1] * z - q[2] * y),
          ty = 2 * (q[2] * x - q[0] * z),
          tz = 2 * (q[0] * y - q[1] * x);
        P[0] = p[u][0] + (x + q[3] * tx + q[1] * tz - q[2] * ty);
        P[1] = p[u][1] + (y + q[3] * ty + q[2] * tx - q[0] * tz);
        P[2] = p[u][2] + (z + q[3] * tz + q[0] * ty - q[1] * tx);
      }
      write(m, i, R, P, b);
    }
    return m;
  }
  /** what they recorded, one picture of it, as a pose of ours. turns: [x, y, z, w] of every bone against its parent; hips: where the hips are */
  pose(turns, hips) {
    const { bones, order, ours, fix } = this,
      all = [], // how each bone stands in the figure's space
      skin = [], // and what has happened to it since the file's own pose
      out = still(),
      world = new Array(BODY);
    for (const i of order) {
      const u = bones[i].parent;
      all[i] = u < 0 ? turns[i] : qmul(all[u], turns[i]);
      skin[i] = qmul(all[i], qinv(bones[i].turn));
      if (ours[i] >= 0) world[ours[i]] = qmul(skin[i], qinv(fix[i]));
    }
    for (let i = 0; i < BODY; i++) {
      const u = PARENT[i];
      world[i] ??= u < 0 ? ONE : world[u];
      const q = u < 0 ? world[i] : qmul(qinv(world[u]), world[i]);
      out.q.set(q[3] < 0 ? q.map((e) => -e) : q, i * 4);
    }
    out.at = hips.map((q, e) => q / this.k - this.rest[0][e]);
    return out;
  }
  /** a recording: pictures of { turns, hips } at a steady rate -> Clip. speed: metres a second it was walked with, 0: on the spot */
  clip(pictures, rate, speed = 0) {
    const poses = pictures.map((q) => this.pose(q.turns, q.hips)),
      chain = new Chain(this.rest),
      ahead = poses.map((p) => chain.of(p, 'footL').p[2] - chain.of(p, 'footR').p[2]);
    // it counts from where the left foot is farthest ahead, wherever the file begins: only so can a walk and a run be mixed foot with foot
    return new Clip(poses, rate, { speed: speed / this.k, start: speed ? ahead.indexOf(Math.max(...ahead)) / poses.length : 0 });
  }
}
/** the turn that carries direction a and, as well as it can, b to c and d */
function pair(a, b, c, d) {
  const q = between(a, c),
    x = square(turn(q, b), c),
    y = square(d, c),
    s = dot(cross(x, y), c),
    w = Math.atan2(s, dot(x, y)) / 2;
  return qmul([c[0] * Math.sin(w), c[1] * Math.sin(w), c[2] * Math.sin(w), Math.cos(w)], q);
}
function write(m, i, [x, y, z, w], p, o) {
  const j = i * 12;
  m[j] = 1 - 2 * (y * y + z * z);
  m[j + 1] = 2 * (x * y - z * w);
  m[j + 2] = 2 * (x * z + y * w);
  m[j + 4] = 2 * (x * y + z * w);
  m[j + 5] = 1 - 2 * (x * x + z * z);
  m[j + 6] = 2 * (y * z - x * w);
  m[j + 8] = 2 * (x * z - y * w);
  m[j + 9] = 2 * (y * z + x * w);
  m[j + 10] = 1 - 2 * (x * x + y * y);
  for (let e = 0; e < 3; e++) m[j + e * 4 + 3] = p[e] - m[j + e * 4] * o[0] - m[j + e * 4 + 1] * o[1] - m[j + e * 4 + 2] * o[2];
}

/** a mix of poses: [[pose, share]], the shares add up to 1. out: a pose of the caller's that is written over, as this is asked for in every frame */
export function mixed(list, out = still()) {
  const { q, at } = out;
  let sum = 0;
  for (let n = 0; n < list.length; n++) {
    const p = list[n][0],
      w = list[n][1];
    if (w <= 0) continue;
    sum += w;
    const t = w / sum;
    if (t >= 1) {
      q.set(p.q);
      for (let e = 0; e < 3; e++) at[e] = p.at[e];
      continue;
    }
    for (let i = 0; i < BODY * 4; i += 4) nudge(q, p.q, i, t);
    for (let e = 0; e < 3; e++) at[e] = mix(at[e], p.at[e], t);
  }
  return out;
}
// slerp() of maths.js for the turn at i of a, in place
function nudge(a, b, i, t) {
  const x = a[i],
    y = a[i + 1],
    z = a[i + 2],
    r = a[i + 3];
  let d = x * b[i] + y * b[i + 1] + z * b[i + 2] + r * b[i + 3],
    s = 1;
  if (d < 0) ((d = -d), (s = -1));
  let u = 1 - t,
    v = t;
  if (d < 0.9995) {
    const o = Math.acos(d),
      k = 1 / Math.sin(o);
    u = Math.sin(u * o) * k;
    v = Math.sin(t * o) * k;
  }
  const X = x * u + b[i] * v * s,
    Y = y * u + b[i + 1] * v * s,
    Z = z * u + b[i + 2] * v * s,
    R = r * u + b[i + 3] * v * s,
    l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + R * R);
  a[i] = X * l;
  a[i + 1] = Y * l;
  a[i + 2] = Z * l;
  a[i + 3] = R * l;
}

/** A recording that goes round: poses at a steady rate, the last one followed by the first. speed: metres a second it was walked with;
 *  start: which share of the round the left heel lands at, so that a walk and a run can be mixed foot with foot */
export class Clip {
  constructor(poses, rate, { speed = 0, start = null } = {}) {
    this.poses = poses;
    this.long = poses.length / rate;
    this.speed = speed;
    this.start = start ?? 0;
  }
  /** u: share of the round, 0 where the left heel lands */
  at(u) {
    const n = this.poses.length,
      x = (((u + this.start) % 1) + 1) % 1 * n, // prettier-ignore
      i = Math.floor(x) % n;
    return mixed([[this.poses[i], 1 - (x - Math.floor(x))], [this.poses[(i + 1) % n], x - Math.floor(x)]], (this.out ??= still())); // prettier-ignore
  }
}
/** Walks and runs of one direction, slowest first, mixed so that the feet go exactly as fast as the body does */
export class Pace {
  constructor(clips) {
    this.clips = [...clips].sort((a, b) => a.speed - b.speed);
    this.u = 0;
  }
  /** which two and how much of the second */
  between(v) {
    const c = this.clips;
    let i = 0;
    while (i < c.length - 2 && v > c[i + 1].speed) i++;
    if (c.length < 2) return [c[0], c[0], 0];
    const t = clamp((v - c[i].speed) / (c[i + 1].speed - c[i].speed));
    // nobody half walks and half runs: a hurried walk stays one up to 2 m/s and then goes over within little
    return [c[i], c[i + 1], c[i].speed < 2 && c[i + 1].speed > 2.4 ? ss(0.3, 0.72, t) : t];
  }
  step(dt, v) {
    const [a, b, t] = this.between(v),
      // the length of a round and the way covered in it are mixed alike, then it is played as fast as the way asks for
      way = mix(a.speed * a.long, b.speed * b.long, t);
    this.u = (this.u + (way > 0.01 ? (v * dt) / way : dt / mix(a.long, b.long, t))) % 1;
    return mixed([[a.at(this.u), 1 - t], [b.at(this.u), t]], (this.out ??= still())); // prettier-ignore
  }
}
