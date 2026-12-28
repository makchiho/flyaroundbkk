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
import { select, sight, waters, UNIT } from './quadtree.js';
import { coarse, shades, begin, stat as measured } from './coarse.js';
import { WHOLE, PART, corners as cornersOf } from './squares.js';
import { WEST, SOUTH } from './height.js';
import { LAND_VS, LAND_FS, LAND_DEPTH, NEAR, FAR, DRY, GENTLE, TROD, DIVING, UNSOAKED } from '../shade/land.js';
import { COMMON } from '../shade/common.js';
import { mirror } from '../shade/mirror.js';
const v = (value) => ({ value });
let E,
  G,
  grid,
  skin, // the squares with water: near, with all their corners for the waves,
  flat, // and further out
  open, // and the open sea, beyond the last wave that lifts it
  pair, // makes one of the sheets below, from its shader
  sheets, // the ground, by program: PLAIN to DEEP near the eye and BEYOND. Each five times, for squares with ever fewer corners in their middle (js/land/coarse.js)
  phone = false,
  K = 2.6;
let half = null, // the mesh with every other corner
  thin = null; // and those with fewer in the middle
const MOST = 2600, // squares or quarters at once, of each kind
  look = v(new THREE.Vector4()),
  corner = v(new THREE.Vector2()),
  near = v(new THREE.Vector3());
