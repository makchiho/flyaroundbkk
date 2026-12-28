// Thousands of copies of a hundred different small models in two draw calls (and two more for each shadow map).
// All models lie in one texture as runs of 64 or 16 triangles; the graphics card is given a list of "this run, for that copy" and reads the
// corners out of the texture itself. The list is made anew when the eye has moved a few metres: near copies in full, far ones plainer.
//
//   pile.set(key, { kinds: Uint16Array, rows: Float32Array })    copies of kind numbers (catalog.js), ROW numbers each:
//        x, y, z, yaw,  sx, sy, sz, v,  r, g, b, seed,  gx, gz, 0, 0      scene metres; v picks a cell of the sheet;
//        gx, gz: slope of the ground along the copy's own x and z; with sy negative: how far it leans instead (metres a metre)
//        gx 100: it floats, and rocks on the water
//   pile.drop(key)
//   pile.air                     what has been knocked over and flies or lies about (loose.js), drawn with the rest: [{ no, row, awake }]
import { helper } from '../../turns.js';
import * as THREE from 'three';
import { mat, scene, shadowScene, renderer, Q, shadowsDirty } from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { hooks, awaited } from '../../hooks.js';
import { home } from '../../land/frame.js';
import { stale, version, waits, within } from '../../sector.js';
import { PILE_VS, PILE_FS, PILE_SHADOW, WIDE } from './shade.js';
import { KINDS } from './catalog.js';
export const ROW = 16;
const BIG = 192, // corners in a run
  SMALL = 48,
  HIGH = 2048, // most rows of the vertex texture, 32 KB each
  STEP = 128, // it grows by so many: one place needs 200 to 650 of them, all kinds together some 1300
  STEPS = [13, 40, 115]; // how far each level of detail reaches
const kinds = KINDS.map((k) => ({ ...k, levels: null, asked: false })),
  cells = new Map();
const sent = { value: null };
let verts = null,
  row = 0, // rows of it in use
  worker = null,
  lists = [],
  at = null,
  ver = -1,
  dirty = false;
/** what is not where it was set: { no: its kind, row: ROW numbers with gx = 200 + the turn (shade.js), awake: it moves } */
export const air = [];
export let news = 0; // changes when things have come or gone
export const stats = { copies: 0, tris: 0, ms: 0, fills: 0, rows: 0 };

function list(max, size, uniforms, shadow) {
  const g = new THREE.InstancedBufferGeometry(),
    buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * ROW), ROW).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(
      Float32Array.from({ length: size }, (_, i) => i),
      1,
    ),
  );
  ['iA', 'iB', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.setDrawRange(0, size);
  g.instanceCount = 0;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.Mesh(g, mat(PILE_VS, shadow ? PILE_SHADOW : COMMON + PILE_FS, uniforms, { side: 2 }));
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.name = shadow ? 'roadside shadow' : 'roadside';
  const L = { g, buf, m, max, size, n: 0, coarse: 0, fixed: 0 }; // fixed: so many are of what stands, the rest of what flies
  if (shadow) {
    m.cast = (texel) => (texel > 0.3 ? L.coarse : L.n) || false;
    shadowScene.add(m);
  } else scene.add(m);
  return L;
}
// room on the card for so many rows; models are written into it as they arrive
function room(high) {
  const t = new THREE.DataTexture(null, WIDE, high, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  t.internalFormat = 'RGBA32UI';
  t.source.dataReady = false;
  t.needsUpdate = true;
  renderer.initTexture(t);
  return t;
}
const onCard = (t) => renderer.properties.get(t).__webglTexture;
// a larger one, and what lies in the old one copied over by the card itself
function grow(high) {
  const gl = renderer.getContext(),
    more = room(Math.min(HIGH, Math.ceil(high / STEP) * STEP)),
    from = gl.createFramebuffer();
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, from);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, onCard(verts), 0);
  renderer.state.bindTexture(gl.TEXTURE_2D, onCard(more));
  gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, WIDE, row);
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(from);
  verts.dispose();
  verts = sent.value = more;
}
export function init(uniforms) {
  verts = sent.value = room(STEP * 2);
  const u = { ...uniforms, tVerts: sent },
    less = Q.slim ? 0.5 : 1;
  lists = [
    list(7000 * less, BIG, u, false),
    list(9000 * less, SMALL, u, false),
    list(3500 * less, BIG, u, true),
    list(6000 * less, SMALL, u, true),
  ];
  wake();
}
/** Its worker gets up and reads what it needs for its answers */
export function wake() {
  if (worker) return;
  worker = helper(
    'roadside',
    3,
    () => new Worker(new URL('js/th/roadside/worker.js', document.baseURI), { type: 'module', name: 'roadside' }),
  );
  worker.onerror = (e) => {
    console.error('roadside', e.message);
    worker.rest();
    lost();
  };
  worker.onlost = lost;
  worker.onmessage = ({ data }) => {
    if (data.model !== undefined) return arrived(data);
    if (data.err) console.error('roadside', data.err);
    ears.get(data.id)?.(data.err ? null : data);
  };
  if (home()) worker.postMessage({ wake: true });
}
hooks.shift.push((dx, dz) => {
  for (const c of cells.values()) {
    for (let i = 0; i < c.rows.length; i += ROW) {
      c.rows[i] += dx;
      c.rows[i + 2] += dz;
    }
    for (const b of c.blocks) {
      b.x += dx;
      b.z += dz;
    }
  }
  for (const t of air) ((t.row[0] += dx), (t.row[2] += dz));
  at = null;
});
// The worker is gone and has left questions unanswered: the models are asked for again with the next filling, three times at most, and whoever waits
// for something else hears null
function lost() {
  for (const k of kinds) if (k.asked && !k.here && (k.tries = (k.tries || 0) + 1) < 3) k.asked = k.first = false;
  for (const f of [...ears.values()]) f(null);
  dirty = true;
}
// asks the worker for something other than a model; null: no answer, ask again
const ears = new Map();
let asks = 0;
export const ask = (what, move = []) =>
  new Promise((done) => {
    const id = ++asks;
    ears.set(id, (d) => (ears.delete(id), done(d)));
    worker.postMessage({ ...what, id }, move);
  });
