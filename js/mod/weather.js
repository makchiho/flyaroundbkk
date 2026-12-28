// Weather: clear, haze, rain, storm, mist, smoke, or live. Drives uWet, uRain and uFlash, which every surface can read, the wind and the rain passes.
//
//   set(kind, seconds)   change the weather; 0 seconds is a cut. Streets stay wet for a while after the rain has gone.
//                        'live' is the weather of the place, the season, the hour and the shared clock (js/sky/climate.js), the same for all
//                        players; any other kind is set by hand and stays with this player
//   now                  what it is like where the eye is: rain, wet, cover, haze, smoke, mist, hill, steam, heat, gust, wind [east, north], ... 0..1
//   force                fields that win over the climate while it is live, for a story or a test: Object.assign(force, { mist: 1 })
//   auto(on)             let it drift by itself: hot and clear, hazy, a shower, a storm, and out again
//   word()               one word for what it is like, for a label
//   strike({ dist, bearing, bolt, hold, soft })   lightning now; metres from the eye, radians clockwise from north; hold freezes the first
//                        flash for so many seconds, for stills
//   onStrike             functions called with (distance in metres, { x, z, bolt, power }) as a stroke lands; thunder is distance / 343 s behind
//   addLights(pos, col, { height, power })   more lamps that should streak on wet ground (the street lamps are found by themselves)
//   lensDrops(0..1)      beads of water on the camera
//   shelter(matrix, middle, half)   no drops fall inside this box: the cabin the player sits in; shelter() to end it
import { G, Q, camera, exposure, hour } from '../engine.js';
import { here } from '../sky/index.js';
import { clearUp, climate } from '../sky/climate.js';
import { clock, dice } from '../play/online/clock.js';
import { blow } from '../shade/wind.js';
import * as drift_ from '../sky/drift.js';
import { O, toCountry } from '../land/frame.js';
import { hooks, later } from '../hooks.js';
import {
  addLights,
  growBolt,
  lookUp,
  shiftRoofs,
  mistPass,
  openRoofMap,
  rainPass,
  setDrip,
  setDrops,
  setGlow,
  setSmall,
  setWind,
  shelter,
  warm,
  wetPass,
} from '../shade/rain.js';
export { addLights, setDrops as lensDrops, shelter };
export const KINDS = ['clear', 'haze', 'rain', 'storm', 'mist', 'smoke', 'live'];
const STATE = {
  clear: { wet: 0, rain: 0, cover: 0, haze: 0 },
  haze: { wet: 0, rain: 0, cover: 0.35, haze: 1 },
  rain: { wet: 1, rain: 0.55, cover: 0.85, haze: 0.6 },
  storm: { wet: 1, rain: 1, cover: 1, haze: 0.75 },
  mist: { wet: 0, rain: 0, cover: 0, haze: 0.15, mist: 1 },
  smoke: { wet: 0, rain: 0, cover: 0, haze: 0.9, smoke: 1 },
};
const MORE = ['smoke', 'mist', 'hill', 'steam', 'heat', 'ahead', 'gust', 'sea', 'sheet', 'cu', 'high', 'cirrus']; // 0 unless something says otherwise
for (const k in STATE) for (const m of MORE) STATE[k][m] ??= m === 'gust' ? 0.25 + 0.6 * STATE[k].rain : 0;
export let current = 'clear';
export const now = { ...STATE.clear, wind: [1.1, -0.5], live: false, storms: null, steer: null, sec: 0, glow: 0 }; // cover: how much cloud deck, haze: how thick the air, both 0..1
export const force = {};
let fair = 0;
/** the live weather shown fairer than it is, 0..1: first visits, see js/sky/welcome.js */
export const fairer = (k) => (fair = k);
const pick = () => Object.fromEntries(['wet', 'rain', 'cover', 'haze', ...MORE].map((k) => [k, now[k]]));
/** one word for it: clear, cloudy, haze, smoke, mist, rain or storm */
export const word = () =>
  !now.live
    ? current
    : now.rain > 0.55
      ? 'storm'
      : now.rain > 0.05
        ? 'rain'
        : now.mist > 0.45
          ? 'mist'
          : now.smoke > 0.45
            ? 'smoke'
            : now.haze > 0.55
              ? 'haze'
              : now.cover > 0.55
                ? 'cloudy'
                : 'clear';
