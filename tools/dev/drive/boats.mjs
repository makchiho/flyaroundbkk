// a pier: what is moored, each boat driven off, out into the water
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/boats.mjs   (from the checkout)
import { play, solid, walk, V, Tr, X, Z, go, tell, drive, camera, hooks, geo, toScene } from './game.mjs';
const { runPlain } = await import(new URL('../../../js/hooks.js', import.meta.url).href);
play.on('hint', (h) => console.log('hint', h.en));
play.on('bump', (p) => p > 0.2 && console.log('bump', p.toFixed(2)));
const { CITY } = await import(new URL('../../../js/city.js', import.meta.url).href);
const ps = CITY.piers.map(([e, n]) => [Math.hypot(e - X, -n - Z), e, n]).sort((a, b) => a[0] - b[0]);
console.log('nearest pier', ps[0].map((q) => q.toFixed(0)).join(' '));
const [, e, n] = ps[0];
const [px, pz] = toScene(e, n);
play.enter('foot', { x: px, z: pz });
play.me.x = px;
play.me.z = pz;
solid.load(px, pz, 90);
go(4);
tell('pier');
console.log(
  V.stands.map((s) => s.id + ' ' + (s.x - play.me.x).toFixed(1) + ' ' + s.y.toFixed(2) + ' ' + (s.z - play.me.z).toFixed(1)),
);
for (const id of ['longtail', 'speedboat', 'jetski']) {
  let s = V.stands.find((s) => s.id === id);
  if (s) {
    const b = V.near(s.x, s.y + 0.5, s.z, 8);
    console.log(
      'near',
      b && b.ride.id,
      b && b.door.map((q, k) => (q - [play.me.x, play.me.y, play.me.z][k]).toFixed(1)).join(' '),
    );
    play.enter('drive', { ride: b.ride });
  } else play.enter('drive', { ride: id, x: px, z: pz });
  runPlain();
  go(1.2);
  runPlain();
  go(1);
  tell(id);
  if (play.mode !== 'drive') continue;
  go(3, { gas: 1 });
  tell(' gas');
  go(3, { gas: 1 });
  tell(' gas');
  go(2, { gas: 0.8, steer: 0.6 });
  tell(' steer');
  console.log(JSON.stringify(M.camera()).slice(0, 260));
  go(0.034, { use: true });
  go(8);
  tell(' out');
}
process.exit(0);
