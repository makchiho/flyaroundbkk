// node tools/test/sleep.mjs : beds to sleep on until dawn (js/play/sleep.js): the hours by themselves, then every place that has beds, in the whole
// page: is it offered beside each kind of bed, does the clock go to twenty to six, does one stand on firm ground where one lay; and with friends in a
// room only a nap. Places without their land tiles here are named and not judged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('./dummy/files.mjs');
const { open, said } = await import('./dummy/page.mjs'),
  { list } = await import('../../js/th/list.js'),
  { geo } = await import('../../js/land/frame.js'),
  { tileOf, old } = await import('../../js/land/height.js'),
  tiles = JSON.parse(readFileSync(new URL('../../th/land/index.json', import.meta.url))).tiles,
  has = (p) => { const [E, N] = geo(p.lon, p.lat); return old(E, N) || tiles.includes(tileOf(E, N).join('_')); }; // prettier-ignore
const all = list.filter((p) => p.beds),
  here = all.filter(has),
  first = here[0];
if (!first) {
  console.log('sleep: NOT JUDGED, no place with beds has its land here');
  process.exit(2);
}
const B = await open(`?still&n=2&lite&at=${first.lon},${first.lat},200,0,30,3`),
  { E, C } = B,
  { play } = await import('../../js/play/index.js'),
  { standing } = await import('../../js/th/index.js'),
  S = await import('../../js/play/sleep.js'),
  { toScene } = await import('../../js/land/frame.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the hours
assert(Math.abs(S.hourAt(22, 1) - S.DAWN) < 1e-9 && S.hourAt(22, 0) === 22, 'from ten in the evening to dawn');
assert(S.hourAt(22, 0.5) > 1 && S.hourAt(22, 0.5) < 3, 'over midnight');
for (let k = 0, was = 0; k <= 1; k += 0.05) { const h = S.night(7) - S.night(S.hourAt(7, k)); assert(k === 0 || h >= was - 1e-9 || k > 0.99, 'never back'); was = h; } // prettier-ignore
let hand = {};
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: 0, gas: 0, back: 0 }, hand); // prettier-ignore
const go = async (seconds, use) => {
  hand = use ? { use: true } : {};
  for (let k = 0; k < seconds * 30; k++) {
    tick(1 / 30);
    hand = {};
    if (k % 5 === 4) await wait(1);
  }
};
let bad = 0;
const check = (ok, ...what) => (ok || (bad++, console.log('BAD ', ...what)), ok);
S.init({ E });
for (const p of here) {
  const b = S.beds.find((q) => q.id === p.id);
  let [x, z] = B.ll(p.lon, p.lat);
  play.enter('foot', { x, z, yaw: 0 });
  let P = null;
  for (let k = 0; k < 900 && !((P = standing.get(p.id)) && !P.rough && P.solid); k++) (await go(0.1), await wait(15));
  if (!check(P && !P.rough, p.id, 'stands', P?.state)) continue;
  for (const k of [0, b.of.length - 1]) {
    const bed = b.of[k],
      put = () => (([x, z] = toScene(...bed.at)), play.enter('foot', { x, z, y: P.y0 + bed.y + 0.3, yaw: 0 }));
    // until its floor carries: the solid parts of a place come after its looks
    let firm = false;
    for (let n = 0; n < 60 && !firm; n++) {
      put();
      await go(0.6);
      firm = Math.abs(play.me.y - P.y0 - bed.y) < 0.25;
      if (!firm) await wait(150);
    }
    check(firm, p.id, 'bed', k, 'stands on a floor', (play.me.y - P.y0 - bed.y).toFixed(2));
    E.setHour(21);
    await go(0.6); // what the bed before offered is forgotten
    for (let n = 0; n < 60 && play.offer?.id !== 'bed'; n++) (await go(0.2), await wait(20));
    const name = `${p.id} bed ${k}:`;
    if (!check(play.offer?.id === 'bed', name, 'is offered', play.offer?.id, 'hour', E.hour, 'at', play.mode, (play.me.y - P.y0 - bed.y).toFixed(2), Math.hypot(play.me.x - x, play.me.z - z).toFixed(2))) continue;
    check(
      Math.abs(play.me.y - P.y0 - bed.y) < 0.25,
      name,
      'its floor is where the place says',
      (play.me.y - P.y0 - bed.y).toFixed(2),
    );
    await go(0.1, true);
    check(play.mode === 'sleep', name, 'one lies down', play.mode);
    await go(3);
    check(E.hour > 23 || E.hour < 5, name, 'the night goes by', E.hour);
    await go(3.5);
    check(play.mode === 'foot', name, 'one is up again', play.mode);
    check(Math.abs(E.hour - S.DAWN) < 0.05 && E.following(), name, 'it is dawn and the clock runs on', E.hour, E.following());
    check(Math.hypot(play.me.x - x, play.me.z - z) < 0.6 && Math.abs(play.me.y - P.y0 - bed.y) < 0.3, name, 'where one lay');
    await go(0.5);
    check(play.offer?.id !== 'bed', name, 'nobody sleeps at dawn');
    // with friends the hour is everybody's
    const was = play.online;
    play.online = { room: { code: 'TEST' }, on: true, taken: () => false };
    E.setHour(21);
    await go(0.5);
    if (check(play.offer?.id === 'bed' && /while/.test(play.offer.en), name, 'a nap with friends', play.offer?.en)) {
      await go(0.1, true);
      await go(7);
      check(play.mode === 'foot' && Math.abs(E.hour - 21) < 0.1, name, 'which leaves the clock alone', E.hour, play.mode);
    }
    play.online = was;
  }
}
for (const f of new Set(said.filter((q) => q[0] === 'error').map((q) => q[1].slice(0, 300)))) (bad++, console.log(f));
const left = all.filter((p) => !here.includes(p)).map((p) => p.id);
if (left.length) console.log('sleep: NOT JUDGED for want of their land tiles: ' + left.join(', '));
console.log(bad ? 'sleep: FAULTS' : 'sleep ok: ' + here.map((p) => p.id).join(', '));
process.exit(bad ? 1 : 0);
