// The light of the whole scene: where the sun and the moon stand, the painted sky, the haze and the shafts of light in it, and how
// long the film is exposed. js/engine.js runs it (initSky, initShafts, skyStep) and passes its exports on, so E.sky, E.AIR, E.hour, E.exposure
// and E.setHour go on working. Nothing here may touch the engine before initSky is called: the two import each other.
//
//   here            where and when the light is worked out for: E, N (country metres), lat, lon, day, town (0 dark hills .. 1 Bangkok), floor (the
//                   low ground round about), ground (under the eye), sun, moon, full
//   setDay(day)     another date (days since 2000, js/sky/almanac.js); setHour(hour) another time of day
//   AIR.uEdge       from how many metres on, and over how many, the view closes in: where the streamed land ends
import * as THREE from 'three';
import { CITY } from '../city.js';
import { LATITUDE, LONGITUDE, SUN } from '../place.js';
import * as X from '../shade/sky.js';
import { hooks } from '../hooks.js';
import { calm as quiet, opening } from '../shade/opening.js';
import { G, Q, camera, renderer, post, pass, rt, forget } from '../engine.js';
import { O, toCountry } from '../land/frame.js';
import { land } from '../land/index.js';
import { dayOf, heavens } from './almanac.js';
import { lonLat, towns, townLight } from './climate.js';
import { clock } from '../play/online/clock.js';
import { initStars } from './stars.js';
import { initMist, mist, stepMist } from './mist.js';
import * as beams from './beam.js';
import { amid } from '../th/lamplight.js';
import * as damp from './damp.js';
const { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;
const v = (x) => ({ value: x }),
  list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const THAI = CITY.id === 'bangkok';
// The day the city shows unless the game says otherwise: a clear one towards the end of the cool season, with a young moon in the evening
export const HOUSE_DAY = dayOf(2021, 2, 17);
export const here = {
  E: 0,
  N: 0,
  lat: LATITUDE,
  lon: LONGITUDE,
  day: HOUSE_DAY,
  town: 1,
  floor: 0,
  relief: 0, // how high the hills round about rise over it
  hills: 0, // and the highest within 38 km: a range seen from the plain wears its cloud too
  coast: 0, // share of water round about
  ground: 0,
  high: 0, // the eye over the sea
  sun: [0, 1, 0],
  moon: [-0.62, 0.36, -0.62],
  full: 0.5,
  turn: null, // from the globe of stars to the scene, see skyTurn()
  dark: 0, // how black the night is: 1 far from towns without a moon
  owl: 0, // how wide the eye is open: 1 on a night far from every lamp, about half of it under a full moon
  lid: 0, // the same where cloud hides the stars
};

// ---- the painted sky ----
// A panorama painted off to the side: a small one at once when the hour jumps, then a sharp one a strip at a time.
// Two sharp ones take turns and dissolve into each other, so weather rolls in without a jump. Between repaints the haze
// pass slides the picture along with the wind, so a repaint every quarter of a minute is enough for clouds to change shape.
// While the clock runs or the weather turns quickly the light never rests, so three smaller pictures follow one another,
// each fading in while the next is painted.
let skyLo,
  skyMid = [],
  skyHi = [],
  book = skyHi, // the set being painted
  skyMat,
  farMat, // the far towers, which are drawn first: a program of their own, both compile in half the time
  front = null, // what is on show, and what it is dissolving from
  prev = null,
  mixT = 1,
  mixLen = 0.6,
  strip = -1, // next strip to paint, or -1 when resting
  strips = 40,
  stale = false, // the light has changed since the last repaint began
  turning = 0, // seconds for which the light still counts as on the move
  calm = 0, // seconds since the weather last moved
  rest = 0;
const WIND = [0.0065, 0.0025], // km a second, east and south: how the low clouds drift
  blown = [0, 0]; // and how far they have come, km
// far towers: compass bearing, km away, radius, height of the top, anvil, wind lean
const TOWERS = [
  [236, 58, 6.4, 15.6, 1, 1.5],
  [280, 72, 6.8, 11.8, 0, 1.2],
  [318, 60, 5.4, 10.6, 0, 1.2],
  [6, 68, 7.4, 15.8, 0.8, 1.8],
  [82, 62, 6.8, 16.2, 1, 2],
  [142, 56, 5.6, 10.4, 0, 1],
  [186, 80, 8, 14.8, 0.5, 1.6],
].sort((a, b) => a[1] - b[1]);
const sky = {
  uSun: v(new V3(0, 1, 0)),
  uMoon: v(new V3(-0.62, 0.36, -0.62).normalize()),
  uNight: null, // G.uNight, see initSky
  uTime: v(0),
  uHaze: v(2.1),
  uCl: v(new V4(0.4, 0, 0, 0.5)),
  uDk: v(new V4()),
  uAmb: v(new V3()),
  uOver: v(new V3()),
  uCity: v(new V3()),
  uAirR: v(new V3()),
  uSlit: v(new V3()),
  uWarm: v(0),
  uNoon: v(0),
  uEx: v(1),
  uTwA: v(list(7, () => new V4())), // filled in raise()
  uTwB: v(list(7, () => new V4())),
  uDeck: v(list(3, () => new V4())),
  uDome: v(list(5, () => new V4(1, 0, 0, 1))),
  uEye: v(0),
  uLie: v(new V4(0.95, 0, 0.62, 0)),
  uDark: v(new V3()),
  uRim: v(new V3()), // the last glimmer all round the horizon where no lamp is
  uBlue: v(new V3()),
  uGal: v(new THREE.Matrix3()),
  uMilky: v(0),
  uMoonlit: v(1),
  uNoon0: v(1),
  uBrown: v(0),
  uAt: v(new V2()),
  uTexel: v(new V2()),
  tNoise: null, // G.tNoise
  tVol: v(null),
};
// haze and glare, read by the haze pass
const AIR = {
  uHz: v(1e-4), // haze per metre near the ground, all told, for anything drawn after the haze that must dim itself
  uHaz: v(new V4(1e-4, 5e-5, 0, 1.2)),
  uHzC: v(new V3(0.75, 1, 1.4)),
  uNear: v(new V3()),
  uTown: v(new V3()),
  uStreets: v(1.2), // how strongly the light of the streets shows in the haze, and the extra damp that hangs over them in rain, per metre
  uDamp: v(0),
  uDisc: v(new V3()),
  uGlare: v(new V4(0, 0, 0, 2)),
  uBolt: v(new V4(0, 0.2, -1, 0)),
  uWide: v(1), // how much of the sky a flash of lightning fills
  uLay: v(90),
  uMix: v(1),
  tSkyP: v(null),
  tShaft: v(null),
  uSPx: v(new V2(1, 1)),
  uDrift: v(new V4()), // how far the clouds have blown, and the eye has flown, since each picture was painted
  uEdge: v(new V2(7000, 15000)), // the bare plain beyond the last houses closes in from here on, over so many metres
  uFloor: v(0), // the low ground round about: haze and fog lie on it
  uDay: sky.uSun, // where the sun really is; G.uSun is the moon after dark
  uMoonC: v(new V3()), // the moon through the air
  uShaft: v(list(3, () => new V4(0, 0, 1, 0))), // rain falling from storms near by: x, z from the eye, radius, extinction per metre
  uShaftC: v(new V3()),
  uBase: v(900), // the height the rain falls from
  uBow: v(0),
  uShim: v(0), // hot air over the ground
  uSteam: v(0), // steam over wet asphalt in the sun
  uGround: v(0),
  ...damp.uniforms, // pockets of damp air: damp.js
  ...beams.uniforms, // a sunbeam through a row of doorways: beam.js
  tMist: v(null), // mist.js
  uMisty: v(0),
  uPole: v(new V3(0, 0.2, -1)), // the pole of the sky
};
function volume(n) {
  const t = new THREE.WebGL3DRenderTarget(n, n, n, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  for (const k of ['wrapS', 'wrapT', 'wrapR']) t.texture[k] = THREE.RepeatWrapping;
  t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; // three.js forgets those given above
  const m = post(X.VOL_FS, { uZ: v(0) });
  for (let i = 0; i < n; i++) {
    m.uniforms.uZ.value = (i + 0.5) / n;
    pass(m, t, i);
  }
  m.dispose();
  return t.texture;
}
export function initSky(small) {
  sky.uNight = G.uNight;
  sky.tNoise = G.tNoise;
  const o = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping },
    phone = !Q.mirror; // set so by main.js
  sky.tVol.value = volume(small || phone ? 64 : 128);
  // the painter works from a copy, so that light changing half way through a repaint leaves no seams
  const u = {},
    copy = (q) => (q?.isTexture ? q : Array.isArray(q) ? q.map(copy) : (q?.clone?.() ?? q ?? 0));
  for (const k in sky) u[k] = { value: copy(sky[k].value) };
  u.uPart = v(new V4());
  u.tFar = v(null);
  skyMat = post(X.SKY_FS, u);
  skyMat.name = 'sky';
  farMat = post(X.FAR_FS, u);
  farMat.name = 'far towers';
  skyLo = small ? rt(2048, 512, o) : rt(1024, 192, o);
  if (!small) {
    skyMid = [0, 1, 2].map(() => (phone ? rt(1024, 192, o) : rt(2048, 384, o)));
    skyHi = [0, 1].map(() => (phone ? rt(3072, 448, o) : rt(6144, 768, o)));
  }
}
// The sky is painted as soon as the light is set, and its program is a big one: wait for it without holding up the graphics card
export async function skyReady() {
  // read late, so that the weather may itself lean on the engine
  here.weather = weather = await import('../mod/weather.js').then((m) => m.now).catch(() => null);
  await Promise.all([pass.ready(farMat, skyLo), pass.ready(skyMat, skyLo)]);
}
const show = (t, seconds) => {
  prev = seconds ? front : t;
  front = t;
  mixT = seconds ? 0 : 1;
  mixLen = seconds;
  G.tSky.value = t.texture;
  AIR.tSkyP.value = (prev || t).texture;
};
// the storms, the pieces of rain cloud they carry and the towns beyond the horizon, as they lie round the eye at this moment
const seen = (q) => q.r + 800 < q.dist; // from nearer by it is a ceiling, not a tower
function raise() {
  const A = sky.uTwA.value,
    B = sky.uTwB.value;
  if (!weather?.storms)
    TOWERS.forEach(([a, d, r, h, an, w], i) => {
      A[i].set(Math.sin(a / 57.2958) * d, -Math.cos(a / 57.2958) * d, r, h);
      B[i].set(an, 1.7 * i + 0.6, 1, w);
    });
  else {
    const big = weather.storms
      .filter((q) => seen(q) && q.grown > 0.02)
      .sort((p, q) => (q.top * q.grown) / q.dist - (p.top * p.grown) / p.dist)
      .slice(0, 7)
      .sort((p, q) => p.dist - q.dist);
    for (let i = 0; i < 7; i++) {
      const q = big[i];
      if (!q) {
        B[i].z = 0;
        A[i].set(0, 0, 1, 2);
        continue;
      }
      A[i].set((q.E - here.E) / 1000, (here.N - q.N) / 1000, (q.r / 1000) * 0.92, q.top / 1000);
      B[i].set(
        q.anvil,
        q.id * 23,
        ss(0.02, 0.3, q.grown) * ss(q.r + 800, q.r + 3200, q.dist) * ss(90000, 72000, q.dist),
        q.lean[0],
      );
    }
  }
  sky.uDeck.value.forEach((d, i) => {
    const q = weather?.storms?.[i];
    if (q) d.set((q.E - here.E) / 1000, (here.N - q.N) / 1000, q.r / 1000, ss(0.25, 0.8, q.grown) * ss(45000, 32000, q.dist));
    else d.w = 0;
  });
  const far = THAI ? towns(here.E, here.N, 8).filter((t) => t.d > t.own * 1.2 + 7000) : [];
  sky.uDome.value.forEach((d, i) => {
    const t = far[i];
    if (!t) return d.set(1, 0, 0, 1);
    const half = Math.atan((t.own + 5000) / t.d) + 0.1;
    d.set((t.E - here.E) / t.d, (here.N - t.N) / t.d, 0.115 * Math.min(1, t.glow ** 0.8), 1 / half ** 2);
  });
}
function freeze() {
  sky.uTime.value = drift % 5000;
  sky.uAt.value.set(here.E / 1000 + blown[0], -here.N / 1000 + blown[1]);
  raise();
  for (const k in sky) {
    const a = skyMat.uniforms[k],
      b = sky[k].value;
    if (Array.isArray(b)) b.forEach((q, i) => a.value[i].copy(q));
    else if (b?.copy && !b.isTexture) a.value.copy(b);
    else a.value = b;
  }
}
const slips = new Map(); // by height of the panorama: where the towers of one strip are drawn
function far(t) {
  const u = skyMat.uniforms,
    x = t.scissorTest ? t.scissor.x : 0,
    w = t.scissorTest ? t.scissor.z : t.width,
    // under a closed deck nobody sees them
    some = u.uCl.value.z >= 0.01 && u.uDk.value.x < 0.95 && u.uTwB.value.some((b) => b.z >= 0.01);
  u.uPart.value.set(x / t.width, w / t.width, x, some ? 1 : 0);
  if (!some) return;
  let slip = slips.get(t.height);
  if (slip?.width !== w) {
    slip?.dispose();
    slips.set(t.height, (slip = rt(w, t.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })));
  }
  u.tFar.value = null; // not read while it is being drawn
  pass(farMat, slip);
  u.tFar.value = slip.texture;
}
function paint(t) {
  skyMat.uniforms.uTexel.value.set(6.2832 / t.width, 0.62 / t.height);
  t.at = skyMat.uniforms.uAt.value.clone();
  t.from = new V2(here.E / 1000, -here.N / 1000);
  t.high = skyMat.uniforms.uEye.value;
  far(t);
  pass(skyMat, t);
}
function begin(set, n) {
  freeze();
  book = set;
  strip = 0;
  strips = n;
  stale = false;
  rest = 15;
}
// the light has jumped: show a rough sky now, then sharpen it
export function skyDirty() {
  begin(skyHi, 40);
  paint(skyLo);
  show(skyLo, 0);
  turning = 0;
  forget(); // and the antialiasing should forget the old one
}
function paintStrip(dt) {
  const t = book.find((q) => q !== front && q !== prev),
    w = Math.ceil(t.width / strips),
    last = strip === strips - 1,
    a = renderer.autoClear;
  t.scissorTest = true;
  t.scissor.set(strip * w, 0, w, t.height);
  t.texture.generateMipmaps = last;
  renderer.autoClear = false;
  paint(t);
  renderer.autoClear = a;
  strip++;
  if (!last) return;
  strip = -1;
  t.scissorTest = false;
  show(
    t,
    !dt
      ? 0
      : book === skyMid
        ? strips * dt
        : front === skyLo
          ? 0.35
          : strips < 150
            ? Math.max(0.6, 0.5 * strips * Math.min(dt, 0.1))
            : 3,
  ); // where painting takes long, so does the change
}
// once a frame: follow the weather, drift the clouds, light the lightning
const wx = {
  cover: 0,
  haze: 0,
  rain: 0,
  smoke: 0,
  mist: 0,
  hill: 0,
  sheet: 0,
  cu: 0,
  high: 0,
  cirrus: 0,
  heat: 0,
  sunk: 0,
  sea: 0,
}; // the weather the light was last worked out for
const painted = {}; // and the one the sky was last painted for
let weather = null,
  flashWas = 0,
  drift = 0;
