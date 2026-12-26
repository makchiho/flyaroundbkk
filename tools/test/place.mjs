// node tools/test/place.mjs [NAME ...] : a place set up, looked at, moved and taken down without a browser, the engine being an empty shell.
// Without a name: all places. Says what each costs and fails where one breaks.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url).href;
globalThis.calls = {};
const stub = (names) =>
  'data:text/javascript,' +
  encodeURIComponent(
    names.map((n) => `export const ${n} = (...a) => ((globalThis.calls.${n} ??= []).push(a), undefined);`).join('\n'),
  );
const engine = `import * as THREE from 'three';
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), Q = {}, G = {};
export const mat = (vs, fs, u, o) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, ...o });
export const frugal = (q) => q, shadowsDirty = () => {}, mirrorAt = (id, p) => ((globalThis.calls.mirrorAt ??= []).push([id, p]));`;
registerHooks({
  resolve: (n, c, next) => {
    const own = c.parentURL?.includes('/js/th/');
    if (n === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    if (own && n.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true };
    if (own && n.endsWith('/trees.js')) return { url: stub(['plant', 'uproot', 'growing', 'updateTrees']), shortCircuit: true };
    if (own && n.endsWith('/people.js')) return { url: stub(['seat', 'crowd', 'walkway', 'remove']), shortCircuit: true };
    if (own && n.endsWith('/lights.js')) return { url: stub(['addLamps', 'dropLamps', 'updateLights']), shortCircuit: true };
    if (own && n.endsWith('/solid.js')) return { url: stub(['add', 'remove']), shortCircuit: true };
    if (own && n.endsWith('/land/index.js'))
      return {
        url:
          'data:text/javascript,' +
          encodeURIComponent(
            `export const land = { at: (x, z) => 5 + Math.sin(x * .01) * 2, ready: () => true, normal: () => [0, 1, 0] };`,
          ),
        shortCircuit: true,
      };
    return next(n, c);
  },
});
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.Worker = class {
  constructor(u) {
    if (/smith/.test(u)) throw 1;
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
const { Place } = await import(root + 'js/th/kit/place.js'),
  { runJobs, jobs } = await import(root + 'js/hooks.js');
const dir = new URL('../../js/th/', import.meta.url),
  all = readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
  names = process.argv.slice(2).filter((n) => !n.startsWith('-')),
  faults = [],
  error = console.error;
console.error = (...a) => (faults.push(a.join(' ')), error(...a));
for (const name of names.length ? names : all) {
  globalThis.calls = {};
  const { place, build } = await import(root + `js/th/${name}/index.js`),
    P = new Place(place, { flat: false }),
    eye = { x: P.at[0] + 5, y: P.y0 + 2, z: P.at[1] + 25 },
    t = performance.now();
  P.begin(build);
  while (!(P.idle && !jobs.length) && performance.now() - t < 100000 && !faults.length) {
    P.update(0.016, eye, performance.now() / 1000);
    runJobs(3, eye);
    await new Promise((r) => setTimeout(r));
  }
  assert.ok(P.idle, name + ' never came to rest');
  P.moved();
  assert.ok([...P.meshes].every((m) => m.matrix.elements.every(Number.isFinite)));
  const { far, near, parts } = P.tally,
    k = (n) => (n / 1000).toFixed(1) + 'k';
  console.log(
    `${name}: ${((performance.now() - t) / 1000).toFixed(1)} s, ${parts} parts, triangles ${k(far)} far, ${k(near)} with the eye in it, ${P.meshes.size} meshes; ` +
      Object.entries(calls).map(([k, v]) => k + ' ' + v.length).join(', '),
  ); // prettier-ignore
  if (far > 40000) console.log('  much for the distance: 25k is the aim');
  P.end();
  assert.equal(P.meshes.size, 0);
}
console.log(faults.length ? 'BROKEN' : 'all well');
process.exit(faults.length ? 1 : 0);
