// gets on, walks about, sits, sleeps and gets off again, in Node
import { root } from './stub.mjs';
const { O, frameOf } = await import(root + 'js/land/frame.js'),
  hooks = await import(root + 'js/hooks.js'),
  { later } = hooks;
document.body = { append() {} };
document.createElement = ((was) => (n) => ({ ...was(n), style: {} }))(document.createElement);
const P = await import(root + 'js/play/index.js'),
  { play, solid } = P;
const M = await import(root + 'js/th/transit/index.js'),
  { transit } = M;
let now = 3e7;
transit.time = () => now;
await M.init();
const R = await import(root + 'js/th/transit/ride.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
while (!transit.boats || !transit.fields) await wait(20);
const say = [];
play.on('hint', (w) => say.push(w.en));
let eye = { x: 0, y: 2, z: 0 };
let cost = 0,
  n = 0,
  worst = 0;
async function run(sec, dt = 0.05, each) {
  for (let t = 0; t < sec; t += dt) {
    now += dt;
    const { me } = play;
    // the frame of the scene follows
    const E = me.x + O.x,
      N = -(me.z + O.z),
      [x, z] = frameOf(E, N, true);
    if (x !== O.x || z !== O.z) {
      const dx = O.x - x,
        dz = O.z - z;
      O.x = x;
      O.z = z;
      for (const f of hooks.hooks.shift) f(dx, dz);
    }
    const t0 = performance.now();
    P.update(dt);
    const w = play.mode === 'aboard' ? 1 : 0;
    eye = { x: play.me.x, y: play.me.y + 1.6, z: play.me.z };
    M.update(dt, eye);
    R.update(dt);
    const c = performance.now() - t0;
    cost += c;
    n++;
    worst = Math.max(worst, c);
    hooks.runJobs(20);
    each?.(t);
    if (Math.round(t / dt) % 4 === 0) await wait(4);
  }
  void later;
}
const at = (n) =>
  `${n.padEnd(26)} mode ${play.mode} me ${[play.me.x + O.x, play.me.y, -(play.me.z + O.z)].map((v) => v.toFixed(1))} offer ${play.offer?.say?.en ?? play.offer?.en ?? '-'} ${play.ride?.label.en ?? ''} v ${(play.ride?.speed ?? 0).toFixed(1)}`;
async function goTo(q) {
  const [x, z] = frameOf(q.E, q.N);
  O.x = x;
  O.z = z;
  play.me.x = q.E - x;
  play.me.z = -q.N - z;
  solid.near(play.me.x, play.me.z);
  play.mode = 'foot';
  for (let i = 0; i < 60; i++) {
    now += 0.05;
    M.update(0.05, { x: play.me.x, y: 2, z: play.me.z });
    solid.near(play.me.x, play.me.z);
    hooks.runJobs(20);
    await wait(15);
  }
  R.put(q);
  await run(22, 0.1);
}
const line = transit.lines.find((l) => l.id === 'south');
if (!line.course) {
  line.asked ??= M.ask('line', { line: 'south' }).then((d) => line.take(d));
  await line.asked;
}
const hua = line.stations.find((q) => q.en.startsWith('Hua Hin'));
await goTo(hua);
console.log(
  at('on the platform'),
  'rails',
  M.railTop(line, hua.s).toFixed(2),
  'ground',
  solid.ground(play.me.x, play.me.z, play.me.y + 1).y.toFixed(2),
);
console.log(
  'around',
  transit
    .around(play.me.x, play.me.z, 1500)
    .map((q) => q.en)
    .join(', '),
);
const B = transit.board(`south/${hua.i}`);
console.log(B.map((b) => `${b.name.en} to ${b.to.en} in ${b.in.toFixed(0)}`).join(' | '));
console.log(
  'menu',
  transit.menu().map((m) => m.label.en),
);
// wait for the next one that comes in
const a = line.arrivals(hua, now, 5).find((q) => line.kindOf(q.no) !== 'freight');
now += a.in + 4;
await run(2);
console.log(at('train is in'));
const door = transit.doorNear(play.me.x, play.me.y, play.me.z, 30, now);
console.log('door', door && [door.trip.label.en, door.part, door.x, door.z, door.d.toFixed(1)]);
if (door) {
  // walk there
  const d0 = play.offer;
  transit.aboard(door.trip, { part: door.part, x: door.x, z: door.z });
  await run(1);
  console.log(at('aboard'), transit.me.part, transit.me.x.toFixed(2), transit.me.z.toFixed(2), d0?.say?.en);
  play.input.move = [0, 1];
  P.camera.cut(Math.PI / 2 - transit.riding().at.a + Math.PI);
  await run(16, 0.05);
  play.input.move = [0, 0];
  console.log(at('walked'), 'car', transit.me.part, transit.me.x.toFixed(2), transit.me.z.toFixed(2));
  play.offer?.go();
  await run(1);
  console.log(at('seat?'), !!transit.me.seat);
  await run(150, 0.1);
  console.log(at('a while on'));
  console.log(
    'menu',
    transit.menu().map((m) => m.label.en),
  );
  const m = transit.menu().at(-1);
  console.log('->', m.label.en);
  m.use();
  await run(9);
  console.log(at('woke'));
  const h = transit.riding();
  if (h) {
    const A = h.trip.ahead(now)[0];
    console.log('next', A.station.en, A.in.toFixed(0));
    now += Math.max(0, A.in - 5);
    await run(12);
    console.log(at('there'));
    transit.menu()[0].use();
    await run(3);
    console.log(at('off'), 'ground', solid.ground(play.me.x, play.me.z, play.me.y + 1).y.toFixed(2));
  }
}
console.log('hints', say.join(' | '));
console.log('a frame', (cost / n).toFixed(2), 'worst', worst.toFixed(1));
// a ferry
const v = transit.boats.find((b) => b.id === 'phiphi'),
  q = v.stations[0];
await goTo(q);
console.log(at('pier'));
const b = v.arrivals(q, now, 1)[0];
now += b.in + 3;
await run(2);
console.log(at('boat in'));
play.offer?.go?.();
await run(2);
console.log(at('on it'), transit.me.x, transit.me.z);
transit
  .menu()
  .find((m) => /seat/.test(m.label.en))
  ?.use();
await run(40, 0.1);
console.log(at('sat'), !!transit.me.seat, transit.me.seat?.hip);
console.log(transit.menu().map((m) => m.label.en));
await run(90, 0.1);
console.log(at('out at sea'));
transit.menu().at(-1).use();
await run(9);
console.log(at('woke'), v.stations.at(-1).E.toFixed(0), v.stations.at(-1).N.toFixed(0));
process.exit(0);
