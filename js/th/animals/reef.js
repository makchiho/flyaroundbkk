// Coral reefs: boulders, brains, tables, leaves, barrel sponges, sea fans and thickets of staghorn, for those who dive or look down through
// clear shallows. What grows where follows from the place alone. Two bodies, each in three levels of detail: a round sheet bent into six
// shapes in the vertex shader, and a bush of branches. Six draw calls, and only where there is a reef.
//   update(eye, T, sites, w, swim)       swim: swarm.swim, for the small fish that keep to one coral each
import * as THREE from 'three';
import { Q, mat, scene, camera } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { moving, ashore } from '../../traffic/moving.js';
import { dice } from '../../play/online/clock.js';
import { later } from '../../hooks.js';
import { toCountry, toScene } from '../../land/frame.js';
import { add, remove } from '../../play/solid.js';
import { water } from '../../land/sea.js';
import { settled, tell } from './stones.js';
import { TILE, plant, plotAt, phases } from './garden.js';
import { THROUGH, DEEP } from './water.js';
const { hypot, floor, round, sin, cos, PI, max } = Math,
  v = (x) => ({ value: x }),
  SANDS = -28; // how high the sand lies round the foot of the rocks that come up out of deep water (pinnacle.js)
const uAt = v(new THREE.Vector3()),
  uT = v(0),
  uSteep = v(0.07); // how soon the water hides them from above: on a rock in the open sea as soon as the rock they sit on
export const stat = { corals: 0, tris: 0, calls: 0 };

const NOISE = `float hh(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float bump(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hh(i), hh(i + vec3(1., 0., 0.)), f.x), mix(hh(i + vec3(0., 1., 0.)), hh(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(hh(i + vec3(0., 0., 1.)), hh(i + vec3(1., 0., 1.)), f.x), mix(hh(i + vec3(0., 1., 1.)), hh(i + vec3(1.)), f.x), f.y), f.z); }`;
// uneven cells: how far from the nearest middle, and a number of that cell
const CUPS = `
vec2 cups(vec3 p) { vec3 i = floor(p - .5), f = p - i; float d = 9., n = 0.;
  for (int q = 0; q < 8; q++) { vec3 o = vec3(q & 1, q >> 1 & 1, q >> 2), g = i + o; float w = hh(g), e = length(o + .5 + .55 * (vec3(w, fract(w * 57.3), fract(w * 911.7)) - .5) - f); if (e < d) { d = e; n = fract(w * 31.7); } }
  return vec2(d, n); }`;