// Where there is no lamp the eye opens until it finds its way: one's own figure, the ground up to fifteen metres, where the road goes. That is
// given to the light of the sky and not to the exposure, so lamps and headlights stay what they are, and it needs no meter. Goal: a mean of 35 to
// 45 of 255 in the lower half of the picture (wet asphalt swallows twice as much). js/mod/lens.js takes contrast and colour out of it
const OWL = [0.012, 0.0155, 0.027];
const ambient = new V3();
// how far the clouds have moved against the eye since a picture was painted, km
const slid = (t) => [blown[0] + here.E / 1000 - t.at.x, blown[1] - here.N / 1000 - t.at.y];
// Where the eye is now. A look at the land round about every so often tells how low the valley lies and how high the hills stand
const last = { E: 1e9, N: 0, look: 0, town: 1, lat: 99, lon: 0 };
const RING = list(28, (i) => [Math.sin(i * 2.4) * 900 * 1.105 ** i, Math.cos(i * 2.4) * 900 * 1.105 ** i]); // out to 13 km
const FAR = list(44, (i) => [Math.sin(i * 2.4) * 5000 * 1.0475 ** i, Math.cos(i * 2.4) * 5000 * 1.0475 ** i]); // 5 to 37 km
function whereabouts(dt) {
  const { x, y, z } = camera.position;
  [here.E, here.N] = toCountry(x, z);
  const far = Math.hypot(here.E - last.E, here.N - last.N),
    leap = far > 3000 || !dt;
  here.ground = land.at(x, z);
  here.high = y;
  if ((last.look -= dt) <= 0 || leap) {
    last.look = 2;
    const H = RING.map(([a, b]) => land.at(x + a, z + b)).sort((a, b) => a - b),
      floor = Math.max(0, Math.min(H[4], here.ground)),
      relief = Math.max(0, H[26] - floor),
      k = leap ? 1 : 0.12;
    here.floor += (floor - here.floor) * k;
    here.relief += (relief - here.relief) * k;
    here.hills += (Math.max(H[27], ...FAR.map(([a, b]) => land.at(x + a, z + b))) - floor - here.hills) * k;
    // how much of what lies round about is water: salt haze stands over the sea
    here.coast += (RING.filter(([a, b]) => land.water(x + a, z + b) !== null).length / RING.length - here.coast) * k;
  }
  if (far > 1500) {
    [last.E, last.N] = [here.E, here.N];
    if (THAI) {
      [here.lon, here.lat] = lonLat(here.E, here.N);
      const t = townLight(here.E, here.N);
      last.town = t;
    }
  }
  const t = THAI ? last.town : 1;
  if (Math.abs(t - here.town) > 0.03 || Math.abs(here.lat - last.lat) + Math.abs(here.lon - last.lon) > 0.15) {
    here.town = t;
    last.lat = here.lat;
    last.lon = here.lon;
    return true;
  }
  return false;
}
// How far the clouds have come. When the weather goes by the clock all players share they are where its wind has carried them since
// midnight, so that everybody sees the same ones; the wind itself changes from one day to the next only, see steering() in climate.js
function blow(dt) {
  const [we, ws] = weather?.steer ?? WIND,
    gone = weather?.live ? (((weather.sec + 25200) % 86400) + 86400) % 86400 : drift,
    [x, y] = [we * gone, ws * gone],
    [a, b] = [x - blown[0], y - blown[1]];
  blown[0] = x;
  blown[1] = y;
  if (Math.hypot(a, b) < 0.4 + dt * 0.1) return;
  // other clouds altogether: what has been painted stays where it is, and dissolves into the new ones
  for (const t of new Set([front, prev])) if (t) ((t.at.x += a), (t.at.y += b));
  strip = -1;
  stale = true;
}
export function skyStep(dt) {
  if (follow) keepTime();
  beams.settle();
  const moved = whereabouts(dt);
  drift += dt;
  blow(dt);
  let d = moved ? 0.05 : 0,
    slight = 0;
  if (weather) weather.sunk = Math.round(mist.sunk * 20) / 20;
  if (weather)
    for (const k in wx) {
      d = Math.max(d, Math.abs((weather[k] ?? 0) - (painted[k] ?? 0)));
      slight = Math.max(slight, Math.abs((weather[k] ?? 0) - wx[k]));
    }
  // the light goes over smoothly with the weather, picture by picture; the sky is painted anew when it has moved on a little.
  // (In steps of a fiftieth a cloud coming up made the whole street pulse twice a second)
  if (slight > 0.001 && dt) relight();
  if (d > 0.02 || (d > 0 && !dt)) {
    relight();
    Object.assign(painted, wx);
    if (skyHi.length && dt && d < 0.2) {
      stale = true;
      if (calm < 0.3 && !weather?.live) turning = 0.3;
    } else skyDirty();
    calm = 0;
  }
  calm += dt;
  // The light and the picture of the sky are worked out for one height of the eye (uEye). Without following it the picture could never catch up
  // with an eye that has climbed, and would be painted anew, and the antialiasing begun again, in every frame
  const up = Math.max(0, here.high) / 1000;
  // among lamps the eye closes, in its own time: see owl
  const among = here.owl > 0 || lamplit > 0 ? amid(camera.position.x, camera.position.z) : 0;
  lamplit = dt ? lamplit + (among - lamplit) * (1 - Math.exp(-dt / 2.5)) : among;
  if (Math.abs(up - sky.uEye.value) > (dt ? 0.05 : 0.01) || Math.abs(lamplit - lampWas) > 0.02) relight();
  const flown = front.from.distanceTo(new V2(here.E / 1000, -here.N / 1000)) + Math.abs(up - front.high) * 4;
  if (flown > (dt ? 4 : 0.05) || (stale && !dt)) skyDirty(); // a leap across town, or a still, which wants it all now
  if (mixT < 1) {
    mixT = Math.min(1, mixT + dt / mixLen);
    if (mixT === 1) {
      prev = front;
      AIR.tSkyP.value = front.texture;
    }
  }
  AIR.uMix.value = mixT;
  if (skyHi.length) {
    rest -= dt;
    turning -= dt;
    if (turning > 0) {
      if (strip < 0 || book === skyHi) {
        begin(skyMid, 12);
        stale = true; // to be painted sharp once things settle
      }
    } else if (strip < 0 && mixT === 1 && dt && (stale || flown > 0.6 || rest < 0))
      begin(skyHi, stale ? 60 : flown > 0.6 ? 100 : 150); // quick while the weather turns, at leisure when it is steady
    if (strip >= 0)
      do paintStrip(dt);
      while (!dt && strip >= 0);
  }
  G.uCloud.value.y = blown[0] + O.x / 1000;
  G.uCloud.value.z = blown[1] + O.z / 1000;
  AIR.uDrift.value.set(...slid(prev || front), ...slid(front));
  nearby();
  // lightning: the weather may say where the stroke fell; if not, each flash picks a place somewhere ahead
  const f = weather?.glow || G.uFlash.value,
    B = AIR.uBolt.value,
    at = G.uStrike?.value;
  if (at) {
    // longer than 1 it would be raised to a power of thousands for a far flash, and leave a black disc in the sky
    const y = Math.max(at.y, 0.12),
      l = Math.hypot(at.x, y, at.z);
    B.set(at.x / l, y / l, at.z / l, 0);
  } else if (f > 0.02 && flashWas <= 0.02) {
    const e = camera.matrixWorld.elements,
      a = Math.atan2(-e[8], e[10]) + (Math.random() - 0.5) * 1.5,
      y = 0.1 + Math.random() * 0.22,
      c = Math.sqrt(1 - y * y);
    B.set(Math.sin(a) * c, y, -Math.cos(a) * c, 0);
  }
  flashWas = f;
  B.w = (f * 1.5) / exposure;
  AIR.uWide.value = weather?.wide ?? 1;
  G.uSkyCol.value.copy(ambient);
  if (G.uFlash.value > 0 && !at) G.uSkyCol.value.add(new V3(0.3, 0.35, 0.5).multiplyScalar((f * 0.8) / exposure));
}
export { sky, AIR };
// the same atmosphere on the CPU, for sun colour, sky light and exposure
const BR = [5.802e-3, 13.558e-3, 33.1e-3],
  OZ = [0.65e-3, 1.881e-3, 0.085e-3],
  RG = 6360,
  RT = 6460,
  hz = () => sky.uHaze.value;
