// What the country sounds like, made here in Web Audio without a single recording. Silent until the visitor asks for it.
//
//   toggle(), on(yes)    promises of whether it now plays; `failed` when the browser will not start it
//   playing, volume(v)   0..1
//   thunder(dist, power) a clap now; lightning calls it by itself, late by the distance over the speed of sound
//   probe                levels and an analyser, for tests
//
// For the other parts. All of it may be called at any time and does nothing while the sound is off (loops and engines are remembered and
// begin when it is switched on). Places are scene metres; leave them out for a sound that is simply there, as in the player's own hands.
//   play(name, { x, y, z, gain = 1, pitch = 1, bus, delay })     once; the names are in js/sound/names.md
//   loop(name, { x, y, z, gain, pitch, bus, reach })             goes on: -> { set({ x, y, z, gain, pitch }), stop(seconds) }
//   engine(kind, { x, y, z, own })     -> { set({ x, y, z, rpm, load, speed, slip, surface, inside }), start(), stop() }
//   step(surface, { x, y, z, run, gain })     a footfall; surface = a KIND of js/land/index.js or a word: asphalt, wood, metal, tile ...
//                              the player's own steps are made here, nobody needs to call it for them
//   place(node, { x, y, z, bus }) your own AudioNode, with distance, direction, walls and echo; context() is the AudioContext or null
//   duck(amount, seconds, buses)  everything else steps back while something matters is said
//   inside(0..1)                  how closed the cabin or room is that the player sits in
//   cue('province', region) | cue('mission') | cue('won') | cue('failed') | cue('stamp')     small musical signs of the game; also noises of
//                              a story: hit, miss, gate, found, nothing, shutter, lock, bell, train, rocket, gibbon ... (NOISES below)
//   cue(mood, 'music')         music under the story until the next mood or cue('none', 'music'); the moods are in js/play/radio/score.js
//   cue(tune, { bpm, beats: [[beat, key]], rounds })   what is to be pressed in time, played: four beats of counting, then the bars
//   radio: on('car' | 'phone' | 'stall', { x, y, z }), off(), next(1 | -1), tune(i | id), volume(v), now() -> { station, th, title, by }, list
//                              the stations that stories give are read from play.story.book.s.radio, once a second or so
//
// This file listens to the world: where the ear is, what is around, what the weather does. The desk itself is js/sound/mixer.js, what a
// place sounds like js/sound/place.js, how each sound is made js/sound/bank/.
import * as E from '../engine.js';
import { hooks } from '../hooks.js';
import { land, KIND } from '../land/index.js';
import { toCountry, toScene } from '../land/frame.js';
import { CITY } from '../city.js';
import { clock } from '../play/online/clock.js';
import { play as game } from '../play/index.js';
import { ray, ground } from '../play/solid.js';
import * as desk from '../sound/mixer.js';
import { kept } from '../th/pads.js';
import { CALLS, HOUSES, Lasting, ambience, due, region, surroundings } from '../sound/place.js';
import { Underway } from '../sound/underway.js';
import { FEET } from '../sound/bank/pace.js';
import { Waking } from '../sound/waking.js';
import { Lake } from '../sound/lake.js';
import { Hall } from '../sound/hall.js';
import { Shadow } from '../sound/shadow.js';
import { Metro } from '../sound/metro.js';
import { Passers, Stands } from '../sound/passers.js';
import { Switch } from '../sound/switch.js';
import { Fields } from '../sound/fields.js';
import { Masts } from '../sound/masts.js';
import { Beach } from '../sound/beach.js';
import { Lanterns } from '../sound/lanterns.js';
import { Bats } from '../sound/bats.js';
import { Hooves } from '../sound/hooves.js';
import { Paddles } from '../sound/paddles.js';
import { Lifts } from '../sound/lifts.js';
import { Buskers } from '../sound/buskers.js';
import { RailMarket } from '../sound/railmarket.js';
import { roofsOf } from '../th/transit/places.js';
import { madeRoofs, outside, roofsAt } from '../sound/roofs.js';
import { Platform } from '../sound/platform.js';
import { sounds, strikes } from '../sound/standing.js';
import { MARKS } from '../sound/marks.js';
import { Crowd } from '../sound/crowd.js';
import { standing } from '../th/index.js';
import { Radio } from '../play/radio/index.js';
import { Under } from '../play/radio/under.js';
import { Rota } from '../sound/rota.js';
import { Crash, READY, held } from '../sound/crash.js';
import { Tongue } from '../sound/tongue.js';
import { BIN, came, houses, spot, trees, ways } from '../sound/around.js';
const { sin, cos, exp, max, min, hypot, random, PI, pow, abs, floor } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x));
export let playing = false,
  failed = false;
export const probe = { an: null, level: {}, claps: 0, calls: 0, count: desk.count, world: null };
let mods = null,
  vol = 0.8;

export function init() {
  hooks.shift.push((dx, dz) => {
    desk.shift(dx, dz);
    passers.shift(dx, dz);
    lake.shift();
    underway.shift();
    metro.shift(dx, dz);
    lifts.shift();
    bats.shift();
    hooves.shift();
    beach.shift();
    fields.shift();
    given = [];
    for (const s of spots) if (s.at) s.at = null;
  });
  document.addEventListener('visibilitychange', () => {
    if (!desk.ctx || !playing) return;
    if (document.hidden) desk.ctx.suspend().catch(() => {});
    else desk.touch().then(() => radio.wake());
  });
  listen();
  import('../mods.js').then((m) => {
    mods = m.mods;
    mods.weather?.onStrike?.push((d, s) => playing && thunder(d, s?.power ?? 0.6, d / 343, s));
  });
}
const cellsNear = (e, r) => {
  const out = [];
  for (const c of E.cells.values()) if (hypot(c.mid.x - e.x, c.mid.z - e.z) < E.S * 0.71 + r) out.push(c.key);
  return out;
};
// how loud a list of points is together, which is nearest, and how many there are
function hear(map, e, up, r) {
  let sum = 0,
    best = 1e9,
    p = null,
    n = 0;
  for (const k of cellsNear(e, r)) {
    const L = map.get(k);
    if (!L) continue;
    for (let i = 0; i < L.length; i += 4) {
      const d = hypot(L[i] - e.x, L[i + 1] - up, L[i + 2] - e.z);
      if (d > r) continue;
      n++;
      sum += L[i + 3] / (1 + (d / 28) ** 2);
      if (d < best) [best, p] = [d, [L[i], L[i + 1], L[i + 2]]];
    }
  }
  return { sum, d: best, p, n };
}
const wood = (e) => {
  let n = 0;
  for (const k of cellsNear(e, 200)) {
    const T = trees.get(k);
    if (T)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) n += (T.get(spot(e.x + i * BIN, e.z + j * BIN)) || 0) * (i || j ? 0.5 : 1);
  }
  return n;
};

// ---- what happens in the game and makes a noise ----
const HOOT = { bus: 'bus', truck: 'truck', tuk: 'tuktuk', moto: 'scooter' };
let crash = null,
  ready = 0;
const knocks = () => (crash ??= new Crash((name, how) => desk.shot(name, how), desk.limits().hrtf === 0));
// where somebody speaks from, and what the player's own voice is like
const mouth = (who) =>
    who === 'you' ? (game.mode === 'map' ? null : [game.me.x, game.me.y + 1.55, game.me.z]) : (game.folk?.head?.(who) ?? null),
  self = () => ({ sex: game.hero?.self?.()?.body?.fem ? 'f' : 'm', age: 28, seed: 0.5 });