export const onStrike = [];
let from = pick(),
  goal = STATE.clear,
  t = 1,
  span = 1;
export function set(kind, seconds = 6) {
  if (kind === 'live') {
    current = kind;
    now.live = true;
    look = 0;
    spot = null;
    cut = !seconds;
    return;
  }
  if (!STATE[kind]) return;
  current = kind;
  now.live = false;
  now.storms = now.steer = null;
  now.glow = 0;
  goal = STATE[kind];
  from = pick();
  span = Math.max(seconds, 0);
  t = span ? 0 : 1;
  if (!span) Object.assign(now, goal);
  storm = 2 + Math.random() * 4;
}
const ease = (x, a, b) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
// ---- the weather of the place ----
let look = 0,
  cut = false,
  spot = null, // where the eye was, country metres
  air = null;
function breathe(dt) {
  const [E, N] = toCountry(camera.position.x, camera.position.z);
  now.sec = clock.time();
  // somewhere else altogether: that place has its own sky and streets
  const come = !spot || Math.hypot(E - spot[0], N - spot[1]) > 3000;
  if (come && spot) cut = true;
  spot = [E, N];
  if ((look -= dt) <= 0 || come || cut) {
    look = 0.5;
    air = climate(E, N, here.day, hour, now.sec);
    if (fair > 0) air = clearUp(air, fair);
    if (cut || come) {
      // whoever arrives finds the streets as wet as the last half hour has left them
      now.wet = force.wet ?? 0;
      if (force.wet === undefined)
        for (let k = 0; k < 6; k++)
          now.wet = Math.max(
            now.wet,
            Math.min(1, 2.2 * climate(E, N, here.day, hour, now.sec - k * 240).rain) * (1 - k / 7) * (1 - fair),
          );
    }
    // after a shower the wet ground steams and rags of cloud rise out of the forest, until the sun has dried it
    air.steam =
      0.9 * ease(now.wet, 0.3, 0.8) * (1 - ease(air.rain, 0.02, 0.12)) * ease(hour, 5.5, 8) * (1 - ease(hour, 18, 19.5));
    Object.assign(air, force);
  }
  const slow = cut ? 1 : 1 - Math.exp(-dt / 4),
    quick = cut ? 1 : 1 - Math.exp(-dt / 1.2);
  for (const k of ['cover', 'haze', ...MORE]) now[k] += (air[k] - now[k]) * slow;
  now.rain += (air.rain - now.rain) * quick;
  if (now.rain < 0.004 && air.rain === 0) now.rain = 0;
  now.storms = air.storms;
  now.steer = air.steer;
  now.wind = air.wind;
  // a real shower fills the streets in half a minute; the sun dries them in a few minutes, the night takes its time
  if (now.rain > 0.03) now.wet = Math.min(1, now.wet + (dt * (0.15 + now.rain)) / 22);
  else if (air.wet === undefined) now.wet = Math.max(0, now.wet - dt / (now.heat > 0.2 ? 200 : 480));
  cut = false;
}
function drift(dt) {
  if (now.live) return breathe(dt);
  if (t < 1) t = Math.min(1, t + dt / span);
  // the cloud comes first and leaves last; rain waits for it
  const up = goal.rain > from.rain;
  now.cover = from.cover + (goal.cover - from.cover) * (up ? ease(t, 0, 0.7) : ease(t, 0.25, 1));
  now.haze = from.haze + (goal.haze - from.haze) * ease(t, 0, 1);
  now.rain = from.rain + (goal.rain - from.rain) * (up ? ease(t, 0.3, 1) : ease(t, 0, 0.6));
  for (const k of MORE) now[k] = from[k] + (goal[k] - from[k]) * ease(t, 0, 1);
  const w = 1.1 + 2.6 * now.rain;
  now.wind = [w, -0.45 * w];
  // streets soak in a dozen seconds of real rain, and take a minute and a half to dry
  if (now.rain > 0.03) now.wet = Math.min(1, now.wet + (dt * (0.3 + now.rain)) / Math.max(3, Math.min(span, 14)));
  else if (!goal.wet && span) now.wet = Math.max(0, now.wet - dt / Math.max(90, span * 4));
}

