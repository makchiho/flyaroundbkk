// The person alone on a slab of concrete, for pictures (tools/page.js) and for looking at: await shot({ look, at, size, yaw, pit, h, pose })
import * as E from '../../engine.js';
import * as THREE from 'three';
import { COMMON } from '../../shade/common.js';
import { Figure, linear, ready } from './draw.js';
import { FALLS } from './falls.js';
import { Frame } from './pose.js';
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
const worker = new Worker(new URL('./work.js', import.meta.url), { type: 'module' }),
  asked = new Map();
worker.onmessage = ({ data }) => (data.error ? console.error(data.error) : asked.get(data.id)(data.A));
const make = (look, detail = 1) =>
  new Promise((ok) => (asked.set(asked.size, ok), worker.postMessage({ id: asked.size - 1, look, detail })));
const f = new Figure(true),
  focus = new THREE.Vector3();
let frame = null;
const paint = {
  0: 0xc48f6a,
  1: 0xc48f6a,
  2: 0xc48f6a,
  3: 0xc48f6a,
  4: 0xe8e4da,
  5: 0x3b4a63,
  6: 0xd8d5cd,
  7: 0x4a4a4c,
  8: 0xeeece6,
  9: 0xf4f4f0,
  10: 0x17110d,
  13: 0x333333,
};
window.shot = async (o = {}) => {
  if (o.look || !frame) {
    const t = performance.now(),
      A = await make({ top: {}, legs: {}, feet: { kind: 'trainers' }, ...o.look });
    console.log('made in', (performance.now() - t) | 0, A.index.length / 3, 'triangles', JSON.stringify(A.groups));
    f.wear(A);
    frame = new Frame(A.rest);
  }
  for (const [k, c] of Object.entries({ ...paint, ...o.paint })) f.u.uCol.value[k].copy(linear(c));
  const pose = FALLS[o.pose || 'stand']();
  frame.bend(pose);
  f.bones.set(frame.m);
  f.u.uFold.value.set(...(o.pose === 'reach' ? [1, 1, 0, 0] : o.pose === 'lap' ? [0, 0, 1, 1] : [0, 0, 0, 0]));
  f.root.makeRotationY(Math.PI - ((o.face ?? 0) * Math.PI) / 180);
  f.show(true);
  E.ride.on = true;
  E.ride.matrix.copy(f.root);
  E.setHour(o.h ?? 16);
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
  for (let i = 0; i < (o.n ?? 14); i++) {
    E.camera.updateMatrixWorld();
    ready();
    E.frame(i ? 0.001 : 0.016, focus, d);
    await wait(0);
  }
};
Object.assign(window, { E, f, THREE });
document.title = 'ready';
