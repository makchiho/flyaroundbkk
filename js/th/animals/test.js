// Animals on an empty stage of land and sky, for pictures (tools/page.js) and for looking at them:
//   js/th/animals/test.html, then in the console or from the tool:
//   await look('dog', { yaw: 30, pit: 8, dist: 2, h: 16, pose: 'sit', v: 1.2, at: .25, set: 1, lod: 0, row: 4 })
import * as E from '../../engine.js';
import * as THREE from 'three';
import { land } from '../../land/index.js';
import { O, geo, frameOf } from '../../land/frame.js';
import * as show from './show.js';
import * as pieces from './pieces.js';
import * as swarm from './swarm.js';
import { KINDS, COATS } from './kinds/index.js';
import { Feet } from './gait.js';
import { posture, newPose, blend } from './rig.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  R = Math.PI / 180;
Object.assign(E.Q, { near: 2500, load: 100, trees: 700, shadow: 1024, tier: 1, mirror: false, keen: true });
await E.init(document.getElementById('c'), true);
// nothing hangs overhead here
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
show.init();
pieces.init();
// flat dry ground to stand on
{
  const g = new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2);
  E.scene.add(
    new THREE.Mesh(
      g,
      E.mat(
        'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
        (await import('../../glsl.js')).COMMON +
          `varying vec3 vP; void main() { float px = length(uCam - vP) * .0009; vec3 a = vec3(.30, .25, .19) * (.7 + .6 * textureLod(tNoise, vP.xz * .3, WLOD(px, .3)).r) * (.7 + .6 * textureLod(tNoise, vP.xz * 2.3, WLOD(px, 2.3)).a);
          gl_FragColor = vec4(lit(a, vec3(0., 1., 0.), vP, .95, 0., .02, 1.), 1.); }`,
      ),
    ),
  );
}
const focus = new THREE.Vector3();
// list of animals: { kind, x, z, yaw, pose, v (speed), at (phase of the stride), set, scale, ... }
let herd = [];
export async function put(L) {
  herd = [];
  for (const o of L) {
    let c;
    while (!(c = show.want(o.kind))) await wait(30);
    const rig = c.rig(),
      a = {
        x: 0,
        y: 0,
        z: 0,
        scale: 1,
        seed: 0.4,
        level: o.kind && KINDS[o.kind].afloat ? 60 : undefined, // under water, for those that swim
        clear: 0.05,
        ...o,
        yaw: (o.yaw || 0) * R,
        coat: show.pack(COATS[o.kind][o.set || 0]),
        c,
        rig,
        feet: rig.legs?.length ? new Feet(rig) : null,
        p: newPose(),
      },
      K = c.K,
      base =
        typeof o.pose === 'object'
          ? posture(o.pose)
          : K.poses?.[o.pose || 'stand']
            ? posture(K.poses[o.pose || 'stand'])
            : newPose();
    if (o.v) {
      const flat = () => 0,
        d = 1 / 240;
      let x = 0;
      a.feet.put(0, 0, 0, a.yaw, flat);
      for (let i = 0; i < 9000; i++) {
        x += o.v * d;
        const was = a.feet.phase;
        a.p.set(base);
        a.feet.step(d, x * Math.cos(a.yaw), 0, -x * Math.sin(a.yaw), a.yaw, o.v, 0, flat, a.p);
        if (i > 2400 && was <= (o.at || 0) && a.feet.phase > (o.at || 0)) break;
      }
      a.rel = a.feet.rel;
    } else a.p.set(base);
    K.finish?.(a.p, a, 0);
    herd.push(a);
  }
}
function draw() {
  show.begin(E.camera);
  pieces.begin(E.camera);
  for (const a of herd) {
    const px = show.size(a.c.K, a.x, a.y, a.z, a.scale),
      r = show.room();
    if (!r) break;
    a.rig.solve(a.p, a.yaw, 0, 0, a.rel || null, r[0], r[1]);
    const F = Array.from({ length: 12 }, (_, i) => a.rig.legs?.[Math.floor(i / 3)]?.D?.[i % 3] ?? 9);
    if (a.fruit) pieces.hold(a, a.rig, a.scale, a.fruit, a.left ?? 1, [0.78, 0.4, 0.03], 0.3);
    show.add(a.c, a, r[2], a.lod !== undefined ? [1000, 200, 20][a.lod] : px, F);
  }
  show.end();
  pieces.end();
}
export async function shot({ yaw = 0, pit = 10, dist = 3, y = 0.3, x = 0, z = 0, h, fov = 30, n = 5 } = {}) {
  if (h) E.setHour(h);
  const a = yaw * R,
    b = pit * R;
  E.camera.fov = fov;
  focus.set(x, y, z);
  // yaw 0: the right side of an animal that looks along +x
  E.camera.position.set(x - Math.sin(a) * Math.cos(b) * dist, y + Math.sin(b) * dist, z + Math.cos(a) * Math.cos(b) * dist);
  E.camera.lookAt(focus);
  E.camera.updateMatrixWorld();
  draw();
  for (let i = 0; i < n; i++) {
    E.frame(i ? 0 : 0.016, focus, dist);
    await wait(0);
  }
  console.log(JSON.stringify({ ...show.stat, all: E.stat.tris }));
}
export async function look(kind, o = {}) {
  await put(
    Array.from({ length: o.row || 1 }, (_, i) => ({
      kind,
      ...o,
      yaw: 0,
      x: (i - ((o.row || 1) - 1) / 2) * (o.gap || KINDS[kind].size * 1.5),
      at: o.v ? i / (o.row || 1) : 0,
      set: o.sets ? i : o.set,
      y: 0,
      z: 0,
    })),
  );
  await shot({ y: KINDS[kind].height * 0.55, dist: KINDS[kind].size * 3.4, ...o, x: o.cx || 0, z: 0 });
}
// a kind after a change in its file: await again('elephant', 'elephant') the skin, with true as third the body too
export async function again(id, file = id, body) {
  const M = await import(`./kinds/${file}.js?${Date.now()}`),
    K = Object.values(M).find((k) => k?.id === id);
  Object.assign(KINDS, { [id]: K });
  show.renew(K, body && (await import(`./flesh.js?${Date.now()}`)).grow(K), (await import(`./shade.js?${Date.now()}`)).body);
}
// the small and many: await swarmed((T) => fly('swallow', ...), T) draws what the function puts, see swarm.js for fly, swim, glow
export async function swarmed(f, o = {}) {
  swarm.init();
  const a = (o.yaw || 0) * R,
    b = (o.pit ?? 5) * R,
    D = o.dist || 3,
    c = [o.x || 0, o.y ?? 1, o.z || 0];
  if (o.h) E.setHour(o.h);
  herd = [];
  E.camera.position.set(c[0] - Math.sin(a) * Math.cos(b) * D, c[1] + Math.sin(b) * D, c[2] + Math.cos(a) * Math.cos(b) * D);
  E.camera.fov = o.fov || 30;
  E.camera.lookAt(focus.set(...c));
  E.camera.updateMatrixWorld();
  swarm.begin(E.camera);
  f(swarm);
  swarm.end();
  await shot({ fov: 30, n: 3, ...o, y: c[1], dist: D, h: 0 });
  swarm.begin(E.camera);
  swarm.end();
}
// a row of each look in the air, or sitting (open: 0)
export const birds = (L, o = {}) =>
  swarmed(({ fly }) => {
    let x = 0;
    const W = L.map((k) => swarm.span(k) * (o.open === 0 ? 0.8 : 1.15) * (o.size || 1)),
      all = W.reduce((a, b) => a + b, 0);
    L.forEach((k, i) => {
      fly(k, x + W[i] / 2 - all / 2, o.y ?? 1, 0, (o.turn ?? 60) * R, o.open === 0 ? 0.5 : 0.05, 0, o.flap ?? 0.35, o.open ?? 1, 0.3 + i * 0.17, o.size || 1); // prettier-ignore
      x += W[i];
    });
  }, o);
E.setHour(16);
Object.assign(window, { look, put, again, swarmed, birds, swarm, shot, show, E, KINDS, THREE });
document.title = 'ready';
