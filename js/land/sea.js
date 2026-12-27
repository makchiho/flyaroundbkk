// The skin of the sea, the lakes and the rivers: a second mesh over the squares of js/land/quadtree.js that hold water (js/shade/land-water.js).
import * as THREE from 'three';
import { WAVE_FS } from '../shade/water.js';
import { SEA_VS, SEA_FS } from '../shade/land-water.js';
import { mirror } from '../shade/mirror.js';
import { COMMON } from '../shade/common.js';
import { BOATS, PIER } from '../shade/lotus.js';
import { geo, O } from './frame.js';
import { C, land } from './index.js';
import { RIVER } from '../river.js';
import { list } from '../th/list.js';
import { site } from '../th/site.js';
const v = (value) => ({ value }),
  V3 = THREE.Vector3;
const meshes = [];
let E, waves, sheet;
// Gulf, rivers and lakes, Andaman Sea
export const water = {
  uMurk: v([new V3(), new V3(), new V3()]),
  uReef: v(new THREE.Vector4(0, 0, 0, 0)), // a rock in the sea that is overgrown: x, z, how far it reaches, and how high the sand round it lies (js/th/animals/reef.js)
  uBeds: v(new THREE.Vector4()), // coral gardens on sand: where the scene stands in their waves (js/th/animals/reef.js, plant())
  uPatch: v(new THREE.Vector4()), // and of the patches in them
  uPlot: v(new V3()), // a garden set by hand: x, z, radius
  uRich: v(0), // and how much grows in them, 0: none here
  uBody: v([new V3(), new V3(), new V3()]),
  uRidge: v(new THREE.Vector4()),
  uSwell: v(1), // how open the sea is here: 1 on a coast, .12 in a bay that is closed on nearly every side
  uLotus: v(new THREE.Vector4()),
  uLotusBoat: v(BOATS),
};
/** skins: two lists of squares with one material */
export function init(ctx, skins) {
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
    { ...ctx.own, ...mirror, tSea: v(sheet.texture), tWave: RIVER.tWave },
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
  for (const g of skins) {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = 'sea';
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    E.scene.add(mesh);
    meshes.push(mesh);
  }
}
// The Andaman Sea, west of a line along the peninsula, is clear and blue, the Gulf shallow and green
const [w0, s0] = geo(98.75, 10.6),
  [w1, s1] = geo(100.35, 6.3),
  long = Math.hypot(w1 - w0, s1 - s0);
// Swell needs room. Of twelve directions, how many have open sea for 2300 m? Four or more: a coast (half of its directions are land).
// None or one: Maya Bay, the lagoon of Ko Hong, a lake. One direction a frame, all at once after a jump. It may begin with 500 m of land, for
// whoever stands behind the beach
// Water too wide for that rule and yet without swell: the two halves of Songkhla's lake, and the harbour of Chalong behind its islands
const LAKES = [
  [100.47, 7.22, 11500],
  [100.27, 7.5, 11000],
  [98.357, 7.812, 2500],
];
const ways = new Uint8Array(12);
let still = null,
  way = 0,
  from = [1e9, 1e9];
const free = (x, z, i) => {
  const a = (i * Math.PI) / 6,
    c = Math.cos(a),
    s = Math.sin(a);
  let wet = false;
  for (let d = 0; d <= 2300; d += d < 600 ? 60 : 100) {
    const w = land.water(x + c * d, z + s * d);
    if (w !== null && Math.abs(w) < 0.3) wet = true;
    else if (wet || d > 500) return 0; // (the walls of Maya Bay are thin)
  }
  return 1;
};
function swell() {
  const { x, z } = E.camera.position,
    jump = Math.hypot(x + O.x - from[0], z + O.z - from[1]) > 1500 || E.Q.keen;
  if (jump) for (let i = 0; i < 12; i++) ways[i] = free(x, z, i);
  else ways[way] = free(x, z, way);
  way = (way + 1) % 12;
  if (jump || !way) from = [x + O.x, z + O.z];
  // cliffs that a place has built itself are not in the ground: `calm: 300` in its place.js, metres round its origin
  still ??= [
    ...LAKES.map(([lon, lat, r]) => ({ E: geo(lon, lat)[0], N: geo(lon, lat)[1], r })),
    ...list.filter((p) => p.calm).map((p) => ({ ...site(p), r: p.calm })),
  ];
  const shut = still.some((p) => Math.hypot(p.E - O.x - x, -p.N - O.z - z) < p.r);
  const k = shut ? 0 : Math.min(1, Math.max(0, (ways.reduce((a, b) => a + b) - 1) / 3)),
    to = 0.12 + 0.88 * k;
  water.uSwell.value = jump ? to : water.uSwell.value + (to - water.uSwell.value) * 0.02;
}
/** once a frame: where that line is in the scene */
export function place() {
  swell();
  water.uRidge.value.set(w0 - O.x, -s0 - O.z, (s1 - s0) / long, (w1 - w0) / long);
  water.uLotus.value.set(PIER.E - O.x, -PIER.N - O.z, 0, Math.hypot(C.E - PIER.E, C.N - PIER.N) < 30000 ? 1 : 0);
}
water.uMurk.value[0].set(0.5, 0.17, 0.2);
water.uMurk.value[1].set(0.75, 0.55, 0.8);
water.uMurk.value[2].set(0.42, 0.075, 0.062);
water.uBody.value[0].set(0.012, 0.062, 0.058);
water.uBody.value[1].set(0.055, 0.06, 0.032);
water.uBody.value[2].set(0.006, 0.058, 0.082);
/** n: squares with water in the picture */
export function draw(n) {
  for (const m of meshes) m.visible = m.geometry.instanceCount > 0;
  if (!n) return;
  const auto = E.renderer.autoClear;
  E.renderer.autoClear = false;
  E.pass(waves, sheet);
  E.renderer.autoClear = auto;
}
