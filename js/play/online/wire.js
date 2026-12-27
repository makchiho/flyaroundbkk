// What goes over the wire: small binary messages, the same code in the page, on the server and in the tests. No imports.
//
// Places are country metres (js/land/frame.js) to the centimetre, times the shared clock (clock.js) in ms, angles radians, yaw 0 north and
// clockwise. A state is { t, E, N, y, yaw, vE, vN, vy, turn, mode, bits, ... } as in EMPTY below. A walker or driver takes 25 bytes, with
// pitch and roll 27, with a gesture 2 more, and 8 for each point of the path since the message before (at most three).
export const VERSION = 2;
export const MODES = ['foot', 'air', 'swim', 'dive', 'climb', 'sit', 'down', 'drive', 'boat', 'fly', 'aboard', 'away'];
export const MODE = Object.fromEntries(MODES.map((m, i) => [m, i]));
export const BIT = { run: 1, crouch: 2, horn: 4, lights: 8, brake: 16, back: 32, left: 64, right: 128, ground: 256, helmet: 512, umbrella: 1024, music: 2048, hail: 4096, engine: 8192, sits: 16384 }; // prettier-ignore
// from the page to the server, and from the server to the page where the same word means the same thing
export const M = {
  HELLO: 1, // who I am, once, first of all            -> WELCOME: my number here, the time, how busy it is
  MOVE: 2, //  how I move                              -> MOVE: how others move, several in one
  LOOK: 3, //  my name, clothes and vehicle changed    -> LOOK: somebody's, before their first MOVE
  SAY: 4, //   a phrase by its number                  -> SAY
  TIME: 5, //  what time is it                         -> TIME
  ASK: 6, //   may I sit there                         -> ASK: somebody wants to sit with you
  ANSWER: 7, // yes or no to somebody who asked        -> ANSWER: yes or no, and why
  OFF: 8, //   I get off, or I let somebody off
  SEAT: 9, //                                          -> SEAT: who sits where
  BUMP: 10, // I bumped into somebody                  -> BUMP: somebody bumped into you
  PLAY: 11, // a race, a taxi ride, a photo, a goal    -> PLAY
  BLOCK: 12, // I want nothing more to do with somebody; number 0: let bygones be bygones, with everybody
  GONE: 13, //                                         -> GONE: somebody left or is out of sight
  NEWS: 14, //                                         -> NEWS: how many we are, how fast to send
  WELCOME: 16, //
  HIDE: 17, // whom this device has hidden before, as marks -> HIDE: the mark of whom I have just hidden, to be remembered
  VISIT: 18, // may I come to you: 0 I ask, 1 yes, 2 no -> VISIT: the same, from somebody of my room
  LINK: 15, //                                         -> LINK: close to here another room begins, talk to that as well
};
// why the server hangs up
export const BYE = {
  version: 4001,
  bad: 4002,
  full: 4003,
  day: 4004,
  flood: 4005,
  idle: 4006,
  moved: 4007,
  twice: 4008,
  rooms: 4009,
}; // rooms: there is no open world, only rooms
export const WHY = ['yes', 'no', 'far', 'taken', 'gone', 'closed']; // of an ANSWER
export const GAMES = ['goal', 'race', 'taxi', 'photo', 'convoy', 'evening', 'story']; // new ones at the end, and only for servers that say they know them (KNOWS)
export const KNOWS = { world: 1, evening: 2, story: 4 }; // the last byte of WELCOME, bits: there is an open world; evenings of a festival, and a story for two, are passed on to the friends of a room
export const OPS = ['offer', 'join', 'leave', 'start', 'mark', 'done', 'stop'];
export const RIDERS = ['all', 'friends', 'none']; // whom I let sit with me
export const HIDDEN = 64; // so many are remembered, the last ones
export const LOOK_MAX = 24;
export const MOST = 160; // the longest message a page may send, bytes
export const EMPTY = { t: 0, E: 0, N: 0, y: 0, yaw: 0, vE: 0, vN: 0, vy: 0, turn: 0, mode: 0, bits: 0, pitch: 0, roll: 0, act: 0, age: 0, rest: false, jump: false, path: [], seat: null, on: null }; // prettier-ignore

const TAU = Math.PI * 2,
  clamp = (x, a, b) => (x > a ? (x < b ? x : b) : a), // nothing but a number comes out: NaN gives a
  wrap = (a) => a - TAU * Math.round(a / TAU);
