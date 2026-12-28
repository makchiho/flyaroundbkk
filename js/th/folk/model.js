// The people of the crowd as the painted figures of js/th/humans/, the same style as those one plays: who gets which figure and which
// colours, that figure's skeleton on our own poses (pose.js, acts.js), and a table of movements for all who are too far off to be posed one
// by one. No three.js, so it runs in Node (tools/test/folkmodel.mjs). Drawn by drawn.js.
import { Skeleton } from '../../play/hero/bones.js';
import { BONE, SIDES } from '../../play/hero/rig.js';
import { FIGURES } from '../../play/hero/figures.js';
import { bones } from '../humans/skeleton.js';
import { number as N } from '../../traffic/figure.js';
import { Poser } from './pose.js';
import { Stir } from './stir.js';
import { grown, read } from './cast.js';

const { floor, min, max } = Math,
  part = (x, from, size) => floor(x / from) % size;

/** the figures there are; eyes, iris, lid, brows, mouth: see FIGURES in js/play/hero/figures.js. raw: drawn as the file has them, nothing about them is mended. where the painted face looks
 *  grim: mien: a smile and brows (-1..1) over and above what one feels, calm: by how many metres the brows are raised for good, and their inner ends besides */
export const MODELS = [
  { name: 'shirt', ...FIGURES.shirt, open: true },
  { name: 'blossom', ...FIGURES.blossom, open: true },
  { name: 'office', ...FIGURES.office, oneCloth: true },
  {
    name: 'uncle',
    file: 'st-uncle',
    fem: 0,
    nape: 1.47,
    raw: true,
    eyes: [0.0305, 1.6075, 0.013, 0.006, 0, 0.09],
    iris: {
      open: [-0.013, -0.0006, 0.0132, -0.0003],
      rim: [0.0054, 0.0042, 0.0012],
      at: [0, 0.0003, 0.0053],
      tone: 0x3f2a1c,
      ball: 0.0105,
    },
    lid: 0x8e5846,
    brows: 0.0165,
    mien: [0.7, 0],
    calm: [0.005, 0.0135],
    face: { mouth: [1.54, 0.019, -0.002, 0] },
  },
  { name: 'blouse', ...FIGURES.blouse, open: true },
  {
    name: 'athlete',
    file: 'st-athlete',
    fem: 1,
    raw: true,
    eyes: [0.037, 1.5485, 0.016, 0.009, 0.2, 0.115],
    iris: {
      open: [-0.0158, -0.0052, 0.0165, 0.0035],
      rim: [0.0086, 0.0066, 0.0018],
      at: [-0.001, 0.0006, 0.0082],
      tone: 0x452a1e,
      ball: 0.014,
    },
    lid: 0x914d28,
    brows: 0.0265,
    calm: [0, 0.0055],
    face: { mouth: [1.4865, 0.03, 0.0115, 0.6] },
  },
  {
    name: 'granny',
    file: 'st-granny',
    fem: 1,
    raw: true,
    eyes: [0.0345, 1.49, 0.0145, 0.006, 0.1, 0.115],
    iris: {
      open: [-0.0135, -0.0022, 0.0135, 0.0003],
      rim: [0.0062, 0.0046, 0.0013],
      at: [-0.0004, 0.0004, 0.006],
      tone: 0x4a3222,
      ball: 0.0115,
    },
    lid: 0xe6a07f,
    brows: 0.025,
    face: { mouth: [1.4208, 0.028, 0.005, 0] },
  },
];
const ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
/** brows that frown, raised; pos: corners in a body of 1.72 m */
export function calmed(pos, { eyes, brows, calm }) {
  if (!calm) return;
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      e = pos[i + 1] - eyes[1] - brows;
    if (pos[i + 2] < 0.03 || x > 0.085 || e < -0.012 || e > 0.035) continue;
    const on = ss(-0.012, -0.004, e) * (1 - ss(0.008, 0.035, e)) * (1 - ss(0.06, 0.085, x)) * ss(0.03, 0.06, pos[i + 2]);
    pos[i + 1] += on * (calm[0] + calm[1] * (1 - ss(0.012, 0.042, x)));
  }
}
const FOOT = 262144; // where the foot stands in the second number of the wardrobe
const AT = Object.fromEntries(MODELS.map((m, i) => [m.name, i]));
// these are told by what they wear, and no figure wears it yet: they stay as they were
const OWN = new Set(['monk', 'school', 'beach', 'surfer', 'diver', 'dancer']);
// an open shirt in the colour of the trade over a white one is a vest; a closed one with a collar is a uniform
const VEST = new Set(['win', 'warden', 'rider']),
  UNIFORM = new Set(['police', 'guard']);
