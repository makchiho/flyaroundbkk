// Puts up the trees of the country: near the eye one by one, as the city's own trees (js/trees.js; js/land/woods.js in the worker says where),
// further out as crowns the graphics card sets out by itself (js/shade/land-forest.js).
import { within } from '../border.js';
import * as THREE from 'three';
import { O } from './frame.js';
import { hooks } from '../hooks.js';
import { stand, fell, need, U } from '../trees.js';
import { slotOf } from '../species.js';
import { clock } from '../play/online/clock.js';
import { FOREST_VS } from '../shade/land-forest.js';
import { TREE_FS } from '../shade/tree.js';
import { COMMON } from '../shade/common.js';
import { WEST, SOUTH } from './height.js';
import { hash } from './noise.js';
import * as floors from './floors.js';
import { land, changes } from './index.js';
import { Survey } from './survey.js';
import { relief, UNIT } from './quadtree.js';
import { ring } from './ring.js';
const CELL = 625, // as in woods.js
  v = (value) => ({ value });
let E,
  ask,
  survey, // which squares have no crown at all
  far = v(420), // all trees stand out to here; at 2.6 times this the last is gone
  phone = false;
const home = v(new THREE.Vector3()), // where the scene lies in the country; z: share of the teak that is bare
  bare = () => [1, 2, 3, 4].includes(clock.date().month);
const cells = new Map(); // 'a_b' -> { n: trees, o: what stand() gave, once it is there }
export const stat = { trees: 0, cells: 0, crowns: 0, survey: null };
// side of a square in units of the quadtree (2^n); crowns along it, 10 to 20 m apart (on phones 16); distances [0 there, all there, still there, gone]
const RINGS = [
    { n: 2, row: 16, d: [330, 900, 1500, 2100] },
    { n: 3, row: 24, d: [1500, 2100, 3200, 4300] },
    { n: 4, row: 32, d: [3200, 4300, 6200, 8500] },
  ],
  rings = [];