function listen() {
  game.on('hoot', (x, y, z, car) => hoots(car) && play('horn.' + (HOOT[car?.k] || 'car'), { x, y, z, gain: 0.8 }));
  const body =
    (name, gain = 1) =>
    () =>
      play(name, { ...feet(0.4), gain, bus: 'own' });
  game.on('splash', body('splash'));
  game.on('bubbles', () => play('breath.under', { gain: 0.9, bus: 'own', vary: 0.15 }));
  for (const event of ['knock', 'clatter', 'crash', 'struck', 'dodge'])
    game.on(event, (e) => {
      if (!playing) return;
      // the car only knows the id of whom it has hit
      const p = e.what === 'person' && [...(game.folk?.awake?.() ?? [])].find((q) => q.id === e.who);
      knocks().hear(event, p ? { ...e, who: p.who } : e, performance.now() / 1000);
    });
  // whoever was knocked over is up again and says what they think of it: one at a time
  game.on('grumble', ({ x, y, z, who, mood, secs = 1.6 }) => {
    if (!playing || (cross.now && !cross.now.dead)) return;
    cross.speak({ x, y, z }, { sex: who, seed: random() }, secs, { gain: mood === 'funny' ? 1 : 1.35 });
  });
  game.on('climb', body('body.climb'));
  game.on('jump', body('body.jump', 0.8));
  game.on('fall', body('body.fall'));
  game.on('land', () => (body('body.land')(), step(game.body.kind, { ...feet(), run: true })));
  game.on('stamp', () => (play('stamp.thump'), cue('stamp')));
  game.on('job', (what) => {
    if (what === 'begin') return cue('mission');
    score.mood(null);
    if (what === 'end' || what === 'done') cue('won');
    else if (what === 'quit' || what === 'failed') cue('failed');
  });
  game.on('story', (what) => {
    if (what === 'end') {
      score.mood(null);
      for (const n of noises.splice(0)) n.stop?.(0.6);
    } else if (what === 'done') cue('won');
  });
  // somebody has a word for the player: the words are on the screen, the voice is here
  // (0.75, 0.7: so much of the time the lips move, js/th/folk/index.js and js/play/hero/index.js)
  game.on('say', (l) => {
    if (!playing) return;
    if (l.you) street.say(mouth('you'), self(), l.secs * 0.7, l.mood);
    else street.say(l.at ?? mouth(l.who), l.whose, l.secs * 0.75, l.mood);
  });
  game.on('paddle', (x, y, z) => play('paddle.pull', { x, y, z, vary: 0.1, bus: 'own' }));
  game.on('stall', (what) => {
    if (what === 'buy') play('coin', { ...feet(1), bus: 'own' });
    else if (what === 'fuel') play('fuel', { ...feet(0.8), last: 3.5, soft: 0.2, bus: 'own', patience: 2 });
  });
  // another province: once, and not again on the way back over the border
  let last = null,
    until = 0;
  game.on('district', (p) => {
    const name = p.province?.[0];
    if (!name || name === last || clock.now() < until) return;
    if (last) cue('province', world?.region);
    last = name;
    until = clock.now() + 120e3;
  });
}
const feet = (up = 0) => ({ x: game.me.x, y: game.me.y + up, z: game.me.z });
// feet, arms and lungs of the player. The body tells of its footfalls (js/play/hero/); before it is there they come by the distance walked
let told = false,
  gone = 0,
  puff = 0;
function walk(dt) {
  const b = game.body;
  if (!told && game.hero?.on) {
    told = true;
    game.hero.on('step', (x, y, z, left, hard) => game.mode === 'foot' && footfall(b, { x, y, z }, hard));
  }
  if (game.mode !== 'foot') return;
  if (b.mode === 'foot' && !told && (gone += b.speed * dt) > 0.42 + 0.19 * b.speed) {
    gone = 0;
    footfall(b, feet());
  }
  if ((b.mode === 'swim' || b.mode === 'dive') && (gone += (0.35 + b.speed) * dt) > 1.35) {
    gone = 0;
    play('water.stroke', { ...feet(1), gain: b.mode === 'swim' ? 0.8 : 0.3, bus: 'own' });
  }
  if (b.breath < 0.45 && (puff += dt * (0.6 + 1.1 * (0.45 - b.breath))) > 0.62) {
    puff = 0;
    play('breath', { ...feet(1.5), gain: 0.3 + 0.9 * (0.45 - b.breath), bus: 'own' });
  }
}
const footfall = (b, at, hard) =>
  b.speed > 0.25 &&
  step(b.water !== null && b.water - b.y > 0.05 ? 'water' : b.kind, {
    ...at,
    run: b.speed > 2.6,
    gain: cl(0.45 + b.speed * 0.28, 0.4, 1.1) * (hard ? 1.2 : 1),
  });

// ---- on and off ----
const button = new Switch(desk, (yes) => {
  playing = yes;
  probe.an = desk.an;
  if (yes) {
    rota.begin();
    radio.wake();
  }
  desk.glide(desk.main.gain, yes ? vol : 0, yes ? 0.7 : 0.15);
});
export async function on(yes = true) {
  const is = await button.press(yes, E.Q.near < 2000);
  failed = button.failed;
  return is;
}
export const toggle = () => on(!button.want);
export function volume(x) {
  vol = cl(x);
  if (playing) desk.glide(desk.main.gain, vol, 0.1);
}

