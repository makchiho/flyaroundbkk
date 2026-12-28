// The evening flight of a bat cave seen as a whole: thousands of them in one winding ribbon, like smoke. Each is two triangles whose place the
// graphics card works out from the clock, so the many cost the processor nothing. Close to the mouth flocks.stream adds some with real bodies.
//   begin()   put(site, T, on, cam)   on: 0..1 how many are out   end(stat)
import { CLIMB } from './flocks.js';
import * as THREE from 'three';
import { Q, mat, scene } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { moving, ashore } from '../../traffic/moving.js';
import { dice } from '../../play/online/clock.js';
export const LONG = 1250, // metres from the mouth to where they scatter over the fields
  V = 11; // metres a second
const v = (x) => ({ value: x }),
  most = () => (Q.near < 2000 ? 7000 : 18000);
export const SMOKE_VS = `
precision highp float;
attribute vec4 iD; // four dice
uniform vec3 uAt;  // the mouth
uniform vec4 uWay; // direction out of the hill x, z; clock; radians in a pixel
uniform vec2 uTurn; // the clock of its bends, which starts again where all of them do, and how far the stream has come, 0..1
varying float vI;
vec3 line(float d) {
  float k = d / ${LONG}., t = uTurn.x, side = 90. * sin(d / 170. - t * .05) * pow(k, .6) + 26. * sin(d / 61. + t * .11) * k;
  return vec3(uWay.x * d - uWay.y * side, ${CLIMB[0]}. * smoothstep(0., ${CLIMB[1]}., d) + 24. * sin(d / 140. - t * .07) * smoothstep(60., 500., d), uWay.y * d + uWay.x * side);
}
void main() {
  float t = uWay.z, u = fract(iD.x + uTurn.y);
  // they leave in gusts: thicker and thinner stretches travel along with them
  u += .0095 * sin(iD.x * 6.2832 * 9.) + .0018 * sin(iD.x * 6.2832 * 23.); // the sum of amplitude times rate stays under 1, or they pile up in clots
  u = clamp(u, 0., 1.);
  float d = ${LONG}. * u * (.3 + .7 * u), r = (1.8 + 13. * smoothstep(0., 900., d)) * pow(iD.y, .7), a = iD.z * 6.2832 + t * (.6 + iD.w);
  vec3 p = line(d), h = normalize(line(d + 3.) - p), s = normalize(cross(h, vec3(0., 1., 0.)));
  p += s * r * cos(a) + vec3(0., 1., 0.) * r * .7 * sin(a) + uAt;
  // each weaves a little on its own
  h = normalize(h + s * .35 * sin(t * 2.1 + iD.w * 60.) + vec3(0., .3 * sin(t * 1.7 + iD.y * 60.), 0.));
  s = normalize(cross(h, vec3(0., 1., 0.)));
  float far = length(p - cameraPosition), big = max(.16, far * uWay.w * 1.5), flap = sin(t * (52. + 14. * iD.w) + iD.y * 80.);
  p += h * position.x * big + s * position.z * big + vec3(0., 1., 0.) * abs(position.z) * flap * .8 * big;
  vI = min(1., .30 / big);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  // scattered at the end, and close to the eye the ones with bodies take over
  if (u > .985 || far < 14.) gl_Position = vec4(2., 2., 2., 1.);
}`;
export const SMOKE_FS = `
varying float vI;
void main() {
  if (ign() > .6 + .4 * vI) discard;
  gl_FragColor = vec4(vec3(.022, .019, .018) * (uSkyCol + .02), 1.);
}`;
let o = null,
  n = 0;
const uAt = v(new THREE.Vector3()),
  uWay = v(new THREE.Vector4()),
  uTurn = v(new THREE.Vector2());
export function init() {
  const g = new THREE.InstancedBufferGeometry(),
    N = most(),
    D = new Float32Array(N * 4);
  for (let i = 0; i < D.length; i++) D[i] = dice(i >> 2, i & 3, 77);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0.3, 0, 0, -0.35, 0, 0, -0.1, 0, 1, -0.1, 0, -1]), 3));
  g.setAttribute('iD', new THREE.InstancedBufferAttribute(D, 4));
  g.setIndex([0, 1, 2, 0, 3, 1]);
  o = new THREE.Mesh(g, moving(mat(SMOKE_VS, COMMON + SMOKE_FS, { uAt, uWay, uTurn }, { side: THREE.DoubleSide })));
  o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
  scene.add(ashore(o));
}
export const begin = () => (n = 0);
// is any of the ribbon in the picture? Balls along its way, wide enough for every bend. seen(x, y, z, r): show.seen
export function inView(site, seen) {
  const a = site.out ?? site.toward;
  for (let d = 0; d <= LONG; d += 125) {
    const k = d / LONG;
    if (seen(site.x + Math.cos(a) * d, site.y + site.up + CLIMB[0] * Math.min(1, d / CLIMB[1]), site.z - Math.sin(a) * d, 63 + 90 * k ** 0.6 + 26 * k + 40 + CLIMB[0] * 0.3)) return true; // prettier-ignore
  }
  return false;
}
export function put(site, T, on, cam, tall) {
  if (!o) init();
  n = Math.round(most() * on);
  const a = site.out ?? site.toward;
  uAt.value.set(site.x, site.y + site.up, site.z);
  uTurn.value.set(T % (200 * Math.PI), ((T * V) / LONG) % 1);
  uWay.value.set(Math.cos(a), -Math.sin(a), T % 4096, (2 * Math.tan((cam.fov * Math.PI) / 360)) / tall);
}
export function end(stat) {
  if (!o) return;
  o.visible = n > 0;
  o.geometry.instanceCount = n;
  if (n) ((stat.tris += n * 2), stat.calls++);
}
