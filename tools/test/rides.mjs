// node tools/test/rides.mjs [place ...] : what a place lets one ride in (P.rides, js/th/transit/hoist.js), in the whole page with the notes of the
// worker played back as in the game. From each stop of each ride: is it offered, does the key let one in, does it carry one to the other stop, and
// does one stand there on firm ground afterwards? Without names: every place whose index.js or a file beside it says P.rides. Says `rides ok`.
// ONCE=1: with a single press, in the moment in which one is set down anew.
// FULL=1: a place without its land tiles (NOT JUDGED) is a fault too; for machines that have them all.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = new URL('../../js/th/', import.meta.url),
  names = process.argv.slice(2);
if (names.length !== 1) {
  const files = (n) => readdirSync(new URL(n + '/', dir)).filter((f) => f.endsWith('.js')),
    has = (n) =>
      files(n).includes('place.js') &&
      files(n).some((f) => /^\s*P\.rides = /m.test(readFileSync(new URL(`${n}/${f}`, dir), 'utf8')));
  const all = names.length ? names : readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && has(d.name)).map((d) => d.name); // prettier-ignore
  // a place whose land tiles are not in this workshop stands on made-up ground, its rivers dry: nothing can be said about it here (status 2)
  const how = all.map((n) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), n], { stdio: 'inherit' }).status),
    bad = all.filter((_, i) => how[i] && how[i] !== 2),
    open = all.filter((_, i) => how[i] === 2);
  if (open.length) console.log('rides: NOT JUDGED for want of their land tiles: ' + open.join(', '));
  console.log(bad.length ? 'rides: FAULTS in ' + bad.join(', ') : 'rides ok: ' + all.filter((n) => !open.includes(n)).join(', '));
  process.exit(bad.length || (open.length && process.env.FULL) ? 1 : 0); // FULL=1: on a machine that should have every tile a missing one is a fault
}
await import('./dummy/files.mjs');
const { open, said } = await import('./dummy/page.mjs'),
  { place } = await import(new URL(names[0] + '/place.js', dir)),
  { geo } = await import('../../js/land/frame.js'),
  { tileOf, old } = await import('../../js/land/height.js'),
  [E0, N0] = geo(place.lon, place.lat),
  need = tileOf(E0, N0).join('_');
