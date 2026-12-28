// Draws whatever animals it is given each frame: bodies in three levels of detail, all bones in one picture, soft shadows on the ground.
//   show.want(kind)                    asks for the model of a kind; answers its cast once it is there, null until then
//   show.begin(camera); show.add(cast, a) ...; show.end()
// a: { x, y, z (scene, the ground between the feet), scale, rig (solved into show.row(a)), coat: [4 numbers], blink, seed, wet, mud, marks, girth }; those that swim: { level: height of the water's surface, clear: how fast it swallows what is in it }
import * as THREE from 'three';
import { G, Q, mat, scene, renderer, stages } from '../../engine.js';
import { moving, ashore } from '../../traffic/moving.js';
import { rigOf } from './rig.js';
import { KINDS } from './kinds/index.js';
import { body, CAST_VS, CAST_FS, SHADOW_VS, SHADOW_FS, WIDE, TILES } from './shade.js';
const phone = () => Q.slim;
export let ROWS = 96;
const v = (x) => ({ value: x });
// the floodlights of the place round the eye: colour and how high they reach; its middle and how far they go, 0: none
export const uGlow = v(new THREE.Vector4()),
  uGlowAt = v(new THREE.Vector4());
const uAt = v(new THREE.Vector3()),
  uSunE = v(new THREE.Vector3(1, 0, 0)),
  uSunF = v(new THREE.Vector3(0, 0, 1)),
  tBones = v(null),
  tCast = v(null);
let bones = null, // numbers of the picture
  used = 0;
export const stat = { shown: 0, tris: 0, calls: 0, grown: {} };

// ---- casts: the kinds that have a body ----
const casts = new Map(),
  asked = new Set();
let worker = null,
  owed = 0; // kinds the worker still has to grow
export const growing = () => owed > 0;
export const local = { grow: null }; // tests may grow on the page itself
export function want(id) {
  const c = casts.get(id);
  if (c) return c;
  if (asked.has(id)) return null;
  asked.add(id);
  worker ??= new Worker(new URL('js/th/animals/worker.js', document.baseURI), { type: 'module' });
  worker.onmessage = ({ data }) => {
    casts.set(data.id, new Cast(KINDS[data.id], data.A));
    // what the worker took while it grew them comes back, eighty megabytes on a computer. The next kind that is asked for wakes a new one
    if (!--owed) worker = void worker.terminate();
  };
  worker.onerror = (e) => console.error('animals: worker', e.message);
  const t = performance.now();
  owed++;
  worker.postMessage([id, phone()]);
  stat.grown[id] = t;
  return null;
}
const FULL = { nor: [4, true], col: [4, true], ski: [4, true], bon: [4, false], wei: [4, true], aux: [2, false], flo: [4, true] };
const INST = ['iA', 'iB', 'iC', 'iD'];
// Rows of numbers that change every frame, all those of one animal side by side: one copy to the card a list instead of one for every name.
// a: the numbers, wide: how many to a row; the names follow in their order, four numbers each
export function rows(g, names, most) {
  const wide = 4 * names.length,
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(wide * most), wide).setUsage(THREE.DynamicDrawUsage);
  names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, 4 * i)));
  return {
    a: b.array,
    wide,
    fresh(n) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, n * wide);
      b.needsUpdate = true;
    },
  };
}
// the card has its own copy of a body: the page lets go of the one it made
function letGo() {
  this.array = null;
}
const held = (a, n, unit) => {
  const b = new THREE.BufferAttribute(a, n, unit);
  b.onUploadCallback = letGo;
  return b;
};
function sheet(M, few, room) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', M.position ?? (M.position = held(M.pos, 3)));
  for (const [k, [n, unit]] of Object.entries(FULL))
    if (!few || few.includes(k)) g.setAttribute(k, (M['a_' + k] ??= held(M[k], n, unit)));
  g.setIndex((M.index ??= held(M.ind, 1)));
  const I = rows(g, room, ROWS);
  g.boundingSphere = M.round ??= new THREE.Sphere(undefined, 9); // nobody can count it once the numbers are gone
  g.instanceCount = 0;
  return [g, I];
}
// tests: the kind as it is written now, without loading the page again
export const renew = (K, grown, skin) => {
  if (skin) paint = skin;
  const old = casts.get(K.id);
  if (old) for (const o of [...old.lods.map((l) => l.o), old.dark.o]) o.removeFromParent();
  stat.grown[K.id] = 0;
  casts.set(K.id, new Cast(K, grown ?? old.A));
};
let paint = body;
class Cast {
  constructor(K, A) {
    this.K = K;
    this.A = A;
    this.id = K.id;
    stat.grown[K.id] = Math.round(performance.now() - stat.grown[K.id]);
    const m = moving(
      mat(...paint(K), K.afloat ? { uAt, tBones } : { uAt, tBones, uGlow, uGlowAt }, {
        side: K.thin ? THREE.DoubleSide : THREE.FrontSide,
      }),
    );
    this.lods = A.levels.map((M, l) => {
      const [g, I] = sheet(M, null, INST),
        o = new THREE.Mesh(g, m);
      o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
      o.name = `${K.id} ${l}`;
      scene.add(ashore(o));
      return { o, g, I, n: 0, tris: (M.tris ??= M.ind.length / 3) };
    });
    // what is drawn for the shadow: the coarse body
    const [g, I] = sheet(A.levels[2], ['bon', 'wei', 'nor'], ['iA', 'iB', 'iE']);
    this.dark = { o: new THREE.Mesh(g, castM()), g, I, n: 0 };
    this.dark.o.frustumCulled = false;
    dark.add(this.dark.o);
    for (const M of A.levels) for (const k in M) if (ArrayBuffer.isView(M[k])) delete M[k];
  }
  rig() {
    return rigOf(this.K, this.A);
  }
}
let cast_ = null;
const castM = () => (cast_ ??= new THREE.ShaderMaterial({ vertexShader: CAST_VS, fragmentShader: CAST_FS, uniforms: { tBones, uSunE, uSunF }, depthTest: false, depthWrite: false, side: 2 })); // prettier-ignore

