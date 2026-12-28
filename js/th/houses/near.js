// Within a hundred metres of the eye the painted houses of js/shade/box.js give way to built ones. A cell is cut into 25 x 25 squares of
// 50 m; a worker builds the squares round the eye (build.js), in full within FINE metres and plainer further out. A square comes in grain by
// grain over the painted houses, and when all of it is there a texel of the cell's tNear tells the shaders to leave theirs out.
// When the eye moves on, all of it is given back.
import * as THREE from 'three';
import { mat, renderer, scene, shadowScene, S, GX, GY, Q, G, shadowsDirty } from '../../engine.js';
import { given, hooks, spent, unseen } from '../../hooks.js';
import { fromStrips, HIGH, inStrips } from '../../strips.js';
import { O, home } from '../../land/frame.js';
import { YAOWARAT, away } from '../../shade/low.js';
import { nearFS, NEAR_VS, NEAR_SHADOW } from './shade.js';
import { sheetJobs, SIZE } from './sheet.js';
import { openAt } from './build.js';
import { share } from './share.js';
import * as rolls from './roll.js';
import * as glow from '../roadside/glow.js';
import * as solid from '../../play/solid.js';
import { pave } from '../../land/stream.js';
import { land } from '../../land/index.js';
import { LAND, square0 } from './build.js';
const SIDE = S / 25,
  N = 25,
  FADE = 0.45; // seconds
let reach = 110,
  fine = 42,
  send = null, // to the worker, js/th/houses/work.js
  asks = 0,
  still = false,
  shared = null, // the material of all squares that are fully there
  shade = null,
  thought = 1e9; // seconds since the list of squares was last gone through
const surveys = new Map(), // key of a cell -> { cell, D, told, squares: Map(q -> square), cost: Map(q -> [triangles plain, full]), firm: squares one bumps into, t: Uint8Array, tex }
  waiting = new Map(), // number of a question -> what to do with the answer
  going = new Set(); // what is fading in or out: { o: its meshes, v: its cell, out, age, then }
export const stats = { squares: 0, tris: 0, ms: 0, most: 0, solids: 0, there: [] }; // there: told where a square has arrived, for tools/dev/houses/arrive.js
let built = 0; // ms spent on building in this thread, which only happens without a worker: not counted
const SOLID = nearFS(false),
  FADING = nearFS(true),
  goods = { value: null }, // grey until the sheet is painted
  look = (there) => ({ tGoods: goods, uAway: away, uFade: { value: there } });