if (!old(E0, N0) && !JSON.parse(readFileSync(new URL('../../th/land/index.json', import.meta.url))).tiles.includes(need)) {
  console.log(`${place.id}: NOT JUDGED, th/land has no tile ${need} here`);
  process.exit(2);
}
const t0 = Date.now(),
  B = await open(`?still&n=2&lite&at=${place.lon},${place.lat},200,0,30,3`),
  { E, C } = B,
  { play } = await import('../../js/play/index.js'),
  { standing } = await import('../../js/th/index.js'),
  { clock } = await import('../../js/play/online/clock.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0, hand = {}, now = 90000; // prettier-ignore
clock.time = () => now;
const check = (ok, ...what) => (ok || bad++, (!ok || process.env.LOUD) && console.log(ok ? 'ok  ' : 'BAD ', ...what), ok);
play.read = () => Object.assign(play.input, { move: [0, 0], look: [0, 0], run: false, jump: false, use: false, brake: false, horn: false, lights: false, view: false, reset: false, steer: 0, gas: 0, back: 0, kind: 'keys' }, hand); // prettier-ignore
async function go(seconds, use) {
  hand = use ? { use: true } : {};
  for (let k = 0; k < seconds * 30; k++) {
    now += 1 / 30;
    tick(1 / 30);
    hand = {};
    if (k % 5 === 4) await wait(1);
  }
}
play.enter('foot', { x: B.ll(place.lon, place.lat)[0], z: B.ll(place.lon, place.lat)[1], yaw: 0 });
let P = null;
for (let k = 0; k < 900 && !((P = standing.get(place.id)) && !P.rough && P.rides && P.solid); k++)
  (await go(0.1), await wait(15));
check(P && !P.rough, place.id, 'stands', P?.state);
if (check(P?.rides?.length, place.id, 'has its rides in the page'))
  for (const ride of P.rides)
    for (const k of [0, 1]) {
      const name = `${place.id} ${ride.id} from ${ride.stops[k].en}:`,
        stop = () => ride.where(now, 0).stop;
      // the moment at which the first car has just come to stop k
      for (let n = 0; n < 4000 && stop() === k; n++) now += 0.5;
      for (let n = 0; n < 4000 && stop() !== k; n++) now += 0.5;
      if (!check(stop() === k, name, 'a car comes')) continue;
      now += 2;
      const { out } = ride.stops[k],
        [x, z] = P.toScene(out[0], out[2]);
      play.enter('foot', { x, z, y: P.y0 + out[1] + 0.3, yaw: 0 });
      // the floors of a place come when one is near: this jumps where a player walks, so once more when they are there
      for (let n = 0, was = now; n < 150 && !P.firm(x, z); n++) (await go(0.1), (now = was), await wait(40));
      play.enter('foot', { x, z, y: P.y0 + out[1] + 0.3, yaw: 0 });
      // on a busy machine the ground comes late: the car stays at its stop until one stands and is offered it
      const then = now;
      for (let n = 0; n < 150 && play.offer?.id !== 'ride'; n++) (await go(0.3), (now = then), await wait(40));
      // a gangplank may lie between: a metre at a time towards the door, over what is there to stand on
      const car = ride.where(now, 0), way = ((car.turn - 180) * Math.PI) / 180, [dx, dz] = P.toScene(car.p[0] + Math.sin(way) * ride.stops[k].door, car.p[2] + Math.cos(way) * ride.stops[k].door), far = Math.hypot(dx - x, dz - z); // prettier-ignore
      for (let d = 1; d < Math.min(far, 8) && play.offer?.id !== 'ride'; d++) {
        play.enter('foot', { x: x + ((dx - x) * d) / far, z: z + ((dz - z) * d) / far, y: play.me.y + 0.3, yaw: 0 });
        (await go(0.4), (now = then));
      }
      if (!check(play.offer?.id === 'ride', name, 'is offered', play.offer?.id)) continue;
      // the ground made by hand may come in this very moment: one is set down once more then, and presses the key again like anybody would
      const by = { x: play.me.x, z: play.me.z, y: play.me.y + 0.3, yaw: 0 };
      for (let n = 0; n < (process.env.ONCE ? 1 : 12) && play.mode !== 'aboard'; n++) {
        if (play.offer?.id !== 'ride') (play.enter('foot', by), await go(0.4));
        now = then;
        // ONCE: the ground made by hand arrives in this very moment, one is set down anew, and there is one press only: play keeps it for half a second
        if (process.env.ONCE) (play.enter('foot', { ...by, again: true }), await go(0.034, true), await go(0.5));
        else await go(0.1, play.offer?.id === 'ride');
        if (play.mode !== 'aboard') await wait(100);
      }
      if (!check(play.mode === 'aboard', name, 'takes one in', play.mode)) continue;
      let off = 0;
      for (let n = 0; n < 1500 && stop() !== 1 - k; n++) {
        await go(1);
        const c = ride.where(ride.t, 0).p, [X, Z] = P.toScene(c[0], c[2]); // prettier-ignore
        off = Math.max(off, Math.hypot(play.me.x - X, play.me.z - Z), Math.abs(play.me.y - P.y0 - c[1] - ride.cabin.floor));
      }
      check(stop() === 1 - k, name, 'arrives');
      check(off < Math.max(3, ride.cabin.half), name, 'carries one along', off.toFixed(1) + ' m off');
      // whoever sits gets up first
      for (let n = 0; n < 3 && play.mode === 'aboard'; n++) (await go(0.5, true), await go(0.3));
      await go(1);
      const to = ride.stops[1 - k].out, [X, Z] = P.toScene(to[0], to[2]); // prettier-ignore
      check(play.mode === 'foot', name, 'lets one out', play.mode);
      check(Math.hypot(play.me.x - X, play.me.z - Z) < 2.5 && Math.abs(play.me.y - P.y0 - to[1]) < 0.8, name, 'at the right place', [play.me.x - X, play.me.y - P.y0 - to[1], play.me.z - Z].map((v) => v.toFixed(2)).join()); // prettier-ignore
    }
const faults = new Set(said.filter((q) => q[0] === 'error').map((q) => q[1].slice(0, 400)));
for (const f of faults) (bad++, console.log(f));
console.log(`${names[0]}: ${bad ? 'FAULTS' : 'ok'}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(bad ? 1 : 0);