const sph = (o, d, r) => {
  const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2],
    c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - r * r,
    h = b * b - c;
  return h < 0 ? -1 : -b + Math.sqrt(h);
};
const ext = (h) =>
  BR.map((b, i) => b * Math.exp(-h / 8) + 4.44e-3 * hz() * Math.exp(-h / 1.2) + OZ[i] * Math.max(0, 1 - Math.abs(h - 25) / 15));
function sunT(p, s) {
  const t = sph(p, s, RT),
    b = p[0] * s[0] + p[1] * s[1] + p[2] * s[2];
  if (b < 0 && p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - b * b < RG * RG) return [0, 0, 0];
  const o = [0, 0, 0],
    dt = t / 16;
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) / 16,
      q = x * x * t,
      e = ext(Math.hypot(p[0] + s[0] * q, p[1] + s[1] * q, p[2] + s[2] * q) - RG);
    for (let k = 0; k < 3; k++) o[k] += e[k] * 2 * x * dt;
  }
  return o.map((q) => Math.exp(-q));
}
function skyRad(d, s) {
  const o = [0, RG + 0.05, 0],
    t = sph(o, d, RT),
    mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2],
    pr = 0.0596831 * (1 + mu * mu),
    g = 0.78,
    g2 = g * g,
    pm = (0.1193662 * ((1 - g2) * (1 + mu * mu))) / ((2 + g2) * (1 + g2 - 2 * g * mu) ** 1.5),
    L = [0, 0, 0],
    T = [1, 1, 1];
  let last = 0;
  for (let i = 0; i < 14; i++) {
    const x = (i + 1) / 14,
      q = x * x * t,
      dt = q - last,
      m = last + dt / 2;
    last = q;
    const p = [d[0] * m, o[1] + d[1] * m, d[2] * m],
      h = Math.hypot(...p) - RG,
      e = ext(h),
      st = sunT(p, s),
      M = 3.996e-3 * hz() * Math.exp(-h / 1.2);
    for (let k = 0; k < 3; k++) {
      const R = BR[k] * Math.exp(-h / 8),
        St = Math.exp(-e[k] * dt),
        ms = Math.max(0, Math.min(1, (s[1] + 0.12) / 0.22)),
        A = [0.01, 0.016, 0.028][k] * ms * ms * (3 - 2 * ms),
        S_ = st[k] * (R * pr + M * pm) + (R + M) * (st[k] * 0.035 + A);
      L[k] += (T[k] * (S_ - S_ * St)) / Math.max(e[k], 1e-6);
      T[k] *= St;
    }
  }
  return L.map((q) => q * 20);
}
export let hour = 17.2,
  exposure = 0.2;
