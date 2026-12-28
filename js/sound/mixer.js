// The desk: one graph for everything that sounds.
//
//   world, vehicles, voices --> outside --> lid (closed cabin, under water) --> hark --+
//        `-- each by its loudness --> echo of the place (two, cross-faded) --'        +--> main (volume) --> limiter --> loudspeakers
//   own vehicle, music, interface -------------------------------------------------+
//
// What has a place is heard with distance, direction, walls between and echo. Only the loudest few dozen really sound; the rest is kept as
// a note and comes back when it matters. The sounds themselves come from a worker (worker.js), the engines from a worklet (worklet.js).
import { ray } from '../play/solid.js';
const { max, min, hypot, exp, pow, sqrt, abs, floor } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x)),
  loud = (level) => pow(10, level / 20);
export let ctx = null,
  bus = {}, // world, vehicles, voices, own (the player's vehicle and feet), music, interface
  main = null,
  meta = {}, // what the worker says about each sound: { n, loop, level, ref, reach, short }
  worker = null,
  rate = 48000, // of what the worker makes
  an = null;
// how loud each bus stands when nothing else is said
const SHARE = { world: 1.45, vehicles: 1.5, voices: 1.45, own: 1.1, music: 1, interface: 1 };
let small = false,
  // hrtf: so many of the nearest sound with the real shape of a head, for headphones: the only thing
  // that tells front from back. The four together cost 1.5 to 2 % of a core in a busy street
  CAP = { all: 32, beds: 12, loops: 8, engines: 6, hrtf: 4, bytes: 90e6 },
  wets = {},
  lid,
  outside,
  yonder, // what has no place of its own, the air of the town and the rain: walls keep it out, see walled()
  indoors = 0,
  hark, // how far the ear has got used to the place
  meter,
  wet,
  wide, // where the echo goes in
  walls = null, // whether solid.js knows anything yet
  worklet = false;
export const ear = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, fx: 0, fy: 0, fz: -1, me: null };
export const count = { shots: 0, loops: 0, engines: 0, beds: 0, dropped: 0, bytes: 0, room: null }; // and tell(name, loud, its description), if a test puts it there
// p glides to x, nearly there after 3 k seconds. Told the same again it does nothing: every order costs the sound's own thread more than the
// sound itself, and most things stay as they are from one frame to the next. Whoever sets p by hand forgets p.goal.
const to = (p, x, k = 0.1) => {
  if (abs(x - p.goal) <= 1e-5 + 0.002 * abs(x) && k >= p.pace * 0.5) return;
  p.goal = x;
  p.pace = k;
  p.setTargetAtTime(x, ctx.currentTime, k);
};
export const glide = to;
const G = (v, ...out) => {
  const g = ctx.createGain();
  g.gain.value = v;
  out.forEach((o) => g.connect(o));
  return g;
};
const top = () => ctx.sampleRate / 2; // wide open
export const lowpass = (f, out, type = 'lowpass', q = 0.5) => {
  const b = ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = min(f, top());
  b.Q.value = q;
  if (out) b.connect(out);
  return b;
};

// One channel becomes two that are not alike: the same a few milliseconds later is added on the left and taken away on the right. Whoever
// has only one loudspeaker hears the first alone.
function spread(out) {
  const both = ctx.createChannelMerger(2),
    late = ctx.createDelay(0.05),
    input = G(0.8, late);
  late.delayTime.value = floor(0.0137 * ctx.sampleRate) / ctx.sampleRate; // a whole number of samples
  [0.75, -0.75].forEach((g, i) => {
    input.connect(both, 0, i);
    const l = G(g);
    late.connect(l);
    l.connect(both, 0, i);
  });
  both.connect(out);
  return input;
}

// ---- setting up ----
// 32000 a second reach up to 16 kHz, higher than any radio station, and everything costs a third less than at the rate of the loudspeakers.
// It is the rate of the worker's sounds as well: what need not be stretched is only copied. And 512 at a time instead of 128 (browsers that
// cannot do that take no notice; a phone 24000, for its memory): the way from node to node costs more than the work there. Who refuses is asked for less
function context() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) throw Error('this browser has no Web Audio');
  let no;
  for (const how of [
    { latencyHint: 'playback', sampleRate: small ? 24000 : 32000, renderSizeHint: 512 },
    { latencyHint: 'playback' },
    undefined,
  ])
    try {
      return how ? new Context(how) : new Context();
    } catch (e) {
      no = e;
    }
  throw no;
}
/** wakes the context; to be called inside a touch or a key. Never throws, but what it promises may never come. hard: it says that it runs, or
 *  that it was interrupted, and stands still (an iPhone after a call or behind the locked screen): put it to sleep first */