// ---- for the other parts ----
const nothing = { set: () => nothing, stop() {}, start: () => nothing };
export const play = (name, how) => (playing && !(name === 'bump' && again(how)) && desk.shot(name, how)) || nothing;
// Who leans on a wall or on another car touches it twenty times a second. Only a harder knock than the last is news; the rest is worn down.
let knock = { t: -9, gain: 0 };
function again(how) {
  const t = performance.now() / 1000,
    gain = how?.gain ?? 1,
    left = knock.gain * exp((knock.t - t) / 1.1);
  if (gain < left * 1.25) return true;
  knock = { t, gain: max(gain, left) };
  return false;
}
/** the player's own vehicle against something: { x, y, z, speed, mass, into } */
export function hits(e) {
  const gain = e.speed / 8;
  if (playing && !again({ gain })) knocks().hear('crash', e, performance.now() / 1000);
  return true;
}
export const loop = (name, how) => new desk.Loop(name, how);
export const engine = (kind, how) => new desk.Motor(kind, how);
export const place = (node, how = {}) => (desk.ctx ? new desk.Place(node, how) : nothing);
export const context = () => desk.ctx;
export const duck = (amount, seconds, buses) => playing && desk.duck(amount, seconds, buses);
let closed = 0;
export const inside = (k) => (closed = cl(k));
export const cue = (name, how) => {
  if (how?.beats) return playing && score.tune(name, how, radio);
  if (how === 'music' || !(name in SIGNS || name in NOISES)) return score.mood(name);
  if (!playing) return;
  if (NOISES[name])
    for (const [w, q] of NOISES[name]) {
      const n = play(w, { patience: 2.5, ...(q.far ? ahead(q.far) : { bus: 'own' }), ...q });
      if (q.last) noises.push(n); // it ends with the story if that is left before
    }
  if (noises.length > 12) noises.splice(0, 6);
  if (!SIGNS[name]) return;
  const sign = { cue: SIGNS[name], region: name === 'khaen' ? 'isan' : how };
  desk.duck(0.45, 2.5);
  desk.need(`cue ${sign.cue} ${sign.region || ''}`, sign, (b) => {
    const s = desk.ctx.createBufferSource(),
      g = desk.ctx.createGain();
    g.gain.value = b.gain;
    s.buffer = b.buffer;
    s.connect(g).connect(desk.bus.interface);
    s.start();
    s.onended = () => g.disconnect();
  }, true); // prettier-ignore
};
const noises = [];
const SIGNS = { province: 'province', mission: 'mission', title: 'mission', won: 'won', failed: 'failed', oops: 'failed', stamp: 'stamp', khaen: 'province' }; // prettier-ignore
// what a story lets one hear in passing: sounds of the bank, `far`: so many metres in front of the player
/* prettier-ignore */
const NOISES = {
  hit: [['ui.tap', { gain: 1.4 }]], miss: [['ui.no', { gain: 0.6 }]], gate: [['ui.go', {}]], found: [['ui.on', {}]], nothing: [['ui.off', {}]], shutter: [['camera', {}]], stamp: [['stamp.thump', {}]],
  lock: [['gear', { pitch: 1.5 }], ['ui.tick', { delay: 0.35, pitch: 0.7 }]], lamp: [['gear', { gain: 0.6, pitch: 1.8 }]], bell: [['temple.bell', { far: 5 }]], splash: [['splash', { far: 6 }]],
  whistle: [['horn.train', { far: 260, last: 2.6 }]], train: [['horn.train', { far: 60, last: 1.8 }], ['rail.diesel', { far: 9, last: 7, delay: 1, soft: 2.4 }], ['rail.joints', { far: 5, last: 8, delay: 1.4, soft: 2 }]],
  stones: [0, 0.12, 0.2, 0.34, 0.42, 0.6, 0.75, 1, 1.3].map((t, i) => ['bottles', { far: 5 + (i % 3) * 4, delay: t, pitch: 1.5 + (i % 4) * 0.2, gain: 0.5 }]),
  gust: [['wind.high', { last: 3.5, gain: 1.2, soft: 1.2 }], ['wind.leaves', { last: 3, gain: 1.2, soft: 1.2 }]], kite: [['wind.high', { last: 3, gain: 0.8, soft: 1.2 }]],
  gibbon: [['gibbon', { far: 260 }]], 'gibbon-near': [['gibbon', { far: 45 }]], fireboat: [['firecrackers', { far: 60 }], ['crowd.cheer', { far: 30, delay: 1 }]], fireballs: [['crowd.cheer', { far: 25 }]],
  rocket: [['rocket.rise', { far: 45, gain: 1.4 }], ['crowd.cheer', { far: 30, delay: 1.6 }]],
};
const ahead = (d) => ({ x: game.me.x + desk.ear.fx * d, y: game.me.y + 1.5 + d * 0.04, z: game.me.z + desk.ear.fz * d });
// what a sole meets: the kinds of the land, and the words of js/play/solid.js
const SOLE = {
  [KIND.none]: 'asphalt', [KIND.forest]: 'leaves', [KIND.shrub]: 'grass', [KIND.grass]: 'grass', [KIND.crop]: 'earth', [KIND.paddy]: 'mud',
  [KIND.town]: 'concrete', [KIND.bare]: 'earth', [KIND.sand]: 'sand', [KIND.water]: 'water', [KIND.marsh]: 'mud', [KIND.mangrove]: 'mud',
  [KIND.orchard]: 'grass', [KIND.rubber]: 'leaves', [KIND.oilpalm]: 'grass', [KIND.coconut]: 'grass', [KIND.rock]: 'concrete', [KIND.slab]: 'concrete', paving: 'concrete', marble: 'tile', rock: 'concrete', stone: 'concrete', deck: 'wood',
  steel: 'metal', dirt: 'earth', soil: 'earth', road: 'asphalt',
}; // prettier-ignore
/** 0..1: how loud it is all round, a still lane or a busy street */
const loud = () => ss(-50, -38, desk.count.back ?? -60);
export function step(surface = 'asphalt', how = {}) {
  if (!playing) return;
  const w = mods?.weather?.now ?? {},
    kind = SOLE[surface] ?? surface,
    s = tread?.on.includes(surface) || tread?.on.includes(kind) ? tread.as : kind,
    g = (how.gain ?? 1) * (how.run ? 1.7 : 1);
  const name = desk.meta['step.' + s] ? 'step.' + s : 'step.asphalt';
  let soft = g;
  // where the street is loud the ear leaves one's own feet out; gravel, leaves and boards one hears all the same
  if (!/gravel|wood|leaves|metal|bamboo|plank/.test(s)) soft *= 1 - 0.44 * loud();
  desk.shot(name, { ...how, gain: soft, pitch: (how.pitch ?? 1) * (how.run ? 1.06 : 1), vary: 0.12, bus: how.bus ?? 'own' });
  // bamboo rubs on bamboo
  if (s === 'bamboo' && Math.random() < 0.4)
    desk.shot('raft.creak', { ...how, gain: 0.6 * soft, delay: 0.06, vary: 0.2, bus: how.bus ?? 'own' });
  // on wet ground a little splash with it
  if (w.wet > 0.5 && !/water|wet|sand|leaves|wood|metal|bamboo|plank/.test(s))
    desk.shot('step.water', { ...how, gain: g * 0.4 * w.wet * (cover.over ? 0.1 : 1), vary: 0.2, bus: 'own' });
}
// Those who walk past have feet too: the nearest three, where it is quiet enough to hear them
const trod = new WeakMap(); // person of js/th/folk/mind.js -> how many steps they had taken
function soles(ear) {
  const still = 1 - loud();
  if (still < 0.1) return;
  const near = [];
  for (const p of game.folk?.awake?.() ?? []) {
    const n = floor(p.steps * 2), // steps counts both feet as one
      was = trod.get(p);
    trod.set(p, n);
    const d = hypot(p.x - ear.x, p.y - ear.y, p.z - ear.z);
    if (was !== undefined && n !== was && p.speed > 0.3 && !p.ridden && d < 10) near.push([d, p]);
  }
  for (const [, { x, y, z }] of near.sort((a, b) => a[0] - b[0]).slice(0, 3))
    // (a hand over the floor, or the floor itself would stand between)
    step(ground(x, z, y + 0.3).kind, { x, y: y + 0.25, z, gain: 0.35 + 0.35 * still, bus: 'world' });
}
// whoever sweeps: each stroke of the broom as the arms swing (sweep() in js/th/folk/acts.js)
const swept = new WeakMap();
function brooms() {
  for (const p of game.folk?.awake?.() ?? []) {
    const t = p.stir?.on?.get('sweep')?.t;
    if (t === undefined) continue;
    const n = floor((t * 2.6) / Math.PI + 0.5);
    if (swept.has(p) && swept.get(p) !== n) desk.shot('broom.stroke', { x: p.x, y: p.y + 0.2, z: p.z, vary: 0.1 });
    swept.set(p, n);
  }
}
// the volunteer at a school crossing whistles as the sign goes up (js/th/folk/scenes.js)
const holding = new WeakSet();
function school() {
  for (const p of game.folk?.awake?.() ?? []) {
    if (p.who?.role !== 'warden') continue;
    const stop = p.base === 'halt';
    if (stop && !holding.has(p)) desk.shot('whistle.school', { x: p.x, y: p.y + 1.6, z: p.z, vary: 0.04 });
    stop ? holding.add(p) : holding.delete(p);
  }
}
export const radio = new Radio(desk, () => playing);
const score = new Under(desk, () => playing);

// ---- thunder ----
export function thunder(dist = 1500, power = 0.6, wait = 0, at) {
  if (!playing) return;
  probe.claps++;
  const name = dist < 800 ? 'near' : dist < 2300 ? 'mid' : dist < 5500 ? 'far' : 'horizon',
    // one in the middle of its band is as computed; nearer or farther than that a little louder or softer
    g =
      cl(0.45 + 0.75 * power, 0.2, 1.2) *
      pow({ near: 500, mid: 1400, far: 3500, horizon: 8000 }[name] / max(150, dist), 0.7) *
      0.9;
  desk.shot('thunder.' + name, { gain: g, delay: wait, patience: 4, vary: 0.2, ...(at && dist > 900 ? { x: at.x, y: desk.ear.y + 400, z: at.z, ref: 1e5, reach: 1e6 } : {}) }); // prettier-ignore
}

// ---- the ear and what is around it ----
const spots = Array.from({ length: 40 }, (_, i) => {
  // nearer rings count more: 12, 30, 70, 150, 320 m
  const ring = i % 5,
    r = [12, 30, 70, 150, 320][ring],
    a = (floor(i / 5) / 8) * 2 * PI + ring * 0.4;
  return { dx: r * cos(a), dz: r * sin(a), r, a, kind: 0, h: 0, water: null, at: null };
});
const walls = Array(8).fill(Infinity),
  names = Object.keys(KIND);