const HAT = Object.fromEntries(Object.entries(N.hat).map(([k, i]) => [i, k]));
/** what somebody wears on the head and on the back: [name for extras.js or null, its colour, bag or null, its colour] */
export function extras(row, at, role = null) {
  let hat = HAT[part(row[at], 32768, 8)] ?? null;
  if (role === 'builder') hat = 'hardhat';
  if (!HATS.has(hat)) hat = null;
  const gear = part(row[at + 2], 1, 8);
  return [
    hat,
    hat === 'ngob' ? 0xc2a673 : swap(row[at + 7]),
    gear === N.gear.pack ? 'pack' : gear === N.gear.cross ? 'cross' : null,
    swap(row[at + 6]),
  ];
}
const HATS = new Set(['cap', 'backcap', 'kapiyoh', 'bucket', 'sun', 'ngob', 'hardhat']);
const f = Math.fround,
  roll = (seed, k) => {
    const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
    return x - floor(x);
  };
/** the number of the figure for somebody: row, at: the twelve numbers of the wardrobe; seed: theirs; role: if the place says one. -1: none fits */
export function modelOf(row, at, seed, role = null, bare = false) {
  const k = figure(row, at, seed, role);
  // only three of them can take their shoes off; grey hair comes with the colours
  return k >= 0 && !MODELS[k].open && (bare || barefoot(row, at, role)) ? (MODELS[k].fem ? AT.blouse : AT.shirt) : k;
}
/** in a hall, on a mat, giving alms, in the mud of a field */
export const barefoot = (row, at, role = null) => role === 'giver' || part(row[at + 1], FOOT, 8) === N.foot.bare;
function figure(row, at, seed, role) {
  const q = read(row, at);
  if (!grown(q, role) || OWN.has(role) || q.trunk === 'robe' || q.hair === 'scarf') return -1;
  if (part(row[at], 4096, 8) === N.collar.sash) return -1;
  const old = q.years > 8,
    r = roll(f(seed), 1);
  if (q.fem > 0.5 && (VEST.has(role) || UNIFORM.has(role) || role === 'builder')) return AT.blouse;
  if (q.fem > 0.5)
    return old
      ? AT.granny
      : r < (role === 'runner' ? 1 : 0.24)
        ? AT.athlete
        : r > 0.95 && role !== 'tourist'
          ? AT.granny
          : AT.blouse;
  if (old) return AT.uncle;
  if (VEST.has(role) || q.trunk === 'jacket') return AT.shirt; // the other one has flowers painted on
  if (UNIFORM.has(role)) return AT.uncle;
  if (role === 'office' || (q.gear === 'pass' && role !== 'staff')) return r < 0.4 ? AT.office : AT.shirt;
  return r < 0.46 ? AT.shirt : r < 0.86 ? AT.blossom : AT.uncle;
}
const swap = (c) => part(c, 1, 256) * 65536 + part(c, 256, 256) * 256 + part(c, 65536, 256); // theirs are blue, green, red
// a colour takes the place of the mean of what is painted, whose lights are up to three times as bright: white cloth and fair hair must
// leave room for them
const dim = (c, most) => {
  const k = min(1, most / max((c >> 16) & 255, (c >> 8) & 255, c & 255, 1));
  // and a little of the grey of real cloth
  const g = 0.12 * k * (0.3 * ((c >> 16) & 255) + 0.6 * ((c >> 8) & 255) + 0.1 * (c & 255));
  return [16, 8, 0].reduce((s, b) => s | (Math.round(((c >> b) & 255) * k * 0.88 + g) << b), 0);
};
/** hair, skin, top, trousers as 0xRRGGBB, the second colour of a pattern, and its kind (0 plain, 1 stripes, 2 checks,
 *  3 flowers), with 8 more if what is under an open shirt has the colour of the shirt, 16 if it has the second one */
