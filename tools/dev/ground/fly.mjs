// node tools/dev/ground/fly.mjs : js/land/show.js run in Node with the real land (th/land), without a browser: squares, triangles, draws and time a
// frame at several places. Takes minutes a place on a busy machine. F=1 P=2: from place 1 up to 2 only; NEAR=1700: as on a phone; DBG=1: squares by level.
// Loading is quicker or slower than in a browser (both workers share one thread, pictures are grey); what is drawn is the same.
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url).href;
const TREES =
  'data:text/javascript,' +
  encodeURIComponent(
    'export const U={tShotA:{value:1}};export const stand=(k,x,z,c,t)=>{const g=()=>({geometry:{instanceCount:0},visible:true});return {a:g(),b:g()}};export const fell=()=>{},initTrees=fell,thin=fell,growing=fell,updateTrees=fell,mirrorTrees=fell;',
  );
registerHooks({
  resolve: (n, f, next) =>
    n.endsWith('/trees.js') && f.parentURL.endsWith('forest.js')
      ? { url: TREES, shortCircuit: true }
      : n === 'three'
        ? { url: root + 'lib/three.module.min.js', shortCircuit: true }
        : next(n, f),
});
const nothing = () =>
  new Proxy(function () {}, {
    get: (_, k) =>
      k === Symbol.toPrimitive ? () => 1 : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : nothing(),
    set: () => true,
    apply: () => nothing(),
  });
const page = {
  baseURI: root,
  createElement: nothing,
  querySelector: nothing,
  getElementById: nothing,
  addEventListener() {},
  body: nothing(),
};
page.documentElement = nothing();
Object.assign(globalThis, {
  window: globalThis,
  document: page,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {},
});
Object.assign(globalThis, { location: { search: '', href: root, hash: '' }, innerWidth: 1600, innerHeight: 900 });
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    this.width = w;
    this.height = h;
  }
  getContext() {
    return { drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(100) }) };
  }
};
globalThis.fetch = async (u) => {
  const p = new URL(String(u).split('?')[0], root).pathname;
  try {
    return new Response(await readFile(p), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
globalThis.onmessage = null;
let hand = 0;
const open_ = new Map(); // question -> [worker, done]
globalThis.postMessage = (m) => {
  const [w, done] = open_.get(m.id);
  open_.delete(m.id);
  w.onmessage({ data: m });
  done();
};
globalThis.Worker = class {
  constructor() {
    const me = this,
      n = hand++;
    this.q = (async () => {
      await import(root + 'js/land/worker.js?' + n);
      me.f = globalThis.onmessage;
    })();
  }
  postMessage(d) {
    this.q = this.q.then(
      () =>
        new Promise((r) => {
          open_.set(d.id, [this, r]);
          this.f({ data: d });
        }),
    );
  }
  terminate() {}
};
const THREE = await import('three'),
  E = await import(root + 'js/engine.js');
const { O } = await import(root + 'js/land/frame.js');
const show = await import(root + 'js/land/show.js');
const { land } = await import(root + 'js/land/index.js');
const { sight } = await import(root + 'js/land/quadtree.js');
const { levels: lv } = await import(root + 'js/land/index.js'),
  { layers: cv } = await import(root + 'js/land/cover.js');
const near = +(process.env.NEAR || 2500);
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 9e4),
  scene = new THREE.Scene();
const mat = (vs, fs, u, o) => new THREE.ShaderMaterial({ vertexShader: 'x', fragmentShader: 'x', uniforms: { ...u }, ...o });
const init = show.init({
  E: {
    ...E,
    pass() {},
    kill() {},
    shadowsDirty() {},
    Q: { ...E.Q, near },
    mat,
    scene,
    shadowScene: new THREE.Scene(),
    renderer: Object.assign(Object.create({}), {
      getContext: () => nothing(),
      initTexture() {},
      state: { activeTexture() {}, bindTexture() {} },
      properties: { get: () => ({}) },
      domElement: { height: 900 },
    }),
    camera: cam,
  },
  G: E.G,
});
await init;
for (const [name, e, n, up, yaw, pit] of [
  ['patong', -243034, -646597, 1.7, -60, -6],
  ['paddy', -166276, 566295, 1.7, -110, -6],
  ['suthep 3 km', -176564, 560029, 1500, 90, -10],
  ['karst', -194934, -598067, 1.7, 0, 5],
  ['Mae Hia 60 m', -170771, 550954, 60, -105, 0],
  ['sea 300 m', -235000, -619000, 300, 120, -8],
].slice(+(process.env.F || 0), +(process.env.P || 9))) {
  O.x = Math.round(e / 1000) * 1000;
  O.z = -Math.round(n / 1000) * 1000;
  cam.position.set(e - O.x, 330, -n - O.z);
  const t0 = performance.now();
  let frames = 0,
    sf = 0,
    worstF = 0;
  do {
    const t = performance.now();
    show.follow(cam.position);
    const d = performance.now() - t;
    sf += d;
    worstF = Math.max(worstF, d);
    frames++;
    await new Promise((r) => setTimeout(r, 4));
  } while (
    (lv.some((w) => w.reach < w.n * w.step * 0.4) || cv.some((w) => w.reach < w.n * w.step * 0.4)) &&
    performance.now() - t0 < 280000
  );
  const h = Math.max(land.at(cam.position.x, cam.position.z), land.water(cam.position.x, cam.position.z) ?? -99);
  cam.position.y = h + up;
  cam.rotation.set((pit * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ');
  cam.updateMatrixWorld();
  for (let i = 0; i < 260; i++) {
    show.follow(cam.position);
    await new Promise((r) => setTimeout(r, 1));
  }
  let ms = 0,
    w = 0;
  const cpu = process.cpuUsage();
  for (let i = 0; i < 40; i++) {
    show.draw({ camera: cam });
    ms += show.stat.ms;
    w = Math.max(w, show.stat.ms);
  }
  const used = process.cpuUsage(cpu),
    cpuMs = (used.user + used.system) / 40e3;
  if (process.env.DBG) {
    const { select } = await import(root + 'js/land/quadtree.js');
    const pv2 = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const c = {};
    select(cam.position, up, 2.9, sight(pv2), (x, z, S, l, lo, hi, wet, flat) => {
      const d = Math.max(
        1,
        Math.hypot(
          Math.max(x - cam.position.x, 0, cam.position.x - x - S),
          Math.max(z - S - cam.position.z, 0, cam.position.z - z),
        ),
      );
      const k = l + (flat ? ' flat' : ' full');
      c[k] ??= [0, 0];
      c[k][0]++;
      c[k][1] += (hi - lo) / d;
    });
    for (const k of Object.keys(c).sort()) console.log(k, c[k][0], (c[k][1] / c[k][0]).toFixed(4));
  }
  const s = show.stat,
    calls = scene.children.filter((o) => o.visible && (o.geometry.instanceCount ?? 1) > 0).length;
  console.log(
    name.padEnd(14),
    'ground',
    h.toFixed(0),
    'squares',
    s.squares,
    'wet',
    s.wet,
    'land tris',
    (s.tris / 1e3) | 0,
    'k plants',
    (s.plants / 1e3) | 0,
    'k crowns',
    (s.crowns / 1e3) | 0,
    'k trees',
    s.trees,
    'draw ms',
    (ms / 40).toFixed(1),
    'cpu',
    cpuMs.toFixed(1),
    'calls',
    calls,
    '| filled in',
    ((performance.now() - t0) / 1000).toFixed(0),
    's, follow ms',
    (sf / frames).toFixed(1),
    'worst',
    worstF.toFixed(0),
  );
}
process.exit(0);
