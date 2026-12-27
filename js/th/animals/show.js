// Draws whatever animals it is given each frame: bodies in three levels of detail, all bones in one picture, soft shadows on the ground.
//   show.want(kind)                    asks for the model of a kind; answers its cast once it is there, null until then
//   show.begin(camera); show.add(cast, a) ...; show.end()
// a: { x, y, z (scene, the ground between the feet), scale, rig (solved into show.row(a)), coat: [4 numbers], blink, seed, wet, mud, marks, girth }; those that swim: { level: height of the water's surface, clear: how fast it swallows what is in it }
import * as THREE from 'three';
import { G, Q, mat, scene, renderer } from '../../engine.js';
import { moving, ashore } from '../../traffic/moving.js';
import { rigOf } from './rig.js';
import { KINDS } from './kinds/index.js';
import { body, CAST_VS, CAST_FS, SHADOW_VS, SHADOW_FS, WIDE, TILES } from './shade.js';
const phone = () => Q.near < 2000;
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
let worker = null;
export const local = { grow: null }; // tests may grow on the page itself
export function want(id) {
  const c = casts.get(id);
  if (c) return c;
  if (asked.has(id)) return null;
  asked.add(id);
  worker ??= new Worker(new URL('js/th/animals/worker.js', document.baseURI), { type: 'module' });
  worker.onmessage = ({ data }) => casts.set(data.id, new Cast(KINDS[data.id], data.A));
  worker.onerror = (e) => console.error('animals: worker', e.message);
  const t = performance.now();
  worker.postMessage(id);
  stat.grown[id] = t;
  return null;
}
const FULL = { nor: [4, true], col: [4, true], ski: [4, true], bon: [4, false], wei: [4, true], aux: [2, false], flo: [4, true] };
const INST = ['iA', 'iB', 'iC', 'iD'];
function sheet(M, few, room) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', M.position ?? (M.position = new THREE.BufferAttribute(M.pos, 3)));
  for (const [k, [n, unit]] of Object.entries(FULL))
    if (!few || few.includes(k)) g.setAttribute(k, (M['a_' + k] ??= new THREE.BufferAttribute(M[k], n, unit)));
  g.setIndex((M.index ??= new THREE.BufferAttribute(M.ind, 1)));
  const I = {};
  for (const k of room) {
    I[k] = new THREE.InstancedBufferAttribute(new Float32Array(4 * ROWS), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, I[k]);
  }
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
      return { o, g, I, n: 0, tris: M.ind.length / 3 };
    });
    // what is drawn for the shadow: the coarse body
    const [g, I] = sheet(A.levels[2], ['bon', 'wei', 'nor'], [...INST, 'iE']);
    this.dark = { o: new THREE.Mesh(g, castM()), g, I, n: 0 };
    this.dark.o.frustumCulled = false;
    dark.add(this.dark.o);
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
  const I = {};
  for (const k of ['iA', 'iB', 'iC', 'iD', 'iF', 'iG']) g.setAttribute(k, (I[k] = new THREE.InstancedBufferAttribute(new Float32Array(4 * TILES * TILES), 4).setUsage(THREE.DynamicDrawUsage))); // prettier-ignore
  g.instanceCount = 0;
  const o = new THREE.Mesh(
    g,
    mat(SHADOW_VS, SHADOW_FS, { uAt, uSunE, uSunF, tCast }, {
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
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
  ground.n = 0;
  // two directions across the sun's
  const s = G.uSun.value;
  uSunE.value.set(-s.z, 0, s.x).normalize();
  uSunF.value.crossVectors(uSunE.value, s).normalize();
}
// how large an animal is on the screen, in pixels, or 0 when it is out of view (its shadow may still be seen)
export function size(K, x, y, z, scale = 1) {
  const r = K.size * scale * 0.7;
  ball.center.set(x, y + K.height * 0.5 * scale, z);
  ball.radius = r * 1.6;
  const d = Math.max(0.3, X.subVectors(ball.center, cam.position).length()),
    p = (tall * r * 1.4) / d;
  return cone.intersectsSphere(ball) ? p : d < 25 ? -p : 0;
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
    const o = tile * 4,
      I = ground.I,
      reach = K.size * s * 0.78,
      mid = K.height * 0.6 * s;
    I.iA.array.set([rx, ry + mid, rz, reach], o);
    I.iB.array.set([ry - (a.lift || 0), a.gx || 0, a.gz || 0, tile], o);
    if (feet) {
      I.iC.array.set([feet[0] * s, feet[2] * s, feet[3] * s, feet[5] * s], o);
      I.iD.array.set([feet[6] * s, feet[8] * s, feet[9] * s, feet[11] * s], o);
      I.iF.array.set([feet[1] * s, feet[4] * s, feet[7] * s, feet[10] * s], o);
    } else I.iF.array.set([9, 9, 9, 9], o);
    I.iG.array.set(
      [(K.trunk?.[0] ?? K.size * 0.32) * s, (K.trunk?.[1] ?? K.size * 0.12) * s, K.height * s * (a.low ?? 1), a.yaw],
      o,
    );
    const D = cast.dark,
      q = D.n++ * 4;
    D.I.iA.array.set([rx, ry, rz, s], q);
    D.I.iB.array.set([row, tile, 0, 0], q);
    D.I.iE.array.set([rx, ry + mid, rz, reach], q);
  }
  if (pixels > 0) {
    const o = l.n++ * 4,
      I = l.I;
    I.iA.array.set([rx, ry, rz, s], o);
    I.iB.array.set([row, tile, a.blink || 0, a.seed || 0], o);
    I.iC.array.set(a.coat, o);
    I.iD.array.set(
      K.afloat
        ? [0, a.clear ?? 0.2, a.marks || 0, (a.level ?? -999) - e.y]
        : [a.wet || 0, a.mud || 0, a.marks || 0, a.girth || 0],
      o,
    );
  }
}
const fresh = (I, n) => {
  for (const k in I) {
    I[k].clearUpdateRanges();
    I[k].addUpdateRange(0, n * 4);
    I[k].needsUpdate = true;
  }
};
const old = new THREE.Color();
export function end() {
  stat.shown = used;
  stat.tris = stat.calls = 0;
  if (used) tBones.value.needsUpdate = true;
  for (const c of casts.values()) {
    for (const l of c.lods) {
      l.o.visible = l.n > 0;
      l.g.instanceCount = l.n;
      if (!l.n) continue;
      fresh(l.I, l.n);
      stat.tris += l.n * l.tris;
      stat.calls++;
    }
    const D = c.dark;
    D.o.visible = D.n > 0;
    D.g.instanceCount = D.n;
    if (D.n) (fresh(D.I, D.n), stat.calls++);
  }
  ground.o.visible = ground.n > 0;
  ground.g.instanceCount = ground.n;
  if (!ground.n) return;
  fresh(ground.I, ground.n);
  stat.calls++;
  const sun = G.uSunCol.value;
  if (Math.max(sun.x, sun.y) < 1e-3) return;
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
