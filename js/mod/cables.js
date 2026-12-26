// The black tangle overhead: power lines on the crossarms and thick sagging bundles of telephone, fibre and television cable below them,
// strung from pole to pole along the side streets. One draw call; strands are laid afresh around the eye as it moves.
//   run(key, points, seed, weight, how)   add a line of poles: points [[x, y, ground height, lean x, lean y], ...] in plan metres, the road on
//       their right; lean: metres a metre, may be left out. key groups runs so that drop(key) can remove them
//       how: 'thick' the poles of hero/furniture.js | 'town', 'open', 'low': those of th/roadside/models/posts.js: in town, on the open road, in villages
import * as THREE from 'three';
import { alt, mat, scene } from '../engine.js';
import { hooks } from '../hooks.js';
import { O, frameFor } from '../land/frame.js';
import { COMMON } from '../shade/common.js';
import { LAMPLIGHT } from '../shade/ground.js';
import { lampUniforms, small } from '../hero/ground.js';
const SEG = 10,
  MAX = 5200;
const VS = `
attribute vec2 position2;
attribute vec4 iA, iB;  // ends: xyz; how far it hangs (iA.w), how thick (iB.w)
attribute float iS;
uniform vec3 uCam;
uniform float uTime, uPxl;
varying vec3 vP;
varying vec3 vK;
void main() {
  float t = position2.x, h = fract(iS * 7.31);
  vec3 p = mix(iA.xyz, iB.xyz, t), dir = normalize(iB.xyz - iA.xyz + vec3(0., (t * 8. - 4.) * iA.w, 0.));
  float bow = 4. * t * (1. - t);
  p.y -= iA.w * bow;
  // strands wander in and out of the bundle, and all of it breathes in the wind
  vec3 side = normalize(vec3(dir.z, 0., -dir.x) + 1e-4);
  p += side * (sin(t * 9. + iS * 40.) * .05 * min(1., iA.w * 2.) + sin(uTime * (.7 + h * .5) + iS * 20.) * .05 * iA.w * bow);
  p.y += sin(t * 13. + iS * 70.) * .035 * min(1., iA.w * 2.) * step(.001, bow);
  vec3 v = uCam - p;
  float d = length(v), px = d * uPxl, r = iB.w;
  vec3 n = normalize(cross(dir, v / d) + 1e-5);
  float w = max(r, px * .6);
  p += n * position2.y * w;
  vP = p;
  vK = vec3(position2.y, r / w, h);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const FS =
  LAMPLIGHT +
  `
