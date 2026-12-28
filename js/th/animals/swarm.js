// Birds, bats, insects and fish by the hundred: one simple body for all that fly and one for all that swim, given its proportions, colours and
// wing beat by the kind. Each is one instance; two sizes of detail. The few close by are drawn with their full models (js/th/animals/show.js).
//   begin(); fly(look, x, y, z, yaw, pitch, bank, flap, open, seed, size); swim(look, x, y, z, yaw, pitch, phase, seed, metres, level);
//   glow(x, y, z, strength); end()
import { hypot } from './sum.js';
import * as THREE from 'three';
import { Q, mat, scene, renderer } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { moving, ashore } from '../../traffic/moving.js';
import { rows } from './show.js';
import { THROUGH, DEEP } from './water.js';
import { phases, REACH, BEAT, LAP, STOPS, RISING, GLIDE, LONG } from './flocks.js';
const phone = () => Q.slim,
  v = (x) => ({ value: x });
// span and length in metres; wing: 0 pointed .. 1 broad, chord: share of the half span; tail: share of the length, fork: < 0 forked, > 0 round;
// legs: how far they trail behind, share of the length; bill, neck: shares of the length; fat; sort: 0 bird 1 butterfly 2 dragonfly 3 bat;
// mark: 0 plain 1 white bar on the wing 2 dark fingers 3 spots 4 dark band on the breast 5 bright patch; colours: back, belly, wing, bill and legs
const LOOK = {
  pigeon: { span: 0.66, long: 0.32, wing: 0.35, chord: 0.36, tail: 0.32, fork: 0.1, bill: 0.05, neck: 0.1, fat: 0.17, mark: 2, c: [0x565b63, 0x6c717a, 0x6e737c, 0x7a4236] },
  sparrow: { span: 0.21, long: 0.14, wing: 0.6, chord: 0.42, tail: 0.34, bill: 0.07, neck: 0.04, fat: 0.2, mark: 1, c: [0x7d5a3a, 0xc9bfb0, 0x8a6a48, 0x2a2420] },
  myna: { span: 0.42, long: 0.25, wing: 0.6, chord: 0.4, tail: 0.28, fork: 0.2, bill: 0.08, neck: 0.07, fat: 0.18, mark: 5, c: [0x4a3324, 0x5a4230, 0x2e2622, 0xd8a020] },
  swallow: { span: 0.32, long: 0.17, wing: 0, chord: 0.26, tail: 0.42, fork: -1.2, bill: 0.03, neck: 0.03, fat: 0.14, mark: 4, c: [0x232c44, 0xd8c8b4, 0x232a38, 0x1a1a1c] },
  egret: { span: 1.0, long: 0.62, wing: 0.75, chord: 0.36, tail: 0.13, bill: 0.13, neck: 0.16, fat: 0.1, legs: 0.34, c: [0xeceae2, 0xf0eee8, 0xf0eee8, 0x2a2824] },
  gull: { span: 0.98, long: 0.42, wing: 0.18, chord: 0.3, tail: 0.24, fork: 0.1, bill: 0.09, neck: 0.08, fat: 0.2, mark: 2, c: [0xc4c8cc, 0xf6f4f0, 0xc0c5ca, 0xa83a26] }, // the brown-headed one in winter
  kite: { span: 1.2, long: 0.48, wing: 0.7, chord: 0.36, tail: 0.36, fork: 0.25, bill: 0.05, neck: 0.08, fat: 0.13, mark: 2, c: [0x9a4a24, 0xe8e2d8, 0xa04e26, 0xc0b060] },
  hawk: { span: 1.2, long: 0.52, wing: 0.92, chord: 0.42, tail: 0.36, bill: 0.03, neck: 0.05, fat: 0.13, mark: 2, c: [0x6a4a30, 0xe2d2b8, 0x7a5a3e, 0xb89a4a] },
  seaeagle: { span: 2.0, long: 0.75, wing: 0.9, chord: 0.4, tail: 0.2, fork: 0.5, bill: 0.06, neck: 0.1, fat: 0.14, mark: 2, c: [0x6a6e72, 0xf0eee8, 0x8a8e92, 0x5a5650] },
  hornbill: { span: 1.55, long: 1.15, wing: 0.95, chord: 0.38, tail: 0.38, bill: 0.17, neck: 0.12, fat: 0.1, mark: 1, c: [0x1a1a1c, 0xd8d0c0, 0x18181a, 0xd8b23a] },
  bat: { span: 0.28, long: 0.09, wing: 0.55, chord: 0.52, tail: 0.1, bill: 0.02, neck: 0.02, fat: 0.24, sort: 3, c: [0x2a211b, 0x33281f, 0x1c1613, 0x1a1411] },
  swift: { span: 0.35, long: 0.15, wing: 0, chord: 0.2, tail: 0.22, fork: 0.15, bill: 0.02, neck: 0.02, fat: 0.15, mark: 0, c: [0x1d1b1c, 0x2b2728, 0x232021, 0x121112] },
  fox: { span: 0.95, long: 0.24, wing: 0.5, chord: 0.46, tail: 0.02, bill: 0.05, neck: 0.07, fat: 0.24, sort: 3, c: [0x2c1b11, 0x5a3820, 0x1d1613, 0x2a1b13] },
  butterfly: { span: 0.075, long: 0.028, wing: 1, chord: 1.15, tail: 0.02, bill: 0.02, neck: 0.02, fat: 0.1, sort: 1, mark: 3, c: [0x2a1d14, 0xe8a23a, 0xe08a22, 0x15110e] },
  white: { span: 0.055, long: 0.02, wing: 1, chord: 1.1, tail: 0.02, bill: 0.02, neck: 0.02, fat: 0.1, sort: 1, c: [0x3a362e, 0xe8e6c8, 0xe6e2a8, 0x2a2822] },
  blue: { span: 0.11, long: 0.034, wing: 1, chord: 1.2, tail: 0.02, bill: 0.02, neck: 0.02, fat: 0.1, sort: 1, mark: 3, c: [0x14120f, 0x3a88c8, 0x1c5a9a, 0x0e0e12] },
  dragonfly: { span: 0.085, long: 0.062, wing: 0.85, chord: 0.5, tail: 0.02, bill: 0.01, neck: 0.05, fat: 0.07, sort: 2, c: [0xa03018, 0x7a2a18, 0xc8ccc4, 0x3a1a12] },
  moth: { span: 0.045, long: 0.018, wing: 0.9, chord: 0.95, tail: 0.02, bill: 0.02, neck: 0.02, fat: 0.17, sort: 1, c: [0x8a7a62, 0xa8987c, 0x9a8a70, 0x5a4e40] },
}; // prettier-ignore
export const looks = Object.keys(LOOK),
  span = (id) => LOOK[id].span;