let look = 0,
  roof = Infinity,
  relief = 0,
  shore = null, // the nearest point of the sea, if any
  still = 1e9,
  stream = 1e9;
// a few glances each time, round and round
function glance(e, up) {
  for (let i = 0; i < 4; i++) {
    const s = spots[look++ % spots.length],
      x = e.x + s.dx,
      z = e.z + s.dz;
    s.at = [x, z];
    s.kind = land.kind(x, z);
    s.h = land.at(x, z);
    s.water = land.water(x, z);
  }
  if (up < 30) {
    const i = look % 9,
      a = (i / 8) * 2 * PI;
    if (i === 8) {
      const f = ray(e.x, e.y, e.z, e.x, e.y + 40, e.z);
      roof = f < 0.99 ? f * 40 : Infinity;
    } else {
      const f = ray(e.x, e.y, e.z, e.x + 45 * cos(a), e.y + 0.5, e.z + 45 * sin(a));
      walls[i] = f < 0.99 ? f * 45 : Infinity;
    }
  } else {
    roof = Infinity;
    walls.fill(Infinity);
  }
}
// 0..1 how closed the room is one stands in: a ceiling, and walls on nearly all sides. An open door is one side; what stands across the
// street from the open front of a shop is no wall of it
let shut = 0;
// (houses with rooms have no solid roof, but the map knows that they are above)
const ceiling = () => (cover.house ? min(roof, 3) : roof),
  shutIn = () => {
    const far = ceiling() < 8 ? 9 : 45;
    return ceiling() < 40 ? ss(0.55, 0.95, walls.filter((d) => d < far).length / walls.length) : 0;
  };
function around(e, up) {
  const near = {};
  let all = 0,
    lo = 1e9,
    hi = -1e9;
  still = stream = 1e9;
  let best = 1e9;
  shore = null;
  // the sea is wide: of sixteen looks at 150 and 320 m a beach finds six or more in the water, a river that the tide reaches three or four
  const wide = spots.filter((s) => s.at && s.r >= 150 && s.water !== null && abs(s.water) < 1.2).length > 4;
  for (const s of spots) {
    if (!s.at) continue;
    if (s.r <= 150) {
      const w = [3, 3, 2, 1][[12, 30, 70, 150].indexOf(s.r)],
        k = names[s.kind] || 'none';
      near[k] = (near[k] || 0) + w;
      all += w;
    }
    lo = min(lo, s.h);
    hi = max(hi, s.h);
    if (s.water === null) continue;
    const d = hypot(s.at[0] - e.x, s.at[1] - e.z);
    // salt water lies at sea level and goes on; higher up it is a river, a lake or a stream
    if (
      wide &&
      abs(s.water) < 1.2 &&
      spots.some((q) => q !== s && q.water !== null && abs(q.water) < 1.2 && q.r > s.r && abs(q.a - s.a) < 0.9)
    ) {
      if (d < best) [best, shore] = [d, s.at];
      // (water that is high up in flat country is a pond or a moat)
    } else if ((s.water > 90 && relief > 30) || s.kind === KIND.forest) stream = min(stream, d);
    else still = min(still, d);
  }
  if (all) for (const k in near) near[k] /= all;
  relief = hi > lo ? hi - lo : 0;
  return { near, sea: best };
}

// Drivers here have patience: whoever is stopped hoots, once more after a while, and then waits
const hooted = new WeakMap(); // car -> { n: how often, at: when it last did, tried: when it last wanted to }
function hoots(car, t = performance.now() / 1000) {
  if (!car) return true;
  const q = hooted.get(car),
    again = !q || t - q.tried > 15; // it has gone on in between
  if (again) return !!hooted.set(car, { n: 1, at: t, tried: t });
  q.tried = t;
  if (q.n > 1 || t - q.at < 12) return false;
  Object.assign(q, { n: 2, at: t });
  return true;
}
// ---- traffic: the nearest vehicles of the city have engines ----
const MODEL = {
    sedan: 'taxi',
    hatch: 'car',
    suv: 'suv',
    pickup: 'pickup',
    van: 'van',
    bus: 'bus',
    truck: 'truck',
    tuk: 'tuktuk',
    moto: 'scooter',
  },
  REVS = { etan: [420, 1900, [3, 6, 10]], scooter: [1700, 7600, [4, 9, 15, 24]], tuktuk: [1150, 4600, [4, 9, 16, 24]], bus: [600, 2300, [3, 6, 11, 17, 26]], truck: [600, 2300, [3, 6, 10, 15, 22]], pickup: [760, 3000, [4, 9, 16, 25]], van: [700, 2900, [4, 9, 16, 25]], other: [780, 3300, [5, 11, 18, 28]] }, // prettier-ignore
  live = new Map(); // vehicle of the simulation -> its engine
/** turns of an engine at v metres a second, as a driver in no hurry changes gear */
function revs(kind, v) {
  const [idle, top, gears] = REVS[kind] || REVS.other;
  if (v < 0.3) return idle;
  const g = gears.findIndex((t) => v < t),
    i = g < 0 ? gears.length - 1 : g;
  return idle + (top - idle) * cl((v / gears[i]) ** 0.9 * 0.85 + 0.1, 0, 1.1);
}
let sim = null,
  river = null;
import('../traffic.js').then((m) => ([sim, river] = [m.sim, m.river]));
// up: how high the ear is above the ground; the country itself reaches 2500 m above the sea, and the heights of the cars count from there
// A bus that comes to a stand lets go of its air. At a stop its doors open and shut: whoever makes it stop there sets v.doors, true while they are open
function pulls(v, m) {
  const at = { x: v.x, y: v.h + 0.8, z: -v.y, vary: 0.05 };
  if (v.v > 2.5) m.rolls = true;
  else if (v.v < 0.25 && m.rolls) {
    m.rolls = false;
    desk.shot('bus.sigh', at);
  }
  // (the old bus, 1, drives with its door open)
  if (!!v.doors !== !!m.doors && v.vr !== 1) desk.shot('bus.doors', at);
  m.doors = v.doors;
}
function traffic(e, up, dt) {
  const L = [];
  if (sim && up < 160)
    for (const v of sim.cars) {
      const dx = v.x - e.x,
        dz = v.y + e.z;
      if (dx * dx + dz * dz > 8100 || v.fade > 0.5) continue; // most of them are far away
      const d = hypot(dx, v.h + 1 - e.y, dz);
      if (d > 90) continue;
      L.push([d * (live.has(v) ? 0.75 : 1), v]);
    }
  L.sort((a, b) => a[0] - b[0]);
  // as many as the desk has voices for; the last of them fade out as they fall behind, so nobody hears them go
  const mine = new Set(live.values()),
    others = [...desk.engines].filter((m) => !mine.has(m) && m.real).length, // boats, a train, what the player drives
    most = max(2, desk.limits().engines - others),
    keep = new Set(L.slice(0, most).map((q) => q[1])),
    edge = L.length > most ? L[most][0] : 90;
  for (const [v, m] of live)
    if (!keep.has(v)) {
      m.stop(1.3);
      live.delete(v);
    }
  for (const v of keep) {
    let m = live.get(v);
    if (!m)
      live.set(
        v,
        (m = engine((v.m === 'farmtruck' || v.m === 'etan' ? 'etan' : MODEL[v.k]) || 'car', {
          x: v.x,
          y: v.h + 0.7,
          z: -v.y,
          gain: 0,
          own: false,
          seed: 1 + floor((v.sd ?? random()) * 900),
        })),
      );
    const a = m.was === undefined ? 0 : (v.v - m.was) / dt;
    m.was = v.v;
    if (m.kind === 'bus') pulls(v, m);
    // the traffic makes a car wherever nobody looks, and that may be behind the player's back: it comes up slowly, never at a stroke
    m.here = min(1, (m.here ?? 0) + dt / 1.6);
    // it fades where it falls behind the others, at the end of hearing, and as the traffic takes it away: never cut off at full voice
    const d = hypot(v.x - e.x, v.h + 1 - e.y, -v.y - e.z),
      stays = cl((edge - 0.75 * d) / (0.3 * edge)) * cl((90 - d) / 30) * (1 - cl(2 * (v.fade ?? 0)));
    m.near = (m.near ?? 1) + (0.05 + 0.95 * stays - (m.near ?? 1)) * min(1, 4 * dt);
    m.pull = (m.pull ?? 0) + (cl(v.v < 0.3 ? 0 : 0.22 + a * 0.5, -0.6, 1) - (m.pull ?? 0)) * 0.3;
    m.set({
      gain: 0.95 * m.here * m.here * m.near * (1 - 0.5 * court),
      x: v.x,
      y: v.h + 0.7,
      z: -v.y,
      rpm: revs(m.kind, v.v),
      load: m.pull,
      speed: v.v,
      surface: 'asphalt',
    });
  }
  if (river) sail(e);
}
// ---- trains, ships and aeroplanes of the timetable, and the stands along the road ----
const metro = new Metro(desk, () => (desk.limits().loops > 5 ? 2 : 1)),
  passers = new Passers(desk, toCountry, toScene),
  stands = new Stands(desk),
  crowd = new Crowd(desk),
  tongue = new Tongue(desk), // the people of the stories
  street = new Tongue(desk), // and those one meets
  cross = new Tongue(desk),
  hall = new Hall(desk),
  shadow = new Shadow({ ...desk, clock: () => clock.time() }),
  lake = new Lake(desk),
  waking = new Waking(desk),
  underway = new Underway(desk),
  lanterns = new Lanterns(desk),
  lifts = new Lifts(desk),
  bats = new Bats(desk),
  hooves = new Hooves(desk),
  paddles = new Paddles(desk),
  buskers = new Buskers({ ...desk, clock: () => clock.time() }),
  platform = new Platform(desk, toScene),
  masts = new Masts(desk, toScene),
  // a phone has five places for all that goes on and on: two at most for singing trees
  fields = new Fields({ ...desk, ground: (x, z) => land.at(x, z) }, toScene, { places: () => (desk.limits().loops > 5 ? 5 : 2) }),
  railmarket = new RailMarket(desk),
  barRadios = [0, 1, 2].map(() => new Radio(desk, () => playing)), // two play, one dies away
  beach = new Beach({ ...desk, ground: (x, z) => land.at(x, z) }, toScene, barRadios);