export async function touch(hard = false) {
  if (!ctx) return;
  // an iPhone whose switch at the side is on "silent" would keep quiet otherwise
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {}
  try {
    if (ctx.state === 'running' && !hard) return;
    if (hard) ctx.suspend().catch(() => {});
    const woken = ctx.resume();
    // old ones wake only when something is played
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, 22050);
    s.connect(ctx.destination);
    s.start();
    await woken;
  } catch {}
}
/** takes everything down: what was decoded, the worker, the worklet, the context. Loops and engines stay as notes and sound again after open() */
export function close() {
  if (!ctx) return;
  for (const s of shots.splice(0)) {
    s.dead = true;
    if (s.src) s.src.onended = null;
  }
  // (a new context counts its seconds from 0)
  for (const l of loops) Object.assign(l, { real: null, wait: false, stamp: 0 });
  for (const e of engines) Object.assign(e, { real: null, asked: false, stamp: 0, crank: 0, rested: undefined });
  placed.clear();
  store.clear();
  asked.clear();
  for (const b in ducked) delete ducked[b];
  for (const e of echoes.values()) clearTimeout(e.clock);
  echoes.clear();
  here = null;
  hrtf = 0;
  Object.assign(used, { back: USUAL, gain: 0, at: 0 });
  Object.assign(count, { shots: 0, loops: 0, engines: 0, beds: 0, bytes: 0, room: null });
  queue.length = orders.length = 0;
  making = null;
  for (const who in staff) dismiss(who);
  ctx.close().catch(() => {});
  made = ctx = main = worker = yard = an = null;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'auto'; // the music of others may go on
  } catch {}
}
const within = (p, sec, what) => {
  let clock;
  return Promise.race([p, new Promise((_, no) => (clock = setTimeout(() => no(Error(what + ' did not answer')), sec * 1000)))]).finally(() => clearTimeout(clock)); // prettier-ignore
};
let made = null;
/** builds the desk, once; if that fails the next call begins afresh */
export function open(phone) {
  if (made) return made;
  const mine = (made = build(phone).catch((e) => {
    if (made === mine) {
      made = null;
      queue.length = 0;
      making = null;
      for (const who in staff) dismiss(who);
      ctx?.close()?.catch?.(() => {});
      ctx = main = worker = null;
    }
    throw e;
  }));
  return mine;
}
async function build(phone) {
  small = phone;
  // to tell front from back costs a small machine too much
  if ((navigator.hardwareConcurrency || 4) < 6) CAP.hrtf = 0;
  if (small) CAP = { all: 22, beds: 7, loops: 5, engines: 3, hrtf: 0, bytes: 16e6 };
  ctx = context(); // nothing may be waited for before this line: see switch.js
  main = ctx.createGain();
  main.gain.value = 0;
  try {
    await within(ctx.audioWorklet.addModule(new URL('js/sound/worklet.js', document.baseURI)), 8, 'the worklet');
    worklet = true;
    // a few more than may sound, for those that are just fading away
    const n = CAP.engines + 5; // some are always fading out
    yard = new AudioWorkletNode(ctx, 'engines', { numberOfInputs: 0, numberOfOutputs: n, outputChannelCount: Array(n).fill(1) });
    free = Array.from({ length: n }, (_, i) => i);
  } catch {
    worklet = false; // an old browser, or a page without https: engines from the worker (Motor.wake) and a compressor instead of the limiter
  }
  let last;
  if (worklet) last = new AudioWorkletNode(ctx, 'limit', { outputChannelCount: [2], processorOptions: { top: 0.84 } });
  else {
    last = ctx.createDynamicsCompressor();
    Object.assign(last.threshold, { value: -8 });
    Object.assign(last.ratio, { value: 12 });
    Object.assign(last.attack, { value: 0.004 });
  }
  main.connect(last).connect(ctx.destination);
  an = ctx.createAnalyser();
  an.fftSize = 8192;
  last.connect(an);
  hark = G(1, main);
  lid = lowpass(20000, hark);
  outside = G(1, lid);
  for (const k in SHARE) bus[k] = G(SHARE[k], /world|vehicles|voices/.test(k) ? outside : main);
  yonder = lowpass(20000, bus.world);
  bus.air = G(1, yonder);
  const bright = ctx.createBiquadFilter(); // the ear takes little notice of what rumbles
  bright.type = 'highpass';
  bright.frequency.value = 200;
  meter = ctx.createAnalyser();
  meter.fftSize = 2048;
  outside.connect(bright).connect(meter);
  wet = G(1);
  wet.channelCount = 1;
  wet.channelCountMode = 'explicit';
  wide = spread(outside);
  const known = new Promise((yes, no) => {
    told = yes;
    refused = no; // one that cannot even begin never will
  });
  rate = min(ctx.sampleRate, 48000);
  worker = { postMessage: tell };
  hire('maker');
  await within(known, 20, 'the sound worker');
}
let told = null,
  refused = null;
// The workers. A laptop has one for everything. On a phone what a worker has thrown away while it made sounds stays in memory until its rubbish is
// collected, some 25 to 50 MB after arriving in a street: so there `maker` gets one sound at a time, and goes after a few megabytes or when nothing is
// asked for, with all it had; the next who wants something hires a new one. The radio must not be cut off: it has a worker of its own while it plays.
const ENOUGH = 3e6, // bytes made
  IDLE = { maker: 3, radio: 10 }, // seconds
  staff = { maker: null, radio: null },
  called = { maker: 0, radio: 0 },
  tapes = new Set(), // the numbers of the music that worker is playing: it must not go while a call holds everything up
  queue = [];
let making = null, // what the maker of a phone has in its hands
  output = 0;
