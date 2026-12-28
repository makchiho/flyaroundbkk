// runs js/th/transit/index.js in Node with a stand-in for the engine and for the worker
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
export const root = new URL('../../../', import.meta.url).href;
const T = root + 'lib/three.module.min.js';
const engine = `import * as THREE from '${T}';
const v = (x) => ({ value: x });
export const G = { uTime: v(0), uNight: v(0), uWake: v(Array.from({ length: 8 }, () => new THREE.Vector4())) };
export const Q = { near: 3000 };
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
export const WL = -1.6, GX = 0, GY = 0, S = 1024, cells = new Map(), renderer = { domElement: { height: 1080 } };
export const stat = {};
export const shadowsDirty = () => {};
export const mat = (vs, fs, u, o) => Object.assign(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...G, ...u } }), { given: u });
`;
// whatever else the engine has, as things that do nothing
const have = new Set(
  [...engine.matchAll(/export const (.*?);/g)].flatMap((m) => [...m[1].matchAll(/(?:^|, )(\w+) = /g)].map((q) => q[1])),
);
const real = await readFile(new URL('js/engine.js', root), 'utf8');
const names = new Set();
for (const m of real.matchAll(/^export (?:async )?(?:const|let|function) (\w+)/gm)) names.add(m[1]);
for (const m of real.matchAll(/^export let ([^=;]+);/gm)) m[1].split(',').forEach((n) => names.add(n.trim()));
for (const m of real.matchAll(/^export \{([^}]+)\}/gm)) m[1].split(',').forEach((n) => names.add(n.trim().split(' as ').at(-1)));
const rest =
  [...names]
    .filter((n) => n && !have.has(n) && n !== 'ride' && n !== 'aboard')
    .map((n) => `export const ${n} = () => ({});`)
    .join('\n') + '\nexport const ride = { on: false, matrix: new THREE.Matrix4() };';
registerHooks({
  resolve: (n, c, next) =>
    n === 'three'
      ? { url: T, shortCircuit: true }
      : /(^|\/)engine\.js$/.test(n)
        ? { url: 'data:text/javascript,' + encodeURIComponent(engine + rest), shortCircuit: true }
        : next(n, c),
});
globalThis.fetch = async (u) => {
  const b = await readFile(new URL(u, root)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
globalThis.matchMedia = () => ({ matches: false });
globalThis.devicePixelRatio = 1;
globalThis.location = { search: '', href: root, hostname: 'localhost' };
const ctx = new Proxy(
  {},
  {
    get: (t, k) => (k === 'measureText' ? (s) => ({ width: s.length * 20 }) : k in t ? t[k] : () => ({ addColorStop() {} })),
    set: (t, k, x) => ((t[k] = x), true),
  },
);
globalThis.document = {
  baseURI: root,
  body: { append() {} },
  createElement: () => ({ getContext: () => ctx, style: {} }),
  fonts: { load: async () => [], ready: Promise.resolve() },
  hidden: false,
  addEventListener() {},
};
// the worker's module in this very thread, one message after the other
let inner = null,
  made = null;
globalThis.Worker = class {
  terminate() {}
  constructor(url) {
    if (!/transit/.test(String(url))) return;
    made = this;
    this.ready = import(String(url)).then(() => (inner = globalThis.onmessage));
  }
  async postMessage(m) {
    if (!this.ready) return;
    await this.ready;
    inner({ data: structuredClone(m) });
  }
};
globalThis.onmessage = null;
globalThis.postMessage = (m) => setTimeout(() => made.onmessage({ data: m }), 0);