const at = Object.fromEntries(looks.map((k, i) => [k, i]));
// long in metres; deep, wide: shares of the length; stripes: 1 bars 2 bands 3 lines 4 scales 5 flank line
const FISH = {
  fry: { long: 0.05, deep: 0.2, wide: 0.12, mark: 5, c: [0x6a6a50, 0xd8d8c8, 0x8a8a70, 0x2a2a20] },
  barb: { long: 0.24, deep: 0.32, wide: 0.13, mark: 4, c: [0x8a8a72, 0xd8d6c8, 0xb8743c, 0x3a3a30] },
  catfish: { long: 0.6, deep: 0.2, wide: 0.15, mark: 0, c: [0x4a4e56, 0xb8bab8, 0x3c4046, 0x24262a] },
  sergeant: { long: 0.15, deep: 0.5, wide: 0.14, mark: 1, c: [0xd2cc9a, 0xe4e4de, 0x9aa08a, 0x1c1e26] },
  banner: { long: 0.17, deep: 0.62, wide: 0.12, mark: 2, c: [0xeae2c8, 0xf0ece0, 0xe8c84a, 0x15151a] },
  butterflyfish: { long: 0.14, deep: 0.6, wide: 0.11, mark: 3, c: [0xe8bc36, 0xeed890, 0xe8b428, 0x1a1a20] },
  parrot: { long: 0.38, deep: 0.36, wide: 0.16, mark: 4, c: [0x2f9c98, 0x5fc0a8, 0xd06a8a, 0x1f6a88] },
  fusilier: { long: 0.22, deep: 0.24, wide: 0.13, mark: 5, c: [0x2f7cb0, 0xe0c4b8, 0xe8d048, 0xe8d048] },
  snapper: { long: 0.26, deep: 0.36, wide: 0.15, mark: 5, c: [0xd8b84a, 0xe8dcc0, 0xe0b830, 0x4a86b8] },
  anthias: { long: 0.09, deep: 0.36, wide: 0.13, mark: 0, c: [0xe86a24, 0xf0a070, 0xd8486a, 0x8a2a30] },
  barracuda: { long: 0.9, deep: 0.13, wide: 0.1, mark: 1, c: [0x5a6a74, 0xdfe4e4, 0x6a767c, 0x46545e] },
  damsel: { long: 0.07, deep: 0.45, wide: 0.15, mark: 0, c: [0x2456c8, 0x3a6ad8, 0x2450b0, 0x122a60] },
}; // prettier-ignore
export const fishes = Object.keys(FISH);
const fishAt = Object.fromEntries(fishes.map((k, i) => [k, i]));
const table = (L, f) => {
  const a = L.flatMap(f).map((q) => new THREE.Vector4(...q));
  return v(a);
};
const uFly = table(Object.values(LOOK), (s) => [
  [s.span, s.long, s.wing, s.chord],
  [s.tail, s.fork || 0, s.legs || 0, s.bill],
  [s.fat, s.sort || 0, s.neck, s.mark || 0],
  s.c,
]);
const uFish = table(Object.values(FISH), (s) => [[s.long, s.deep, s.wide, s.mark], s.c]);