const todo = [];
function arrived({ model, levels, lo, hi }) {
  if (kinds[model].here) return;
  kinds[model].here = true;
  todo.push(() => {
    const k = kinds[model],
      made = new Map();
    let n = 0;
    // each level cut into runs, one after another
    for (const l of levels) {
      if (made.has(l.same)) continue;
      const big = Math.floor(l.n / BIG) + (l.n % BIG > SMALL * 3 ? 1 : 0),
        small = Math.max(0, Math.ceil((l.n - big * BIG) / SMALL));
      made.set(l.same, { big, small, at: n, data: l.data });
      n += big * BIG + small * SMALL;
    }
    const high = Math.ceil(n / WIDE);
    if (row + high > HIGH) return console.error('roadside: no room for', k.name);
    if (high) {
      const o = new Uint32Array(high * WIDE * 4);
      for (const m of made.values()) o.set(m.data, m.at * 4);
      if (row + high > verts.image.height) grow(row + high);
      // by hand: copyTextureToTexture() asks the card for its state five times, and each answer takes as long as all that was sent before
      const gl = renderer.getContext();
      renderer.state.bindTexture(gl.TEXTURE_2D, onCard(verts));
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, WIDE, high, gl.RGBA_INTEGER, gl.UNSIGNED_INT, o);
    }
    k.levels = levels.map((l) => {
      const m = made.get(l.same);
      return { at: row * WIDE + m.at, big: m.big, small: m.small };
    });
    k.big = Math.max(hi[1], Math.min(hi[0] - lo[0], hi[2] - lo[2])) > 2.6; // still seen in the coarse shadow maps
    k.round = Math.hypot(Math.max(-lo[0], hi[0]), Math.max(-lo[2], hi[2])); // how far it reaches from where it stands
    k.lo = lo;
    k.hi = hi;
    row += high;
    stats.rows = row;
    dirty = true;
  });
}
const want = (k, i) => {
  if (k.asked) return;
  k.asked = true;
  worker.postMessage({ model: i });
};
// before all others
const hurry = (k, i) => {
  if (k.first) return;
  worker.postMessage({ model: i, first: true, again: k.asked });
  k.asked = k.first = true;
};
/** blocks: when the copies come in the order of the squares they stand in, [{ x, z, r: their middle and reach, from, to, range }, ...] */
export function set(key, { kinds: K, rows, blocks = null }) {
  if (!blocks) {
    // few enough to be one square
    let [x0, x1, z0, z1, range] = [1e9, -1e9, 1e9, -1e9, 0];
    for (let i = 0; i < K.length; i++) {
      x0 = Math.min(x0, rows[i * ROW]);
      x1 = Math.max(x1, rows[i * ROW]);
      z0 = Math.min(z0, rows[i * ROW + 2]);
      z1 = Math.max(z1, rows[i * ROW + 2]);
      range = Math.max(range, kinds[K[i]].range);
    }
    blocks = [{ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, from: 0, to: K.length, range }];
  }
  cells.set(key, { rows, kinds: K, blocks });
  news++;
  dirty = true;
}
/** Gives copy i of a set another cell of the printed sheet */
export function print(key, i, v) {
  const c = cells.get(key);
  if (!c) return;
  c.rows[i * ROW + 7] = v;
  at = null;
}
/** Makes copy i of a set a thing of another kind, by its name */
export function turn(key, i, name) {
  const c = cells.get(key),
    n = kind(name);
  if (!c || n < 0 || c.kinds[i] === n) return;
  c.kinds[i] = n;
  dirty = true;
}
export function drop(key) {
  if (cells.delete(key)) ((dirty = true), news++);
}
/** Where the copies of a kind stand now, [[x, z, yaw, y], ...] in scene metres: for pictures and tests */
export function places(name) {
  const n = kind(name),
    out = [];
  for (const { kinds: K, rows } of cells.values())
    for (let i = 0; i < K.length; i++)
      if (K[i] === n) out.push([rows[i * ROW], rows[i * ROW + 2], rows[i * ROW + 3], rows[i * ROW + 1]]);
  return out;
}
// washing that people have taken in: which share of the racks stand empty
const DRYING = new Set(KINDS.flatMap((k, i) => (/^laundry\d?$/.test(k.name) ? [i] : []))),
  EMPTY = KINDS.findIndex((k) => k.name === 'laundryRack');