probe.passers = passers;
probe.metro = metro;
probe.bars = barRadios;
probe.houses = houses;
let transit = null,
  waiting = null,
  roadside = null,
  sands = null, // js/th/beach
  sky = null; // js/th/lanna/yipeng.js
// one after the other, twice a second
const others = [
  () => {
    const { ear } = desk;
    if (mods?.transit && !transit) {
      transit = {};
      import('../th/transit/index.js').then((m) => (transit = m));
      import('../th/transit/waiting.js').then((m) => (waiting = m));
      import('../th/roadside/index.js').then((m) => (roadside = m));
    }
    lid = carriage();
    above(ear);
  },
  () => {
    const { ear } = desk;
    if (transit?.transit?.lifts) lifts.look(ear, transit.transit.lifts, clock.time(), toCountry, toScene);
    if (transit?.passing) passers.look(ear, clock.time(), transit.passing, transit.transit?.mine);
  },
  () => {
    const { ear } = desk;
    if (!sands) ((sands = {}), import('../th/beach/index.js').then((m) => (sands = m)));
    beach.look(ear, ...toCountry(ear.x, ear.z), clock.time(), E.hour, sands.all, radio.playing || score.playing, inns);
    if (!sky && [...standing.values()].some((p) => p.rows?.festival))
      ((sky = {}), import('../th/lanna/yipeng.js').then((m) => (sky = m)));
    if (sky?.risen) lanterns.look(ear, standing.values(), clock.time(), sky.tonight() || 0, sky.risen);
  },
  () => {
    const { ear } = desk;
    railmarket.look(ear, standing.get('maeklong'), clock.time());
    underway.look(ear, standing, clock.time());
    paddles.look(ear, standing, clock.time());
    bats.look(ear, mods?.animals?.bats?.());
    lake.look(ear, standing.get('cheow-lan'), clock.time(), E.hour, waking.open < 1);
  },
  () =>
    fields.look(
      desk.ear,
      ...toCountry(desk.ear.x, desk.ear.z),
      clock.time(),
      world,
      game.mode === 'foot' ? pace(desk.ear) : 9,
      mods?.animals?.choir ? mods.animals : null,
    ),
  () => {
    const { ear } = desk;
    masts.look(ear, ...toCountry(ear.x, ear.z), clock.time(), E.hour, roadside?.masts, softly);
    if (waiting && transit?.transit) platform.look(ear, ...toCountry(ear.x, ear.z), clock.time(), transit, waiting);
  },
  () => {
    const { ear } = desk;
    stands.look(ear, hooks.stalls, game.mode === 'foot');
    crowd.look(ear, mods?.people?.nearby, E.hour, world?.under ? 0 : railmarket.level * hush, game.folk?.awake?.());
  },
];
// metres a second the player walks, between two looks
let stood = null;
function pace(ear) {
  const t = clock.time(),
    at = toCountry(ear.x, ear.z),
    v = stood && t > stood.t ? hypot(at[0] - stood.at[0], at[1] - stood.at[1]) / (t - stood.t) : 0;
  stood = { t, at };
  return v < 12 ? v : 0;
}
// how much of the street stays outside a train: windows that are down in the third class, glass and cold air in a sleeper
let lid = 0;
// what the rain lands on: the roof over the head, the cloth or the steel one sits under (js/sound/roofs.js)
const cover = { tin: 0, tile: 0, over: null, floors: 0, umbrella: 0, cloth: 0, car: 0, speed: 0, hall: 0, far: 0 },
  CLOTH = new Set(['tuktuk', 'samlor', 'longtail']),
  AWNING = new Set(['somtam', 'fruitStand', 'durianStand', 'curryStand', 'tyreShop', 'crafts', 'cartGrill', 'cartNoodle']),
  BARE = new Set(['scooter', 'motorbike', 'moped', 'bicycle', 'jetski', 'speedboat']),
  NEAR = new Set(['rain.car', 'rain.cloth', 'rain.roof', 'rain.plink', 'rain.tile', 'reef.crackle']); // right above the head: no wall and no lid before it; and a reef, which one hears in the water itself