varying vec3 vP;
varying vec3 vK;
void main() {
  if (vK.y < fract(ign() + vK.z)) discard;
  vec3 V = normalize(uCam - vP);
  vec3 N = normalize(V + vec3(0., 1., 0.) * vK.x * .6 + cross(V, vec3(0., 1., 0.)) * vK.x * .5);
  vec3 a = vK.z > .93 ? vec3(.30, .14, .03) : vK.z > .86 ? vec3(.05, .07, .16) : vec3(.016, .016, .018);
  gl_FragColor = vec4(lit(a, N, vP, .55, 0., .04, .8) + a * lamplight(vP.xz).rgb * uNight * .7, 1.);
}
`;
const sets = new Map(), // key -> Float32Array of spans, STEP numbers each: ax, ay, ah, bx, by, bh, seed, weight, lean of a and of b, how
  STEP = 13,
  HOW = ['thick', 'town', 'open', 'low'];
hooks.shift.push(() => (at = null));
const list = (key) => sets.get(key) ?? sets.set(key, Object.assign([], { frame: frameFor(key) })).get(key);
export function run(key, pts, seed = 0, weight = 1, how = 'thick') {
  const o = list(key);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, ah = 0, au = 0, av = 0] = pts[i],
      [bx, by, bh = 0, bu = 0, bv = 0] = pts[i + 1];
    o.push(
      ax,
      ay,
      ah,
      bx,
      by,
      bh,
      (Math.abs(ax * 12.9898 + ay * 78.233 + seed) * 0.137) % 1,
      weight,
      au,
      av,
      bu,
      bv,
      HOW.indexOf(how),
    );
  }
  at = null;
}
// a service wire from a pole to the front of a building
export function service(key, a, b) {
  list(key).push(...a.slice(0, 3), ...b.slice(0, 3), (Math.abs(a[0] * 3.1 + b[1] * 7.7) * 0.37) % 1, -1, 0, 0, 0, 0, 0);
}
export const drop = (key) => sets.delete(key) && (at = null);
let mesh = null,
  buf,
  at = null;
const pxl = { value: 0.001 };
function start() {
  const g = new THREE.InstancedBufferGeometry(),
    p = [],
    ix = [];
  for (let i = 0; i <= SEG; i++) p.push(i / SEG, 1, i / SEG, -1);
  for (let i = 0; i < SEG; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position2', new THREE.BufferAttribute(new Float32Array(p), 2));
  g.setIndex(ix);
  buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * 9), 9).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0));
  g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  g.setAttribute('iS', new THREE.InterleavedBufferAttribute(buf, 1, 8));
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 700);
  mesh = new THREE.Mesh(g, mat(VS, COMMON + FS, { ...lampUniforms, uPxl: pxl }, { side: 2 }));
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 1;
  mesh.onBeforeRender = (r, sc, cam) =>
    (pxl.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (r.getRenderTarget()?.height || innerHeight));
  scene.add(mesh);
}
export function update(eye) {
  if (!sets.size) return;
  if (!mesh) start();
  const R = small() ? 260 : 460;
  if (at && Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z) < 14) return;
  at = (at || new THREE.Vector3()).copy(eye);
  mesh.visible = alt() < R + 100;
  if (!mesh.visible) return;
  const near = [];
  for (const o of sets.values()) {
    const x = O.x - o.frame[0] + eye.x, // the eye as these spans see it
      z = O.z - o.frame[1] + eye.z;
    for (let i = 0; i < o.length; i += STEP) {
      const d = Math.hypot((o[i] + o[i + 3]) / 2 - x, -(o[i + 1] + o[i + 4]) / 2 - z, eye.y - 8 - (o[i + 2] + o[i + 5]) / 2);
      if (d < R) near.push([d, o, i]);
    }
  }
  near.sort((a, b) => a[0] - b[0]);
  const a = buf.array;
  let n = 0;
  const put = (ax, ay, ah, bx, by, bh, sag, r, s) => {
    if (n >= MAX) return;
    const k = n++ * 9;
    a[k] = ax;
    a[k + 1] = ah;
    a[k + 2] = -ay;
    a[k + 3] = sag;
    a[k + 4] = bx;
    a[k + 5] = bh;
    a[k + 6] = -by;
    a[k + 7] = r;
    a[k + 8] = s;
  };
  for (const [d, o, i] of near) {
    const [ax0, ay0, ah, bx0, by0, bh, seed, weight, au, av, bu, bv, how] = o.slice(i, i + STEP),
      dx = o.frame[0] - O.x,
      dy = O.z - o.frame[1],
      [ax, ay, bx, by] = [ax0 + dx, ay0 + dy, bx0 + dx, by0 + dy];
    if (weight < 0) {
      if (d < 200) put(ax, ay, ah, bx, by, bh, 0.35, 0.007, seed);
      continue;
    }
    const l = Math.hypot(bx - ax, by - ay) || 1,
      nx = (by - ay) / l,
      ny = -(bx - ax) / l; // towards the road
    let q = seed * 233280;
    const r = () => (q = (q * 9301 + 49297) % 233280) / 233280,
      line = (h, w, sag, th, jh = 0) => {
        const wa = w + (r() - 0.5) * 0.04,
          j0 = (r() - 0.5) * jh,
          j1 = (r() - 0.5) * jh;
        put(
          ax + nx * wa + au * h,
          ay + ny * wa + av * h,
          ah + h + j0,
          bx + nx * wa + bu * h,
          by + ny * wa + bv * h,
          bh + h + j1,
          sag,
          th,
          r(),
        );
      },
      k = l / 30;
    if (how < 3)
      for (const w of d < 300 ? [-1.05, -0.4, 0.4, 1.05] : [-0.4, 1.05]) line(how ? 10.8 : 10.55, w, 0.45 * k * k + 0.1, 0.011);
    if (how > 1) {
      // on spools one above the other, and a telephone line or two below
      const [spool, phone] = how > 2 ? [7.2, 6.27] : [8.5, 6.83];
      if (d < 340) for (let j = 0; j < 4; j++) line(spool + j * 0.2, 0.17, 0.35 * k * k + 0.12 + r() * 0.08, 0.009);
      line(phone, 0.22, 0.6 * k * k + 0.15, 0.013);
      if (d < 200) line(phone + 0.05, 0.2, 0.75 * k * k + 0.2, 0.009);
      continue;
    }
    if (d < 340) for (const w of [-0.35, 0.1, 0.55, 0.9]) line(how ? 9.6 : 9.5, w, 0.6 * k * k + 0.15, 0.012);
    // the bundle itself: a few fat trunks, then loose strands that hang lower the later they were added
    const m = Math.round((d < 110 ? 22 : d < 220 ? 12 : 6) * Math.max(0.35, weight));
    line(8.1, 0.34, 0.75 * k, 0.05);
    line(8.35, 0.32, 0.65 * k, 0.035);
    line(7.85, 0.3, 0.95 * k, 0.03);
    for (let j = 0; j < m; j++)
      line(7.75 + r() * 0.8, 0.2 + r() * 0.22, (0.45 + r() * r() * 1.5) * k + 0.1, 0.006 + r() * 0.011, 0.2);
    if (d < 130) {
      // slack loops tied back to the pole
      for (let j = 0; j < 4; j++) {
        const t = (0.6 + r() * 2.2) / l,
          x = ax + (bx - ax) * t,
          y = ay + (by - ay) * t,
          h = 7.7 + r() * 0.6;
        put(
          ax + nx * 0.25,
          ay + ny * 0.25,
          ah + h,
          x + nx * 0.3,
          y + ny * 0.3,
          ah + h - r() * 0.2,
          0.3 + r() * 0.9,
          0.007 + r() * 0.006,
          r(),
        );
      }
      // and one or two that have come down the pole
      if (seed > 0.4)
        put(ax + nx * 0.24, ay + ny * 0.24, ah + 8, ax + nx * 0.3, ay + ny * 0.3, ah + 3.2 + r() * 2, 0.02, 0.009, r());
    }
  }
  mesh.geometry.instanceCount = n;
  mesh.geometry.boundingSphere.center.copy(eye);
  buf.clearUpdateRanges();
  buf.addUpdateRange(0, n * 9);
  buf.needsUpdate = true;
}