function hire(who) {
  const w = (staff[who] = new Worker(new URL('js/sound/worker.js', document.baseURI), { type: 'module', name: 'sound' }));
  called[who] = performance.now();
  w.onmessage = heard;
  w.onerror = (e) => {
    console.error('sound worker', e.message);
    refused?.(Error('sound worker ' + (e.message ?? '')));
    if (staff[who] !== w || !small) return;
    // the net was gone for a moment: once more, a little later
    dismiss(who);
    if (who === 'maker') setTimeout(next, 3000);
  };
  w.postMessage({ rate, small });
  return w;
}
function dismiss(who) {
  staff[who]?.terminate();
  staff[who] = null;
  if (who !== 'maker') return tapes.clear();
  output = 0;
  if (making) queue.unshift(making);
  making = null;
}
function tell(m) {
  const who = small && m.id === undefined ? 'radio' : 'maker';
  if (small && who === 'maker') return (queue[m.soon ? 'unshift' : 'push'](m), next());
  called[who] = performance.now();
  if (m.radio) {
    // (as in worker.js: who begins ends all others, but beside them only the old one)
    const { station, run, beside, old } = m.radio;
    if (station === -1) tapes.delete(run);
    else (beside ? tapes.delete(old) : tapes.clear(), tapes.add(run));
    if (station === -1 && !staff[who]) return;
  }
  (staff[who] ?? hire(who)).postMessage(m);
}
function next() {
  if (!ctx || making || !queue.length) return;
  making = queue.shift();
  called.maker = performance.now();
  (staff.maker ?? hire('maker')).postMessage(making);
}
// on a phone: that sound is there
function finished(m) {
  if (making?.id !== m.id) return;
  making = null;
  output += m.ch?.reduce((a, d) => a + d.byteLength, 0) ?? 0;
  called.maker = performance.now();
  if (output > ENOUGH) dismiss('maker');
  next();
}
function rest() {
  for (const who in staff)
    if (staff[who] && !(who === 'maker' ? making : tapes.size) && performance.now() - called[who] > IDLE[who] * 1000)
      dismiss(who);
}
// The ear gets used to a place: where it is quiet it hears further, where it is loud a little less. What counts is the background, not what
// passes by: that falls quickly and rises slowly, so a train or an aeroplane is as loud as it is. A forest at night stays quieter than a
// crossroads, but nobody has to reach for the volume between the two. (Only the world outside; not the player's own feet, engine, radio.)
const USUAL = -38, // dB, what the background has where nothing is changed
  EVEN = 0.8, // how much of the difference goes
  wave = new Float32Array(2048),
  used = { back: USUAL, gain: 0, at: 0, calm: 0 };
// 0..1: here the quiet is what there is to hear, and it stays quiet
export const calm = (k) => (used.calm = k);
function listen() {
  meter.getFloatTimeDomainData(wave);
  let e = 0;
  // less half of the sample before: what chirps at 4 kHz counts 3 dB more than a voice, as it does for the ear
  for (let i = 1; i < wave.length; i++) e += (2 * wave[i] - wave[i - 1]) ** 2;
  // (a closed window is no quiet place, nor is a room with the door shut: both have to stay softer than the street)
  const now = 10 * Math.log10(e / wave.length + 1e-12) - 20 * Math.log10((outside.gain.goal ?? 1) * (1 - 0.45 * indoors)),
    dt = min(0.5, ctx.currentTime - used.at);
  used.at = ctx.currentTime;
  if (now < -80) return; // nothing is on yet
  used.back += (now - used.back) * (1 - exp(-dt / (now < used.back ? 1.5 : 7)));
  used.gain += (cl((USUAL - used.back) * EVEN * (1 - 0.65 * used.calm), -2, 11) - used.gain) * (1 - exp(-dt / 2.5));
  to(hark.gain, 10 ** (used.gain / 20), 0.3);
  count.ear = +used.gain.toFixed(1);
  count.back = +used.back.toFixed(1);
}
export const listeners = { radio: null };

// ---- sounds from the worker ----
const SPARE = 3e6; // a phone keeps so much of what nobody hears any more: the next bird need not be made again
const store = new Map(); // key -> { buffer, gain, used, bytes, wait: [functions] }
let ids = 0;
const asked = new Map();
function heard({ data: m }) {
  if (m.names) {
    meta = m.names;
    wets = m.rooms;
    return told();
  }
  if (m.radio !== undefined) return listeners.radio?.(m);
  const s = asked.get(m.id);
  asked.delete(m.id);
  if (small) finished(m);
  if (!s) return;
  if (m.err) {
    console.error('sound', s.key, m.err);
    s.dead = true;
    s.wait = [];
    return;
  }
  const b = ctx.createBuffer(m.ch.length, m.ch[0].length, m.sr);
  m.ch.forEach((d, i) => b.copyToChannel(d, i));
  s.buffer = b;
  s.gain = m.gain ?? 1;
  s.wide = m.wide;
  s.bytes = b.length * b.numberOfChannels * 4;
  s.used = ctx.currentTime;
  count.bytes += s.bytes;
  s.wait.splice(0).forEach((f) => f(s));
  if (count.bytes > CAP.bytes) clear(CAP.bytes * 0.8, small ? 4 : 20);
}
/** the longest unused go until no more than `left` bytes are there, but nobody who was heard within so many seconds */
function clear(left, sec) {
  for (const [k, q] of [...store].filter(([, q]) => q.buffer && !q.busy).sort((a, b) => a[1].used - b[1].used)) {
    if (count.bytes < left || ctx.currentTime - q.used < sec) break;
    count.bytes -= q.bytes;
    store.delete(k);
  }
}
/** is a worker there at the moment? */
export const busy = () => !!(staff.maker || staff.radio);
/** what lies ready, the greatest first: [[name, MB, seconds since it was last heard; 0: it sounds], ...] */
export const stock = () =>
  [...store]
    .filter(([, s]) => s.buffer)
    .map(([k, s]) => [k, +(s.bytes / 1e6).toFixed(2), s.busy ? 0 : Math.ceil(ctx.currentTime - s.used)])
    .sort((a, b) => b[1] - a[1]);
export function need(key, message, then, soon = false) {
  let s = store.get(key);
  if (!s) {
    s = { key, wait: [], busy: 0, used: 0 };
    store.set(key, s);
    const id = ++ids;
    asked.set(id, s);
    worker.postMessage({ id, soon, ...message });
  }
  if (s.buffer) then?.(s);
  else if (!s.dead && then) s.wait.push(then);
  return s;
}
const sound = (name, k, then, soon) => need(name + '#' + k, { name, k }, then, soon);
/** has a sound made, for whoever knows that it will be wanted in a moment */
export const fetch = (name, k = 0) => sound(name, k);
/** the same, and it stays although nobody hears it, as long as this is said again every few seconds */
export const hold = (name, k = 0) => ctx && (sound(name, k).used = ctx.currentTime);