// ---- shadows ----
const dark = new THREE.Scene(),
  darkCam = new THREE.Camera();
let sheetT = null,
  ground = null;
function initGround() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const I = rows(g, ['iA', 'iB', 'iC', 'iD', 'iF', 'iG'], TILES * TILES);
  g.instanceCount = 0;
  const o = new THREE.Mesh(
    g,
    mat(SHADOW_VS, SHADOW_FS, { uAt, uSunE, uSunF, tCast }, {
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      // the picture's own alpha says how a point moves (js/shade/post.js): hands off
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      blendEquation: THREE.AddEquation,
      depthWrite: false,
      transparent: true,
      side: 2,
    }),
  ); // prettier-ignore
  o.frustumCulled = o.matrixAutoUpdate = false;
  o.renderOrder = 0.4;
  scene.add(ashore(o));
  ground = { o, g, I, n: 0 };
  sheetT = new THREE.WebGLRenderTarget(TILES * (phone() ? 64 : 128), TILES * (phone() ? 64 : 128), { format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); // prettier-ignore
  tCast.value = sheetT.texture;
}
export function init() {
  if (bones) return;
  stages.push(dark); // or its program would be made in the middle of a frame, when the first animal comes
  ROWS = phone() ? 48 : 96;
  bones = new Float32Array(WIDE * 3 * 4 * ROWS);
  const t = new THREE.DataTexture(bones, WIDE * 3, ROWS, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  tBones.value = t;
  initGround();
}

// ---- a frame ----
let cam = null,
  tall = 1000; // pixels to a radian
const X = new THREE.Vector3(),
  look = new THREE.Vector3(),
  cone = new THREE.Frustum(),
  M4 = new THREE.Matrix4(),
  ball = new THREE.Sphere();
export function begin(camera) {
  cam = camera;
  uAt.value.copy(cam.position);
  used = 0;
  tall = renderer.domElement.height / ((cam.fov * Math.PI) / 180);
  cam.updateMatrixWorld();
  cone.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const c of casts.values()) {
    c.dark.n = 0;
    for (const l of c.lods) l.n = 0;
  }
  ground.n = tiles.length = 0;
  // two directions across the sun's
  const s = G.uSun.value;
  uSunE.value.set(-s.z, 0, s.x).normalize();
  uSunF.value.crossVectors(uSunE.value, s).normalize();
}
// is any of a ball in the picture?
export function seen(x, y, z, r) {
  ball.center.set(x, y, z);
  ball.radius = r;
  return cone.intersectsSphere(ball);
}
// how large an animal is on the screen, in pixels; less than 0 when only its shadow may be seen, 0 when it is out of view
export function size(K, x, y, z, scale = 1, up = 0) {
  const r = K.size * scale * 0.7;
  ball.center.set(x, y + K.height * 0.5 * scale, z);
  ball.radius = r * 1.6;
  const d = Math.max(0.3, X.subVectors(ball.center, cam.position).length()),
    p = (tall * r * 1.4) / d;
  if (cone.intersectsSphere(ball)) return p;
  if (d > 25) return 0;
  // its shadow lies on the other side of the sun: a ball round the whole of it
  const s = G.uSun.value,
    long = Math.min(20, ((up + K.height * scale) / Math.max(0.05, s.y)) * 0.5);
  return seen(x - s.x * long, y - up * 0.5, z - s.z * long, ball.radius + long) ? -p : 0;
}
// room for the bones of one more animal: [numbers, where they start, row] or null when all is taken
export const room = () => (used < ROWS ? [bones, used * WIDE * 12, used++] : null);
const LIM = [330, 70];
export function add(cast, a, row, pixels, feet) {
  const l = cast.lods[pixels < 0 ? 2 : pixels > LIM[0] * (phone() ? 2 : 1) ? 0 : pixels > LIM[1] ? 1 : 2],
    e = uAt.value,
    s = a.scale,
    K = cast.K,
    rx = a.x - e.x,
    ry = a.y - e.y,
    rz = a.z - e.z;
  // shadow
  let tile = -1;
  if (ground.n < TILES * TILES && Math.abs(pixels) > 14 && !(K.afloat && a.level !== undefined)) {
    tile = ground.n++;
    tiles.push(a.seed);
    const { a: R, wide } = ground.I,
      o = tile * wide,
      reach = K.size * s * 0.78,
      mid = K.height * 0.6 * s;
    R.set([rx, ry + mid, rz, reach], o);
    R.set([ry - (a.lift || 0), a.gx || 0, a.gz || 0, tile], o + 4);
    if (feet) {
      R.set([feet[0] * s, feet[2] * s, feet[3] * s, feet[5] * s], o + 8);
      R.set([feet[6] * s, feet[8] * s, feet[9] * s, feet[11] * s], o + 12);
      R.set([feet[1] * s, feet[4] * s, feet[7] * s, feet[10] * s], o + 16);
    } else R.set([9, 9, 9, 9], o + 16);
    R.set([(K.trunk?.[0] ?? K.size * 0.32) * s, (K.trunk?.[1] ?? K.size * 0.12) * s, K.height * s * (a.low ?? 1), a.yaw], o + 20);
    const D = cast.dark,
      { a: S } = D.I,
      q = D.n++ * D.I.wide;
    S.set([rx, ry, rz, s], q);
    S.set([row, tile, 0, 0], q + 4);
    S.set([rx, ry + mid, rz, reach], q + 8);
  }
  if (pixels > 0) {
    const { a: L, wide } = l.I,
      o = l.n++ * wide;
    L.set([rx, ry, rz, s], o);
    L.set([row, tile, a.blink || 0, a.seed || 0], o + 4);
    L.set(a.coat, o + 8);
    L.set(
      K.afloat
        ? [0, a.clear ?? 0.2, a.marks || 0, (a.level ?? -999) - e.y]
        : [a.wet || 0, a.mud || 0, a.marks || 0, a.girth || 0],
      o + 12,
    );
  }
}
const old = new THREE.Color();
let tiles = [], // whose outline is where
  drawn = [], // the same when they were last drawn
  turn = false;
