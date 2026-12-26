// plan of the water round a moored long-tail, o = ahead of it
// node --import ./tools/dev/drive/hook-game.mjs tools/dev/drive/pier.mjs   (from the checkout)
import { map } from './map.mjs';
import { play, solid, V, go, toScene } from './game.mjs';
const [px, pz] = toScene(-2757, -700);
play.me.x = px;
play.me.z = pz;
solid.load(px, pz, 120);
play.enter('foot', { x: px, z: pz, y: 0.05, yaw: 0 });
go(4);
const s = V.stands.find((s) => s.id === 'longtail');
if (!s) {
  console.log('none');
  process.exit();
}
const S = s.S,
  D = [0, 0, 0];
console.log('size', S.size, 'a', s.a.toFixed(2));
console.log(
  map(solid, s.x, s.z, 17, 1, -1.6, [s.x, s.z], (x, z) => {
    for (let u = -S.size[0] / 2; u <= S.size[0] / 2 + 12; u += 0.5)
      if (Math.abs(s.x + Math.cos(s.a) * u - x) < 0.5 && Math.abs(s.z - Math.sin(s.a) * u - z) < 0.5) return true;
  }),
);
for (let d = 0; d < 30; d += 2) {
  const x = s.x + Math.cos(s.a) * d,
    z = s.z - Math.sin(s.a) * d;
  const g = solid.ground(x, z, -0.6);
  const r = [0.2, 0.9].map((q) =>
    solid
      .push(x, z, q, -1.6, 1.4, D, false)
      .slice(0, 2)
      .map((e) => e.toFixed(2))
      .join('/'),
  );
  console.log(d, 'ray', solid.ray(s.x, -1.1, s.z, x, -1.1, z, 0).toFixed(2), 'water', g.water, 'y', g.y.toFixed(2), r.join('  '));
}
process.exit(0);
