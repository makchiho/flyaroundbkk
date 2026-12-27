// The light that the lamps of stands, stations and strings of bulbs throw on the ground round them: soft pools, one draw call.
//   light(key, rows)  x, height of the lamp, z, strength (below 0: coloured, as before a bar), height of the ground: five numbers a lamp;   drop(key)
import * as THREE from 'three';
import { mat, scene, Q } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { hooks } from '../../hooks.js';
import { cutLand } from '../../cut.js';
const MOST = 160,
  REACH = 170, // metres
  sets = new Map(); // key -> { a: five numbers a lamp, s: slope of the ground there along x and z, NaN before it is known }
const VS = `
attribute vec4 iA, iB;  // x, ground, z, strength ; slope x, slope z, reach, height of the lamp
varying vec2 vU;
varying vec3 vP;
flat varying vec3 vK;
flat varying float vH;
void main() {
  vH = step(.5, fract(floor(iA.x) * .37));
  vU = position.xz;
  vec2 q = position.xz * iB.z;
  vP = iA.xyz + vec3(q.x, dot(q, iB.xy) + .1, q.y);
  vK = vec3(iA.w, iB.z, iB.w);
  vec4 v = viewMatrix * vec4(vP, 1.);
  v.xyz *= 1. - .0025 - .04 / max(-v.z, 4.);  // a little nearer to the eye, so that uneven ground does not swallow it
  gl_Position = projectionMatrix * v;
}`;
const FS = `
varying vec2 vU;
varying vec3 vP;
flat varying vec3 vK;
flat varying float vH;
void main() {
  float r = length(vU);
  if (r > 1. || uNight < .02) discard;
  float d = length(uCam - vP), l = r * vK.y / vK.z;
  vec4 n = ns(vP.xz * .7), m = ns(vP.xz * 2.9);
  float a = pow(1. + l * l, -1.5) * smoothstep(1., .55, r) * (.55 + .5 * n.r + .5 * (m.g - .5) * smoothstep(40., 8., d));
  a *= abs(vK.x) * uNight * smoothstep(${REACH}., 110., d) * smoothstep(.2, .8, m.b + .45);
  vec3 c = vK.x > 0. ? vec3(1., .66, .34) : mix(vec3(1.1, .16, .62), vec3(.12, .62, 1.05), vH);
  gl_FragColor = vec4(c * vec3(.50, .47, .40) * a, 0.);
}`;
let mesh = null,
  buf = null,
  at = null;
export function init() {
  const g = new THREE.InstancedBufferGeometry(),
    P = [0, 0, 0],
    I = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    P.push(Math.cos(a) * 1.04, 0, Math.sin(a) * 1.04);
    I.push(0, ((i + 1) % 12) + 1, i + 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * 8), 8).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
  g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  g.instanceCount = 0;
  const add = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  mesh = new THREE.Mesh(g, mat(VS, COMMON + FS, {}, { transparent: true, depthWrite: false, side: 2, ...add }));
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 2;
  mesh.name = 'roadside glow';
  mesh.visible = false;
  scene.add(mesh);
  hooks.shift.push((dx, dz) => {
    for (const { a } of sets.values()) for (let i = 0; i < a.length; i += 5) ((a[i] += dx), (a[i + 2] += dz));
    at = null;
  });
}
export function light(key, rows) {
  // where lamps stand close, as in a market, they share the ground: their pools would add up to daylight
  const n = rows.length / 5,
    share = new Float32Array(n).fill(1);
  const by = Array.from({ length: n }, (_, i) => i).sort((a, b) => rows[a * 5] - rows[b * 5]); // from west to east
  for (let p = 0; p < n; p++)
    for (let q = p + 1; q < n && rows[by[q] * 5] - rows[by[p] * 5] < 6; q++) {
      const i = by[p],
        j = by[q],
        w = 1 - Math.hypot(rows[i * 5] - rows[j * 5], rows[i * 5 + 2] - rows[j * 5 + 2]) / 6;
      if (w > 0) ((share[i] += w * 0.8), (share[j] += w * 0.8));
    }
  for (let i = 0; i < n; i++) rows[i * 5 + 3] /= share[i];
  sets.set(key, { a: rows, s: new Float32Array((rows.length / 5) * 2).fill(NaN) });
  at = null;
}
export function drop(key) {
  if (sets.delete(key)) at = null;
}
export function update(eye, up) {
  if (!mesh) return;
  if (at && at.distanceTo(eye) < 12) return;
  at = (at || new THREE.Vector3()).copy(eye);
  const near = [],
    reach = Q.near < 2000 ? REACH * 0.6 : REACH;
  if (up < 500)
    for (const c of sets.values())
      for (let i = 0; i < c.a.length; i += 5) {
        const d = Math.hypot(c.a[i] - eye.x, c.a[i + 2] - eye.z);
        if (d < reach) near.push([d, c, i]);
      }
  near.sort((p, q) => p[0] - q[0]);
  const n = Math.min(near.length, MOST);
  for (let k = 0; k < n; k++) {
    const [, { a, s }, i] = near[k],
      j = (i / 5) * 2,
      [x, y, z, p, g] = a.subarray(i, i + 5),
      h = Math.max(1.2, y - g);
    if (s[j] !== s[j]) {
      const flat = g === 0 && cutLand(x, z) === 0; // Bangkok
      s[j] = flat ? 0 : (cutLand(x + 1.5, z) - cutLand(x - 1.5, z)) / 3;
      s[j + 1] = flat ? 0 : (cutLand(x, z + 1.5) - cutLand(x, z - 1.5)) / 3;
    }
    buf.array.set([x, g, z, Math.max(-1, Math.min(1, p * 1.5)), s[j], s[j + 1], 1.4 + h * 1.9, h], k * 8);
  }
  mesh.geometry.instanceCount = n;
  mesh.visible = n > 0;
  buf.needsUpdate = true;
}