// a place says it with P.roof()
function ofPlaces(ear) {
  const out = [];
  for (const p of standing.values()) {
    if (!p.at || !p.rows?.roofs?.length || hypot(p.at[0] - ear.x, p.at[1] - ear.z) > 1500) continue;
    const [E1, N1] = toCountry(ear.x, ear.z),
      [x, z] = p.site.toPlace(E1, N1);
    for (const r of p.rows.roofs)
      out.push({ d: outside(x - r.x, z - r.z, r.turn, r.w, r.l), y: p.y0 + r.y - ear.y, area: r.w * r.l, of: r.of });
  }
  return out;
}
function ofStations(ear) {
  const out = [];
  if (!waiting || !transit?.transit) return out;
  const [E1, N1] = toCountry(ear.x, ear.z);
  for (const l of transit.transit.lines) {
    if (l.city || !l.course || !l.stations) continue;
    for (const q of l.stations) {
      if (q.E === undefined || hypot(q.E - E1, q.N - N1) > 180) continue;
      const m = waiting.front(q, 1) ? 1 : -1,
        up = transit.rise(q),
        floor = transit.railTop(l, q.s) + up;
      const how = {
        rank: q.rank,
        m,
        two: l.apart(q.s) > 1 && q.rank <= 4,
        high: transit.raised(q),
        plain: l.hand?.plain?.includes(q.en),
      };
      for (const r of roofsOf(how)) {
        const [x, z] = waiting.beside(q, r.m, E1, N1);
        const d = hypot(max(r.x0 - x, x - r.x1, 0), max(r.z0 - z, z - r.z1, 0));
        out.push({ d, y: floor + r.y - ear.y, area: (r.x1 - r.x0) * (r.z1 - r.z0), of: r.of });
      }
    }
  }
  return out;
}
// The roofs of the houses are thousands to look through: only when the ear has gone a step or other houses have come
let roofs = null;
function above(ear) {
  const [e, n] = toCountry(ear.x, ear.z),
    { y } = ear;
  if (!(roofs?.of === came.moves && hypot(roofs.e - e, roofs.n - n, roofs.y - y) < 0.3)) {
    const near = [...houses.values()].filter(({ cell: { mid } }) => hypot(mid.x - ear.x, mid.z - ear.z) < E.S * 0.71 + 90);
    roofs = { e, n, y, of: came.moves, is: roofsAt(near, e, n, y, E.S) };
  }
  Object.assign(cover, roofs.is);
  cover.house = !!cover.over;
  madeRoofs(cover, [...ofPlaces(ear), ...ofStations(ear)]);
  // (a ray upwards would not do: houses with rooms have no solid roof.) A roof that belongs to no house of the map: a bridge, a station, a hall made by hand
  if (roof < 16) cover.over ??= 'slab';
  const kind = game.ride?.id,
    rides = !!game.ride && game.mode !== 'map';
  cover.umbrella = game.mode === 'foot' ? (game.hero?.self?.()?.mover?.brolly?.open ?? 0) : 0;
  cover.cloth = rides && CLOTH.has(kind) ? 1 : 0;
  // the awning of a stall, the cloths over the rails at Maeklong
  if (!rides && !cover.over)
    cover.cloth = max(hooks.stalls?.near(ear.x, ear.z, 2.4).some((s) => AWNING.has(s.kind)) ? 0.9 : 0, railmarket.cloth);
  // from behind the car one hears less of it than at the wheel
  cover.car = lid ? 0.8 : rides && !cover.cloth && !BARE.has(kind) ? max(0.55, closed) : 0;
  cover.speed = game.ride?.speed ?? 0;
}
const WINDOWS = { special: 0.75, rapid: 0.4, ordinary: 0.3, railcar: 0.35, local: 0.3 };
function carriage() {
  if (metro.shut) return metro.shut;
  const [id, no] = transit?.transit?.mine?.split(':') ?? [],
    line = id && !id.startsWith('fly ') && transit.transit.lines.find((l) => l.id === id);
  if (id?.startsWith('fly ')) return 0.92;
  return !line ? 0 : line.city ? 0.8 : (WINDOWS[line.kindOf?.(+no)] ?? 0.3);
}
// and on the river the nearest boat that has one
let boat = null;
function sail(e) {
  let best = 420,
    q = null;
  for (const b of river.boats) {
    if (!b.at || b.k === 'barge') continue;
    const d = hypot(b.at[0] - e.x, -b.at[1] - e.z, e.y) * (boat?.b === b ? 0.8 : 1);
    if (d < best) [best, q] = [d, b];
  }
  if (boat && boat.b !== q) {
    boat.m.stop(1);
    boat = null;
  }
  if (!q) return;
  boat ??= {
    b: q,
    m: engine(q.k === 'long' ? 'longtail' : 'ferry', {
      x: q.at[0],
      y: 0,
      z: -q.at[1],
      own: false,
      ref: q.k === 'long' ? 5 : 7,
      gain: 0.7,
    }),
  };
  const run = cl((q.v || 0) / 9);
  boat.m.set({
    x: q.at[0],
    y: 0,
    z: -q.at[1],
    rpm: q.k === 'long' ? 1100 + 2100 * run : 420 + 400 * run,
    load: 0.25 + 0.5 * run,
    speed: q.v || 0,
    surface: 'water',
  });
}
// ---- in flight: the two-stroke, the jets under the tail, and the wind past the ears ----
let flight = null;
function fly(s) {
  flight ??= {
    m: engine('tuktuk', { own: true, gain: 0.5, seed: 4 }),
    jet: loop('rush', { bus: 'own', cut: 900, slow: 0.12 }),
    air: loop('rush', { bus: 'own', cut: 500, slow: 0.15, k: 0 }),
  };
  const { m, jet, air } = flight,
    up = 1 - s.stand,
    v = s.vel.length();
  m.set({ rpm: 1500 + 2600 * s.beat + 45 * v, load: 0.12 + 0.75 * s.beat, speed: 0 });
  jet.set({ gain: up * (0.12 + 0.55 * s.beat), cut: 420 + 1500 * s.beat + 14 * v });
  air.set({ gain: 0.75 * ss(4, 38, v) * (0.85 + 0.15 * sin(clock.time() * 2.1)) + 0.12 * s.tuck, cut: 260 + 42 * v });
}
function park() {
  if (!flight) return;
  for (const k in flight) flight[k].stop(0.4);
  flight = null;
}

// ---- mixing, a few times a second ----
const beds = new Map(),
  going = new Map(); // calls that last: key -> its loop
let heardTo = 0, // the clock up to which calls have been given out
  waves = -1,
  W = 0,
  R = { sum: 0, d: 1e9, n: 0 },
  up = 0, // how high the ear is over the ground
  under = false, // the head is under water
  mixed = false; // the desk has just had its turn
export function update(dt, eye) {
  if (!playing) return;
  const me = game.me,
    there = game.mode !== 'map' && game.mode !== 'fly',
    m = E.camera.matrixWorld.elements,
    ear = desk.ear;
  // the ear is between the camera and the player, and looks where the camera looks
  const k = there ? 0.6 : 0;
  ear.x = eye.x + (me.x - eye.x) * k;
  ear.y = eye.y + (me.y + 1.6 - eye.y) * k;
  ear.z = eye.z + (me.z - eye.z) * k;
  [ear.rx, ear.ry, ear.rz, ear.fx, ear.fy, ear.fz] = [m[0], m[1], m[2], -m[8], -m[9], -m[10]];
  if (!isFinite(ear.x + ear.y + ear.z + ear.fx)) return; // whoever lost the camera: better a moment's silence than a dead desk
  ear.me = there ? { x: me.x, z: me.z, riding: !!game.ride } : null;
  walk(dt);
  // the blow of a crash must not wait until it is made
  if (game.mode === 'drive' && (ready -= dt) < 0) {
    ready = 8;
    for (const name in READY) for (let k = held(name, desk.limits().hrtf === 0); k--;) desk.hold(name, k);
  }
  tongue.you = game.story?.run && self();
  const { ui, talk } = game.story?.run ?? {},
    head = (who) => mouth(who === 'you' ? who : 'story/' + who);
  tongue.follow(ui?.line, performance.now() / 1000, head, talk?.lines?.[ui.line ? ui.line.n + 1 : 0]);
  mixed = false;
  rota.tick(dt);
  if (!mixed) desk.quick();
}
const skyNow = () => mods?.weather?.now ?? { rain: 0, wet: 0, cover: 0 };
// first what hurries, then what is around, which changes slowly: each of them comes in a frame of its own if there are enough
const rota = new Rota([
  [
    0.1,
    () => {
      const { ear } = desk,
        water = land.water(ear.x, ear.z);
      up = max(0, ear.y - land.at(ear.x, ear.z));
      under = game.mode !== 'map' && game.mode !== 'fly' && water !== null && ear.y < water - 0.1;
      glance(ear, up);
      const b = mods?.bird;
      if (b?.flying?.() && b.state) fly(b.state);
      else park();
    },
    (since) => (traffic(desk.ear, up, since), passers.move(since), metro.move(since)),
    () => calls(desk.ear),
    () => struck(desk.ear, under),
    (since) => {
      const { ear } = desk;
      waking.look(ear, game.mode, E.hour, Waking.near(ear, standing));
      surf(ear);
      shut += (shutIn() - shut) * (1 - Math.exp(-since * 1.5)); // a step or two, not a switch
      desk.walled(under ? 0 : shut);
      desk.cover(max(closed, lid), under);
      radio.update(since);
      for (const r of barRadios) r.update(since);
      score.update(radio);
    },
    () => (desk.mix(), (mixed = true)),
  ],
  [
    0.5,
    () => ((R = up < 700 ? hear(ways, desk.ear, up, 220) : { sum: 0, d: 1e9, n: 0 }), (W = up < 700 ? wood(desk.ear) : W)),
    () => trains(desk.ear),
    () => survey(skyNow(), up, under),
    () => famous(desk.ear, skyNow()),
    ...others,
    () => radio.given(game.story?.book?.s?.radio),
  ],
]);
probe.rota = rota;
function trains(ear) {
  const all = mods?.rail?.trains?.() ?? [];
  metro.look(ear, all.map((q) => ({ ...q, y: q.h, z: -q.y, v: q.speed, at: q.stop && [q.stop[0], q.stop[2], -q.stop[1]] })), clock.time()); // prettier-ignore
}
// roofs of the places made by hand within 120 m: where the map knows no houses they are the town
function built(ear) {
  let n = 0;
  for (const p of standing.values()) {
    if (!p.at || !p.rows?.roofs?.length || hypot(p.at[0] - ear.x, p.at[1] - ear.z) > 1500) continue;
    for (const r of p.rows.roofs) {
      const [x, z] = p.toScene(r.x, r.z);
      if (hypot(x - ear.x, z - ear.z) < 120) n++;
    }
  }
  return n;
}
let world = null;
const echo = new Lasting(),
  looked = { x: 1e9, z: 1e9 };
