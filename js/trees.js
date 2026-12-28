// The forest: grows the tree models in a worker, takes their pictures, and decides which trees stand as full models.
//
// Every cell brings its own trees (see worker.js). Other parts can add more:
//   import { plant, uproot, slotOf } from './trees.js';
//   plant('my avenue', [[x, z, height, 'angsana', yaw?], ...]);   world metres, z = -north; kinds are listed in species.js; height 0.5 to 47 m
//   uproot('my avenue');
//   plant(key, rows, { ground: (x, z) => height, far: metres })   trees on a hill; seen from further away than others
//   an eighth number in a row is the height of the foot of that one tree (on a ledge, on a roof); a ninth that is true: it stands clear of the
//   land, so its roots are left away
import * as THREE from 'three';
import { SPECIES, SEASON, slotOf, byBins, pack, kindOf, heightOf } from './species.js';
import {
  NEAR_VS,
  NEAR_FS,
  NEAR_SH,
  SHOT_VS,
  SHOT_FS,
  SHRINK_FS,
  TREE_VS,
  TREE_FS,
  TREE_SH,
  SHEET,
  placesOf,
} from './shade/tree.js';
import { COMMON } from './shade/common.js';
import { blob, again } from './data.js';
import { given, hooks, later } from './hooks.js';
import { doze, awake } from './doze.js';
import { O } from './land/frame.js';
import { hash } from './land/noise.js';
import { clock } from './play/online/clock.js';
export { slotOf, SPECIES };
const { Vector2: V2, Vector3: V3, Vector4: V4 } = THREE;
const v = (x) => ({ value: x }),
  KINDS = 33, // places for kinds in the shaders (js/shade/tree.js)
  all = (f) => v(Array.from({ length: KINDS }, (_, i) => f(SPECIES[i] || SPECIES[0]))),
  cols = (k) => all((s) => new V3(...(s[k] || [0, 0, 0])));
export const U = {
  uLa: cols('a'),
  uLb: cols('b'),
  uFa: cols('f'),
  uFb: cols('g'),
  uBk: cols('w'),
  uBloom: all((s) => s.bloom),
  uSize: all((s) => new V3(s.wide * s.H, s.H, 0)),
  uPic: v(SPECIES.map((_, i) => i)), // whose pictures each kind shows, see lend()
  uNear: v(new V3(0.005, 0.01, 0.02)), // how far the three weights of the models reach, in metres
  uTreePx: v(new V2(1080, 192)),
  uFoot: v(0.001),
  tLeaf: v(null),
  tBark: v(null),
  tShotA: v(null),
  tShotB: v(null),
};
let E,
  studied = false, // the programs that photograph the models are there
  todo = 0, // models still to be grown and photographed
  shots,
  grower, // the worker that grows them
  ready,
  slim = false, // the models were grown for a phone
  keen = false; // stills wait for every kind
// On phones only the kinds round the visitor are waited for, the others come one by one while the world is on show
export const growing = () => (slim ? early() : todo > 0);
/** for the tools: millions of bytes the trees have on the graphics card */
export function held() {
  const size = (g) => (g ? g.userData.bytes : 0),
    t = {
      arm: 0,
      near: 0,
      mid: 0,
      pictures: 0,
      bark: 0,
      leaves: 0,
      kinds: 0,
      close: close.size,
      waiting: line.size,
      worker: !!grower,
    };
  for (const s of slots) if (s) (t.kinds++, ['arm', 'near', 'mid'].forEach((k) => (t[k] += size(s[k]?.G) / 1e6)));
  const wide = (q, n = 1) => (q?.image ? (q.image.width * q.image.height * n * 4 * 4) / 3e6 : 0);
  t.pictures = wide(shots.a.texture) + wide(shots.b.texture);
  t.bark = wide(U.tBark.value, U.tBark.value.image.depth);
  t.leaves = wide(U.tLeaf.value) || (slim ? 11.2 : 44.7); // the card alone has them by then
  t.all = t.arm + t.near + t.mid + t.pictures + t.bark + t.leaves;
  return t;
}
const slots = [], // per kind: { arm, near, mid } instanced meshes
  asked = new Set(),
  stands = new Map(); // per cell or planted group: { x, z, S, t, bins }
const [ACROSS, DOWN] = SHEET;

