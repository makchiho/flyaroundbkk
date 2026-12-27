// The dances of the khantoke hall: how the hands and feet go, what is worn, who stands where. Everything follows from the clock, so that all
// players see the same step. Lengths of the gestures as in js/th/folk/acts.js: a body 1.70 m tall, hands in the space of the chest.
import { ACTS, FIXED, PROP } from '../folk/acts.js';
import { dressFor, read, redress } from '../folk/cast.js';
import { STAGE, WAY } from './stage.js';
import { AT, mix, slow, ss } from '../folk/pose.js';
const { sin, cos, max, min, abs, floor, hypot, atan2, PI } = Math,
  TAU = 2 * PI;

// ---- gestures ----
const to = (P, name, k, ...v) => v.forEach((x, j) => x !== null && (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
const FLAT = [0.12, 0, 0, 0, 0.04],
  FIST = [0.75, 0.85, 0.9, 0.9, 0.9],
  PINCH = [0.5, 0.55, 0.3, 0.2, 0.1];
function hand(P, s, k, at, dir, palm, grip = FLAT, out = 0.35) {
  const m = s === 'L' ? 1 : -1;
  P[AT['want' + s]] = max(P[AT['want' + s]], k);
  to(P, 'hand' + s, k, at[0] * m, at[1], at[2]);
  to(P, 'dir' + s, k, dir[0] * m, dir[1], dir[2]);
  to(P, 'palm' + s, k, palm[0] * m, palm[1], palm[2]);
  to(P, 'out' + s, k, out);
  to(P, 'grip' + s, k, ...grip);
}
const face = (P, k, smile, brow = 0.1) => to(P, 'face', k, smile, 0, brow, 0, null, null);
// small steps with soft knees, on the spot or forward at v metres a second: the foot that carries stays where it is on the floor
function steps(P, k, t, { v = 0, T = 1.6, h = 0.05, hip = 0.85, wide = 0.065, sway = 0.03, turn = 0.3, out = 0.06 } = {}) {
  const air = 0.36,
    s = (v * T * (1 - air)) / 2;
  for (const [i, m] of [
    ['L', 1],
    ['R', -1],
  ]) {
    // prettier-ignore
    const f = (((t / T + (m > 0 ? 0 : 0.5)) % 1) + 1) % 1,
      up = f < air ? sin((f / air) * PI) : 0,
      z = f < air ? mix(-s, s, ss(0, 1, f / air)) : mix(s, -s, (f - air) / (1 - air));
    to(P, 'foot' + i, k, wide * m, 0.08 + h * up, 0.02 + z, -0.25 * up, turn);
  }
  const a = sin((t / T) * TAU - 1.1);
  to(P, 'hip', k, -sway * a, hip - 0.012 * abs(cos((t / T) * TAU)), 0);
  to(P, 'pel', k, 0, 0.05 * a, 0.1 * a);
  to(P, 'knee', k, out, out);
  return a;
}
// the fingernail dance: one arm sweeps up and out while the other comes in low, the wrists turn over at the end of each sweep
const lep = (v) => (P, k, t) => {
  const f = t / 6.4,
    a = sin(f * TAU),
    b = cos(f * TAU),
    u = ss(-0.55, 0.55, a),
    s = steps(P, k, t, { v });
  to(P, 'chest', k, -0.03, 0.1 * a, -0.1 * a);
  for (const [q, up, w] of [
    ['L', u, b],
    ['R', 1 - u, -b],
  ]) {
    // prettier-ignore
    const roll = 0.5 * w;
    hand(P, q, k, [mix(0.24, 0.47, up), mix(-0.27, 0.13, up) + 0.03 * b * b, mix(0.33, 0.2, up)], [mix(0.75, 0.62, up) - 0.4 * roll, mix(-0.1, 0.66, up) + 0.5 * roll, mix(0.55, 0.3, up)], [mix(0.1, 0.35, up), mix(0.85, 0.1, up) - 0.4 * roll, mix(0.4, 0.9, up)], FLAT, mix(0.5, 0.3, up)); // prettier-ignore
  }
  to(P, 'head', k, 0.02, 0.14 * a, 0.3 * a + 0.03 * s);
  face(P, k, 0.55);
};
// candles: the flames draw circles, first beside the body, then crossing in front of it
const tian = (v) => (P, k, t) => {
  const a = t * 0.98,
    wide = ss(-0.4, 0.4, sin(t * 0.21));
  steps(P, k, t, { v, T: 1.6 });
  to(P, 'chest', k, 0.02, 0.09 * sin(a), 0.06 * sin(a));
  for (const [q, o] of [['L', 0], ['R', PI]]) // prettier-ignore
    hand(P, q, k, [mix(0.12, 0.38, wide) + 0.09 * cos(a + o), -0.06 + 0.17 * sin(a + o), 0.36 - 0.07 * wide], [mix(-0.1, 0.35, wide), 0.05, 0.95], [-0.97, 0, 0.1], FIST, 0.45); // prettier-ignore
  to(P, 'head', k, 0.06, 0.08 * sin(a), 0.2 * sin(a));
  face(P, k, 0.4);
};
// two swords: they wheel at the sides, cross over the head, and rest in a low stance for a moment
const dap = (v) => (P, k, t, w) => {
  const T = 9.6,
    f = ((t / T) % 1) * 3,
    n = floor(f),
    u = f - n,
    a = t * 4.6;
  steps(P, k, t, { v, T: 1.2, h: 0.1, hip: 0.79, wide: 0.17, sway: 0.05, turn: 0.55, out: 0.4 });
  to(P, 'chest', k, 0.06, 0.24 * sin(a / 2), 0);
  const on = [1 - ss(0.85, 1, u) + (n === 2 ? 0 : 0), ss(0, 0.15, u) * (1 - ss(0.85, 1, u)), ss(0, 0.15, u)];
  for (const [q, o] of [
    ['L', 0],
    ['R', PI],
  ]) {
    // prettier-ignore
    const wheel = n === 0 ? on[0] : n === 2 ? ss(0.85, 1, u) : 0,
      high = n === 1 ? 1 : 0;
    // the wheel beside the body: the blade follows the fist round
    const at = [0.36 + 0.05 * sin(a + o), -0.08 + 0.17 * cos(a + o), 0.24 + 0.16 * sin(a + o)],
      dir = [-0.15, -0.9 * sin(a + o), 0.9 * cos(a + o) + 0.2];
    const rest = high ? [0.13, 0.2 + 0.03 * sin(a), 0.3] : [0.34, -0.2, 0.3],
      point = high ? [-0.15, 0.25, 0.95] : [0.25, -0.25, 0.9];
    const g = max(wheel, 0);
    hand(P, q, k, at.map((c, i) => mix(rest[i], c, g)), dir.map((c, i) => mix(point[i], c, g)), [-0.95, high ? -0.75 : 0.05, 0.1], FIST, 0.5); // prettier-ignore
  }
  to(P, 'head', k, 0, 0, 0.35 * sin(a / 4));
  face(P, k, 0.1, -0.2);
};
// reeling silk: the fists wind round each other before the breast, then draw the thread out long and lay it on the reel
const mai = (v) => (P, k, t) => {
  const c = (t % 9.6) / 9.6,
    draw = ss(0.5, 0.62, c) * (1 - ss(0.9, 1, c)),
    a = t * 5.2,
    side = floor(t / 9.6) % 2 ? 1 : -1;
  const s = steps(P, k, t, { v, T: 1.6 });
  to(P, 'chest', k, 0.03, 0.05 * s + 0.2 * draw * side, -0.1 * draw * side);
  for (const [q, o, m] of [
    ['L', 0, 1],
    ['R', PI, -1],
  ]) {
    // prettier-ignore
    const far = m === side ? 1 : 0;
    const wind = [0.07, -0.13 + 0.065 * sin(a + o), 0.3 + 0.065 * cos(a + o)],
      out = far ? [0.5, 0.1, 0.24] : [0.08, -0.12, 0.27];
    hand(P, q, k, wind.map((x, i) => mix(x, out[i], draw)), [mix(-0.8, far ? 0.8 : -0.5, draw), mix(0.15, 0.4, draw), 0.5], [mix(0, 0.2, draw), mix(-0.6, 0.1, draw), mix(-0.6, 0.8, draw)], PINCH, 0.5); // prettier-ignore
  }
  to(P, 'head', k, 0.05, 0, 0.35 * draw * side);
  face(P, k, 0.6);
};
// the round dance everybody can join: both hands roll in and open out by turns
const wong = (v) => (P, k, t) => {
  const a = sin((t / 3.2) * TAU);
  steps(P, k, t, { v, T: 1.6, wide: 0.11 });
  to(P, 'chest', k, 0, 0.05 * a, -0.08 * a);
  for (const [q, u] of [['L', ss(-0.5, 0.5, a)], ['R', 1 - ss(-0.5, 0.5, a)]]) // prettier-ignore
    hand(P, q, k, [mix(0.16, 0.36, u), mix(-0.24, 0.02, u), 0.31], [mix(0.1, 0.4, u), mix(0.1, 0.85, u), mix(0.9, 0.2, u)], [mix(-0.2, 0.2, u), mix(0.9, 0.05, u), mix(0.2, 0.9, u)], FLAT, 0.45); // prettier-ignore
  to(P, 'head', k, 0, 0.08 * a, 0.18 * a);
  face(P, k, 0.85);
};
export const PACE = 0.33; // metres a second in a ring
for (const [name, f] of Object.entries({ lep, tian, dap, mai, wong })) {
  ACTS['fon ' + name] = f(0);
  ACTS['fon ' + name + ' on'] = f(PACE);
  FIXED.add('fon ' + name).add('fon ' + name + ' on');
}
// the great greeting before and after: palms together, a slow bow
ACTS['fon wai'] = (P, k, t, w) => {
  const bow = 0.5 + 0.5 * slow(t * 0.5 + (w.seed ?? 0));
  steps(P, k, 0, { hip: 0.87 });
  for (const s of ['L', 'R'])
    hand(P, s, k, [0.013, -0.02 + 0.05 * bow, 0.2], [0, 0.93, 0.32], [-1, 0, 0], [0.12, 0, 0, 0, 0], 0.28);
  to(P, 'chest', k, 0.12 + 0.12 * bow, 0, 0);
  to(P, 'head', k, 0.25 + 0.15 * bow, 0, 0);
  face(P, k, 0.6);
};
FIXED.add('fon wai');

// ---- on the mat: guests and musicians sit with crossed legs ----
function mat(P, k, lean = 0.1) {
  to(P, 'hip', k, 0, 0.13, -0.1);
  to(P, 'pel', k, -0.1, 0, 0);
  to(P, 'chest', k, lean, 0, 0);
  to(P, 'footL', k, -0.1, 0.07, 0.2, -0.5, 0.9);
  to(P, 'footR', k, 0.1, 0.07, 0.3, -0.5, 0.9);
  to(P, 'knee', k, 0.95, 0.95);
}
const lap = (P, k, s) => hand(P, s, k, [0.2, -0.4, 0.24], [-0.35, -0.2, 0.9], [-0.1, -1, 0], [0.2, 0.25, 0.3, 0.35, 0.4], 0.5);
const LOOK = 0.75; // how far those who sit across turn their heads to the stage; the sign comes with the name
for (const [end, side] of [
  ['', 0],
  [' l', 1],
  [' r', -1],
]) {
  // prettier-ignore
  // a ball of sticky rice, rolled in the fingers, dipped, eaten; in between a long look at the stage
  ACTS['mat eat' + end] = (P, k, t, w) => {
    const c = ((t * 0.11 + w.seed * 7) % 1 + 1) % 1, // prettier-ignore
      dip = ss(0.05, 0.15, c) * (1 - ss(0.3, 0.38, c)),
      bite = ss(0.32, 0.4, c) * (1 - ss(0.47, 0.56, c)),
      busy = max(dip, bite);
    mat(P, k, 0.1 + 0.32 * dip);
    lap(P, k, 'L');
    lap(P, k, 'R');
    hand(P, 'R', k * busy, [mix(0.12, 0.03, bite), mix(-0.3, 0.11, bite), mix(0.44, 0.17, bite)], [-0.3, mix(-0.6, 0.6, bite), mix(0.75, -0.3, bite)], [mix(-0.2, 0, bite), mix(-0.8, 0, bite), -0.6], PINCH, 0.4); // prettier-ignore
    to(P, 'head', k, 0.05 + 0.38 * dip, 0, LOOK * side * (1 - busy) + 0.1 * slow(t * 0.4 + w.seed * 9));
    to(P, 'face', k, 0.45, 0.25 * ss(0.4, 0.44, c) * (1 - ss(0.46, 0.5, c)) + 0.1 * max(0, sin(t * 8)) * ss(0.5, 0.56, c) * (1 - ss(0.8, 0.9, c)), 0.1, 0, null, null); // prettier-ignore
  };
  ACTS['mat watch' + end] = (P, k, t, w) => {
    // clapping along now and then
    const on = ss(0.1, 0.3, slow(t * 0.13 + w.seed * 31)),
      c = 0.09 * abs(sin(t * PI * 1.25));
    mat(P, k, 0.04);
    for (const s of ['L', 'R']) {
      lap(P, k, s);
      hand(P, s, k * on, [0.02 + c, -0.14, 0.28], [-0.05, 0.6, 0.75], [-1, 0, 0.1], FLAT, 0.4);
    }
    to(P, 'head', k, -0.06, 0.05 * slow(t * 0.5 + w.seed * 5), LOOK * side + 0.1 * slow(t * 0.3 + w.seed * 9));
    face(P, k, 0.5 + 0.35 * on, 0.25);
  };
}
// a small lute across the lap
ACTS['mat pluck'] = (P, k, t) => {
  const s = sin(t * TAU * 2.5);
  mat(P, k, 0.08);
  hand(P, 'L', k, [0.36, -0.14 + 0.03 * slow(t * 0.9), 0.26], [-0.35, 0.6, 0.5], [-0.3, 0.4, -0.8], PINCH, 0.35);
  hand(P, 'R', k, [0.07, -0.3 + 0.03 * s, 0.25], [-0.75, -0.4, 0.3], [0, 0, -1], PINCH, 0.6);
  to(P, 'head', k, 0.15 + 0.04 * sin(t * TAU * 0.62), 0.05 * slow(t * 0.7), 0.25);
  face(P, k, 0.35);
};
// two beaters on a row of bars, or both hands on a drum
const beat = (at, dir, palm, grip, wide) => (P, k, t, w) => {
  mat(P, k, 0.16);
  const walk = wide * slow(t * 0.8 + w.seed * 3);
  for (const [s, o, m] of [
    ['L', 0, 1],
    ['R', 0.5, -1],
  ]) {
    // prettier-ignore
    const h = max(0, sin((t * 2.5 + o) * TAU)) ** 1.6;
    hand(P, s, k, [at[0] + walk * m, at[1] + 0.09 * h, at[2]], dir.map((v, i) => v + (i === 1 ? 0.5 * h : 0)), palm, grip, 0.45); // prettier-ignore
  }
  to(P, 'head', k, 0.28 + 0.05 * sin(t * TAU * 1.25), 0, 0.4 * walk);
  face(P, k, 0.45);
};
ACTS['mat bars'] = beat([0.17, -0.27, 0.36], [-0.2, -0.3, 0.92], [-0.15, -0.95, 0], FIST, 0.13);
ACTS['mat drum'] = beat([0.13, -0.2, 0.34], [-0.3, -0.35, 0.8], [-0.1, -0.95, 0], FLAT, 0.03);
for (const n of ['eat', 'eat l', 'eat r', 'watch', 'watch l', 'watch r', 'pluck', 'bars', 'drum']) FIXED.add('mat ' + n);

// ---- what they wear ----
const she = { hair: 'bun', trunk: 'bodice', arm: 'long', collar: 0, leg: 'bare', skirt: 'sarong', foot: 'bare', gear: 0, hat: 0, wear: 0, patTop: 0, patLow: 11 }, // prettier-ignore
  he = { trunk: 'loose', arm: 'tee', collar: 0, leg: 'wide', skirt: 'seat', foot: 'bare', gear: 0, hat: 0, wear: 0, patTop: 0, patLow: 0 }, // prettier-ignore
  GOLD = 0xe6b84a;
export const COSTUME = {
  // cream silk, a skirt of deep red with a gold hem, red cloth and gold
  lep: { ...she, top: 0xcdb98f, low: 0x8a1a2c, trim: GOLD },
  // white and indigo in the light of the candles
  tian: { ...she, top: 0xc4bdb0, low: 0x2c2a6a, trim: 0xe8c878 },
  // the green and pink of a village feast
  mai: { ...she, top: 0xe88aa4, low: 0x1f6a4a, trim: GOLD },
  wong: { ...she, top: 0xe8a02c, low: 0x6a1f5a, trim: GOLD },
  dap: { ...he, trunk: 'tucked', top: 0xa01c18, low: 0x1c1a20, trim: GOLD },
  drum: { ...he, trunk: 'tucked', top: 0x27365a, low: 0x1c2036, trim: 0xd8453a },
  beau: { ...he, trunk: 'tucked', top: 0xc8b890, low: 0x2a4a7a, trim: GOLD },
  player: { ...he, trunk: 'loose', top: 0xc8bea8, low: 0x3a2a5a, trim: GOLD },
};
const roller = (n) => {
  let s = Math.imul(n + 1, 0x9e3779b1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** the twelve numbers of the crowd for number n of a costume: a woman or a man as the costume asks, grown and neither old nor very tall */
export function rowOf(costume, n) {
  const o = COSTUME[costume],
    fem = o.skirt === 'sarong';
  let row = null;
  for (let i = 0; i < 60; i++) {
    row = dressFor(roller(n * 97 + i * 13), 'dancer', 'stand');
    const q = read(row);
    if (q.fem > 0.5 === fem && q.years === 8 && abs(q.size - (fem ? 0.95 : 1.02)) < 0.05 && q.head !== 'round') break;
  }
  row = redress(row, o);
  // nothing in the hands of the simple figure that stands for them far off, and the arms down
  const set = (i, from, size, v) => (row[i] += (v - (floor(row[i] / from) % size)) * from);
  set(2, 8, 8, 7);
  set(2, 64, 16, 0);
  row[9] = 0x14 * 65536 + 0x16 * 256 + 0x1c; // black hair, all of them
  return row;
}

// ---- the programme ----
export const LONG = 64, // seconds of one dance
  REST = 8; // until the next; meanwhile its dancers wait behind the curtain
const NAIL = 'nails',
  CANDLE = 'candle',
  SWORD = 'sword'; // prettier-ignore
export const DANCES = [
  { id: 'lep', th: 'ฟ้อนเล็บ', en: 'the fingernail dance', act: 'fon lep', who: Array(6).fill('lep'), hold: NAIL },
  { id: 'dap', th: 'ฟ้อนดาบ', en: 'the sword dance', act: 'fon dap', who: ['dap', 'dap'], hold: SWORD, apart: 1.9 },
  { id: 'tian', th: 'ฟ้อนเทียน', en: 'the candle dance', act: 'fon tian', who: Array(6).fill('tian'), hold: CANDLE },
  { id: 'drum', th: 'กลองสะบัดชัย', en: 'drums of victory', act: 'drum', who: ['drum', 'drum', 'drum'], hold: 'longdrum', apart: 1.7 }, // prettier-ignore
  { id: 'mai', th: 'ฟ้อนสาวไหม', en: 'the silk-reeling dance', act: 'fon mai', who: Array(5).fill('mai') },
  { id: 'wong', th: 'รำวง', en: 'the round dance', act: 'fon wong', who: ['wong', 'beau', 'wong', 'beau', 'wong', 'beau', 'wong', 'beau'], round: true }, // prettier-ignore
];
// what they carry is in their hands from the first step on the stage to the last
for (const d of DANCES) {
  if (!d.hold) continue;
  const both = d.hold === 'longdrum' ? ['longdrum', 'belly'] : [d.hold, 'L', d.hold, 'R'];
  for (const a of [d.act, d.act + ' on', 'go ' + d.id]) if (a !== 'drum') PROP[a] = both;
}
// coming and going: a quiet walk, the hands before the body
for (const { id, hold } of DANCES)
  ACTS['go ' + id] = (P, k) => {
    if (hold === 'longdrum') return;
    const low = hold === 'sword' ? 1 : 0;
    for (const s of ['L', 'R']) hand(P, s, k, [mix(0.12, 0.27, low), mix(-0.2, -0.3, low), mix(0.3, 0.16, low)], [low ? 0.1 : -0.3, low ? -0.3 : 0.45, 0.85], low ? [-1, 0, 0] : [-0.5, -0.5, -0.6], hold && hold !== 'nails' ? FIST : FLAT, 0.4); // prettier-ignore
    to(P, 'head', k, 0.1, 0, 0);
    face(P, k, 0.5);
  };
/** what is on at a time: { no, dance, u: seconds since it began, below 0 while they wait for their turn } */
export function on(time) {
  const T = LONG + REST,
    t = ((time % (T * DANCES.length)) + T * DANCES.length) % (T * DANCES.length),
    no = floor(t / T),
    u = t - no * T - REST;
  return { no, dance: DANCES[no], u };
}
/** how much of their light the lamps give: a fifth while they dance with candles, which looks like a third once the eye is used to it */
export const dusk = ({ dance, u }) => (dance.id === 'tian' ? 1 - 0.8 * ss(-7, -1, u) * (1 - ss(LONG - 5, LONG, u)) : 1);
// ---- who stands where; the stage: x to the wall behind it, z along it, 0, 0 its middle. Guests sit towards -x ----
const FRONT = -90; // the way to the guests, in degrees of the place
const lines = (i, n, apart = 1.35) => {
    // two rows of three, a row of up to five
    const rows = n > 5 ? 2 : 1,
      per = Math.ceil(n / rows),
      r = floor(i / per),
      m = (per - 1) / 2;
    return [rows > 1 ? r * 1.7 - 0.95 : 0.1, ((i % per) - m) * apart * (rows > 1 ? 1.3 : 1.2) + (r ? 0.25 : -0.25) * (rows - 1)];
  },
  arc = (i, n) => {
    const a = n > 1 ? (i / (n - 1) - 0.5) * 2.3 : 0;
    return [0.9 - 2.3 * cos(a) + 0.5, 3.1 * sin(a)];
  },
  ring = (i, n, u) => {
    const r = n > 6 ? 2.45 : n < 4 ? 1.6 : 2.15,
      a = (i / n) * TAU + (u * PACE) / r;
    return [r * cos(a), r * sin(a), 90 - ((a + PI / 2) * 180) / PI + 0]; // along the ring
  },
  // the two ways out: behind the wall, and on the boards before it. Nobody turns off between the two, or the wall catches them
  BEHIND = WAY.x - STAGE.x + 1,
  BEFORE = WAY.x - STAGE.x - 1,
  NEXT = 0.9, // seconds from one to the next behind them
  side = (i) => (i % 2 ? 1 : -1),
  // the queue behind the wall, k places from the way out
  queue = (i, k) => [BEHIND, side(i) * (WAY.at - 0.75 * k)],
  gate = (i) => [BEFORE, side(i) * WAY.at];
// who goes to which place, so that the ways are short in all and nobody walks through another: cost(i, j) of dancer i to place j; -> [j of 0, ...]
function match(n, cost) {
  let best = 1e9,
    found = null;
  const mine = [];
  const next = (i, sum) => {
    if (sum >= best) return;
    if (i === n) return void ((best = sum), (found = [...mine]));
    for (let j = 0; j < n; j++) {
      if (mine.indexOf(j) >= 0 && mine.indexOf(j) < i) continue;
      mine[i] = j;
      mine.length = i + 1;
      next(i + 1, sum + cost(i, j) + 1e3);
      mine.length = i;
    }
  };
  next(0, 0);
  return found;
}
const plans = new Map();
/** the places of a dance for each of its dancers: come, go: their number in the queues; a, b: before and after the ring; r: their place in it */
function plan(dance) {
  if (plans.has(dance)) return plans.get(dance);
  const n = dance.who.length,
    N = Array.from({ length: n }, (_, i) => i),
    far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2,
    // the first to come goes furthest in, the first to leave is the nearest to the way out
    from = (P, k) => match(n, (i, j) => far(P[i], gate(j)) + k * floor(j / 2) * Math.sqrt(far(P[i], gate(j)))),
    A = N.map((i) => lines(i, n, dance.apart)),
    r = dance.round || dance.act === 'drum' ? N : match(n, (i, j) => far(A[i], ring(j, n, 25))),
    before = dance.round ? N.map((i) => ring(i, n, 11)) : A,
    round = dance.round ? N.map((i) => ring(i, n, 53)) : dance.act === 'drum' ? A : N.map((i) => ring(r[i], n, 43)),
    B = N.map((i) => arc(i, n)),
    b = dance.round ? N : match(n, (i, j) => far(round[i], B[j])),
    after = dance.round ? round : N.map((i) => B[b[i]]),
    p = { r, b: after, come: from(before, 2), go: from(after, -2) };
  plans.set(dance, p);
  return p;
}
/** where dancer i of n is u seconds after the beginning: { x, z, turn (degrees), act: null while walking } */
export function spot(dance, i, u) {
  const n = dance.who.length,
    a = lines(i, n, dance.apart),
    all = plan(dance),
    b = all.b[i],
    c = all.come[i], // their number in the queues: one behind the other out of the two doors
    e = all.go[i],
    file = floor(c / 2) * NEXT;
  const go = (p, q, s, act = 'go ' + dance.id) => {
    const k = ss(0, 1, s);
    return { x: mix(p[0], q[0], k), z: mix(p[1], q[1], k), turn: (atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI, act };
  };
  // along p, q, ... at an even pace, soft at both ends
  const way = (P, s) => {
    const L = P.slice(1).map((q, j) => hypot(q[0] - P[j][0], q[1] - P[j][1])),
      R = 0.15,
      t = max(0, min(1, s)),
      e = t < R ? (t * t) / 2 / R : t > 1 - R ? 1 - R - ((1 - t) * (1 - t)) / 2 / R : t - R / 2;
    let l = (e / (1 - R)) * L.reduce((a, b) => a + b, 0),
      j = 0;
    while (j < L.length - 1 && l > L[j]) l -= L[j++];
    const [p, q] = [P[j], P[j + 1]],
      k = L[j] ? min(1, l / L[j]) : 0;
    return {
      x: mix(p[0], q[0], k),
      z: mix(p[1], q[1], k),
      turn: (atan2(q[0] - p[0], q[1] - p[1]) * 180) / PI,
      act: 'go ' + dance.id,
    };
  };
  const stand = (p, act = dance.act) => ({ x: p[0], z: p[1], turn: FRONT, act });
  const first = dance.round ? ring(i, n, 11) : a,
    last = dance.round ? ring(i, n, 53) : b;
  const waits = (q) => ({ x: q[0], z: q[1], turn: FRONT, act: 'go ' + dance.id });
  if (u < file) return waits(queue(c, floor(c / 2)));
  if (u < 7 + file) return way([queue(c, floor(c / 2)), queue(c, 0), gate(c), first], (u - file) / 7);
  if (dance.round) {
    if (u < 11) return { x: first[0], z: first[1], turn: first[2], act: 'fon wai' };
    if (u < 53) return ((q) => ({ x: q[0], z: q[1], turn: q[2], act: dance.act + ' on' }))(ring(i, n, u));
  } else {
    if (u < 12.5) return stand(a, dance.hold ? dance.act : 'fon wai');
    if (u < 22) return stand(a);
    if (dance.act !== 'drum') {
      if (u < 25) return ((q) => ({ ...go(a, q, (u - 22) / 3, dance.act), turn: swing(FRONT, q[2], (u - 22) / 3) }))(ring(all.r[i], n, 25)); // prettier-ignore
      if (u < 43) return ((q) => ({ x: q[0], z: q[1], turn: q[2], act: dance.act + ' on' }))(ring(all.r[i], n, u));
      if (u < 46) return ((q) => ({ ...go(q, b, (u - 43) / 3, dance.act), turn: swing(q[2], FRONT, (u - 43) / 3) }))(ring(all.r[i], n, 43)); // prettier-ignore
    } else if (u < 46) return ((k) => ({ x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), turn: FRONT, act: dance.act }))(ss(30, 34, u)); // prettier-ignore
    if (u < 54.5) return stand(b, u < 51 || dance.hold ? dance.act : 'fon wai');
  }
  const out = u - 55 - floor(e / 2) * NEXT;
  if (out < 0) return { x: last[0], z: last[1], turn: dance.round ? last[2] : FRONT, act: dance.round ? 'fon wai' : dance.act };
  // the first to leave go in furthest, to make room for the others
  const deep = Math.ceil(n / 2) - 1 - floor(e / 2),
    long = 6 + deep * NEXT;
  return out < long ? way([last, gate(e), queue(e, 0), queue(e, deep)], out / long) : waits(queue(e, deep));
}
function swing(a, b, k) {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * ss(0, 1, k);
}