const VS = `
precision highp float;
attribute vec4 iA, iB; // place from uAt, size; kind, turn (+ 8 for every tenth it leans over that way), seed, height of the surface from uAt
uniform vec3 uAt;
uniform float uT;
varying vec3 vP, vN, vL;
varying float vWay, vTip;
flat varying vec3 vK;
${THROUGH}
${NOISE}
// the shapes: u once round, t from the foot to the top
vec3 shape(float k, float u, float t, float s) {
  float a = u * 6.2832, c = cos(a), d = sin(a), r, y;
  if (k > 9.5) { // clam: two shells with folded lips, the flesh swells out between them
    float fold = .16 * sin(a * 6. + 1.) * abs(c) + .05 * sin(a * 12.), q = t < .501 ? t * 2. : (t - .5) * 2.;
    if (t < .501) { r = mix(.35, 1., sqrt(q)); y = .62 * q - .08 + fold * q; }
    else { r = mix(1.04, .06, q); y = .56 + fold * (1. - q) + .16 * sin(q * 3.14) - .22 * q * q; }
    return vec3(c * r, y, d * r * .55);
  }
  if (k < 1.5 || k > 5.5) { // boulder, brain, rubble
    float b = t * 2.45 - .88; r = cos(b); y = sin(b) * (k < .5 ? .8 : .66);
    vec3 e = vec3(c * r, y, d * r); float l = bump(e * (k < .5 ? 1.45 : 1.5) + s * 9.) - .5, g = bump(e * 3.1 + s * 40.) - .5; // no wave shorter than two squares of the coarse mesh, or it folds like paper
    if (k > 5.5) { l *= 1.8; y *= .6; }
    r *= 1. + l * (k < .5 ? .62 : .3) + g * (k < .5 ? .16 : .06); y *= 1. + l * (k < .5 ? .6 : .4) + g * (k < .5 ? .14 : .05);
  } else if (k < 2.5) { // table on a short stalk, uneven rim
    float R = 1. + .28 * (bump(vec3(c * 1.6, s * 7., d * 1.6)) - .5) * 2.;
    // the bends lie on rows of points in every level of detail: quarters of the way
    if (t < .251) { r = mix(.22, .13, t * 4.); y = t * 4. * .42; }
    else if (t < .751) { float q = (t - .25) * 2.; r = mix(.13, R, q); y = .42 + .13 * sqrt(q); }
    else { float q = (1. - t) * 4.; r = R * q; y = .575 - .03 * smoothstep(.8, 1., q) + .025 * (bump(vec3(c * r, s, d * r) * 6.) - .5) - .03 * (1. - q); }
  } else if (k < 3.5) { // barrel sponge, ribbed, hollow
    float rib = 1. + .07 * sin(a * 11.) * step(t, .5);
    if (t < .501) { float q = t * 2.; r = (.30 + .22 * sin(q * 2.4)) * rib; y = q * 1.05; }
    else { float q = (t - .5) * 2.; r = mix(.40, .16, q); y = 1.05 - .55 * q; }
  } else { // leaves in a bowl with a wavy rim
    r = .1 + .95 * t; y = .42 * pow(t, 1.4) + .13 * t * t * sin(a * 3. + s * 20.) + .05 * t * sin(a * 5. + s * 50.);
  }
  return vec3(c * r, y, d * r);
}
void main() {
  float k = iB.x, s = iB.z;
  vec3 p, n;
  vTip = position.y;
#ifdef BUSH
  p = position; n = normal; vTip = uv.x;
  p.xz *= .85 + .3 * hh(vec3(floor(uv.y + .5), s * 91., 1.));
  if (k > 7.5) { p += n * .035; p *= vec3(1.05, .62, 1.05); } // cauliflower: short and thick
  else if (k > 6.5) { // soft: thick arms that go with the swell
    // a pale stem, and at the ends of its arms thick tufts of polyps
    float tuft = smoothstep(.35, .95, vTip); p += n * (.03 + .045 * tuft); p.xz *= 1.15; p.y *= .8; float q = max(p.y, 0.);
    p.xz += q * q * (.30 * vec2(sin(uT * .8 + iA.x * .7), cos(uT * .63 + iA.z * .7)) + .10 * sin(uT * 1.7 + 9. * p.zx + s * 9.));
  }
#else
  float u = position.x, t = position.y;
  if (k > 4.5 && k < 5.5) { // a fan, flat, waving a little with the swell
    float a = (u * 1.12 - .06) * 3.1416;
    p = vec3(cos(a) * t * .95, sin(a) * t * 1.1 + .1 * t, .12 * sin(t * 3. + s * 9.) + .1 * t * sin(uT * .9 + iA.x + p.x));
    n = vec3(.15 * cos(a), .1, 1.);
  } else {
    p = shape(k, u, t, s);
    float e = k < 1.5 ? .035 : .012; // round ones: the slope over a wider stretch, from both sides
    vec3 a = shape(k, u + e, t, s) - (k < 1.5 ? shape(k, u - e, t, s) : p), b = shape(k, u, min(t + e, .999), s) - (k < 1.5 ? shape(k, u, max(t - e, 0.), s) : p);
    n = cross(b, a);
    if (dot(n, n) < 1e-9) n = vec3(0., 1., 0.);
  }
#endif
  // on a wall it stands out from the rock: turned about itself by its seed, leant over, and turned to where the wall looks
  float lean = floor(iB.y / 8.), az = iB.y - 8. * lean, c = cos(az), d = sin(az);
  mat3 M = mat3(c, 0., -d, 0., 1., 0., d, 0., c);
  if (lean > .5) {
    float q = lean * .1, e = cos(q), f = sin(q), g = s * 40., i = cos(g), j = sin(g);
    if (k > 4.5 && k < 5.5) { i = 1.; j = 0.; } // fans stand upright, their edge to the wall
    M = M * mat3(e, -f, 0., f, e, 0., 0., 0., 1.) * mat3(i, 0., -j, 0., 1., 0., j, 0., i);
  }
  vL = p; // its own measure, for the pattern
  vK = vec3(k, s, iA.w);
  vN = M * normalize(n);
  vec3 off = uAt - cameraPosition;
  // branches, leaves and fans duck away from a diver who swims into them
  if (k > 3.5 && k < 8.5) p *= mix(.12, 1., smoothstep(.45, 1.15, length(iA.xyz + off + vec3(0., .45 * iA.w, 0.)) / iA.w));
  vP = iA.xyz + M * p * iA.w;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * through(vP + off, iB.w + off.y, vWay), 1.);
}`;
const FS = `
uniform vec3 uAt;
uniform float uT, uSteep;
varying vec3 vP, vN, vL;
varying float vWay, vTip;
flat varying vec3 vK;
${DEEP}
${NOISE}
${CUPS}
void main() {
  vec3 P = vP + uAt, V = normalize(uCam - P), N = normalize(vN);
  if (dot(N, V) < 0.) N = -N;
  float k = vK.x, s = vK.y, px = length(uCam - P) * .0012, close = smoothstep(.0045, .001, px); // px: metres of one pixel; close: within an arm's length or three
  vec3 m = vL * vK.z + s * 37.; // metres, another piece of the pattern for each
  float n1 = bump(m * 3.1), n2 = bump(m * 9.), n3 = mix(.5, bump(m * 31.), smoothstep(.02, .006, px)), pick = fract(s * 13.7), pic2 = fract(s * 71.3);
  vec3 a;
  float h = 0.; // relief, metres
#ifdef BUSH
  if (k < 6.5) // staghorn: brown to olive with pale growing tips, some violet or blue
    a = pick < .3 ? vec3(.33, .20, .08) : pick < .48 ? vec3(.40, .31, .10) : pick < .78 ? vec3(.33, .15, .50) : pick < .9 ? vec3(.17, .20, .52) : vec3(.48, .20, .36);
  else if (k < 7.5) // soft corals
    a = pick < .34 ? vec3(.82, .10, .10) : pick < .62 ? vec3(.92, .34, .06) : pick < .78 ? vec3(.78, .14, .42) : pick < .9 ? vec3(.46, .16, .58) : vec3(.72, .62, .46);
  else // cauliflower
    a = pick < .45 ? vec3(.46, .20, .24) : pick < .75 ? vec3(.40, .30, .13) : vec3(.27, .32, .13);
  if (k > 6.5 && k < 7.5) a = mix(vec3(.62, .44, .52), a * (.75 + .6 * n2), smoothstep(.2, .6, vTip));
  else a = mix(a * .7, a * 1.15 + vec3(.24, .22, .20), smoothstep(.45, 1., vTip) * (k < 6.5 ? .9 : .55));
  { vec2 c = cups(m * (k < 7.5 && k > 6.5 ? 90. : 130.)); float f = smoothstep(.0032, .0009, px); a *= mix(1., .62 + .75 * smoothstep(.12, .5, c.x), f); h += .0022 * smoothstep(.1, .5, c.x) * f; }
  a = mix(a, vec3(.17, .16, .09) * (.6 + n2), smoothstep(.42, .1, vTip) * .8); // the old wood at the foot is overgrown
#else
  if (k < .5) { // boulders: knobs, and small cups close together
    a = pick < .28 ? vec3(.36, .20, .08) : pick < .52 ? vec3(.50, .32, .08) : pick < .74 ? vec3(.36, .16, .38) : pick < .88 ? vec3(.42, .19, .12) : vec3(.24, .23, .30);
    // it grows in knobs as large as a head, each round, with dark furrows between them
    vec2 knob = cups(m * mix(2.3, 4.6, pic2)); float f0 = smoothstep(.05, .012, px), up = 1. - smoothstep(.05, .62, knob.x);
    h += .075 * up * f0 + .012 * n2;
    a *= mix(.85, .52 + .6 * smoothstep(0., .5, up), f0) * (.85 + .3 * knob.y) * (.8 + .4 * n2);
    float f = smoothstep(.005, .0012, px);
    vec2 c = cups(m * mix(95., 170., pic2));
    a *= mix(1., mix(.62, 1.12, smoothstep(.05, .4, c.x)) * (.8 + .4 * c.y), f); h += .0018 * smoothstep(.05, .45, c.x) * f;
  } else if (k < 1.5) { // brains: ridges that wind about, with a fine groove along the top
    a = pick < .45 ? vec3(.52, .34, .10) : pick < .6 ? vec3(.30, .31, .13) : vec3(.42, .24, .14);
    float w = sin(55. * dot(m, vec3(.62, .5, .6)) + mix(40., 58., pic2) * bump(m * 6.5) + 24. * bump(m * 13. + 5.)), f = smoothstep(.007, .002, px);
    float ridge = smoothstep(-.55, .35, w);
    a = mix(a, mix(vec3(.10, .15, .06) + .35 * a, a * 1.35, ridge) * (1. - .3 * smoothstep(.93, 1., w)), f);
    h += .03 * n1 + .011 * ridge * f + .002 * n3;
  } else if (k < 2.5) { // plates: small upright branchlets, a pale rim that grows
    float R = length(vL.xz);
    a = (pick < .4 ? vec3(.40, .23, .10) : pick < .7 ? vec3(.44, .30, .11) : vec3(.33, .20, .40)) * (.65 + .6 * n2);
    vec2 c = cups(m * 70.); float f = smoothstep(.006, .0015, px);
    a *= mix(1., mix(1.35, .4, smoothstep(.1, .55, c.x)) * (.75 + .5 * c.y), f); h += .012 * (1. - smoothstep(.0, .6, c.x)) * f;
    a += vec3(.20, .17, .20) * smoothstep(.82, 1.05, R) * step(.42, vL.y);
    a *= .75 + .25 * smoothstep(.3, .9, R);
  } else if (k < 3.5) { // barrel sponges
    float rib = sin(atan(vL.z, vL.x) * 11. + 2. * n2);
    a = (pick < .6 ? vec3(.34, .13, .10) : vec3(.36, .22, .13)) * (.65 + .55 * smoothstep(-.6, .7, rib)) * (.7 + .6 * n2); h += .02 * n2 + .006 * n3;
  } else if (k < 4.5) { // leaves: ribs from the middle outwards, a pale rim
    float R = length(vL.xz);
    a = (pick < .5 ? vec3(.44, .30, .10) : pick < .8 ? vec3(.40, .20, .34) : vec3(.26, .30, .18)) * (.65 + .6 * n2);
    float f = smoothstep(.008, .002, px), rib = sin(atan(vL.z, vL.x) * 38. + 3. * n1 + 2. * sin(R * 9.));
    a *= mix(1., .88 + .2 * smoothstep(-.7, .7, rib), f); h += .0022 * rib * f;
    a = mix(a, vec3(.58, .53, .38), smoothstep(.88, 1.04, R));
  } else if (k < 5.5) { // a net of fine branches: what lies between them is not there
    a = pick < .5 ? vec3(.70, .09, .07) : pick < .8 ? vec3(.78, .34, .06) : vec3(.52, .13, .44);
    // ribs that fork on their way out, and fine rungs between them
    float r = length(vL.xy), f = smoothstep(.05, .015, px / vK.z), lv = floor(log2(max(r, .03) * 9.)), many = 9. * exp2(max(lv, 0.));
    float an = (atan(vL.y, vL.x) / 3.1416 + .035 * sin(r * 7. + s * 20.) + .10 * (n1 - .5) + .03 * (n2 - .5)) * many, cell = floor(an);
    float rung = fract(r * 34. + 3.7 * fract(cell * .618) + 2. * n2);
    float net = max(smoothstep(.31, .39, abs(fract(an) - .5)), step(rung, .19));
    if (mix(.62, net, f) < .45 + .1 * n1 || r > .95 + .16 * n2) discard;
    a *= .75 + .5 * smoothstep(.27, .45, abs(fract(an) - .5)) * f; h += .004 * net * f;
    a *= .7 + .6 * n2;
  } else if (k > 9.5) { // giant clam: a scaly shell, between its lips the flesh, blue, green or brown with bright spots
    float in_ = smoothstep(.0, .06, vTip - .5);
    vec3 f1 = pick < .4 ? vec3(.05, .13, .36) : pick < .7 ? vec3(.05, .22, .17) : vec3(.36, .22, .10);
    a = mix(vec3(.46, .43, .36) * (.5 + .7 * n2), f1 * (.7 + .8 * n2), in_);
    vec2 c = cups(m * 60.);
    a = mix(a, vec3(.22, .50, .55), in_ * step(c.x, .24) * step(.45, c.y) * smoothstep(.006, .002, px) * .8);
    a = mix(a, f1 * .25, in_ * smoothstep(.62, .56, vTip) * .8); a = mix(a, vec3(.02, .02, .03), smoothstep(.93, .98, vTip)); h += .004 * n3 + .01 * n2 * (1. - in_);
  } else { // rubble: dead pieces, turf and pink crusts on them
    a = mix(vec3(.38, .35, .29), vec3(.24, .22, .13), smoothstep(.3, .7, n2 + .3 * pick)); h += .012 * n2 + .004 * n3;
  }
  // nothing down there is all of one kind: pink crusts, turf in the hollows, pale scars
  if (k < .5 || k > 2.5 && k < 3.5 || k > 5.5 && k < 9.5) {
    float crust = bump(m * 4.3 + 50.) + .35 * (n2 - .5) + .12 * (n3 - .5), low = smoothstep(.75, .1, vL.y);
    a = mix(a, vec3(.42, .20, .25) * (.7 + .6 * n3), smoothstep(.70, .74, crust + .1 * low) * .85);
    a = mix(a, vec3(.16, .17, .07) * (.5 + n3), smoothstep(.60, .72, bump(m * 3.6 + 90.) * .8 + .3 * low + .15 * (n3 - .5)) * .9);
    a = mix(a, vec3(.52, .50, .42), smoothstep(.80, .83, bump(m * 6. + 130.) + .1 * (n3 - .5)) * .6);
  }
#endif
  a *= .8 + .4 * n3;
  // water swallows red first: what lies further off is given some of it back, or a whole reef would be one green
  a *= mix(vec3(1.), vec3(1.9, .88, 1.12), smoothstep(3., 15., vWay > 0. ? vWay * 1.4 : length(uCam - P)));
  // the relief turns the light
  { vec3 dx = dFdx(vP), dy = dFdy(vP), rx = cross(dy, N), ry = cross(N, dx); float det = dot(dx, rx), hx = clamp(dFdx(h), -2. * px, 2. * px), hy = clamp(dFdy(h), -2. * px, 2. * px);
    vec3 t = abs(det) * N - sign(det) * (hx * rx + hy * ry); if (dot(t, t) > 1e-14) N = normalize(mix(N, normalize(t), .85)); }
  // sand and algae towards the foot
  a = mix(vec3(.15, .14, .09) * (.6 + .8 * n3), a, smoothstep(-.02, .2, vL.y + n2 * .16));
  float ao = (smoothstep(-.1, .6, vL.y) * .72 + .28) * (.6 + .4 * N.y);
  vec3 c = lit(a, N, P, .85, 0., .03, ao);
  // the sand and the water below throw light back up: no underside down here is black
  c += a * (uSunCol * max(uSun.y, 0.) * .30 + uSkyCol * .5) * vec3(.22, .78, .80) * smoothstep(.55, -.75, N.y) * (.45 + .55 * smoothstep(-.1, .4, vL.y));
  if (k > 4.5 && k < 5.5) c += a * uSunCol * max(uSun.y, 0.) * .22; // thin as lace: light comes through
  // the net of light that the waves throw on the bottom
  vec2 u = P.xz * .55;
  float w1 = sin(u.x * 2.1 + uT * 1.1 + 2. * sin(u.y * 1.3 + uT * .7)), w2 = sin(u.y * 2.3 - uT * .9 + 2. * sin(u.x * 1.7 - uT * .8));
  c *= .82 + .95 * pow(max(0., 1. - abs(w1 + w2) * .8), 3.) * max(N.y, 0.);
  if (sunk(vWay, uSteep, c)) discard;
  gl_FragColor = vec4(c, 1.);
}`;
function sheet(nu, nt) {
  const P = [],
    I = [];
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= nu; i++) P.push(i / nu, j / nt, 0);
  for (let j = 0; j < nt; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      I.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
    }
  return { P, I };
}
// staghorn: branches that fork upwards. fine: how many, and how many sides
function bush(many, sides) {
  const P = [],
    N = [],
    T = [],
    I = [];
  let no = 0;
  const twig = (x, y, z, dx, dy, dz, l, r, depth) => {
    const b = P.length / 3,
      e = [x + dx * l, y + dy * l, z + dz * l],
      ux = -dz,
      uz = dx,
      k = hypot(ux, uz) || 1;
    no++;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * 2 * PI,
          c = cos(a),
          s = sin(a),
          // two directions across the twig
          nx = (ux / k) * c - ((dy * uz) / k) * s,
          ny = ((dz * ux - dx * uz) / k) * -s,
          nz = (uz / k) * c + ((dy * ux) / k) * s,
          R = r * (j ? 0.62 : 1);
        P.push((j ? e[0] : x) + nx * R, (j ? e[1] : y) + ny * R, (j ? e[2] : z) + nz * R);
        N.push(nx, ny, nz);
        T.push(j ? (depth ? 0.55 : 1) : depth === 2 ? 0 : 0.55 - 0.2 * depth, no);
      }
    // near by the end is a round cap
    const rings = sides > 3 ? 3 : 2;
    if (rings > 2)
      for (let i = 0; i < sides; i++) {
        const o = (b + sides + i) * 3;
        for (let q = 0; q < 3; q++) {
          const d = [dx, dy, dz][q];
          P.push(e[q] + (P[o + q] - e[q]) * 0.72 + d * r * 0.4);
          N.push(N[o + q] * 0.7 + d * 0.7);
        }
        T.push(depth ? 0.55 : 1, no);
      }
    const top = r * (rings > 2 ? 0.62 : 1);
    P.push(e[0] + dx * top, e[1] + dy * top, e[2] + dz * top);
    N.push(dx, dy, dz);
    T.push(depth ? 0.55 : 1, no);
    for (let i = 0; i < sides; i++) {
      const n = (i + 1) % sides;
      for (let q = 0; q < rings - 1; q++) {
        const c = b + q * sides;
        I.push(c + i, c + sides + i, c + n, c + n, c + sides + i, c + sides + n);
      }
      I.push(b + (rings - 1) * sides + i, b + rings * sides, b + (rings - 1) * sides + n);
    }
    if (depth)
      for (let q = 0; q < 2 + (depth > 1 ? 1 : 0); q++) {
        const a = dice(no, q, 1) * 2 * PI,
          t = 0.55 + 0.45 * dice(no, q, 2);
        let X = dx + cos(a) * 0.75,
          Y = dy * 0.8 + 0.35,
          Z = dz + sin(a) * 0.75;
        const m = hypot(X, Y, Z);
        ((X /= m), (Y /= m), (Z /= m));
        twig(x + dx * l * t, y + dy * l * t, z + dz * l * t, X, Y, Z, l * (0.62 + 0.25 * dice(no, q, 3)), r * 0.72, depth - 1);
      }
  };
  for (let i = 0; i < many; i++) {
    const a = (i / many) * 2 * PI + dice(i, 5),
      s = 0.35 + 0.35 * dice(i, 6);
    twig(cos(a) * 0.12, -0.05, sin(a) * 0.12, cos(a) * s, Math.sqrt(1 - s * s), sin(a) * s, 0.48, 0.062, sides > 5 ? 2 : 1);
  }
  return { P, N, T, I };
}
let herds = null;
const make = ({ P, N, T, I }, most, m) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  if (N) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  if (T) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2));
  g.setIndex(I);
  const a = ['iA', 'iB'].map((k) => {
    const b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    g.setAttribute(k, b);
    return b;
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
  o.renderOrder = 0.55;
  scene.add(ashore(o));
  // b: where the next choice is written while this one is on the screen
  return { o, g, a, b: a.map((q) => q.array.slice()), most, n: 0, m: 0, tris: I.length / 3 };
};
export function init() {
  const k = Q.slim ? 0.45 : 1,
    m = (d) => moving(mat(`${d}${VS}`, `${d}${COMMON}${FS}`, { uAt, uT, uSteep }, { side: THREE.DoubleSide })),
    round = m(''),
    twigs = m('#define BUSH\n');
  herds = [
    [
      make(sheet(44, 16), Math.round(24 * k), round),
      make(sheet(22, 8), Math.round(130 * k), round),
      make(sheet(11, 4), Math.round(500 * k), round),
    ],
    [
      make(bush(7, 7), Math.round(13 * k), twigs),
      make(bush(6, 5), Math.round(60 * k), twigs),
      make(bush(5, 3), Math.round(180 * k), twigs),
    ],
  ];
}
// ---- what grows where ----
const tiles = new Map(); // 'i,j' of 16 m squares -> [[E, N, y, level, kind, size, turn, seed], ...]
// a diver swims round the heads, over the clams and under the plates: two round steps to a head, a disc to a plate
function firm(key, L) {
  const posts = [];
  for (const [E, N, y, , kind, s, turn] of L) {
    if (turn >= 24 || s < 0.35 || (kind > 2 && kind !== 10)) continue;
    const [x, z] = toScene(E, N);
    if (kind === 2) posts.push(x, z, s * 0.85, y + s * 0.44, y + s * 0.58);
    else if (kind === 10) posts.push(x, z, s * 0.7, y - 0.2, y + s * 0.6);
    else posts.push(x, z, s * 0.88, y - 0.3, y + s * 0.42, x, z, s * 0.55, y - 0.3, y + s * 0.72);
  }
  if (posts.length) add('reef:' + key, { posts });
  return L;
}
let at = null,
  waits = 0;
export const list = () => [...tiles.values()].flatMap((l) => l ?? []); // for pictures and tests
export const forget = () => (at = lived = job = null); // the scene is measured from another point
// who lives over a coral: [look, size, at least, more, how high above it, how far they go]
const OVER = [
  ['damsel', 0.09, 8, 9, 0.25, 0.7],
  ['sergeant', 0.15, 3, 5, 0.7, 1.5],
  ['butterflyfish', 0.16, 2, 0, 0.3, 1.2],
  ['banner', 0.2, 2, 1, 0.6, 1.4],
  ['parrot', 0.36, 1, 1, 0.35, 2.6],
];
// what each fish is and how it goes about, worked out once when the corals near by are chosen; the nearest corals come first
const MOST = Q.slim ? 110 : 700; // swarm.js draws 280 on a phone, 700 elsewhere, and who comes last is left out: the schools want room as well
let shoal = [],
  lived = null; // where that was done
// homes: the corals near by that have fish, the nearest first; out: the list to fill
function* settle(homes, out) {
  // over some of the large heads stands a cloud of small orange fish, all facing the same way into the swell
  let crowds = 0,
    n = 0;
  for (const [E, N, y, level, kind, size, , seed] of homes) {
    if (kind > 1 || size < 0.6 || seed > 0.16 || crowds > 1) continue;
    crowds++;
    yield;
    const s = floor(seed * 1e6),
      many = (90 + floor(70 * dice(s, 1))) * (Q.slim ? 0.35 : 1);
    for (let m = 0; m < many; m++) {
      const a = 2 * PI * dice(s, m, 2),
        r = size * (0.3 + 1.1 * Math.sqrt(dice(s, m, 3))),
        up = dice(s, m, 5) ** 1.5;
      out.push({ E: E + cos(a) * r * (1 - 0.5 * up), N: N + sin(a) * r * (1 - 0.5 * up), level, look: 'anthias', p: 6.28 * dice(s, m, 4), v: 0.5 + 0.4 * dice(s, m, 8), far: 0.16, y: y + size * (0.75 + 0.9 * up) + 0.1, tint: dice(s, m, 6), long: 0.075 + 0.045 * dice(s, m, 7), face: 0.4 + (dice(s, m, 9) - 0.5) * 0.7 }); // prettier-ignore
    }
  }
  for (const [E, N, y, level, , size, turn, seed] of homes) {
    if (++n % 8 === 0) yield;
    const s = floor(seed * 1e6),
      [look, long, least, more, up, roam] = OVER[floor(turn * 7.3) % OVER.length];
    for (let m = least + floor(more * dice(s, 1)); m > 0; m--)
      if (out.push({
        E, N, level, look,
        p: 6.28 * dice(s, m, 2),
        v: (0.5 + 0.5 * dice(s, m, 3)) * (0.5 / roam ** 0.6),
        far: size + roam * (0.3 + 0.7 * dice(s, m, 4)),
        y: y + size * 0.7 + up * (0.4 + dice(s, m, 5)),
        tint: dice(s, m, 6),
        long: long * (0.75 + 0.5 * dice(s, m, 7)),
      }) >= MOST) return; // prettier-ignore
  }
}
// every fish has a coral it keeps to: it darts about over it and gives way to a diver
function guests(E, N, eye, T, swim) {
  for (const f of shoal) {
    const { p, far, level } = f,
      a = T * f.v + p,
      b = T * f.v * 1.7 + 2 * p,
      c = cos(a * 0.9),
      d = cos(b);
    let X = eye.x + f.E - E + far * (0.75 * sin(a) + 0.3 * sin(b)),
      Z = eye.z - f.N + N + far * (0.75 * c + 0.3 * d);
    const yaw =
        f.face !== undefined
          ? f.face + 0.35 * sin(a)
          : Math.atan2(0.675 * sin(a * 0.9) + 0.51 * sin(b), 0.75 * cos(a) + 0.51 * d),
      dx = X - eye.x,
      dz = Z - eye.z;
    if (dx * dx + dz * dz < 1 && eye.y < level + 0.5) {
      const near = Math.sqrt(dx * dx + dz * dz);
      ((X += (dx / (near + 0.05)) * (1 - near)), (Z += (dz / (near + 0.05)) * (1 - near)));
    }
    swim(f.look, X, Math.min(level - 0.12, f.y + 0.08 * sin(T * 0.8 + p)), Z, yaw, 0.1 * sin(T * 0.6 + p), T * 11 + p, f.tint, f.long, level, 0.07, 1); // prettier-ignore
  }
}
// Which corals are drawn from here, and with which body: worked out aside, a piece at each call, and shown all at once
const SHARE = 0.25, // milliseconds a frame
  NIGH = 0.121; // metres
let job = null,
  ready = false,
  stale = false; // more of the bottom has been planted
function* choose(E, N, x, y0, z, R) {
  const seen = [];
  let n = 0;
  for (const [k, list] of [...tiles]) {
    const [i, j] = k.split(',').map(Number),
      far = hypot((i + 0.5) * TILE - E, (j + 0.5) * TILE - N);
    if (far > R + 40) {
      if (list) (tiles.delete(k), remove('reef:' + k));
      continue;
    }
    const least = 0.023 * (far - TILE * 0.71 - 14);
    for (const c of list ?? []) {
      if (c[5] <= least) break;
      const d = hypot(c[0] - E, c[1] - N);
      // the far small ones would be a point or two in the haze of the water
      if (d < R && c[5] > (c[4] === 9 ? 0.03 * (d - 5) : 0.023 * (d - 14))) seen.push([d, c]);
      if (++n % 200 === 0) yield;
    }
  }
  yield;
  // the nearest first: they get the fine bodies, and if there are too many it is the far ones that are missing
  seen.sort((a, b) => a[0] - b[0]);
  yield;
  for (const L of herds) for (const h of L) h.m = 0;
  for (const [d, [e, n_, y, level, kind, size, turn, seed]] of seen) {
    const L = herds[kind > 5 && kind < 9 ? 1 : 0],
      fine = kind === 9 || size < 0.12 ? 9 : 0, // rubble needs no fine body
      h = L.find(
        (h, i) =>
          i === L.length - 1 ||
          (d < (i ? 11 + 6 * size + (kind === 4 ? 8 : 0) : L.length < 3 ? 12 + 6 * size : 3 + 4 * size) - fine && h.m < h.most),
      );
    if (h.m >= h.most) continue;
    const o = h.m++ * 4;
    h.b[0].set([e - E, y - y0, -(n_ - N), size], o);
    h.b[1].set([kind, turn, seed, level - y0], o);
    if (++n % 100 === 0) yield;
  }
  if (!lived || hypot(lived[0] - E, lived[1] - N) > 4 || !shoal.length) {
    const homes = seen.filter(([d, c]) => d < 30 && c[4] < 9 && c[7] < 0.42 && c[5] > 0.35).map(([, c]) => c),
      fish = [];
    for (const _ of settle(homes, fish)) yield;
    shoal = fish;
    lived = [E, N];
  }
  yield;
  at = [E, N];
  uAt.value.set(x, y0, z);
  stat.corals = 0;
  for (const L of herds)
    for (const h of L) {
      h.g.instanceCount = h.n = h.m;
      stat.corals += h.n;
      h.a.forEach((a, i) => {
        a.array.set(h.b[i].subarray(0, h.n * 4));
        a.clearUpdateRanges();
        a.addUpdateRange(0, max(1, h.n) * 4);
        a.needsUpdate = true;
      });
    }
  ready = true;
}
// a place has put blocks into the sea: what was planted round them is planted again, with what grows on them
tell((list) => {
  for (const [E, N] of list) {
    const k = `${floor(E / TILE)},${floor(N / TILE)}`;
    if (tiles.get(k)) (tiles.delete(k), remove('reef:' + k));
  }
});
const asked = [1e9, 0, 0, undefined]; // where and when it was last looked for, and the reef there
export function update(eye, T, sites, w, swim) {
  stat.tris = stat.calls = 0;
  const show = (yes) =>
    herds?.forEach((L) =>
      L.forEach((h) => ((h.o.visible = yes && h.n > 0), yes && h.n && ((stat.tris += h.n * h.tris), stat.calls++))),
    );
  const [E, N] = toCountry(eye.x, eye.z),
    site = hypot(E - asked[0], N - asked[1]) < 12 && T - asked[2] < 2 && T >= asked[2] ? asked[3] : ((asked[0] = E), (asked[1] = N), (asked[2] = T), (asked[3] = sites.find((s) => s.kind === 'reef' && hypot(s.E - E, s.N - N) < s.r + 80))); // prettier-ignore
  // the free camera cuts away what is nearer than half a metre: among corals it would look into hollow branches.
  // Whoever plays has a closeness of his own, that one is left alone
  // (and a hand above the water it would cut a strip out of the surface, through which the bed shines green)
  const level = eye.y < 3 && eye.y > -60 ? w.water(eye.x, eye.z) : null,
    among = level !== null && eye.y < level + 1.3 && (!!site || eye.y > level - 1);
  if (among && camera.closest === undefined) camera.closest = NIGH;
  else if (!among && camera.closest === NIGH) camera.closest = undefined;
  if (!site || eye.y > 45) return show(false);
  if (!herds) init();
  if (site.wall) water.uReef.value.set(...toScene(site.E, site.N), site.r + 40, SANDS);
  else water.uReef.value.z = 0;
  // the waves of plant(), counted from the zero of the scene
  const [e0, n0] = toCountry(0, 0),
    turn = (v) => v % (2 * PI);
  water.uBeds.value.set(turn(e0 / 11), turn(n0 / 17), turn(n0 / 13), turn(e0 / 19));
  water.uPatch.value.set(...phases(e0, n0).map(turn));
  uSteep.value = site.wall ? 0.75 : 0.07;
  water.uRich.value = site.wall ? 0 : (site.rich ?? 0.7);
  const plot = plotAt(sites, E, N, 150);
  if (plot) water.uPlot.value.set(...toScene(plot.E, plot.N), plot.r);
  else water.uPlot.value.z = 0;
  uT.value = T % 4096;
  const R = Q.slim ? 40 : 66,
    I = floor(E / TILE),
    J = floor(N / TILE),
    n = Math.ceil(R / TILE);
  for (let i = I - n; i <= I + n && waits < 6; i++)
    for (let j = J - n; j <= J + n && waits < 6; j++) {
      const k = `${i},${j}`;
      if (tiles.has(k) || hypot((i + 0.5) * TILE - E, (j + 0.5) * TILE - N) > R + 12) continue;
      tiles.set(k, null);
      waits++;
      later(() => {
        waits--;
        tiles.set(
          k,
          hypot(site.E - E, site.N - N) < site.r + 80
            ? firm(
                k,
                site.wall
                  ? plant(i, j, site, w)
                  : [...plant(i, j, site, w), ...settled(i, j, TILE, w)].sort((a, b) => b[5] - a[5]),
              )
            : [],
        );
        stale = true;
      });
    }
  if (!job && (!at || stale || hypot(at[0] - E, at[1] - N) > 1.5))
    ((stale = false), (job = choose(E, N, eye.x, eye.y, eye.z, R)));
  // a little in each frame; at once only where nothing right is on the screen
  if (job) {
    const t = performance.now();
    while (!job.next().done) if (at && performance.now() - t > SHARE) break;
    if (ready) ((ready = false), (job = null));
  }
  if (swim) guests(E, N, eye, T, swim);
  show(true);
}
