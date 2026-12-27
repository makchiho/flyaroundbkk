// node tools/test/feet.mjs [lon,lat ...] : does anybody who stands have a bench, a table or a crate under their feet? The page itself, without a
// picture, led through some twenty streets: the crowd round the eye, and whoever minds a stand of js/th/roadside. SHOW=1 names everybody found.
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const STREETS = '100.5098,13.7405 100.577,13.725 100.5809,13.7305 100.5695,13.7370 100.5443,13.7795 100.4977,13.7588 100.5340,13.7290 100.5535,13.7995 100.5605,13.7385 100.5850,13.7200 98.9893,18.7900 98.9853,18.7883 98.9680,18.7990 99.0000,18.7850 98.3880,7.8850 98.2960,7.8960 98.8200,8.0350 100.0600,9.5350 102.8350,16.4320 100.8790,12.9280 99.9580,12.5700'; // prettier-ignore
const to = process.argv.slice(2).filter((q) => /^\d/.test(q)),
  B = await open('?still&live&n=1&lite&at=100.5770,13.7250,60,0,25,0&h=11'),
  { E, C, mods } = B,
  { O, geo } = await import('../../js/land/frame.js'),
  solid = await import('../../js/play/solid.js'),
  stalls = await import('../../js/th/roadside/stalls.js'),
  { clock } = await import('../../js/play/online/clock.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  W = 24,
  NEAR = 90;
clock.hour = () => 11;
// what is about as high as a seat or a table and no larger than one, under a place
const under = (x, z, y) =>
  solid.inside(x, z, 0.04, y + 0.2, 0.05).find((s) => s.hl && s.y1 - y > 0.3 && s.y1 - y < 1.3 && s.hl * s.hw * 4 < 3.2);
let bad = 0,
  crowd = 0,
  minders = 0,
  empty = 0,
  inside = 0;
for (const p of to.length ? to : STREETS.split(' ')) {
  const [e, n] = geo(...p.split(',').map(Number));
  for (const q of [C.t, C.g]) ((q.x = e - O.x), (q.z = -n - O.z));
  for (let i = 0, v = 0; i < 900 && (v < 1 || i < 60); i++) (window.tick(1 / 30), (v = E.stands(C.t)), await wait(5));
  // solid things are only laid out round a player: ask for them, and leave time for the rounds of the crowd to be laid clear of them
  let x, z;
  for (let i = 0, k = 0; i < 1500 && k < (p.startsWith('100.5098') ? 500 : 120); i++) {
    ((x = e - O.x), (z = -n - O.z));
    solid.load(x, z, NEAR);
    window.tick(1 / 30);
    if (solid.ready(x, z, NEAR)) k++;
    await wait(4);
  }
  const found = [];
  let here = 0,
    minding = 0;
  for (const [key, { a }] of mods.people.groups())
    for (let i = 0; i < a.length; i += W) {
      if (a[i + 10] !== 2 || Math.hypot(a[i] - x, a[i + 2] - z) > NEAR - 10 || a[i + 1] < -50) continue;
      here++;
      const s = under(a[i], a[i + 2], a[i + 1]);
      // js/th/folk lifts whoever wakes by up to 0.45 m; a higher one they stand in, with their feet on the ground
      if (s && s.y1 - a[i + 1] < 0.5)
        found.push(`${a.roles?.[i / W] ?? 'somebody'} of ${key}, ${(s.y1 - a[i + 1]).toFixed(2)} m up`);
      else if (s) inside++;
    }
  for (const s of stalls.all()) {
    const w = stalls.minder(s);
    if (!w || Math.hypot(s.x - x, s.z - z) > NEAR - 10) continue;
    minding++;
    if (w.sit) continue;
    const b = under(w.x, w.z, s.y);
    if (b) found.push(`who minds ${s.kind} ${s.id}, ${(b.y1 - s.y).toFixed(2)} m up`);
  }
  if (!solid.ready(x, z, NEAR)) (bad++, console.log(p + ': the solid things never came'));
  crowd += here;
  minders += minding;
  if (!here && !minding) empty++;
  bad += found.length;
  console.log(`${p}: ${here} of the crowd stand, ${minding} mind a stand, ${found.length} on something`);
  if (process.env.SHOW) for (const f of found) console.log('   ' + f);
}
console.log(
  `${crowd} and ${minders} looked at, ${empty} streets with nobody; ${inside} stand in something higher (not counted as wrong)`,
);
const ok = !bad && (to.length ? crowd + minders > 0 : crowd > 100 && minders > 30); // seen nobody is not seen nothing wrong
console.log(ok ? 'feet ok' : `feet: ${bad} wrong`);
process.exit(ok ? 0 : 1);