function survey(now, up, under) {
  const ear = desk.ear,
    { near, sea } = around(ear, up),
    [CE, CN] = toCountry(ear.x, ear.z),
    d = clock.date(),
    wind = Array.isArray(now.wind)
      ? cl(hypot(now.wind[0], now.wind[1]) / 11 + 0.3 * (now.gust ?? 0))
      : cl(0.24 + 0.6 * now.rain + 0.14 * sin(clock.time() * 0.11) * sin(clock.time() * 0.031 + 1)),
    town = wild ? 0 : max(near.town || 0, ss(8, 90, R.n), 0.55 * ss(3, 16, built(ear))),
    // the map calls the parks of Bangkok town, and their trees are of another make than those that are counted
    park = (CITY.parks || []).reduce((q, [e, n, r]) => max(q, 1 - ss(r * 0.75, r * 1.1, hypot(CE - e, CN - n))), 0),
    seems = under
      ? 'cave'
      : surroundings({ walls, roof: ceiling(), lid: !!cover.over, forest: near.forest || 0, relief, above: up, town }),
    // nobody walks or drives 60 m between two looks
    room = echo.tell(
      seems,
      performance.now() / 1000,
      hypot(ear.x - looked.x, ear.z - looked.z) > 60 || (seems === 'cave') !== (echo.is === 'cave'),
    );
  Object.assign(looked, { x: ear.x, z: ear.z });
  world = {
    shut,
    near,
    town,
    park,
    trees: max(ss(3, 60, W), 0.85 * park),
    road: cl(0.32 * pow(R.sum, 0.62), 0, 1),
    region: region(CE, CN),
    hour: E.hour,
    weekday: d.weekday,
    month: mods?.weather?.month ?? d.month,
    rain: now.rain,
    wet: now.wet,
    wind,
    up,
    high: land.at(ear.x, ear.z),
    sea,
    still: afloat() ? 5 : still,
    stream: stream < 1e8 ? stream : undefined,
    roof: roof < 16 || shut > 0.5 || (now.rain > 0 && cover.over) ? 1 : 0,
    cover,
    under,
    salt: !!shore,
    relief,
    room,
    wild,
    mist: now.mist ?? 0,
    court,
  };
  desk.room(room);
  Object.assign(radio, { relief, region: world.region, roof: room === 'tunnel' });
  const a = ambience(world);
  world.calls = a.calls;
  world.cicadas = a.cicadas;
  // whoever has just woken hears the morning fill up, and the ear does not reach for it
  desk.calm(max(a.calm, 1 - waking.open));
  if (waking.open < 1) for (const k in a.beds) if (/^(chorus|insect|cicada|city|road)/.test(k)) a.beds[k] *= waking.open;
  // those who talk behind walls are few where the street itself is full of people
  for (const k of ['talk.woman', 'talk.man', 'laugh.woman'])
    world.calls[k] *= (crowd.n > 0.5 ? 0.25 : 0.5) * min(1, railmarket.level);
  // up on the map the city is a murmur
  const far = game.mode === 'map' && up > 500 ? ss(9000, 700, up) : 1;
  for (const name in a.beds) {
    const g = a.beds[name] * far;
    let l = beds.get(name);
    if (g > 0.004 && !l) beds.set(name, (l = loop(name, { gain: 0, slow: 0.9, bus: NEAR.has(name) ? 'own' : 'air' })));
    l?.set({ gain: g });
    if (l && g <= 0.004 && !l.real) {
      l.stop();
      beds.delete(name);
    }
    probe.level[name] = g;
  }
  probe.world = world;
}
// birds, dogs, bells: who calls, where and when is the same for every player (js/sound/place.js)
function calls(ear) {
  const t = clock.time();
  if (!world || abs(t - heardTo) > 3) return (heardTo = t);
  const [CE, CN] = toCountry(ear.x, ear.z),
    all = new Set();
  for (const name in world.calls) {
    const rate = world.calls[name];
    if (rate <= 0.01) continue;
    for (const c of due(name, rate, heardTo, t, CE, CN)) {
      // no family lives on the ground of a place made by hand, be it a temple, a station or a dinner hall
      if ((c.k * 0.618) % 1 > waking.open) continue;
      if (HOUSES.test(name) && !name.startsWith('gecko') && !kept(c.E, c.N, 'house')) continue;
      const [x, z] = toScene(c.E, c.N),
        at = { x, y: land.at(x, z) + c.up, z, k: c.k };
      if (desk.meta[name]?.loop) {
        all.add(c.key);
        if (!going.has(c.key)) going.set(c.key, loop(name, { ...at, gain: CALLS[name]?.g, rise: 1.2 }));
      } else {
        desk.shot(name, {
          ...at,
          gain: (CALLS[name]?.g ?? 1) * (0.55 + (0.45 * ((c.k * 7) % 10)) / 9) * (TALK.test(name) ? hush : 1),
        });
        probe.calls++;
      }
    }
  }
  heardTo = t;
  for (const [k, l] of going)
    if (!all.has(k)) {
      l.stop(2);
      going.delete(k);
    }
}
// ---- what the famous places give to hear: js/sound/standing.js says which sounds and when ----
const steady = new Map(); // what goes on there: key -> loop
let given = [], // { s, name, every, gain, id, x, y, z, reach } within hearing
  struckTo = 0;
// people talk lower where somebody plays for them: 1, or less near a band
let hush = 1,
  softly, // P.sound('soft masts', ...) near here: for js/sound/masts.js
  tread = null, // what is underfoot here, one of TREAD
  wild = false, // the houses here stand in the wild, P.sound('wild', ...)
  players = [], // P.sound('street music', ...) near here: js/sound/buskers.js
  inns = [], // P.sound('beach bar', ...) near here: their radios are played by js/sound/beach.js
  court = 0; // 0..1: how far inside a place that asks for silence, P.sound('still', ...)