export function init(ctx) {
  ({ E, ask, phone } = ctx);
  survey = new Survey(E.renderer);
  stat.survey = survey.stat;
  if (phone) far.value = 240;
  for (const r of RINGS) {
    const row = phone ? 16 : r.row;
    const g = new THREE.InstancedBufferGeometry(),
      most = 420,
      a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4, false, row * row).setUsage(THREE.DynamicDrawUsage),
      d = r.d.map((x) => (phone ? x * 0.55 : x));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iP', a);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = E.mat(
        FOREST_VS,
        COMMON + TREE_FS,
        { ...ctx.own, ...U, uHome: home, uRing: v(new THREE.Vector4(...d)), uRow: v(row), uDig: v(0) }, // far crowns stand on the land as the sheet of heights has it
        { side: 2 },
      ),
      o = new THREE.Mesh(g, m);
    o.name = 'woods ' + r.n;
    o.renderOrder = 1;
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    E.scene.add(o);
    rings.push({ ...r, all: row * row, d, g, a, o, most });
    survey.add(E.mat('#define SURVEY\n' + FOREST_VS, 'void main() { gl_FragColor = vec4(1.); }', m.uniforms), row * row, {
      size: 4,
    });
  }
}
// Rooms that others ask for (hooks.room): no tree stands there. key -> spots, E N radius
const rooms = new Map();
const reach = (s, west, south) => {
  for (let i = 0; i < s.length; i += 3) {
    const dx = Math.max(west - s[i], 0, s[i] - west - CELL),
      dy = Math.max(south - s[i + 1], 0, s[i + 1] - south - CELL);
    if (dx * dx + dy * dy < s[i + 2] ** 2) return true;
  }
  return false;
};
hooks.room.push((key, spots) => {
  const old = rooms.get(key);
  if (spots) rooms.set(key, spots);
  else rooms.delete(key);
  // the squares that stand there are planted again; the old one stands until the new one comes
  for (const [k, c] of cells) {
    const [a, b] = k.split('_').map(Number),
      at = [WEST + a * CELL, SOUTH + b * CELL];
    if ((spots && reach(spots, ...at)) || (old && reach(old, ...at))) c.again = true;
  }
});
floors.changed((w, s, e, n) => {
  for (const [k, c] of cells) {
    const [a, b] = k.split('_').map(Number),
      W = WEST + a * CELL,
      S = SOUTH + b * CELL;
    if (W < e && W + CELL > w && S < n && S + CELL > s) c.again = true;
  }
});
// takes the trees out of a square for which there is no room, and those that would stand on a floor
function clear(r, west, south) {
  const near = [];
  for (const s of rooms.values())
    if (reach(s, west, south))
      for (let i = 0; i < s.length; i += 3)
        near.push([((s[i] - west) / CELL) * 65535, ((s[i + 1] - south) / CELL) * 65535, (s[i + 2] / CELL) * 65535]);
  const paved = floors.any(west, south, west + CELL, south + CELL),
    bare = (u, v) => paved && floors.on(west + (u / 65535) * CELL, south + (v / 65535) * CELL);
  if (!near.length && !paved) return r;
  const sift = (t, y) => {
      const at = [];
      for (let i = 0; i < y.length; i++)
        if (!near.some(([u, v, w]) => (t[i * 4] - u) ** 2 + (t[i * 4 + 1] - v) ** 2 < w * w) && !bare(t[i * 4], t[i * 4 + 1]))
          at.push(i);
      const T = new Uint16Array(at.length * 4);
      at.forEach((i, j) => T.set(t.subarray(i * 4, i * 4 + 4), j * 4));
      return [T, Float32Array.from(at, (i) => y[i])];
    },
    [t, yt] = sift(r.t, r.yt),
    [show, ys] = sift(r.show, r.ys),
    bins = new Uint32Array(257); // as byBins() in js/species.js counts them
  for (let i = 0; i < yt.length; i++) bins[(t[i * 4 + 1] >> 12) * 16 + (t[i * 4] >> 12) + 1]++;
  for (let i = 0; i < 256; i++) bins[i + 1] += bins[i];
  return { n: yt.length, t, yt, show, ys, bins };
}
const take = (k, r) => {
  const c = cells.get(k);
  if (!c) return; // out of reach again
  // Not come, or planted on another ground than the one drawn here: once more after a while. No trees are better than trees in the air
  if (!r || astray(k, r)) {
    if (c.o) c.until = performance.now() + 4000;
    else cells.set(k, { n: 0, fails: (c.fails || 0) + 1, until: performance.now() + 500 * 2 ** Math.min(6, c.fails || 0) });
    return;
  }
  if (c.o) drop(k, c);
  const [a, b] = k.split('_').map(Number);
  r = r.n ? clear(r, WEST + a * CELL, SOUTH + b * CELL) : r;
  cells.set(k, { n: 0, again: c.again, done: true });
  if (!r.n) return;
  const x = WEST + a * CELL - O.x,
    z = -(SOUTH + b * CELL) - O.z;
  cells.set(k, { n: r.n, again: c.again, o: stand('wild ' + k, x, z, CELL, r.t, r.bins, r.show, far, { t: r.yt, show: r.ys }) });
  for (const f of hooks.wild) f('wild ' + k, { x: WEST + a * CELL, z: -(SOUTH + b * CELL), side: CELL, t: r.t, y: r.yt });
  E.shadowsDirty();
};
// do most of some dozen of its trees stand off the ground the page knows?
function astray(k, r) {
  if (!r.n) return false;
  const [a, b] = k.split('_').map(Number);
  let off = 0,
    all = 0;
  for (let i = 0; i < r.n; i += Math.ceil(r.n / 12)) {
    const x = WEST + (a + r.t[i * 4] / 65535) * CELL - O.x,
      z = -(SOUTH + (b + r.t[i * 4 + 1] / 65535) * CELL) - O.z;
    if (!land.ready(x, z)) continue;
    all++;
    if (Math.abs(land.at(x, z) - r.yt[i]) > 6) off++;
  }
  return off * 2 > all;
}
const drop = (k, c) => {
  if (c.o) {
    E.kill(c.o);
    fell('wild ' + k);
    for (const f of hooks.wild) f('wild ' + k, null);
  }
  cells.delete(k);
};
let asleep = true; // nobody is low enough for single trees
const last = [0, 0]; // where the eye was
/** whether the trees within r metres of a place of the scene stand, as far as anybody is fetching them */
export function planted(x, z, r = 60) {
  if (asleep || Math.hypot(x + O.x - last[0], -(z + O.z) - last[1]) > far.value * 2.6 - 250) return true;
  const E = x + O.x - WEST,
    N = -(z + O.z) - SOUTH;
  for (let b = Math.floor((N - r) / CELL); b <= (N + r) / CELL; b++)
    for (let a = Math.floor((E - r) / CELL); a <= (E + r) / CELL; a++) {
      const c = cells.get(a + '_' + b);
      if (!c?.o && !c?.done) return false;
    }
  return true;
}
/** Once a frame: fetches the squares that have come near and lets go of those left behind */
export function follow(eye, high) {
  const eE = eye.x + O.x,
    eN = -(eye.z + O.z),
    out = far.value * 2.6,
    gap = (a, b) =>
      Math.hypot(
        Math.max(WEST + a * CELL - eE, 0, eE - WEST - (a + 1) * CELL),
        Math.max(SOUTH + b * CELL - eN, 0, eN - SOUTH - (b + 1) * CELL),
        high,
      );
  stat.trees = stat.cells = 0;
  for (const [k, c] of cells) {
    const [a, b] = k.split('_').map(Number),
      d = gap(a, b);
    if (d > out * 1.3) {
      drop(k, c);
      continue;
    }
    if (!c.o) continue;
    const n = Math.ceil(c.n * Math.min(1, Math.pow(far.value / Math.max(d, 1), 2.2)));
    c.o.a.geometry.instanceCount = n;
    c.o.a.visible = d < out;
    c.o.b.visible = d < far.value;
    stat.cells++;
    stat.trees += d < out ? n : 0;
  }
  asleep = high > out;
  last[0] = eE;
  last[1] = eN;
  if (asleep) return;
  const now = performance.now();
  let best = null,
    least = out;
  const r = Math.sqrt(out * out - high * high);
  for (let b = Math.floor((eN - r - SOUTH) / CELL); b <= (eN + r - SOUTH) / CELL; b++)
    for (let a = Math.floor((eE - r - WEST) / CELL); a <= (eE + r - WEST) / CELL; a++) {
      const d = gap(a, b);
      const c = cells.get(a + '_' + b);
      if (d < least && (!c || c.until < now || (c.again && !(c.until > now)))) {
        least = d;
        best = [a, b];
      }
    }
  if (best) {
    const k = best[0] + '_' + best[1];
    if (ask({ do: 'woods', a: best[0], b: best[1], thin: phone ? 1.5 : 1, bare: bare() }, (r) => take(k, r), least < far.value)) {
      const c = cells.get(k);
      if (c?.o) Object.assign(c, { again: false, until: undefined });
      else cells.set(k, { n: 0, fails: c?.fails });
    }
  }
}
const span = [0, 0],
  // the kinds js/shade/land-forest.js plants
  FAR = [
    'rain',
    'fig',
    'tamarind',
    'mango',
    'angsana',
    'bamboo',
    'coconut',
    'rubber',
    'oilpalm',
    'yang',
    'teak',
    'teak2',
    'mangrove',
    'pine',
    'jungle1',
    'jungle2',
  ].map((k) => slotOf[k]);

export function draw({ camera, high, sees }) {
  stat.crowns = 0;
  home.value.set(O.x, -O.z, bare() ? 0.85 : 0);
  survey.begin(performance.now());
  const now = changes.ground + changes.cover;
  for (const [k, r] of rings.entries()) {
    const s = UNIT * 2 ** r.n,
      list = ring(camera.position, high, s, r.d[0], r.d[3], sees, (i, j, E, N) => {
        if (within(E, N, s) || survey.bare(k, i, j, now, E - O.x, -N - O.z, s, hash(i, j, 131))) return null;
        const y = relief(i * 2 ** r.n, j * 2 ** r.n, r.n);
        span[0] = y[0];
        span[1] = y[1] + 30;
        return span;
      }),
      n = Math.min(r.most, list.length);
    for (let i = 0; i < n; i++) r.a.array.set([list[i][1], list[i][2], s, hash(list[i][3], list[i][4], 131)], i * 4);
    if (n) need(FAR);
    r.g.instanceCount = n * r.all;
    r.o.visible = n > 0 && U.tShotA.value !== null;
    r.a.clearUpdateRanges();
    r.a.addUpdateRange(0, n * 4);
    r.a.needsUpdate = true;
    stat.crowns += n * r.all;
  }
  survey.end();
}