export const stat = { squares: 0, tris: 0, ms: 0, cast: [0, 0, 0] }; // cast: triangles in the last drawing of each shadow map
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
const few = (I) => ({ p: (grid ??= mesh()).p, i: new THREE.BufferAttribute(new Uint16Array(I), 1) });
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
// (without them the land is drawn plain, and they are asked for once more every half minute)
const soiled = () =>
  (asked ??= loadSoil(E.renderer, phone).then(
    () => (soil.none = false),
    (e) => {
      console.error('soil', e);
      soil.none = true;
      if (!/ 404$/.test(e?.message)) setTimeout(() => ((asked = null), soiled()), 30000);
    },
  ));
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
  pair = (fs) => {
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
    thin ??= [...WHOLE.map((by) => few(cornersOf(by))), ...PART.map((by) => few(cornersOf(by, 16)))];
    return thin.map((corners) => {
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
  // (those for near by are made when the first square asks for them: the plains never need the one with beaches and cliffs)
  sheets = [];
  if (E.Q.keen) ((soaked = true), TEXT.forEach((_, p) => ask(p))); // a still has no time to ask
  for (let i = 0; i < 3; i++) caster(i);
  plants.init({ E, own, phone });
  stones.init({ E, own, phone });
  patch.init({ E, own, phone, mirror });
  skin = list(800, few(cornersOf(1, 16)));
  flat = list(MOST, few(cornersOf(2, 16)));
  open = list(400, few(cornersOf(8)));
  sea.init({ E, G, own, phone }, [skin, flat, open]);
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
    const sun = ((Math.atan2(-G.uSun.value.z, G.uSun.value.x) / Math.PI) * 4 + 8) % 8,
      put = (x, z, s, l, r, d) => {
        if (n === 900 || !shades(x, z, s, l, r, d, sun, tan)) return;
        a[n * 4] = x;
        a[n * 4 + 1] = z;
        a[n * 4 + 2] = s;
        a[n++ * 4 + 3] = 8;
      };
    begin(E.Q.keen ? 1e9 : 0.5, false);
    select(e, up, fine, sight(eyes), put, {
      least: i,
      far: map.r * 3 + 2000,
      want,
    });
    send(g, n);
    stat.cast[i] = n * 512;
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
  // Behind the loading screen nothing is drawn yet: what the first picture will stand on is asked for already
  if (sheets) ask(BEYOND);
  if (sheets && !drawn && up < NEAR)
    for (let i = 0; i < 9; i++) ask(needs(eye.x + (i % 3) * 80 - 100, eye.z + ((i / 3) | 0) * 80 - 60, UNIT));
  forest.follow(eye, up);
  stones.follow(eye, up);
  patch.follow(eye, up);
  if (up < 80) for (let i = E.Q.keen ? 49 : 1; i--;) pool(eye);
}
const PLAIN = 0,
  SLOPE = 1,
  COAST = 2, // (nearly every beach has a square steep enough for rock: one for level beaches would only be one more to wait for)
  PRINTS = 3, // where the player has left footprints
  DEEP = 4, // under a diver
  BEYOND = 5,
  TEXT = [DRY + GENTLE, DRY, '', TROD, DIVING, FAR],
  // until a program has come: those that can do as much, or nearly, the best first
  ELSE = [[SLOPE, COAST], [COAST], [], [COAST], [COAST]],
  GENTLY = 0.85; // metres a block of 16 posts may rise: less than it takes to show rock on its steepest side (`steep` in js/shade/land.js)
// Which program a square near the eye needs, by the blocks it lies in and those round it
function needs(x, z, s) {
  const E = x + O.x - WEST,
    N_ = -(z + O.z) - SOUTH,
    side = UNIT / 2,
    [a0, b0] = [E, N_].map((v) => Math.round(v / side) - 1),
    n = Math.round(s / side) + 2;
  let slope = false;
  for (let b = b0; b < b0 + n; b++)
    for (let a = a0; a < a0 + n; a++) {
      let w = levels[0],
        i = a,
        j = b;
      if (i * 16 < w.i0 || j * 16 < w.j0 || i * 16 + 16 > w.i1 || j * 16 + 16 > w.j1) ((w = levels[1]), (i >>= 2), (j >>= 2));
      const q = (j & 31) * 32 + (i & 31);
      if (w.high[q] < w.low[q]) return BEYOND; // nobody knows yet
      if (w.wet[q] & 4) return COAST;
      if (!(w.high[q] - w.low[q] < GENTLY)) slope = true;
    }
  return slope ? SLOPE : PLAIN;
}
const ask = (p) => (sheets[p] ??= pair((soaked ? '' : UNSOAKED) + TEXT[p] + COMMON + LAND_FS));
// The first rain: programs that know of it are made beside the others and take their place as they come. They stay, for they do for dry days too
let soaked = false,
  coming = [];
function rains() {
  if (!soaked && G.uWet.value > 0.001) {
    const old = sheets;
    soaked = true;
    sheets = [];
    old.forEach((_, p) => ask(p));
    [sheets, coming] = [old, sheets];
  }
  for (const [p, two] of coming.entries()) {
    if (!ready(two)) continue;
    for (const o of sheets[p]) E.scene.remove(o); // (not disposed of: all sheets share the corners of their squares)
    sheets[p][0].material.dispose();
    sheets[p] = two;
    delete coming[p];
  }
}
let drawn = false,
  before = null; // when the last picture was drawn
const ready = (two) => two && two[0].layers.mask && E.renderer.properties.get(two[0].material).currentProgram; // (else it is still being worked on: warm() in js/engine.js)
const pv = new THREE.Matrix4();
export function draw({ camera }) {
  const t = performance.now(),
    e = camera.position,
    many = WHOLE.length + PART.length,
    k = new Array(TEXT.length * many).fill(0),
    w = [skin, flat, open].map((s) => s.attributes.iP.array),
    m = [0, 0, 0],
    put = (p, by, x, z, s, w) => {
      const i = p * many + by;
      if (k[i] >= MOST) return;
      const a = sheets[p][by].geometry.attributes.iP.array,
        q = k[i]++ * 4;
      a[q] = x;
      a[q + 1] = z;
      a[q + 2] = s;
      a[q + 3] = w; // which part of it: LAND_VS in js/shade/land.js
    };
  let squares = 0;
  drawn = true;
  begin(E.Q.keen ? 1e9 : Math.min(6, 0.15 + 0.015 * (t - (before ?? t))));
  before = t;
  ask(BEYOND);
  rains();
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
    there_ = TEXT.map((_, p) => ready(sheets[p])),
    trod = own.uStep.value[0].w > 0,
    out = (v, a, b) => Math.max(a - v, 0, v - b),
    close = (x, z, s, lo, hi) =>
      Math.hypot(out(e.x, x, x + s), out(e.z, z - s, z), out(e.y, lo - 30, hi + 30)) < NEAR + 10 &&
      Math.max(Math.abs(x - cx), Math.abs(x + s - cx), Math.abs(z - cz), Math.abs(z - s - cz)) < knows;
  select(e, up, K, sees, (x, z, s, l, r, d) => {
    const [lo, hi, wet, rise] = r;
    if (bare && Math.max(Math.abs(x + s / 2 - e.x), Math.abs(z - s / 2 - e.z)) + s / 2 > there) return;
    let p = BEYOND;
    if (close(x, z, s, lo, hi)) {
      p = needs(x, z, s);
      if (p === COAST) {
        // (one metre: no water that shows a diver its bed lies higher, js/shade/land.js)
        if (e.y < 1) p = DEEP;
        else if (trod && Math.hypot(out(e.x, x, x + s), out(e.z, z - s, z)) < 26) p = PRINTS;
      }
      ask(p);
      if (p < BEYOND && !there_[p]) p = ELSE[p].find((q) => there_[q]) ?? BEYOND;
    }
    if (wet & 1) {
      // open sea in whole squares, else by quarters, and only those with water in them: fine where waves lift it, js/shade/land-water.js
      if (d > 420 && !(wet & 8) && m[2] < 400) w[2].set([x, z, s, 8], m[2]++ * 4);
      else
        for (let q = 0, h = s / 2; q < 4; q++) {
          const a = x + (q & 1) * h,
            b = z - (q >> 1) * h,
            is = waters(a + O.x, -b - O.z, h);
          if (!(is & 1) || !sees(a, lo, b - h, a + h, hi, b)) continue;
          const far = +!(is & 16 && Math.hypot(out(e.x, a, a + h), out(e.z, b - h, b), up) < 420 && m[0] < 800);
          if (m[far] < (far ? MOST : 800)) w[far].set([x, z, s, q + 4 * far], m[far]++ * 4);
        }
    }
    if ((wet & 3) === 1 && (e.y > 0 || Math.hypot(out(e.x, x, x + s), out(e.z, z - s, z)) > 400)) return; // the deep sea hides its bed, but not from a diver
    squares++;
    let by = coarse(x, z, s, l, r, d, e.y);
    if (by < 0) by = rise >= 0 && rise < 0.005 * d && d > 150 ? 8 + 85 : 8; // not measured yet: every 2nd corner loses about an eighth of the rise
    if (by < 8) put(p, by, x, z, s, -1);
    else
      for (let q = 0, h = s / 2; q < 4; q++) {
        const n = ((by - 8) >> (2 * q)) & 3,
          a = x + (q & 1) * h,
          b = z - (q >> 1) * h;
        if (sees(a, lo - 1, b - h, a + h, hi + 1, b)) put(p, WHOLE.length + n, x, z, s, n ? q + 4 : q);
      }
  });
  for (const [p, two] of sheets.entries())
    two?.forEach((o, i) => {
      send(o.geometry, k[p * many + i]);
      o.visible = k[p * many + i] > 0;
    });
  send(skin, m[0]);
  send(flat, m[1]);
  send(open, m[2]);
  sea.place();
  sea.draw(m[0] + m[1] + m[2]);
  // one dot of the picture, in metres at a distance of one metre
  plants.draw({ camera, high: up, sees, px: (2 * Math.tan((camera.fov * Math.PI) / 360)) / E.renderer.domElement.height });
  stones.draw({ camera, high: up, sees, keen: E.Q.keen });
  forest.draw({ camera, high: up, sees });
  stat.squares = squares;
  stat.kinds = TEXT.map((_, p) => k.slice(p * many, p * many + many).reduce((a, b) => a + b));
  stat.steps = thin.map((_, i) => k.reduce((a, n, q) => a + (q % many === i ? n : 0), 0));
  stat.wet = m[0] + m[1] + m[2];
  stat.sea = m[0] * 512 + m[1] * 128 + (m[2] * open.index.count) / 3;
  stat.tris = stat.sea + k.reduce((sum, n, i) => sum + (n * thin[i % many].i.count) / 3, 0);
  stat.measured = measured;
  Object.assign(stat, { plants: plants.stat.tris, trees: forest.stat.trees, crowns: forest.stat.crowns });
  stat.ms = performance.now() - t;
}
export const busy = () => stream.busy();
export const planted = forest.planted;
export const shown = (x, z) => stream.shown(x, z) && dressed();
export const share = (x, z) => stream.share(x, z) * (dressed() ? 1 : 0.8);
