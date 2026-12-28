// What animals hold in their hands or carry in the mouth: lumps of fruit with bites taken out of them. One call for all of them, none without.
//   init(); begin(camera); put(x, y, z, size, colour, seed) or hold(a, rig, scale, how, left, colour, seed); end()
import * as THREE from 'three';
import { mat, scene } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { moving } from '../../traffic/moving.js';
const MOST = 40,
  uAt = { value: new THREE.Vector3() };
let o = null,
  g,
  A,
  B,
  n = 0;
const VS = `
attribute vec4 iA, iB;
uniform vec3 uAt;
varying vec3 vP, vN, vO;
varying vec4 vC;
void main() {
  float a = iB.w * 6.283, c = cos(a), s = sin(a);
  mat3 T = mat3(c, s * .6, -s * .8, 0., .8, .6, s, -c * .6, c * .8); // each lies in the hand another way
  vO = position;
  // longer than wide, and flat where it has been bitten
  vec3 p = position * vec3(1.35, .85, .95);
  p.x = min(p.x, .55 + .3 * iB.w);
  vec3 q = uAt + iA.xyz + T * p * iA.w;
  vP = q;
  vN = T * normalize(position / vec3(1.35, .85, .95));
  vC = iB;
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
}`;
const FS = `
varying vec3 vP, vN, vO;
varying vec4 vC;
void main() {
  float bite = smoothstep(.36, .46, vO.x);
  vec3 a = mix(vC.rgb, mix(vC.rgb, vec3(.85, .72, .5), .45), bite);
  vec3 n = normalize(mix(normalize(vN), normalize(vN + .5 * sin(vO.yzx * 9.)), bite));
  gl_FragColor = vec4(lit(a, n, vP, mix(.42, .25, bite), 0., .04, 1.), 1.);
}`;
export function init() {
  g = new THREE.InstancedBufferGeometry();
  const S = new THREE.IcosahedronGeometry(1, 2);
  g.setAttribute('position', S.attributes.position);
  A = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4).setUsage(THREE.DynamicDrawUsage);
  B = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', A);
  g.setAttribute('iB', B);
  o = new THREE.Mesh(g, moving(mat(VS, COMMON + FS, { uAt })));
  o.frustumCulled = false; // joins the scene with the first piece: until then nobody makes its program
}
export function begin(camera) {
  n = 0;
  uAt.value.copy(camera.position);
}
export function put(x, y, z, size, [r, gr, b], seed) {
  if (n >= MOST) return;
  const e = uAt.value;
  A.array.set([x - e.x, y - e.y, z - e.z, size], n * 4);
  B.array.set([r, gr, b, seed], n++ * 4);
}
// for a body that has been solved, standing at a.x, a.y, a.z; left: 1 whole .. 0 eaten
const spot = [0, 0, 0],
  GRIP = [0.036, -0.02]; // under the palm, where the fingers begin
function grip(rig, bone, [x, y], k) {
  const { X, R, no } = rig,
    i = no[bone] * 3,
    q = i * 3;
  for (let j = 0; j < 3; j++) spot[j] += (X[i + j] + R[q + j * 3] * x + R[q + j * 3 + 1] * y) * k;
}
export function hold(a, rig, s, how, left, colour, seed) {
  spot[0] = spot[1] = spot[2] = 0;
  if (how === 'both') (grip(rig, 'handR', GRIP, 0.5), grip(rig, 'handL', GRIP, 0.5));
  else if (how === 'mouth') grip(rig, 'jaw', [0.062, 0.002], 1);
  else grip(rig, how === 'left' ? 'handL' : 'handR', GRIP, 1);
  put(a.x + spot[0] * s, a.y + spot[1] * s, a.z + spot[2] * s, (0.013 + 0.017 * left) * s, colour, seed);
}
export const stat = { tris: 0, calls: 0 };
export function end() {
  stat.tris = n * 320;
  stat.calls = n ? 1 : 0;
  if (n && !o.parent) scene.add(o);
  o.visible = n > 0;
  g.instanceCount = n;
  if (!n) return;
  A.needsUpdate = B.needsUpdate = true;
}
