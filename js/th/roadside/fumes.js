// Smoke over the grills and steam over the pots of the stands that are open, as soft puffs that turn to the eye. One draw call.
import * as THREE from 'three';
import { mat, scene, Q } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { hooks } from '../../hooks.js';
import { WIND_GLSL } from '../../shade/wind.js';
import * as stalls from './stalls.js';
const PUFFS = 9, // of one pot
  MOST = 40, // pots at a time
  REACH = 75;
// where it rises, in the metres of the stand: along, towards the road, up; 1 smoke, 0 steam; how much
const FROM = {
  cartGrill: [[-0.28, 0.02, 1.02, 1, 1]],
  cartBalls: [[0.32, 0.02, 1.04, 1, 0.6]],
  cartNoodle: [[-0.42, 0, 1.2, 0, 1]],
  cartPorridge: [[-0.4, 0, 1.3, 0, 1.2]],
  cartDough: [
    [-0.34, 0.02, 1.0, 0, 0.45],
    [0.5, -0.02, 1.25, 0, 0.6],
  ],
  cartCoffee: [[-0.36, 0, 1.4, 0, 0.7]],
  cartFried: [[-0.34, 0.02, 1.0, 0, 0.45]],
  cartSweets: [[-0.32, 0.02, 1.0, 0, 0.4]],
  cartSquid: [[0.24, 0.04, 1.04, 1, 0.8]],
  somtam: [
    [-1.05, 0.45, 0.72, 1, 1],
    [-1.1, -0.4, 0.95, 0, 0.5],
  ],
  bambooRice: [[0.9, 0.62, 0.3, 1, 1]],
  curryStand: [[0.54, 0.2, 0.86, 0, 0.35]],
};
const VS = `
${WIND_GLSL}
uniform vec3 uCam;
uniform float uTime;
attribute vec4 iA, iB;  // x y z seed ; sort, how much
varying vec2 vU;
varying vec3 vP;
flat varying vec4 vK;   // age, sort, how much, seed
void main() {
  float smoke = iB.x, seed = fract(iA.w * 91.7 + position.z * .377);
  float t = fract(uTime * mix(.42, .30, smoke) + position.z / ${PUFFS}. + seed * .13);
  vec2 W = windAt(iA.xz);
  W *= .34 / (1. + .12 * length(W));  // under awnings and between walls little of it is left
  float wind = uTime * .23 + iA.x * .01;
  vec3 c = iA.xyz;
  c.y += t * mix(1.0, 1.9, smoke) * (1. - .25 * t);
  c.xz += (W + vec2(sin(wind), cos(wind * .7)) * .3 * t * t * mix(.7, 1.5, smoke) + (vec2(fract(seed * 7.3), fract(seed * 13.1)) - .5) * (.10 + .3 * t));
  vec3 V = normalize(uCam - c), R = normalize(vec3(V.z, 0., -V.x)), U = cross(V, R);
  float r = mix(.07, mix(.34, .52, smoke), sqrt(t));
  vP = c + (R * position.x + U * position.y) * r;
  vU = position.xy;
  vK = vec4(t, smoke, iB.y, seed);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const FS = `
varying vec2 vU;
varying vec3 vP;
flat varying vec4 vK;
void main() {
  float d = length(uCam - vP), t = vK.x;
  vec4 n = ns(vU * .13 + vK.w * 5.3 + vec2(0., -uTime * .02)), m = ns(vU * .31 - vK.w * 3.1);
  float r = dot(vU, vU);
  float a = exp(-r * 3.4) * smoothstep(1., .7, r) * smoothstep(.18, .75, n.g * .65 + m.r * .5 - r * .2);
  a *= smoothstep(0., .10, t) * pow(1. - t, 1.4) * vK.z * mix(.52, .32, vK.y);
  a *= smoothstep(${REACH}., 45., d) * smoothstep(.3, 1.2, d);
  vec3 c = mix(vec3(.86), vec3(.60, .63, .68), vK.y) * (uSkyCol * .75 + uSunCol * .16);
  c += vec3(1., .74, .45) * uNight * mix(1.15, .7, vK.y) * (1. - t * .8);
  gl_FragColor = vec4(c, a);
}
`;
let mesh = null,
  buf = null,
  at = null,
  due = 0;
export function init() {
  const g = new THREE.InstancedBufferGeometry(),
    P = [],
    I = [];
  for (let j = 0; j < PUFFS; j++) {
    P.push(-1, -1, j, 1, -1, j, 1, 1, j, -1, 1, j);
    I.push(...[0, 1, 2, 0, 2, 3].map((k) => j * 4 + k));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * 8), 8).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
  g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  g.instanceCount = 0;
  mesh = new THREE.Mesh(g, mat(VS, COMMON + FS, {}, { transparent: true, depthWrite: false, side: 2 }));
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 6;
  mesh.name = 'roadside fumes';
  scene.add(mesh);
  hooks.shift.push(() => (at = null));
}
export function update(eye, up) {
  const now = performance.now();
  if (at && now < due && at.distanceTo(eye) < 8) return;
  due = now + 3000;
  at = (at || new THREE.Vector3()).copy(eye);
  let n = 0;
  const a = buf.array,
    most = Q.near < 2000 ? MOST / 2 : MOST;
  if (up < 400)
    for (const s of stalls.near(eye.x, eye.z, REACH)) {
      if (!FROM[s.kind] || !stalls.isOpen(s)) continue;
      const c = Math.cos(s.yaw),
        q = Math.sin(s.yaw);
      for (const [u, w, h, sort, much] of FROM[s.kind]) {
        if (n >= most) break;
        a.set([s.x + u * c + w * q, s.y + h, s.z - u * q + w * c, (s.seed * 0.618) % 1, sort, much, 0, 0], n++ * 8);
      }
    }
  mesh.geometry.instanceCount = n;
  mesh.visible = n > 0;
  buf.needsUpdate = true;
}