// ---- a place in the air ----
// how a thing at x, y, z is heard: loudness, edge (hertz), side -1..1, echo
function hear(v) {
  const dx = v.x - ear.x,
    dy = v.y - ear.y,
    dz = v.z - ear.z,
    d = (v.d = hypot(dx, dy, dz)),
    ref = v.ref,
    q = 1 / (d || 1),
    ahead = (dx * ear.fx + dy * ear.fy + dz * ear.fz) * q,
    side = (dx * ear.rx + dy * ear.ry + dz * ear.rz) * q,
    wide = ss(0, ref * 0.7 + 2, d);
  if (!isFinite(d)) return Object.assign(v, { loud: 0, edge: 20000, side: 0, ahead: 1, up: 0, echo: 0 }); // somebody's place is not a number
  v.loud = v.gain * v.base * (ref / max(ref, d)) * ss(v.reach, v.reach * 0.7, d);
  // air swallows the high notes, the head shades what is behind, and walls leave the low ones
  v.edge = min((20000 / (1 + d / 150)) * (1 - 0.35 * wide * max(0, -ahead)), 20000 * 0.055 ** v.shut);
  v.side = side * wide;
  v.ahead = ahead;
  v.up =
    (dx * (ear.ry * ear.fz - ear.rz * ear.fy) +
      dy * (ear.rz * ear.fx - ear.rx * ear.fz) +
      dz * (ear.rx * ear.fy - ear.ry * ear.fx)) *
    q;
  v.loud *= 1 - 0.45 * v.shut;
  if (!(v.loud >= 0)) v.loud = 0; // a gain that is no number would silence all the others in mix()
  // the echo hardly grows weaker with distance, so far things are mostly echo
  v.echo = 0.9 * min(3, sqrt(max(1, d / ref))) * (1 - 0.3 * v.shut);
}
// everything that sounds hangs on one of these: source --> gain --> [edge --> direction] --> bus
class Line {
  constructor(v, near = false) {
    this.v = v;
    const out = bus[v.bus] || bus.world;
    this.g = ctx.createGain();
    this.g.gain.value = 0;
    if (v.x === undefined) {
      if (v.cut) this.g.connect((this.lp = lowpass(v.cut, out)));
      else this.g.connect(out);
      return;
    }
    this.lp = lowpass(v.edge || 20000);
    this.g.connect(this.lp);
    if (near && hrtf < CAP.hrtf) {
      hrtf++;
      this.p = ctx.createPanner();
      this.p.panningModel = 'HRTF';
      this.p.distanceModel = 'linear';
      this.p.rolloffFactor = 0;
    } else if (ctx.createStereoPanner) {
      this.p = ctx.createStereoPanner();
      this.p.pan.automationRate = 'k-rate'; // else a sine and a cosine for every sample while it glides
    }
    if (this.p) this.lp.connect(this.p).connect(out);
    else this.lp.connect(out);
    this.s = G(0, wet);
    this.lp.connect(this.s);
  }
  // k: seconds to get there; 0 = now
  set(k = 0.08) {
    const { v, g, lp, p, s } = this,
      put = (q, x) => (k ? to(q, x, k) : ((q.value = q.goal = x), (q.pace = 0), q.setValueAtTime?.(x, ctx.currentTime)));
    if (v.x === undefined) {
      put(g.gain, v.gain * v.base * v.scale);
      if (lp && v.cut) put(lp.frequency, min(v.cut, top()));
      return;
    }
    put(g.gain, v.loud * v.scale);
    put(lp.frequency, cl(v.edge, 120, top()));
    if (p?.pan) put(p.pan, cl(v.side * 0.85, -1, 1));
    else if (p) {
      put(p.positionX, v.side);
      put(p.positionY, v.up);
      put(p.positionZ, -v.ahead - 0.02);
    }
    put(s.gain, v.echo);
  }
  end() {
    if (this.p && !this.p.pan) hrtf--;
    for (const n of [this.g, this.lp, this.p, this.s]) n?.disconnect();
  }
}
let hrtf = 0;
const describe = (name, how, m = meta[name] || {}) => ({
  name,
  x: how.x,
  y: how.y ?? (how.x === undefined ? undefined : ear.y),
  z: how.z,
  // a caller who worked out nonsense gets the plain sound, not an error in the middle of its own frame
  gain: Number.isFinite(how.gain) ? how.gain : 1,
  pitch: how.pitch > 0 && how.pitch < 100 ? how.pitch : 1,
  bus: how.bus || (/^(talk|greet|laugh|shout|vendor|crowd)/.test(name) ? 'voices' : /^(horn|door|rail|plane|skid|bump|starter|heli|crossing)/.test(name) ? 'vehicles' : /^(ui|phone)/.test(name) ? 'interface' : 'world'), // prettier-ignore
  cut: how.cut,
  base: loud(m.level ?? -30), // how loud it is at `ref` metres, for comparing; scale: what its samples have to be multiplied by for that
  scale: 1,
  ref: how.ref ?? m.ref ?? 3,
  reach: how.reach ?? m.reach ?? 200,
  shut: 0,
  loud: 0,
  d: 0,
});
// what the player does or sits in has no wall before it, not even on a river that lies lower than the land the map knows there
const blocked = (v) =>
  v.bus === 'own' || v.d < 1.5 || v.d > 260 || ray(ear.x, ear.y, ear.z, v.x, v.y + 0.3, v.z, 0.35, true) >= 0.97 ? 0 : 1;

