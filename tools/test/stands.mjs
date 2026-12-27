// node tools/test/stands.mjs [lon,lat ...] : what E.stands() says of a place far away, before the jump, on the way and when it is built. It starts
// near nothing, hardly falls (the screen keeps the most it has seen), and gets to 1.
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const to = process.argv.slice(2).filter((q) => /^\d/.test(q)),
  B = await open('?still&live&n=1&lite&at=100.5398,13.7440,600,0,25,0&h=12'),
  { E, C } = B,
  { O } = await import('../../js/land/frame.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const settle = async (say) => {
  const t0 = performance.now(),
    seen = [];
  let v = 0,
    n = 0;
  // (steps, not seconds: with other programs beside it a machine needs twice as many until the files are there)
  for (; n < 2000 && v < 1; n++) {
    window.tick(1 / 30);
    v = E.stands(C.t);
    seen.push(v);
    await wait(5);
  }
  const drop = Math.max(0, ...seen.slice(1).map((q, i) => seen[i] - q)),
    s = ((performance.now() - t0) / 1000).toFixed(1),
    some = [0, 0.1, 0.25, 0.5, 0.75, 1].map((q) => seen[Math.floor(q * (n - 1))].toFixed(2)).join(' ');
  console.log(`${say}: ${some}, ${n} frames, ${s} s, largest step back ${drop.toFixed(2)}`);
  if (v < 1) (bad++, console.log('   never stands'));
  if (drop > 0.1) (bad++, console.log('   goes back'));
};
await settle('Bangkok');
for (const p of to.length ? to : ['98.2960,7.8960', '98.9215,18.8049', '100.5398,13.7440']) {
  const [lon, lat] = p.split(',').map(Number),
    x = (lon - 100.531) * 108100 - O.x,
    z = -(lat - 13.7475) * 110600 - O.z,
    before = E.stands({ x, z });
  if (before > 0.7) (bad++, console.log(`${p}: ${before} before anybody is there`));
  for (const q of [C.t, C.g]) ((q.x = x), (q.z = z));
  await settle(`${p}, ${before.toFixed(2)} before the jump`);
}
console.log(bad ? `stands: ${bad} wrong` : 'stands ok');
process.exit(bad ? 1 : 0);