// A helper paints the sheet (sheet-worker.js); a page for a single picture, or one whose helper cannot, does it here
function paint() {
  goods.value = given(new THREE.DataTexture(new Uint8Array([138, 130, 116, 255]), 1, 1));
  // on a phone in half size from the start, and not only in the end as spent() would have it: that took 24 MB more while it was painted
  const k = Q.slim ? 0.5 : 1;
  if (still || !globalThis.OffscreenCanvas || !globalThis.Worker) return here(k);
  const w = new Worker(new URL('./sheet-worker.js', import.meta.url), { type: 'module', name: 'goods' }),
    end = (strips) => {
      clearTimeout(late);
      w.onmessage = w.onerror = null;
      w.terminate();
      if (!strips) return here(k);
      const t = like(new THREE.Texture());
      fromStrips(t, SIZE[0] * k, SIZE[1] * k, strips, () => (goods.value = t));
    },
    late = setTimeout(end, 40000);
  w.onmessage = ({ data }) => end(data.strips);
  w.onerror = () => end();
  w.postMessage({ k, high: HIGH });
}
function like(t) {
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false; // goodsAt() in shade.js counts the rows from the top
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function here(k) {
  const c = Object.assign(document.createElement('canvas'), { width: SIZE[0] * k, height: SIZE[1] * k }),
    t = like(new THREE.CanvasTexture(c));
  // painted by the page itself: handed to the card stroke by stroke it took 40 times as long while the city was coming, up to 200 ms a square
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#8a8274';
  g.scale(k, k);
  g.fillRect(0, 0, ...SIZE);
  const list = sheetJobs(g),
    done = () => (still ? (renderer.initTexture(spent(t)), (goods.value = t)) : inStrips(t, () => (goods.value = t)));
  // what lies on a shelf is seen from a few steps away, not in the first picture. The last one hands the sheet to the card, a strip at a time, which
  // empties the canvas; nothing paints on it again. Left to the first near house that is drawn, whoever only flies would keep it for ever
  list.forEach((f, i) => unseen(() => (f(), i === list.length - 1 && done())));
}
function got(data) {
  if (!data) return;
  const f = waiting.get(data.id);
  waiting.delete(data.id);
  if (data.err) console.error('houses', data.err);
  f?.(data.g);
}
export async function init(ctx = {}) {
  still = !!ctx.still;
  if (Q.slim) ((reach = 60), (fine = 24)); // phones and tablets
  paint();
  shared = mat(NEAR_VS, SOLID, look(1));
  shade = mat(NEAR_VS, NEAR_SHADOW, {}, { side: 2 });
  if (still) {
    // everything at once, so that the next picture has it
    const { answer } = await import('./work.js');
    send = (m) => {
      const t = performance.now(),
        a = answer(m);
      built += performance.now() - t;
      got(a);
    };
  } else {
    let worker = null; // it gets up when there is something to build
    send = (m) => {
      if (!worker) {
        worker = new Worker(new URL('js/th/houses/worker.js', document.baseURI), { type: 'module', name: 'houses' });
        worker.onerror = (e) => console.error('houses', e.message);
        worker.onmessage = ({ data }) => got(data);
      }
      worker.postMessage(m);
    };
  }
  // never seen: with these in the scene the engine has the programs made before the first house needs them
  for (const [where, m] of [
    [scene, shared],
    [scene, mat(NEAR_VS, FADING, look(1))],
    [shadowScene, shade],
  ]) {
    const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), m); // prettier-ignore
    o.name = 'near houses';
    o.visible = false;
    where.add(o);
  }
  hooks.cell.push((cell, D) => {
    const key = cell.cx + '_' + cell.cy;
    forget(key); // a cell can come anew
    if (!D.a && !D.poly) return;
    // the lowest and the highest floor: seen from far above all that nothing is built
    let lo = Infinity,
      hi = -Infinity;
    for (const ag of [D.ag, D.poly?.ag])
      for (let i = 0; i < (ag?.length || 0); i += 2) ((lo = Math.min(lo, ag[i])), (hi = Math.max(hi, ag[i])));
    if (lo > hi) lo = hi = 0;
    surveys.set(key, {
      key,
      cell,
      D,
      lo,
      hi,
      told: false,
      squares: new Map(),
      cost: new Map(),
      firm: new Set(),
      t: null,
      tex: null,
    });
  });
  hooks.drop.push((cell) => forget(cell.cx + '_' + cell.cy));
  hooks.shift.push((dx, dz) => {
    for (const o of meshes())
      for (const m of [o.a, o.b]) {
        m.position.x += dx;
        m.position.z += dz;
        place(m);
        if (m.box) for (const p of [m.box.min, m.box.max]) ((p.x += dx), (p.z += dz));
      }
    rolls.shift(dx, dz);
    ahead.x += dx;
    ahead.z += dz;
    thought = 1e9;
  });
}
function* meshes() {
  for (const v of surveys.values())
    for (const s of v.squares.values()) {
      if (s.o) yield s.o;
      if (s.old) yield s.old;
    }
  for (const g of going) if (g.out) yield g.o;
}
const place = (m) => {
  m.updateMatrix();
  m.matrixWorld.copy(m.matrix);
};
function forget(key) {
  const v = surveys.get(key);
  if (!v) return;
  for (const s of v.squares.values()) (drop(s.o), drop(s.old));
  for (const q of v.squares.keys()) (pave(`house ${key} ${q}`), clearing(`${key} ${q}`));
  for (const g of [...going]) if (g.v === v) (going.delete(g), g.out && drop(g.o));
  v.tex?.dispose();
  v.cell.u.uNear.value = 0;
  surveys.delete(key);
  if (v.told) send({ forget: key });
}
// What one bumps into. Only where every step and door is modelled, so close that one can get there; further out the plain boxes do
const firm = []; // one square a frame
function tell(v, q, r) {
  if (!r && !v.firm.delete(q)) return;
  if (r) v.firm.add(q);
  firm.push({ v, q, what: r && { boxes: r.boxes, rings: r.rings, solids: r.solids } });
}
function firmUp() {
  const f = firm.shift();
  if (f && surveys.get(f.v.key) === f.v) solid.homes?.(f.v.cell, f.q, f.what);
}
function drop(o) {
  if (!o) return;
  scene.remove(o.a);
  shadowScene.remove(o.b);
  if (o.a.material !== shared) o.a.material.dispose();
  o.g.dispose();
  shadowsDirty();
}

