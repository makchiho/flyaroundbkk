// node tools/test/transit-away.mjs [name] : the whole page begun outside Bangkok, at three places one after the other, each on a page of its own: does
// anything of js/th/transit run there, and is nothing thrown? (On other tests' pages Bangkok came first, and what fails only away from it was not seen.)
import { spawnSync } from 'node:child_process';
const PLACES = {
  'Chiang Mai station': ['99.0170,18.7838', 'trains', 'north'],
  'Hat Yai station': ['100.4665,7.0036', 'trains', 'south'],
  'Cheow Lan': ['98.8056,8.9716', 'boats'],
};
const name = process.argv[2];
if (!name) {
  let bad = 0;
  for (const n of Object.keys(PLACES)) {
    const r = spawnSync(process.execPath, [process.argv[1], n], { encoding: 'utf8', timeout: 300000 });
    console.log(r.stdout.trim() || r.stderr.trim().slice(-600) || n + ': no answer');
    if (r.status) bad++;
  }
  console.log(bad ? 'transit-away: FAULTS' : 'transit-away: all well');
  process.exit(bad ? 1 : 0);
}
await import('./dummy/files.mjs');
const { open, said } = await import('./dummy/page.mjs'),
  [at, what, id] = PLACES[name],
  B = await open(`?still&n=2&lite&at=${at},200,0,30,3`),
  { play } = await import('../../js/play/index.js'),
  { transit } = await import('../../js/th/transit/index.js'),
  { O } = await import('../../js/land/frame.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  [x, z] = B.ll(...at.split(',').map(Number));
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: 0, gas: 0, back: 0 }); // prettier-ignore
play.enter('foot', { x, z, yaw: 0 });
const go = async (seconds) => {
  for (let k = 0; k < seconds * 30; k++) {
    tick(1 / 30);
    if (k % 5 === 4) await wait(1);
  }
};
// until the parts that come late are there too: those who ride along, the lifts
for (let k = 0; k < 600 && !(transit.ready && transit.lifts && transit.street); k++) (await go(0.1), await wait(20));
let clock = transit.time();
if (id) {
  // a time of the day at which a train stands in this station
  const l = transit.lines.find((q) => q.id === id);
  for (let k = 0; k < 300 && !l.course; k++) (await go(0.1), await wait(20));
  const [s] = l.course ? (l.course.project(x + O.x, -(z + O.z), 600) ?? [NaN]) : [NaN];
  let hit = null;
  for (let t = clock; t < clock + 86400 && hit === null; t += 20)
    l.each(t, s - 150, s + 150, (no, way, k, m, v) => {
      if (Math.abs(v) < 0.02) hit = t;
    });
  if (hit !== null) clock = hit;
}
transit.time = () => clock;
if (what === 'boats')
  // and one at which a boat is near: they leave every half hour
  for (let k = 0; k < 90 && !(k && transit.stat.boats > 0); k++)
    ((clock += 30), (transit.stat.boats = 0), await go(0.1), await wait(5));
for (let k = 0; k < 10; k++) (await go(0.1), await wait(20)); // what that moment shows must come first
// every single picture counts: one that fails is a flicker, and the page itself goes on after it
let most = 0,
  frames = 0;
const FRAMES = 300;
for (let k = 0; k < FRAMES; k++) {
  clock += 1 / 30;
  transit.stat[what] = 0; // or the last count would stay when everything has stopped
  tick(1 / 30);
  if (k % 5 === 4) await wait(1);
  if (transit.stat[what] > 0) frames++;
  most = Math.max(most, transit.stat[what] || 0);
}
const all = new Map();
for (const [kind, text] of said) if (kind === 'error') all.set(text.slice(0, 400), 1 + (all.get(text.slice(0, 400)) || 0));
for (const [text, n] of all) console.log(`  ${n} x ${text}`);
if (frames < FRAMES) console.log(`  no ${what} at ${name} in ${FRAMES - frames} pictures`);
console.log(`${name}: ${all.size || frames < FRAMES ? 'FAULT' : 'ok'}, ${most} ${what} in ${frames} of ${FRAMES} pictures`);
process.exit(all.size || frames < FRAMES ? 1 : 0);