export function colours(row, at, model) {
  const kind = part(row[at + 2], 1024, 16),
    top = dim(swap(row[at + 4]), 218),
    low = dim(swap(row[at + 5]), 212);
  return [
    dim(swap(row[at + 9]), read(row, at).years > 8 ? 150 : 74),
    dim(swap(row[at + 8]), 208),
    MODELS[model].oneCloth ? low : top,
    low,
    swap(row[at + 3]),
    MODELS[model].open
      ? (kind < 4 ? kind : 0) + 8 * [0, 1, 1, 2][part(row[at + 11], 1, 256) % 4]
      : MODELS[model].oneCloth || kind > 3
        ? 0
        : kind,
  ];
}
/** how somebody differs from the next of the same figure: stout (-1..1), how wide the face, how strong the jaw (-1..1) */
export const shape = (row, at, seed) => [
  part(row[at + 11], 256, 256) / 127.5 - 1,
  roll(f(seed), 2) * 2 - 1,
  roll(f(seed), 3) * 2 - 1,
];

// so much further out than on the slim figure the poses are made for the front of each stands, metres
const FRONT = { office: 0.025, uncle: 0.075, blouse: 0.027, athlete: 0.04, granny: 0.06 };
/** how far hands before the body have to keep away from it: model as modelOf() says, fat -1..1 as the first of shape() */
export const frontOf = (model, fat) => (FRONT[MODELS[model]?.name] ?? 0) + fat * (fat > 0 ? 0.055 : 0.018);

/** One figure's skeleton, moved by a Poser of ours: rest: for new Poser(rest, tall); rows(poser, out, at): three rows of four for each of
 *  its bones, from the corners in the file (told in a body of 1.72 m, as rest is) to the posed body: its own space, before place and size */
export class Bones {
  constructor(h) {
    const K = new Skeleton(bones(h), h.tall);
    this.n = K.bones.length;
    this.k = K.k;
    this.rest = K.rest;
    this.bind = K.bones.map((b) => b.at.map((q) => q / K.k));
    // which of ours each follows; one without a counterpart goes with the bone it hangs on
    this.ours = K.ours.slice();
    for (const i of K.order) if (this.ours[i] < 0) this.ours[i] = K.bones[i].parent < 0 ? 0 : this.ours[K.bones[i].parent];
    this.lone = K.ours.map((o) => o < 0);
    this.fix = K.fix;
    // near the joint our arms and thighs have only part of the turn about their length; theirs is one bone
    const whole = Object.fromEntries(SIDES.flatMap((s) => ['arm', 'thigh'].map((n) => [BONE[n + s], BONE[n + 'T' + s]])));
    this.turn = this.ours.map((o) => whole[o] ?? o);
  }
  rows({ q, p, rest }, out, at = 0) {
    for (let i = 0; i < this.n; i++) {
      const t = this.turn[i] * 4,
        o = this.ours[i] * 3,
        [ax, ay, az, aw] = [q[t], q[t + 1], q[t + 2], q[t + 3]],
        [bx, by, bz, bw] = this.fix[i],
        x = aw * bx + ax * bw + ay * bz - az * by,
        y = aw * by - ax * bz + ay * bw + az * bx,
        z = aw * bz + ax * by - ay * bx + az * bw,
        w = aw * bw - ax * bx - ay * by - az * bz,
        [cx, cy, cz] = this.lone[i] ? [rest[o], rest[o + 1], rest[o + 2]] : this.bind[i],
        j = at + i * 12;
      out[j] = 1 - 2 * (y * y + z * z);
      out[j + 1] = 2 * (x * y - z * w);
      out[j + 2] = 2 * (x * z + y * w);
      out[j + 4] = 2 * (x * y + z * w);
      out[j + 5] = 1 - 2 * (x * x + z * z);
      out[j + 6] = 2 * (y * z - x * w);
      out[j + 8] = 2 * (x * z - y * w);
      out[j + 9] = 2 * (y * z + x * w);
      out[j + 10] = 1 - 2 * (x * x + y * y);
      for (let e = 0; e < 3; e++)
        out[j + e * 4 + 3] = p[o + e] - out[j + e * 4] * cx - out[j + e * 4 + 1] * cy - out[j + e * 4 + 2] * cz;
    }
    return out;
  }
}

