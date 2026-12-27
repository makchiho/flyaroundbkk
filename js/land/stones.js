// Stones and boulders round the eye (js/shade/land-stones.js): squares of 64 places, in two sizes of square. Only places where a stone can lie
// are given to the graphics card: on grass that is one in a hundred, and the other 99 cost as many triangles as if they were seen.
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
  HEAP = 4096, // stones of one size at once
  LIKELY = { 0: 0.01, 1: 0.26, 2: 0.22, 3: 0.01, 7: 0.3, 8: 0.05, 13: 0.85 }, // the most `dens` can be in the shader, by the kind of ground
  rings = [],
  span = [0, 0],
  MANY = 900; // boulders at once
let big = null;
export function init({ E, own, phone }) {
  for (const r of RINGS) {
    const ball = new THREE.IcosahedronGeometry(1, phone ? 1 : r.detail),
      g = new THREE.InstancedBufferGeometry(),
      [a, b] = [0, 1].map(() =>
        new THREE.InstancedBufferAttribute(new Float32Array(HEAP * 4), 4).setUsage(THREE.DynamicDrawUsage),
      );
    g.setAttribute('position', ball.attributes.position);
    g.setAttribute('iP', a);
    g.setAttribute('iQ', b);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const o = new THREE.Mesh(g, E.mat(STONE_VS, COMMON + STONE_FS, own));
    o.name = 'stones';
    o.renderOrder = -5;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    E.scene.add(o);
    rings.push({ ...r, reach: phone ? r.reach * 0.6 : r.reach, g, a, b, o, known: new Map() });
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
  big = { g, p, q, o, reach: phone ? 90 : 230 };
}
/** Once a frame, wherever one looks: the walker bumps into what lies behind them, too */
export const follow = (eye, high) => boulders.follow(eye, high > 200 ? 0 : big.reach, cutLand);
function drawBig(sees, eye) {
  let n = 0;
  for (const [k, l] of boulders.all) {
    if (!l.length) continue;
    const [i, j] = k.split('_').map(Number),
      x = WEST + i * boulders.SIDE - O.x,
      z = -(SOUTH + j * boulders.SIDE) - O.z,
      y = l.map((s) => s.y);
    if (!sees(x - 2, Math.min(...y) - 2, z - boulders.SIDE - 2, x + boulders.SIDE + 2, Math.max(...y) + 3, z + 2)) continue;
    const far = Math.hypot(x + boulders.SIDE / 2 - eye.x, z - boulders.SIDE / 2 - eye.z) > 150;
    for (const s of l) {
      if (n === MANY) break;
      if (far && s.size < 1) continue;
      big.p.array.set([s.E - O.x, -s.N - O.z, s.size, s.seed], n * 4);
      big.q.array.set([s.tall, s.deep, s.turn, s.moss], n++ * 4);
    }
  }
  big.g.instanceCount = n;
  big.o.visible = n > 0;
  for (const a of [big.p, big.q]) (a.clearUpdateRanges(), a.addUpdateRange(0, n * 4), (a.needsUpdate = true));
}
// the places in a square where a stone can lie: [E, N, and four numbers of its own] each; null while the ground is not known yet
function places(side, i, j) {
  const out = [],
    [E0, N0] = [WEST + i * side, SOUTH + j * side];
  if (!boulders.known(E0, N0) || !boulders.known(E0 + side, N0 + side)) return null;
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++) {
      const p = i * 8 + u,
        q = j * 8 + v,
        [a, b, c, d] = [161, 162, 163, 164].map((k) => hash(p, q, k + side)),
        E = WEST + ((p + a) * side) / 8,
        N = SOUTH + ((q + b) * side) / 8,
        most = LIKELY[land.kind(E - O.x, -N - O.z)] ?? 0;
      if ((c * 37 + b) % 1 <= most) out.push(E, N, a, b, c, d);
    }
  return out;
}
export function draw({ camera, high, sees, keen }) {
  const eye = camera.position;
  drawBig(sees, eye);
  for (const { side, reach, g, a, b, o, known } of rings) {
    const list = ring(camera.position, high, side, 0, reach, sees, (i, j, E, N) => {
        if (old(E + side / 2, N + side / 2) || !kept(E + side / 2, N + side / 2, 'tree')) return null;
        const y = land.at(E + side / 2 - O.x, -(N + side / 2) - O.z);
        span[0] = y - 2 - side * 0.4;
        span[1] = y + 2 + side * 0.4;
        return span;
      }),
      [A, B] = [a.array, b.array];
    let n = 0;
    if (known.size > 600) known.clear();
    // one square a frame is looked at again, for the ground may have been painted anew; new ones come a few at a time
    for (const k of known.keys()) {
      known.delete(k);
      break;
    }
    let fresh = keen ? 1e3 : 12;
    for (const [, , , i, j] of list.slice(0, MOST)) {
      const key = i + '_' + j;
      let l = known.get(key);
      if (!l && fresh-- > 0 && (l = places(side, i, j))) known.set(key, l);
      if (!l) continue;
      for (let k = 0; k < l.length && n < HEAP * 4; k += 6) {
        const x = l[k] - O.x,
          z = -l[k + 1] - O.z;
        // only the large ones are seen from afar
        if (Math.hypot(x - eye.x, z - eye.z) > side * (2.2 + 3.6 * l[k + 4] ** 9)) continue;
        ((A[n] = x), (A[n + 1] = z), (A[n + 2] = side));
        ((B[n] = l[k + 2]), (B[n + 1] = l[k + 3]), (B[n + 2] = l[k + 4]), (B[n + 3] = l[k + 5]));
        n += 4;
      }
    }
    g.instanceCount = n / 4;
    o.visible = n > 0;
    for (const q of [a, b]) (q.clearUpdateRanges(), q.addUpdateRange(0, n), (q.needsUpdate = true));
  }
}