// what P.sound() says of the floor within its r: which grounds sound as what
const TREAD = {
  'bamboo floor': { on: ['wood'], as: 'bamboo' },
  'old planks': { on: ['wood'], as: 'plank' },
  'wet rock': { on: [KIND.slab, 'rock', 'water'], as: 'wet' },
};
const TALK = /^(crowd|talk|laugh|shout|vendor)/;
function famous(ear, now) {
  const talk = hush;
  hall.look(ear, standing.get('khantoke'), clock.time(), E.hour);
  ({ hush } = hall);
  given = [];
  court = 0;
  inns = [];
  players = [];
  wild = false;
  tread = null;
  softly = undefined;
  const all = new Set();
  const source = (id, i, q, x, y, z) => {
    if (id === 'khantoke' && q.kind === 'northern band') return; // it plays to the dances: js/sound/hall.js
    const r = q.r || 40,
      d = hypot(x - ear.x, z - ear.z);
    if (q.kind === 'beach bar' && d < 95) inns.push({ id: `${id},${i}`, d, at: { x, y, z } });
    if (q.kind === 'street music' && d < 62) players.push({ id: `${id},${i}`, d, at: { x, y, z }, n: q.n ?? 1 });
    if (q.kind === 'wild' && d < r) wild = true;
    if (d < r && q.kind === 'soft masts') softly = { late: 1 / 3, gain: 0.4 };
    if (d < r) tread = TREAD[q.kind] ?? tread;
    if (q.kind === 'still') court = max(court, 1 - ss(0.6 * r, 1.2 * r, d));
    if (d > r * 3) return;
    // koels and mynas do not live on the high mountains
    const kind = q.kind === 'birds' && (y > 1500 || wild) ? 'mountain birds' : q.kind;
    sounds(kind, r, q.every, desk.meta).forEach((s, j) => {
      const gain =
          s.gain *
          (q.gain ?? 1) *
          s.when(E.hour, now.wet) *
          (id === 'maeklong' ? railmarket.level : 1) *
          (TALK.test(s.name) ? talk : 1) *
          // (birds sit still in the rain)
          (s.name.startsWith('bird') || s.name.startsWith('cicada')
            ? (1 - 0.5 * (now.mist ?? 0)) * (1 - ss(0.08, 0.55, now.rain))
            : 1),
        feet = FEET[q.kind],
        // (the people begin to count anew every 5000 seconds)
        key = `${id},${i},${j}${feet ? ',' + floor(clock.time() / 5000) : ''}`,
        at = { x, y, z, reach: r * 2.5, gain, ...(s.ref && { ref: s.ref }) };
      if (s.every) {
        if (gain > 0.02) given.push({ name: s.name, every: s.every, key, ...at });
      } else if (gain > 0.02 && d < r * 2.6) {
        all.add(key);
        if (s.name === 'band.north') hush = min(hush, 0.72 + 0.28 * ss(14, 24, d));
        const l = steady.get(key);
        if (l) l.set(at);
        else
          steady.set(
            key,
            loop(s.name, {
              ...at,
              k: i,
              rise: 1.5,
              time: s.name.startsWith('band') ? clock.time : feet ? () => feet(clock.time()) : undefined,
            }),
          );
      }
    });
  };
  let cloth = null; // of a shadow theatre near here
  for (const [id, p] of standing) {
    // what goes about while it sounds, a procession: P.moving = [{ kind, r, gain, at: (time) => [[x, z], ...] }], as many voices as places
    if (p.at)
      p.moving?.forEach((q, j) =>
        q.at(clock.time()).forEach(([a, b], k) => {
          const [x, z] = p.toScene(a, b);
          source(id, 1000 + 10 * j + k, q, x, p.y0 + p.ground(a, b) + 1, z);
        }),
      );
    const rows = p.rows?.sounds;
    if (!rows?.length || !p.at) continue; // it may still be coming up
    const play = rows.find((q) => q.kind === 'shadow play');
    if (play) {
      const [x, z] = p.toScene(play.x, play.z),
        [a, b] = p.toScene(play.x + 1, play.z),
        [c, e] = p.toScene(play.x, play.z + 1);
      cloth = { x, z, y: p.y0 + play.y, ax: a - x, az: b - z, fx: c - x, fz: e - z };
    }
    rows.forEach((q, i) => source(id, i, q, p.toScene(q.x, q.z)[0], p.y0 + (q.y || 0), p.toScene(q.x, q.z)[1]));
  }
  buskers.look(ear, players, clock.time(), E.hour);
  shadow.look(ear, cloth, clock.time(), E.hour);
  hush = min(hush, buskers.hush, shadow.hush);
  beach.soft = buskers.soft;
  const day = clock.date().weekday,
    [CE, CN] = toCountry(ear.x, ear.z);
  MARKS.forEach(([kind, e, n, r, o], i) => {
    if (abs(e - CE) > r * 3 || abs(n - CN) > r * 3 || (o.days && !o.days.includes(day))) return;
    const [x, z] = toScene(e, n);
    source('mark', i, { kind, r, gain: o.gain, every: o.every }, x, land.at(x, z) + (o.h ?? 1.5), z);
  });
  for (const [k, l] of steady)
    if (!all.has(k)) {
      l.stop(1.5);
      steady.delete(k);
    }
  // where the place itself chants or trades, the country round it need not
  if (world) for (const l of steady.values()) if (l.name === 'temple.chant') delete world.calls['temple.chant'];
}
function struck(ear, under) {
  const t = clock.time(),
    from = struckTo;
  struckTo = t;
  if (abs(t - from) > 3 || under) return;
  stands.call(from, t);
  crowd.call(from, t, !!game.story?.run?.ui?.line);
  soles(ear);
  school();
  brooms();
  hooves.step(ear, mods?.animals?.ponies?.());
  for (const q of given)
    for (const n of strikes(word(q.key), q.every, from, t)) {
      if ((n * 0.618) % 1 > waking.open) continue;
      // whoever calls sits now here, now there; a bell stays where it hangs
      const free = q.name.startsWith('bird') ? q.reach * 0.12 : 0;
      desk.shot(q.name, {
        x: q.x + (((n * 0.618) % 1) - 0.5) * 2 * free,
        y: q.y,
        z: q.z + (((n * 0.414) % 1) - 0.5) * 2 * free,
        reach: q.reach,
        ref: q.ref,
        gain: q.gain * (0.7 + 0.3 * ((n * 0.732) % 1)),
        k: q.name.startsWith('temple') ? word(q.key) % 5 : n,
      });
      probe.calls++;
    }
}
const words = new Map(),
  word = (s) => {
    let n = words.get(s);
    if (n === undefined) words.set(s, (n = [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991));
    return n;
  };
/** water on all sides within 150 m: a village on stilts, a boat, the end of a long pier */
const afloat = () => !!shore && (world?.near?.water ?? 0) > 0.85;
// Each wave where the sand is nearest, one after the other, as slowly as the wind lets them. A beach is a line, not a point: twice as far away
// it is only 3 dB softer, and a wave does not break everywhere at once.
function surf(ear) {
  if (!shore || !world || world.up > 120) return;
  if (afloat()) return; // nothing to break on: it laps under the boards
  // the south-west monsoon throws itself on the Andaman side from May to October
  const swell =
      world.wind +
      (world.region === 'south' && toCountry(ear.x, ear.z)[0] < -150000 && world.month > 4 && world.month < 11 ? 0.25 : 0),
    [n] = clock.turn(6.5 - 1.5 * world.wind);
  if (n === waves) return;
  waves = n;
  const d = hypot(shore[0] - ear.x, shore[1] - ear.z);
  if (d > 300) return;
  const l = max(1, d),
    along = pow(max(1, d / 14), 0.5),
    big = swell > 0.3;
  for (const i of [0, 1]) {
    const a = (((n * 0.618 + i * 0.47) % 1) * 2 - 1) * (i ? 55 : 18),
      x = shore[0] - ((shore[1] - ear.z) / l) * a,
      z = shore[1] + ((shore[0] - ear.x) / l) * a;
    desk.shot(big ? 'sea.wave' : 'sea.ripple', { x, y: 0, z, k: n + i * 2, delay: i * (1.2 + ((n * 0.37) % 1) * 1.6), patience: 3, gain: (i ? 0.6 : 1) * along * (big ? 0.4 + 0.75 * swell : 0.75 + 0.9 * swell) }); // prettier-ignore
  }
}
