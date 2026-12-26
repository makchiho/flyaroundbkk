// The game at the wheel on a bare piece of land, without the city: js/play/garage/road.html
//   put('taxi', 10, 3, 90)            a parked one so many metres east and south of the middle, turned so many degrees
//   at(0, 0, 90, 'taxi')              the player there, on foot or in something new
//   await run(2, { gas: 1 })          so many seconds of the game with that input, then a picture
import * as E from '../../engine.js';
import * as THREE from 'three';
import * as Tr from '../../traffic.js';
import { land } from '../../land/index.js';
import { runPlain } from '../../hooks.js';
import { COMMON } from '../../shade/common.js';
import * as game from '../index.js';
import * as solid from '../solid.js';
import * as vehicles from '../vehicles.js';
import * as drive from '../drive.js';
const { play, camera } = game,
  R = Math.PI / 180,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, { near: 1500, load: 60, trees: 100, shadow: 1024, tier: 1, mirror: false });
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
Tr.init();
// ---- a yard with a ramp, walls and posts ----
const X = -2000,
  Z = 2000,
  Y = 0.35,
  base = land.at(X, Z),
  boxes = [
    // east and south of the middle, turn, half length, half width, from, to
    [30, -9, 0, 9, 0.2, 0, 2.6],
    [30, 14, 0, 0.2, 5, 0, 2.6],
    ...[0, 1, 2, 3, 4].map((k) => [44, -5 + k * 2.5, 0, 0.12, 0.12, 0, 1]),
    ...Array.from({ length: 12 }, (_, k) => [-24 - k * 0.6, 8, 0, 0.3, 2.2, 0, 0.1 + k * 0.1]),
  ];
solid.add('yard', { x: X, y: base, z: Z, boxes: [0, 0, 0, 90, 90, -1, Y] });
solid.add('things', { x: X, y: base + Y, z: Z, boxes: boxes.flat() });
const VS = 'varying vec3 vP, vN; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * p; }', // prettier-ignore
  FS = `varying vec3 vP, vN;
void main() {
  vec3 a = vec3(.055) * (.8 + .4 * ns(vP.xz * .7).g);
  float l = abs(mod(vP.z - 1.75, 3.5) - 1.75);
  a = mix(a, vec3(.5), smoothstep(.08, .06, l) * step(fract(vP.x / 9.), .4));
  if (vP.y > ${(base + Y + 0.03).toFixed(3)}) a = vec3(.42, .39, .34) * (.8 + .4 * ns(vP.xy * .4 + vP.z).r);
  gl_FragColor = vec4(lit(a, normalize(vN), vP, mix(.9, .25, uWet * step(vP.y, ${(base + Y + 0.03).toFixed(3)})), 0., .04, 1.), 1.);
}`,
  mat = E.mat(VS, COMMON + FS),
  yard = new THREE.Mesh(new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2), mat);
yard.position.set(X, base + Y, Z);
E.scene.add(yard);
for (const [x, z, , l, w, y0, y1] of boxes) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(l * 2, y1 - y0, w * 2), mat);
  b.position.set(X + x, base + Y + (y0 + y1) / 2, Z + z);
  E.scene.add(b);
}
// ---- the game ----
const C = { t: new THREE.Vector3(X, 0, Z), d: 10, pilot: null, stop() {}, hold() {}, set() {} },
  hand = {};
await game.init({ E, C, Tr, still: true });
await wait(300);
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: undefined, gas: undefined, back: undefined, kind: 'keys' }, hand); // prettier-ignore
const step = (dt) => {
  game.update(dt);
  C.pilot?.(dt);
  Tr.update(dt, E.camera.position);
  E.camera.updateMatrixWorld();
};
let warm = false; // after the first picture the land is there
export async function run(seconds, i = {}) {
  Object.assign(hand, i);
  for (let k = 0; k < Math.round(seconds * 30); k++) {
    step(1 / 30);
    for (const o of ['use', 'view', 'reset', 'lights', 'jump']) delete hand[o];
    if (k % 10 === 9) (runPlain(), await wait(0));
  }
  for (const o in hand) delete hand[o];
  let still = 0;
  const t0 = performance.now();
  for (let k = 0; k < (warm ? 20 : 200) && still < 3; k++) {
    E.stream(E.camera.position, C.t);
    await wait(10);
    still = E.idle() ? still + 1 : 0;
  }
  const t1 = performance.now();
  for (let k = 0; k < (warm ? 3 : 5); k++) (E.frame(k > 1 ? 0 : 0.016, C.t, C.d), await wait(0));
  warm = true;
  return state() + ` land ${((t1 - t0) / 1000).toFixed(1)} s, picture ${((performance.now() - t1) / 1000).toFixed(1)} s`;
}
const state = () => {
  const { me, ride } = play,
    q = (v) => +v.toFixed(2);
  return JSON.stringify({ mode: play.mode, at: [q(me.x - X), q(me.y - base), q(me.z - Z)], yaw: Math.round(me.yaw / R), ride: ride && [ride.id, q(ride.kmh), ride.gear, q(ride.revs)], offer: play.offer?.id, body: play.body.mode, phase: drive.state_()?.phase }); // prettier-ignore
};
const put = (id, x, z, turn = 0, look) =>
  vehicles.leave({ id, x: X + x, z: Z + z, y: base + Y, a: Math.PI / 2 - turn * R, ...(look && { look }) });
// nothing of the city is loaded here, so nobody waits for the ground
const at = (x, z, yaw = 90, id) => {
  if (id) return play.enter('drive', { ride: { from: 'stand', v: put(id, x, z, yaw), id }, again: true });
  return play.enter('foot', { x: X + x, z: Z + z, y: base + Y, yaw: yaw * R, from: 'drive', again: true });
};
Object.assign(window, { step, E, THREE, play, solid, camera, vehicles, drive, run, put, at, state, X, Z, C });
document.title = 'ready';