export const DAY24 = 2 ** 24; // times go as their lowest three bytes: 4.6 hours
// the full time for its last three bytes, near a known one
export const near = (t24, now) => {
  const d = (((t24 - now) % DAY24) + DAY24 * 1.5) % DAY24;
  return now + d - DAY24 / 2;
};
const low = (t) => ((Math.round(t) % DAY24) + DAY24) % DAY24;
export class Out {
  constructor(size = 256) {
    this.b = new Uint8Array(size);
    this.v = new DataView(this.b.buffer);
    this.n = 0;
  }
  u8(x) {
    this.b[this.n++] = x;
    return this;
  }
  i8(x) {
    return this.u8(clamp(Math.round(x), -127, 127) & 255);
  }
  u16(x) {
    this.v.setUint16((this.n += 2) - 2, x);
    return this;
  }
  i16(x) {
    this.v.setInt16((this.n += 2) - 2, clamp(Math.round(x), -32767, 32767));
    return this;
  }
  u24(x) {
    return this.u8(x >>> 16).u16(x & 65535);
  }
  i32(x) {
    this.v.setInt32((this.n += 4) - 4, clamp(Math.round(x), -(2 ** 31), 2 ** 31 - 1));
    return this;
  }
  u32(x) {
    this.v.setUint32((this.n += 4) - 4, x);
    return this;
  }
  f64(x) {
    this.v.setFloat64((this.n += 8) - 8, x);
    return this;
  }
  bytes(a) {
    this.b.set(a, this.n);
    this.n += a.length;
    return this;
  }
  done() {
    return this.b.slice(0, this.n);
  }
}
// Reading past the end throws a RangeError, which whoever listens to strangers has to catch
export class In {
  constructor(b, at = 0) {
    this.b = b;
    this.v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    this.n = at;
  }
  get left() {
    return this.b.length - this.n;
  }
  u8() {
    return this.v.getUint8(this.n++);
  }
  i8() {
    return this.v.getInt8(this.n++);
  }
  u16() {
    return this.v.getUint16((this.n += 2) - 2);
  }
  i16() {
    return this.v.getInt16((this.n += 2) - 2);
  }
  u24() {
    return this.u8() * 65536 + this.u16();
  }
  i32() {
    return this.v.getInt32((this.n += 4) - 4);
  }
  u32() {
    return this.v.getUint32((this.n += 4) - 4);
  }
  f64() {
    return this.v.getFloat64((this.n += 8) - 8);
  }
  bytes(k) {
    if (k > this.left) throw new RangeError('short');
    return this.b.slice(this.n, (this.n += k));
  }
}

// ---- how somebody moves ----
const PATH = 3, // two bits: points of the path before the place itself
  REST = 4, // I stand still, there will be no more until I move again
  JUMP = 8, // not moved there but put there
  TILT = 16,
  GEST = 32,
  ABOARD = 64, // in a train, ferry or plane that everybody has at the same place at the same time: my place in there
  SEAT = 128; // on the seat of another player: no place of my own
export const FLAG = { REST, JUMP, SEAT };
const YAW = 4096 / TAU,
  TURN = 1 / 0.02,
  ANG = 127 / Math.PI;
