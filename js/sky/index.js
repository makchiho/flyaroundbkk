// The light of the whole scene: where the sun and the moon stand, the painted sky, the haze and the shafts of light in it, and how
// long the film is exposed. js/engine.js runs it (initSky, initShafts, skyStep) and passes its exports on, so E.sky, E.AIR, E.hour, E.exposure
// and E.setHour go on working. Nothing here may touch the engine before initSky is called: the two import each other.
import * as THREE from 'three';
import { LATITUDE, SUN } from '../place.js';
import * as X from '../shade/sky.js';
import { hooks } from '../hooks.js';
import { G, Q, camera, renderer, post, pass, rt, forget } from '../engine.js';
const { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;
const v = (x) => ({ value: x });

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
const WIND = [0.0065, 0.0025]; // km a second, east and south (the same figures are in SKY_FS)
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
  uTwA: v(TOWERS.map(([a, d, r, h]) => new V4(Math.sin(a / 57.2958) * d, -Math.cos(a / 57.2958) * d, r, h))),
  uTwB: v(TOWERS.map(([, , , , an, w], i) => new V4(an, 1.7 * i + 0.6, 1, w))),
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
  uLay: v(90),
  uMix: v(1),
  tSkyP: v(null),
  tShaft: v(null),
  uSPx: v(new V2(1, 1)),
  uDrift: v(new V4()), // how far the clouds have blown, and the eye has flown, since each picture was painted
};
function volume(n) {
  const t = new THREE.WebGL3DRenderTarget(n, n, n, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
  for (const k of ['wrapS', 'wrapT', 'wrapR']) t.texture[k] = THREE.RepeatWrapping;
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
  const u = {};
  for (const k in sky)
    u[k] = { value: sky[k].value?.isTexture || Array.isArray(sky[k].value) ? sky[k].value : (sky[k].value?.clone?.() ?? 0) };
  skyMat = post(X.SKY_FS, u);
  skyMat.name = 'sky';
  skyLo = small ? rt(2048, 512, o) : rt(1024, 192, o);
  if (!small) {
    skyMid = [0, 1, 2].map(() => (phone ? rt(1024, 192, o) : rt(2048, 384, o)));
    skyHi = [0, 1].map(() => (phone ? rt(3072, 448, o) : rt(6144, 768, o)));
  }
}
// The sky is painted as soon as the light is set, and its program is a big one: wait for it without holding up the graphics card
export async function skyReady() {
  // read late, so that the weather may itself lean on the engine
  weather = await import('../mod/weather.js').then((m) => m.now).catch(() => null);
  await pass.ready(skyMat, skyLo);
}
const show = (t, seconds) => {
  prev = seconds ? front : t;
  front = t;
  mixT = seconds ? 0 : 1;
  mixLen = seconds;
  G.tSky.value = t.texture;
  AIR.tSkyP.value = (prev || t).texture;
};
function freeze() {
  sky.uTime.value = drift;
  sky.uAt.value.set(camera.position.x / 1000, camera.position.z / 1000);
  for (const k in sky) {
    const a = skyMat.uniforms[k],
      b = sky[k].value;
    if (b?.copy && !b.isTexture) a.value.copy(b);
    else a.value = b;
  }
}
function paint(t) {
  skyMat.uniforms.uTexel.value.set(6.2832 / t.width, 0.62 / t.height);
  t.at = skyMat.uniforms.uTime.value;
  t.from = skyMat.uniforms.uAt.value.clone();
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
  show(t, !dt ? 0 : book === skyMid ? strips * dt : front === skyLo ? 0.35 : strips < 150 ? 0.6 : 3);
}
// once a frame: follow the weather, drift the clouds, light the lightning
const wx = { cover: 0, haze: 0, rain: 0 }; // the weather the light was last worked out for
let weather = null,
  flashWas = 0,
  drift = 0;
const ambient = new V3();
// how far the clouds have moved against the eye since a picture was painted, km
const slid = (t) => [
  (drift - t.at) * WIND[0] + camera.position.x / 1000 - t.from.x,
  (drift - t.at) * WIND[1] + camera.position.z / 1000 - t.from.y,
];
export function skyStep(dt) {
  if (weather) {
    let d = 0;
    for (const k in wx) d = Math.max(d, Math.abs(weather[k] - wx[k]));
    if (d > 0.02 || (d > 0 && !dt)) {
      relight();
      if (skyHi.length && dt && d < 0.2) {
        stale = true;
        if (calm < 0.3) turning = 0.3;
      } else skyDirty();
      calm = 0;
    }
    calm += dt;
  }
  const flown = front.from.distanceTo(new V2(camera.position.x / 1000, camera.position.z / 1000));
  if (flown > (dt ? 4 : 0.05) || (stale && !dt)) skyDirty(); // a leap across town, or a still, which wants it all now
  drift += dt;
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
  G.uCloud.value.y = drift * WIND[0];
  G.uCloud.value.z = drift * WIND[1];
  AIR.uDrift.value.set(...slid(prev || front), ...slid(front));
  // lightning: the weather may say where the stroke fell; if not, each flash picks a place somewhere ahead
  const f = G.uFlash.value,
    B = AIR.uBolt.value,
    at = G.uStrike?.value;
  if (at) B.set(at.x, Math.max(at.y, 0.12), at.z, 0);
  else if (f > 0.02 && flashWas <= 0.02) {
    const e = camera.matrixWorld.elements,
      a = Math.atan2(-e[8], e[10]) + (Math.random() - 0.5) * 1.5,
      y = 0.1 + Math.random() * 0.22,
      c = Math.sqrt(1 - y * y);
    B.set(Math.sin(a) * c, y, -Math.cos(a) * c, 0);
  }
  flashWas = f;
  B.w = (f * 1.5) / exposure;
  G.uSkyCol.value.copy(ambient);
  if (f > 0 && !at) G.uSkyCol.value.add(new V3(0.3, 0.35, 0.5).multiplyScalar((f * 0.8) / exposure));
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
function relight() {
  const h = hour;
  if (weather) for (const k in wx) wx[k] = weather[k];
  // the sun of a fixed day at the city's latitude (js/place.js)
  const dec = (SUN.declination * Math.PI) / 180,
    lat = (LATITUDE * Math.PI) / 180,
    H = ((h - SUN.noon) / 12) * Math.PI,
    sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H),
    e = -Math.cos(dec) * Math.sin(H),
    n = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H),
    s = new V3(e, sy, -n).normalize(),
    a = [s.x, s.y, s.z],
    am = h < 12;
  const nt = 1 - ss(-0.1, 0.045, sy), // night
    day = ss(-0.03, 0.04, sy),
    gold = ss(-0.07, 0.03, sy) * (1 - ss(0.16, 0.42, sy)), // the hour either side of sunrise and sunset
    deck = ss(0.42, 0.85, wx.cover), // a closed ceiling of rain cloud
    storm = ss(0.6, 1, wx.rain),
    smog = wx.haze * (1 - deck);
  sky.uHaze.value = 1.35 + 0.75 * gold + 0.25 * nt + 4.2 * smog;
  const T = sunT([0, RG + 0.05, 0], a);
  T[1] = Math.max(T[1], T[0] * 0.34); // the last light is orange rather than red
  T[2] = Math.max(T[2], T[0] * 0.08);

  // clouds
  const aft = ss(10.5, 15, h) * (1 - ss(19, 21, h)),
    dusk = ss(15.2, 17.4, h) * (1 - ss(19.2, 20.6, h)) + ss(4.8, 6, h) * (1 - ss(7.4, 9.2, h));
  sky.uCl.value.set(
    Math.min(1, 0.3 + 0.12 * aft - 0.06 * dusk + 0.4 * ss(0, 0.6, wx.cover) - 0.36 * smog),
    Math.max(0.16, 0.86 * dusk, 0.8 * smog) * (1 - deck),
    (0.12 + 0.88 * aft) * (1 - deck) * (1 - 0.55 * smog),
    0.55 + 0.45 * dusk,
  );
  G.uCloud.value.x = 0.7 - 0.3 * sky.uCl.value.x;
  G.uCloud.value.w = (0.74 - 0.34 * gold - 0.3 * smog) * (1 - deck) * day;

  // sky light: clear dome, and the grey one under a deck
  let A = [0, 0, 0],
    W = 0;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const y = (j + 0.5) / 4,
        c = Math.sqrt(1 - y * y),
        p = ((i + j * 0.5) / 7) * 6.2832,
        L = skyRad([Math.sin(p) * c, y, Math.cos(p) * c], a);
      for (let k = 0; k < 3; k++) A[k] += L[k] * y;
      W += y;
    }
  A = A.map((q) => (q / W) * 1.12);
  const dome = A.slice();
  const up0 = Math.max(sy, 0),
    lumA = A[0] * 0.3 + A[1] * 0.55 + A[2] * 0.15,
    lumS = (T[0] * 0.3 + T[1] * 0.55 + T[2] * 0.15) * 6.4 * up0 * day,
    dim = 0.3 - 0.16 * storm, // what a rain deck lets through
    late = ss(-0.2, -0.07, sy) * (1 - ss(-0.03, 0.05, sy)), // after sunset the thin places of the deck still let cold light through
    over = [0.95, 1, 1.05].map((t, k) => t * ((lumS + lumA) * dim * 0.9 + A[k] * 0.12) + [0.012, 0.018, 0.031][k] * late * deck);
  // the town lights the cloud from below: rosy brown, a mean of a million lamps
  const city = mix3([0.058, 0.0405, 0.039], [0.066, 0.0475, 0.0435], deck).map((q) => q * nt * (1 + 1.5 * deck + 0.35 * smog));
  // white cloud, walls and streets take the blue out of open shade by day
  const Lm = lumA,
    clear = A.map((q, k) => (q + (Lm * [1.0, 1, 0.98][k] - q) * 0.4 * day) * (1 + 0.12 * day) + nt * [0.0095, 0.0125, 0.0235][k]);
  A = mix3(
    clear,
    over.map((q, k) => q * 0.95 + city[k] * 0.3 + nt * [0.004, 0.006, 0.011][k]),
    deck,
  );
  sky.uAmb.value.set(...dome.map((q, k) => q + nt * [0.002, 0.003, 0.007][k]));
  sky.uOver.value.set(...over);
  sky.uCity.value.set(...city);
  sky.uAirR.value.set(...over.map((q, k) => q * [0.8, 0.83, 0.87][k] + city[k] * [0.52, 0.7, 0.83][k]));
  // low in the west the deck ends: sun under its edge, and for half an hour after sunset a rosy break
  const rose = late * (1 - 0.6 * storm) * deck * (am ? 0.4 : 1);
  sky.uSlit.value.set(
    ...T.map((q, k) => Math.sqrt(q) * 0.5 * gold * day * deck * (1 - 0.75 * storm) + [0.3, 0.135, 0.1][k] * rose),
  );
  sky.uNoon.value = ss(0.15, 0.7, sy);
  sky.uWarm.value = gold * day * (1 - deck);
  ambient.set(...A);
  G.uSkyCol.value.copy(ambient);

  // sun, or moon
  G.uNight.value = nt;
  G.uSun.value.copy(s);
  sky.uSun.value.copy(s);
  const thru = (1 - 0.985 * deck) * (1 - 0.35 * smog);
  G.uSunCol.value.set(...T.map((q, k) => q * (7.2 - [0, 0.5, 1.6][k] * gold) * day * thru));
  if (sy < -0.02) {
    G.uSunCol.value.set(0.016, 0.022, 0.036).multiplyScalar(ss(-0.04, -0.16, sy) * (1 - deck));
    if (sy < -0.05) G.uSun.value.copy(sky.uMoon.value);
  }
  const sc = G.uSunCol.value,
    up = Math.max(G.uSun.value.y, 0);
  G.uGndCol.value.set(
    0.26 * (sc.x * up * 0.7 + A[0]) + nt * 0.028,
    0.235 * (sc.y * up * 0.7 + A[1]) + nt * 0.018,
    0.19 * (sc.z * up * 0.7 + A[2]) + nt * 0.011,
  );
  // share of lamps burning indoors: everybody is in at dusk, offices empty towards ten, few are awake after midnight
  const awake =
    h < 5
      ? 0.24 + 0.11 * ss(3.5, 5, h)
      : (h < 17.5 ? 0.35 : 0.92) +
        0.13 * ss(18.2, 18.7, h) -
        0.2 * ss(19.8, 21.5, h) -
        0.4 * ss(21.5, 23.2, h) -
        0.21 * ss(23.2, 24, h);
  G.uLitP.value = Math.max(awake, 0.35 + 0.35 * deck * day);

  // haze: thin and blue at noon, golden and thick when the sun is low, lying on the ground at dawn, a wall in rain
  const dawn = am ? gold : 0,
    wall = wx.rain * deck,
    mid =
      0.8e-4 +
      0.75e-4 * gold +
      0.95e-4 * nt +
      2.6e-4 * wx.haze * (1 - 0.55 * deck) +
      1.7e-4 * smog +
      (1.0e-4 + 2.5e-4 * nt) * wall,
    low = 0.35e-4 + 0.9e-4 * gold + 2.2e-4 * dawn + 0.7e-4 * nt + 1.8e-4 * wx.haze * (1 - 0.45 * deck) + 0.7e-4 * wall;
  AIR.uHz.value = mid + low * 0.4;
  AIR.uHaz.value.set(mid, low, wall * 3e-3, 1.1 + 2.2 * wall + 1.2 * dawn);
  AIR.uLay.value = 95 - 35 * dawn + 60 * wall;
  AIR.uHzC.value.set(...mix3(mix3([0.7, 1, 1.42], [0.82, 1, 1.28], gold), [0.96, 1, 1.05], Math.max(deck, smog * 0.8)));
  sky.uDk.value.set(deck, storm, (mid + low * 0.1) * 1000 * 0.62, smog * (1 - 0.5 * nt));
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
  AIR.uTown.value.set(...[0.115, 0.066, 0.036].map((q) => q * nt * (0.55 + 0.6 * wall + 0.6 * smog)));
  AIR.uDamp.value = 4e-4 * wall * nt;
  AIR.uDisc.value.set(...T.map((q, k) => 26 * [1, 0.92, 0.8][k] * Math.max(q, 0.002) ** 0.6 * (1 - deck)));
  AIR.uGlare.value.set(0.1 + 0.3 * gold, day * (0.55 + 0.3 * gold) * (1 - deck), nt * nt * (1 - deck) * (1 - 0.7 * smog), 2.2);

  // exposure: a bright noon, a dusk that is allowed to be dark, and weather that takes light away
  const u = Math.max(up, 0.25),
    lum = 0.2126 * (sc.x * u + A[0]) + 0.7152 * (sc.y * u + A[1]) + 0.0722 * (sc.z * u + A[2]);
  exposure = (0.92 + 0.36 * day - 0.17 * gold * day + 0.2 * ss(0.3, 0.75, sy)) / (Math.pow(lum, 0.8) + 0.085);
  exposure = Math.min(exposure, 1.55 + nt * 0.55) * (1 - (0.36 + 0.08 * storm) * deck * (1 - 0.7 * nt));
  sky.uEx.value = exposure;
}
export function setHour(h) {
  const step = Math.abs(((h - hour + 36) % 24) - 12);
  hour = h;
  relight();
  if (renderer) {
    if (front && skyHi.length && step < 2) {
      stale = true;
      turning = 0.3;
    } else skyDirty();
  }
  for (const f of hooks.hour) f(h);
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
  ])
    u[k] = G[k];
  shaftM = post(X.SHAFT_FS, u);
  shaftM.name = 'shaft';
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
      pass(shaftM, shaftT);
      return src;
    },
  });
}