const ss = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix3 = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k);
// Everything that depends on the hour and the weather: sun, sky light, haze, how much of each cloud, exposure.
// where the sun, the moon and the stars stand
function bodies(h) {
  if (THAI) Object.assign(here, heavens(here.lat, here.lon, oddDay ? oddDay(h) : here.day, h));
  else {
    // another city: the sun of a fixed day at its latitude (js/place.js)
    const dec = (SUN.declination * Math.PI) / 180,
      lat = (LATITUDE * Math.PI) / 180,
      H = ((h - SUN.noon) / 12) * Math.PI;
    Object.assign(here, heavens(LATITUDE, LONGITUDE, here.day, h));
    here.sun = [
      -Math.cos(dec) * Math.sin(H),
      Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H),
      Math.sin(lat) * Math.cos(dec) * Math.cos(H) - Math.cos(lat) * Math.sin(dec),
    ];
    here.moon = [-0.655, 0.38, -0.655];
    here.full = 0.8;
  }
}
// How closed the cloud is where the sunbeam that falls on the eye comes through it: a storm in the east leaves the evening sun alone
function beam([x, y, z], sheet) {
  if (!weather?.storms) return sheet;
  let c = sheet;
  const sh = 1 / Math.max(y, 0.07),
    [a, b] = [x * sh, z * sh], // how far the beam goes for each metre it climbs; the same sum as in cloudSh()
    q2 = Math.max(a * a + b * b, 0.01);
  for (const q of weather.storms) {
    if (q.dist > 50000) break;
    const dx = q.E - here.E,
      dz = here.N - q.N,
      t = Math.max(1100, Math.min(9000, (dx * a + dz * b) / q2)),
      d = Math.hypot(dx - a * t, dz - b * t);
    c = Math.max(c, 0.94 * ss(q.r + 900, q.r - 900, d) * ss(0.2, 0.7, q.grown));
  }
  return c;
}
const NOWHERE = new V3(-0.6, 0.4, -0.69); // for a light that is out
const GALAXY = new THREE.Matrix3().set(
  -0.0548756,
  -0.8734371,
  -0.483835,
  0.4941094,
  -0.4448296,
  0.7469822,
  -0.8676661,
  -0.1980764,
  0.4559838,
);
// The light of the clear sky, all of it: by far the longest of these sums, and the same for as long as sun and haze stay as they are
const lastDome = { sun: [9, 9, 9], haze: -1, light: null };
function domeOf(a) {
  const L0 = lastDome;
  if (Math.abs(L0.haze - hz()) < 0.01 && Math.hypot(a[0] - L0.sun[0], a[1] - L0.sun[1], a[2] - L0.sun[2]) < 1e-5) return L0.light;
  const A = [0, 0, 0];
  let W = 0;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const y = (j + 0.5) / 4,
        c = Math.sqrt(1 - y * y),
        p = ((i + j * 0.5) / 7) * 6.2832,
        L = skyRad([Math.sin(p) * c, y, Math.cos(p) * c], a);
      for (let k = 0; k < 3; k++) A[k] += L[k] * y;
      W += y;
    }
  L0.sun = a.slice();
  L0.haze = hz();
  return (L0.light = A.map((q) => (q / W) * 1.12));
}
let lamplit = 0, // how much the lamps of a place take up the eye, and how much of it is in the light now
  lampWas = 0;