let inside = 0;
/** share: 0 all of it hangs outside, 1 none */
export function indoors(share) {
  share = Math.min(1, Math.ceil(share * 8) / 8);
  if (share === inside) return;
  inside = share;
  dirty = true;
}
/** Takes copy i of a set away, or puts it back (hours.js) */
export function hide(key, i, gone) {
  const c = cells.get(key);
  if (!c) return;
  (c.gone ??= new Uint8Array(c.kinds.length))[i] = gone ? 1 : 0;
  dirty = true;
}
/** Copy i of a set is no longer where it was, from this very picture on, or it is again. The lists are not made anew for that: it is struck out */
export function take(key, i, off) {
  const c = cells.get(key);
  if (!c) return;
  (c.off ??= new Uint8Array(c.kinds.length))[i] = off ? 1 : 0;
  if (!off) return void (dirty = true);
  const o = i * ROW,
    [x, y, z, yaw] = c.rows.subarray(o, o + 4);
  for (const L of lists) {
    const a = L.buf.array;
    let from = -1,
      n = 0;
    for (let k = 0, end = L.fixed * ROW; k < end; k += ROW)
      if (a[k] === x && a[k + 2] === z && a[k + 1] === y && a[k + 3] === yaw) {
        a[k + 15] = 0;
        if (from < 0) from = k;
        n = k + ROW - from;
      }
    if (n) L.buf.addUpdateRange(from, n);
    if (n) L.buf.needsUpdate = true;
  }
  shadowsDirty();
}
/** is copy i of this set where it was set down, and there at this hour */
export const there = (key, i) => {
  const c = cells.get(key);
  return !!c && !c.off?.[i] && !c.gone?.[i];
};
/** f(key, i, number of its kind, rows, where its numbers begin) for all that stands within r metres */
export function near(x, z, r, f) {
  for (const [key, c] of cells)
    for (const b of c.blocks) {
      if (Math.hypot(b.x - x, b.z - z) > b.r + r) continue;
      for (let i = b.from, o = i * ROW; i < b.to; i++, o += ROW)
        if (Math.abs(c.rows[o] - x) < r && Math.abs(c.rows[o + 2] - z) < r) f(key, i, c.kinds[i], c.rows, o);
    }
}
/** how large a kind is: { lo, hi }, once its model is here */
export const size = (n) => (kinds[n].levels ? kinds[n] : null);
/** Is the model of this kind here? If not, it is asked for */
export function ready(name) {
  const n = kind(name);
  if (n < 0 || kinds[n].levels) return true;
  want(kinds[n], n);
  return false;
}
/** Whoever comes down at x, z: are the models there of all that stands within r metres? Those that are missing go before all others */
export function stands(x, z, r = 25) {
  let all = true;
  for (const { rows, kinds: K, blocks } of cells.values())
    for (const b of blocks) {
      if (Math.hypot(b.x - x, b.z - z) > b.r + r) continue;
      for (let i = b.from; i < b.to; i++) {
        const k = kinds[K[i]];
        if (k.levels || Math.hypot(rows[i * ROW] - x, rows[i * ROW + 2] - z) > r) continue;
        all = false;
        hurry(k, K[i]);
      }
    }
  return all;
}
export const has = (key) => cells.has(key);
export const kind = (name) => kinds.findIndex((k) => k.name === name);