export const yaw12 = (a) => Math.round(a * YAW) & 4095;
export function writeMove(o, s) {
  const tilt = Math.abs(s.pitch) > 0.02 || Math.abs(s.roll) > 0.02,
    path = s.seat ? [] : s.path || [];
  o.u8(path.length | (s.rest ? REST : 0) | (s.jump ? JUMP : 0) | (tilt ? TILT : 0) | (s.act ? GEST : 0) | (s.on ? ABOARD : 0) | (s.seat ? SEAT : 0)); // prettier-ignore
  o.u24(low(s.t));
  o.u16((yaw12(s.yaw) << 4) | s.mode).u16(s.bits);
  if (s.seat) o.u8(s.seat.host).u8(s.seat.seat);
  else {
    o.i32(s.E * 100).i32(s.N * 100);
    const y = clamp(Math.round(s.y * 100), -8388607, 8388607);
    o.u24(y & 0xffffff);
    o.i16(s.vE * 100).i16(s.vN * 100).i8(s.vy * 4).i8(s.turn * TURN); // prettier-ignore
  }
  if (tilt) o.i8(s.pitch * ANG).i8(s.roll * ANG);
  if (s.act) o.u8(s.act).u8(clamp(Math.round(s.age * 10), 0, 255));
  if (s.on) o.u32(s.on.id).i16(s.on.x * 100).i16(s.on.y * 100).i16(s.on.z * 100).u8(Math.round((s.on.yaw * 256) / TAU) & 255); // prettier-ignore
  for (const p of path)
    o.u8(clamp(Math.round((s.t - p.t) / 10), 0, 255)).i16((p.E - s.E) * 100).i16((p.N - s.N) * 100).i16((p.y - s.y) * 100).u8(Math.round((p.yaw * 256) / TAU) & 255); // prettier-ignore
  return o;
}
// now: the shared clock, to make the time whole again
export function readMove(r, now) {
  const f = r.u8(),
    t = near(r.u24(), now),
    ym = r.u16(),
    s = { ...EMPTY, t, yaw: wrap((ym >> 4) / YAW), mode: ym & 15, bits: r.u16(), path: [] };
  s.rest = !!(f & REST);
  s.jump = !!(f & JUMP);
  if (f & SEAT) s.seat = { host: r.u8(), seat: r.u8() };
  else {
    s.E = r.i32() / 100;
    s.N = r.i32() / 100;
    s.y = ((r.u24() << 8) >> 8) / 100;
    s.vE = r.i16() / 100;
    s.vN = r.i16() / 100;
    s.vy = r.i8() / 4;
    s.turn = r.i8() / TURN;
  }
  if (f & TILT) {
    s.pitch = r.i8() / ANG;
    s.roll = r.i8() / ANG;
  }
  if (f & GEST) {
    s.act = r.u8();
    s.age = r.u8() / 10;
  }
  if (f & ABOARD) s.on = { id: r.u32(), x: r.i16() / 100, y: r.i16() / 100, z: r.i16() / 100, yaw: (r.u8() * TAU) / 256 };
  for (let i = f & PATH; i > 0; i--)
    s.path.push({ t: t - r.u8() * 10, E: s.E + r.i16() / 100, N: s.N + r.i16() / 100, y: s.y + r.i16() / 100, yaw: wrap((r.u8() * TAU) / 256) }); // prettier-ignore
  return s;
}
// How long the movement at this place of a message is, without reading it
export function moveLength(b, at) {
  const f = b[at];
  return (f & SEAT ? 10 : 25) + (f & TILT ? 2 : 0) + (f & GEST ? 2 : 0) + (f & ABOARD ? 11 : 0) + (f & SEAT ? 0 : (f & PATH) * 8); // prettier-ignore
}
export const AT_TIME = 1; // where the time stands in a movement, for the server to put right

// ---- who somebody is ----
// { name: [first, second, number], lang: 'en' | 'th', riders: 0..2, kind: number of the vehicle or 255, colour: 0xrrggbb,
// variant 0..7, tone 0..7 and seed 0..1 of the vehicle as js/traffic/ and js/play/garage/ know them, look: bytes }
export function writeLook(o, w) {
  const look = (w.look || []).slice(0, LOOK_MAX);
  o.u8(w.name[0]).u8(w.name[1]).u8(w.name[2]);
  o.u8((w.lang === 'th' ? 1 : 0) | ((w.riders || 0) << 1));
  o.u8(w.kind ?? 255).u8(w.colour >> 16).u16(w.colour & 65535); // prettier-ignore
  o.u8((w.variant & 7) | ((w.tone & 7) << 3)).u24(Math.min(0xffffff, Math.max(0, Math.round((w.seed || 0) * 0x1000000))));
  return o.u8(look.length).bytes(look);
}
export function readLook(r) {
  const name = [r.u8(), r.u8(), r.u8()],
    f = r.u8(),
    kind = r.u8(),
    colour = r.u24(),
    style = r.u8(),
    seed = r.u24() / 0x1000000,
    n = r.u8();
  if (n > LOOK_MAX) throw new RangeError('look');
  const look = r.bytes(n);
  // numbers of clothes and colours, all below 64: letters do not fit through here
  if (look.some((x) => x > 63)) throw new RangeError('look');
  return { name, lang: f & 1 ? 'th' : 'en', riders: Math.min(2, (f >> 1) & 3), kind, colour, variant: style & 7, tone: (style >> 3) & 7, seed, look }; // prettier-ignore
}

// ---- something done together ----
// { op, game, id, n, t, E, N, x }: id is made up by whoever offers it, n and x mean what the game wants (js/play/online/together.js)
export const writePlay = (o, p) =>
  o.u8(p.op).u8(p.game).u16(p.id).u8(p.n || 0).u24(low(p.t || 0)).i32((p.E || 0) * 100).i32((p.N || 0) * 100).u32(p.x || 0); // prettier-ignore
export const readPlay = (r, now) => ({
  op: r.u8(),
  game: r.u8(),
  id: r.u16(),
  n: r.u8(),
  t: near(r.u24(), now),
  E: r.i32() / 100,
  N: r.i32() / 100,
  x: r.u32(),
});

// The squares the country is shared out by
export const AREA = 8000; // metres
export const areaOf = (E, N) => [Math.floor(E / AREA), Math.floor(N / AREA)];
export const areaKey = ([a, b]) => `${a},${b}`;
// All there is of Thailand and its waters, in country metres
export const LAND = { E0: -420000, E1: 640000, N0: -960000, N1: 820000, y0: -300, y1: 13000 };
export { wrap };
