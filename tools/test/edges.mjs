// node tools/test/edges.mjs : where two tiles of the land meet, every 20 km, the ground goes on without a step.
// Says `edges ok`. ALL=1: every tile, which takes a quarter of an hour
import assert from 'node:assert/strict';
import { geo } from '../../js/land/frame.js';
import * as H from '../../js/land/height.js';
import { hash } from '../../js/land/noise.js';
import './city.mjs'; // files from the disk
const S = 20000,
  bad = [];
let n = 0,
  pairs = 0;
// across: the line between a tile and its eastern neighbour, else its northern one
async function line(A, B, across) {
  const E0 = H.WEST + (A + (across ? 1 : 0)) * S,
    N0 = H.SOUTH + (B + (across ? 0 : 1)) * S;
  await H.need(E0 - 50, N0 - 50, E0 + (across ? 50 : S), N0 + (across ? S : 50));
  if (!H.tile(A, B) || !H.tile(A + (across ? 1 : 0), B + (across ? 0 : 1))) return;
  pairs++;
  for (let m = 10; m < S; m += 40) {
    const [E, N, e, u] = across ? [E0, N0 + m, 0.02, 0] : [E0 + m, N0, 0, 0.02];
    // a wall made by nature may stand on the line as well: what counts is a step that is greater than what the ground does next to it
    const at = (k) => H.sample(E + e * k, N + u * k, 0),
      jump = Math.abs(at(1) - at(-1)) - 2 * Math.max(Math.abs(at(3) - at(1)), Math.abs(at(-1) - at(-3)));
    n++;
    if (jump > 0.5) bad.push(`${E} ${N}: ${jump.toFixed(1)} m`);
  }
}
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
const some = [];
for (let A = -14; A < 28; A++) for (let B = -34; B < 45; B++) if (hash(A, B, 5) < (process.env.ALL ? 1 : 0.06)) some.push([A, B]);
for (const [A, B] of some) (await line(A, B, true), await line(A, B, false));
console.log(`${pairs} edges, ${n} places, ${bad.length} steps`, bad.slice(0, 100).join('  '));
assert(pairs > 5, 'no tiles to be tested');
// (between two fields there is a real one now and then, and it may lie on the line)
assert(bad.length <= n / 5000, 'the ground has a step between two tiles');
// nor does it have one along the lines of its own grid: gullies() did, in every hill
const D = S / 1024,
  E1 = -251500,
  N1 = 490170;
await H.need(E1, N1, E1 + 4000, N1 + 4000);
let cuts = 0;
for (let a = 0; a < 200; a++)
  for (let j = 0; j < 40; j++) {
    const x = H.WEST + (Math.round((E1 - H.WEST) / D) + a) * D,
      f = (k) => H.sample(x + 0.02 * k, N1 + j * 90 + 3, 0);
    if (Math.abs(f(1) - f(-1)) - 2 * Math.max(Math.abs(f(3) - f(1)), Math.abs(f(-1) - f(-3))) > 0.2) cuts++;
  }
assert(cuts <= 4, `${cuts} of 8000 places on the grid are steps`);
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
console.log('edges ok');