function relight() {
  const h = hour;
  if (weather) for (const k in wx) wx[k] = weather[k] ?? 0;
  bodies(h);
  const [sx, sy, sz] = here.sun,
    s = new V3(sx, sy, sz),
    a = here.sun,
    am = sx > 0;
  const nt = 1 - ss(-0.1, 0.045, sy), // night
    day = ss(-0.03, 0.04, sy),
    gold = ss(-0.07, 0.03, sy) * (1 - ss(0.16, 0.42, sy)), // the hour either side of sunrise and sunset
    live = !!weather?.live,
    deck = ss(0.42, 0.85, wx.cover), // a closed ceiling of rain cloud
    sheet = live ? ss(0.42, 0.85, wx.sheet) : deck, // the part of it that is everywhere, not the skirts of a single storm
    shut = live ? beam(a, sheet) : deck, // and how much of it stands before the sun
    storm = ss(0.6, 1, wx.rain),
    // under one storm, from the first cold gust to the end of its rain: darker than any grey day
    squall = deck * (1 - sheet) * ss(0.05, 0.6, Math.max(weather?.ahead ?? 0, wx.rain * 1.3)),
    smog = wx.haze * (1 - deck),
    up2 = Math.exp(-Math.max(here.high - here.floor, 0) / 1300), // from the hills one looks through less of the thick air
    town = here.town,
    moon = ss(-0.01, 0.14, here.moon[1]) * (0.35 + 0.65 * here.full ** 1.5) * nt, // moonlight
    lit_ = ss(0.1, 0.6, town), // how much of the night here is lamplight
    wild = 1 - ss(0.02, 0.7, town),
    dark = (here.dark = wild * (1 - 0.75 * moon * (1 - deck))), // behind a rain deck the moon helps nobody
    owl = (here.owl = nt * wild * (1 - 0.45 * moon * (1 - deck)) * (1 - 0.75 * lamplit));
  lampWas = lamplit;
  here.lid = owl * deck;
  sky.uHaze.value = 1.35 + 0.75 * gold + 0.25 * nt + 4.2 * smog * up2;
  sky.uEye.value = Math.max(0, here.high) / 1000;
  // the light of the sun on the horizon for as long as it goes down: worked out below it, it went out from one picture to the next
  const T = sunT([0, RG + 0.05 + sky.uEye.value, 0], [sx, Math.max(sy, 0.0004), sz]),
    set = ss(-0.012, 0.02, sy); // how much of it is still over the edge of the world
  T[1] = Math.max(T[1], T[0] * 0.34); // the last light is orange rather than red
  T[2] = Math.max(T[2], T[0] * 0.08);
  // smoke takes the blue out first, then the green: a copper sun that can be looked at
  const thick = (wx.smoke * 0.8) / Math.max(sy, 0.22);
  for (let k = 0; k < 3; k++) T[k] *= Math.exp(-thick * [0.16, 0.34, 0.62][k]);

  // clouds
  const aft = ss(10.5, 15, h) * (1 - ss(19, 21, h)),
    dusk = ss(15.2, 17.4, h) * (1 - ss(19.2, 20.6, h)) + ss(4.8, 6, h) * (1 - ss(7.4, 9.2, h));
  if (live)
    // the weather of the place says how much of each; heaps sink back to rags towards evening
    sky.uCl.value.set(
      Math.min(1, Math.max(0, 0.02 + 0.62 * wx.cu + 0.3 * ss(0, 0.6, wx.sheet) - 0.3 * smog)),
      Math.max(0.55 * wx.high, 0.9 * dusk * ss(0.25, 0.7, wx.high), 0.7 * smog * ss(0.6, 1, wx.high)) * (1 - sheet),
      1 - 0.9 * sheet,
      wx.cirrus * (0.7 + 0.3 * dusk),
    );
  else
    sky.uCl.value.set(
      Math.min(1, 0.3 + 0.12 * aft - 0.06 * dusk + 0.4 * ss(0, 0.6, wx.cover) - 0.36 * smog),
      Math.max(0.16, 0.86 * dusk, 0.8 * smog) * (1 - deck),
      (0.12 + 0.88 * aft) * (1 - deck) * (1 - 0.55 * smog),
      0.55 + 0.45 * dusk,
    );
  // the floor of the heaps: a kilometre over the plain, higher over hot high ground, and never below the eye (what drifts lower round the
  // hills is laid in by mist.js)
  const base = 0.95 + 0.00035 * here.floor,
    over_ = Math.max(base - sky.uEye.value, 0.8); // nor nearer than this: from a hill or a drone they would hang huge over the eye
  sky.uLie.value.set(over_, base - over_, Math.max(0.62 + here.floor / 1000 - sky.uEye.value, 0.3), 0);
  AIR.uBase.value = here.floor + 700; // out of the low deck, see uLie.z
  G.uCloud.value.x = 0.7 - 0.3 * sky.uCl.value.x;
  G.uCloud.value.w = Math.max(0.002, (0.74 - 0.34 * gold - 0.3 * smog) * (1 - sheet)) * day;

  // sky light: clear dome, and the grey one under a deck
  let A = domeOf(a);
  const dome = A.slice();
  const up0 = Math.max(sy, 0),
    lumA = A[0] * 0.3 + A[1] * 0.55 + A[2] * 0.15,
    lumS = (T[0] * 0.3 + T[1] * 0.55 + T[2] * 0.15) * 6.4 * up0 * day,
    dim = 0.3 - 0.16 * Math.max(storm, 0.8 * squall), // what a rain deck lets through
    late = ss(-0.2, -0.07, sy) * (1 - ss(-0.03, 0.05, sy)), // after sunset the thin places of the deck still let cold light through
    over = [0.95, 1, 1.05].map(
      (t, k) =>
        t * ((lumS + lumA) * dim * 0.9 + A[k] * 0.12) +
        [0.012, 0.018, 0.031][k] * late * deck +
        // far from every lamp a rainy night is still not black: the road shows, and trees stand against the cloud (see OWL)
        ([0.0105, 0.0135, 0.021][k] * nt * dark + OWL[k] * owl),
    );
  // hail and a deep cloud with a low sun behind it: green before the storm
  sky.uLie.value.w = day * ss(0.5, 0.95, weather?.ahead ?? 0) * (1 - ss(0.45, 0.8, sy));
  // under a low deck the lamps of a small town come back from the cloud right over them, where in clear air they are lost to space
  const lit = town + 0.75 * deck * ss(0.04, 0.3, town) * (1 - town);
  // the town lights the cloud from below: rosy brown, a mean of a million lamps
  const city = mix3([0.058, 0.0405, 0.039], [0.066, 0.0475, 0.0435], deck).map(
    (q) => q * nt * lit * (1 + 1.5 * deck + 0.35 * smog),
  );
  // the blue hour: light that has been scattered many times over still fills the sky when the sun has long left it
  sky.uBlue.value
    .set(0.0085, 0.0185, 0.043)
    .multiplyScalar(ss(-0.27, -0.075, sy) * (1 - ss(-0.045, 0.02, sy)) * (1 - deck) * (1 - 0.4 * smog));
  // white cloud, walls and streets take the blue out of open shade by day
  const Lm = lumA,
    clear = A.map(
      (q, k) =>
        (q + (Lm * [1.0, 1, 0.98][k] - q) * (0.4 - 0.2 * gold) * day) * (1 + 0.12 * day) +
        nt * (1 + 0.45 * dark) * [0.0095, 0.0125, 0.0235][k] +
        4.2 * OWL[k] * owl +
        0.7 * sky.uBlue.value.getComponent(k),
    );
  A = mix3(
    clear,
    over.map((q, k) => q * 0.95 + city[k] * 0.3 + nt * (1 + 3.4 * dark) * [0.004, 0.006, 0.011][k] + 6.5 * OWL[k] * owl),
    deck,
  );
  sky.uAmb.value.set(...dome.map((q, k) => q + nt * [0.002, 0.003, 0.007][k]));
  sky.uOver.value.set(...over);
  sky.uCity.value.set(...city);
  // a black night is nearly grey; the moon paints a dim copy of the day's blue; in a town the lamps keep it a dull blue as before
  sky.uDark.value.set(
    ...mix3([0.0019, 0.003, 0.0058], [0.0028, 0.006, 0.0175], Math.min(1, town * 1.6)).map(
      (q, k) => q + [0.0036, 0.0086, 0.0195][k] * moon * (1 - lit_),
    ),
  );
  // only what lies on the ground gets more light on such a night. The sky overhead stays as black as its stars need it
  sky.uRim.value.set(...[0.0022, 0.003, 0.006].map((q) => q * owl));
  sky.uGal.value
    .set(...here.turn[0], ...here.turn[1], ...here.turn[2])
    .transpose()
    .premultiply(GALAXY); // scene to globe to galaxy
  sky.uMilky.value =
    0.021 *
    ss(-0.12, -0.28, sy) *
    (1 - ss(0.03, 0.5, town)) *
    (1 - 0.92 * Math.min(1, 1.6 * moon)) *
    (1 - 0.85 * smog) *
    (1 - sheet);
  sky.uMoonlit.value = moon;
  sky.uNoon0.value = (1 - deck) * (1 - 0.8 * smog);
  sky.uBrown.value = wx.smoke;
  sky.uAirR.value.set(...over.map((q, k) => q * [0.8, 0.83, 0.87][k] + city[k] * [0.52, 0.7, 0.83][k]));
  // low in the west the deck ends: sun under its edge, and for half an hour after sunset a rosy break
  const rose = late * (1 - 0.6 * storm) * deck * (am ? 0.4 : 1);
  sky.uSlit.value.set(
    ...T.map(
      (q, k) =>
        Math.sqrt(q) * 0.5 * gold * day * deck * (1 - 0.75 * storm) * (live ? 1 - shut * 0.8 : 1) + [0.3, 0.135, 0.1][k] * rose,
    ),
  );
  sky.uNoon.value = ss(0.15, 0.7, sy);
  sky.uWarm.value = gold * day * (1 - deck);
  ambient.set(...A);
  G.uSkyCol.value.copy(ambient);

  // sun, or moon
  G.uNight.value = nt;
  G.uSun.value.copy(s);
  sky.uSun.value.copy(s);
  sky.uMoon.value.fromArray(here.moon);
  const thru = (1 - 0.985 * sheet) * (1 - 0.35 * smog) * (1 - 0.95 * wx.sunk); // the shade of single storms is in cloudSh(), place by place
  G.uSunCol.value.set(...T.map((q, k) => q * (7.2 - [0, 0.5, 1.6][k] * gold) * day * set * thru));
  const M = sunT([0, RG + 0.05, 0], [here.moon[0], Math.max(here.moon[1], 0.0004), here.moon[2]]);
  AIR.uPole.value.set(here.turn[0][2], here.turn[1][2], here.turn[2][2]);
  AIR.uMoonC.value.set(...M.map((q) => Math.max(q, M[0] * 0.3)));
  if (sy < -0.02) {
    G.uSunCol.value
      .set(0.016, 0.022, 0.036)
      .multiplyScalar(ss(-0.04, -0.16, sy) * (1 - deck) * moon * (1.35 + 4.2 * here.full * (1 - lit_)));
    if (sy < -0.05) G.uSun.value.copy(moon > 0.01 ? sky.uMoon.value : NOWHERE);
  }
  const sc = G.uSunCol.value,
    up = Math.max(G.uSun.value.y, 0),
    lamps = lit_;
  G.uHere.value.set(lamps, here.ground, here.floor, wx.heat);
  AIR.uShim.value = wx.heat;
  // half the sky glows and the other half is blue, from an hour before the sun goes down until the afterglow is out
  const gild = (ss(-0.13, -0.03, sy) * (1 - ss(0.12, 0.36, sy)) * (1 - deck)) / (Math.hypot(sx, sz) || 1);
  G.uGild.value.set(sx * gild, sz * gild);
  G.uGndCol.value.set(
    0.26 * (sc.x * up * 0.7 + A[0]) + nt * lamps * 0.028,
    0.235 * (sc.y * up * 0.7 + A[1]) + nt * lamps * 0.018,
    0.19 * (sc.z * up * 0.7 + A[2]) + nt * lamps * 0.011,
  );
  // share of lamps burning indoors: everybody is in at dusk, offices empty towards ten, few are awake after midnight
  const awake =
    h < 5
      ? 0.24 + 0.11 * ss(3.5, 5, h)
      : 0.35 +
        0.57 * (am ? 0 : Math.max(ss(17.2, 18.2, h), ss(0.16, 0.02, sy))) + // one after the other, and early where the sun sets early
        0.13 * ss(18.2, 18.7, h) -
        0.2 * ss(19.8, 21.5, h) -
        0.4 * ss(21.5, 23.2, h) -
        0.21 * ss(23.2, 24, h);
  G.uLitP.value = Math.max(awake, 0.35 + 0.35 * deck * day);
  G.uShops.value.set(...opening(h, nt, G.uLitP.value, quiet(here.E, here.N)));

  // haze: thin and blue at noon, golden and thick when the sun is low, lying on the ground at dawn, a wall in rain
  const dawn = am ? gold : 0,
    wall = wx.rain * deck,
    salt = live ? wx.sea * here.coast * (1 - deck) : 0,
    mid =
      0.8e-4 +
      0.75e-4 * gold +
      0.95e-4 * nt +
      2.6e-4 * wx.haze * (1 - 0.55 * deck) +
      1.7e-4 * smog +
      (1.0e-4 + 2.5e-4 * nt) * wall +
      0.5e-4 * salt,
    low =
      0.35e-4 +
      0.9e-4 * gold +
      2.2e-4 * dawn +
      0.7e-4 * nt +
      1.8e-4 * wx.haze * (1 - 0.45 * deck) +
      0.7e-4 * wall +
      0.7e-4 * salt;
  AIR.uHz.value = mid + low * 0.4;
  AIR.uHaz.value.set(mid, low, wall * 3e-3, 1.1 + 2.2 * wall + 1.2 * dawn);
  AIR.uLay.value = 95 - 35 * dawn + 60 * wall;
  AIR.uHzC.value.set(...mix3(mix3([0.7, 1, 1.42], [0.82, 1, 1.28], gold), [0.96, 1, 1.05], Math.max(deck, smog * 0.8)));
  sky.uDk.value.set(
    sheet,
    storm,
    (mid + low * 0.1) * 1000 * 0.62 * up2,
    Math.max(smog, wx.smoke) * (1 - 0.5 * nt) * (0.35 + 0.65 * up2),
  );
  AIR.uNear.value.set(
    ...mix3(
      dome.map(
        (q, k) =>
          q * (1 - smog) * [0.5, 0.62, 0.78][k] +
          lumA * smog * [0.92, 0.88, 0.8][k] +
          city[k] * [0.55, 0.6, 0.72][k] +
          nt * [0.002, 0.003, 0.006][k],
      ),
      over.map((q, k) => q * [0.35, 0.38, 0.42][k] + city[k] * ([0.5, 0.6, 0.74][k] - 0.16 * nt)),
      deck,
    ),
  );
  AIR.uTown.value.set(...[0.115, 0.066, 0.036].map((q) => q * nt * lamps * (0.55 + 0.6 * wall + 0.6 * smog)));
  AIR.uDamp.value = 4e-4 * wall * nt;
  AIR.uFloor.value = here.floor;
  // rain seen from outside: grey, a little blue, lighter where the sky is
  const grey = lumA * 0.36 + lumS * 0.06;
  AIR.uShaftC.value.set(
    ...[0.86, 0.96, 1.05].map((q, k) => q * grey * (1 - 0.35 * storm) + city[k] * 0.5 + nt * [0.0016, 0.0024, 0.0042][k]),
  );
  // a bow needs a low sun behind the eye and rain in front of it
  AIR.uBow.value = day * ss(0.665, 0.58, sy) * (1 - shut) * (1 - 0.6 * smog);
  // low in the haze the sun must still outshine the sky round it, or it stands there like a stain on the lens
  AIR.uDisc.value.set(
    ...T.map(
      (q, k) =>
        26 * [1, 0.92, 0.8][k] * (1 + [2, 2.5, 3][k] * gold) * Math.max(q, 0.002) ** 0.6 * (1 - shut) * ss(-0.05, -0.012, sy),
    ),
  );
  AIR.uGlare.value.set(0.1 + 0.3 * gold, day * (0.55 + 0.3 * gold) * (1 - shut), (1 - 0.7 * smog) * (1 - sheet), 2.2);

  // exposure: a bright noon, a dusk that is allowed to be dark, and weather that takes light away
  const u = Math.max(up, 0.25),
    seen_ = (1 - shut + 0.002) / (1 - sheet + 0.002), // the share of that sun that gets past the storms
    lum = 0.2126 * (sc.x * u * seen_ + A[0]) + 0.7152 * (sc.y * u * seen_ + A[1]) + 0.0722 * (sc.z * u * seen_ + A[2]);
  exposure = (0.92 + 0.36 * day - 0.17 * gold * day + 0.2 * ss(0.3, 0.75, sy)) / (Math.pow(lum, 0.8) + 0.085);
  exposure =
    Math.min(exposure, 1.55 + nt * (0.55 + 1.1 * dark + 0.7 * moon * (1 - lit_))) *
    (1 - (0.36 + Math.max(0.08 * storm, 0.13 * squall)) * deck * (1 - 0.7 * nt)) *
    (1 - 0.22 * wx.smoke);
  // under rain clouds the eye opens before the lamps do the rest: no dusk is darker than the night that follows it
  const sky_ = 0.2126 * A[0] + 0.7152 * A[1] + 0.0722 * A[2];
  exposure += Math.max(0, Math.min(1.7, 0.088 / Math.max(sky_, 0.001)) - exposure) * deck;
  sky.uEx.value = exposure;
}
// A place may have a date of its own, f(hour) -> day: a temple that is built for the sunrise of one day of the year has it every morning.
// null: the date of everybody else again
let oddDay = null;
export function dateHere(f) {
  if (f === oddDay) return;
  oddDay = f;
  setHour(hour, follow);
}
/** the sun through all doors of a house, asked for before every picture: see beam.js */
export const sunbeam = (o, at, turn, eye) => beams.sunbeam(o, at, turn, eye, sky.uSun.value, exposure);
export function setDay(day) {
  if (day === here.day) return;
  here.day = day;
  setHour(hour);
}
// The hour and the day may be set by hand (setHour, setDay), or go by the clock that all players share
let told = 17.2, // the hour that everybody was last told
  follow = false,
  ahead_ = 0; // hours by which this visitor's day differs from the real one
