// node tools/test/firstlight.mjs : the very first light, set before the eye has a place, and that of other hours, places and weathers holds
// only real numbers. One that is not a number spreads over the whole picture and leaves it black.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url),
  three = new URL('lib/three.module.min.js', root).href;
// the page's modules run without a page: three.js by its file, the graphics card and the document as things that agree to everything
registerHooks({
  resolve: (s, c, next) => (s === 'three' ? { url: three, shortCircuit: true } : next(s, c)),
  load(u, c, next) {
    if (!u.startsWith('file:') || !u.endsWith('.js')) return next(u, c);
    let source = readFileSync(new URL(u), 'utf8');
    if (u.endsWith('/js/engine.js')) {
      const line = 'export let renderer, scene, shadowScene, camera;';
      assert(source.includes(line), 'js/engine.js has changed: ' + line);
      source = source.replace(
        line,
        'export let renderer = globalThis.card, scene, shadowScene, camera = new THREE.PerspectiveCamera(60, 1.6, 1, 90000);',
      );
    }
    return { format: 'module', shortCircuit: true, source };
  },
});
const yes = () =>
  new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? undefined : yes()),
    apply: () => yes(),
    construct: () => yes(),
    set: () => true,
  });
globalThis.document = { createElement: yes, getElementById: yes, querySelector: yes, addEventListener() {}, title: '' };
globalThis.location = { search: '', hash: '', href: 'http://localhost/' };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener = () => {};
const none = () => {};
globalThis.card = {
  setRenderTarget: none,
  render: none,
  clear: none,
  compile: none,
  properties: { get: () => ({}) },
  info: { programs: [] },
};
const js = (p) => import(new URL('js/' + p, root).href);
await js('engine.js');
const E = await js('engine.js'),
  sky = await js('sky/index.js'),
  weather = await js('mod/weather.js'),
  { openRoofMap } = await js('shade/rain.js'),
  { dayOf } = await js('sky/almanac.js'),
  { O, geo, frameOf } = await js('land/frame.js');
let n = 0;
function look(what) {
  assert(Number.isFinite(sky.exposure), what + ': exposure');
  for (const [where, all] of Object.entries({ G: E.G, AIR: sky.AIR, sky: sky.sky }))
    for (const k in all) {
      const q = all[k]?.value;
      if (q == null || q.isTexture) continue;
      const numbers = [q]
        .flat()
        .flatMap((x) => (typeof x === 'number' ? x : x?.elements ? [...x.elements] : (x?.toArray?.() ?? [])));
      assert(numbers.every(Number.isFinite), `${what}: ${where}.${k} is ${numbers}`);
      n += numbers.length;
    }
}
const step = (dt) => (weather.update(dt, E.camera.position), sky.skyStep(dt));
openRoofMap();
sky.initSky(true);
sky.setHour(17.6); // as init() in js/engine.js does it, before anything has said where the eye is
look('first of all');
await sky.skyReady();
sky.setHour(18.7);
look('with the weather there');
step(0);
look('first frame');
for (const [lon, lat, up] of [
  [100.51, 13.74, 2],
  [98.49, 18.59, 2],
  [98.3, 7.9, 300],
  [104.8, 15.2, 2],
]) {
  const [e, m] = geo(lon, lat);
  [O.x, O.z] = frameOf(e, m);
  E.camera.position.set(e - O.x, up, -m - O.z);
  E.camera.updateMatrixWorld();
  for (const kind of weather.KINDS)
    for (const [day, hour] of [
      [dayOf(2026, 1, 10), 6.6],
      [dayOf(2026, 4, 5), 12.5],
      [dayOf(2026, 9, 20), 18.4],
      [dayOf(2026, 7, 14), 0.5],
    ]) {
      sky.setDay(day);
      weather.set(kind, 0);
      sky.setHour(hour);
      for (const dt of [0.016, 0, 0.1]) {
        step(dt);
        look([lon, lat, kind, hour, dt].join(' '));
      }
    }
}
// Dawn and dusk come without a step: the hour runs on by a few seconds at a time, and no light goes out from one picture to the next
{
  const lum = (c) => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
  weather.set('clear', 0);
  sky.setDay(dayOf(2026, 12, 26));
  for (const from of [5.6, 17]) {
    let was = null;
    for (let h = from; h < from + 2.4; h += 0.002) {
      sky.setHour(h);
      const G = E.G,
        now = {
          light: Math.log2((lum(G.uSunCol.value) * Math.max(G.uSun.value.y, 0.05) + lum(G.uSkyCol.value)) * sky.exposure),
          windows: G.uLitP.value,
        };
      for (const k in now)
        if (was) assert(Math.abs(now[k] - was[k]) < 0.03, `${k} jumps at ${h.toFixed(3)} h: ${was[k]} > ${now[k]}`);
      was = now;
    }
  }
}
// and under rain clouds the hour before sunset is not darker than the night
{
  const [e, m] = geo(100.53, 13.73);
  [O.x, O.z] = frameOf(e, m);
  E.camera.position.set(e - O.x, 2, -m - O.z);
  E.camera.updateMatrixWorld();
  for (const kind of ['rain', 'storm']) {
    sky.setDay(dayOf(2026, 12, 28));
    weather.set(kind, 0);
    const at = (h) => {
        sky.setHour(h);
        step(0);
        const c = E.G.uSkyCol.value;
        return (0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z) * sky.exposure;
      },
      night = at(20);
    for (let h = 17; h < 19; h += 0.05) assert(at(h) > 0.9 * night, `${kind}: darker at ${h.toFixed(2)} h than at night`);
  }
}
console.log('first light: fine,', n, 'numbers');
process.exit(0);
