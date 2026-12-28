// What drifts through the air round the eye: leaves let go by dry forests and shaken loose by the wind before a storm, blossom along the
// roads in the hot season, flakes of ash while the fields burn, fireflies over dark water. A few hundred small shapes in one draw, in a box that
// wraps round the eye. How much of each is up to the place, the month and the weather.
import * as THREE from 'three';
import { G, Q, mat, scene } from '../engine.js';
import { here } from './index.js';
import { COMMON, COVER } from '../shade/common.js';
import { needRoofs } from '../shade/rain.js';
import { land, KIND } from '../land/index.js';
import { now } from '../mod/weather.js';
import { yearAt } from './almanac.js';
const v = (x) => ({ value: x }),
  BOX = [36, 15, 36];
export const VS = `
precision highp float;
#define COVERED(q) texture(tCover, q)
${COVER}attribute vec4 iR;
uniform vec4 uHere;
uniform vec3 uCam, uGone;  // uGone: how far wind and weight have carried them
uniform vec4 uMix;  // shares, one on top of the other: leaves, petals, ash; the rest are fireflies
uniform float uTime, uGold, uPulse;  // uPulse: fireflies of the mangroves flash together
varying vec3 vP, vN;
varying vec2 vQ;
flat varying vec4 vK;  // kind, tone, light of its own
void main() {
  const vec3 B = vec3(${BOX.map((q) => q + '.').join(', ')});
  float w = iR.w, r = fract(w * 57.3), k = w < uMix.x ? 0. : w < uMix.y ? 1. : w < uMix.z ? 2. : 3.;
  float s = k < .5 ? mix(.035, .075, r) : k < 1.5 ? mix(.018, .034, r) : k < 2.5 ? mix(.006, .014, r * r) : .02, t = uTime;
  // leaves tumble and swing from side to side, petals spin down, ash hangs in the air, fireflies wander
  vec3 own = k < .5 ? vec3(1., .8 + .5 * r, 1.) : k < 1.5 ? vec3(.9, .55 + .3 * r, .9) : k < 2.5 ? vec3(1.05, .16 + .2 * r, 1.05) : vec3(0.);
  vec3 q = iR.xyz * B + uGone * own, a = vec3(r * 40., r * 71., r * 97.);
  float swing = k < 2.5 ? (k < 1.5 ? .38 : .2) : 1.3, pace = k < 2.5 ? 1.7 + r : .23 + .2 * r;
  q += swing * vec3(sin(t * pace + a.x), k < 2.5 ? .25 * cos(2. * (t * pace + a.x)) : .5 * sin(t * pace * .7 + a.y), cos(t * pace * .8 + a.z));
  vec3 W = k < 2.5 ? B : vec3(54., B.y, 54.);  // sparks are seen from further off
  if (k > 2.5) q.xz *= 1.5;
  q = mod(q - uCam, W) - .5 * W;
  // and they keep low: over the bank, in the bushes, up to the lower boughs
  if (k > 2.5) q.y = uHere.y - uCam.y + .4 + 5.2 * iR.y * iR.y + .4 * sin(t * pace * .7 + a.y);
  vec3 o = uCam + q, e = abs(q) / W;
  if (k > 2.5) e.y = 0.;
  float keep = smoothstep(.5, .42, max(e.x, max(e.y, e.z))) * smoothstep(.9, 2.4, length(q));  // none so near that it hangs before the picture
  vK = vec4(k, r, 0., 0.);
  if (k > 2.5) {
    // a glow that swells and fades, each in its own time
    float alone = pow(max(sin(t * (1.1 + r) + a.y), 0.), 6.), all = pow(max(sin(t * 6.1 + sin(a.y) * .35), 0.), 3.) * (.55 + .45 * sin(t * .37 + a.x * .1));
    float g = mix(alone, all, uPulse), far = length(q);
    s = max(.03, far * .0042);  // a spark is never smaller than the eye can hold, only fainter
    vK.w = min(1., .012 / s * 5.);
    vK.z = g;
    keep *= step(.02, g);
  }
  if (openSky(o, 1., 0.) < .5) keep = 0.;
  float x = t * (1.3 + r) + a.x, y = t * (.9 + r * 1.7) + a.y;
  vec3 X = vec3(cos(x), sin(x) * sin(y), sin(x) * cos(y)), Y = vec3(0., cos(y), -sin(y));
  if (k > 2.5) {
    vec3 f = normalize(-q);
    X = normalize(vec3(f.z, 0., -f.x));
    Y = cross(f, X);
  }
  vN = normalize(cross(X, Y));
  vP = o + (X * position.x * (k < .5 ? .55 : .8) + Y * position.y) * s * keep;
  vQ = position.xy;
  gl_Position = keep > 0. ? projectionMatrix * viewMatrix * vec4(vP, 1.) : vec4(2., 2., 2., 1.);
}
`;
export const FS = `
varying vec3 vP, vN;
varying vec2 vQ;
flat varying vec4 vK;
uniform float uGold;
void main() {
  float r = vK.y;
  if (vK.x > 2.5) {
    float d = dot(vQ, vQ);
    if (d > 1.) discard;
    d = 1. - d;
    gl_FragColor = vec4(vec3(.62, 1., .16) * (9. * d * d * d * d + .5 * d * d) * vK.z * vK.w * 1.6, 1.);
    return;
  }
  // a leaf is pointed at both ends, a petal round
  if (vK.x < .5 ? abs(vQ.x) > 1. - vQ.y * vQ.y : dot(vQ, vQ) > 1.) discard;
  vec3 N = normalize(vN);
  if (dot(N, uCam - vP) < 0.) N = -N;
  vec3 a = vK.x < .5 ? mix(vec3(.30, .17, .06), r < .3 ? vec3(.33, .30, .07) : vec3(.40, .22, .07), r) * (abs(vQ.x) < .07 ? 1.3 : 1.)
         : vK.x < 1.5 ? mix(vec3(.80, .38, .55), vec3(.86, .62, .06), step(r, uGold)) : vec3(.10 + .25 * r);
  vec3 c = lit(a, N, vP, .7, 0., .03, 1.);
  // the sun shines through from behind
  c += a * uSunCol * max(-dot(N, uSun), 0.) * .45 * shadow(vP, N) * cloudSh(vP.xz);
  gl_FragColor = vec4(c, 1.);
}
`;
const U = { uMix: v(new THREE.Vector4()), uGone: v(new THREE.Vector3()), uGold: v(0.5), uPulse: v(0) };
let mesh = null,
  most = 0,
  look = 0,
  want = 0,
  some = 0; // and how much of it is in the air: it comes and goes one by one