export function initTrees(engine, small) {
  E = engine;
  const tw = small ? 96 : 256,
    th = small ? 80 : 192;
  U.uTreePx.value.y = th;
  const o = {
    generateMipmaps: false,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  };
  shots = {
    tw,
    th,
    a: new THREE.WebGLRenderTarget(tw * ACROSS, th * DOWN, o),
    b: new THREE.WebGLRenderTarget((tw * ACROSS) / 2, (th * DOWN) / 2, o),
  };
  U.tShotA.value = shots.a.texture;
  U.tShotB.value = shots.b.texture;
  U.tBark.value = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);
  U.tBark.value.needsUpdate = true;
  slim = small;
  if (slim) lend();
  hire();
  ready = Promise.all([E.loadTex('js/tree/leaves-half.webp').then((t) => (U.tLeaf.value = t)), studio()]);
  grower.postMessage({ bark: new URL('js/tree/bark.webp', document.baseURI).href, small });
  busy = slim;
  // nothing is grown on phones before it can be photographed: the start is when their memory is shortest
  ready.then(() => {
    studied = true;
    if (slim) next();
  });
}
function hire() {
  grower = new Worker(new URL('js/grow.js', document.baseURI), { type: 'module', name: 'grow' });
  grower.onmessage = async (e) => {
    const g = e.data;
    if (slim) quit(); // what it has piled up goes with it
    if ('bark' in g)
      return later(() => {
        bark(g);
        done();
      });
    if (g.err) {
      console.error('tree', SPECIES[g.slot].id, g.err);
      if (g.part === CLOSE)
        close.set(g.slot, Infinity); // not again
      else todo--;
      return done();
    }
    await ready;
    if (slim)
      return later(() => {
        settle(g);
        if (g.part === CLOSE) return done();
        shoot(g.slot);
        drop(g.slot, ['near']); // it was only there to be photographed
        todo--;
        finish(!line.size);
        lend(g.slot);
        done();
      });
    later(() => {
      settle(g);
      shoot(g.slot);
      if (!--todo) finish();
    });
  };
  grower.onerror = (e) => {
    console.error('grow', e.message);
    todo = 0;
    if (slim) quit();
    line.clear();
    done();
  };
}
// ---- phones: one kind at a time, the nearest first, and the models for close up only while somebody stands beside such a tree ----
const FAR = 'far', // what is seen in the pictures, and the model that is photographed for them
  CLOSE = 'close',
  PART = { [FAR]: [1, 2], [CLOSE]: [0, 1] };
const line = new Map(), // kinds still to be grown -> metres to the nearest square that has them
  close = new Map(), // kinds that are there for close up, or on their way -> when such a tree was last near
  here = new V3(1e9, 0, 0); // the eye
let busy = false; // a worker is out, or what it brought is being put up
const early = () => {
  if (keen) return todo > 0;
  // the first of each form is there: the others borrow its pictures until theirs are taken
  const own = new Set([...taken].map(form));
  for (const k of asked) if (form(k) < 3 && !own.has(form(k)) && (line.get(k) ?? 0) < 900) return true;
  return false;
};
function quit() {
  grower?.terminate();
  grower = null;
}
function done() {
  busy = false;
  if (slim) next();
}
function next() {
  if (busy || !studied) return;
  let slot = -1,
    part = CLOSE;
  // first one of each form that nobody has yet, so that every tree has something to borrow (lend); then the kinds round the visitor, their models
  // for close up, and what stands further off
  const own = new Set([...taken].map(form)),
    turn = (k) => line.get(k) - (own.has(form(k)) ? 0 : 1e6);
  for (const k of line.keys()) if (slot < 0 || turn(k) < turn(slot)) slot = k;
  if (slot >= 0 && turn(slot) < 0) part = FAR;
  else {
    const k = [...close.keys()].find((k) => !slots[k].arm?.G && close.get(k) < Infinity);
    if (k === undefined) part = FAR;
    else slot = k;
  }
  if (slot < 0) return;
  if (part === FAR) line.delete(slot);
  busy = true;
  hire();
  grower.postMessage({ slot, small: true, part, weights: PART[part] });
}
// Until a kind has been photographed its trees show the pictures of one that has, in their own colours: a palm those of a palm if there is one, and
// among those the one with the most similar crown
const LOW = ['banana', 'pandan'].map((k) => slotOf[k]), // no palm should begin as a banana
  PALM = ['coconut', 'royal', 'sugar', 'oilpalm', 'beachpalm', 'treefern'].map((k) => slotOf[k]),
  SLENDER = ['mast', 'bamboo', 'rubber', 'yang', 'teak', 'teak2', 'casuarina', 'pine', 'young'].map((k) => slotOf[k]),
  form = (k) => (LOW.includes(k) ? 3 : PALM.includes(k) ? 2 : SLENDER.includes(k) ? 1 : 0),
  taken = new Set(); // these have pictures of their own