// ---- a square arrives ----
function mesh(v, r) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(r.p, 3));
  g.setAttribute('aQ', new THREE.BufferAttribute(r.q, 4));
  g.setAttribute('aU', new THREE.BufferAttribute(r.u, 2));
  g.setAttribute('aC', new THREE.BufferAttribute(r.c, 4));
  g.setAttribute('aD', new THREE.BufferAttribute(r.d, 4));
  g.setIndex(new THREE.BufferAttribute(r.i, 1));
  // the card has its own copy
  for (const a of [g.index, ...Object.values(g.attributes)]) a.onUploadCallback = letGo;
  const lo = new THREE.Vector3(...r.lo),
    hi = new THREE.Vector3(...r.hi);
  g.boundingSphere = new THREE.Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2);
  const m = mat(NEAR_VS, FADING, look(0), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }),
    a = new THREE.Mesh(g, m),
    b = new THREE.Mesh(g, shade),
    { mid } = v.cell;
  for (const o of [a, b]) {
    o.name = 'near houses';
    o.matrixAutoUpdate = false;
    o.position.set(mid.x, 0, mid.z);
    place(o);
  }
  b.box = new THREE.Box3(lo, hi).translate(b.position);
  // the wide maps get no cups, chairs and rails: a point of theirs is larger than those are thick
  const bulk = new THREE.BufferGeometry();
  for (const k in g.attributes) bulk.setAttribute(k, g.attributes[k]);
  bulk.setIndex(g.index);
  bulk.boundingSphere = g.boundingSphere;
  bulk.setDrawRange(0, r.bulk);
  g.addEventListener('dispose', () => bulk.dispose());
  b.cast = (texel) => ((b.geometry = texel > 0.2 ? bulk : g), texel < 3);
  scene.add(a);
  shadowScene.add(b);
  return { a, b, g, tris: r.i.length / 3 };
}
function letGo() {
  this.array = null;
}
// the shaders leave out (or show again) their houses in square q
function hide(v, q, on) {
  if (!v.tex) {
    v.t = new Uint8Array(N * N);
    v.tex = new THREE.DataTexture(v.t, N, N, THREE.RedFormat, THREE.UnsignedByteType);
    v.tex.unpackAlignment = 1;
    v.cell.u.tNear.value = v.tex;
  }
  v.t[q] = on ? 255 : 0;
  v.tex.needsUpdate = true;
  v.cell.u.uNear.value = v.t.some((x) => x) ? 1 : 0;
  shadowsDirty();
}
function fade(o, v, out, then) {
  if (out && o.a.material === shared) {
    o.a.material = mat(NEAR_VS, FADING, look(1));
  }
  halt(o);
  going.add({ o, v, out, age: 0, then });
}
const halt = (o) => {
  for (const g of going) if (g.o === o) going.delete(g);
};
// heights of the ground round square q, for the ways through the gardens: see land() in build.js
function lie(mid, q) {
  const [x0, z0] = square0(q, S),
    half = ((LAND.n - 1) * LAND.step) / 2;
  if (!land.ready(mid.x + x0 + half, mid.z + z0 + half)) return null;
  const l = new Float32Array(LAND.n * LAND.n);
  for (let j = 0, k = 0; j < LAND.n; j++)
    for (let i = 0; i < LAND.n; i++) l[k++] = land.at(mid.x + x0 + i * LAND.step, mid.z + z0 + j * LAND.step);
  return l;
}
// four corners each, from the middle of the cell -> as pave() wants them
function spots(L, mid) {
  const out = [];
  for (let i = 0; i < L.length; i += 8) {
    const [ax, az, bx, bz, cx, cz] = L.slice(i, i + 6),
      l = Math.hypot(bx - ax, bz - az);
    out.push(
      mid.x + O.x + (ax + cx) / 2,
      -(mid.z + O.z + (az + cz) / 2),
      (bx - ax) / l,
      (az - bz) / l,
      l / 2,
      Math.hypot(cx - bx, cz - bz) / 2,
    );
  }
  return Float32Array.from(out);
}
// no tree and no bush on a sports ground: the only thing houses lay down that is wider than a drive
const cleared = new Set();
function clearing(id, lie = []) {
  const boxes = [],
    room = [];
  let e = 0,
    n = 0;
  for (let i = 0; i < lie.length; i += 6) {
    const [E, N, u, v, l, w] = lie.subarray(i, i + 6);
    if (w < 4) continue;
    if (!boxes.length) ((e = E), (n = N));
    boxes.push(E - e, n - N, Math.atan2(v, u), l, w, -1, 0.05);
    for (let t = -l; t <= l; t += w) room.push(E + u * t, N + v * t, w * 1.25);
  }
  if (boxes.length ? cleared.has(id) : !cleared.delete(id)) return;
  if (boxes.length) cleared.add(id);
  const o = { X: e, Z: -n, y: land.at(e - O.x, -n - O.z), c: 1, s: 0, boxes, around: [e - 40, -n - 40, e + 40, 40 - n] };
  for (const f of hooks.floor) f('th:house ' + id, boxes.length ? o : null);
  for (const f of hooks.room) f('@house ' + id, boxes.length ? Float64Array.from(room) : null);
}
function arrived(v, key, q, s, r, env, detail) {
  if (surveys.get(key) !== v || v.squares.get(q) !== s) return;
  // shops have shut or opened before the player's eyes: whoever shuts lets the shutter down first, then the house behind it changes
  const list = r && s.has === 2 && detail === 2 ? rolls.moved(s.rolls, r.rolls, v.cell.mid, seen) : [],
    wait = list.length ? rolls.roll(list, v.cell.mid, shared) : 0;
  if (r) s.rolls = detail === 2 ? r.rolls : null;
  if (wait) return void held.push({ t: wait, f: () => arrive(v, key, q, s, r, env, detail) });
  arrive(v, key, q, s, r, env, detail);
}
const held = [], // squares that wait until a shutter is down
  seen = new THREE.Vector3(); // where the eye was last
