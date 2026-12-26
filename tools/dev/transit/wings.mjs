// flies everything there is to fly, from getting in to getting out, and prints where one is
import { root } from './stub.mjs';
const { O, frameOf } = await import(root + 'js/land/frame.js'),
  hooks = await import(root + 'js/hooks.js');
const P = await import(root + 'js/play/index.js'),
  { play, solid } = P;
const M = await import(root + 'js/th/transit/index.js'),
  { transit } = M;
const { land } = await import(root + 'js/land/index.js');
let now = 3e7;
transit.time = () => now;
await M.init();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
while (!transit.fields || !transit.parked) await wait(20);
play.on('hint', (w) => console.log('   hint:', w.en));
play.on('bump', (b) => console.log('   bump', b));
let cost = 0,
  n = 0,
  worst = 0;
async function run(sec, dt = 0.05, each) {
  for (let t = 0; t < sec; t += dt) {
    now += dt;
    each?.(t);
    const { me } = play,
      E = me.x + O.x,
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
    M.update(dt, { x: play.me.x, y: play.me.y + 2, z: play.me.z });
    const c = performance.now() - t0;
    cost += c;
    n++;
    worst = Math.max(worst, c);
    hooks.runJobs(20);
    if (Math.round(t / dt) % 4 === 0) await wait(3);
  }
}
const at = (n) => {
  const S = transit.flying();
  return `${n.padEnd(24)} ${play.mode} me ${[play.me.x + O.x, play.me.y, -(play.me.z + O.z)].map((v) => v.toFixed(1))} offer ${play.offer?.say?.en ?? play.offer?.en ?? '-'} | ${S ? `${S.kind} v ${(S.speed * 3.6).toFixed(0)} km/h climb ${S.climb.toFixed(1)} power ${S.power.toFixed(2)} pitch ${S.pitch.toFixed(2)} roll ${S.roll.toFixed(2)} ${S.on ?? 'air'}` : ''}`;
};
const keys = (o = {}) =>
  Object.assign(
    play.input,
    {
      move: [0, 0],
      look: [0, 0],
      run: false,
      brake: false,
      jump: false,
      use: false,
      view: false,
      kind: 'keys',
      gas: undefined,
      back: undefined,
    },
    o,
  );
async function goTo(E, N) {
  const [x, z] = frameOf(E, N);
  O.x = x;
  O.z = z;
  play.me.x = E - x;
  play.me.z = -N - z;
  play.mode = 'foot';
  for (let i = 0; i < 90; i++) {
    now += 0.05;
    M.update(0.05, { x: play.me.x, y: 2, z: play.me.z });
    solid.near(play.me.x, play.me.z);
    hooks.runJobs(20);
    await wait(12);
  }
}
const { club } = await import(root + 'js/th/transit/wings.js');
for (const f of transit.fields) {
  const c = club(f);
  if (['cnx', 'hkt', 'bkk', 'dmk', 'pyy'].includes(f.id) || c.w < 4)
    console.log(f.id, 'club', (c.E - f.E).toFixed(0), (c.N - f.N).toFixed(0), 'free', c.w.toFixed(0));
}
const f = transit.fields.find((q) => q.id === 'cnx');
land.at = () => f.top(f.E, f.N);
land.water = () => null;
f.h = [f.top(f.E, f.N), 0, 0];
await goTo(f.E + 300, f.N + 400);
const p = transit.parked.get('club cnx');
console.log(
  'parked',
  [...transit.parked.values()].map((q) => q.id + ' ' + q.kind),
);
play.enter('foot', { x: p.E - O.x + 2, y: p.h, z: -p.N - O.z, yaw: 0, from: 'drive' });
keys();
await run(0.6);
console.log(at('beside it'));
play.offer?.go();
await run(1);
console.log(at('in'));
play.offer?.go();
await run(4);
console.log(at('on the runway'));
keys({ move: [0, 1] });
for (let i = 0; i < 6; i++) {
  await run(5, 0.04);
  console.log(at('W ' + (i + 1) * 5));
}
keys();
await run(10, 0.04);
console.log(at('hands off'));
keys({ move: [1, 0] });
await run(8, 0.04);
console.log(at('right'));
keys({ move: [0, -1] });
await run(5, 0.04);
console.log(at('sink'));
keys({ move: [0, 1] });
await run(40, 0.04);
keys();
await run(6, 0.04);
console.log(at('level'));
play.offer?.go();
await run(3);
console.log(at('leapt'));
keys({ brake: true });
await run(6, 0.04);
keys();
console.log(at('open'));
await run(40, 0.05);
console.log(at('gliding'));
keys({ move: [0, -1] });
for (let i = 0; i < 100 && play.mode === 'wing'; i++) await run(1, 0.05);
keys();
await run(1);
console.log(at('down'));
// a landing
play.enter('wing', { kind: 'plane', x: play.me.x, y: play.me.y + 200, z: play.me.z, yaw: 1, speed: 40, power: 0.5 });
keys({ move: [0, -1] });
for (let i = 0; i < 80 && !transit.flying()?.on; i++) await run(0.5, 0.04);
console.log(at('touched'));
await run(12, 0.04);
console.log(at('stopped'));
keys();
play.enter('foot', { x: play.me.x, y: play.me.y, z: play.me.z, yaw: 0, from: 'drive' });
// helicopter
const h = transit.parked.get('club cnx heli') || [...transit.parked.values()].find((q) => q.kind === 'helicopter');
if (h) {
  play.enter('wing', { kind: 'helicopter', x: h.E - O.x, y: h.h, z: -h.N - O.z, yaw: 0, from: h });
  await run(1);
  keys({ brake: true });
  await run(9, 0.04);
  console.log(at('heli up'));
  keys({ move: [0, 1] });
  await run(8, 0.04);
  console.log(at('forward'));
  keys();
  await run(6, 0.04);
  console.log(at('hands off'));
  keys({ run: true });
  await run(14, 0.04);
  keys();
  console.log(at('down'));
  play.offer?.go();
  await run(1);
  console.log(at('out'));
}
for (const kind of ['paramotor', 'balloon']) {
  play.enter('wing', { kind, x: play.me.x, y: play.me.y, z: play.me.z, yaw: 1 });
  keys({ move: [0, 1] });
  await run(20, 0.05);
  console.log(at(kind + ' W'));
  keys();
  await run(20, 0.05);
  console.log(at('hands off'));
  keys({ move: [0, -1] });
  for (let i = 0; i < 160 && !transit.flying()?.on; i++) await run(1, 0.1);
  console.log(at('down'));
  keys();
  play.enter('foot', { x: play.me.x, y: play.me.y, z: play.me.z, yaw: 0, from: 'drive' });
}
console.log('a frame', (cost / n).toFixed(2), 'worst', worst.toFixed(1));
process.exit(0);
