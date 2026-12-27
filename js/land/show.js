// The land in the picture: sets everything up, follows the eye, and hands the renderer the squares of ground that can be seen.
import * as THREE from 'three';
import { O } from './frame.js';
import { land, uniforms, levels, C } from './index.js';
import * as cover from './cover.js';
import * as stream from './stream.js';
import * as plants from './plants.js';
import * as forest from './forest.js';
import * as sea from './sea.js';
import * as stones from './stones.js';
import * as patch from './patch.js';
import { OLD } from '../border.js';
import { loadSoil, soil, earthAt, stoneAt } from './soil.js';
import { select, sight } from './quadtree.js';
import { LAND_VS, LAND_FS, LAND_DEPTH, NEAR, FAR } from '../shade/land.js';
import { COMMON } from '../shade/common.js';
import { mirror } from '../shade/mirror.js';
const v = (value) => ({ value });
let E,
  G,
  grid,
  skin, // the squares with water: near, with all their corners for the waves,
  flat, // and further out
  sheets, // the ground: near the eye, the same where it is so level that every other corner will do, and both for all beyond
  phone = false,
  K = 2.6;
let half = null; // the mesh with every other corner
const MOST = 1400, // squares at once
  look = v(new THREE.Vector4()),
  corner = v(new THREE.Vector2()),
  near = v(new THREE.Vector3());
export const stat = { squares: 0, tris: 0, ms: 0 };
export const own = {
  ...uniforms,
  ...cover.uniforms,
  ...soil,
  ...sea.water,
  uLook: look,
  uCorner: corner,
  uNear: near,
  uStep: v(Array.from({ length: 28 }, () => new THREE.Vector4())), // js/th/beach/prints.js
  uRock: patch.uRock,
  uWoods: v(1500),
  uHills: v(1), // the search for hills that stand in the way of the sun, or in the mirror of the water; 0: none
};
// 32 x 32 squares, two triangles each, counted in whole numbers from the south-west corner; or every other corner only
function mesh(by = 1) {
  const m = 32 / by,
    n = m + 1,
    p = new Uint8Array(n * n * 4),
    I = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      p.set([i * by, j * by, 0, 0], (j * n + i) * 4);
      if (i < m && j < m) {
        const a = j * n + i;
        I.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
      }
    }
  return { p: new THREE.BufferAttribute(p, 4), i: new THREE.BufferAttribute(new Uint16Array(I), 1) };
}
export const list = (most = MOST, corners = (grid ??= mesh())) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = corners.i;
  g.setAttribute('position', corners.p);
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
// The photographed grounds come with the first of the land: Bangkok's own ground does without them, so the city does not wait
let asked = null;
const soiled = () => (asked ??= loadSoil(E.renderer, phone).catch((e) => (console.error('soil', e), (soil.none = true))));
/** Can the land be seen as it is meant? */
export const dressed = () => !!soil.tSoil.value || !!soil.none;
export async function init(ctx) {
  ({ E, G } = ctx);
  phone = E.Q.near < 2000;
  if (phone) {
    K = 2.4;
    own.uHills.value = 0;
  }
  stream.open(E.renderer, phone, E.Q.near < 1500 || new URLSearchParams(location.search).has('lite'));
  if (E.Q.keen) await soiled();
  const pair = (fs) => {
    const m = E.mat(
      LAND_VS,
      fs,
      { ...own, ...mirror },
      {
        stencilWrite: true, // Bangkok's river, which does not look at depth, must not shine through a hill
        stencilRef: 0,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
      },
    );
    return [(grid ??= mesh()), (half ??= mesh(2))].map((corners) => {
      const o = new THREE.Mesh(list(MOST, corners), m);
      o.name = 'land';
      o.renderOrder = -9;
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      E.scene.add(o);
      return o;
    });
  };
  // the one for the distance first: it is there in a third of the time, and stands in for the other until that has come
  const far = pair(FAR + COMMON + LAND_FS);
  sheets = [...pair(COMMON + LAND_FS), ...far];
  for (let i = 0; i < 3; i++) caster(i);
  plants.init({ E, own, phone });
  stones.init({ E, own, phone });
  patch.init({ E, own, phone, mirror });
  skin = list(200);
  flat = list(MOST, mesh(2));
  sea.init({ E, G, own, phone }, [skin, flat]);
  forest.init({ E, own, phone, ask: stream.spare });
  land.on = true;
}
// Hills in the three shadow maps: one mesh for each, with squares chosen anew whenever the map is drawn (js/shadows.js)
function caster(i) {
  const g = list(900, (half ??= mesh(2))), // a hill's shadow does not need every corner
    from = v(new THREE.Vector4()),
    fine = [K, 2.4, 1.8][i],
    m = E.mat(LAND_VS.replace('landH(p)', '(landH(p) - .08 - cell * .06)'), LAND_DEPTH, { ...own, uLook: from }, { side: 2 }),
    o = new THREE.Mesh(g, m),
    eyes = new THREE.Matrix4();
  o.name = 'land';
  o.frustumCulled = false;
  o.matrixAutoUpdate = false;
  o.cast = (tx, j, map) => {
    if (j !== i) return false;
    const e = E.camera.position,
      a = g.attributes.iP.array;
    let n = 0;
    from.value.set(e.x, e.z, up, fine);
    eyes.multiplyMatrices(map.cam.projectionMatrix, map.cam.matrixWorldInverse);
    // Flat land throws no shadow, nor does a slope that is much gentler than the light, and what has not arrived yet is no mountain:
    // unknown ground once stood in all three maps, some four million triangles in the first frames of Bangkok
    const tan = Math.max(G.uSun.value.y, 0.03) / Math.hypot(G.uSun.value.x, G.uSun.value.z, 1e-3),
      want = (rise, s) => rise > [5, 13, 28][i] && rise > s * tan * 0.22;
    select(e, up, fine, sight(eyes), (x, z, s, l) => n < 900 && a.set([x, z, s, l], n++ * 4), {
      least: i,
      far: map.r * 3 + 2000,
      want,
    });
    send(g, n);
    return n || false;
  };
  E.shadowScene.add(o);
}
// The nearest still water, a flooded paddy, a pond or a quiet river, gets a picture of what stands round it (js/engine.js). One look a frame,
// further out each time; what a round has found is what the next picks from, by where the eye looks.
let turn = 0,
  found = [];