// ---- the two bodies: position holds places in shares, aPart which part it is ----
const quads = (R, C, f, P, T, I, part) => {
  const o = P.length / 3;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) (P.push(...f(i / R, j / C)), T.push(part));
  for (let i = 0; i < R; i++)
    for (let j = 0; j < C; j++) ((a) => I.push(a, a + 1, a + C + 2, a, a + C + 2, a + C + 1))(o + i * (C + 1) + j);
};
function flyer(fine) {
  const P = [],
    T = [],
    I = [],
    U = fine ? [0, 0.045, 0.09, 0.15, 0.22, 0.32, 0.45, 0.6, 0.78, 1] : [0, 0.14, 0.42, 1];
  quads(U.length - 1, fine ? 7 : 3, (u, a) => [U[Math.round(u * (U.length - 1))], a, 0], P, T, I, 0);
  for (const s of [1, -1]) quads(fine ? 6 : 2, fine ? 3 : 1, (a, c) => [a, c, s], P, T, I, 1);
  quads(1, fine ? 4 : 2, (t, w) => [t, w * 2 - 1, 0], P, T, I, 2);
  for (const s of fine ? [1, -1] : [1]) quads(1, 1, (t, w) => [t, w * 2 - 1, s], P, T, I, 3);
  return [P, T, I];
}
function fishBody() {
  const P = [],
    T = [],
    I = [];
  quads(7, 6, (u, a) => [u, a, 0], P, T, I, 0);
  quads(1, 2, (t, w) => [t, w * 2 - 1, 0], P, T, I, 1); // tail
  quads(3, 1, (t, w) => [t, w, 1], P, T, I, 2); // back fin
  quads(2, 1, (t, w) => [t, w, -1], P, T, I, 2); // belly fin
  return [P, T, I];
}
const COLOUR = `vec3 colour(float c) { c = floor(c + .5); vec3 q = vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255.; return q * q; }
float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }`;
const FLY_VS = `
precision highp float;
attribute float aPart;
attribute vec4 iA, iB, iC; // place from uAt, size; yaw, pitch, bank, beat of the wings (-1 to 1); look, how open, seed, head down
uniform vec3 uAt;
uniform vec4 uL[${looks.length * 4}];
uniform float uPx;
varying vec3 vP, vN, vQ;    // vQ: part, along the wing or body, across
flat varying vec4 vS;       // sort, mark, seed, open
flat varying vec3 vC0, vC1, vC2, vC3;
${COLOUR}
void main() {
  int k = int(iC.x + .5) * 4;
  vec4 A = uL[k], B = uL[k + 1], C = uL[k + 2], K = uL[k + 3];
  float L = A.y, S = A.x * .5, open = iC.y, u = position.x, w = position.y, sd = iC.z, sort = C.y;
  vec3 p = vec3(0.), n = vec3(0., 1., 0.);
  float r = C.x * L * .5 * (1. + .6 * (1. - open) * step(B.y, -1.)); // a swallow on a wire fluffs itself up
  // never thinner than a pixel, or a cloud of swallows sixty metres up dissolves in the sky: far off the wings are broader and the body thicker
  vec3 e = iA.xyz + uAt - cameraPosition;
  float pix = min(length(e), 500.) * uPx / iA.w, bird = 1. - step(.5, sort) * step(sort, 2.5);
  float big = iA.w * max(1., pix * mix(2.2, 5.5, bird) / A.x);
  pix *= iA.w / big;
  A.w *= mix(1., clamp(pix * 2.6 / (A.w * S), 1., 3.), bird * open);
  r *= mix(1., clamp(pix * .9 / r, 1., 3.), bird);
  // what stands up although the body is tilted: the neck of a heron, everybody's legs
  mat2 level = mat2(cos(iB.y), -sin(iB.y), sin(iB.y), cos(iB.y));
  if (aPart < .5) {
    // bill, head, neck, breast, belly, root of the tail
    float e = B.w / .09, b = L * (1. - B.x * .8);
    float q = u < .1 ? mix(.02, .14, u / .1) : u < .22 ? .62 * sqrt(max(0., 1. - pow((u - .16) / .075, 2.))) + .12 : 0.;
    float t = clamp((u - .1) / .9, 0., 1.), body = sqrt(max(0., t * (1. - t))) * 2. * (1.15 - .3 * t);
    q = max(q, body * smoothstep(.10, .10 + C.z * 1.6 + .02, u));
    if (sort > .5) q = u < .05 ? .3 : .55 + .45 * step(u, .5) * step(sort, 2.5) - .25 * u;
    if (B.z > .2 && u > .3) q *= mix(1.9, 1., open); // folded wings and loose feathers
    float a = w * 6.2832;
    n = vec3(0., cos(a), sin(a));
    p = vec3(L * .5 - u * b - (u < .1 ? 0. : 0.) + (u < .001 ? L * max(0., B.w - .06) : 0.), 0., 0.) + n * r * q * vec3(1., 1.08, 1.);
    // a perched bird holds its head up
    float up = (1. - open) * step(sort, .5) * (1. - smoothstep(.0, .5, u));
    p.y += up * r * 1.1 * (1. - 2.2 * iC.w);
    p.x -= up * L * .1;
    if (B.z > .2 && u < .43) {
      // a heron: from the shoulder up along the neck, the head, the bill ahead; or all of it down to the grass
      float t = clamp((.42 - u) / .28, 0., 1.), b = clamp((.14 - u) / .14, 0., 1.);
      vec2 sh = vec2(.13, .05) * L, hd = mix(vec2(.21, .42), vec2(.50, -.36), iC.w) * L, tip = hd + mix(vec2(.17, -.02), vec2(.08, -.15), iC.w) * L;
      vec2 c = b > 0. ? mix(hd, tip, b) : mix(sh, hd, t) + vec2(.05 * sin(t * 6.28) * L, 0.), d = normalize(b > .5 ? tip - hd : hd - sh);
      float thick = b > 0. ? mix(.033, .006, b) : mix(q * r / L, .026, smoothstep(0., .55, t));
      vec3 stand = vec3(level * (c + vec2(-d.y, d.x) * n.y * thick * L), n.z * thick * L);
      p = mix(stand, p, open);
    }
  } else if (aPart < 1.5) {
    float side = position.z, s = u, c = w, ch = A.w * S;
    // outline: from pointed and swept to broad and fingered
    float lead = ch * mix(.10 * sin(s * 2.6) - .75 * s * s, .06 * sin(s * 3.) - .22 * s * s * s, A.z), trail = lead - ch * mix(pow(1. - s, .75) + .06, pow(max(0., 1. - pow(s, 3.5)), .5) * (1. - .15 * s) + .05, A.z);
    if (sort > .5 && sort < 2.5) { lead = ch * (.42 + .18 * s); trail = -ch * (.55 - .3 * s) * (1. - .55 * smoothstep(.55, 1., s)); if (c > .3 && c < .8) trail += ch * .0; }
    if (sort > 2.5) trail += ch * .22 * abs(sin(s * 9.4)) * step(.05, s); // the scallops of a skin wing
    float x = mix(lead, trail, c) + L * (sort > .5 ? .12 : .10);
    float a1 = iB.w * (sort > .5 && sort < 1.5 ? 1. : .75), a2 = a1 - (iB.w > 0. ? .15 : .75) * abs(iB.w) * step(sort, .5) - .1 * step(sort, .5);
    float s1 = min(s, .45), s2 = max(0., s - .45);
    vec3 o = vec3(x, r * .5 + S * (sin(a1) * s1 + sin(a2) * s2), side * (r * .5 + S * (cos(a1) * s1 + cos(a2) * s2)));
    // folded along the body like a closed fan
    float ang = mix(2.05, .25, c) * side, rr = r * (1.12 - .5 * s);
    vec3 f = vec3(L * (.26 - .78 * s), rr * cos(ang) + r * .05, rr * sin(ang) * 1.02);
    if (sort > .5 && sort < 2.5) f = vec3(x, S * s, side * .06 * S * s);
    if (sort > 2.5) f = vec3(L * (.30 - .86 * s), rr * 1.25 * cos(ang * 1.35), rr * 1.25 * sin(ang * 1.35)); // a bat wraps itself up
    p = mix(f, o, smoothstep(0., 1., open));
    n = vec3(0.);
  } else if (aPart < 2.5) {
    float t = u, len = B.x * L * step(sort, .5) + .001;
    float fan = mix(.35, 1., open);
    p = vec3(-L * .5 + B.x * L * .75 - t * len * (1. - B.y * .5 * abs(w) * t * (B.y < 0. ? 1. : .6) * (B.y < 0. ? 1. : 1.)), r * .12, w * mix(.45 * r, len * .42 * fan, t));
    n = vec3(0.);
  } else {
    float len = B.z * L, side = position.z;
    // in flight behind the tail, on the ground under the body
    vec3 a = vec3(-L * .3 - u * (L * .2 + len), -r * .2, side * r * .25 + w * .012 * L), b = vec3(-L * .02 + w * .012 * L, -r * .6 - u * max(len * 1.25, L * .22), side * r * .4);
    if (B.z > .2) b.y = -r * .6 - u * L * .6; // down to the ground
    b.xy = level * b.xy;
    p = mix(b, a, open) * step(sort, .5);
    n = vec3(0.);
  }
  float cy = cos(iB.x), sy = sin(iB.x), cp = cos(iB.y), sp = sin(iB.y), cb = cos(iB.z), sb = sin(iB.z);
  mat3 M = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(cp, sp, 0., -sp, cp, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cb, sb, 0., -sb, cb);
  p = M * p * big;
  vP = iA.xyz + p;
  vN = M * n;
  vQ = vec3(aPart, u, w);
  vS = vec4(sort, C.w, sd, open);
  float tone = .82 + .36 * h1(sd * 91.7);
  vC0 = colour(K.x) * tone;
  vC1 = colour(K.y) * (.9 + .2 * h1(sd * 37.1));
  vC2 = colour(K.z) * tone;
  vC3 = colour(K.w);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p + e), 1.);
}`;
// The swallows of a roost (`roost` in flocks.js) get their place from the clock alone: iP: how far on its way when `uT` was 0, speed, two phases;
// iQ: how wide its rounds are, when it settles, when it comes, bank; iR: wing beat, beats a second, gliding, seed; iS: its seat, which way it looks
// Thirteen pixels wide at the least: the lens softens the sky, and smaller ones would be gone
const CLOUD_VS = FLY_VS.replace('mix(2.2, 5.5, bird)', '13.')
  .replace(
    /attribute vec4 iA, iB, iC;.*/,
    () => `attribute vec4 iP, iQ, iR, iS;
uniform vec3 uSite, uMid; // the middle of the roost from uAt; the middle of the cloud from there
uniform vec4 uT;          // seconds since the phases were taken, share on the wires, share in the air, every three seconds another number
vec4 iA, iB, iC;`,
  )
  .replace(
    'void main() {',
    () => `bool flock() {
  float t = uT.x;
  iC = vec4(${at.swallow}., 1., iR.w, 0.);
  if (uT.y >= iQ.y) {
    iA = vec4(uSite.x + iS.x, uSite.y + iS.y, uSite.z + iS.z, .94 + .12 * iR.w);
    float f = step(.965, h1(iR.w * 917. + uT.w)); // some flap their wings and squabble
    iB = vec4(iS.w, .88, 0., f * .5 * sin(t * 40.));
    iC.y = f * .5;
    return length(iA.xyz) >= ${REACH.toFixed(1)}; // nearer ones: sitters() in flocks.js
  }
  float u = iP.x + iP.y * t, p = iP.z, q = iP.w, r = .85 * iQ.x;
  float k1 = u + p, k2 = 2.3 * u + q, k3 = .83 * u + q, k4 = 2.9 * u + p, k5 = 1.3 * u + p, k6 = 4.1 * u + q;
  iA = vec4(uSite + uMid + vec3(r * (sin(k1) + .5 * sin(k2)), min(1., iQ.x / 30.) * (17. + 61. * (.5 + .32 * sin(k5) + .18 * sin(k6))), r * (cos(k3) + .42 * sin(k4))), 1.);
  vec2 way = vec2(cos(k1) + 1.15 * cos(k2), 1.218 * cos(k4) - .83 * sin(k3));
  float g = smoothstep(-.02, .22, sin(iR.z + .9 * t));
  iB = vec4(atan(-way.y, way.x + 1e-6), .45 * cos(k5), .4 * sin(iQ.w + t), sin((iR.x + iR.y * t) * 6.2831853) * .7 * (1. - g) + .16 + .02 * g);
  return iQ.z < uT.z;
}
void main() {
  bool here = flock();`,
  )
  .replace(/\}\s*$/, '  if (!here) gl_Position = vec4(2., 2., 2., 1.);\n}');
