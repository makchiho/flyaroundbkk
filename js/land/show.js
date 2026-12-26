// The land in the picture: sets everything up, follows the eye, and hands the renderer the squares of ground that can be seen.
import * as THREE from 'three';
import { O } from './frame.js';
import { land, uniforms, C } from './index.js';
import * as cover from './cover.js';
import * as stream from './stream.js';
import * as plants from './plants.js';
import { OLD } from './height.js';
import { loadSoil, soil, earthAt } from './soil.js';
import { select, sight } from './quadtree.js';
import { LAND_VS, LAND_FS, LAND_DEPTH } from '../shade/land.js';
import { COMMON } from '../shade/common.js';
const v = (value) => ({ value });
let E,
  G,
  grid,
  main,
  phone = false,
  K = 3.2;
const MOST = 1400, // squares at once
  look = v(new THREE.Vector4()),
  oldBox = v(new THREE.Vector4()),
  corner = v(new THREE.Vector2());
export const stat = { squares: 0, tris: 0, ms: 0 };
export const own = { ...uniforms, ...cover.uniforms, ...soil, uLook: look, uOld: oldBox, uCorner: corner, uWoods: v(1500) };
// 32 x 32 squares, two triangles each, counted in whole numbers from the south-west corner
function mesh() {
  const n = 33,
    p = new Uint8Array(n * n * 4),
    I = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      p.set([i, j, 0, 0], (j * n + i) * 4);
      if (i < 32 && j < 32) {
        const a = j * n + i;
        I.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
      }
    }
  return { p: new THREE.BufferAttribute(p, 4), i: new THREE.BufferAttribute(new Uint16Array(I), 1) };
}
export const list = (most = MOST) => {
  grid ??= mesh();
  const g = new THREE.InstancedBufferGeometry();
  g.index = grid.i;
  g.setAttribute('position', grid.p);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iP', a);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return g;
};
const send = (g, n) => {
  const a = g.attributes.iP;
  g.instanceCount = n;
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * 4);
  a.needsUpdate = true;
};
export async function init(ctx) {
  ({ E, G } = ctx);
  phone = E.Q.near < 2000;
  if (phone) K = 2.7;
  stream.open(E.renderer, phone, E.Q.near < 1500 || new URLSearchParams(location.search).has('lite'));
  await loadSoil(E.renderer, phone);
  const m = E.mat(LAND_VS, COMMON + LAND_FS, own, {
    stencilWrite: true, // Bangkok's river, which does not look at depth, must not shine through a hill
    stencilRef: 0,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  main = new THREE.Mesh(list(), m);
  main.name = 'land';
  main.renderOrder = -9;
  main.frustumCulled = false;
  main.matrixAutoUpdate = false;
  E.scene.add(main);
  if (!new URLSearchParams(location.search).has('noplants')) plants.init({ E, own, phone });
  land.on = true;
}
let last = 0,
  up = 100;
export function follow(eye) {
  const t = performance.now(),
    dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  up = Math.max(1, eye.y - land.at(eye.x, eye.z));
  stream.stream(eye, up, dt, E.Q.keen);
}
const pv = new THREE.Matrix4();
export function draw({ camera }) {
  const t = performance.now(),
    e = camera.position,
    g = main.geometry,
    a = g.attributes.iP.array;
  let n = 0;
  look.value.set(e.x, e.z, up, K);
  oldBox.value.set(OLD.west - O.x, -OLD.north - O.z, OLD.east - O.x, -OLD.south - O.z);
  // patterns repeat after 960 m at the latest, so a corner that jumps by that much is not noticed
  corner.value.set(Math.floor((e.x + O.x) / 960) * 960 - O.x, Math.floor((e.z + O.z) / 960) * 960 - O.z);
  earthAt(e.x + O.x, -e.z - O.z);
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  select(e, up, K, sight(pv), (x, z, s, l) => {
    if (n >= MOST) return;
    a[n * 4] = x;
    a[n * 4 + 1] = z;
    a[n * 4 + 2] = s;
    a[n * 4 + 3] = l;
    n++;
  });
  send(g, n);
  main.visible = n > 0;
  // one dot of the picture, in metres at a distance of one metre
  plants.draw({ camera, high: up, pv, px: (2 * Math.tan((camera.fov * Math.PI) / 360)) / E.renderer.domElement.height });
  stat.squares = n;
  stat.tris = n * 2048;
  stat.plants = plants.stat.tris;
  stat.ms = performance.now() - t;
}
export const busy = () => stream.busy();