/** from: the hour it should be now, instead of the real one; the clock runs on from there */
export function followClock(on = true, from = null) {
  follow = on;
  ahead_ = from === null ? 0 : from - clock.hour();
  if (on) keepTime(true);
}
export const following = () => follow;
function keepTime(now) {
  const h = (clock.hour() + ahead_ + 48) % 24;
  if (!now && Math.abs(((h - told + 36) % 24) - 12) < 0.005) {
    // every twenty seconds is often enough for the painted sky and the lists; the light itself goes on in between, or dusk comes in steps
    if (Math.abs(((h - hour + 36) % 24) - 12) > 0.0006) ((hour = h), relight());
    return;
  }
  const { year, month, day } = clock.date();
  here.day = dayOf(year, month, day);
  const was = turning;
  setHour(h, true);
  if (!now) turning = was; // so small a step needs no rough picture first
}
/** the light alone, between two hours that everybody is told: for a sun that moves while one looks on */
export function lightAt(h) {
  hour = h;
  relight();
}
export function setHour(h, byClock) {
  if (byClock !== true) follow = false;
  const step = Math.abs(((h - hour + 36) % 24) - 12);
  hour = told = h;
  relight();
  Object.assign(painted, wx);
  if (renderer) {
    if (front && skyHi.length && step < 2) {
      stale = true;
      turning = 0.3;
    } else skyDirty();
  }
  for (const f of hooks.hour) f(h);
}