// ---- once ----
const shots = [];
export function shot(name, how = {}) {
  const m = meta[name];
  if (!m) return null;
  const v = describe(name, how);
  if (v.x !== undefined) {
    hear(v);
    if (v.loud < 0.0004) return null; // beyond hearing
    v.shut = blocked(v);
    hear(v);
  } else v.loud = v.gain * v.base;
  const all = shots.length + count.loops + count.engines + count.beds;
  if (all >= CAP.all) {
    // somebody has to be quiet: the softest, or the newcomer
    const least = shots.reduce((a, b) => (b.v.loud < a.v.loud ? b : a), shots[0]);
    count.dropped++;
    if (!least || least.v.loud > v.loud) return null;
    drop(least, 0.03);
  }
  const s = { v, line: null, src: null, dead: false, stop: (sec = 0.05) => drop(s, sec) },
    k = how.k !== undefined ? how.k % (m.n || 1) : (Math.random() * (m.n || 1)) | 0,
    asked = ctx.currentTime,
    delay = how.delay || 0;
  shots.push(s);
  count.shots = shots.length;
  sound(
    name,
    k,
    (b) => {
      // made only now for the first time: a little late is fine, much too late is wrong
      const late = ctx.currentTime - asked;
      if (s.dead || (late > (how.patience ?? 0.6) && late > delay)) return drop(s, 0);
      b.used = ctx.currentTime;
      v.scale = b.gain / v.base;
      if (v.x !== undefined) hear(v);
      s.line = new Line(v, v.x !== undefined && v.d < 22);
      s.line.set(0);
      const src = (s.src = ctx.createBufferSource()),
        at = ctx.currentTime + max(0, delay - late),
        last = m.loop ? (how.last ?? m.short ?? 1) : b.buffer.duration / v.pitch;
      src.buffer = b.buffer;
      src.loop = !!m.loop;
      src.playbackRate.value = v.pitch * (m.loop ? 1 : 1 + (Math.random() - 0.5) * (how.vary ?? 0.05));
      if (m.loop) {
        // a held note, cut out of something that could go on for ever
        s.e = G(0, s.line.g);
        s.e.gain.setValueAtTime(0, at);
        const soft = min(how.soft ?? 0.012, last / 2.2); // how long it takes to come and to go
        s.e.gain.linearRampToValueAtTime(1, at + soft);
        s.e.gain.setValueAtTime(1, at + last - max(0.02, soft));
        s.e.gain.linearRampToValueAtTime(0, at + last + 0.03);
        src.connect(s.e);
      } else src.connect(s.line.g);
      count.tell?.(name, v.loud, v);
      src.start(at);
      if (m.loop) src.stop(at + last + 0.05);
      src.onended = () => drop(s, 0);
      b.busy++;
      s.b = b;
    },
    true,
  );
  return s;
}
function drop(s, sec) {
  if (s.dead) return;
  s.dead = true;
  const i = shots.indexOf(s);
  if (i >= 0) shots.splice(i, 1);
  count.shots = shots.length;
  if (s.b) (s.b.busy--, (s.b.used = ctx.currentTime));
  if (!s.line) return;
  s.src.onended = null;
  if (!sec) return s.line.end();
  to(s.line.g.gain, 0, sec / 3);
  try {
    s.src.stop(ctx.currentTime + sec * 1.5);
  } catch {
    // it had ended by itself
  }
  s.src.onended = () => s.line.end();
}

// ---- what goes on ----
export const loops = new Set();
export const limits = () => CAP;
export class Loop {
  constructor(name, how = {}) {
    this.name = name;
    this.how = how;
    this.k = how.k ?? 0;
    this.v = null;
    this.real = null;
    this.x = how.x;
    this.y = how.y;
    this.z = how.z;
    this.gain = how.gain ?? 1;
    this.pitch = how.pitch ?? 1;
    this.shut = 0;
    loops.add(this);
  }
  set(q) {
    for (const k of ['x', 'y', 'z', 'gain', 'pitch', 'cut']) if (q[k] !== undefined) this[k] = q[k];
    return this;
  }
  stop(sec = 0.25) {
    this.gone = true;
    loops.delete(this);
    this.rest(sec);
  }
  // a note in the book: how loud it would be now
  weigh() {
    const v = (this.v ??= describe(this.name, this.how));
    v.x = this.x;
    v.y = this.y ?? ear.y;
    v.z = this.z;
    v.gain = this.gain;
    v.cut = this.cut ?? this.how.cut;
    v.shut += (this.shut - v.shut) * 0.25;
    if (v.x === undefined) v.loud = v.gain * v.base;
    else {
      const was = v.d;
      hear(v);
      // coming nearer it sounds higher, going away lower
      if (this.real && this.stamp && ctx.currentTime > this.stamp) {
        const rate = (v.d - was) / (ctx.currentTime - this.stamp);
        this.shift = abs(rate) < 70 ? 343 / (343 + rate) : 1;
      }
    }
    this.stamp = ctx.currentTime;
    return v.loud;
  }
  wake() {
    if (this.real || this.wait || this.gone) return;
    this.wait = true;
    const n = meta[this.name].n || 1;
    sound(this.name, this.k % n, (b) => {
      this.wait = false;
      if (this.gone || this.real || !this.want) return;
      const line = new Line(this.v),
        src = ctx.createBufferSource();
      this.v.scale = b.gain / this.v.base;
      src.buffer = b.buffer;
      src.loop = true;
      // what lies all around has two sides again: the one channel on the left, and on the right another moment of it
      let twin = null;
      if (b.wide && this.v.x === undefined) {
        const both = ctx.createChannelMerger(2);
        twin = ctx.createBufferSource();
        Object.assign(twin, { buffer: b.buffer, loop: true });
        [src, twin].forEach((s, i) => s.connect(both, 0, i));
        both.connect(line.g);
        twin.start(0, floor(b.buffer.length * 0.43) / b.buffer.sampleRate);
      } else src.connect(line.g);
      count.tell?.(this.name, this.v.loud);
      // at a whole sample, or every one of them has to be mixed from two
      const now = this.how.time?.(); // music is at the same bar for everybody
      src.start(
        0,
        twin
          ? 0
          : now !== undefined
            ? floor((now % b.buffer.duration) * b.buffer.sampleRate) / b.buffer.sampleRate
            : (this.how.from ?? floor(Math.random() * b.buffer.length) / b.buffer.sampleRate),
      );
      b.busy++;
      this.real = { line, src, twin, b };
      this.weigh();
      line.set(0);
      line.g.gain.cancelScheduledValues(ctx.currentTime);
      line.g.gain.goal = undefined;
      line.g.gain.setValueAtTime(0, ctx.currentTime);
      this.follow(this.how.rise ?? 0.35);
    });
  }
  follow(k = 0.1) {
    if (!this.real) return;
    this.real.line.set(k);
    for (const s of [this.real.src, this.real.twin]) if (s) to(s.playbackRate, cl(this.pitch * (this.shift || 1), 0.05, 8), 0.08);
  }
  rest(sec = 0.4) {
    const r = this.real;
    if (!r) return;
    this.real = null;
    to(r.line.g.gain, 0, sec / 3);
    r.twin?.stop(ctx.currentTime + sec * 1.4);
    r.src.stop(ctx.currentTime + sec * 1.4);
    r.src.onended = () => {
      r.b.busy--;
      r.b.used = ctx.currentTime;
      r.line.end();
    };
  }
}

