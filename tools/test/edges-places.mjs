// node tools/test/edges-places.mjs : what the ground must keep at places where it was wrong once: level rice, towns by the sea, hills, cliffs, ponds.
// Says `places ok`. The other half of tools/test/edges.mjs, so that the two can run side by side
import assert from 'node:assert/strict';
import { geo } from '../../js/land/frame.js';
import * as H from '../../js/land/height.js';
import './city.mjs'; // files from the disk
// Flooded rice is level, also 490 m above the sea (near Pai, on a slope): once the terraces there were tilted, and the water lay on mounds
{
  const E0 = -222035,
    N0 = 614500;
  await H.need(E0 - 60, N0 - 60, E0 + 60, N0 + 60);
  let level = 0,
    all = 0;
  for (let y = -40; y < 40; y++)
    for (let x = -40; x < 40; x++, all++) {
      const h = H.sample(E0 + x, N0 + y, 0);
      if (Math.hypot(H.sample(E0 + x + 0.2, N0 + y, 0) - h, H.sample(E0 + x, N0 + y + 0.2, 0) - h) / 0.2 < 0.02) level++;
    }
  assert(level / all > 0.5, `only ${((100 * level) / all).toFixed()} % of the paddies near Pai are level`);
}
// Towns by the sea go up from it as a ramp: Nathon stood on a wall of 30 m, the guest houses of Ko Samet on tree tops (13 m in the middle)
for (const [town, E0, N0, most] of [
  ['Nathon', -62750, -466000, 9],
  ['Hat Sai Kaeo', 102400, -129700, 7],
]) {
  await H.need(E0 - 300, N0 - 300, E0 + 300, N0 + 300);
  const h = [];
  for (let y = -300; y <= 300; y += 20)
    for (let x = -300; x <= 300; x += 20) {
      const is = H.sample(E0 + x, N0 + y, 0);
      if (H.S.water === null && H.S.shore > -200 && [6, 25, 26].includes(H.kind(E0 + x, N0 + y))) h.push(is);
    }
  h.sort((a, b) => a - b);
  const middle = h[h.length >> 1];
  assert(h.length > 20 && middle < most, `${town}: ${h.length} places in the town, half of them above ${middle?.toFixed(1)} m`);
}
// but the hills by the sea stay: the first version made a flat of the one at Pattaya, with a wall of 50 m behind it
for (const [hill, E, N, least] of [
  ['Pattaya', 36875, -90583, 45],
  ['Phi Phi', -189980, -664600, 30],
  ['Samila', 9850, -722768, 45],
]) {
  await H.need(E, N, E, N);
  const is = H.sample(E, N, 0);
  assert(is > least, `the hill at ${hill} is only ${is.toFixed()} m high`);
}
// no field stands over its neighbour like a table: near Pai they did, by up to 2.8 m
{
  const [E, N] = geo(98.4616, 19.3036);
  await H.need(E - 420, N - 420, E + 420, N + 420);
  assert(H.ready(E, N), 'the tile of Pai is missing');
  let most = 0,
    at = '';
  for (let y = -400; y < 400; y += 2)
    for (let x = -400; x < 400; x++) {
      if (H.kind(E + x, N + y) !== 5 || H.kind(E + x + 1, N + y) !== 5) continue;
      const d = Math.abs(H.sample(E + x, N + y) - H.sample(E + x + 1, N + y));
      if (d > most) [most, at] = [d, `${x} ${y}`];
    }
  assert(most < 1.05, `a step of ${most.toFixed(2)} m within one metre of a field near Pai, at ${at}`);
}
// the dark shade of cliffs by the sea is no pond, and the sea at their foot lies flat; but a shrimp pond stays
for (const [name, lon, lat] of [
  ['Ko Muk', 99.28729, 7.37419],
  ['Phi Phi', 98.774, 7.74],
]) {
  const [E, N] = geo(lon, lat);
  await H.need(E, N, E, N);
  assert(H.ready(E, N), 'the tile is missing: ' + name);
  for (let y = -1500; y < 1500; y += 12)
    for (let x = -1500; x < 1500; x += 12) {
      H.sample(E + x, N + y);
      const what = H.S.water > 0.15 ? H.waterKind(E + x, N + y) : 0;
      assert(what === 0 || what === 2 || what === 4, `${name}: water of kind ${what} at ${H.S.water} m, ${x} ${y}`);
    }
}
{
  const [E, N] = geo(99.32, 7.5);
  await H.need(E, N, E, N);
  let ponds = 0;
  for (let y = -1500; y < 1500; y += 12)
    for (let x = -1500; x < 1500; x += 12) if (H.sample(E + x, N + y) < H.S.water && H.waterKind(E + x, N + y) === 5) ponds++;
  assert(ponds > 100, ponds + ' points of the ponds of Pak Meng');
}
console.log('places ok');
