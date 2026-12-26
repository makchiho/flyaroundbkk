// node tools/test/place.mjs [NAME ...] : a place set up, looked at, moved and taken down without a browser, the engine being an empty shell.
// Without a name: all places and the loader; --loader: that alone. Says what each costs and fails where one breaks.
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
export const frugal = (q) => q, shadowsDirty = () => {}, dateHere = () => {}, sunbeam = () => {}, mirrorAt = (id, p) => ((globalThis.calls.mirrorAt ??= []).push([id, p]));`;
registerHooks({
  resolve: (n, c, next) => {
    const own = c.parentURL?.includes('/js/th/');
    if (n === 'three') return { url: root + 'lib/three.module.min.js', shortCircuit: true };
    if (own && n.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true };
    if (own && n.endsWith('/trees.js')) return { url: stub(['plant', 'uproot', 'growing', 'updateTrees']), shortCircuit: true };
    if (own && n.endsWith('/people.js'))
      return { url: stub(['seat', 'crowd', 'walkway', 'remove', 'lead', 'outfitOf', 'strideOf']), shortCircuit: true };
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
  { runJobs, jobs, hooks } = await import(root + 'js/hooks.js');
const dir = new URL('../../js/th/', import.meta.url),
  all = readdirSync(dir).filter((n) => n !== 'kit' && existsSync(new URL(n + '/place.js', dir))),
  names = process.argv.slice(2).filter((n) => !n.startsWith('-')),
  faults = [],
  error = console.error;
console.error = (...a) => (faults.push(a.join(' ')), error(...a));
// stretches of the shared buffers: never two on the same spot, and all of it one piece again in the end
{
  const { Row } = await import(root + 'js/th/kit/pool.js'),
    r = new Row(1000),
    have = [];
  for (let i = 0, x = 7; i < 4000; i++) {
    x = (x * 48271) % 2147483647;
    if (x % 5 < 3) {
      const n = 1 + (x % 90),
        at = r.take(n);
      if (at < 0) continue;
      assert.ok(at + n <= 1000 && have.every(([a, m]) => at >= a + m || a >= at + n));
      have.push([at, n]);
    } else if (have.length) r.give(...have.splice(x % have.length, 1)[0]);
  }
  for (const h of have) r.give(...h);
  assert.deepEqual(r.free, [[0, 1000]]);
}
const only = process.argv.includes('--loader');
for (const name of only ? [] : names.length ? names : all) {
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
    `${name}: ${((performance.now() - t) / 1000).toFixed(1)} s, ${parts} parts, triangles ${k(far)} far, ${k(near)} with the eye in it, ${P.meshes.size} draws; ` +
      Object.entries(calls).map(([k, v]) => k + ' ' + v.length).join(', '),
  ); // prettier-ignore
  if (far > 40000) console.log('  much for the distance: 25k is the aim');
  P.end();
  assert.equal(P.meshes.size + P.pool.pages.length, 0);
}
// the loader: comes, survives a shift of the frame, goes, and comes back at once
const L = names.length ? null : await import(root + 'js/th/index.js');
if (L && !L.places.length) console.log('list.js is empty, so the loader was not tried: node tools/places.mjs');
else if (L) {
  const { O } = await import(root + 'js/land/frame.js'),
    p = L.places[0],
    turn = async (eye, n) => {
      for (let i = 0; i < n; i++) {
        L.update(0.1, eye);
        runJobs(3, eye);
        await new Promise((r) => setTimeout(r, 1));
      }
    },
    until = async (eye, f) => {
      for (let i = 0; i < 400 && !f(); i++) await turn(eye, 10);
      assert.ok(f());
    };
  L.init();
  const [x, z] = (await import(root + 'js/land/frame.js')).toScene(...(({ E, N }) => [E, N])((await import(root + 'js/th/site.js')).site(p))),
    eye = { x: x + 20, y: 9, z }; // prettier-ignore
  await until(eye, () => L.standing.get(p.id)?.idle);
  const at = [...L.standing.get(p.id).at];
  // as js/land/frame.js does it: all of the scene jumps, and the eye with it
  O.x += 80000;
  eye.x -= 80000;
  for (const f of hooks.shift) f(-80000, 0);
  await turn(eye, 20);
  assert.ok(Math.abs(L.standing.get(p.id).at[0] - (at[0] - 80000)) < 1e-6 && L.standing.get(p.id).idle, 'lost by a shift');
  await turn({ ...eye, x: eye.x + 30000 }, 5);
  await until(eye, () => L.standing.get(p.id)?.idle);
  await turn({ ...eye, x: eye.x + 30000 }, 30);
  assert.equal(L.standing.size, 0);
  console.log('loader: comes, shifts, goes, comes back');
}
console.log(faults.length ? 'BROKEN' : 'all well');
process.exit(faults.length ? 1 : 0);
