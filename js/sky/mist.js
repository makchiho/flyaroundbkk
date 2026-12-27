// Fog that fills the valleys before dawn, seen from inside and from the mountains above it, and cloud that hangs on wet hillsides.
//
// The fog lies on a coarse map of the valley floors (48 x 48 places over 72 km, made from land.at a row at a time), so that every valley has
// its own at its own height. A quarter-size pass walks through it; the haze pass lays the result over the picture (see between() in sky.js).
// Low mist on still water on winter mornings lies in the same picture: a thin sheet over a second, finer map round the eye (128 x 128
// places, 8 m each) of where water is and how high it stands. Nothing runs while there is neither fog nor hill cloud nor low mist.
import * as THREE from 'three';
import { G, Q, camera, pass, post, rt } from '../engine.js';
import { hooks } from '../hooks.js';
import { land } from '../land/index.js';
import { O } from '../land/frame.js';
import { SKYUV } from '../shade/common.js';
import { lowMist } from './climate.js';
import { here, hour, sky } from './index.js';
const { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE,
  v = (x) => ({ value: x });
const N = 48,
  STEP = 1500,
  TILE = 48000; // all patterns repeat over this many metres, so that they stay put when the frame of the scene moves
export const FS = `
#define STEPS 44
#define COARSE 1.
precision highp float;
precision highp sampler3D;
varying vec2 vUv;
uniform sampler2D tD, tNoise, tLow, tSky;
uniform sampler3D tVol;
uniform vec3 uR, uU, uF, uCam, uSun, uSunCol, uSkyCol, uTown, uHzC, uNear;
uniform vec2 uNF, uGrid, uEdge;
uniform vec4 uHaz, uLow, uFog, uHill;  // uLow: corner of the map, 1 / width ; uFog: per metre, softness, highest top, share ; uHill: per metre, foot, how broken, highest top
uniform float uFrame, uTime, uLay, uFloor, uNight, uLook;
uniform sampler2D tPond;  // red: height of the water times green: how much of the place is water or close beside it
uniform vec4 uPond, uPondY;  // corner of that map, 1 / width, how much mist (0: none) ; the height it counts from, lowest and highest water there
${SKYUV}
vec4 low(vec2 p) { return textureLod(tLow, (p - uLow.xy) * uLow.z, 0.); }
// top of the fog there. Slow waves a kilometre or more long, and billows on them
float top(vec2 p, float t) {
  vec2 q = p + uGrid;
  float n = textureLod(tNoise, q * (10. / 48000.) + uTime * .00004, 0.).r * .6 + textureLod(tNoise, q * (37. / 48000.) - uTime * .00007, 1.).g * .4;
  return t + (n - .5) * uFog.y * 3.;
}
// how far a place belongs to a hill that cloud can hang on, 0..1
float near(vec3 P, float peak) {
  return smoothstep(uHill.y - 150., uHill.y + 250., peak) * smoothstep(uHill.y - 120., uHill.y + 160., P.y) * smoothstep(peak + 420., peak + 60., P.y);
}
// x: how much fog and cloud stands at a place, per metre; y: how deep it lies under the top of the fog; z: the cloud alone
vec3 thick(vec3 P, vec4 m) {
  vec2 q = P.xz + uGrid;
  vec3 r = vec3(0.);
  if (uFog.x > 0. && P.y < uFog.z) {
    float b = textureLod(tVol, vec3(q * (90. / 48000.), P.y * .0024 - uTime * .0009), 0.).r;
    float h = top(P.xz, m.r) + (b - .5) * uFog.y * 1.7 - P.y;
    r = vec3(uFog.x * smoothstep(0., uFog.y * .8, h), max(h, 0.), 0.);
  }
  if (uHill.x > 0. && P.y > uHill.y - 150. && P.y < uHill.w) {
    float k = near(P, m.g);
    if (k > 0.) {
      vec4 a = textureLod(tVol, vec3(q * (18. / 48000.), P.y * .00055).xzy + vec3(uTime * .0007, 0., 0.), 0.), f = textureLod(tVol, vec3(q * (110. / 48000.), P.y * .0030 - uTime * .002).xzy, 0.);
      float g = textureLod(tVol, vec3(q * (310. / 48000.), P.y * .0075 - uTime * .004).xzy, 0.).g;  // rags at its hem
      k = min(k, near(P + vec3(0., (.62 - a.a) * 620., 0.), m.g));  // heaped here, sunk to the slope there
      r.z = uHill.x * smoothstep(uHill.z, uHill.z + .20, a.a * .48 + f.r * .46 + g * .12 - (1. - k) * (1. - k) * .42) * smoothstep(0., .25, k);
      r.x += r.z;
    }
  }
  return r;
}
// the sheet over still water, one or two metres thick, in slow rags. x, y, z: its light so far, a: what is seen through it
vec4 sheet(vec3 D, float end, float j, float ahead) {
  float hi = uPondY.z + 2.9 - uCam.y, lo = uPondY.y - .1 - uCam.y, a = 0., b = min(end, 520.), T = 1.;
  if (abs(D.y) < 1e-5) { if (hi < 0.) return vec4(0., 0., 0., 1.); }
  else if (D.y < 0.) { a = max(0., hi / D.y); b = min(b, lo / D.y); }
  else b = min(b, hi / D.y);
  if (b <= a) return vec4(0., 0., 0., 1.);
  float deep = 0., was = a;
  for (int i = 0; i < 18; i++) {
    float t = a + (b - a) * pow((float(i) + j) / 18., 1.5);
    vec3 P = uCam + D * t;
    vec2 u = (P.xz - uPond.xy) * uPond.z, e = abs(u - .5), q = P.xz + uGrid;
    vec2 m = textureLod(tPond, u, 0.).rg;
    if (m.g > .02 && max(e.x, e.y) < .5) {
      float h = P.y - uPondY.x - m.r / m.g;
      float n = textureLod(tNoise, q * (1100. / 48000.) + uTime * vec2(.0016, .0007), 0.).r, f = textureLod(tVol, vec3(q * (3300. / 48000.) + uTime * .003, P.y * .16 - uTime * .010), 0.).r;
      float up = (.7 + 1.9 * smoothstep(.25, .75, n)) * smoothstep(.05, .7, m.g);  // how high it stands there
      deep = .115 * uPond.w * smoothstep(up, up * .25, h + (f - .5) * 1.1) * smoothstep(-.25, .05, h) * smoothstep(.12, .6, m.g) * (.35 + 1.1 * f)
           * (1. - smoothstep(.40, .5, max(e.x, e.y)));
      T *= exp(-deep * (t - was));
    }
    was = t;
  }
  vec3 c = uSunCol * (ahead * .55 + .35 * max(uSun.y, 0.)) + uSkyCol * .80 + uTown * 3.;
  return vec4(c * (1. - T), T);
}
float layer(float H, float y0, float y1, float d) {
  float a = exp(-y0 / H), b = exp(-y1 / H), k = (y1 - y0) / H;
  return abs(k) > .01 ? (a - b) / k * d : a * d;
}
void main() {
  float zb = textureLod(tD, vUv, 0.).r, zl = uNF.x * uNF.y / (uNF.y - zb * (uNF.y - uNF.x));
  vec3 D = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float k = length(D), end = zb >= .9999999 ? 60000. : min(zl * k, 60000.);
  D /= k;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame + uLook, 16.), vec2(.06711056, .00583715))));
  float roof = max(uFog.x > 0. ? uFog.z : -9e3, uHill.x > 0. ? uHill.w : -9e3), t = 0.;
  if (uCam.y > roof) t = D.y < -1e-4 ? (uCam.y - roof) / -D.y : 1e9;
  else if (D.y > 1e-4) end = min(end, (roof - uCam.y) / D.y);
  float T = 1., far = 0., W = 0., leap = 0., was = 0., from = 0., mu = max(dot(D, uSun), 0.);
  vec3 L = vec3(0.);
  // the sun shines through the fog more than it is thrown back by it
  float ahead = .30 + .55 * pow(mu, 4.) + 1.5 * pow(mu, 24.);
  vec4 thin = uPond.w > .01 ? sheet(D, end, j, ahead) : vec4(0., 0., 0., 1.);
  t += j * 14.;
  from = t;
  for (int i = 0; i < STEPS; i++) {
    if (T < .02) break;
    bool last = t >= end;  // the last look is at the very ground
    t = min(t, end);
    vec3 P = uCam + D * t;
    vec4 m = low(P.xz);
    if (leap > 100. && near(P, m.g) > 0.) {
      // leapt into the cloud: look back for its edge, or every ray begins at another depth and the cloud shows a weave
      float a = t - leap, b = t;
      for (int n = 0; n < 5; n++) {
        float h = (a + b) * .5;
        vec3 q = uCam + D * h;
        if (near(q, low(q.xz).g) > 0.) b = h; else a = h;
      }
      from = b;
      t = min(b + j * 90., end);
      was = 0.;
      P = uCam + D * t;
      m = low(P.xz);
    }
    leap = 0.;
    vec3 s = thick(P, m);
    float dt = clamp(t * .10, 9., 60. + t * .012) * COARSE;
    // what lies between the last look and this one is taken as the mean of the two: counted from one end only, thin cloud on a slope shows bands
    float a = 1. - exp(-.5 * (was + s.x) * min(t - from, 260.));
    from = t;
    was = s.x;
    if (a > 1e-5) {
      // how much fog the sunlight has come through, and whether a mountain stands before the sun
      vec3 q = P + uSun * 90., s1 = thick(q, low(q.xz));
      float open = smoothstep(m.b - 60., m.b + 60., P.y), o = uFog.x * (s.y * .35 + s1.y * .65) * .55 / max(uSun.y, .16);
      // cloud on a hill is a heap with a bright side and a dark one
      float od = s.z * 55. + s1.z * 150., c1 = s.z / max(s.x, 1e-6);
      float lit = mix(exp(-o), (exp(-od) + .30 * exp(-od * .22)) * (.5 + .5 * smoothstep(uHill.y - 100., m.g + 200., P.y)), c1) * open;
      float sky = mix(.46 + .50 * exp(-s.y * .009), .52 + .42 * exp(-od * .5) * smoothstep(uHill.y - 150., m.g + 250., P.y), c1);
      vec3 c = uSunCol * lit * (ahead + .45 * max(uSun.y, 0.)) + uSkyCol * sky + uTown * 3.;
      L += c * a * T;
      far += t * a * T;
      W += a * T;
      T *= 1. - a;
    }
    if (last) break;
    if (s.x < 1e-5) {
      // clear air: leap towards the top of the fog, not quite reaching it, and from hill to hill, by less than the map can hide
      float gap = P.y - m.r - uFog.y * 2.2, a = uFog.x <= 0. ? 9e3 : gap > 0. ? min(gap / max(-D.y, .03) * .75, 5000.) : t * .05, b = 9e3;
      if (uHill.x > 0.) {
        float foot = uHill.y - 150. - P.y;
        b = foot > 0. ? (D.y > 1e-3 ? foot / D.y + 1. : 9e3) : near(P, m.g) > 0. ? 0. : 750.;
      }
      dt = max(dt, min(a, b)) * (.75 + .5 * fract(j + float(i) * .618));
      if (uHill.x > 0.) leap = dt;
      from = max(from, t + dt - 120.);  // nothing stood in what is leapt over
    } else {
      dt = max(dt, min(.2 / s.x, s.z > 0. ? 130. : 260.));  // thin mist needs no small steps
    }
    t += dt;
  }
  if (T < .02) { L /= 1. - T; T = 0.; }
  // the haze before it
  if (W > .001) {
    far /= W;
    float y0 = max(uCam.y - uFloor, 0.), y1 = max(y0 + D.y * far, 0.), r = max(far - uEdge.x, 0.) / uEdge.y;
    float I = layer(900., y0, y1, far) * uHaz.x + layer(uLay, y0, y1, far) * uHaz.y + r * r * 1.1, f = 1. - exp(-I * 1.35);
    vec3 A = exp(-I * uHzC), H = textureLod(tSky, skyUv(normalize(vec3(D.x, .010 + max(D.y, 0.) * .35, D.z))), 4.).rgb;
    L = L * A + mix(uNear, H, f * f * (3. - 2. * f)) * (1. - A) * (1. - T);
  }
  gl_FragColor = vec4(thin.rgb + L * thin.a, T * thin.a);
}
`;
let M,
  target,
  air,
  map,
  cells,
  fresh = 0, // frames since the eye came here
  was = false; // there was mist in the last frame
const own = {
  tLow: v(null),
  uLow: v(new V4()),
  uFog: v(new V4()),
  uHill: v(new V4()),
  uGrid: v(new V2()),
  uLook: v(0), // which of several looks in one frame, see stepMist
  tPond: v(null),
  uPond: v(new V4()),
  uPondY: v(new V4()),
  tVol: null,
  uSkyCol: G_('uSkyCol'),
  uSunCol: G_('uSunCol'),
  tSky: G_('tSky'),
};
// the engine and this file lean on each other: its figures are looked up when they are first needed
function G_(k) {
  return { late: k };
}
/** how deep the eye is in the fog, 0..1 of the sunlight gone, and what the pass is up to */
export const mist = { sunk: 0, on: false };
export function initMist(AIR) {
  air = AIR;
  hooks.resize.push((W, H) => {
    target?.dispose();
    target = rt(Math.ceil(W / 4), Math.ceil(H / 4), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    AIR.tMist.value = target.texture;
  });
}

// ---- the map of the valleys ----
const ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const half = THREE.DataUtils.toHalfFloat;
function newMap() {
  const data = new Uint16Array(N * N * 4),
    t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  map = {
    t,
    data,
    E: 1e9,
    Nn: 0,
    row: N,
    lo: new Float32Array(N * N),
    hi: new Float32Array(N * N),
    floor: new Float32Array(N * N),
  };
  cells = { lo: new Float32Array(N * N), hi: new Float32Array(N * N) };
}
function survey(row) {
  // four looks at each place, in corners that differ from one to the next so that a narrow valley is not missed
  for (let i = 0; i < N; i++) {
    let lo = 1e9,
      hi = -1e9;
    for (let k = 0; k < 6; k++) {
      const x = map.E - O.x + (i - N / 2 + ((k * 0.382 + row * 0.17) % 1)) * STEP,
        z = map.S - O.z + (row - N / 2 + ((k * 0.618 + i * 0.23) % 1)) * STEP,
        y = land.at(x, z);
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    cells.lo[row * N + i] = lo;
    cells.hi[row * N + i] = hi;
  }
}
const at = (a, i, j) => a[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
function settle() {
  // the floor of the valley a place belongs to: the lowest within 3 km, made smooth
  const low = new Float32Array(N * N),
    high = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let a = 1e9;
      for (let y = -2; y < 3; y++)
        for (let x = -2; x < 3; x++) if (x * x + y * y < 6) a = Math.min(a, at(cells.lo, i + x, j + y));
      low[j * N + i] = a;
      high[j * N + i] = cells.hi[j * N + i];
    }
  const blur = (from, to, r) => {
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        let s = 0,
          w = 0;
        for (let y = -r; y <= r; y++)
          for (let x = -r; x <= r; x++) {
            const k = 1 / (1 + x * x + y * y);
            s += at(from, i + x, j + y) * k;
            w += k;
          }
        to[j * N + i] = s / w;
      }
  };
  blur(low, map.floor, 2);
  blur(high, map.hi, 1);
  map.done = { E: map.E, S: map.S };
  map.sun = null; // the shadows are to be cast anew
}
// the floor the fog lies on there, between the places of the map, so that it does not jump as one drives (as in shade())
function valley(x, y) {
  const i = Math.floor((x -= 0.5)),
    j = Math.floor((y -= 0.5)),
    f = [0, 1].map((k) => at(map.floor, i, j + k) * (1 - x + i) + at(map.floor, i + 1, j + k) * (x - i)),
    a = f[0] * (1 - y + j) + f[1] * (y - j);
  return Math.min(a, here.floor + 0.45 * (a - here.floor));
}
// up to which height each place lies in the shadow of a mountain
function shade(fog, soft) {
  const [x, y, z] = here.sun,
    s = Math.hypot(x, z) || 1,
    rise = Math.max(y, 0.004) / s,
    { data, floor, hi } = map;
  let roof = -1e9,
    crest = -1e9;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const o = (j * N + i) * 4,
        f = floor[j * N + i],
        // high basins have a shallower layer of their own
        t = Math.min(f + fog, here.floor + fog + 0.45 * (f - here.floor));
      let dark = -500;
      if (y > -0.06 && y < 0.5)
        for (let k = 1.4; k < 16; k *= 1.35)
          dark = Math.max(dark, at(hi, Math.round(i + (x / s) * k), Math.round(j + (z / s) * k)) - rise * k * STEP);
      data[o] = half(t);
      data[o + 1] = half(hi[j * N + i]);
      data[o + 2] = half(dark);
      roof = Math.max(roof, t);
      crest = Math.max(crest, hi[j * N + i]);
    }
  map.t.needsUpdate = true;
  map.roof = roof + soft * 3.6;
  map.crest = crest + 430;
}

// ---- still water round the eye ----
const PN = 128,
  PSTEP = 8;
let ponds;
// Water that a place brings along (P.basin and P.still of js/th/kit): outlines in country metres, and the height of the surface
const basins = new Map();
/** water: { plan: [[x, z], ...] in the scene, y }, or nothing to take it away */
export function basinAt(key, water) {
  if (!water) return void (basins.delete(key) && ponds && (ponds.E = 1e9));
  const plan = water.plan.map(([x, z]) => [x + O.x, z + O.z]),
    [e, s] = [0, 1].map((k) => plan.map((p) => p[k]));
  basins.set(key, { plan, y: water.y, box: [Math.min(...e), Math.min(...s), Math.max(...e), Math.max(...s)] });
  if (ponds) ponds.E = 1e9; // sound it anew
}
const within = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
function newPonds() {
  const data = new Uint16Array(PN * PN * 4),
    t = new THREE.DataTexture(data, PN, PN, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  ponds = { t, data, y: new Float32Array(PN * PN), E: 1e9, S: 0, row: PN, done: null };
}
// a few rows a frame; a new map begins when the eye has left the middle of the last
function sound(all) {
  const p = ponds,
    gone = (q) => Math.max(Math.abs(here.E - q.E), Math.abs(-here.N - q.S));
  if (gone(p) > (p.row < PN ? 400 : 120)) {
    p.E = Math.round(here.E / 64) * 64;
    p.S = Math.round(-here.N / 64) * 64;
    p.row = 0;
  }
  if (p.row >= PN) return;
  all ||= !p.done || gone(p.done) > 500;
  do {
    const j = p.row++;
    for (let i = 0; i < PN; i++) {
      const e = p.E + (i + 0.5 - PN / 2) * PSTEP,
        s = p.S + (j + 0.5 - PN / 2) * PSTEP;
      let y = land.water(e - O.x, s - O.z);
      for (const { plan, box, y: top } of basins.values())
        if (e > box[0] && e < box[2] && s > box[1] && s < box[3] && within(plan, e, s))
          y = land.at(e - O.x, s - O.z) > top + 0.25 ? null : top; // not on an island in it
      p.y[j * PN + i] = y !== null && y > 0.3 ? y : NaN; // not on the sea
    }
  } while (all ? p.row < PN : p.row % 4);
  if (p.row < PN) return;
  let lo = 1e9,
    hi = -1e9;
  for (const y of p.y) if (y === y) ((lo = Math.min(lo, y)), (hi = Math.max(hi, y)));
  const base = lo < 1e9 ? lo : 0;
  for (let j = 0; j < PN; j++)
    for (let i = 0; i < PN; i++) {
      let s = 0,
        w = 0;
      for (let b = Math.max(0, j - 1); b <= Math.min(PN - 1, j + 1); b++)
        for (let a = Math.max(0, i - 1); a <= Math.min(PN - 1, i + 1); a++) {
          const y = p.y[b * PN + a],
            k = (a === i ? 2 : 1) * (b === j ? 2 : 1);
          if (y === y) ((s += k * (y - base)), (w += k));
        }
      const o = (j * PN + i) * 4;
      p.data[o] = half(s / 16);
      p.data[o + 1] = half(w / 16);
    }
  p.t.needsUpdate = true;
  p.done = { E: p.E, S: p.S, base, lo, hi, any: hi > -1e9 };
}

/** once a frame, after the shafts of light, whose view of the scene it shares */
export function stepMist(c, u) {
  const w = here.weather || {},
    fog = w.mist || 0,
    steam = (w.steam || 0) * ss(120, 500, here.relief), // rags that rise from wet forest when the rain is over
    hill = Math.max(w.hill || 0, 0) * ss(300, 900, Math.max(here.relief, here.hills)),
    low =
      lowMist(here.lat, here.day, hour, here.lon) *
      (1 - (w.cover || 0)) *
      (1 - ss(0, 0.1, w.rain || 0)) *
      (1 - ss(0.1, 0.5, w.ahead || 0));
  if (low > 0.01) {
    if (!ponds) newPonds();
    sound(!c.dt);
  }
  const thin = low > 0.01 && ponds.done?.any,
    on = fog > 0.02 || hill > 0.05 || steam > 0.05 || thin;
  mist.on = on;
  air.uMisty.value = +on;
  if (!on) return void ((mist.sunk = 0), (was = false));
  if (!M) {
    newMap();
    own.tVol = sky.tVol;
    for (const k in own) if (own[k].late) own[k] = G[own[k].late];
    // phones take fewer and longer steps
    M = post(Q.mirror ? FS : FS.replace('STEPS 44', 'STEPS 28').replace('COARSE 1.', 'COARSE 1.5'), { ...u, ...own });
    M.name = 'mist';
    // each look counts for as much as the ones before it
    M.blending = THREE.CustomBlending;
    M.blendSrc = M.blendSrcAlpha = THREE.ConstantAlphaFactor;
    M.blendDst = M.blendDstAlpha = THREE.OneMinusConstantAlphaFactor;
  }
  // the map follows the eye
  if (Math.hypot(here.E - map.E, -here.N - map.S) > 6000 || !map.S) {
    map.E = Math.round(here.E / STEP) * STEP;
    map.S = Math.round(-here.N / STEP) * STEP;
    map.row = 0;
  }
  if (map.row < N) {
    const all = !map.done || !c.dt || Math.hypot(map.done.E - map.E, map.done.S - map.S) > 20000;
    do survey(map.row++);
    while (all && map.row < N);
    if (map.row === N) settle();
  }
  const relief = ss(60, 600, here.relief),
    // who stands high over the valley at their feet looks down on more of it: a sea of cloud that has risen under the cold air. From a
    // low ridge it lies some 80 m below the eye, from a high plateau further down; whoever goes down to the valley comes into it
    floor = valley((here.E - map.done.E) / STEP + N / 2, (-here.N - map.done.S) / STEP + N / 2),
    clear = camera.position.y - floor,
    rest = (28 + 190 * relief) * (0.45 + 0.55 * fog),
    want = clear - 80 - 0.47 * Math.max(clear - 325, 0) - rest,
    over = Math.max(0, Math.min(want, 620 * fog * relief)) * ss(0.1, 0.5, fog) * ss(60, 350, here.relief),
    depth = rest + over,
    soft = 7 + 34 * relief,
    key = [Math.round(here.sun[1] * 150), Math.round(depth / 4), map.done.E, map.done.S, Math.round(here.floor / 8)].join();
  if (map.sun !== key) {
    shade(depth, soft);
    map.sun = key;
  }
  own.tLow.value = map.t;
  own.uLow.value.set(map.done.E - O.x - (N / 2) * STEP, map.done.S - O.z - (N / 2) * STEP, 1 / (N * STEP), 0);
  own.uFog.value.set(fog > 0.02 ? 0.0016 * ss(0.02, 0.3, fog) + 0.0135 * fog ** 1.4 : 0, soft, map.roof, fog);
  const both = Math.max(hill, 0.6 * steam),
    foot = here.floor + (steam > hill ? 90 : 820 - 380 * hill);
  own.uHill.value.set(both > 0.05 ? 0.004 + 0.012 * both : 0, foot, 0.64 - 0.42 * both, map.crest);
  own.uGrid.value.set(O.x % TILE, O.z % TILE);
  own.uPond.value.w = 0;
  if (thin) {
    const { E, S, base, lo, hi } = ponds.done;
    own.tPond.value = ponds.t;
    own.uPond.value.set(E - O.x - (PN / 2) * PSTEP, S - O.z - (PN / 2) * PSTEP, 1 / (PN * PSTEP), low);
    own.uPondY.value.set(base, lo, hi, 0);
  }
  // whoever stands in it sees no sun
  const h = own.uFog.value.x && depth - clear;
  mist.sunk = h > 0 ? 1 - Math.exp((-own.uFog.value.x * h * 0.7) / Math.max(here.sun[1], 0.16)) : 0;
  // nor does whoever drives up into the cloud
  const y = camera.position.y;
  if (both > 0.05)
    mist.sunk = Math.max(
      mist.sunk,
      0.9 * ss(0.15, 0.6, both) * ss(foot - 60, foot + 200, y) * (1 - ss(-40, 260, y - here.ground)),
    );
  // Its grain needs some sixteen frames to melt away. After a jump there are none, and the cloud was a grid of dots: until there are, several
  // looks go into one frame
  fresh = c.cut || !was ? 0 : fresh + 1;
  was = true;
  const looks = fresh < 3 ? 8 : fresh < 12 ? 4 : fresh < 40 ? 2 : 1;
  for (let i = 0; i < looks; i++) {
    own.uLook.value = i * (16 / looks);
    M.blendAlpha = 1 / (i + 1);
    pass(M, target);
  }
}