function lend(slot) {
  if (slot !== undefined) taken.add(slot);
  const far = (k, q) =>
    k === q ? -1 : Math.abs(SPECIES[k].wide - SPECIES[q].wide) + (form(k) === form(q) ? 0 : 1 + Math.abs(form(k) - form(q)));
  SPECIES.forEach((_, k) => (U.uPic.value[k] = [...taken].reduce((a, q) => (a < 0 || far(k, q) < far(k, a) ? q : a), -1)));
}
const NONE = new THREE.BufferGeometry();
function drop(slot, names) {
  for (const name of names) {
    const s = slots[slot][name];
    if (!s?.G) continue;
    s.G.dispose();
    s.G = null;
    s.mesh.geometry = NONE;
    if (s.shade) s.shade.geometry = NONE;
    s.n = 0;
    s.mesh.visible = false;
    if (s.shade) s.shade.visible = false;
  }
}
// L: the trees round the eye, the nearest first. How far the close models may reach: not as far as a tree whose kind has none yet
function closeBy(L) {
  const now = performance.now();
  let reach = 1e3,
    n = 0;
  const seen = new Set();
  for (const c of L) {
    if (c.d > 25) break;
    const k = kindOf(c.k);
    if (!slots[k]) continue; // it stands there as a picture: see updateTrees()
    if (!slots[k].arm?.G) reach = Math.min(reach, c.d);
    if (seen.has(k) || n >= 4) continue;
    seen.add(k);
    n++;
    if (close.get(k) !== Infinity) close.set(k, now);
  }
  for (const [k, t] of close)
    if (!seen.has(k) && t < Infinity && (now - t > 12000 || close.size > 6) && slots[k].arm?.G) {
      drop(k, ['arm', 'near']);
      close.delete(k);
    }
  next();
  return reach;
}
// The leaves at their full size, 1.8 MB, come when the city is on show, and to the card in eight strips, each a job of its own.
// Phones and small pages keep the half size that the first picture was made with.
let sharp = 0; // 1: behind the loading screen, 2: asked for
async function sharpen() {
  const io = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
    whole = await again(async () => createImageBitmap(await blob('js/tree/leaves.webp'), io)),
    [w, h] = [whole.width, whole.height / 8],
    old = U.tLeaf.value,
    t = new THREE.DataTexture(null, w, h * 8);
  for (const k of ['flipY', 'anisotropy', 'minFilter', 'magFilter', 'wrapS', 'wrapT']) t[k] = old[k];
  t.generateMipmaps = true;
  t.source.dataReady = false; // only the room for it
  t.needsUpdate = true;
  later(() => {
    E.renderer.initTexture(t);
    t.generateMipmaps = false;
  });
  for (let i = 0; i < 8; i++) {
    const strip = new THREE.Texture(await createImageBitmap(whole, 0, i * h, w, h, io));
    later(() => {
      E.renderer.copyTextureToTexture(strip, t, null, new THREE.Vector2(0, i * h));
      strip.image.close();
      if (i < 7) return;
      const gl = E.renderer.getContext();
      E.renderer.state.bindTexture(gl.TEXTURE_2D, E.renderer.properties.get(t).__webglTexture);
      gl.generateMipmap(gl.TEXTURE_2D);
      E.renderer.state.unbindTexture();
      U.tLeaf.value = t;
      old.dispose();
    });
  }
  whole.close();
}
// the sheets of bark lie one under the other in the picture: a layer each
function bark({ bark: d, w, h, err }) {
  if (!d) return console.warn('bark', err);
  const t = new THREE.DataArrayTexture(d, w, w, h / w);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  // to the card at once: it may be long before a tree is seen from so near, and until then the page would keep the 8 MB
  E.renderer.initTexture(given(t));
  U.tBark.value.dispose();
  U.tBark.value = t;
}
/** kinds that are about to be seen: a model is grown the first time somebody asks for it */
export function need(kinds, d = 800) {
  for (const k of kinds)
    if (!asked.has(k) && SPECIES[k]) {
      asked.add(k);
      todo++;
      if (slim) line.set(k, d);
      else grower.postMessage({ slot: k });
    } else if (line.get(k) > d) line.set(k, d);
  if (slim) next();
}