// ---- the day's own weather ----
const NEXT = {
  clear: [
    ['haze', 0.5],
    ['rain', 1],
  ],
  haze: [
    ['clear', 0.45],
    ['rain', 0.8],
    ['storm', 1],
  ],
  rain: [
    ['storm', 0.3],
    ['clear', 0.8],
    ['haze', 1],
  ],
  storm: [
    ['rain', 0.5],
    ['clear', 1],
  ],
};
const STAY = { clear: [160, 360], haze: [90, 200], rain: [60, 150], storm: [70, 140] };
let wander = -1;
export function auto(on = true) {
  wander = on ? 8 + Math.random() * 20 : -1;
}
function roam(dt) {
  if (wander < 0 || (wander -= dt) > 0) return;
  const r = Math.random(),
    k = NEXT[current].find((q) => r <= q[1])[0],
    s = 18 + Math.random() * 22,
    [a, b] = STAY[k];
  set(k, s);
  wander = s + a + Math.random() * (b - a);
}

// ---- lightning ----
let storm = 3,
  since = 99,
  beats = [],
  power = 0;
export function strike({ dist, bearing, bolt = Math.random() < 0.62, hold = 0, soft = 1, top = 1250, high = 900 } = {}) {
  const e = camera.position,
    m = camera.matrixWorld.elements,
    look = Math.atan2(-m[8], m[10]); // most strokes fall somewhere ahead, where they can be seen
  dist ??= 1400 + Math.random() ** 1.6 * 6500;
  bearing ??= look + (Math.random() < 0.75 ? (Math.random() - 0.5) * 1.1 : Math.random() * 6.283);
  const x = e.x + Math.sin(bearing) * dist,
    z = e.z - Math.cos(bearing) * dist;
  G.uStrike.value.set(x - e.x, Math.max(high - e.y, 300), z - e.z).normalize();
  if (bolt) growBolt(x, z, top);
  power = Math.min(1, 0.3 + 1500 / dist) * (bolt ? 1 : 0.75) * soft;
  wide = Math.min(1, 9000 / dist);
  // one to three return strokes down the same channel, then the glow dies away
  beats = [{ at: 0, a: 1 }];
  let at = 0;
  for (let i = Math.random() < 0.75 ? 1 + ((Math.random() * 2.4) | 0) : 0; i > 0; i--)
    beats.push({ at: (at += 0.07 + Math.random() * 0.16), a: 0.45 + Math.random() * 0.55 });
  since = -hold;
  shown = bolt;
  for (const f of onStrike) f(dist, { x, z, bolt, power });
}
let shown = false,
  wide = 1; // how much of the sky a flash fills: all of it from near by, one far cloud from sixty kilometres