function arrive(v, key, q, s, r, env, detail) {
  s.asked = 0;
  if (surveys.get(key) !== v || v.squares.get(q) !== s) return;
  s.env = env;
  s.has = detail;
  if (!r) return (s.none = true);
  // what stood here until now stays until the new one is all there; what it took the place of itself goes at once
  if (s.old) drop(s.old);
  if (s.o) halt(s.o);
  s.old = s.o;
  s.o = mesh(v, r);
  s[detail > 1 ? 'c2' : 'c1'] = s.o.tris;
  v.cost.set(q, [s.c1, s.c2]);
  s.keepers = s.has === 2 ? r.keepers : null;
  if (r.bare.length && v.cell.wild) {
    const lie = spots(r.bare, v.cell.mid);
    pave(`house ${key} ${q}`, lie);
    clearing(`${key} ${q}`, lie);
  }
  const pool = `house ${key} ${q}`;
  if (!r.lamps.length) glow.drop(pool);
  else
    glow.light(
      pool,
      Float32Array.from(r.lamps, (n, i) => (i % 5 === 0 ? n + v.cell.mid.x : i % 5 === 2 ? n + v.cell.mid.z : n)),
    );
  tell(v, q, s.has === 2 ? r : null);
  fade(s.o, v, false, () => {
    s.o.a.material.dispose();
    s.o.a.material = shared;
    hide(v, q, true);
    drop(s.old);
    s.old = null;
    for (const f of stats.there)
      f(v.cell.mid.x - S / 2 + ((q % N) + 0.5) * SIDE, v.cell.mid.z + S / 2 - (Math.floor(q / N) + 0.5) * SIDE, detail);
  });
}
function leave(v, key, q, s) {
  tell(v, q, null);
  pave(`house ${key} ${q}`);
  clearing(`${key} ${q}`);
  glow.drop(`house ${key} ${q}`);
  v.squares.delete(q);
  if (!s.o) return;
  drop(s.old);
  hide(v, q, false);
  fade(s.o, v, true, () => drop(s.o));
}

// ---- who minds the open shops: at most three people of js/th/folk, near the eye ----
const minding = new Map(); // place -> what folk.put gave
let folk = null,
  minded = 0;