// ---- one kind of tree has been grown ----
// how many of each weight may stand at once, all of one kind if need be (see updateTrees)
const WEIGHTS = [
  ['arm', 6],
  ['near', 48],
  ['mid', 250],
];
function letGo() {
  this.array = null;
}
function settle(g) {
  const size = U.uSize.value[g.slot].set(g.r, g.y, 0);
  slots[g.slot] ??= {};
  for (const [lod, [name, cap]] of WEIGHTS.entries()) {
    const m = g[name];
    if (!m) continue;
    const G = new THREE.InstancedBufferGeometry();
    G.setIndex(new THREE.BufferAttribute(m.i, 1));
    G.setAttribute('position', new THREE.BufferAttribute(m.p, 3));
    G.setAttribute('aN', new THREE.BufferAttribute(m.n, 4, true));
    G.setAttribute('aU', new THREE.BufferAttribute(m.u, 2, true));
    G.setAttribute('aL', new THREE.BufferAttribute(m.l, 4, true));
    G.setAttribute('aK', new THREE.BufferAttribute(m.k, 4, true));
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 8), 8).setUsage(THREE.DynamicDrawUsage);
    G.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0));
    G.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4));
    G.instanceCount = 0;
    G.boundingSphere = new THREE.Sphere(new V3(), 1e5);
    G.userData.bytes = Object.values(m).reduce((n, q) => n + (q?.byteLength || 0), 0);
    // the model stays on the card only
    for (const a of [G.index, ...['position', 'aN', 'aU', 'aL', 'aK'].map((k) => G.attributes[k])]) a.onUploadCallback = letGo;
    const old = slots[g.slot][name];
    if (old) {
      // it was here before: only the shape had been let go of
      Object.assign(old, { G, b, n: 0 });
      old.mesh.geometry = G;
      if (old.shade) old.shade.geometry = G;
      continue;
    }
    const u = { ...U, uSlot: v(g.slot), uLod: v(lod) },
      mesh = new THREE.Mesh(G, E.mat(NEAR_VS, COMMON + NEAR_FS, u, { side: 2 }));
    mesh.name = 'tree ' + name; // tools/test/tris.mjs counts by name
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    E.scene.add(mesh);
    let shade = null;
    // the second weight throws the shadows of the first as well
    if (lod === 1) {
      shade = new THREE.Mesh(G, E.mat('#define SHADE\n' + NEAR_VS, NEAR_SH, u, { side: 2 }));
      shade.matrixAutoUpdate = false;
      shade.visible = false;
      shade.grain = 8;
      E.shadowScene.add(shade);
    }
    if (!lod && !slim) doze(G); // the finest one is for arm's length only
    slots[g.slot][name] = { G, b, mesh, shade, n: 0, cap };
  }
  return size;
}

