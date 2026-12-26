// The whole sound of the page without a browser: js/mod/sound.js in Node, with stand-ins for the picture and a player who can be put
// anywhere. Needs the package node-web-audio-api in the folder named by NWA (npm i node-web-audio-api).
//   NWA=/some/folder node tools/sound/bench.mjs OUT.wav "js" ["js" ...]
// The pieces run one after the other with these names: sound, desk, game (its mode, me, body, ride, tell), city (what the stand-ins say:
// kind(x, z), high(x, z), water(x, z), hour, weather, cars, boats, trains, roads, trees), wait(seconds), mark(text), cam(x, y, z, yaw),
// ground(trees, class of a road, metres to it).
import { registerHooks } from 'node:module';
import { Worker as Thread } from 'node:worker_threads';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { loudness, peak } from '../../js/sound/dsp.js';
import { wav } from './wav.mjs';
const root = pathToFileURL(path.resolve(fileURLToPath(import.meta.url), '../../..') + '/').href;
const city = (globalThis.city = {
  kind: () => 6, high: () => 5, water: () => null, hour: 12, cars: [], boats: [], trains: [], roads: [], trees: [], ears: {},
  weather: { now: { rain: 0, wet: 0, cover: 0.2 }, onStrike: [] },
  camera: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2, 0, 1],
}); // prettier-ignore
const STAND = {
  'js/engine.js': `export const S = 1250, Q = { near: +(process.env.NEAR || 3000) }, cells = new Map(), camera = { get matrixWorld() { return { elements: city.camera } } }; export { hours as hour }; let hours = 12; Object.defineProperty(globalThis, 'x', { value: 0, configurable: true }); setInterval(() => (hours = city.hour), 50);`,
  'js/props.js': 'export const roads = function* (D) { yield* D.roads; }, roadPoint = (cell, r, i) => [r.x[i], r.y[i]];',
  'js/traffic.js': 'export const sim = { get cars() { return city.cars } }, river = { get boats() { return city.boats } };',
  'js/mods.js': 'export const mods = { get weather() { return city.weather }, rail: { trains: () => city.trains }, bird: { flying: () => false } };',
  'js/play/index.js': 'const ears = {}; export const play = { mode: "foot", me: { x: 0, y: 5, z: 0 }, body: { mode: "foot", speed: 0, kind: "asphalt", y: 5, water: null, breath: 1 }, ride: null, on: (e, f) => (ears[e] ??= []).push(f), tell: (e, ...a) => (ears[e] || []).forEach((f) => f(...a)) };',
  'js/land/index.js': 'export const KIND = { none: 0, forest: 1, shrub: 2, grass: 3, crop: 4, paddy: 5, town: 6, bare: 7, sand: 8, water: 9, marsh: 10, mangrove: 11, orchard: 12, rock: 13 }; export const land = { on: true, at: (x, z) => city.high(x, z), kind: (x, z) => city.kind(x, z), water: (x, z) => city.water(x, z) };',
  'js/play/solid.js': 'export const ray = (...a) => (city.ray ? city.ray(...a) : 1), ground = () => ({});',
}; // prettier-ignore
registerHooks({
  load(url, context, next) {
    const s = url.startsWith(root) && STAND[url.slice(root.length)];
    return s ? { format: 'module', source: s, shortCircuit: true } : next(url, context);
  },
});
// ---- what a browser has ----
const A = await import(pathToFileURL(path.resolve(process.env.NWA, 'node_modules/node-web-audio-api/index.js')).href);
Object.assign(globalThis, A);
class Silent extends A.AudioContext {
  constructor(o) {
    super({ ...o, latencyHint: 'playback', sampleRate: 48000, sinkId: { type: 'none' } });
    const add = this.audioWorklet.addModule.bind(this.audioWorklet);
    this.audioWorklet.addModule = (u) => add(fileURLToPath(u));
  }
}
globalThis.window = { AudioContext: Silent };
globalThis.document = { baseURI: root, hidden: false, addEventListener() {} };
globalThis.Worker = class {
  constructor(url) {
    this.t = new Thread(
      `const { parentPort } = require('node:worker_threads'); globalThis.onmessage = null; globalThis.postMessage = (m, t) => parentPort.postMessage(m, t); const q = []; parentPort.on('message', (data) => (globalThis.onmessage ? globalThis.onmessage({ data }) : q.push(data))); import(${JSON.stringify(url.href)}).then(() => q.forEach((data) => globalThis.onmessage({ data })));`,
      { eval: true },
    );
    this.t.on('message', (data) => this.onmessage?.({ data }));
    this.t.on('error', (e) => console.error('WORKER', e));
  }
  postMessage(m, t) {
    this.t.postMessage(m, t);
  }
};
// ---- the run ----
const sound = await import(root + 'js/mod/sound.js'),
  desk = await import(root + 'js/sound/mixer.js'),
  { play: game } = await import(root + 'js/play/index.js'),
  [out, ...pieces] = process.argv.slice(2);