function put(L, src, i, first, count, size, shrink) {
  for (let j = 0; j < count && L.n < L.max; j++) {
    const o = L.n++ * ROW,
      a = L.buf.array;
    for (let k = 0; k < 14; k++) a[o + k] = src[i + k];
    a[o + 14] = first + j * size;
    a[o + 15] = shrink;
  }
}
const pace = (up) => 3 + Math.max(0, up) * 0.05; // metres until the lists are made anew
let ease = 1; // below 1 where so much stands about that the levels of detail have to come nearer
const PLENTY = 320000, // triangles, shadows included
  late = []; // small things' shadows, after those of the big ones
function fill(eye, up) {
  const t0 = performance.now(),
    [A, B, SA, SB] = lists,
    far = Q.slim ? 0.6 : 1,
    step = pace(up);
  for (const L of lists) L.n = 0;
  late.length = 0;
  stats.copies = 0;
  let close = 40, // what is missing right beside the eye goes before what is 200 m away
    missing = -1;
  const near = [];
  for (const c of cells.values())
    for (const b of c.blocks) {
      const d = Math.hypot(b.x - eye.x, b.z - eye.z) - b.r;
      if (d < b.range * far && up < b.range + 900) near.push([d, c, b]);
    }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, c, b] of near) {
    const R = c.rows;
    for (let j = b.from; j < b.to; j++) {
      const i = j * ROW,
        no = inside && DRYING.has(c.kinds[j]) && R[i + 11] <= inside ? EMPTY : c.kinds[j],
        k = kinds[no],
        x = R[i] - eye.x,
        y = R[i + 1] - eye.y,
        z = R[i + 2] - eye.z,
        d = Math.sqrt(x * x + y * y + z * z),
        range = k.range * far;
      if (d > range || c.gone?.[j] || c.off?.[j]) continue;
      if (!k.levels) {
        want(k, no);
        if (d < close) ((close = d), (missing = no));
        continue;
      }
      const s = far * ease * (k.keen || 1),
        q = d < STEPS[0] * s ? 0 : d < STEPS[1] * s ? 1 : d < STEPS[2] * s ? 2 : 3,
        shrink = Math.min(1, ((range - d) / range) * 7 + 0.02);
      if (d < k.shade) {
        const l = k.levels[Math.min(3, q + 1)];
        if (k.big) {
          put(SA, R, i, l.at, l.big, BIG, shrink);
          put(SB, R, i, l.at + l.big * BIG, l.small, SMALL, shrink);
        } else late.push(R, i, l, shrink);
      }
      if (!within(x, z, step + 2 + k.round * Math.max(R[i + 4], R[i + 6]))) continue;
      const l = k.levels[q];
      stats.copies++;
      put(A, R, i, l.at, l.big, BIG, shrink);
      put(B, R, i, l.at + l.big * BIG, l.small, SMALL, shrink);
    }
  }
  if (missing >= 0) hurry(kinds[missing], missing);
  SA.coarse = SA.n;
  SB.coarse = SB.n;
  for (let j = 0; j < late.length; j += 4) {
    const R = late[j],
      i = late[j + 1],
      l = late[j + 2],
      s = late[j + 3];
    put(SA, R, i, l.at, l.big, BIG, s);
    put(SB, R, i, l.at + l.big * BIG, l.small, SMALL, s);
  }
  for (const L of lists) L.fixed = L.n;
  loose(eye);
  for (const L of lists) {
    L.buf.clearUpdateRanges();
    L.buf.addUpdateRange(0, L.n * ROW);
    L.buf.needsUpdate = true;
  }
  stats.tris = (A.n * BIG + B.n * SMALL) / 3;
  stats.shade = (SA.n * BIG + SB.n * SMALL) / 3;
  const all = stats.tris + stats.shade;
  // half way there at once, the rest with the next step; back again only slowly, so that it does not swing
  if (all > PLENTY) ease = Math.max(0.5, ease * Math.min(0.95, (PLENTY / all) ** 1.5));
  else if (all < PLENTY * 0.7) ease = Math.min(1, ease / 0.95);
  stats.fills++;
  stats.ms = performance.now() - t0;
}
// what flies or lies about, after all that stands
function loose(eye) {
  const [A, B, SA, SB] = lists,
    far = Q.slim ? 0.6 : 1;
  for (const L of lists) L.n = L.fixed;
  for (const t of air) {
    const k = kinds[t.no],
      R = t.row;
    if (!k.levels) {
      want(k, t.no);
      continue;
    }
    const d = Math.hypot(R[0] - eye.x, R[1] - eye.y, R[2] - eye.z),
      range = k.range * far;
    if (d > range) continue;
    const s = far * ease,
      q = d < STEPS[0] * s ? 0 : d < STEPS[1] * s ? 1 : d < STEPS[2] * s ? 2 : 3,
      shrink = Math.min(1, ((range - d) / range) * 7 + 0.02),
      l = k.levels[q];
    put(A, R, 0, l.at, l.big, BIG, shrink);
    put(B, R, 0, l.at + l.big * BIG, l.small, SMALL, shrink);
    if (t.awake || d > k.shade) continue; // the maps of the shadows are not drawn anew with every picture
    const m = k.levels[Math.min(3, q + 1)];
    put(SA, R, 0, m.at, m.big, BIG, shrink);
    put(SB, R, 0, m.at + m.big * BIG, m.small, SMALL, shrink);
  }
  for (const L of lists) {
    L.g.instanceCount = L.n;
    L.m.visible = L.n > 0;
  }
}
/** Something of `air` has moved, come or gone; settled: one of them has come to rest or is new, so that the shadows change */
export function moved(eye, settled) {
  if (!verts || !at) return;
  const was = lists.map((L) => L.n);
  loose(eye);
  lists.forEach((L, i) => {
    if (i > 1 && !settled) return;
    const n = L.n - L.fixed;
    if (n || was[i] !== L.n) L.buf.addUpdateRange(L.fixed * ROW, Math.max(1, n) * ROW);
    if (n) L.buf.needsUpdate = true;
  });
  if (settled) shadowsDirty();
}
/** What it holds, in MB: arrays of the page; the lists, which the card has as well; and the models on the card */
export function held() {
  let page = 0,
    lies = 0;
  for (const c of cells.values()) page += c.rows.byteLength + c.kinds.byteLength;
  for (const L of lists) lies += L.buf.array.byteLength;
  const mb = (n) => Math.round(n / 1e5) / 10;
  return {
    cells: cells.size,
    things: mb(page),
    lists: mb(lies),
    models: mb(verts ? WIDE * verts.image.height * 16 : 0),
    asked: kinds.filter((k) => k.asked).length,
  };
}
// is every model that has been asked for here?
export const settled = () => !todo.length && kinds.every((k) => !k.asked || k.levels);
/** eye: the camera; up: how far it is above the ground, not above the sea */
export function update(eye, up = eye.y) {
  if (!verts) return;
  // one model a frame is written into the texture; more while somebody waits to be set down among them
  for (let t = performance.now(); todo.length;) {
    todo.shift()();
    if (!awaited.at || performance.now() - t > 6) break;
  }
  const moved = !at || at.distanceTo(eye) > pace(up);
  if (at && waits(4)) return;
  if (!moved && !stale(ver, 3) && !(dirty && !todo.length)) return;
  if (dirty) shadowsDirty();
  dirty = false;
  ver = version();
  at = (at || new THREE.Vector3()).copy(eye);
  fill(eye, up);
  if (stats.tris + stats.shade > PLENTY * 1.05 && ease > 0.5) at.y = 1e6; // far too much: again with the next picture
}
/** What the lists hold now by kind: [[name, copies, triangles before the eye, those of the shadows], ...], the dearest first; for measuring */
export function costs() {
  const of = new Map(),
    owner = (first) =>
      kinds.find((k) => k.levels?.some((l) => first >= l.at && first < l.at + l.big * BIG + l.small * SMALL))?.name;
  const names = new Map();
  for (const [n, L] of lists.entries())
    for (let i = 0; i < L.n; i++) {
      const a = L.buf.array,
        first = a[i * ROW + 14];
      if (!names.has(first)) names.set(first, owner(first));
      const q = of.get(names.get(first)) || [new Set(), 0, 0];
      if (n < 2) q[0].add(a[i * ROW] + ' ' + a[i * ROW + 2]);
      q[n < 2 ? 1 : 2] += L.size / 3;
      of.set(names.get(first), q);
    }
  return [...of].map(([k, [c, t, s]]) => [k, c.size, t, s]).sort((a, b) => b[2] + b[3] - a[2] - a[3]);
}
