// The skin of the sea, the lakes and the rivers: a second mesh over the squares of js/land/quadtree.js that hold water (js/shade/land-water.js).
import * as THREE from 'three';
import { WAVE_FS } from '../shade/water.js';
import { SEA_VS, SEA_FS } from '../shade/land-water.js';
import { mirror } from '../shade/mirror.js';
import { COMMON } from '../shade/common.js';
import { geo } from './frame.js';
import { smooth, mix } from './noise.js';
const v = (value) => ({ value }),
  V3 = THREE.Vector3;
let E, waves, sheet, mesh;
export const water = { uMurk: v([new V3(), new V3()]), uBody: v([new V3(), new V3()]) };
export function init(ctx, geometry) {
  E = ctx.E;
  // small waves, every one at the speed its length gives it, as on the river (js/river.js); here they come from one side
  let s = 977;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
    make = (size, n0, n1, wind, spread) =>
      Array.from({ length: 34 }, (_, i) => {
        const n = n0 * Math.pow(n1 / n0, (i + r()) / 34),
          a = wind + (r() + r() + r() - 1.5) * spread,
          x = Math.round(Math.cos(a) * n) || 1,
          y = Math.round(Math.sin(a) * n);
        return new THREE.Vector4(
          x,
          y,
          Math.sqrt(2 / 34) * (0.7 + 0.6 * r()),
          Math.sqrt((9.81 * 6.2832 * Math.hypot(x, y)) / size),
        );
      });
  waves = E.post(WAVE_FS, { uA: v(make(60, 3, 38, 0.5, 1.5)), uB: v(make(9.6, 4, 56, 0.5, 2.2)), uTime: ctx.G.uTime });
  sheet = E.rt(256, 256, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: ctx.phone ? 2 : 8,
  });
  const m = E.mat(
    SEA_VS,
    COMMON + SEA_FS,
    { ...ctx.own, ...mirror, tSea: v(sheet.texture) },
    {
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      depthWrite: true,
    },
  );
  mesh = new THREE.Mesh(geometry, m);
  mesh.name = 'sea';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  E.scene.add(mesh);
}
// The Andaman Sea is clear and blue, the Gulf shallow and green, and brown where the great rivers come in
const [w0, s0] = geo(98.75, 10.6),
  [w1, s1] = geo(100.35, 6.3),
  [bx, by] = geo(100.55, 13.35);
export function colours(E_, N) {
  const west = N < s0 + 60000 ? smooth(25000, -25000, E_ - mix(w0, w1, Math.min(1, Math.max(0, (N - s0) / (s1 - s0))))) : 0,
    mud = smooth(75000, 15000, Math.hypot(E_ - bx, N - by)),
    set = (u, i, a, b, c) => u.value[i].set(...a.map((x, j) => mix(mix(x, b[j], west), c[j], mud)));
  set(water.uMurk, 0, [0.5, 0.17, 0.2], [0.42, 0.075, 0.062], [1.1, 0.9, 1.2]);
  set(water.uBody, 0, [0.012, 0.062, 0.058], [0.006, 0.058, 0.082], [0.085, 0.085, 0.05]);
  water.uMurk.value[1].set(0.75, 0.55, 0.8);
  water.uBody.value[1].set(0.055, 0.06, 0.032);
}
/** n: squares with water in the picture */
export function draw(n) {
  mesh.visible = n > 0;
  if (!n) return;
  const auto = E.renderer.autoClear;
  E.renderer.autoClear = false;
  E.pass(waves, sheet);
  E.renderer.autoClear = auto;
}