// ---- engines ----
export const engines = new Set();
// a great diesel that idles at 420 turns is not a small car asleep: at how many turns they roar
const SLOW = { loco: 1000, ferry: 1000, bus: 2400, truck: 2400 };
let yard = null, // the node in which they all run
  free = []; // its outputs that are not in use
// as many metres away a big or bare engine is still at its full loudness, for whoever drives it from behind
const FULL = { longtail: 7, speedboat: 5, jetski: 4, bus: 5, truck: 5, ferry: 8 };
// between the knees an engine that idles is heard over any street: so much is added for the one who rides it, less the more it turns
const KNEES = { scooter: 1.2, bigbike: 1.1 };
let seeds = 1;
// turns at which the worker makes an engine where there is no worklet; the small ones have no turns at all
const BASE = {
    bus: 1200,
    truck: 1200,
    ferry: 600,
    loco: 700,
    scooter: 4200,
    bigbike: 4500,
    electric: 1200,
    bicycle: 1200,
    samlor: 1200,
    rowboat: 1200,
    etan: 1100,
  },
  KINDS_DRY = new Set(['electric', 'bicycle', 'samlor', 'rowboat']);
// what the engines are told goes over in one letter a frame: the envelope costs more than what is in it
let orders = [];
function send() {
  if (!orders.length) return;
  yard?.port.postMessage({ orders });
  orders = [];
}
export class Motor {
  constructor(kind, how = {}) {
    this.kind = kind;
    this.how = how;
    Object.assign(this, { x: how.x, y: how.y, z: how.z, gain: how.gain ?? 1, seed: how.seed ?? ++seeds });
    this.p = { rpm: 0, load: 0, speed: 0, slip: 0, inside: 0, surface: 'asphalt' };
    this.v = null;
    this.shut = 0;
    engines.add(this);
  }
  set(q) {
    const p = this.p;
    for (const k of ['x', 'y', 'z', 'gain']) if (q[k] !== undefined) this[k] = q[k];
    for (const k in p) if (q[k] !== undefined) p[k] = q[k];
    return this;
  }
  start() {
    this.off = false;
    this.how.ref ??= FULL[this.kind] ?? 3.2;
    if (ctx && this.p.speed < 1)
      shot('starter', { x: this.x, y: this.y, z: this.z, bus: this.mine() ? 'own' : 'vehicles', gain: 0.8 });
    this.crank = ctx ? ctx.currentTime + 0.6 : 0;
    return this;
  }
  stop(sec = 0.5) {
    this.gone = true;
    engines.delete(this);
    if (this.real && !this.real.src) (this.tell(0, 0), send());
    this.rest(sec);
  }
  // the vehicle the player sits in is not behind the windscreen
  mine() {
    return (
      this.how.own ?? (this.x === undefined || (ear.me && hypot(this.x - ear.me.x, this.z - ear.me.z) < 2.6 && ear.me.riding))
    );
  }
  // between: only the place is asked for. How fast it comes nearer shows from one mix to the next: the traffic moves ten times a second, not every frame
  weigh(between = false) {
    const v = (this.v ??= {
      ...describe('', this.how, { level: this.mine() ? -9.5 : -2, ref: 3.2, reach: 420 }),
      bus: this.how.bus || (this.mine() ? 'own' : 'vehicles'),
    });
    v.x = this.x;
    v.y = this.y ?? ear.y;
    v.z = this.z;
    v.gain = this.gain * (this.mine() ? 1 + (KNEES[this.kind] ?? 0) * (1 - cl(max(this.p.load, (this.p.rpm - 1500) / 8000))) : 1);
    if (!between) v.shut += (this.shut - v.shut) * 0.25;
    if (v.x === undefined) return (v.loud = v.gain * v.base);
    hear(v);
    if (between) return v.loud;
    const was = this.far ?? v.d;
    this.far = v.d;
    if (this.stamp && ctx.currentTime > this.stamp) {
      const rate = (v.d - was) / (ctx.currentTime - this.stamp);
      this.shift = abs(rate) < 70 ? (this.shift ?? 1) * 0.5 + 0.5 * (343 / (343 + rate)) : 1;
    }
    this.stamp = ctx.currentTime;
    return v.loud * (0.15 + 0.85 * max(this.p.load, this.p.rpm / (SLOW[this.kind] ?? 5000), this.p.speed / 30));
  }
  wake() {
    if (this.real) return;
    if (!worklet) return this.plain();
    const at = free.pop();
    if (at === undefined) return; // those that go have not quite gone
    const line = new Line(this.v);
    yard.port.postMessage({ at, kind: this.kind, seed: this.seed });
    yard.connect(line.g, at);
    this.real = { line, at, from: ctx.currentTime };
    this.told = null;
    count.tell?.('engine ' + this.kind, this.v.loud);
    line.set(0);
    line.g.gain.cancelScheduledValues(ctx.currentTime);
    line.g.gain.goal = undefined;
    line.g.gain.setValueAtTime(0, ctx.currentTime);
    this.follow(0.06);
  }
  // no worklet: the same engine at one speed and half load, made by the worker, played faster or slower. A poor relation, but it goes
  plain() {
    if (this.asked) return;
    this.asked = true;
    const base = BASE[this.kind] ?? 2400;
    need('engine ' + this.kind, { engine: this.kind, base }, (s) => {
      if (this.gone || this.real || !this.asked) return;
      const line = new Line(this.v),
        src = ctx.createBufferSource();
      src.buffer = s.buffer;
      src.loop = true;
      src.connect(line.g);
      line.set(0);
      line.g.gain.value = 0;
      line.g.gain.goal = undefined;
      src.start(0, (this.seed * 0.37) % s.buffer.duration);
      s.busy++;
      this.real = { line, src, store: s, base, from: ctx.currentTime };
      this.follow(0.06);
    });
  }
  follow(k = 0.05) {
    if (!this.real) return;
    const { line } = this.real,
      { p } = this,
      cranking = this.crank > ctx.currentTime;
    // there are few engines at a time, and they change places: nobody shall hear the change
    this.v.scale = this.v.bus === 'own' ? 1 : cl((ctx.currentTime - this.real.from) / 0.7);
    if (this.real.src) {
      const runs = !this.off && !cranking && (p.rpm > 30 || p.speed > 0.2);
      this.v.scale *= runs ? 0.45 + 0.55 * max(0, p.load) : 0;
      to(
        this.real.src.playbackRate,
        cl(((KINDS_DRY.has(this.kind) ? 300 + 60 * p.speed : p.rpm) * (this.shift || 1)) / this.real.base, 0.2, 3.2),
        k,
      );
      return line.set(k);
    }
    line.set(k);
    this.tell(this.off || cranking ? 0 : p.rpm * (this.shift || 1), p.speed);
  }
  tell(rpm, speed) {
    const { load, slip, inside, surface } = this.p,
      { at } = this.real,
      was = this.told;
    // what nobody would hear is not said
    if (was && abs(was.rpm - rpm) < 4 && abs(was.load - load) < 0.016 && abs(was.speed - speed) < 0.2 && abs(was.slip - slip) < 0.025 && abs(was.inside - inside) < 0.025 && was.surface === surface) return; // prettier-ignore
    orders.push({ at, to: (this.told = { rpm, load, speed, slip, inside, surface }) });
  }
  rest(sec = 0.9) {
    const r = this.real;
    this.asked = false;
    if (!r) return;
    this.real = null;
    this.rested = ctx.currentTime;
    to(r.line.g.gain, 0, sec / 3);
    const here = ctx;
    setTimeout(() => {
      if (ctx !== here) return; // the whole desk has gone
      if (r.src) {
        r.src.stop();
        r.src.disconnect();
        r.store.busy--;
        return r.line.end();
      }
      yard.disconnect(r.line.g, r.at);
      yard.port.postMessage({ at: r.at });
      free.push(r.at);
      r.line.end();
    }, sec * 1500);
  }
}