// ---- pictures: eight sides at two heights, drawn at twice the size and shrunk ----
let big, shotM, shrinkM, cam, scn;
// The two programs are asked for first of all, and the pictures wait until the driver has them: behind the queue of the city's big
// programs that takes ten seconds on Windows, and a graphics card kept waiting that long is reset
async function studio() {
  const r = E.renderer,
    { tw, th } = shots;
  big = new THREE.WebGLRenderTarget(tw * 16, th * 6, {
    count: 2,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  shotM = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: SHOT_VS,
    fragmentShader: SHOT_FS,
    side: 2,
    uniforms: { tLeaf: U.tLeaf, uX: v(new V3()), uY: v(new V3()), uZ: v(new V3()), uBox: v(new V4()) },
  });
  shrinkM = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: SHRINK_FS,
    depthTest: false,
    depthWrite: false,
    uniforms: { tA: v(null), tB: v(null), uAt: v(new V4()), uK: v(2), uWhich: v(0) },
  });
  cam = new THREE.Camera();
  scn = new THREE.Scene();
  const any = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  r.setRenderTarget(big);
  for (const m of [shotM, shrinkM]) r.compile(new THREE.Mesh(any, m), cam);
  r.setRenderTarget(null);
  while ([shotM, shrinkM].some((m) => r.properties.get(m).currentProgram?.isReady() === false))
    await new Promise((r) => setTimeout(r, 60));
}
function shoot(slot) {
  const r = E.renderer,
    { tw, th } = shots;
  const g = new THREE.BufferGeometry(),
    src = slots[slot].near.G;
  g.setIndex(src.index);
  g.boundingSphere = src.boundingSphere; // three.js would look for it after the corners have gone to the card
  for (const k of ['position', 'aN', 'aU', 'aL', 'aK']) g.setAttribute(k, src.attributes[k]);
  const m = new THREE.Mesh(g, shotM),
    { x: R, y: Y } = U.uSize.value[slot],
    u = shotM.uniforms,
    auto = r.autoClear;
  m.frustumCulled = false;
  scn.clear();
  scn.add(m);
  r.autoClear = false;
  big.scissorTest = false;
  big.viewport.set(0, 0, big.width, big.height);
  r.setRenderTarget(big);
  r.setClearColor(0, 0);
  r.clear();
  for (let row = 0; row < 3; row++)
    for (let c = 0; c < (row > 1 ? 1 : 8); c++) {
      const el = [0.105, 0.733, Math.PI / 2][row],
        a = (c / 8) * Math.PI * 2,
        z = u.uZ.value.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
      if (row > 1) u.uX.value.set(1, 0, 0);
      else u.uX.value.set(z.z, 0, -z.x).normalize();
      u.uY.value.crossVectors(z, u.uX.value);
      u.uBox.value.set(R * 1.04, (Y * 0.5 * Math.cos(el) + R * Math.sin(el)) * 1.04, Y * 0.5, (R + Y) * 1.5);
      shotM.uniformsNeedUpdate = true;
      big.viewport.set(c * tw * 2, row * th * 2, tw * 2, th * 2);
      r.setRenderTarget(big);
      r.render(scn, cam);
    }
  // shrink into this kind's place on the two sheets
  const q = shrinkM.uniforms;
  scn.clear();
  const tri = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
    shrinkM,
  );
  tri.frustumCulled = false;
  scn.add(tri);
  q.tA.value = big.textures[0];
  q.tB.value = big.textures[1];
  for (const [t, k, which] of [
    [shots.a, 1, 0],
    [shots.b, 2, 1],
  ])
    for (const [col, row, wide, high, from] of placesOf(slot)) {
      const x = (col * tw) / k,
        y = (row * th) / k;
      q.uAt.value.set(x, y, 0, (from * 2 * th) / (2 * k));
      q.uK.value = 2 * k;
      q.uWhich.value = which;
      shrinkM.uniformsNeedUpdate = true;
      t.viewport.set(x, y, (wide * tw) / k, (high * th) / k);
      t.scissor.copy(t.viewport);
      t.scissorTest = true;
      r.setRenderTarget(t);
      r.clear();
      r.render(scn, cam);
    }
  tri.geometry.dispose();
  r.setRenderTarget(null);
  r.autoClear = auto;
}
function finish(last = true) {
  const r = E.renderer;
  for (const t of [shots.a, shots.b]) {
    r.initRenderTarget(t);
    const gl = r.getContext(),
      p = r.properties.get(t.texture);
    r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D);
    r.state.unbindTexture();
  }
  scn.clear();
  if (last) big.dispose(); // comes back by itself if another kind is grown later
  E.shadowsDirty();
  at = null;
}