function mind(eye) {
  const near = [];
  for (const v of surveys.values())
    for (const s of v.squares.values())
      for (let i = 0, k = s.keepers || []; i < k.length; i += 4) {
        const x = v.cell.mid.x + k[i],
          z = v.cell.mid.z + k[i + 1],
          d = Math.hypot(x - eye.x, z - eye.z, k[i + 2] - eye.y),
          E = x + O.x,
          N = -(z + O.z),
          id = `shop ${Math.round(E * 2)}_${Math.round(N * 2)}`;
        if (d < (minding.has(id) ? 32 : 24))
          near.push({ d: d - (minding.has(id) ? 5 : 0), id, E, N, y: k[i + 2], yaw: Math.PI - k[i + 3] });
      }
  if (!near.length && !minding.size) return;
  if (!folk)
    return void (folk = import('../folk/index.js').then(
      (m) => (folk = m.folk),
      () => (folk = {}),
    ));
  if (!folk.company) return; // still on its way, or a page without people
  near.sort((a, b) => a.d - b.d).length = Math.min(near.length, 3);
  for (const [id, p] of minding) if (!near.some((q) => q.id === id)) (p?.remove(), minding.delete(id));
  for (const { id, E, N, y, yaw } of near) if (!minding.has(id)) minding.set(id, folk.put({ id, E, N, y, yaw, role: ['market', 'staff', 'keeper'][Math.abs(Math.round(E + N)) % 3] })); // prettier-ignore
}

// ---- which squares ----
const neon = YAOWARAT.length
  ? [0, 1].map((i) => [Math.min(...YAOWARAT.map((p) => p[i])) - 60, Math.max(...YAOWARAT.map((p) => p[i])) + 60])
  : null;
// the street of neon signs has fronts of its own: the painted ones stay
const special = (x, z) => neon && home() && x > neon[0][0] && x < neon[0][1] && -z > neon[1][0] && -z < neon[1][1];
function choose(eye) {
  const want = [],
    seen = [],
    env = openAt(G.uNight.value, G.uLitP?.value ?? 0.5, G.uShops?.value.toArray());
  for (const [key, v] of surveys) {
    const { cell } = v,
      x0 = cell.mid.x - S / 2,
      z0 = cell.mid.z + S / 2,
      lift = Math.max(0, eye.y - v.hi - 12, v.lo - eye.y - 12);
    if (eye.x < x0 - reach * 1.3 || eye.x > x0 + S + reach * 1.3 || eye.z > z0 + reach * 1.3 || eye.z < z0 - S - reach * 1.3) {
      for (const [q, s] of v.squares) leave(v, key, q, s);
      if (v.told) (send({ forget: key }), (v.told = false));
      continue;
    }
    const far = (q) => {
      const x = x0 + ((q % N) + 0.5) * SIDE,
        z = z0 - (Math.floor(q / N) + 0.5) * SIDE,
        d = Math.hypot(Math.max(Math.abs(eye.x - x) - SIDE / 2, 0), Math.max(Math.abs(eye.z - z) - SIDE / 2, 0), lift);
      return special(x, z) ? 1e9 : d;
    };
    for (const [q, s] of v.squares) if (far(q) > reach * 1.15) leave(v, key, q, s);
    const at = (e, o) => Math.floor((e - o) / SIDE),
      r = Math.ceil(reach / SIDE),
      i0 = at(eye.x, x0),
      j0 = at(z0, eye.z);
    for (let j = Math.max(0, j0 - r); j <= Math.min(N - 1, j0 + r); j++)
      for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) {
        const q = i + N * j,
          d = far(q);
        if (d > reach) continue;
        let s = v.squares.get(q);
        if (!s) v.squares.set(q, (s = { want: 0, has: 0, asked: 0, c1: v.cost.get(q)?.[0] || 0, c2: v.cost.get(q)?.[1] || 0 }));
        if (s.none) continue;
        s.d = d;
        seen.push(s);
        s.of = [v, key, q];
      }
  }
  for (const s of share(seen, fine)) {
    // built again when shops have opened or shut since
    const [v, key, q] = s.of,
      k = 0.7 + 0.6 * ((q * 0.618) % 1), // each square at its own time, or a whole street would shut at one stroke
      stale =
        s.env &&
        (s.env.shops.some((v, i) => Math.abs(v - env.shops[i]) > 0.12 * k) ||
          Math.abs(s.env.lit - env.lit) > 0.2 * k ||
          Math.abs(s.env.late - env.late) > 0.3 * k);
    if (!s.want) leave(v, key, q, s);
    else if (!s.asked && (s.has !== s.want || stale)) want.push({ d: s.d + (s.has ? 30 : 0), v, key, q, s });
  }
  want.sort((a, b) => a.d - b.d);
  let sent = 0,
    late = 0;
  for (const { v, key, q, s } of want) {
    if (waiting.size > 1) break;
    if (!v.told) {
      if (!v.cell.full) continue; // its outlines are on their way
      const { a, b, ag, poly, cars, lanes, beside, dine } = v.D, // beside: streets of the next cells that pass its edge
        lines = [...(cars || []), ...(lanes || []), ...(beside || [])]
          .filter((l) => !l.h && l.c < 8)
          .map(({ x, y, w, c }) => ({ x, y, w, c })),
        { mid } = v.cell;
      send({ survey: key, S, east: mid.x + O.x, north: -(mid.z + O.z), old: home(), D: { a, b, ag, dine, poly: poly && { p: poly.p, n: poly.n, a: poly.a, ag: poly.ag, i: poly.i }, roads: lines } }); // prettier-ignore
      v.told = true;
    }
    // a house on a slope is built when the heights are there; if they do not come within four seconds, without them
    const lies = v.cell.wild ? lie(v.cell.mid, q) : null;
    if (v.cell.wild && !lies && performance.now() - (s.since ??= performance.now()) < 4000) {
      late++;
      continue;
    }
    const id = ++asks;
    s.asked = id;
    const detail = s.want;
    waiting.set(id, (g) => arrived(v, key, q, s, g, env, detail));
    send({ build: key, q, detail, env, id, land: lies });
    sent++;
  }
  return still ? sent + late : want.length;
}
// Who drives looks ahead: the circles lie round a point as far in front as one gets in 0.8 seconds, but never so far that the houses beside one are left out
const ahead = { x: 0, z: 0, u: 0, w: 0, on: false }, // the last place of the eye, and metres a second
  front = new THREE.Vector3();