// somebody else's node, given a place
export const placed = new Set();
export class Place {
  constructor(node, how) {
    this.v = { ...describe('', how, { level: 0 }), base: 1 };
    this.line = new Line(this.v);
    node.connect(this.line.g);
    this.node = node;
    placed.add(this);
    this.set({});
  }
  set(q) {
    Object.assign(this.v, q);
    if (this.v.x === undefined) this.v.loud = this.v.gain;
    else hear(this.v);
    this.line.set(0.06);
    return this;
  }
  stop() {
    placed.delete(this);
    this.node.disconnect(this.line.g);
    this.line.end();
  }
}

// ---- the echo ----
const GLIDE = 0.65; // three of these make two seconds, and 95 of a hundred
// To set one up costs the page up to 14 ms, so those of the last places stay: who goes in and out of a door hears two in turn. One that gets
// nothing any more and has died away costs nothing
const echoes = new Map(); // name -> { c, g, on: something goes in, clock }
let here = null; // the one that is heard
const unfeed = (e) => {
  if (e.on) wet.disconnect(e.c);
  e.on = false;
};
export function room(name) {
  if (count.room === name) return;
  count.room = name;
  const enter = (b) => {
    if (count.room !== name) return;
    const old = here;
    here = null;
    if (old) {
      to(old.g.gain, 0, GLIDE);
      old.clock = setTimeout(() => unfeed(old), 6000 * GLIDE);
    }
    if (!b) return;
    here = echoes.get(name);
    echoes.delete(name);
    if (!here) {
      const c = ctx.createConvolver();
      c.normalize = false;
      c.buffer = b.buffer;
      here = { c, g: G(0, wide) };
      c.connect(here.g);
    }
    clearTimeout(here.clock);
    echoes.set(name, here); // the last is the latest
    for (const [k, e] of echoes) {
      if (echoes.size <= (small ? 3 : 5)) break;
      clearTimeout(e.clock);
      e.g.disconnect();
      unfeed(e);
      echoes.delete(k);
    }
    if (!here.on) wet.connect(here.c);
    here.on = true;
    to(here.g.gain, wets[name] * 0.5, GLIDE);
  };
  if (name) need('room ' + name, { room: name, small, sr: ctx.sampleRate }, enter);
  else enter(null);
}