// ---- pictures out in the city ----
const quad = {
  p: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  i: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
};
// t: four numbers a tree, see pack() in species.js
const TREE_F = COMMON + TREE_FS;
// show: the same trees, the most visible first, so that a far square can be drawn from the first part of its list
// ground: (x, z) => height, or the heights made already, { t, show }
// planted: by hand, on a ledge or a roof perhaps: these stay where they are when the ground is cut for a road (js/cut.js, which fills `dig`)
export const dig = { at: null };
export function stand(key, x, z, S, t, bins, show, uFar, ground, planted = false) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.i;
  g.setAttribute('position', quad.p);
  const n = t.length / 4,
    kinds = new Set();
  for (let i = 2; i < t.length; i += 4) kinds.add(kindOf(t[i]));
  // metres from the eye to the square
  need(kinds, here.x > 1e8 ? 0 : Math.hypot(Math.max(x - here.x, 0, here.x - x - S), Math.max(z - S - here.z, 0, here.z - z)));
  const sorted = new THREE.InstancedBufferAttribute(show, 4, false);
  sorted.onUploadCallback = () => (sorted.array = null); // read by nothing but the card
  g.setAttribute('aT', sorted);
  g.instanceCount = n;
  // heights of the ground under the trees of a list
  const rise = (a) => new Float32Array(n).map((_, i) => ground(x + (a[i * 4] / 65535) * S, z - (a[i * 4 + 1] / 65535) * S)),
    Y = ground && (ground.t || rise(t)),
    top = Y ? Y.reduce((m, y) => Math.max(m, y), -1e9) : 0,
    foot = Y ? Y.reduce((m, y) => Math.min(m, y), 1e9) : 0;
  if (Y) g.setAttribute('aY', new THREE.InstancedBufferAttribute(ground.show || rise(show), 1));
  g.boundingSphere = new THREE.Sphere(new V3(x + S / 2, 10 + (top + foot) / 2, z - S / 2), S * 0.72 + 40 + (top - foot) / 2);
  const u = { ...U, uCell: v(new V3(x, z, S)), uFar, uCount: v(n), uDig: v(+(!!Y && !planted)) };
  stands.set(key, { x, z, S, t, bins, g, n, Y, top, u, high: ground?.high });
  at = null;
  const o = E.add(g, E.mat(TREE_VS, TREE_F, u, { side: 2 }), E.mat(TREE_VS, TREE_SH, u, { side: 2 }));
  o.b.grain = 8;
  return o;
}
// how many of a square's trees to draw when its nearest corner is d metres away; the shader fades them out one by one
export function thin(key, d) {
  const s = stands.get(key),
    F = E.TFAR.value;
  if (s) s.g.instanceCount = Math.ceil(s.n * Math.min(1, Math.pow(F / Math.max(d, 1), 2.2)));
  return d < F * 2.6;
}
export function fell(key) {
  if (stands.delete(key)) at = null;
}
const planted = new Map();
hooks.shift.push((dx, dz) => {
  for (const s of stands.values()) {
    s.x += dx;
    s.z += dz;
    s.u.uCell.value.x += dx;
    s.u.uCell.value.y += dz;
    const c = s.g.boundingSphere.center;
    c.x += dx;
    c.z += dz;
  }
  at = null;
});
export function plant(key, rows, { ground, far } = {}) {
  uproot(key);
  if (!rows.length) return;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const [x, z] of rows) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const S = Math.max(64, x1 - x0, z1 - z0) + 1,
    a = new Uint16Array(rows.length * 4);
  // lamp: how brightly street lamps light the tree, 0 to 15; wide: 0 to 7 for a crown of .6 to 1.3 times its usual width
  rows.forEach(([x, z, h, kind, yaw, lamp = 11, wide = 4], i) => {
    // the seed doubles as the turn of the tree: ten full turns over its range. It comes from the place in the country, so that a tree keeps its
    // tint and its flowers from one visit to the next
    const r = hash(Math.floor((x + O.x) * 4 + 0.37), Math.floor((z + O.z) * 4 + 0.37), 151),
      s = yaw === undefined ? r : ((((yaw / 6.2831853) % 1) + 1 + Math.floor(r * 10)) % 10) / 10;
    a[i * 4] = ((x - x0) / S) * 65535;
    a[i * 4 + 1] = ((z1 - z) / S) * 65535;
    a[i * 4 + 2] = pack(h, typeof kind === 'number' ? kind : (slotOf[kind] ?? 5), Math.min(lamp, 15) / 15);
    a[i * 4 + 3] = Math.min(8191, Math.floor(s * 8192)) * 8 + wide;
  });
  const { t, bins, show } = byBins(a);
  // trees that bring their height (a ledge, a roof): the lists are sorted anew and their places rounded, so it is found again by the rounded place
  if (rows.some((r) => r[7] !== undefined)) {
    const own = new Map(),
      at = ground;
    rows.forEach((r, i) => r[7] !== undefined && own.set(a[i * 4] * 65536 + a[i * 4 + 1], r[7]));
    const rise = (l) =>
      new Float32Array(rows.length).map(
        (_, i) =>
          own.get(l[i * 4] * 65536 + l[i * 4 + 1]) ?? at?.(x0 + (l[i * 4] / 65535) * S, z1 - (l[i * 4 + 1] / 65535) * S) ?? 0,
      );
    const high = new Set(rows.flatMap((r, i) => (r[8] ? [a[i * 4] * 65536 + a[i * 4 + 1]] : [])));
    const raised = (l) => rise(l).map((y, i) => (high.has(l[i * 4] * 65536 + l[i * 4 + 1]) ? y + 1e5 : y)); // the shader takes it off again
    ground = {
      t: rise(t),
      show: raised(show),
      high: high.size && Uint8Array.from(rows, (_, i) => +high.has(t[i * 4] * 65536 + t[i * 4 + 1])),
    };
  }
  const o = stand(key, x0, z1, S, t, bins, show, far ? v(far) : E.TFAR, ground, true);
  planted.set(key, o);
  // and nobody walks through them (js/play/solid.js)
  const y =
    ground?.t ||
    (typeof ground === 'function'
      ? Float32Array.from(
          { length: t.length / 4 },
          (_, i) => ground(x0 + (t[i * 4] / 65535) * S, z1 - (t[i * 4 + 1] / 65535) * S) || 0,
        )
      : new Float32Array(t.length / 4));
  for (const f of hooks.wild) f('planted ' + key, { x: x0 + O.x, z: z1 + O.z, side: S, t, y });
  E.shadowsDirty();
}
export function uproot(key) {
  const o = planted.get(key);
  if (!o) return;
  E.kill(o);
  planted.delete(key);
  for (const f of hooks.wild) f('planted ' + key, null);
  fell(key);
}

