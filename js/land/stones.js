// Stones and boulders round the eye (js/shade/land-stones.js): squares of 64, in two sizes of square.
import * as THREE from 'three';
import { ring } from './ring.js';
import { land } from './index.js';
import { kept } from '../th/pads.js';
import { O } from './frame.js';
import { hash } from './noise.js';
import { old } from './height.js';
import { STONE_VS, STONE_FS } from '../shade/land-stones.js';
import { COMMON } from '../shade/common.js';
const RINGS = [
    { side: 6, reach: 34, detail: 2 },
    { side: 24, reach: 140, detail: 1 },
  ],
  MOST = 90,
  rings = [],
  span = [0, 0];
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
}
export function draw({ camera, high, sees }) {
  for (const { side, reach, g, a, o } of rings) {
    const list = ring(camera.position, high, side, 0, reach, sees, (i, j, E, N) => {
        if (old(E + side / 2, N + side / 2)) return null; // no boulders in the old city
        if (!kept(E + side / 2, N + side / 2, 'tree')) return null;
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