// ---- movements for the many ----
export const PACES = [0.7, 0.9, 1.1, 1.3, 1.5, 1.7], // metres a second
  STEPS = 20; // pictures of a double step
// what one does on the spot -> seconds of it, pictures a second; it runs forwards and back again, so that it has no end
const STILL = {
  stand: [7, 3],
  stand2: [7, 3],
  phone: [5, 3],
  call: [5, 3],
  talk: [6, 7],
  bag: [5, 3],
  sit: [6, 3],
  eat: [6, 6],
  pray: [5, 3],
  fold: [6, 3],
};
export const CLIPS = [...PACES.map((_, k) => 'walk' + k), ...Object.keys(STILL)];
const AS = { stand: null, stand2: null, fold: null },
  HIGH = 0.47;
/** Lays the table out and fills it clip by clip: height rows of width points; clips: name -> [first row, rows, seconds, goes round] */
export class Table {
  constructor(skeleton, fem) {
    this.bones = skeleton;
    this.fem = fem;
    this.width = skeleton.n * 3;
    this.clips = {};
    this.height = 0;
    for (const c of CLIPS) {
      const n = STILL[c] ? STILL[c][0] * STILL[c][1] + 1 : STEPS + 1;
      this.clips[c] = [this.height, n, STILL[c]?.[0] ?? 1, !STILL[c]];
      this.height += n;
    }
    this.data = new Float32Array(this.width * 4 * this.height);
  }
  fill(name) {
    const [first, rows, secs, round] = this.clips[name],
      pace = round ? PACES[+name.slice(4)] : 0,
      base = name in AS ? AS[name] : STILL[name] ? name : null,
      seed = { stand: 0.23, stand2: 0.71, fold: 0.47 }[name] ?? 0.41,
      p = { x: 0, y: 0, z: 0, yaw: 0, seed, speed: pace, go: round ? 1 : 0, steps: 0, act: null, base, t: 0, seat: name === 'sit' || name === 'eat' ? HIGH : 0, mood: 'plain' }, // prettier-ignore
      s = new Stir(p, { sex: this.fem ? 'f' : 'm' }, 1.72, this.bones.rest);
    for (let i = 0; i < rows; i++) {
      if (round) p.steps = (i % (rows - 1)) / (rows - 1);
      const t = round ? 3 : 20 + (i / (rows - 1)) * secs;
      s.step(0, t, {});
      this.bones.rows(s.poser, this.data, (first + i) * this.width * 4);
    }
    return this;
  }
  /** the row, with its fraction, after so many double steps */
  walk(pace, steps) {
    let k = 0;
    while (k < PACES.length - 1 && pace > (PACES[k] + PACES[k + 1]) / 2) k++;
    return this.clips['walk' + k][0] + (steps - floor(steps)) * STEPS;
  }
  /** the row of a moment of something done on the spot; own: so many seconds beside the others */
  still(name, t) {
    const [first, rows, secs] = this.clips[name],
      u = (t / secs) % 2;
    return first + min(max(u < 1 ? u : 2 - u, 0), 1) * (rows - 1.001);
  }
}
const DOES = [null, 'phone', 'call', null, 'bag', null, null, null, null, 'talk', 'talk', null, null];
/** what somebody of the crowd does who does not walk: its clip */
export function doing(a, i) {
  const m = a[i + 10],
    act = part(a[i + 14], 64, 16);
  if (m > 2.5 && m < 3.5) return act === 10 ? 'eat' : 'sit';
  if (a[i + 11] === 8) return 'pray';
  return DOES[act] ?? (roll(f(a[i + 8]), 4) < 0.5 ? 'stand' : 'stand2');
}