// ---- every frame: what stands near the eye and moves against it ----
function nearby() {
  G.uHere.value.y = AIR.uGround.value = here.ground;
  AIR.uSteam.value = (weather?.steam ?? 0) * ss(0.05, 0.3, here.sun[1]) * (1 - wx.rain);
  const cells = G.uCells.value;
  let n = 0;
  if (weather?.storms)
    for (const q of weather.storms) {
      // only what stands on the sunny side, or over the eye, can throw a shadow that matters here
      const x = q.E - here.E,
        z = here.N - q.N;
      if (n > 1 || q.dist > 32000 || (x * here.sun[0] + z * here.sun[2] < -9000 && q.dist > q.r + 6000)) continue;
      cells[n++].set(x + camera.position.x, z + camera.position.z, q.r, 0.94 * ss(0.2, 0.7, q.grown) * ss(32000, 24000, q.dist));
    }
  for (; n < 2; n++) cells[n].w = 0;
  const S = AIR.uShaft.value;
  for (let i = 0; i < 3; i++) {
    const q = weather?.storms?.[i];
    if (!q || q.rain < 0.03) {
      S[i].w = 0;
      continue;
    }
    const dx = q.E - here.E,
      dz = here.N - q.N,
      d = Math.hypot(dx, dz);
    // from within, the curtains of the rain pass take over
    S[i].set(dx, dz, q.r, ((3.2 * q.rain) / q.r) * ss(-900, 700, d - q.r));
  }
}

