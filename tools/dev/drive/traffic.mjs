// the real traffic simulation: hails a stopped car, drives off in it, stands in the lane; do the others queue, hoot, go round?
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/traffic.mjs   (from the checkout)
import { play, solid, walk, V, Tr, X, Z, go as go0, tell, drive, city } from './game.mjs';
const D = new URL('../../../js/', import.meta.url).href;
const { runPlain } = await import(D + 'hooks.js');
const sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js');
Tr.sim = sim;
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) {
    try {
      sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
    } catch (e) {
      console.log('enter', id, e.message);
      break;
    }
  }
sim.focus(X, -Z, 430, sim.busy(12));
for (let i = 0; i < 40; i++) sim.step(0.35);
console.log('cars', sim.cars.size);
const go = (s, i) => {
  for (let t = 0; t < s - 1e-6; t += 1 / 30) {
    sim.step(1 / 30);
    go0(1 / 30, t < 0.01 || !i ? i : { ...i, use: false, view: false });
  }
};
let hoots = 0;
sim.told.hoot = () => hoots++;
let worst = 0;
const look = () => {
  const r = play.ride;
  if (!r) return;
  const rig = drive.state_().rig;
  worst = Math.max(worst, rig.over || 0);
};
play.on('bump', (p) => {
  if (p < 0.15) return;
  const r = drive.state_().rig,
    b = r.body,
    q = [...sim.cars]
      .map((v) => {
        const dx = (v.x + v.rx) / 2 - b.p[0],
          dz = -(v.y + v.ry) / 2 - b.p[2],
          c = Math.cos(b.heading),
          s = Math.sin(b.heading);
        return [Math.hypot(dx, dz), v, dx * c - dz * s, dx * s + dz * c];
      })
      .sort((a, b) => a[0] - b[0])[0];
  console.log(
    '  bump',
    p.toFixed(2),
    q[1].k,
    'v',
    q[1].v.toFixed(2),
    'ahead',
    q[2].toFixed(2),
    'right',
    q[3].toFixed(2),
    'turned',
    (((q[1].an - b.heading) * 57.3) % 360).toFixed(0),
    'past',
    q[1].past?.toFixed?.(2) ?? q[1].past,
    'off',
    q[1].off?.toFixed?.(2),
    'held',
    q[1].held,
    'lane',
    q[1].lane.way === w0,
    'half',
    r.speed.toFixed(2),
  );
});
let w0 = null;
// ---- 1. a car that has stopped in the traffic near me
play.enter('foot', { x: X, z: Z });
go(0.5);
const pick = () =>
  [...sim.cars]
    .filter((v) => v.k !== 'moto' && v.v < 0.2 && v.rx !== undefined)
    .map((v) => [Math.hypot((v.x + v.rx) / 2 - X, -(v.y + v.ry) / 2 - Z), v])
    .sort((a, b) => a[0] - b[0])[0];
let c = null;
for (let k = 0; k < 60 && !(c && c[0] < 150); k++) {
  go(1);
  c = pick();
}
console.log('stopped car at', c && c[0].toFixed(0), c && c[1].k);
const v = c[1];
w0 = v.lane.way;
const cx = (v.x + v.rx) / 2,
  cz = -(v.y + v.ry) / 2;
solid.load(cx, cz, 70);
play.enter('foot', { x: cx + Math.sin(v.an) * -2.2, z: cz - Math.cos(v.an) * 2.2, y: 0.05, yaw: 0 });
go(0.1);
console.log('offer', play.offer && play.offer.id, 'v', v.v.toFixed(2));
go(1 / 30, { use: true });
runPlain();
for (let i = 0; i < 9; i++) {
  go(0.6);
  runPlain();
  tell('hail ' + i);
}
console.log('car left the traffic', !sim.cars.has(v), 'stands', V.stands.length, V.stands[0]?.id);
// ---- 2. drive with the lane, then stand in it: do they queue, hoot, go round?
if (play.mode === 'drive') {
  go(1.5, { gas: 0.6 });
  tell('drove');
  const at = { x: play.me.x, z: play.me.z };
  for (let i = 0; i < 10; i++) {
    go(3, { brake: true });
    const near = [...sim.cars].filter((q) => Math.hypot((q.x + q.rx) / 2 - at.x, -(q.y + q.ry) / 2 - at.z) < 30);
    console.log(
      '  wait',
      i * 3,
      'near',
      near.length,
      'halted',
      near.filter((q) => q.v < 0.3).length,
      'hoots',
      hoots,
      'overlap',
      near.filter((q) => Math.hypot((q.x + q.rx) / 2 - at.x, -(q.y + q.ry) / 2 - at.z) < 2.2).length,
    );
  }
}
process.exit(0);