// ---- stepping back, and lids ----
const ducked = {};
/** soft, back: how many seconds it takes to step back, and to come forward again */
export function duck(k = 0.5, sec = 1, which = ['world', 'vehicles', 'music'], soft = 0.06, back = 0.35) {
  for (const b of which) {
    if (!bus[b]) continue;
    const until = ctx.currentTime + sec;
    if (ducked[b]?.until > until && ducked[b].k <= k) continue;
    ducked[b] = { until, k, back };
    to(bus[b].gain, SHARE[b] * (1 - k), soft);
  }
}
const unduck = () => {
  for (const b in ducked)
    if (ducked[b].until < ctx.currentTime) {
      to(bus[b].gain, SHARE[b], ducked[b].back);
      delete ducked[b];
    }
};
/** k 0..1: how much of what is around are walls under a roof. What has a place of its own is stopped by the walls themselves (hear()) */
export function walled(k) {
  indoors = k;
  to(yonder.frequency, min(20000 * pow(0.08, k), top()), 0.15);
  to(bus.air.gain, 1 - 0.45 * k, 0.15);
}
// 0 open, 1 closed; water: the head is under
export function cover(k, water) {
  to(lid.frequency, water ? 420 : min(20000 * pow(0.11, k), top()), 0.08);
  to(outside.gain, water ? 0.8 : 1 - 0.5 * k, 0.1);
}

// ---- a few times a second: who sounds ----
let turn = 0,
  roar = 0, // the loudest engine of late
  most = 0.05; // how loud the loudest has been of late
export function mix(engineFrames) {
  if (small) {
    clear(SPARE, 30);
    rest();
  }
  unduck();
  listen();
  const L = [...loops].filter((l) => meta[l.name]),
    beds = [];
  let n = 0;
  for (const l of L) {
    l.weigh();
    if (l.x === undefined) beds.push(l);
  }
  // in the rain a dozen of them lie one over the other: the softest are not missed, but steps and voices would be
  beds.sort((a, b) => b.v.loud * (b.real ? 1.3 : 1) - a.v.loud * (a.real ? 1.3 : 1));
  for (const l of beds) {
    l.want = n < CAP.beds && l.v.loud > 0.0006;
    if (l.want) n++;
    l.want ? (l.wake(), l.follow(l.how.slow ?? 0.5)) : l.rest(1.5);
  }
  count.beds = n;
  // what is some 44 dB below the loudest is not heard beside it, and need not be made
  most += (max(0.05, ...L.map((l) => l.v.loud), ...[...engines].map((e) => e.v?.loud ?? 0)) - most) * 0.2;
  const faint = max(0.0005, 0.006 * most);
  const P = L.filter((l) => l.x !== undefined).sort((a, b) => b.v.loud * (b.real ? 1.3 : 1) - a.v.loud * (a.real ? 1.3 : 1));
  n = 0;
  P.forEach((l, i) => {
    l.want = i < CAP.loops && l.v.loud * (l.real ? 1.4 : 1) > faint;
    if (l.want) n++;
    l.want ? (l.wake(), l.follow()) : l.rest();
  });
  count.loops = n;
  const M = [...engines];
  for (const e of M) {
    // whoever has a voice keeps it a little longer, and whoever has just lost it waits before asking again: nothing goes on and off
    e.held = e.real ? 2 : ctx.currentTime - (e.rested ?? -9) < 4 ? 0.4 : 1;
    e.rank = e.weigh() * e.held * (e.mine() ? 50 : 1);
  }
  M.sort((a, b) => b.rank - a.rank);
  n = 0;
  // among engines one that is 28 dB softer than another drowns in it. A gap in the traffic is no reason to fetch a far one for half a second
  roar = max(roar * 0.93, ...M.map((e) => e.v.loud));
  M.forEach((e, i) => {
    const want = i < CAP.engines && (e.mine() || e.v.loud * e.held > max(0.001, faint, 0.05 * roar));
    if (want) n++;
    want ? (e.wake(), e.follow()) : e.rest();
  });
  count.engines = n;
  // two or three looks through the walls each time, one after the other
  const sees = [...P.slice(0, CAP.loops), ...M.slice(0, CAP.engines)].filter((q) => q.x !== undefined);
  for (let i = 0; i < 3 && sees.length; i++) {
    const q = sees[turn++ % sees.length];
    // sound bends round a post: only what stays between shuts it off, so nothing flickers that passes behind a row of them
    q.shut += (blocked(q.v) - q.shut) * 0.4;
  }
  for (const s of shots)
    if (s.line && s.v.x !== undefined) {
      hear(s.v);
      s.line.set(0.05);
    }
  for (const p of placed) p.set({});
  send();
}
// between two mixes: what moves fast
export function quick() {
  for (const e of engines) if (e.real) (e.weigh(true), e.follow(0.03));
  send();
}
export function shift(dx, dz) {
  for (const s of [...loops, ...engines, ...shots.map((s) => s.v), ...[...placed].map((p) => p.v)])
    if (s.x !== undefined) {
      s.x += dx;
      s.z += dz;
    }
}
