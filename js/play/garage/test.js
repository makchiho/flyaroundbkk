// The garage on a bare piece of land under the real sky: js/play/garage/test.html
//   await car('taxi', { yaw, dist, pit, h, rain, view: 'inside' | 'bonnet', open, steer, flags, seed, look: [right, up] })
import * as E from '../../engine.js';
import * as THREE from 'three';
import { land } from '../../land/index.js';
import { make } from './index.js';
import { SPECS, LIST } from '../vehicles-specs.js';
const R = Math.PI / 180,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  focus = new THREE.Vector3();
Object.assign(E.Q, { near: 2500, load: 100, trees: 200, shadow: 1024, tier: 1, mirror: true, keen: true });
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
// a yard of asphalt with a kerb of light and dark, so that speed, shadow and wheels have something to stand on
const X = -2000,
  Z = 2000,
  yard = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    E.mat(
      'varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      (await import('../../glsl.js')).COMMON +
        `varying vec3 vP;
void main() {
  vec3 a = vec3(.055) * (.8 + .4 * ns(vP.xz * .7).g);
  float l = abs(mod(vP.z - 1.75, 3.5) - 1.75);
  a = mix(a, vec3(.5), smoothstep(.08, .06, l) * step(fract(vP.x / 9.), .4));
  gl_FragColor = vec4(lit(a, vec3(0., 1., 0.), vP, mix(.9, .25, uWet), 0., .04, 1.), 1.);
}`,
    ),
  );
let now = null;
export async function car(id, o = {}) {
  const S = SPECS[id],
    y = land.at(X, Z) + 0.35 + (S.water ? 0.3 : 0);
  yard.position.set(X, y - (S.water ? 0.27 : 0), Z);
  E.scene.add(yard);
  if (now?.id !== id || o.seed !== undefined) {
    now?.done();
    now = make(id, { seed: o.seed ?? 0.37, ...o.dress });
  }
  if (o.h) E.setHour(o.h);
  if (o.rain !== undefined) ((E.G.uRain.value = o.rain), (E.G.uWet.value = o.rain ? 1 : 0));
  const m = new THREE.Matrix4().makeRotationY((o.head || 0) * R);
  m.setPosition(X, y, Z);
  const s = {
    matrix: m.elements,
    wheels: S.wheels?.map((w) => ({ up: 0, steer: w.steer ? o.steer || 0 : 0, turn: o.turn || 0.3 })) || [],
    bars: (o.steer || 0) * (S.bars?.r ? 7 : 1),
    doors: o.open ? [].concat(o.open) : [0, 0],
    kmh: o.kmh ?? 62,
    revs: o.revs ?? 0.4,
    gear: 3,
    wipe: o.wipe ?? -1,
    crank: 0.6,
    flags: o.flags ?? 0,
    dirt: o.dirt ?? 0.15,
    fast: (o.kmh ?? 0) / 3.6,
    view: o.view,
    dents: o.dents,
  };
  now.pose(s);
  const [L, W, H] = S.size;
  E.camera.fov = o.fov || 45;
  E.camera.up.set(0, 1, 0);
  let d = o.dist ?? L * 1.25 + 1.5;
  if (o.view) {
    const e = new THREE.Vector3(...(o.view === 'inside' ? S.view.eye : S.view.bonnet)).applyMatrix4(m),
      a = ((o.yaw || 0) - (o.head || 0)) * R, // to the right of straight on
      b = (o.pit ?? -6) * R,
      dir = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    E.camera.position.copy(e);
    E.camera.lookAt(e.clone().add(dir));
    E.camera.closest = 0.06;
    focus.copy(e).addScaledVector(dir, 12);
    E.camera.fov = o.fov || 62;
    d = 12;
  } else {
    const a = (o.yaw ?? 140) * R, // from the front, round by the right
      b = (o.pit ?? 14) * R;
    focus.set(X + (o.at?.[0] || 0), y + (o.at?.[1] ?? H * 0.45), Z + (o.at?.[2] || 0));
    E.camera.position.set(
      focus.x + Math.cos(a) * Math.cos(b) * d,
      focus.y + Math.sin(b) * d,
      focus.z + Math.sin(a) * Math.cos(b) * d,
    );
    E.camera.lookAt(focus);
    E.camera.closest = 0.1;
  }
  E.ride.on = false;
  let still = 0;
  for (let i = 0; i < 400 && still < 3; i++) {
    E.stream(E.camera.position, focus);
    await wait(10);
    still = E.idle() ? still + 1 : 0;
  }
  for (let i = 0; i < (o.n || 7); i++) {
    now.place();
    E.frame(i ? 0 : 0.016, focus, d);
    await wait(0);
  }
}
Object.assign(window, { car, E, THREE, LIST, now: () => now });
await car('taxi');
document.title = 'ready';