// ---- which trees stand as models: the nearest, as many as the machine can take ----
let at = null,
  models = true, // Q.treeModels = false shows pictures only
  look = new V3();
const D = new V3(),
  goal = [0.005, 0.01, 0.02], // where the reach of the three weights is going
  cand = [];
// what is in flower this month
let month = 0,
  looks = 0;
export function season(m) {
  month = m;
  for (const k in SEASON) U.uBloom.value[slotOf[k]] = SEASON[k][m - 1];
}
// the models of a kind that are there
const weights = (s) => (s ? [s.arm, s.near, s.mid].filter((b) => b?.G) : []);
export function updateTrees(eye, cam, Q) {
  if (looks++ % 600 === 0) {
    const m = clock.date().month;
    if (m !== month) season(m);
  }
  U.uTreePx.value.x = E.renderer.getContext().drawingBufferHeight || 1080;
  U.uFoot.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / U.uTreePx.value.x;
  if (sharp < 2 && !slim && Q.near >= 2000 && U.tLeaf.value) {
    if (Q.early) sharp = 1;
    else {
      setTimeout(() => sharpen().catch((e) => console.warn('leaves', e.message)), sharp ? 4000 : 0);
      sharp = 2;
    }
  }
  here.copy(eye);
  keen = !!Q.keen;
  if (todo && !slim) return;
  cam.getWorldDirection(D);
  if (models !== (Q.treeModels !== false)) at = null;
  models = Q.treeModels !== false;
  if (at && at.distanceTo(eye) < 1.5 && look.dot(D) > 0.992) return ease();
  const first = !at;
  at = (at || new V3()).copy(eye);
  look.copy(D);
  const phone = Q.near < 2000,
    px = U.uTreePx.value.x / (2 * Math.tan((cam.fov * Math.PI) / 360)), // pixels to a metre, one metre away
    R = Math.max(26, Math.min(400, px * (phone ? 0.05 : 0.115))), // past this the pictures are as sharp as the screen
    most = phone ? [1, 6, 60] : [1, 9, 190],
    half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(1, cam.aspect)) + 0.2;
  let m = 0;
  if (models)
    for (const s of stands.values()) {
      if (eye.y > R + s.top + 30) continue;
      const b = s.S / 16,
        ex = eye.x - s.x,
        ey = s.z - eye.z;
      if (ex < -R || ey < -R || ex > s.S + R || ey > s.S + R) continue;
      const i0 = Math.max(0, Math.floor((ex - R) / b)),
        i1 = Math.min(15, Math.floor((ex + R) / b)),
        j0 = Math.max(0, Math.floor((ey - R) / b)),
        j1 = Math.min(15, Math.floor((ey + R) / b));
      for (let j = j0; j <= j1; j++)
        for (let k = s.bins[j * 16 + i0]; k < s.bins[j * 16 + i1 + 1]; k++) {
          const t = s.t,
            q = k * 4,
            h = heightOf(t[q + 2]),
            x = s.x + (t[q] / 65535) * s.S,
            z = s.z - (t[q + 1] / 65535) * s.S,
            y = s.Y ? s.Y[k] : 0,
            dx = x - eye.x,
            dy = y + h * 0.5 - eye.y,
            dz = z - eye.z,
            d = Math.hypot(dx, dy, dz);
          if (d > R || !h) continue;
          // well outside the picture, only close trees matter: they still cast shadows into it
          if (d > 26 && Math.acos((dx * D.x + dy * D.y + dz * D.z) / d) > half + Math.asin(Math.min(1, h / d))) continue;
          const c = (cand[m++] ??= {});
          c.d = d;
          c.x = x;
          c.y = y;
          c.z = z;
          c.h = h;
          c.k = t[q + 2];
          c.s = t[q + 3];
          c.dig = s.u.uDig.value;
          c.up = s.high?.[k] ? 40 * Math.PI : 0; // twenty turns more say so to the shader
        }
    }
  const L = cand.slice(0, m).sort((a, b) => a.d - b.d),
    upto = (n, d) => Math.min(L.length > n ? L[n].d : 1e3, d);
  goal[2] = models ? upto(most[2], R) : 0.02;
  // models are kept a little further than they reach (1.15 below): the next tree in the row must not slip in there
  goal[1] = models ? Math.min(upto(most[1], 1e3) / 1.16, R * 0.3) : 0.01;
  // a computer on its light level has the full models: too heavy for it at arm's length
  goal[0] = models && (slim || !phone) ? Math.min(upto(most[0], 1e3) / 1.16, phone ? 9 : 10) : 0.005;
  if (slim && models) {
    // the models end before the first tree whose kind has none yet: from there on there are pictures, borrowed ones for that tree
    for (const c of L) if (line.get(kindOf(c.k)) >= 0) line.set(kindOf(c.k), c.d - 1000);
    const bare = L.find((c) => !slots[kindOf(c.k)]?.mid);
    if (bare) for (const i of [0, 1, 2]) goal[i] = Math.max([0.005, 0.01, 0.02][i], Math.min(goal[i], bare.d / 1.2));
    const free = closeBy(L) / 1.16;
    goal[0] = Math.min(goal[0], free);
    goal[1] = Math.min(goal[1], free);
  }
  const n = U.uNear.value;
  // a reach that shrinks has to do so at once, before the places of the models are gone; one that grows takes its time
  if (first && n.z < 0.1) n.fromArray(goal);
  n.set(Math.min(n.x, goal[0] * 1.15), Math.min(n.y, goal[1] * 1.15), Math.min(n.z, goal[2]));
  for (const s of slots) for (const b of weights(s)) b.n = 0;
  for (const c of L) {
    if (c.d > goal[2]) break;
    const S = slots[kindOf(c.k)];
    if (!S?.mid) continue;
    const seed = (c.s >> 3) / 8192,
      y = c.dig ? c.y + (dig.at?.(c.x, c.z) ?? 0) : c.y;
    if (y !== y) continue;
    if (c.d < 60 && !slim) awake(S.arm.G);
    for (const [b, on] of [
      [S.arm, c.d <= goal[0] * 1.15],
      [S.near, c.d <= goal[1] * 1.15],
      [S.mid, c.d >= Math.min(goal[1], n.y) * 0.74],
    ])
      if (on && b?.G && b.n < b.cap)
        b.b.array.set([c.x, c.z, c.h, seed * 62.8318 + c.up, seed, (c.k >> 13) / 7, 0.6 + 0.1 * (c.s & 7), y], b.n++ * 8);
  }
  for (const s of slots)
    if (s)
      for (const b of weights(s)) {
        b.G.instanceCount = b.n;
        b.mesh.visible = b.n > 0 && (b !== s.arm || slim || awake(b.G));
        if (b.shade) b.shade.visible = b.n > 0;
        b.b.clearUpdateRanges();
        b.b.addUpdateRange(0, b.n * 8);
        b.b.needsUpdate = true;
      }
  ease();
}
function ease() {
  const n = U.uNear.value;
  n.set(n.x + (goal[0] - n.x) * 0.15, n.y + (goal[1] - n.y) * 0.15, n.z + (goal[2] - n.z) * 0.15);
}
// the river's mirror makes do with pictures
const kept = new V3();
let hidden = null;
export function mirrorTrees(on) {
  const n = U.uNear.value;
  if (on) {
    kept.copy(n);
    hidden = slots.flatMap((s) =>
      weights(s)
        .map((b) => b.mesh)
        .filter((m) => m.visible),
    );
    n.set(0.005, 0.01, 0.02);
    hidden.forEach((m) => (m.visible = false));
  } else if (hidden) {
    n.copy(kept);
    hidden.forEach((m) => (m.visible = true));
    hidden = null;
  }
}