// ---- shafts of light: a quarter-size pass that asks the shadow maps which parts of the haze are in the sun ----
let shaftM, shaftT;
export function initShafts() {
  const u = { ...AIR, uVol: v(1), tD: v(null), uR: v(new V3()), uU: v(new V3()), uF: v(new V3()), uNF: v(new V2()) };
  for (const k of [
    'tNoise',
    'tS0',
    'tS1',
    'tS2',
    'uSM0',
    'uSM1',
    'uSM2',
    'uCam',
    'uSun',
    'uCloud',
    'uFrame',
    'uTime',
    'uNight',
    'tLoc',
    'uLocA',
    'uLocB',
    'uFine',
  ])
    u[k] = G[k];
  u.uCells = G.uCells;
  shaftM = post(X.SHAFT_FS, u);
  shaftM.name = 'shaft';
  initMist(AIR);
  initStars(AIR, sky);
  hooks.resize.push((W, H, rt) => {
    shaftT?.dispose();
    shaftT = rt(Math.ceil(W / 4), Math.ceil(H / 4), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    AIR.tShaft.value = shaftT.texture;
    AIR.uSPx.value.set(1 / shaftT.width, 1 / shaftT.height);
  });
  hooks.pass.lit.push({
    run(c, src) {
      const e = camera.matrixWorld.elements;
      u.tD.value = c.D;
      u.uNF.value.copy(c.nf);
      u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * camera.aspect);
      u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
      u.uF.value.set(-e[8], -e[9], -e[10]);
      u.uVol.value = AIR.uGlare.value.y > 0.02 ? 1 : 0;
      damp.settle(u.uCam.value, hour, sky.uSun.value.y);
      pass(shaftM, shaftT);
      stepMist(c, u);
      return src;
    },
  });
}