export function end() {
  stat.shown = used;
  stat.tris = stat.calls = 0;
  if (used) tBones.value.needsUpdate = true;
  for (const c of casts.values()) {
    for (const l of c.lods) {
      l.o.visible = l.n > 0;
      l.g.instanceCount = l.n;
      if (!l.n) continue;
      l.I.fresh(l.n);
      stat.tris += l.n * l.tris;
      stat.calls++;
    }
    const D = c.dark;
    D.o.visible = D.n > 0;
    D.g.instanceCount = D.n;
    if (D.n) (D.I.fresh(D.n), stat.calls++);
  }
  ground.o.visible = ground.n > 0;
  ground.g.instanceCount = ground.n;
  if (!ground.n) return;
  ground.I.fresh(ground.n);
  stat.calls++;
  const sun = G.uSunCol.value;
  if (Math.max(sun.x, sun.y) < 1e-3) return;
  // a phone draws the outlines every other time, as long as the same animals have the same squares of the sheet
  const same = phone() && drawn.length === tiles.length && tiles.every((b, i) => b === drawn[i]);
  if (same && (turn = !turn)) return;
  [drawn, tiles] = [tiles, drawn];
  const t = renderer.getRenderTarget(),
    al = renderer.getClearAlpha();
  renderer.getClearColor(old);
  renderer.setRenderTarget(sheetT);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(dark, darkCam);
  renderer.setRenderTarget(t);
  renderer.setClearColor(old, al);
}
// four colours as [r, g, b] in linear light, to four numbers for the card
export const pack = (coat) =>
  coat.map((c) => {
    const [r, g, b] = c.map((q) => Math.round(Math.sqrt(Math.min(1, Math.max(0, q))) * 255));
    return r * 65536 + g * 256 + b;
  });
