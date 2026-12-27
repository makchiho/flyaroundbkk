// Where one comes down from the opening flight, at every half second of its first two minutes: on a pavement or a square closed to cars, never on
// a carriageway or the strip between two; with room for the camera behind, a free view ahead, sun if there is any near by, not far from the flight.
// Twice: with the district round Siam loaded, and as it is for whoever presses in the first seconds, before its kerbs are known.
//   node tools/test/landings.mjs [every, half seconds: 1] [-v: every failure]
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const every = Math.max(1, Math.round(+process.argv[2]) || 1),
  loud = process.argv.includes('-v'),
  { E, C } = await open('?still&n=1&lite&at=100.5338,13.7457,300,0,60,8'),
  { play, solid, camera } = await import('../../js/play/index.js'),
  { toCountry, toScene } = await import('../../js/land/frame.js'),
  { hooks } = await import('../../js/hooks.js'),
  { updateMods } = await import('../../js/mods.js'),
  { desk } = await import('../../js/play/hud/desk.js'),
  flight = await import('../../js/bird/flight.js'),
  bird = await import('../../js/mod/bird.js'),
  spot = await import('../../js/play/spot.js'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  f = (v) => +v.toFixed(1);
for (let k = 0; k < 6000 && !(hooks.groundY && play.ctx); k++)
  (updateMods(0, E.camera.position), E.stream(E.camera.position, C.t), await wait(5));
if (!bird.flying()) bird.enter({ auto: true, fresh: true });
// ---- the flight ----
const way = [];
for (let k = 0; k < 120 * 30; k++) {
  flight.step(1 / 30, { yaw: 0, pitch: 0, lookX: 0, lookY: 0 });
  if (k % (15 * every) === 0) way.push([flight.S.p.x, flight.S.p.y, flight.S.p.z]);
}
bird.leave();
// ---- what a good place is, asked of the ground and its kerbs, not of what chose it ----
const ray = (m, yaw, far, up = 1.5, rise = 0) =>
  far * solid.ray(m.x, m.y + up, m.z, m.x + Math.sin(yaw) * far, m.y + up + rise * far, m.z - Math.cos(yaw) * far, 0.35, true);
function faults(m, p) {
  const L = [],
    on = solid.ground(m.x, m.z, m.y + 0.3),
    s = solid.street(m.x, m.z, 30);
  if (on.kind === 'asphalt' || (s && s.off < s.half - 0.3 && on.kind !== 'concrete')) L.push('carriageway');
  // the strip between two carriageways: across the street it ends in asphalt on both sides, within a few steps
  if (s) {
    const ends = [1, -1].map((k) => {
      for (let d = 0.5; d < 9; d += 0.5) {
        const x = m.x - s.dz * d * k,
          z = m.z + s.dx * d * k;
        if (solid.ground(x, z, m.y + 0.3).kind === 'asphalt') return d;
      }
      return 99;
    });
    if (ends[0] + ends[1] < 14) L.push('between carriageways');
  }
  if (camera.room(m.x, m.y + 1.5, m.z, m.yaw, 3.4) < 3) L.push('no room behind');
  if (Math.min(...[-0.1, 0, 0.1].map((a) => ray(m, m.yaw + a, 24))) < 12) L.push('no view');
  if (Math.hypot(m.x - p[0], m.z - p[2]) > 200) L.push('far off');
  if (solid.inside(m.x, m.z, 0.25, m.y + 0.6, 0.9).length) L.push('inside something');
  return L;
}
// the city and all that is solid round a place, as it is for somebody who has waited long enough
async function ground(x, z, r) {
  const eye = E.camera.position.clone().set(x, 60, z);
  for (let k = 0; k < 4000; k++) {
    updateMods(0, eye);
    E.stream(eye, eye);
    solid.load(x, z, r);
    if (k > 3 && solid.ready(x, z, 30)) return;
    await wait(4);
  }
  throw new Error('no ground at ' + [x, z].map(f));
}
if (process.env.MS) spot.tune.ms = process.env.MS.split(',').map(Number); // MS=11,40: as on a machine four times as slow
let stands = 0;
play.on('place', () => stands++);
const run = async (name, district) => {
  const known = hooks.groundY,
    count = {},
    spots = new Set();
  let bad = 0,
    n = 0;
  for (const p of way) {
    const [E1, N1] = toCountry(p[0], p[2]),
      q = await desk.snap(E1, N1, 'car').catch(() => null),
      [x, z] = q && q.d < 400 ? toScene(q.E, q.N) : [p[0], p[2]];
    await ground(x, z, 60);
    play.enter('map');
    stands = 0;
    if (!district) hooks.groundY = null;
    play.enter('foot', { x, z, yaw: q?.dir, over: { x: p[0], z: p[2] }, again: true, sudden: true, firm: true });
    hooks.groundY = known;
    if (!stands) throw new Error('nobody was put down at ' + [x, z].map(f));
    const { me } = play;
    await ground(me.x, me.z, 40);
    const L = faults(me, p);
    n++;
    if (process.env.GOOD && !L.length && district)
      console.log(
        'good',
        f(me.x),
        f(-me.z),
        'yaw',
        f(me.yaw),
        'view',
        f(ray(me, me.yaw, 60)),
        'sun',
        solid.ray(
          me.x,
          me.y + 1.5,
          me.z,
          me.x + E.sky.uSun.value.x * 90,
          me.y + 1.5 + E.sky.uSun.value.y * 90,
          me.z + E.sky.uSun.value.z * 90,
        ) === 1,
      );
    spots.add(Math.round(me.x / 5) + '_' + Math.round(me.z / 5));
    if (L.length) {
      bad++;
      for (const w of L) count[w] = (count[w] || 0) + 1;
      const { tries, of, ms, wrong } = spot.last;
      if (loud || bad < 9)
        console.log(
          ' ',
          name,
          `landing ${n - 1}, from`,
          p.map(f).join(' '),
          'street',
          f(x),
          f(z),
          '->',
          f(me.x),
          f(me.z),
          'yaw',
          f(me.yaw),
          L.join(', '),
          `| looked at ${tries} of ${of} in ${ms.toFixed(0)} ms, thinks ${wrong} wrong`,
        );
    }
  }
  console.log(`${name}: ${bad} of ${n} landings are bad, ${spots.size} different places`, JSON.stringify(count));
  return bad;
};
const bad = (await run('district there', true)) + (await run('district not yet there', false));
console.log(bad ? 'landings: ' + bad + ' bad' : 'landings ok');
process.exit(bad ? 1 : 0);
