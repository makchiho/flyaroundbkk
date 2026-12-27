// The person alone on a slab of concrete, for pictures (tools/page.js) and for looking at: await shot({ wear: 'market', at, size, yaw })
import * as E from '../../engine.js';
import * as THREE from 'three';
import { COMMON } from '../../shade/common.js';
import { hooks } from '../../hooks.js';
import { ready } from './draw.js';
import * as hero from './index.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, { near: 2500, load: 1, trees: 1, shadow: 512, tier: 1, mirror: false, keen: false });
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.scene.clear();
const slab = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
  E.mat(
    'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    COMMON +
      `varying vec3 vP;void main(){float d=length(uCam-vP),a=.5+.5*pulse(vP.x/.6,.01,.99,d*.002)*pulse(vP.z/.6,.01,.99,d*.002);
      vec3 c=vec3(.30,.285,.26)*(.8+.4*textureLod(tNoise,vP.xz*.21,0.).r)*(.85+.3*textureLod(tNoise,vP.xz*2.7,0.).r)*a;gl_FragColor=vec4(lit(c,vec3(0.,1.,0.),vP,.85,0.,.03,1.),1.);}`,
  ),
);
E.scene.add(slab);
hooks.draw.push(ready);
const focus = new THREE.Vector3();
// walking goes towards +z here
const stairs =
    (up, rise = 0.16, on = 0.3) =>
    (x, z) => ({ y: up * rise * Math.floor(z / on + 0.5), nx: 0, ny: 1, nz: 0 }),
  slope = (up) => (x, z) => ({ y: up * 0.3 * z, nx: 0, ny: 0.958, nz: -up * 0.287 }),
  HILLS = {
    up: stairs(1),
    down: stairs(-1),
    climb: slope(1),
    descend: slope(-1),
    steep: stairs(1, 0.2, 0.22),
    steepdown: stairs(-1, 0.2, 0.22),
  };
let worn = null,
  seated = null,
  block = null,
  flight = null,
  hour = -1;
/** o: { wear: name of an outfit or parts of one, state, t: seconds of it, v: speed, face, at, size, yaw, pit, h, fov, n, wet, look };
 * or { ride: 'tuktuk', ... } for a seat in a vehicle, see test-ride.js;
 * from: [x, y, z] getting in from there, t seconds ago; to: [x, y, z] getting out to there, `after` seconds ago.
 * hill: 'up', 'down', 'climb' or 'descend': stairs or a slope (not drawn), 'steep' and 'steepdown': teak house stairs, drawn, that the way goes over */
window.shot = async (o = {}) => {
  const base = hero.OUTFITS.find((q) => q.id === (o.wear?.id ?? o.wear)) ?? hero.OUTFITS[0],
    outfit = typeof o.wear === 'number' ? hero.random(o.wear) : { ...base.look, ...(typeof o.wear === 'object' ? o.wear : {}) };
  if (!worn || (o.wear !== undefined && JSON.stringify(outfit) !== worn)) {
    const t = performance.now();
    await hero.look(outfit);
    worn = JSON.stringify(outfit);
    console.log('made in', (performance.now() - t) | 0);
  }
  const yaw = ((180 + (o.face ?? 0)) * Math.PI) / 180,
    v = o.v ?? 0,
    s = { vx: Math.sin(yaw) * v, vz: -Math.cos(yaw) * v, wet: o.wet ?? 0, look: o.look, ...o.state },
    steps = Math.round((o.t ?? 1) * 60),
    t0 = performance.now();
  E.ride.on = false;
  if (block) block.visible = !!o.wall;
  flight?.removeFromParent();
  flight = null;
  if (/steep/.test(o.hill)) {
    flight = new THREE.Group();
    for (let i = -20; i <= 20; i++) {
      const g = new THREE.BoxGeometry(1.1, 0.04, 0.24).translate(0, HILLS[o.hill](0, i * 0.22).y - 0.02, i * 0.22),
        q = new THREE.Mesh(g, slab.material);
      flight.add(q);
    }
    E.scene.add(flight);
    slab.visible = false;
  } else slab.visible = true;
  const wheels = o.ride && (await import('./test-ride.js'));
  if (!o.ride) seated?.away();
  seated = wheels || null;
  if (o.ride) {
    const ride = wheels.stage(o),
      n = Math.round((o.t ?? 2) * 60);
    if (o.from) (hero.place(...o.from, yaw), hero.pose({}, 1 / 60), hero.pose({}, 1 / 60)); // getting in: t is then the time since
    for (let i = 0; i < n; i++) hero.sit(ride, 1 / 60, o.seat ?? 0, i > 80 ? o.state : undefined);
    if (o.to) for (let i = 0; i <= (o.after ?? 0.4) * 60; i++) (hero.place(...o.to, yaw), hero.pose({}, 1 / 60));
  }
  // up a ledge as high as `wall`, t seconds after taking hold of it
  else if (o.wall) {
    if (!block)
      E.scene.add((block = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 2), new THREE.MeshBasicMaterial({ color: 0x55504a }))));
    block.scale.y = o.wall;
    block.position.set(0, o.wall / 2, 1.35);
    for (let i = 0; i <= steps; i++) {
      const [f, u] = hero.climb(i / 60, o.wall);
      hero.place(0, u, f, yaw);
      hero.pose({ mode: 'climb', t: i / 60, ledge: [0, o.wall, 0.35], high: o.wall }, 1 / 60);
    }
  }
  // walk up to where the picture is taken
  else
    for (let i = 0; i <= steps; i++) {
      const u = (i - steps) / 60;
      if (o.hill) s.ground = HILLS[o.hill];
      hero.place(s.vx * u, o.hill ? HILLS[o.hill](0, s.vz * u).y : 0, s.vz * u, yaw);
      hero.pose(s, 1 / 60);
    }
  if (steps && !o.ride) console.log('pose', ((performance.now() - t0) / steps).toFixed(2), 'ms');
  if (hour !== (o.h ?? 16)) E.setHour((hour = o.h ?? 16));
  const at = o.at ?? [0, 0.9, 0],
    size = o.size ?? 2,
    fov = o.fov ?? 28,
    d = size / 2 / Math.tan((fov * Math.PI) / 360),
    a = ((o.yaw ?? 0) * Math.PI) / 180,
    b = ((o.pit ?? 4) * Math.PI) / 180;
  E.camera.fov = fov;
  E.camera.closest = 0.05;
  E.camera.position.set(at[0] + Math.sin(a) * Math.cos(b) * d, at[1] + Math.sin(b) * d, at[2] + Math.cos(a) * Math.cos(b) * d);
  E.camera.lookAt(focus.set(...at));
  E.forget();
  for (let i = 0; i < (o.n ?? 7); i++) {
    E.frame(i ? 0.001 : 0.016, focus, d);
    await wait(0);
  }
};
Object.assign(window, { E, hero, THREE });
document.title = 'ready';
