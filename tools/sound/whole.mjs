// The sound in the whole game without a browser: the real page of tools/test/dummy (city, land, weather, traffic, timetable) with a real
// sound engine under it. Needs 1.5 GB and some minutes.
//   NWA=/some/folder node tools/sound/whole.mjs OUT.wav [hour] "lon,lat,height" ["lon,lat,height" ...]     fifteen seconds at each place
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import '../test/dummy/files.mjs';
import { open, said } from '../test/dummy/page.mjs';
import { loudness, peak } from '../../js/sound/dsp.js';
import { wav } from './wav.mjs';
const A = await import(pathToFileURL(path.resolve(process.env.NWA, 'node_modules/node-web-audio-api/index.js')).href),
  root = fileURLToPath(new URL('../../', import.meta.url)),
  [out, hour, ...at] = process.argv.slice(2);
Object.assign(globalThis, A);
class Silent extends A.AudioContext {
  constructor(o) {
    super({ ...o, latencyHint: 'playback', sampleRate: 48000, sinkId: { type: 'none' } });
    const add = this.audioWorklet.addModule.bind(this.audioWorklet);
    this.audioWorklet.addModule = (u) => add(path.join(root, String(u).slice(String(u).indexOf('js/sound/'))));
  }
}
const t0 = Date.now(),
  B = await open(`?still&n=2&lite&at=${at[0].split(',').slice(0, 2)},300,60,22,8`),
  { E, C, Tr } = B;
window.AudioContext = Silent;
console.log(`page ready after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const sound = await import('../../js/mod/sound.js'),
  desk = await import('../../js/sound/mixer.js'),
  { toScene, geo } = await import('../../js/land/frame.js'),
  { land } = await import('../../js/land/index.js'),
  { setHour } = await import('../../js/engine.js'),
  { updateMods } = await import('../../js/mods.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!(await sound.on())) throw Error('no sound: ' + sound.failed);
const tape = desk.ctx.createScriptProcessor(4096, 2, 2),
  mute = desk.ctx.createGain(),
  L = [],
  R = [];
mute.gain.value = 0;
desk.an.connect(tape);
tape.connect(mute).connect(desk.ctx.destination);
tape.onaudioprocess = ({ inputBuffer: b }) => (L.push(b.getChannelData(0).slice()), R.push(b.getChannelData(1).slice()));
const flat = (a) => Float32Array.from({ length: a.length * 4096 }, (_, i) => a[i >> 12][i & 4095]);
for (const q of at) {
  const [lon, lat, h] = q.split(',').map(Number),
    [x, z] = toScene(...geo(lon, lat));
  let ms = 0,
    n = 0,
    worst = 0;
  const from = L.length;
  setHour(+hour);
  for (const until = Date.now() + 15000; Date.now() < until; n++) {
    E.camera.position.set(x, land.at(x, z) + h, z);
    E.camera.updateMatrixWorld();
    E.stream(E.camera.position, C.t);
    Tr.update(0.05, E.camera.position); // the traffic moves
    const a = performance.now();
    updateMods(0.05, E.camera.position); // the sound is one of these
    const b = performance.now() - a;
    ms += b;
    worst = Math.max(worst, b);
    await wait(30);
  }
  const ch = [flat(L.slice(from)), flat(R.slice(from))],
    { world, level, calls } = sound.probe;
  console.log(`${q}: ${loudness(ch, 48000).toFixed(1)} LUFS, peak ${peak(...ch).toFixed(2)}, ${(ms / n).toFixed(2)} ms a frame for all parts of the page, worst ${worst.toFixed(0)}; ${JSON.stringify(desk.count)}`); // prettier-ignore
  console.log('  ', JSON.stringify({ room: world?.room, region: world?.region, hour: world?.hour, town: +world?.town?.toFixed(2), road: +world?.road?.toFixed(2), trees: +world?.trees?.toFixed(2), near: world?.near })); // prettier-ignore
  console.log('  ', Object.entries(level).filter((e) => e[1] > 0.03).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '), '| calls', JSON.stringify(calls).slice(0, 260)); // prettier-ignore
}
wav(out, [flat(L), flat(R)], 48000);
const bad = said.filter((q) => q[0] === 'error' || /sound/i.test(q.join(' ')));
console.log(bad.length ? bad.slice(0, 8).map((q) => q.join(' ').slice(0, 300)).join('\n') : 'nothing complained'); // prettier-ignore
process.exit(0);