// Flying foxes that leave: off() in flocks.js, the same sums. Nine pixels wide at the least, or the stream is lost against the evening sky
const EXODUS_VS = FLY_VS.replace('mix(2.2, 5.5, bird)', '12.')
  .replace(
    /attribute vec4 iA, iB, iC;.*/,
    () => `attribute vec4 iP, iQ, iR, iS;
uniform vec3 uSite;
uniform vec4 uT; // seconds since the numbers were taken, seconds since the first left or until the last is back, 1: they leave, -1: they come home
vec4 iA, iB, iC;
vec3 off(float g) {
  float k = max(0., g - iQ.x), away = k < 9. ? k * k / 18. : k - 4.5, a = iP.w + iP.z * (g - away), d = 7.5 * away;
  float to = iS.w > 0. ? 1.6 : -.6, lane = iQ.z, u = cos(to), v = sin(to);
  vec2 q = iP.y * vec2(cos(a) - cos(iP.w), sin(a) - sin(iP.w));
  float side = (lane * (11. + .035 * d) - (q.y + iS.z) * u + (q.x + iS.x) * v) * smoothstep(0., 260., d) + 45. * sin(d / 170.) * smoothstep(0., 400., d);
  return vec3(q.x + d * u - side * v, -1.5 * sin(3.14159 * min(1., g / 3.)) + iQ.y * smoothstep(2., 16., g) + .03 * d
    + 5. * sin(d / 90. + lane) * smoothstep(0., 200., d) + .5 * sin(uT.x * .7 + iQ.w), q.y + d * v + side * u);
}`,
  )
  .replace(
    'void main() {',
    () => `bool flock() {
  float g = mod(iP.x + uT.z * uT.x, ${LAP}.);
  vec3 a = off(g), w = (off(g + .3) - a) * uT.z;
  iA = vec4(uSite + iS.xyz + a, iR.w);
  iB = vec4(atan(-w.z, w.x + 1e-6), clamp(atan(w.y, max(1., length(w.xz))), -.5, .5), .12 * sin(uT.x * .6 + iQ.w), sin((iR.x + iR.y * uT.x) * 6.2831853) * ${BEAT.fox[1]} + .1);
  iC = vec4(${at.fox}., 1., iR.z, 0.);
  return g < uT.y && uT.y - g < 1150.;
}
void main() {
  bool here = flock();`,
  )
  .replace(/\}\s*$/, '  if (!here) gl_Position = vec4(2., 2., 2., 1.);\n}');
