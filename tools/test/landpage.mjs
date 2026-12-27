// node tools/test/landpage.mjs : js/land/show.js set up without a browser, as on a laptop and as on a phone, and whether every uniform its
// shaders use is handed to them (WebGL would say nothing and take it for 0)
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href;
registerHooks({
  resolve: (name, from, next) =>
    name === 'three' ? { url: root + 'lib/three.module.min.js', shortCircuit: true } : next(name, from),
});
// stands for the document, the graphics card and everything else that is only called, never read
const nothing = () =>
  new Proxy(function () {}, {
    get: (_, k) =>
      k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : nothing(),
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
const matchMedia = () => ({ matches: false, addEventListener() {} });
Object.assign(globalThis, { window: globalThis, document: page, matchMedia, addEventListener() {} });
Object.assign(globalThis, { location: { search: '', href: root, hash: '' }, innerWidth: 800, innerHeight: 600 });
globalThis.createImageBitmap = async () => ({ close() {} });
globalThis.fetch = async () => new Response(new Blob([new Uint8Array(4)]), { status: 200 });
globalThis.Worker = class {
  postMessage() {}
  terminate() {}
};
const THREE = await import('three'),
  E = await import('../../js/engine.js');
let shaders = 0;
function mat(vertexShader, fragmentShader, u = {}, o = {}) {
  const uniforms = { ...E.G, ...u },
    code = (vertexShader + fragmentShader).replace(/\/\/.*$/gm, '');
  for (const [, names] of code.matchAll(/uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?\w+\s+([^;]+);/g))
    for (const n of names.split(',').map((n) => n.trim().replace(/\[.*/, ''))) {
      const used = code.split(new RegExp(`\\b${n}\\b`)).length > 2;
      assert(!used || n in uniforms || /Matrix$|^cameraPosition$/.test(n), `nobody sets ${n}`);
    }
  shaders++;
  return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o });
}
for (const near of [2500, 1700]) {
  const show = await import('../../js/land/show.js?' + near), // a fresh one each time
    scene = new THREE.Scene(),
    shadowScene = new THREE.Scene();
  await show.init({
    E: { ...E, Q: { ...E.Q, near }, mat, scene, shadowScene, renderer: nothing(), camera: new THREE.PerspectiveCamera() },
    G: E.G,
  });
  (await import('../../js/land/patch.js')).atOnce(); // the fine sheet of rock, else only near the places that have one
  assert(scene.children.length > 6 && shadowScene.children.length === 3);
}
console.log('landpage ok:', shaders, 'shaders');
process.exit(0);
