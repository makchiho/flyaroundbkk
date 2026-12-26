// Stones and boulders round the eye (js/shade/land-stones.js): squares of 64, in two sizes of square.
import * as THREE from 'three';
import { ring } from './ring.js';
import { land } from './index.js';
import { WEST, SOUTH } from './height.js';
import { old } from '../border.js';
import { kept } from '../th/pads.js';
import { O } from './frame.js';
import { hash } from './noise.js';
import { cutLand } from '../cut.js';
import * as boulders from './boulders.js';
import { STONE_VS, STONE_FS } from '../shade/land-stones.js';
import { COMMON } from '../shade/common.js';
const RINGS = [
    { side: 6, reach: 34, detail: 2 },
    { side: 24, reach: 140, detail: 1 },
  ],
  MOST = 90,
  rings = [],
  span = [0, 0],
  MANY = 900; // boulders at once
let big = null;
export function init({ E, own, phone }) {
  for (const r of RINGS) {
    const ball = new THREE.IcosahedronGeometry(1, phone ? 1 : r.detail),
      g = new THREE.InstancedBufferGeometry(),
      a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4, false, 64).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', ball.attributes.position);
    g.setAttribute('iP', a);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const o = new THREE.Mesh(g, E.mat(STONE_VS, COMMON + STONE_FS, own));
    o.name = 'stones';
    o.renderOrder = -5;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    E.scene.add(o);
    rings.push({ ...r, reach: phone ? r.reach * 0.6 : r.reach, g, a, o });
  }
  const g = new THREE.InstancedBufferGeometry(),
    slot = () => new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4).setUsage(THREE.DynamicDrawUsage),
    [p, q] = [slot(), slot()];
  g.setAttribute('position', new THREE.IcosahedronGeometry(1, phone ? 1 : 2).attributes.position);
  g.setAttribute('iP', p);
  g.setAttribute('iQ', q);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const o = new THREE.Mesh(g, E.mat('#define BIG\n' + STONE_VS, COMMON + STONE_FS, own));
  Object.assign(o, { name: 'boulders', renderOrder: -5, frustumCulled: false, matrixAutoUpdate: false });
  E.scene.add(o);
  big = { g, p, q, o, reach: phone ? 90 : 150 };
}
/** Once a frame, wherever one looks: the walker bumps into what lies behind them, too */
export const follow = (eye, high) => boulders.follow(eye, high > 200 ? 0 : big.reach, cutLand);
function drawBig(sees) {
  let n = 0;
  for (const [k, l] of boulders.all) {
    if (!l.length) continue;
    const [i, j] = k.split('_').map(Number),
      x = WEST + i * boulders.SIDE - O.x,
      z = -(SOUTH + j * boulders.SIDE) - O.z,
      y = l.map((s) => s.y);
    if (!sees(x - 2, Math.min(...y) - 2, z - boulders.SIDE - 2, x + boulders.SIDE + 2, Math.max(...y) + 3, z + 2)) continue;
    for (const s of l) {
      if (n === MANY) break;
      big.p.array.set([s.E - O.x, -s.N - O.z, s.size, s.seed], n * 4);
      big.q.array.set([s.tall, s.deep, s.turn, s.moss], n++ * 4);
    }
  }
  big.g.instanceCount = n;
  big.o.visible = n > 0;
  for (const a of [big.p, big.q]) (a.clearUpdateRanges(), a.addUpdateRange(0, n * 4), (a.needsUpdate = true));
}
export function draw({ camera, high, sees }) {
  drawBig(sees);
  for (const { side, reach, g, a, o } of rings) {
    const list = ring(camera.position, high, side, 0, reach, sees, (i, j, E, N) => {
        if (old(E + side / 2, N + side / 2) || !kept(E + side / 2, N + side / 2, 'tree')) return null;
        const y = land.at(E + side / 2 - O.x, -(N + side / 2) - O.z);
        span[0] = y - 2 - side * 0.4;
        span[1] = y + 2 + side * 0.4;
        return span;
      }),
      n = Math.min(MOST, list.length);
    for (let i = 0; i < n; i++) a.array.set([list[i][1], list[i][2], side, hash(list[i][3], list[i][4], 141)], i * 4);
    g.instanceCount = n * 64;
    o.visible = n > 0;
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * 4);
    a.needsUpdate = true;
  }
}
