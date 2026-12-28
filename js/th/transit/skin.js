// What trains, stations, boats and planes look like: one shader for all of them, in two versions: for things of which many are drawn (`many`)
// and for things that stand (`one`). Both are placed from the anchor of their mesh, which lies near the eye, and not from the origin of the
// scene: 40 km out, whole metres of a 32-bit number have only 4 mm steps, and inside a carriage that would shake.
import * as THREE from 'three';
import { mat, G } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { soil } from '../../land/soil.js';
import { K, LIVERIES } from './kinds.js';
import { rgb } from './shape.js';
import { TIE } from './way.js';
import { STEPS } from './steps.js';
const v = (x) => ({ value: x });
export const shared = {
  // four colours to a livery, see kinds.js
  uLiv: v(Object.values(LIVERIES).flatMap((l) => l.map((c) => new THREE.Vector3(...rgb(c).map((q) => (q / 255) ** 2))))),
  uDot: v(0.0015), // how large, seen from the eye, a lamp far away is drawn at least
  uLamp: v(Array.from({ length: 12 }, () => new THREE.Vector4())), // see lamps.js
  uLamps: v(0),
  uUnder: v(0), // 1: in a tunnel under the city (under.js), no sky in the windows
  tText: v(null), // names, numbers and boards (text.js)
  tSoil: soil.tSoil, // the photographed grounds, and the colour of the earth hereabouts
  uEarth: soil.uEarth,
};
const HEAD = `
attribute vec4 aC, aK;
attribute vec2 aS;
varying vec3 vP, vN, vL, vR; // vR: from the eye, for slopes: far from the middle of the scene vP has steps of millimetres
varying vec2 vS;
varying vec4 vC;
flat varying vec4 vK;
uniform float uTime, uNight, uDot;
uniform vec3 uCam;
// A lamp seen as a spot of light that never gets smaller than a dot. seed: 0 on with the lights inside, 1 the headlamps, 2 the tail lamps,
// 3 always, 4 a flash every second, 5 at night, 6 at night and running towards smaller s; more: how large, 1/50 m; s, t: its corner
vec4 lamp(vec4 p, int fl) {
  int w = int(aK.y + .5);
  float on = w == 0 ? float(fl & 1) : w == 1 ? float((fl >> 1) & 1) : w == 2 ? float((fl >> 3) & 1) : 1.;
  if (w == 4) on = float((fl >> 3) & 1) * step(fract(uTime * .85 + aC.a * 3.), .07);
  if (w == 5) on = step(.12, uNight);
  if (w == 7) on = float((fl >> 3) & 1) * step(.5, fract(uTime * .75 + aC.a));
  if (w == 6) on = step(.12, uNight) * step(fract(uTime * 2. + aC.a * 8.), .12);
  float r = max(aK.w * .02, p.w * uDot) * on;
  return p + vec4(aS.x * r * projectionMatrix[0][0], aS.y * r * projectionMatrix[1][1], -.002 * p.w, 0.);
}
`;
// iA: place from the anchor, and the direction (radians to the left from east); iB: nose up, lean to the right, livery, lights and riding
// (bits 1 lit inside, 2 headlamps, 4 the player sits in it, 8 tail lamps, 16 doors open); iC: seed, way travelled, throttle or fan, text row
export const MANY_VS =
  HEAD +
  `
attribute vec4 iA, iB, iC;
uniform vec3 uLiv[${Object.keys(LIVERIES).length * 4}];
flat varying vec4 vI;
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
void main() {
  vec3 p = position, n = normal;
  int k = int(aK.x + .5), fl = int(iB.w + .5);
  if (k == ${K.wheel}) {  // turns with the way travelled; s, t: the place on the wheel
    float r = max(aK.w * .01, .1);
    vec2 q = turn(aS, -iC.y / r);
    p.xy += q - aS;
    n.xy = turn(n.xy, -iC.y / r);
  } else if (k == ${K.blade}) {  // blades of a fan, about the upright axis
    vec2 q = turn(aS, uTime * (11. + 5. * fract(iC.x * 7.3 + aK.y * .137)) * step(.5, float(fl & 1)));
    p.xz += q - aS;
    n.xz = turn(n.xz, uTime * 11.);
  } else if (k == ${K.prop}) {  // an airscrew, about the axis along x
    vec2 q = turn(aS, iC.z);
    p.zy += q - aS;
    n.zy = turn(n.zy, iC.z);
  } else if (k == ${K.rotor}) {  // of a helicopter
    vec2 q = turn(aS, iC.z);
    p.xz += q - aS;
    n.xz = turn(n.xz, iC.z);
  } else if (k == ${K.leaf} || k == ${K.slide}) {  // a door that slides open, and its glass; w: how far, 1/50 m, to the front or the back
    // seed 1 and 2: only when those on the right (bit 128) or on the left (256) do. A fan below nothing: not all the way yet, or not any more
    float f = aK.y > .5 && aK.y < 1.5 ? float((fl >> 7) & 1) : aK.y > 1.5 && aK.y < 2.5 ? float((fl >> 8) & 1) : 1.;
    p.x += f * float((fl >> 4) & 1) * clamp(1. + min(iC.z, 0.), 0., 1.) * (aK.w - 128.) * .02;
  } else if (k == ${K.flap}) {  // a ramp let down while the doors are open; s, t: the place seen from its hinge, w: how far, 1/50 radian
    // seed 2 and 3: the flaps and the plates on the wing of an airliner, which go as far as the hundreds and the hundred thousands of iC.y say
    float f = aK.y < 1.5 ? float((fl >> 4) & 1) : aK.y < 2.5 ? mod(iC.y, 1000.) * .01 : floor(iC.y / 1000.) * .01;
    f *= (aK.w - 128.) * .02;
    p.xy += turn(aS, f) - aS;
    n.xy = turn(n.xy, f);
  } else if (k == ${K.leg}) p *= 1. - float((fl >> 5) & 1);  // wheels and legs that are drawn in
  int slot = int(aK.z + .5);
  if (slot == 7) {  // whoever sits in it
    p *= float((fl >> 6) & 1);
    slot = 0;
  }
  vL = p;
  if (k != ${K.wake}) {  // the water stays level when the boat rolls
    p.xy = turn(p.xy, iB.x);
    n.xy = turn(n.xy, iB.x);
    p.yz = turn(p.yz, iB.y);
    n.yz = turn(n.yz, iB.y);
  }
  float c = cos(iA.w), s = sin(iA.w);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iA.xyz;
  vN = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  vR = vP - uCam;
  vS = aS;
  vC = vec4(aC.rgb * aC.rgb, aC.a);
  if (slot > 0) vC.rgb = uLiv[int(iB.z + .5) * 4 + slot - 1];
  if (k == ${K.who}) {  // somebody in a train of the city, there when it is as full as that; w: 0 skin, 1 shirt, 2 legs, 3 hair
    float h = fract(aK.y * .137 + iC.x * 6.19), q = fract(h * 23.7), r = fract(h * 61.9);
    vC.rgb = aK.w < .5 ? mix(vec3(.30, .17, .11), vec3(.55, .36, .25), q) : aK.w < 1.5 ? (q < .4 ? vec3(.62) * (.6 + .4 * r) : q < .6 ? vec3(.04, .05, .07) : q < .75 ? vec3(.12, .20, .38) : q < .88 ? vec3(.55, .22, .20) : vec3(.20, .36, .27))
      : aK.w < 2.5 ? mix(vec3(.03, .035, .05), vec3(.10, .12, .20), r) : vec3(.014, .011, .010);
  }
  vK = aK;
  vI = vec4(iB.w, iC.x, iC.w, iC.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  if (k == ${K.glow}) gl_Position = lamp(gl_Position, fl);
  if (k == ${K.who} && fract(aK.y * .137 + iC.x * 6.19) > iC.w) gl_Position = vec4(0., 0., -2., 1.);
}`;
export const ONE_VS =
  HEAD +
  `
flat varying vec4 vI;
void main() {
  vL = position;
  vN = normal;
  vP = (modelMatrix * vec4(position, 1.)).xyz;
  vR = vP - uCam;
  vS = aS;
  vC = vec4(aC.rgb * aC.rgb, aC.a);
  vK = aK;
  vI = vec4(1., aK.y / 255., 0., 0.);
  vec4 q = modelViewMatrix * vec4(position, 1.);
  // what lies flat on the ground: seen at the same place, but measured a little nearer, or it would flicker from afar
  if (int(aK.x + .5) == ${K.runway}) q.xyz *= .9985 - aK.y * .0004;
  gl_Position = projectionMatrix * q;
  if (int(aK.x + .5) == ${K.glow}) gl_Position = lamp(gl_Position, 1);
}`;
const LIB = `
#define LAMPS 12
varying vec3 vP, vN, vL, vR; // vR: from the eye, for slopes: far from the middle of the scene vP has steps of millimetres
varying vec2 vS;
varying vec4 vC;
flat varying vec4 vK, vI;
uniform sampler2D tText;
precision highp sampler2DArray;
uniform sampler2DArray tSoil;
uniform vec3 uEarth;
// One of the photographed grounds (js/shade/land-soil.js), l: which, q: metres, m: how many of them it covers, rise: how deep it is, in metres.
// Colour around 1, in w its height; N is bent. Laid twice in two sizes and turned, or it would repeat along a line one looks down
vec4 ground(float l, vec2 q, float m, float rise, float which, inout vec3 N) {
  if (textureSize(tSoil, 0).x < 9) return vec4(1., 1., 1., .5);  // not there yet
  vec2 a = q / m, b = vec2(q.x * .8 - q.y * .6, q.x * .6 + q.y * .8) / (m * 1.31) + .37, u = which > .5 ? b : a;
  vec2 gx = dFdx(a), gy = dFdy(a);
  if (which > .5) { gx = dFdx(b); gy = dFdy(b); }
  vec4 c = textureGrad(tSoil, vec3(u, l), gx, gy);
  float o = max(1. / 512., max(length(gx), length(gy))), hx = textureGrad(tSoil, vec3(u + vec2(o, 0.), l), gx, gy).a - c.a, hy = textureGrad(tSoil, vec3(u + vec2(0., o), l), gx, gy).a - c.a;
  vec2 k = vec2(hx, hy) * rise / (o * m);
  if (which > .5) k = vec2(k.x * .8 + k.y * .6, -k.x * .6 + k.y * .8);
  N = normalize(N - vec3(k.x, 0., k.y) * clamp(N.y, 0., 1.));
  return vec4(pow(c.rgb, vec3(2.2)) * 5., c.a);
}
// a bar of width w around x = 0, one pixel p wide
// the light of the nearest lamps of stations and piers (lamps.js): xyz where, w how strong, white ones negative
uniform vec4 uLamp[LAMPS];
uniform int uLamps;
uniform float uUnder;
vec3 lamplight(vec3 p, vec3 n) {
  vec3 s = vec3(0.);
  for (int i = 0; i < LAMPS; i++) {
    if (i >= uLamps) break;
    vec3 d = uLamp[i].xyz - p;
    float r = dot(d, d), l = max(dot(n, d) / sqrt(r + .01) * .85 + .15, 0.) * abs(uLamp[i].w) / (r + 1.2);
    s += l * (uLamp[i].w < 0. ? vec3(.86, .95, 1.) : vec3(1., .72, .42));
  }
  return s;
}
float bar(float x, float w, float p) { return clamp((w * .5 - abs(x)) / p + .5, 0., 1.) * min(1., w / p); }
`;
export const SKIN_FS =
  LIB +
  STEPS +
  `
void main() {
  vec3 N = normalize(vN), V = -vR, a = vC.rgb, e = vec3(0.);
  float d = length(V), s = vS.x, t = vS.y, li = vC.a, ro = .5, me = 0., f0 = .04, ao = 1.;
  V /= d;
  bool back = dot(N, V) < 0.;
  if (back) N = -N;
  int k = int(vK.x + .5), fl = int(vI.x + .5);
  float sd = vK.y, night = uNight, on = float(fl & 1);
  vec2 fw = vec2(length(vec2(dFdx(s), dFdy(s))), length(vec2(dFdx(t), dFdy(t)))) + 1e-5;
  float px = max(fw.x, fw.y);
  vec4 n = texture2D(tNoise, vec2(vL.x * .13 + sd * .21 + vI.y * 3.1, vL.y * .31 + vL.z * .17)),
       g = texture2D(tNoise, vec2(vL.x * 1.7 + vI.y, vL.y * 1.7 + vL.z * 1.3)),
       q = texture2D(tNoise, vS * .11 + sd * .37);
  float fine = clamp(1.4 - px * 12., 0., 1.);
  if (k == ${K.gone}) discard;
  int none = 0;  // one long chain of else is too deep for the compilers of old Windows machines: four short ones, and in how many k was not found
  if (k == ${K.paint}) {
    // enamel: a skin of dust that thickens downwards, runs of rain from the gutter, brake dust along the sill
    float low = smoothstep(1.9, .7, vL.y), run = smoothstep(.52, .8, texture2D(tNoise, vec2(vL.x * .9 + vI.y * 5., vL.y * .05)).g) * (1. - abs(N.y)) * (1. - li);
    a *= .93 + .13 * n.r;
    a = mix(a, vec3(.20, .15, .10), (.10 + .30 * low) * smoothstep(.3, .75, n.g + .25 * low));
    a *= 1. - .35 * run * smoothstep(1., 3.4, vL.y);
    a = mix(a, vec3(.13, .075, .045), smoothstep(.80, .90, g.r + .12 * low) * .4 * fine * (1. - li));  // chips and first rust, outside only
    a = mix(a, a * vec3(.80, .74, .62), li * (.35 + .5 * smoothstep(1.9, 1.2, vL.y)) * smoothstep(.35, .7, n.g));  // inside, where hands and backs rub
    ro = mix(.24, .62, .3 + .5 * n.g);
    f0 = .05;
  } else if (k == ${K.ribs}) {
    // corrugated stainless steel: ribs run along the car, 7 cm apart
    float p = t / .07, w = fw.y / .07, c = cos(p * 6.2832) * clamp(1.1 - w * 1.6, 0., 1.);
    N = normalize(N + vec3(0., c * .42, 0.));
    a *= .86 + .22 * n.r;
    a *= 1. - .16 * pulse(p + .25, 0., .22, w);
    a = mix(a, vec3(.17, .13, .09), .35 * smoothstep(1.7, .7, vL.y) * n.g);
    me = .75;
    ro = .30 + .16 * n.g;
  } else if (k == ${K.gear} || k == ${K.wheel}) {
    a *= .7 + .6 * n.r;
    a = mix(a, vec3(.13, .085, .05), .55 * smoothstep(.35, .7, n.g));
    ro = .78;
    if (k == ${K.wheel}) {
      float r = length(vS), R = vK.w * .01;
      if (vK.y > .5) {  // of the road: rubber round a painted disc with holes and a hub
        float disc = smoothstep(R * .62, R * .59, r) * step(abs(N.y), .7), w = atan(t, s) * 1.2732;
        a = vec3(.022, .022, .023) * (.8 + .5 * n.g);
        a = mix(a, vec3(.36, .36, .35) * (.7 + .5 * n.r), disc);
        a *= 1. - .85 * disc * smoothstep(.055, .045, length(vec2((fract(w) - .5) * r * .7854, r - R * .43)));
        a *= 1. - .5 * disc * smoothstep(.012, .004, abs(r - R * .24));
        me = .3 * disc;
      } else {
        a = mix(a, vec3(.42, .40, .38), smoothstep(R - .045, R - .03, r) * step(abs(N.y), .7));
        me = .4 * smoothstep(R - .045, R - .03, r);
        a *= .75 + .5 * step(.5, fract(atan(t, s) * .9549));  // so that one sees it turn
      }
    }
  } else if (k == ${K.dark}) {
    // tinted glass with a room behind it that is only guessed at
    float bay = floor(s / 1.6), r = h11(bay * 7.3 + vI.y * 91. + sd);
    vec3 warm = mix(vec3(1., .82, .58), vec3(.86, .95, 1.), step(.45, fract(vI.y * 13.7)));
    float y = clamp(t, 0., 1.);
    e = warm * on * (.05 + night * .85) * (.45 + .5 * y) * (.7 + .45 * r) * (1. - .55 * smoothstep(.56, .50, q.r + .12 * (1. - y)));
    a = vec3(.010, .013, .014);
    e *= .55;
    ro = .05;
    f0 = .07;
  } else if (k == ${K.wood}) {
    // varnished slats, 5.5 cm each across t, pale where people sit
    float p = t / .055, w = fw.y / .055, gap = pulse(p, 0., .15, w);
    vec4 r = texture2D(tNoise, vec2(s * .35 + floor(p) * .37, t * 7.));
    a *= .62 + .72 * r.g;
    a *= 1. - .8 * gap;
    ro = .34 + .2 * r.r;
    f0 = .05;
  } else if (k == ${K.boards}) {
    // painted boards, 14 cm across t, weathered towards the bottom
    float p = t / .14, w = fw.y / .14;
    vec4 r = texture2D(tNoise, vec2(s * .21 + floor(p) * .31, t * 2.3 + sd));
    float worn = smoothstep(.60, .78, r.g + .10 * r.r);
    a *= .84 + .26 * r.r;
    a = mix(a, vec3(.23, .19, .15), worn * .55);
    a *= 1. - .5 * pulse(p, 0., .09, w);
    N = normalize(N + vec3(0., (pulse(p, .06, .2, w) - pulse(p, .85, 1., w)) * .25, 0.));
    ro = .62;
  } else if (k == ${K.seat}) {
    // vinyl over foam: a seam every half metre, creases, a shine where it is worn
    float p = s / .5, w = fw.x / .5;
    a *= .8 + .3 * n.r;
    a *= 1. - .5 * pulse(p + .02, 0., .035, w);
    a = mix(a, a * 1.5 + .03, .35 * smoothstep(.5, .8, g.b) * fine);
    ro = .42;
    f0 = .045;
  } else if (k == ${K.curtain}) {
    float f = sin(s * 62. + 3. * sin(s * 9. + sd)) * clamp(1.3 - fw.x * 24., 0., 1.);
    N = normalize(N + cross(vec3(0., 1., 0.), N) * f * .5);
    a *= .82 + .18 * f;
    a += a * uSunCol * max(uSun.y, 0.) * .015;
    ro = .92;
    f0 = .02;
  } else if (k == ${K.lamp}) {
    // the slot says when: 0 with the lights inside, 1 the headlamp, 2 the tail lamp, 3 always
    float b = sd < .5 ? on * (.35 + .65 * night) : sd < 1.5 ? float((fl >> 1) & 1) : sd < 2.5 ? float((fl >> 3) & 1) : sd < 6.5 ? 1. : 2. * float((fl >> 3) & 1) * step(.5, fract(uTime * .75 + vC.a)) / max(li, .05);
    e = a * a * b * li * 9.;
    a *= .5;
    li = 0.;
    ro = .3;
  } else if (k == ${K.floor}) {
    // steel plate or lino with grit trodden into it
    if (vK.w > .5) {  // the clean one of the city's trains: speckles, and a little polish
      a *= .95 + .1 * n.r;
      a *= 1. + .16 * (g.g - .5) * fine;
      ro = .3 + .1 * n.g;
    } else {
      a *= .72 + .5 * n.g;
      a *= 1. - .3 * smoothstep(.5, .75, g.g) * fine;
      ro = .55 + .2 * n.r;
    }
  } else if (k == ${K.text}) {
    vec4 c = texture2D(tText, vS);
    if (vK.w > 1.5) {  // letters painted on, in the colour of the livery
      if (c.a < .5) discard;
      ro = .3;
    } else a = mix(a, c.rgb * c.rgb, c.a);
    if (vK.w > .5 && vK.w < 1.5) e = a * (.04 + .85 * uNight);
    ro = .42;
  } else none++;
  if (k == ${K.concrete}) {
    vec4 b = texture2D(tNoise, vP.xz * .037 + vP.y * .05);
    a *= .74 + .4 * b.r;
    a *= 1. - .30 * smoothstep(.5, .75, texture2D(tNoise, vec2((vP.x + vP.z) * .45, vP.y * .06)).g) * (1. - abs(N.y));
    a *= .92 + .16 * g.b * fine;
    ro = .86;
  } else if (k == ${K.paving}) {
    // slabs of 40 cm, or bricks; the yellow line for the blind is a kind of its own in the colour
    vec2 p = vS / .4, w = fw / .4;
    float j = max(pulse(p.x + .5 * step(.5, sd) * mod(floor(p.y), 2.), 0., .035, w.x), pulse(p.y, 0., .035, w.y));
    float r = h21(floor(p));
    a *= mix(1., .84 + .3 * r, clamp(1.2 - w.x * 1.5, 0., 1.)) * (.78 + .36 * q.r);
    a *= 1. - .5 * j;
    a *= 1. - .25 * smoothstep(.55, .75, texture2D(tNoise, vS * .031).g);
    ro = .8;
  } else if (k == ${K.tiles}) {
    // roof tiles in rows down the slope t, 26 cm wide and 30 cm deep
    vec2 p = vec2(s / .26, t / .30), w = fw / vec2(.26, .30);
    float near = clamp(1.3 - w.y * 2., 0., 1.), row = floor(p.y);
    p.x += .5 * mod(row, 2.);
    float r = h21(vec2(floor(p.x), row) + sd), c = sin(p.x * 6.2832) * near;
    a *= mix(1., .72 + .5 * r, near) * (.75 + .4 * q.r);
    a *= 1. - .5 * pulse(p.y, 0., .16, w.y);
    a = mix(a, vec3(.045, .042, .03), .55 * smoothstep(.55, .8, texture2D(tNoise, vS * .05 + .3).g));
    N = normalize(N + (dFdx(vR) * dFdx(s) + dFdy(vR) * dFdy(s)) / max(fw.x * fw.x, 1e-8) * c * .35);
    ro = .7;
  } else if (k == ${K.sheet}) {
    // corrugated sheets, ribs down the slope, joined every 80 cm, rust creeping from the ends (seed 255: enamelled, none)
    float p = s / .076, w = fw.x / .076, c = sin(p * 6.2832) * clamp(1.15 - w * 1.7, 0., 1.);
    vec3 T = dFdx(vR) * dFdx(s) + dFdy(vR) * dFdy(s);
    N = normalize(N + T / max(length(T), 1e-6) * c * .40);
    float rust = step(sd, 250.) * smoothstep(.52, .78, texture2D(tNoise, vS * vec2(.17, .06) + sd * .13).g + .10 * g.r);
    a *= .85 + .2 * q.r;
    a = mix(a, vec3(.19, .085, .04) * (.7 + .6 * g.r), rust * .75);
    a *= 1. - .25 * pulse(s / .8, 0., .02, fw.x / .8);
    me = .25 * (1. - rust);
    ro = mix(.42, .85, rust);
  } else if (k == ${K.plaster}) {
    vec4 b = texture2D(tNoise, vec2((vP.x + vP.z) * .06, vP.y * .05) + sd * .1);
    a *= .88 + .2 * b.r;
    a = mix(a, vec3(.12, .115, .09), .45 * smoothstep(.55, .8, texture2D(tNoise, vec2((vP.x - vP.z) * .4, vP.y * .04)).g) * (1. - abs(N.y)));
    ro = .85;
  } else if (k == ${K.comb}) {
    // the steps of moving stairs, s from 0 to 2 across the pair; which way they climb follows from the surface itself
    vec3 dx = dFdx(vR), dy = dFdy(vR), T = (dy * dFdx(s) - dx * dFdy(s)) * sign(dFdx(s) * dFdy(t) - dFdx(t) * dFdy(s));
    vec2 b = stepAt(s * 1.1, t, s < 1. ? 1. : -1., -V, normalize(T.xz + 1e-6), fw);
    a = mix(a * b.x, vec3(.62, .42, .03), b.y * .85);
    ro = .55;
  } else if (k == ${K.slats}) {
    // louvres, 8 cm apart
    float p = t / .08, w = fw.y / .08, f = fract(p);
    float c = clamp(1.2 - w * 1.5, 0., 1.);
    a *= mix(.55, mix(.22, 1.05, smoothstep(.1, .95, f)), c);
    N = normalize(N + vec3(0., .6 * c, 0.));
    ro = .55;
  } else if (k == ${K.mesh}) {
    // wire guard or rack: thin bars both ways, dissolved into a screen where they are finer than a pixel
    vec2 p = vS / (vK.w * .01), w = fw / (vK.w * .01);
    float c = max(pulse(p.x, 0., .16, w.x), pulse(p.y, 0., .16, w.y));
    if (c < fract(ign() + .13)) discard;
    ro = .4;
    me = .5;
  } else if (k == ${K.steel}) {
    a *= .8 + .35 * n.r;
    me = .85;
    ro = .25 + .2 * n.g;
  } else none++;
  if (k == ${K.net}) {  // seen through from both sides: cloth of a sail, wing or balloon
    a *= .9 + .15 * n.r;
    ro = .7;
    f0 = .025;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .22;  // the sun shines through
    e += a * float((fl >> 1) & 1) * vec3(1., .55, .22) * .5 * exp(-pow((vL.y - 9.) * .16, 2.));  // and the burner, from below
  } else if (k == ${K.blade} || k == ${K.rotor} || k == ${K.prop}) {
    ro = .45;
  } else if (k == ${K.ballast} || k == ${K.ties}) {
    // broken stone from a photograph, brown with rust and oil between the rails; weeds in its gaps. s along the line, t across
    vec4 w = texture2D(tNoise, vP.xz * .057 + .4), w2 = texture2D(tNoise, vP.xz * .41);
    vec4 c = ground(15., vL.xz, 1.15, .045, step(.5, w.b + .3 * (w2.r - .5)), N);
    a *= vec3(.90, .93, 1.) * c.rgb * (.46 + .42 * texture2D(tNoise, vP.xz * .021).r) * mix(1., smoothstep(.05, .55, c.a) * .75 + .45, fine);
    float weed = smoothstep(.05, .50, smoothstep(.64, .86, w.g + .14 * w2.b) - c.a * .6);
    a = mix(a, vec3(.070, .088, .026) * (.6 + .8 * w2.g) * (.6 + .8 * c.a), weed * .75);
    ro = .93;
    if (k == ${K.ties}) {
      // sleepers seen from further off; near ones are solid and lie over these
      float q = s / ${TIE.toFixed(2)}, f = fw.x / ${TIE.toFixed(2)};
      float on_ = pulse(q + .19, 0., .38, f) * bar(t, 2., fw.y);
      a = mix(a, vec3(.25, .225, .19) * (.8 + .3 * h11(floor(q + .19))), on_);
      a = mix(a, vec3(.13, .085, .055), .55 * bar(abs(t) - .535, .5, .12) + .25 * bar(t, .5, .2));
    }
  } else if (k == ${K.rail}) {
    a *= .8 + .3 * n.r;
    if (vK.w > .5) {
      me = .9;
      ro = .22;
      a = mix(a, vec3(.12, .075, .045), max(bar(t, .22, .1), bar(t - 1., .22, .1)));
    } else ro = .85;
  } else if (k == ${K.earth}) {
    // earth of the country with grass on it, thinning out towards the ballast; broken stone that has rolled down
    vec4 w = texture2D(tNoise, vP.xz * .061), w2 = texture2D(tNoise, vP.xz * .41 + .2);
    vec3 N1 = N, N2 = N;
    float which = step(.5, w.b);
    vec4 c1 = ground(4., vL.xz, 1.9, .03, which, N1), c2 = ground(0., vL.xz, 1.7, .05, which, N2);
    float grass = smoothstep(-.12, .12, w.g + .22 * w2.r + .12 * (abs(t) - 3.2) - .50 + (c2.a - c1.a) * .3);
    a = mix(uEarth * c1.rgb, vec3(.098, .104, .034) * c2.rgb * (.65 + .6 * w2.b), grass);
    N = normalize(mix(N1, N2, grass));
    ro = .95;
    f0 = .025;
  } else none++;
  if (k == ${K.hull}) {
    // clean enamel over riveted sheets; w: height of the row of windows, 1/20 m, 0 for none
    float seam = max(pulse(vL.x / 2.65, 0., .006, fwidth(vL.x) / 2.65), pulse(vL.x / 2.65 + .5, 0., .003, fwidth(vL.x) / 2.65));
    a *= (.95 + .08 * n.r) * (1. - .35 * seam * fine);
    a = mix(a, a * vec3(.80, .77, .72), smoothstep(.35, .8, n.g) * smoothstep(.2, -.8, N.y) * .6);
    ro = .2 + .12 * n.g;
    f0 = .05;
    if (vK.w > .5) {
      vec2 p = vec2((fract(vL.x / .533) - .5) * .533, vL.y - vK.w * .05), w = fwidth(vL.xy) + 1e-4;
      float r = length(p / vec2(.115, .165)) - 1., m = clamp(.5 - r / max(fwidth(length(p / vec2(.115, .165))), .05), 0., 1.);
      // far away the row melts into a grey line
      float line = clamp(.5 - (abs(p.y) - .165) / w.y, 0., 1.);
      m = mix(m, line * .34, smoothstep(.16, .34, w.x));
      a = mix(a, vec3(.012, .014, .017), m);
      ro = mix(ro, .06, m);
      e = vec3(1., .86, .62) * m * on * (.03 + .8 * night) * step(.18, h11(floor(vL.x / .533) + vI.y * 37.));
    }
  } else if (k == ${K.leg}) {
    a *= .75 + .4 * n.r;
    ro = .5;
  } else if (k == ${K.runway}) {
    // s along it, t across: grooved asphalt, black with rubber where the wheels touch; w: 1 asphalt, 2 concrete slabs, 3 paint
    vec4 w = texture2D(tNoise, vP.xz * .023), w2 = texture2D(tNoise, vP.xz * .9);
    a *= .82 + .22 * w.g + .16 * (w2.a - .5) * fine;
    if (vK.w < 1.5) {
      float rub = smoothstep(150., 330., s) * smoothstep(1050., 600., s) * bar(abs(t) - 4.6, 5.2, 2.6);
      a = mix(a, vec3(.018), rub * (.55 + .35 * texture2D(tNoise, vec2(t * .6, s * .008)).g) * step(.5, li));
      li = 0.;
    } else if (vK.w < 2.5) {
      vec2 p = vP.xz / 7.5, f = fwidth(vP.xz) / 7.5;
      a *= .93 + .12 * h21(floor(p));
      a *= 1. - .35 * max(pulse(p.x, 0., .012, f.x), pulse(p.y, 0., .012, f.y));
      a = mix(a, vec3(.05, .045, .04), .5 * smoothstep(.66, .78, texture2D(tNoise, vP.xz * .057).g));
    } else a = mix(a, vec3(.05), .45 * smoothstep(.45, .7, w2.g));
    ro = .88;
  } else if (k == ${K.tarmac}) {
    vec4 w = texture2D(tNoise, vP.xz * .031), w2 = texture2D(tNoise, vP.xz * 1.9);
    a *= .75 + .4 * w.g + .25 * (w2.a - .5) * fine;
    a = mix(a, a * .6, smoothstep(.62, .66, texture2D(tNoise, vP.xz * .0093).b));
    ro = .88;
  } else if (k == ${K.neon}) {
    e = a * a * li * 5. * mix(.15, 1., uNight);
  } else if (none == 3) {
    a *= .9 + .2 * n.r;
  }
  if (back && k != ${K.net}) ao *= .8;
  // Inside: li says how much of the sky is kept out and the lamps light instead
  float in_ = li;
  gGlow = 1. - in_;
  // and no clouds are mirrored in the walls
  ro = mix(ro, max(ro, k == ${K.hull} ? 1. : .85), in_);
  f0 *= 1. - .8 * in_;
  vec3 c = lit(a, N, vP + N * .07 * in_, ro, me, f0, ao * mix(1., .30, in_));  // thin walls close together: the shadow is looked up a little off them
  vec3 lamp = mix(vec3(1., .86, .66), vec3(.88, .97, 1.), step(.5, fract(vI.y * 5.7)));
  c += a * (1. - me * .7) * lamp * in_ * on * (.06 + ((fl & 4) != 0 ? .8 * mix(.5, 1.1, smoothstep(1.1, 3.1, vL.y)) : 1.7) * night * night) * (.62 + .38 * N.y * -1. + .25 * abs(N.x));
  if (uLamps > 0) c += a * (1. - me * .6) * (1. - in_) * lamplight(vP, N);
  // daylight thrown about between the walls
  c += a * uSkyCol * in_ * .10;
  gl_FragColor = vec4(c + e, 1.);
  gl_FragColor.a = (fl & 4) > 0 ? .96 : .98;
}`;
export const STILL_FS = SKIN_FS.replace('gl_FragColor.a = (fl & 4) > 0 ? .96 : .98;', 'gl_FragColor.a = k == 26 ? .98 : 1.;');
// clear glass laid over the finished picture: its own reflection added, what lies behind let through
export const PANE_FS =
  LIB +
  `
// Foam on the water. s: metres behind the bow, t: across; the boat is vK.w / 10 half wide and vC.a * 70 long; vI.w: its speed, 0 to 1
vec4 wake() {
  float s = vS.x, t = abs(vS.y), b = vK.w * .1, l = vC.a * 70., v = vI.w, m = max(length(fwidth(vS)), .02);
  vec2 q = vP.xz;
  vec4 n = texture2D(tNoise, q * .09 + uTime * .006), g = texture2D(tNoise, q * .43 - uTime * .011);
  // the bow wave spreads to both sides; further out it is a swell without foam
  float arm = b * .8 + s * .24, far = exp(-s / (l * 1.5 + 6.));
  float w = .35 + s * .03 + m, bow = clamp(1. - abs(t - arm) / w, 0., 1.) * far;
  // what the screw stirs up behind the stern, and froth along the sides
  float a = s - l, wash = step(0., a) * smoothstep(b * (.8 + a * .015) + 1., b * .35, t) * exp(-a / (12. + l * 1.6));
  float side = smoothstep(0., 2., s) * step(a, 0.) * smoothstep(1. + m, .1, t - b) * .55;
  float f = max(max(bow, wash * 1.1), side) * smoothstep(.02, .5, v) * (.5 + .5 * v);
  // froth: fine bubbles and thin lines between them, more of it where the water is stirred most; never one closed sheet with holes in it
  vec4 h = texture2D(tNoise, q * 1.9 + uTime * .03), k = texture2D(tNoise, q * .83 - uTime * .02);
  float u = clamp((h.r * .4 + h.a * .2 + k.g * .4 - .5) * 2.2 + .5, 0., 1.), line = 1. - smoothstep(0., .09 + m * .2, abs(k.b - .5));
  f *= .75 + .5 * n.g;
  f = min(f, 1.) * smoothstep(.95 - f * .85, 1.45 - f * .75, u + line * .35 + g.r * .2) * (.55 + .45 * u);
  f = clamp(f * .85, 0., .62);
  vec3 c = vec3(.62, .64, .60) * (uSunCol * max(uSun.y, 0.) * .32 + uSkyCol * .62) + vec3(.02, .018, .012) * uNight;
  return vec4(c * f, f);
}
void main() {
  if (int(vK.x + .5) == ${K.wake}) {
    gl_FragColor = wake();
    return;
  }
  if (int(vK.x + .5) == ${K.glow}) {
    float r = length(vS);
    gl_FragColor = vec4(vC.rgb * (exp(-r * r * 7.) * 9. + exp(-r * 4.) * .5) * smoothstep(1., .7, r) * (.12 + .88 * uNight), 0.);
    return;
  }
  vec3 N = normalize(vN), V = -vR;
  float d = length(V);
  V /= d;
  if (dot(N, V) < 0.) N = -N;
  float f = .05 + .95 * pow(1. - max(dot(N, V), 0.), 5.);
  vec3 c = envMap(reflect(-V, N), .05) * f * mix(1., .25, vC.a) * (1. - uUnder);
  vec3 H = normalize(V + uSun);
  c += uSunCol * pow(max(dot(N, H), 0.), 900.) * 30. * f * (1. - vC.a);
  float dirt = smoothstep(.5, .8, texture2D(tNoise, vS * .4 + vK.y * .2).g) * .10 + .02;
  c += dirt * (uSkyCol * .5 + uSunCol * max(dot(N, uSun), 0.) * .2) * .5;
  float tint = int(vK.x + .5) == ${K.slide} ? .24 : vK.w / 255.;
  gl_FragColor = vec4(c * vC.rgb, 1. - (1. - f) * (1. - tint) * (1. - dirt));
}`;
export const CAST_FS = `
precision highp float;
flat varying vec4 vK;
void main() {
  if (int(vK.x + .5) == ${K.gone}) discard;
  gl_FragColor = vec4(1.);
}`;
const CLEAR = {
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};
const made = new Map(),
  one = (name, f) => made.get(name) || made.set(name, f()).get(name);
export const material = (many) =>
  one('skin' + many, () => mat(many ? MANY_VS : ONE_VS, COMMON + (many ? SKIN_FS : STILL_FS), shared, { side: 2 }));
export const pane = (many) => one('pane' + many, () => mat(many ? MANY_VS : ONE_VS, COMMON + PANE_FS, shared, CLEAR));
export const caster = (many) => one('cast' + many, () => mat(many ? MANY_VS : ONE_VS, CAST_FS, shared, { side: 2 }));
export { G };