// Birds of prey on their way south (`passage` in flocks.js): they climb in one column of warm air after the other and glide from the top of each to the
// foot of the next. iP: how far on its way when uT was 0, how wide it circles, how fast it turns, where it begins; iQ: metres above the foot of the
// column, how far it climbs, size, seed; iR: wing beat, beats a second. uCol: the columns, and where they come from and go to
const PASSAGE_VS = FLY_VS.replace('mix(2.2, 5.5, bird)', '7.')
  .replace(
    /attribute vec4 iA, iB, iC;.*/,
    () => `attribute vec4 iP, iQ, iR, iS;
uniform vec3 uSite;
uniform vec4 uT, uCol[${STOPS}];
vec4 iA, iB, iC;
// s seconds after it came to column k: before 0 it is still coming, after RISING already gone
vec3 ring(int k, float s) {
  const float C = ${RISING}.;
  float on = clamp(s, 0., C), out_ = s < 0. ? -5. * (1. - exp(s / 5.)) : s > C ? 5. * (1. - exp((C - s) / 5.)) : 0.;
  float a = iP.w + iP.z * (on + out_) + float(k) * 2.4, r = iP.y * (1. + .25 * sin(s * .11 + iP.w));
  return uCol[k].xyz + vec3(r * cos(a), iQ.x + iQ.y * on / C, r * sin(a));
}
vec3 way(float g, out float round_) {
  const float C = ${RISING}., G = ${GLIDE}.;
  float n = clamp(floor(g / (C + G)), 0., ${STOPS - 2}.), f = g - n * (C + G);
  int k = int(n);
  round_ = smoothstep(G - 5., G + 3., f) + 1. - smoothstep(0., 4., f);
  if (f >= G) return ring(k + 1, f - G);
  float q = f / G, m = q * q * (3. - 2. * q);
  vec3 a = ring(k, C + f), b = ring(k + 1, f - G);
  return mix(a, b, mix(q, m, .6)) + vec3(iS.x, iS.y, iS.z) * sin(3.14159 * q);
}`,
  )
  .replace(
    'void main() {',
    () => `bool flock() {
  float g = mod(iP.x + uT.x, ${LONG}.), r0, r1;
  vec3 a = way(g, r0), w = way(min(g + .3, ${LONG}. - .01), r1) - a;
  iA = vec4(uSite + a, iQ.z * smoothstep(0., 9., g) * smoothstep(${LONG}., ${LONG}. - 9., g));
  // on still wings nearly always; a few beats now and then, more of them between the columns
  float beat = smoothstep(.72, .9, sin(uT.x * .37 + iQ.w * 40.) - .25 * r0);
  iB = vec4(atan(-w.z, w.x + 1e-6), clamp(atan(w.y, max(1., length(w.xz))), -.3, .3), .5 * sign(iP.z) * r0 + .08 * sin(uT.x * .8 + iQ.w * 30.), beat * .5 * sin((iR.x + iR.y * uT.x) * 6.2831853) + .1);
  iC = vec4(${at.hawk}., 1., iQ.w, 0.);
  return true;
}
void main() {
  bool here = flock();`,
  )
  .replace(/\}\s*$/, '  if (!here) gl_Position = vec4(2., 2., 2., 1.);\n}');