function lead(dt, eye) {
  const u = (eye.x - ahead.x) / (dt || 1),
    w = (eye.z - ahead.z) / (dt || 1),
    jump = !ahead.on || !dt || Math.hypot(u, w) > 90, // set down somewhere else
    k = Math.min(1, dt * 3);
  ahead.u = jump ? 0 : ahead.u + (u - ahead.u) * k;
  ahead.w = jump ? 0 : ahead.w + (w - ahead.w) * k;
  ((ahead.x = eye.x), (ahead.z = eye.z), (ahead.on = true));
  const v = Math.hypot(ahead.u, ahead.w),
    far = v < 5 || still ? 0 : Math.min(0.8, (fine * 0.75) / v); // on foot all stays as it was
  return front.set(eye.x + ahead.u * far, eye.y, eye.z + ahead.w * far);
}
let left = 0;
export function update(dt, eye) {
  if (!send) return;
  const t = performance.now();
  built = 0;
  seen.copy(eye);
  rolls.update(dt);
  for (const h of [...held]) if ((h.t -= dt) <= 0) (held.splice(held.indexOf(h), 1), h.f());
  firmUp();
  thought += dt;
  if ((minded += dt) > 0.7 || still) ((minded = 0), mind(eye));
  if (still) for (let i = 0; i < 400 && (left = choose(eye)); i++);
  else if ((lead(dt, eye), thought > 0.12)) {
    thought = 0;
    left = choose(front);
  }
  for (const g of [...going]) {
    if (!still && !g.o.a.layers.mask) continue; // its program is not ready
    g.age += dt;
    const k = still ? 1 : Math.min(1, g.age / FADE);
    g.o.a.material.uniforms.uFade.value = g.out ? -k : k;
    if (k < 1) continue;
    going.delete(g);
    g.then();
  }
  stats.ms = performance.now() - t - built;
  stats.most = Math.max(stats.most, stats.ms);
}
export const busy = () => left > 0 || waiting.size > 0 || going.size > 0 || held.length > 0;
export function tally() {
  stats.squares = stats.tris = stats.solids = 0;
  for (const v of surveys.values()) {
    stats.solids += v.firm.size;
    for (const s of v.squares.values()) if (s.o) (stats.squares++, (stats.tris += s.o.tris));
  }
  return stats;
}
/** For checks: how far the built houses and those in full reach, metres */
export const range = (r, f) => ((reach = r), (fine = f));
/** For checks: everything round the eye at once */
export async function settle(eye) {
  for (let i = 0; i < 600; i++) {
    update(0.2, eye);
    if (!busy() && !firm.length) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  return tally();
}