function pool(eye) {
  const n = 48,
    k = turn++ % n;
  if (!k) {
    E.mirrorAt('land', found.length && { spots: found });
    found = [];
  }
  const r = 3 + 130 * (k / n) ** 1.5,
    x = eye.x + Math.cos(k * 2.39996) * r,
    z = eye.z + Math.sin(k * 2.39996) * r,
    w = land.water(x, z),
    y = w === null ? land.flood(x, z) : Math.abs(w) > 0.4 ? w : null; // the sea moves too much for it
  if (y !== null && eye.y > y + 0.05) found.push({ x, z, y });
}
let last = 0,
  up = 100;
export function follow(eye) {
  soiled();
  const t = performance.now(),
    dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  up = Math.max(1, eye.y - land.at(eye.x, eye.z));
  stream.stream(eye, up, dt, E.Q.keen);
  forest.follow(eye, up);
  stones.follow(eye, up);
  patch.follow(eye, up);
  if (up < 80) for (let i = E.Q.keen ? 49 : 1; i--;) pool(eye);
}
const pv = new THREE.Matrix4();
export function draw({ camera }) {
  const t = performance.now(),
    e = camera.position,
    a = sheets.map((s) => s.geometry.attributes.iP.array),
    k = [0, 0, 0, 0],
    w = [skin, flat].map((s) => s.attributes.iP.array),
    m = [0, 0];
  look.value.set(e.x, e.z, up, K);
  G.uStand.value = Math.min(levels[4].reach, cover.layers[4].reach);
  G.uOld.value.set(OLD.west - O.x, -OLD.north - O.z, OLD.east - O.x, -OLD.south - O.z);
  // patterns repeat after 9600 m at the latest, so a corner that jumps by that much is not noticed
  corner.value.set(Math.floor((e.x + O.x) / 9600) * 9600 - O.x, Math.floor((e.z + O.z) / 9600) * 9600 - O.z);
  near.value.set(Math.round((e.x + O.x) / 480) * 480 - O.x, Math.round(e.y / 64) * 64, Math.round((e.z + O.z) / 480) * 480 - O.z);
  earthAt(e.x + O.x, -e.z - O.z);
  stoneAt(e.x + O.x, -e.z - O.z, O);
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const sees = sight(pv),
    there = G.uStand.value,
    // What has not arrived would be drawn as deep sea. Near Bangkok the plate round the city stands in for it (soils in js/engine.js);
    // further out its picture is drawn out into stripes, and open sea is better
    bare =
      there < 45000 &&
      Math.hypot(Math.max(0, OLD.west - C.E, C.E - OLD.east), Math.max(0, OLD.south - C.N, C.N - OLD.north)) < 15000;
  // which program a square takes: the one for near the eye where any of it lies within NEAR metres and the finest table of kinds knows it all
  const { x: cx, y: cz } = uniforms.uLandC.value,
    knows = cover.layers[0].reach * 0.85,
    fine = sheets[0].layers.mask && E.renderer.properties.get(sheets[0].material).currentProgram, // (it is still being worked on: warm() in js/engine.js)
    out = (v, a, b) => Math.max(a - v, 0, v - b),
    close = (x, z, s, lo, hi) =>
      Math.hypot(out(e.x, x, x + s), out(e.z, z - s, z), out(e.y, lo - 30, hi + 30)) < NEAR + 10 &&
      Math.max(Math.abs(x - cx), Math.abs(x + s - cx), Math.abs(z - cz), Math.abs(z - s - cz)) < knows;
  select(e, up, K, sees, (x, z, s, l, lo, hi, wet, level) => {
    if (bare && Math.max(Math.abs(x + s / 2 - e.x), Math.abs(z - s / 2 - e.z)) + s / 2 > there) return;
    const i = (level ? 1 : 0) + (fine && close(x, z, s, lo, hi) ? 0 : 2);
    if (k[i] >= MOST) return;
    const far = l < 2 && m[0] < 200 ? 0 : 1;
    if (wet & 1 && m[1] < MOST) w[far].set([x, z, s, l], m[far]++ * 4);
    if (wet === 1 && (e.y > 0 || Math.hypot(out(e.x, x, x + s), out(e.z, z - s, z)) > 400)) return; // the deep sea hides its bed, but not from a diver
    const q = k[i]++ * 4;
    a[i][q] = x;
    a[i][q + 1] = z;
    a[i][q + 2] = s;
    a[i][q + 3] = l;
  });
  for (const [i, o] of sheets.entries()) {
    send(o.geometry, k[i]);
    o.visible = k[i] > 0;
  }
  send(skin, m[0]);
  send(flat, m[1]);
  sea.place();
  sea.draw(m[0] + m[1]);
  // one dot of the picture, in metres at a distance of one metre
  plants.draw({ camera, high: up, sees, px: (2 * Math.tan((camera.fov * Math.PI) / 360)) / E.renderer.domElement.height });
  stones.draw({ camera, high: up, sees, keen: E.Q.keen });
  forest.draw({ camera, high: up, sees });
  stat.squares = k[0] + k[1] + k[2] + k[3];
  stat.wet = m[0] + m[1];
  stat.tris = (k[0] + k[2]) * 2048 + (k[1] + k[3]) * 512 + m[0] * 2048 + m[1] * 512;
  Object.assign(stat, { plants: plants.stat.tris, trees: forest.stat.trees, crowns: forest.stat.crowns });
  stat.ms = performance.now() - t;
}
export const busy = () => stream.busy();
export const planted = forest.planted;
export const shown = (x, z) => stream.shown(x, z) && dressed();
export const share = (x, z) => stream.share(x, z) * (dressed() ? 1 : 0.8);
