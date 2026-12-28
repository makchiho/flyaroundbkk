// An empty shell in the place of the engine and of the page, for tests that set up places in Node: import it before anything of js/th.
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href;
globalThis.calls = {};
const stub = (names) =>
  'data:text/javascript,' +
  encodeURIComponent(
    names.map((n) => `export const ${n} = (...a) => ((globalThis.calls.${n} ??= []).push(a), undefined);`).join('\n'),
  );
const engine = `import * as THREE from 'three';
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), Q = {}, G = {};
export let hour = 12;
globalThis.settings = Q; globalThis.setHour = (h) => { hour = h; };
export const mat = (vs, fs, u, o) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, ...o });
export const frugal = (q) => q, shadowsDirty = () => {}, dateHere = () => {}, sunbeam = () => {}, mirrorAt = (id, p) => ((globalThis.calls.mirrorAt ??= []).push([id, p]));`;
registerHooks({
  resolve: (n, c, next) => {
    const own = c.parentURL?.includes('/js/th/');
    if (n === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    if (own && n.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true };
    if (own && n.endsWith('/trees.js')) return { url: stub(['plant', 'uproot', 'growing', 'updateTrees']), shortCircuit: true };
    if (own && n.endsWith('/people.js'))
      return { url: stub(['seat', 'crowd', 'walkway', 'file', 'leave', 'remove', 'lead', 'outfitOf', 'strideOf']), shortCircuit: true };
    if (own && n.endsWith('/lights.js')) return { url: stub(['addLamps', 'dropLamps', 'updateLights']), shortCircuit: true };
    if (own && n.endsWith('/solid.js')) return { url: stub(['add', 'remove']), shortCircuit: true };
    if (own && n.endsWith('/land/index.js'))
      return {
        url:
          'data:text/javascript,' +
          encodeURIComponent(
            // world: how high the land is, and what is known of it, for the test of the loader
            `const w = (globalThis.world = { fine: true, known: true, rise: 0, wave: 2 });
            export const land = { at: (x, z) => 5 + w.rise + Math.sin(x * .01) * w.wave, ready: () => w.fine, normal: () => [0, 1, 0] };
            export const C = { E: 0, N: 0 }, levels = [{ get reach() { return w.known ? 1e9 : 0; } }];`,
          ),
        shortCircuit: true,
      };
    return next(n, c);
  },
  // an import() inside a place is told to globalThis.lazy, which may answer with another file
  load(url, c, next) {
    const r = next(url, c);
    if (!url.includes('/js/th/') || !r.source) return r;
    const s = r.source.toString();
    return s.includes('import(') ? { ...r, source: s.replace(/\bimport\((['"])(.+?)\1\)/g, 'import(globalThis.lazy?.(import.meta.url, $1$2$1) ?? $1$2$1)') } : r; // prettier-ignore
  },
});
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.Worker = class {
  terminate() {}
  constructor(u) {
    if (/smith|th\/karst-worker/.test(u)) throw 1; // the page does that work itself then
  }
  postMessage() {}
};
globalThis.document = {
  createElement: () => ({
    getContext: () =>
      new Proxy(
        {},
        { get: (t, k) => t[k] ?? (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => ((t[k] = v), true) },
      ),
  }),
};