const FLY_FS = `
uniform vec3 uAt;
varying vec3 vP, vN, vQ;
flat varying vec4 vS;
flat varying vec3 vC0, vC1, vC2, vC3;
void main() {
  vec3 P = vP + uAt, V = normalize(uCam - P), F = normalize(cross(dFdx(vP), dFdy(vP)));
  if (dot(F, V) < 0.) F = -F;
  float part = vQ.x, u = vQ.y, w = vQ.z, mark = vS.y, sort = vS.x, thin = 0.;
  vec3 N = part < .5 ? normalize(vN) : F, a;
  bool below = F.y < 0.;
  if (part < .5) {
    float under = smoothstep(.22, .34, min(w, 1. - w));
    a = mix(vC0, vC1, under);
    if (sort < .5 && u < .085) a = vC3;
    if (mark > 3.5 && mark < 4.5) a = mix(a, u < .24 ? vec3(.28, .07, .03) : vC0, under * step(.12, u) * step(u, .30));
    if (sort > 1.5 && sort < 2.5) a *= .7 + .5 * step(.5, fract(u * 9.));
  } else if (part < 1.5) {
    a = below ? mix(vC2, vC1, .55) : mix(vC0, vC2, smoothstep(.0, .5, max(u, w)));
    if (sort < .5) a *= .86 + .2 * smoothstep(.2, .5, abs(fract(u * 9. + w * 1.5) - .5));
    if (mark > .5 && mark < 1.5) a = mix(a, vec3(.75), smoothstep(.1, .05, abs(w - (sort < .5 ? .55 : .5))) * .8 * step(.12, u));
    if (mark > 1.5 && mark < 2.5) a = mix(a, vec3(.02), smoothstep(.72, .86, u) * .85 + .4 * smoothstep(.85, 1., w));
    if (mark > 4.5) a = mix(a, vec3(.72), smoothstep(.55, .62, u) * smoothstep(.86, .8, u) * smoothstep(.2, .35, w) * .95);
    if (sort > .5 && sort < 1.5) {
      // dark border and veins, a row of pale dots along it
      float e = max(smoothstep(.80, .92, u), smoothstep(.86, .95, w));
      a = mix(below ? vC1 : vC2, vC3, e * .85);
      if (mark > 2.5) { a = mix(a, vC3, .7 * smoothstep(.09, .04, abs(fract(w * 4. + u * .8) - .5))); a = mix(a, vec3(.7), smoothstep(.25, .1, length(vec2(fract(w * 7.) - .5, (u - .9) * 6.)))); }
      thin = .6;
    } else if (sort > 1.5 && sort < 2.5) {
      if (abs(w - .5) < .07 + .04 * u && u > .06) discard;
      if (ign() > .55) discard;
      thin = .8;
    } else thin = sort > 2.5 ? .5 : .35;
  } else if (part < 2.5) a = below ? vC1 * .8 : vC0;
  else a = vC3;
  vec3 c = lit(a, N, P, .75, 0., .03, 1.);
  c += a * uSunCol * thin * max(dot(-N, uSun), 0.) * .5;
  // against the sky, seen from below, nothing but a dark shape, and the haze takes it only far out: bats, and the clouds of swallows
  float far = length(uCam - P), dark = smoothstep(20., 60., far) * smoothstep(1100., 400., far);
#ifdef SKY
  if (sort < .5) c = mix(c, min(c, vec3(.03) * uSkyCol), dark * smoothstep(.0, .15, (P.y - uCam.y) / far));
#endif
  if (sort > 2.5) c = mix(c, min(c, a * uSkyCol * .15), dark);
  gl_FragColor = vec4(c, 1.);
}`;
const SKY = '\n#define SKY\n' + FLY_FS;
const FISH_VS = `
precision highp float;
attribute float aPart;
attribute vec4 iA, iB, iC; // place from uAt, size; yaw, pitch, phase of the tail, strength; look, seed, height of the surface from uAt, how clear
uniform vec3 uAt;
uniform vec4 uL[${fishes.length * 2}];
varying vec3 vP, vN, vQ;
varying float vWay;
flat varying vec4 vS;
flat varying vec3 vC0, vC1, vC2, vC3;
${COLOUR}
${THROUGH}
void main() {
  int k = int(iC.x + .5) * 2;
  vec4 A = uL[k], K = uL[k + 1];
  float L = A.x, u = position.x, w = position.y;
  vec3 p, n = vec3(0.);
  float back = pow(max(0., sin(3.1416 * pow(u * .97 + .015, .62))), .8) * (1. - .55 * smoothstep(.7, 1., u));
  if (aPart < .5) {
    float a = w * 6.2832, e = back * (1. - .75 * smoothstep(.8, 1., u));
    n = normalize(vec3(.5 - u, cos(a) * A.z, sin(a) * A.y));
    p = vec3(L * (.5 - u * .85), cos(a) * e * A.y * L * .5, sin(a) * e * A.z * L * .5);
  } else if (aPart < 1.5) p = vec3(L * (-.34 - u * (.12 + .1 * abs(w))), w * L * A.y * mix(.12, .52, u), 0.);
  else { float s = mix(.25, .8, u) + (position.z < 0. ? .15 * (1. - u) : 0.), e = pow(sin(3.1416 * pow(s, .62)), .8); p = vec3(L * (.5 - s * .85 - w * .08), position.z * A.y * L * (.46 * e + w * .16 * (1. - .4 * u)), 0.); }
  float s = .5 - p.x / L, ang = sin(iB.z - s * 5.) * iB.w * s * s;
  p.z += ang * L * .22;
  float cy = cos(iB.x), sy = sin(iB.x), cp = cos(iB.y), sp = sin(iB.y);
  mat3 M = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(cp, sp, 0., -sp, cp, 0., 0., 0., 1.);
  p = M * p * iA.w;
  vP = iA.xyz + p;
  vN = M * n;
  vQ = vec3(aPart, u, w);
  vS = vec4(A.w, iC.y, iC.w, 0.);
  float tone = .85 + .3 * h1(iC.y * 91.7);
  vC0 = colour(K.x) * tone; vC1 = colour(K.y) * tone; vC2 = colour(K.z) * tone; vC3 = colour(K.w);
  vec3 off = uAt - cameraPosition;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * through(vP + off, iC.z + off.y, vWay), 1.);
}`;
const FISH_FS = `
uniform vec3 uAt;
varying vec3 vP, vN, vQ;
varying float vWay;
flat varying vec4 vS;
flat varying vec3 vC0, vC1, vC2, vC3;
${DEEP}
void main() {
  vec3 P = vP + uAt, V = normalize(uCam - P), N = vQ.x < .5 ? normalize(vN) : normalize(cross(dFdx(vP), dFdy(vP))), a;
  if (vQ.x > .5 && dot(N, V) < 0.) N = -N;
  float u = vQ.y, v = min(vQ.z, 1. - vQ.z) * 2., m = vS.x;
  if (vQ.x > .5) a = vC2 * (.75 + .4 * smoothstep(.2, .8, fract(u * 6.)));
  else {
    a = mix(vC0, vC1, smoothstep(.35, .75, v));
    if (m > .5 && m < 1.5) a = mix(a, vC3, smoothstep(.2, .5, sin(u * 33. - 1.2)) * step(.18, u));
    else if (m > 1.5 && m < 2.5) a = mix(a, vC3, max(smoothstep(.03, 0., abs(u - .24) - .07), smoothstep(.03, 0., abs(u - .72) - .08)));
    else if (m > 2.5 && m < 3.5) a = mix(a, vC3, max(.5 * smoothstep(.3, .6, sin((u * 1.2 + v * .6) * 50.)) * step(.22, u), smoothstep(.02, 0., abs(u - .11) - .03)));
    else if (m > 3.5 && m < 4.5) a *= .8 + .4 * smoothstep(.2, .5, length(fract(vec2(u * 22., v * 9. + .5 * floor(u * 22.))) - .5));
    else if (m > 4.5) a = mix(a, vC3, smoothstep(.05, 0., abs(v - .4) - .05));
    // the eye
    vec2 e = vec2((u - .1) * 1.6, v - .42) * vec2(1., .35);
    a = mix(a, vec3(.004), smoothstep(.03, .02, length(e)));
  }
  vec3 c = lit(a, N, P, .3, 0., .045, 1.);
  if (sunk(vWay, vS.z, c)) discard;
  gl_FragColor = vec4(c, 1.);
}`;
const GLOW_VS = `
precision highp float;
attribute vec4 iA; // place from uAt, strength
uniform vec3 uAt;
uniform float uPx;
varying vec2 vQ;
varying float vI;
void main() {
  vec3 e = iA.xyz + uAt - cameraPosition;
  float d = length(e), r = max(.045, d * uPx * 4.2); // the bright heart is a fifth of it: about a pixel, however far
  vQ = position.xy;
  vI = iA.w * min(1., .045 * .045 / (r * r) * 30.);
  gl_Position = projectionMatrix * (vec4(mat3(viewMatrix) * e, 1.) + vec4(position.xy * r, 0., 0.));
  // its light finds a way past the leaf in front of it: as deep as if it were a metre nearer
  vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * e * (1. - min(1., .3 * d) / d), 1.);
  gl_Position.z = q.z / q.w * gl_Position.w;
}`;
const GLOW_FS = `
varying vec2 vQ;
varying float vI;
void main() {
  float d = dot(vQ, vQ);
  gl_FragColor = vec4(vec3(.55, 1., .16) * vI * (exp(-d * 22.) * 3. + exp(-d * 4.) * .25) * step(d, 1.), 0.);
}`;