sound.init();
await new Promise((r) => setTimeout(r, 300));
const eye = { x: 0, y: 7, z: 0 };
let last = performance.now(),
  busy = 0,
  worst = 0,
  frames = 0;
if (!(await sound.on())) throw Error('no sound');
const { ctx } = desk,
  tape = ctx.createScriptProcessor(4096, 2, 2),
  L = [],
  R = [],
  mute = ctx.createGain();
mute.gain.value = 0;
desk.an.connect(tape);
tape.connect(mute).connect(ctx.destination);
tape.onaudioprocess = ({ inputBuffer: b }) => (L.push(b.getChannelData(0).slice()), R.push(b.getChannelData(1).slice()));
let from = 0;
const T0 = ctx.currentTime,
  timer = setInterval(() => {
    const t = performance.now(),
      dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    sound.update(dt, eye);
    const ms = performance.now() - t;
    busy += ms;
    if (ms > 40) console.log('  slow frame', ms.toFixed(0), 'ms at', (ctx.currentTime - T0).toFixed(1));
    worst = Math.max(worst, ms);
    frames++;
  }, 16),
  wait = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  // since the last mark: how loud it was, and what of the place was heard
  mark = (text) => {
    const cut = (a) => { const o = new Float32Array(Math.max(0, a.length - from) * 4096); a.slice(from).forEach((q, i) => o.set(q, i * 4096)); return o; }, // prettier-ignore
      c = [cut(L), cut(R)];
    from = L.length;
    console.log((ctx.currentTime - T0).toFixed(1).padStart(6), text, loudness(c, 48000).toFixed(1), 'LUFS', peak(...c).toFixed(2), JSON.stringify(desk.count), Object.entries(sound.probe.level).filter((q) => q[1] > 0.03).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')); // prettier-ignore
  },
  cam = (x, y, z, yaw = 0) => {
    Object.assign(eye, { x, y, z });
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    city.camera = [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, x, y, z, 1];
  };
// so many trees round about, and a street of class c so many metres away
const { hooks } = await import(root + 'js/hooks.js'),
  { cells } = await import(root + 'js/engine.js'),
  ground = (trees = 0, c = 3, away = 0) => {
    const cell = { key: 'a', mid: { x: 0, z: 0 } },
      t = Array.from({ length: trees * 4 }, () => (Math.random() * 65535) | 0),
      xs = Array.from({ length: 60 }, (_, i) => i * 20 - 600);
    cells.set('a', cell);
    for (const f of hooks.cell) f(cell, { t: trees ? t : null, roads: away ? [{ c, x: xs, y: xs.map(() => away) }] : [] });
  };
Object.assign(globalThis, { sound, desk, game, wait, mark, cam, ground });
for (const p of pieces) await (0, eval)(`(async () => {${p}})()`);
clearInterval(timer);
const flat = (a) => {
    const o = new Float32Array(a.length * 4096);
    a.forEach((q, i) => o.set(q, i * 4096));
    return o;
  },
  ch = [flat(L), flat(R)];
wav(out, ch, 48000);
console.log(
  `${(ch[0].length / 48000).toFixed(1)} s, ${loudness(ch, 48000).toFixed(1)} LUFS, peak ${peak(...ch).toFixed(2)}; page: ${(busy / frames).toFixed(2)} ms a frame, worst ${worst.toFixed(1)}`,
);
process.exit(0);