const mix = new THREE.Vector4();
export function init() {
  most = Q.near < 2000 ? 240 : 780;
}
function make() {
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setAttribute(
    'iR',
    new THREE.InstancedBufferAttribute(
      new Float32Array(most * 4).map(() => Math.random()),
      4,
    ),
  );
  g.instanceCount = 0;
  mesh = new THREE.Mesh(g, mat(VS, COMMON + FS, U, { side: 2 }));
  mesh.name = 'drift';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
}
const ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  // how much falls, by month from January: leaves of dry forests and rubber, blossom of trumpet trees and golden showers
  LEAVES = [0.75, 1, 0.8, 0.35, 0.14, 0.1, 0.1, 0.1, 0.12, 0.16, 0.25, 0.45],
  PETALS = [0.35, 0.8, 1, 0.9, 0.55, 0.15, 0.08, 0.06, 0.06, 0.06, 0.1, 0.2],
  TREES = {
    [KIND.forest]: 1,
    [KIND.orchard]: 0.6,
    [KIND.rubber]: 1.1,
    [KIND.shrub]: 0.5,
    [KIND.town]: 0.4,
    [KIND.coconut]: 0.1,
    [KIND.oilpalm]: 0.05,
  };
/** shares of leaves, petals, ash and fireflies near a place, 0..1 each */
function share(x, z) {
  const kinds = [
      [0, 0],
      [22, 9],
      [-17, 19],
      [6, -26],
    ].map(([a, b]) => land.kind(x + a, z + b)),
    trees = kinds.reduce((s, k) => s + (TREES[k] ?? 0), 0) / kinds.length,
    damp = kinds.some((k) => k === KIND.water || k === KIND.marsh || k === KIND.mangrove || k === KIND.paddy),
    m = Math.floor(yearAt(here.day) * 12) % 12,
    south = here.lat < 11.5,
    windy = 1 + 1.6 * now.ahead + 0.08 * Math.hypot(...now.wind),
    dry = 1 - 0.85 * now.rain,
    evening = ss(0.04, -0.12, here.sun[1]),
    warm = m > 2 && m < 11 ? 1 : 0.25;
  return [
    Math.min(1, trees * (south ? 0.15 : LEAVES[m]) * windy * dry * 0.37),
    Math.min(1, Math.min(trees, 0.6) * PETALS[m] * windy * dry * 0.27),
    ss(0.3, 0.9, now.smoke) * dry * 0.4,
    evening *
      dry *
      warm *
      (damp ? Math.min(1, trees + 0.7) : 0.25 * Math.min(1, trees + 0.3)) *
      (1 - ss(0.35, 0.7, here.town)) *
      0.8,
  ];
}
export function step(dt, eye) {
  const up = eye.y - G.uHere.value.y;
  if ((look -= dt) <= 0 || !dt) {
    look = 0.8;
    const s = up < 30 && !now.off ? share(eye.x, eye.z) : [0, 0, 0, 0],
      sum = s.reduce((a, b) => a + b, 0);
    want = Math.min(1, sum);
    if (sum > 0.01) mix.set(s[0] / sum, (s[0] + s[1]) / sum, (s[0] + s[1] + s[2]) / sum, 0);
    U.uGold.value = here.lat < 14 ? 0.35 : 0.55;
    // along the klongs and river mouths from Amphawa south whole trees of them keep time
    U.uPulse.value = here.lat < 14 && here.lon < 102.5 ? 0.6 : 0;
    needRoofs(want > 0.01);
  }
  // the shares go over slowly as well, but at once where nothing was in the air
  U.uMix.value.lerp(mix, dt && some > 0.01 ? 1 - Math.exp(-dt / 1.5) : 1);
  some = dt ? some + Math.max(-dt / 2, Math.min(dt / 2, want - some)) : want;
  const n = Math.round(most * some);
  if (!n && !mesh) return;
  if (!mesh) make();
  mesh.visible = n > 0;
  mesh.geometry.instanceCount = n;
  const [we, wn] = now.wind,
    g = U.uGone.value;
  g.x = (g.x + we * 0.55 * dt) % 3600;
  g.y = (g.y - dt) % 3600;
  g.z = (g.z - wn * 0.55 * dt) % 3600;
}