// The storms of the live weather throw their lightning by the shared clock: everybody sees the same stroke at the same moment
const SLOT = 3; // seconds
let slot = -1;
function theirs() {
  const n = Math.floor(now.sec / SLOT);
  if (n === slot) return;
  slot = n;
  let best = null;
  for (const q of now.storms) {
    if (q.bolts * (SLOT / 60) < dice(41, ...q.k, n)) continue;
    // one flash at a time: the nearest storm is seen first
    if (!best) best = q;
  }
  if (!best) return;
  const a = dice(42, ...best.k, n) * 6.283,
    r = best.r * 0.9 * Math.sqrt(dice(43, ...best.k, n)),
    E = best.E + Math.cos(a) * r - here.E,
    N = best.N + Math.sin(a) * r - here.N,
    dist = Math.max(250, Math.hypot(E, N)),
    ground = dice(44, ...best.k, n) < 0.45 && dist < 24000;
  strike({
    dist,
    bearing: Math.atan2(E, N),
    bolt: ground,
    soft: dist < 9000 ? 1 : Math.max(0.12, 9000 / dist) * (ground ? 1 : 0.8),
    top: Math.max(1250, here.floor + 1100),
    high: dist < 9000 ? 900 : Math.min(900 + (dist - 9000) * 0.35, best.top * 0.55),
  });
}
function lightning(dt) {
  if (now.live && now.storms && !frozen) theirs();
  if (current === 'storm' && now.rain > 0.6 && !frozen && (storm -= dt) <= 0) {
    storm = -Math.log(1 - Math.random() * 0.96) * 6.5 + 1.2;
    strike();
  }
  // plain rain after dark: now and then a sheet of lightning far beyond the town lights the clouds from within, too far to hear well
  if (current === 'rain' && now.rain > 0.4 && G.uNight.value > 0.5 && !frozen && (storm -= dt) <= 0) {
    storm = 18 + Math.random() * 34;
    strike({ dist: 9000 + Math.random() * 7000, bolt: false, soft: 0.45 });
  }
  since += dt;
  let f = 0;
  if (since < 2.5)
    for (const b of beats) {
      const s = Math.max(since, 0) - b.at;
      if (s >= 0) f = Math.max(f, b.a * (Math.exp(-s / 0.055) + 0.16 * Math.exp(-s / 0.24)));
    }
  // far lightning lights its own cloud and little else
  G.uFlash.value = f < 0.004 ? 0 : Math.min(1, f * power * wide);
  now.glow = f < 0.004 ? 0 : Math.min(1, f * (0.35 + 0.65 * power));
  now.wide = wide;
  // on a dark coast the film is exposed for far longer than in town, and the halo of a stroke would burn out into a lantern
  const thin = Math.min(1, 1.4 / exposure);
  setGlow(shown ? Math.min(1, f * 1.4) * thin ** 2 : 0, thin ** 1.4);
}

let frozen = false;
export function init({ still }) {
  frozen = still;
  const q = new URLSearchParams(location.search),
    k = q.get('w');
  setSmall(Q.near < 2000 && !q.has('lite'));
  openRoofMap();
  hooks.under.push(lookUp); // after the shadows
  hooks.shift.push(shiftRoofs);
  hooks.pass.lit.push(wetPass);
  hooks.pass.fogged.push(mistPass);
  hooks.pass.resolved.push(rainPass);
  if (!still) warm(later);
  drift_.init();
  if (k === 'auto') auto();
  else if (KINDS.includes(k)) set(k, 0);
}
let gust = 0,
  drip = 0;
export function update(dt, eye = camera.position) {
  roam(dt);
  drift(dt);
  gust += dt;
  // one wind for all (js/shade/wind.js); rain leans with it, and swings
  const [we, wn] = now.wind;
  blow(we, -wn, now.gust, dt, O);
  const w = Math.min(1, 5.5 / Math.max(Math.hypot(we, wn), 0.1)); // any harder and it would lie flat
  setWind(
    we * w * (1 + 0.35 * Math.sin(gust * 0.31) + 0.2 * Math.sin(gust * 0.83)),
    -wn * w * (1 + 0.5 * Math.sin(gust * 0.23 + 1)),
    dt,
  );
  // what has gathered on roofs and leaves runs off for another minute
  drip = Math.max(Math.min(1, now.rain * 1.6), drip - dt / 70);
  setDrip(now.wet > 0.05 ? drip : 0);
  G.uWet.value = now.wet;
  G.uRain.value = now.rain;
  lightning(dt);
  drift_.step(dt, eye);
}
