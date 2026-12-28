// Whether a change in js/traffic.js, fleet.js, river.js or the simulation has altered anything that is drawn, and what a picture costs, without a browser:
//   [CO=checkout] node --expose-gc --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/same-pictures.mjs [seconds 20] [seed 7] [wheel]
// Siam from the pavement, sixty pictures a second, chance and clock taken from a seed; trains on a made-up line, the river of the map. `sum` is made of
// every number that goes to the card in every picture (vehicles, lamps, trains, boats, wakes) and of how many of them count: the same before and
// after a change means the same pictures. wheel: along Rama I at 50 km/h. Then KB a picture, and which functions make them. Run each checkout in its own directory.
const now = performance.now.bind(performance);
let ms = 1.8e12;
Date.now = performance.now = () => ms;
const secs = +(process.argv[2] || 20);
let S = +(process.argv[3] || 7);
Math.random = () => (S = (S * 16807) % 2147483647) / 2147483647;
const ROOT = process.env.CO ? 'file://' + process.env.CO + '/' : new URL('../../..', import.meta.url).href,
  D = ROOT + 'js/',
  wheel = process.argv.includes('wheel');
const city = await import('../../test/city.mjs'),
  disk = globalThis.fetch;
globalThis.fetch = (u) => disk(/^(data|th)\//.test(u) ? 'http://x/' + u : u); // the measured ground of Siam, asked for as the page does
await import('./game.mjs');
const E = await import(D + 'engine.js'),
  { hooks, runJobs } = await import(D + 'hooks.js'),
  F = await import(D + 'traffic/fleet.js'),
  L = await import(D + 'traffic/lights.js'),
  H = await import(D + 'traffic/hero.js'),
  Tr = await import(D + 'traffic.js');
E.renderer.getDrawingBufferSize = (v) => v.set(800, 600);
Tr.init();
await H.heroReady;
await H.hero.init({ still: false }); // the measured ground: cars are parked along its kerbs, and ride over its humps
Tr.setRails(
  [0, 40].map((o) => ({ x: Array.from({ length: 60 }, (_, i) => i * 50 - 1000), y: Array(60).fill(o), h: Array(60).fill(13) })),
);
for (const id of ['5_5', '5_6', '4_5', '4_6'])
  for (const [c, d] of await city.tile(id)) {
    const cell = { ...c, key: c.cx + '_' + c.cy, cars: d.cars || [], mid: { x: 0, z: 0 } };
    [cell.mid.x, cell.mid.z] = [(c.cx + 0.5) * E.S + E.GX, -((c.cy + 0.5) * E.S + E.GY)];
    E.cells.set(cell.key, cell);
    for (const f of hooks.cell) f(cell, d);
  }
for (let k = 0; k < 40; k++) (runJobs(1e9), await new Promise((r) => setTimeout(r, 20))); // models and squares that come `later`
const eye = E.camera.position;
eye.set(wheel ? 900 : 521, 1.7, 25);
E.camera.rotation.y = 0.9;
E.G.uNight.value = 0.4;
// somebody's own cars, as js/play/vehicles.js shows them
Tr.strays.push((show) => {
  show('taxi', 90, eye.x + 9, 0.04, eye.z + 3, 0.7, [0.7, 0.1, 0.2], 1, 0.02, 0.01, 2.2, 8.31);
  show('tuk', 400, eye.x - 20, 0.04, eye.z + 3, 2.1, [0.1, 0.1, 0.6], 0, 0.05, 0, 0.2, 16.31, 12.5, true);
});
let sum = 0,
  drawn = 0;
const lists = new Float64Array(1),
  add = (a, n) => {
    for (let i = 0; i < n; i++) lists[0] = (lists[0] * 31 + (a[i] === a[i] ? Math.round(a[i] * 4096) : 77)) % 1e12;
    lists[0] = (lists[0] * 31 + n) % 1e12;
  },
  rest = E.scene.children, // with trains and boats, which nobody hands out
  picture = (check) => {
    ms += 1000 / 60;
    E.G.uTime.value += 1 / 60;
    if (wheel) eye.x -= 13.9 / 60;
    E.camera.rotation.y += 0.004;
    E.camera.updateMatrixWorld();
    const { guests } = Tr.sim;
    guests.length = 0;
    if (!wheel) guests.push({ x: eye.x, y: -eye.z, h: 0, r: 0.45, vx: 0, vy: 0, care: false });
    Tr.update(1 / 60, eye);
    if (!check) return;
    add(L.list, L.list.length);
    for (const m of rest) {
      const b = m.geometry?.attributes?.iA?.data;
      if (!b) continue;
      add(b.array, m.visible ? m.geometry.instanceCount * b.stride : 0);
      if (m.visible) drawn += m.geometry.instanceCount;
    }
    for (const w of E.G.uWake.value) add([w.x, w.y, w.z, w.w], 4);
    add([Tr.count, F.reach.near, F.reach.mid], 3);
  };
for (let k = 0; k < secs * 60; k++) picture(true);
sum = lists[0];
console.log(
  `${Tr.sim.cars.size} cars, ${Tr.river.count} boats, ${Tr.count} in all, ${Math.round(drawn / secs / 60)} drawn a picture; sum ${sum}`,
);
const all = [];
for (let k = 0; k < 600; k++) {
  const t = now();
  picture(false);
  all.push(now() - t);
}
all.sort((a, b) => a - b);
console.log(`middle ${all[300].toFixed(2)}, hundredth ${all[594].toFixed(2)} ms a picture`);
const { Session } = await import('node:inspector/promises'),
  s = new Session();
s.connect();
await s.post('HeapProfiler.enable');
await s.post('HeapProfiler.startSampling', {
  samplingInterval: 1024,
  includeObjectsCollectedByMajorGC: true,
  includeObjectsCollectedByMinorGC: true,
});
for (let k = 0; k < 600; k++) picture(false);
const { profile } = await s.post('HeapProfiler.stopSampling'),
  who = new Map();
let total = 0;
const go = (q, by) => {
  const f = q.callFrame,
    k = f.url ? `${f.functionName || '-'} ${f.url.replace(/.*\/js\//, '')}:${f.lineNumber + 1}` : by;
  who.set(k, (who.get(k) || 0) + q.selfSize);
  total += q.selfSize;
  q.children.forEach((c) => go(c, k));
};
go(profile.head, '-');
console.log((total / 600 / 1024).toFixed(1), 'KB a picture');
for (const [k, v] of [...who].sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP || 16)))
  console.log((v / 600 / 1024).toFixed(2).padStart(7), k);
process.exit();
