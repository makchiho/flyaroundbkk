// walks up to a parked saloon in Yaowarat, round its corners to the door, gets in, drives, brakes
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/getin.mjs   (from the checkout)
import { play, solid, walk, V, Tr, X, Z, go, tell, drive, camera } from './game.mjs';
solid.load(X, Z, 90);
const q = solid.street(X, Z, 60);
console.log('street', q && [q.x - X, q.z - Z, q.dx, q.dz, q.half].map((n) => +n.toFixed(2)).join(' '));
const a = Math.atan2(-q.dz, q.dx),
  w = -(q.half - 1);
const car = {
  x: q.x - q.dz * w,
  z: q.z + q.dx * w,
  y: solid.ground(q.x, q.z, 0).y,
  a,
  k: 0,
  vr: 0,
  tone: 0,
  sd: 0.3,
  col: [0.5, 0.1, 0.1],
  m: 'sedan',
};
Tr.parked.set('a', [car]);
play.enter('foot', { x: car.x - Math.cos(a) * 4, z: car.z + Math.sin(a) * 4, y: car.y, yaw: Math.PI / 2 - a });
go(0.3);
tell('beside');
console.log('offer', play.offer?.id);
go(0.05, { use: true });
for (let i = 0; i < 8; i++) {
  (await import(new URL('../../../js/hooks.js', import.meta.url).href)).runPlain();
  go(0.5);
  tell('in ' + i);
}
const { hooks } = await import(new URL('../../../js/hooks.js', import.meta.url).href);
console.log(Object.keys(hooks).join());
const m = await import(new URL('../../../js/hooks.js', import.meta.url).href);
console.log(Object.keys(m).join());
for (let i = 0; i < 6; i++) {
  m.runPlain();
  go(0.5, { gas: 1 });
  tell('gas ' + i);
}
const c = play.ride && camera;
go(0.5, { view: true });
go(0.5, { view: true });
tell('view');
process.exit(0);
