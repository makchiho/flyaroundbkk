// Smoke of charcoal and steam of soup over the cooking places of a market. Only for the page: a place imports it when there is a document.
//   smoke(P, rows)   rows: [x, y, z, strength 0..1, kind 0 steam | 1 smoke of a grill | 2 incense, a thin thread]; one draw call for all of them;
//                    bulbs: [r, g, b] what the lamps of a night market throw on it from below after dark
//   its set(i, [x, y, z]) moves a source (a boat under way): what has risen already stays behind, because each puff remembers where it left
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
const PUFFS = 11;
const VS = `
precision highp float;
attribute vec4 iS;    // the source, and its strength
attribute vec4 iQ;    // number of the puff 0..1, seed, kind, speed of the source along x
attribute float iV;   // and along z
uniform float uTime;
uniform vec3 uEyeL;
varying vec2 vU;
varying vec4 vK;      // how thick, seed, age 0..1, kind
varying vec3 vP;
void main() {
  float kind = iQ.z, life = kind < .5 ? 3.2 : kind < 1.5 ? 6.5 : 5., t = uTime / life + iQ.x + iQ.y, age = fract(t), turn = floor(t), sec = age * life;
  float s = fract(sin(turn * 12.9898 + iQ.y * 78.233 + iQ.x * 37.7) * 43758.5453);
  // up quickly, then slower as it cools; the wind takes it, more the higher it is
  float up = kind < .5 ? 1.05 * (1. - exp(-sec * .75)) * 1.25 : kind < 1.5 ? 2.6 * (1. - exp(-sec * .42)) : .55 * sec * .5;
  float gust = .55 + .45 * sin(uTime * .23 + iS.x * .05), lean = up * up * .16 * gust;
  vec3 c = iS.xyz + vec3(lean + .10 * sin(uTime * .9 + s * 40. + up * 2.) * up, up, lean * .45 + .10 * cos(uTime * .7 + s * 20. + up * 1.7) * up);
  c -= vec3(iQ.w, 0., iV) * sec * .8;
  float r = (kind < .5 ? .15 + .48 * age : kind < 1.5 ? .16 + 1.05 * age : .02 + .10 * age) * (.75 + .5 * s) * (.7 + .3 * iS.w);
  vec3 f = normalize(uEyeL - c), side = normalize(vec3(f.z, 0., -f.x)), top = cross(f, side);
  vU = position.xy;
  vK = vec4(iS.w * smoothstep(0., .12, age) * pow(1. - age, 1.6), s, age, kind);
  vec3 p = c + side * position.x * r + top * position.y * r * (1.25 + .5 * age);
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  float d = distance(uEyeL, c);
  // gone where the eye stands in it, and far away
  vK.x *= smoothstep(.35, 1.3, d) * (1. - smoothstep(90., 130., d));
  gl_Position = vK.x > .002 ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying vec2 vU;
varying vec4 vK;
varying vec3 vP;
uniform vec3 uBulbs;
void main() {
  float r = dot(vU, vU);
  if (r > 1.) discard;
  float a = vK.y * 6.28, c = cos(a), s = sin(a);
  vec2 u = mat2(c, s, -s, c) * vU;
  // torn, never round: a coarse noise pushes the rim in and out, a finer one opens holes that grow with age
  float a1 = ns(u * .16 + vK.y * 7. + vec2(0., -vK.z * .10)).r, a2 = ns(u * .43 + vK.y * 3. + vec2(vK.z * .07, 0.)).g;
  float q = sqrt(r) + (a1 - .5) * 1.5 + (a2 - .5) * .7;
  float d = (1. - smoothstep(.05, .95, q)) * (1. - smoothstep(.45, 1., r)) * smoothstep(.18 + .22 * vK.z, .85, a1 * .5 + a2 * .5 + .12) * vK.x;
  d *= vK.w < .5 ? .40 : vK.w < 1.5 ? .46 : .34;
  if (d < .003) discard;
  vec3 V = normalize(vP - uCam);
  // droplets and ash throw light on: brightest when the sun stands behind them
  float mu = dot(V, uSun), ph = .22 + 1.9 * pow(max(mu, 0.), 6.) + .5 * max(mu, 0.);
  vec3 tint = vK.w < .5 ? vec3(.93, .95, .97) : vec3(.62, .66, .74);
  vec3 L = tint * (uSkyCol * .62 + uGndCol * .30 + uSunCol * max(uSun.y + .12, 0.) * ph * shadow(vP, uSun)) + localLight(vP, vec3(0., 1., 0.)) * tint * .7
    + uBulbs * tint * uNight * exp(-3.2 * vK.z);
  gl_FragColor = vec4(L * d, d);
}`;
export function smoke(P, rows, { bulbs = [0, 0, 0] } = {}) {
  const n = rows.length * PUFFS,
    g = new THREE.InstancedBufferGeometry(),
    S = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    Q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    V = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  rows.forEach(([x, y, z, s = 1, kind = 0], i) => {
    for (let k = 0; k < PUFFS; k++) (S.array.set([x, y, z, s], (i * PUFFS + k) * 4), Q.array.set([k / PUFFS, (i * 0.6180339) % 1, kind, 0], (i * PUFFS + k) * 4)); // prettier-ignore
  });
  for (const a of [S, Q, V]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iS', S).setAttribute('iQ', Q).setAttribute('iV', V);
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.Mesh(g, E.mat(VS, FS, { uEyeL: P.look.u.uEyeL, uBulbs: { value: new THREE.Vector3(...bulbs) } }, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); // prettier-ignore
  m.name = P.id;
  m.renderOrder = 6;
  E.scene.add(m);
  P.pose(m);
  return {
    mesh: m,
    /** a source that moves: where it is, and its speed in metres a second */
    set(i, x, y, z, vx = 0, vz = 0) {
      for (let k = i * PUFFS; k < (i + 1) * PUFFS; k++) {
        S.array[k * 4] = x;
        S.array[k * 4 + 1] = y;
        S.array[k * 4 + 2] = z;
        Q.array[k * 4 + 3] = vx;
        V.array[k] = vz;
      }
      S.needsUpdate = Q.needsUpdate = V.needsUpdate = true;
    },
  };
}