// ---- the lists ----
const uAt = v(new THREE.Vector3()),
  uPx = v(0.001);
class Herd {
  constructor([P, T, I], max, keys, vs, fs, uniforms, how, wrap = moving) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    if (T) g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(T), 1));
    g.setIndex(I);
    this.rows = rows(g, keys, max);
    this.g = g;
    this.max = max;
    this.tris = I.length / 3;
    this.n = 0;
    const o = (this.o = new THREE.Mesh(g, wrap(mat(vs, fs, { uAt, uPx, ...uniforms }, how))));
    o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
    ashore(o); // joins the scene with the first of them: until then nobody makes its program
  }
  end(stat) {
    if (this.n && !this.o.parent) scene.add(this.o);
    this.o.visible = this.n > 0;
    this.g.instanceCount = this.n;
    if (!this.n) return;
    this.rows.fresh(this.n);
    stat.tris += this.n * this.tris;
    stat.calls++;
  }
}
class Cloud {
  constructor(max, fs, uniforms, how, vs = CLOUD_VS) {
    this.u = { uSite: v(new THREE.Vector3()), uMid: v(new THREE.Vector3()), uT: v(new THREE.Vector4()) };
    this.herd = new Herd(flyer(false), max, ['iP', 'iQ', 'iR', 'iS'], vs, fs, { ...uniforms, ...this.u }, how);
    this.birds = null;
    this.from = 0;
  }
  put(site, { rows, birds, sit, air }, t) {
    const { herd, u } = this,
      d = t - this.from;
    // what each is like goes over once, and again every five minutes, before the numbers grow too large for the card
    if (this.birds !== birds || d < 0 || d > 300) {
      ((this.birds = birds), (this.from = t));
      const { a } = herd.rows;
      this.n = Math.min(herd.max, birds.length);
      for (let i = 0; i < this.n; i++) {
        const b = birds[i],
          [way, beat, glide, bank] = phases(b, t);
        a.set([way, b.a * 1.5, b.p, b.q], i * 16);
        a.set([b.R, b.when, b.air, bank], i * 16 + 4);
        a.set([beat, 6 * b.fast, glide, b.tone], i * 16 + 8);
        a.set([b.x, b.y, b.z, b.side], i * 16 + 12);
      }
      herd.rows.fresh(this.n);
    }
    u.uSite.value.set(site.x - eye.x, -eye.y, site.z - eye.z);
    u.uMid.value.set(rows.x, site.y, rows.z);
    u.uT.value.set(t - this.from, sit, air, Math.floor(t / 3) % 997);
    herd.n = this.n;
  }
  end(stat) {
    const { herd } = this;
    if (herd.n && !herd.o.parent) scene.add(herd.o);
    herd.o.visible = herd.n > 0;
    herd.g.instanceCount = herd.n;
    if (!herd.n) return;
    stat.tris += herd.n * herd.tris;
    stat.calls++;
  }
}
class Exodus extends Cloud {
  put(site, { birds, show, k }, t) {
    const { herd, u } = this,
      d = t - this.from;
    if (this.birds !== birds || this.k !== k || d < 0 || d > 300) {
      Object.assign(this, { birds, k, from: t, n: Math.min(herd.max, birds.length) });
      const { a } = herd.rows,
        whole = (x, n) => ((x % n) + n) % n;
      for (let i = 0; i < this.n; i++) {
        const b = birds[i],
          hz = BEAT.fox[0] * b.rate;
        a.set([whole(b.lap + k * t, LAP), b.ring, b.turn, b.first], i * 16);
        a.set([b.stay, b.over, b.lane, whole(t * 0.7 + b.s, 2 * Math.PI)], i * 16 + 4);
        a.set([whole(t * hz + b.phase, 1), hz, b.seed, b.size], i * 16 + 8);
        a.set([b.x, b.y, b.z, b.to > 0 ? 1 : 0], i * 16 + 12);
      }
      herd.rows.fresh(this.n);
    }
    u.uSite.value.set(site.x - eye.x, -eye.y, site.z - eye.z);
    u.uT.value.set(t - this.from, show, k, 0);
    herd.n = this.n;
  }
}
class Passage extends Cloud {
  constructor(max, fs, uniforms, how) {
    const cols = Array.from({ length: STOPS }, () => new THREE.Vector4());
    super(max, fs, { ...uniforms, uCol: v(cols) }, how, PASSAGE_VS);
    this.cols = cols;
  }
  put(cols, birds, t) {
    const { herd, u } = this,
      d = t - this.from;
    if (this.birds !== birds || d < 0 || d > 300) {
      Object.assign(this, { birds, from: t, n: Math.min(herd.max, birds.length) });
      const { a } = herd.rows;
      for (let i = 0; i < this.n; i++) {
        const b = birds[i];
        a.set(
          [
            (((b.lap + t) % LONG) + LONG) % LONG,
            b.ring,
            b.turn,
            b.first,
            b.low,
            b.rise,
            b.size,
            b.seed,
            b.beat,
            b.rate,
            0,
            0,
            ...b.off,
            0,
          ],
          i * 16,
        );
      }
      herd.rows.fresh(this.n);
    }
    cols.forEach((c, i) => this.cols[i].set(...c, 0));
    u.uSite.value.set(-eye.x, -eye.y, -eye.z);
    u.uT.value.set(t - this.from, 0, 0, 0);
    herd.n = this.n;
  }
}
let near = null,
  cloud,
  crowd,
  hawks,
  towns = [], // the small roosts of ordinary towns, the first three that ask
  make, // these are made when there is one to be seen
  far,
  fish,
  glows,
  eye = null;
