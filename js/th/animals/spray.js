// Water an elephant throws over its back, and the rings that go out from whoever stands in the river. Two calls while somebody bathes, else none.
//   init(); begin(camera); jet(x, y, z, yaw, size, since, water) and rings(x, water, z, r, seed); end(T)
import * as THREE from 'three';
import { mat, scene } from '../../engine.js';
import { COMMON } from '../../glsl.js';
const { floor } = Math;
const JETS = 5,
  DROPS = 560,
  RINGS = 10,
  v = (value) => ({ value }),
  uAt = v(new THREE.Vector3()),
  uT = v(0),
  uJet = v(Array.from({ length: JETS }, () => new THREE.Vector4())),
  uHow = v(Array.from({ length: JETS }, () => new THREE.Vector4()));
// a drop: which jet, when it leaves, how it strays. It flies as anything thrown does, and is gone in the water
const VS = `
attribute vec4 iA;
attribute vec2 iB;
uniform vec3 uAt, uCam;
uniform vec4 uJet[${JETS}], uHow[${JETS}]; // the end of the trunk, seconds since the first drop; yaw, size, height of the water
varying vec3 vP;
varying vec2 vQ;
varying float vK;
void main() {
  int j = int(iB.x);
  vec4 J = uJet[j], H = uHow[j];
  float go = iA.x * iA.x * H.w, t = J.w - go, s = H.y, mist = step(.84, iB.y);
  // backwards over the head, a fan that opens
  vec3 d = vec3(-cos(H.x), 0., sin(H.x)), o = vec3(-d.z, 0., d.x);
  // most of it in one gush, what comes last falls short; the finest hangs in the air as mist
  float push = mix(1.12, .5, iA.x);
  vec3 w = (d * (1.7 + 1.5 * iA.y) + o * (iA.z - .5) * 1.7 + vec3(0., 2.7 + 1.1 * iA.w, 0.)) * sqrt(s) * push;
  float slow = mix(.9, 2.6, mist), drag = (1. - exp(-t * slow)) / slow, fall = mix(4.2, 1.1, mist);
  vec3 p = uAt + J.xyz + w * drag - vec3(0., fall * t * t, 0.);
  vec3 q = w * exp(-t * slow) - vec3(0., 2. * fall * t, 0.);
  float live = step(0., t) * step(t, 2.2) * step(H.z, p.y - uAt.y);
  vec3 V = normalize(uCam - p);
  // drawn out along its flight, as an eye or a lens sees it
  vec3 l = normalize(q - V * dot(q, V) + 1e-4), r = cross(V, l);
  float size = mix(.006 + .014 * iB.y * iB.y, .09 + .34 * t, mist), px = max(size, distance(uCam, p) * .0009);
  vP = p + r * position.x * px + l * position.y * (px + (1. - mist) * length(q) * .011);
  vQ = position.xy;
  vK = min(1., size / px) * (1. - smoothstep(1.4, 2.2, t)) * mix(1., .025 * (1. - smoothstep(.2, 1.2, t)), mist);
  gl_Position = live > .5 ? projectionMatrix * viewMatrix * vec4(vP, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS = `
