// node tools/test/steady-traffic.mjs : the clock runs on, twenty seconds at a time, and nobody on the road appears or vanishes because of it.
import './dummy/files.mjs';
import assert from 'node:assert/strict';
const { open } = await import('./dummy/page.mjs'),
  { E, C, Tr } = await open('?still&n=1&at=100.5123,13.7435,160,0,25&h=16.5&live'),
  { play } = await import('../../js/play/index.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  { cars } = Tr.sim;
const step = async (n) => {
  for (let i = 0; i < n; i++) {
    E.stream(E.camera.position, C.t);
    Tr.update(1 / 30, E.camera.position);
    if (i % 5 === 0) await wait(5);
  }
};
await step(300);
assert(cars.size > 200, `only ${cars.size} cars`);
let gone = 0,
  come = 0;
for (let i = 0; i < 12; i++) {
  await step(20);
  const was = new Set(cars);
  E.setHour(E.hour + 20 / 3600, true);
  await step(1);
  gone += [...was].filter((v) => !cars.has(v)).length;
  come += [...cars].filter((v) => !was.has(v)).length;
}
console.log(`${cars.size} cars; as the clock ran on twelve times ${gone} left and ${come} came`);
assert(gone + come < 30, 'the clock takes cars off the road, or puts them there');
console.log('steady traffic ok');
process.exit(0);