export const stat = { tris: 0, calls: 0, flying: 0, swimming: 0 };
let seen = () => true; // show.seen: nobody is put on the list who is not in the picture
export function init(view) {
  if (view) seen = view;
  if (near) return;
  const k = phone() ? 0.4 : 1,
    two = { side: THREE.DoubleSide };
  near = new Herd(flyer(true), Math.round(260 * k), ['iA', 'iB', 'iC'], FLY_VS, COMMON + FLY_FS, { uL: uFly }, two);
  far = new Herd(flyer(false), Math.round(3200 * k), ['iA', 'iB', 'iC'], FLY_VS, COMMON + FLY_FS, { uL: uFly }, two);
  make = [
    (most, vs) => new (vs ? Exodus : Cloud)(Math.round(most * k), COMMON + SKY, { uL: uFly }, two, vs),
    () => new Cloud(phone() ? 180 : 360, COMMON + SKY, { uL: uFly }, two),
    () => new Passage(phone() ? 1400 : 4312, COMMON + SKY, { uL: uFly }, two),
  ];
  fish = new Herd(fishBody(), Math.round(700 * k), ['iA', 'iB', 'iC'], FISH_VS, COMMON + FISH_FS, { uL: uFish }, two);
  fish.o.renderOrder = 0.6;
  const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }; // prettier-ignore
  glows = new Herd([[-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], null, [0, 1, 2, 0, 2, 3]], Math.round(1400 * k), ['iA'], GLOW_VS, `precision highp float;\n${GLOW_FS}`, {}, add, (m) => m); // prettier-ignore
  glows.o.renderOrder = 2;
}
// tests: those that are made only when there is one to be seen
export const all = () => (
  [near, far, fish, glows].forEach((h) => scene.add(h.o)),
  (cloud ??= make[0](2400)),
  towns.push(make[1]()),
  (crowd ??= make[0](3000, EXODUS_VS)),
  (hawks ??= make[2]())
);
export function begin(camera) {
  eye = camera.position;
  uAt.value.copy(eye);
  uPx.value = (camera.fov * Math.PI) / 180 / renderer.domElement.height;
  near.n = far.n = fish.n = glows.n = 0;
  for (const q of [cloud, crowd, hawks, ...towns]) if (q) q.herd.n = 0;
}
// a roost: what flocks.roost() says of it, and the second of the clock
export function roost(site, r, t, small) {
  // a flock keeps its cloud, or everything would have to go over to the card again
  if (small && towns.length < (phone() ? 1 : 3) && !towns.some((q) => !q.herd.n)) towns.push(make[1]());
  const q = small
    ? (towns.find((q) => q.birds === r.birds && !q.herd.n) ?? towns.find((q) => !q.herd.n))
    : (cloud ??= make[0](2400));
  if (!q) return false;
  q.put(site, r, t);
  return true;
}
// a colony of flying foxes that leaves: what flocks.exodus() says of it
export const exodus = (site, r, t) => (crowd ??= make[0](3000, EXODUS_VS)).put(site, r, t);
// birds of prey that pass: their columns in the scene's metres, and what flocks.passage() says of them
export const passage = (cols, birds, t) => (hawks ??= make[2]()).put(cols, birds, t);
export const roomy = () => near.max + far.max - near.n - far.n;
export function fly(look, x, y, z, yaw, pitch, bank, flap, open, seed, size = 1, down = 0) {
  if (!seen(x, y, z, 1.5 * LOOK[look].span * size)) return;
  x -= eye.x;
  y -= eye.y;
  z -= eye.z;
  const k = at[look],
    d = hypot(x, y, z) / (LOOK[look].span * size);
  let h = d < 70 ? near : far;
  if (h.n >= h.max) h = far;
  if (h.n >= h.max) return;
  const o = h.n++ * 12,
    { a } = h.rows;
  a[o] = x;
  a[o + 1] = y;
  a[o + 2] = z;
  a[o + 3] = size;
  a[o + 4] = yaw;
  a[o + 5] = pitch;
  a[o + 6] = bank;
  a[o + 7] = flap;
  a[o + 8] = k;
  a[o + 9] = open;
  a[o + 10] = seed;
  a[o + 11] = down;
}
// long: the length of this one in metres
export function swim(look, x, y, z, yaw, pitch, phase, seed, long, level, clear = 0.2, strong = 1) {
  if (fish.n >= fish.max || !seen(x, y, z, long)) return;
  const o = fish.n++ * 12,
    { a } = fish.rows;
  a[o] = x - eye.x;
  a[o + 1] = y - eye.y;
  a[o + 2] = z - eye.z;
  a[o + 3] = long / FISH[look].long;
  a[o + 4] = yaw;
  a[o + 5] = pitch;
  a[o + 6] = phase % 6.2831853;
  a[o + 7] = strong;
  a[o + 8] = fishAt[look];
  a[o + 9] = seed;
  a[o + 10] = level - eye.y;
  a[o + 11] = clear;
}
export function glow(x, y, z, strength) {
  if (glows.n < glows.max && seen(x, y, z, 1)) glows.rows.a.set([x - eye.x, y - eye.y, z - eye.z, strength], glows.n++ * 4);
}
export function end() {
  stat.tris = stat.calls = 0;
  stat.flying = near.n + far.n + [cloud, crowd, hawks, ...towns].reduce((n, q) => n + (q?.herd.n ?? 0), 0);
  stat.swimming = fish.n;
  for (const h of [near, far, cloud, crowd, hawks, ...towns, fish, glows]) h?.end(stat);
}