varying vec3 vP;
varying vec2 vQ;
varying float vK;
void main() {
  float a = smoothstep(1., .25, length(vQ)) * vK;
  if (a < .004) discard;
  // clear water: the sky in it, and the sun when one looks towards it
  vec3 V = normalize(vP - uCam);
  float to = max(dot(V, uSun), 0.);
  gl_FragColor = vec4(uSkyCol * .75 + uSunCol * (.16 + .9 * pow(to, 6.)), a * .8);
}`;
const RVS = `
attribute vec4 iA, iB;
uniform vec3 uAt, uCam;
varying vec3 vP;
varying vec4 vC;
varying vec2 vQ;
void main() {
  vec3 p = uAt + iA.xyz + vec3(position.x, 0., position.y) * iA.w;
  p.y += .015 + distance(uCam, p) * .0006;
  vP = p;
  vQ = position.xy;
  vC = iB;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const RFS = `
varying vec3 vP;
varying vec4 vC;
varying vec2 vQ;
uniform float uT;
void main() {
  float r = length(vQ), k = r * vC.y;
  if (r > 1.) discard;
  // waves that go out from the body, longer and lower the further
  float w = 0., n = textureLod(tNoise, vP.xz * .11 + uT * .01, 0.).r;
  w += sin(k * 6.2 - uT * 4.1 + vC.x * 6.283 + n * 2.2);
  w += .6 * sin(k * 10.3 - uT * 5.6 + vC.x * 21. + n * 3.1);
  vec2 o = vQ / max(r, 1e-3);
  float slope = w * .16 * exp(-k * .42) * smoothstep(1., .55, r) * smoothstep(.9, 1.5, k);
  vec3 V = normalize(uCam - vP), N = normalize(vec3(o.x * slope, 1., o.y * slope));
  float fr = pow(1. - max(dot(N, V), 0.), 4.), sun = pow(max(dot(reflect(-V, N), uSun), 0.), 260.) * smoothstep(.01, .05, abs(slope));
  // only what the ring changes in the water that is there: lighter where it leans to the sky, darker where it leans away
  float up = dot(o, V.xz) * slope * 3.6;
  float a = .3 * (1. - exp(-abs(up) * 1.5)) + .12 * sun;
  gl_FragColor = vec4(uSkyCol * mix(.05, .55 + .5 * fr, smoothstep(.02, -.06, up)) + uSunCol * sun, a);
}`;
let drops, waves, A, B, n, k, e;
export const stat = { tris: 0, calls: 0 };
const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
export function init() {
  const g = quad(),
    a = new Float32Array(JETS * DROPS * 4),
    b = new Float32Array(JETS * DROPS * 2);
  let s = 1234567;
  const roll = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < JETS * DROPS; i++) {
    a.set([roll(), roll(), roll(), roll()], i * 4);
    b.set([floor(i / DROPS), roll()], i * 2);
  }
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 2));
  const how = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  drops = new THREE.Mesh(g, mat(VS, COMMON + FS, { uAt, uJet, uHow }, how));
  const q = quad();
  A = new THREE.InstancedBufferAttribute(new Float32Array(4 * RINGS), 4).setUsage(THREE.DynamicDrawUsage);
  B = new THREE.InstancedBufferAttribute(new Float32Array(4 * RINGS), 4).setUsage(THREE.DynamicDrawUsage);
  q.setAttribute('iA', A);
  q.setAttribute('iB', B);
  waves = new THREE.Mesh(q, mat(RVS, COMMON + RFS, { uAt, uT }, how));
  waves.renderOrder = 3;
  drops.renderOrder = 4;
  for (const o of [drops, waves]) {
    o.frustumCulled = o.visible = false; // each joins the scene when it is first needed: until then nobody makes its program
  }
}
export function begin(camera) {
  n = k = 0;
  e = uAt.value.copy(camera.position);
}
/** since: seconds since the water began to leave the trunk; on: how long it does, seconds */
export function jet(x, y, z, yaw, size, since, water, on = 1.3) {
  if (n >= JETS) return;
  uJet.value[n].set(x - e.x, y - e.y, z - e.z, since);
  uHow.value[n++].set(yaw, size, water, on);
}
export function rings(x, y, z, r, seed) {
  if (k >= RINGS) return;
  A.array.set([x - e.x, y - e.y, z - e.z, r], k * 4);
  B.array.set([seed, r, 0, 0], k++ * 4);
}
export function end(T) {
  uT.value = T % 1000;
  if (n && !drops.parent) scene.add(drops);
  if (k && !waves.parent) scene.add(waves);
  drops.visible = n > 0;
  drops.geometry.instanceCount = n * DROPS;
  waves.visible = k > 0;
  waves.geometry.instanceCount = k;
  if (k) A.needsUpdate = B.needsUpdate = true;
  stat.tris = 2 * (n * DROPS + k);
  stat.calls = (n > 0) + (k > 0);
}
