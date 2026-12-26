// The game on a small stage, without the city: the player, the camera and the flying tuk-tuk among blocks, for pictures (tools/page.js) in half a
// minute instead of six. await go(seconds, { move: [0, 1], run: true, jump: true, use: true }) plays, await see() draws; play, solid, E are there.
//   node S/tools/page.js NAME out.png js/play/stage/index.html "put(0,0,90)" "await go(2,{move:[0,1]})"
import * as E from '../../engine.js';
import * as THREE from 'three';
import { COMMON } from '../../shade/common.js';
import * as game from '../index.js';
import * as solid from '../solid.js';
import * as bird from '../../mod/bird.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, { near: 2500, load: 1, trees: 1, shadow: 1024, tier: 1, mirror: false, keen: false });
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.scene.clear();
const paint = (ink) =>
  E.mat(
    `varying vec3 vP,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
    COMMON +
      `varying vec3 vP,vN;void main(){float d=length(uCam-vP);vec3 q=vP+vN*.01;vec2 u=abs(vN.y)>.5?q.xz:abs(vN.x)>.5?q.zy:q.xy;
      float a=.55+.45*pulse(u.x,.01,.99,d*.002)*pulse(u.y,.01,.99,d*.002);
      vec3 c=vec3(${ink})*(.8+.4*textureLod(tNoise,u*.21,0.).r)*a;gl_FragColor=vec4(lit(c,normalize(vN),vP,.85,0.,.03,1.),1.);}`,
  );
const add = (geo, ink) => {
  const m = new THREE.Mesh(geo, paint(ink));
  E.scene.add(m);
  const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: 2 }));
  s.position.copy(m.position);
  E.shadowScene?.add(s);
  return m;
};
add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), '.30,.285,.26');
// east of the middle: a stair, a table of 1 m, walls of 2 and 3 m, a tower, a bench; north a long wall with an alley behind it
const BLOCKS = [
  ...[0, 1, 2, 3, 4, 5].map((k) => [3 + k * 0.32, 0, 0.16, 1.2, 0.17 * (k + 1)]),
  [7, 0, 2, 1.2, 1.02],
  [4, 6, 1, 1, 1],
  [4, 11, 1, 1, 2],
  [4, 16, 1, 1, 3],
  [16, 6, 3, 3, 9],
  [3, -4, 0.25, 0.9, 0.45],
  [0, -9, 14, 0.15, 3.2],
  [0, -11.4, 14, 0.15, 3.2],
];
const boxes = [];
for (const [x, z, hl, hw, top] of BLOCKS) {
  boxes.push(x, z, 0, hl, hw, 0, top);
  add(new THREE.BoxGeometry(hl * 2, top, hw * 2).translate(x, top / 2, z), top < 0.5 ? '.34,.19,.09' : '.42,.36,.30');
}
solid.add('stage', { boxes });
solid.load(0, 0, 60);
const C = { t: new THREE.Vector3(), d: 20, pilot: null, set() {}, hold() {}, stop() {} },
  { play } = game,
  ctx = {
    E,
    C,
    still: false,
    Tr: { sim: { cars: [], told: {}, guests: [], foreign: [], around: () => [] }, parked: new Map(), strays: [] },
  };
E.setHour(16);
await bird.init(ctx);
await game.init(ctx);
const see = async (n = 9) => {
  for (let i = 0; i < n; i++) {
    E.frame(i ? 0.001 : 0.016, C.t, C.d);
    await wait(0);
  }
};
const go = async (seconds, input = {}, draw = 9) => {
  const { jump, use, look = [0, 0], ...held } = input,
    n = Math.round(seconds * 30);
  for (let k = 0; k < n; k++) {
    Object.assign(play.input, { move: [0, 0], run: false, down: false }, held, {
      jump: !!jump && !k,
      use: !!use && !k,
      look: look.map((v) => v / n),
    });
    game.update(1 / 30);
    C.pilot?.(1 / 30);
    if (k % 10 === 0) await wait(0);
  }
  if (draw) await see(draw);
};
const put = (x, z, deg = 0, y = solid.ground(x, z, 0.3).y) => {
  play.enter('foot', { x, z, y, yaw: (deg * Math.PI) / 180, from: 'drive', again: true });
  return go(0.1, {}, 0);
};
Object.assign(window, { E, play, solid, game, go, see, put, bird, THREE, C });
for (let i = 0; i < 300 && !play.hero?.points?.head; i++) {
  await wait(100);
  if (!i) await put(0, 0, 90);
  await go(0.04, {}, 0);
}
await wait(1500);
document.title = 'ready';
