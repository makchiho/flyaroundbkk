// node tools/test/streaming.mjs : which tiles are held during an hour on the road, on a phone and on a big machine, and when the frame moves
import assert from 'node:assert/strict';
globalThis.document ??= { baseURI: 'file:///' };
const { STRIP } = await import('../../js/border.js'),
  { around, own, pretend, past, wanted } = await import('../../js/country.js'),
  { O, SIDE, geo, leaving, toCountry, toScene } = await import('../../js/land/frame.js');
pretend({ has: () => true }); // the worst case: something everywhere
const mid = (k) => k.split('_').map((v, i) => +v * 5000 + [-25500, -30000][i] + 2500);
assert(own(1, 0) && own(11, 0) && own(13, 1) && own(13, 10) && !own(-1, 0) && !own(14, 0) && !own(0, 12));
for (const [a, b] of [[0, 0], [0, 5], [5, 11], [12, 0], [13, 0]]) assert.equal(own(a, b), !STRIP); // prettier-ignore
if (STRIP) process.exit((console.log('streaming ok, with the strip'), 0)); // the rest counts squares of the old border
// keys of squares on both sides of nought
const keys = new Set();
around(-25500, -30000, 4000, (k) => keys.add(k));
assert.deepEqual([...keys].sort(), ['-1_-1', '-1_0', '0_-1']); // and 0_0 is Bangkok's own
// Bangkok to Chiang Mai as the crow flies, 120 km/h with a look back every now and then
const [E1, N1] = geo(98.9867, 18.7883),
  way = Math.hypot(E1, N1);
for (const [name, R] of [
  ['phone', 4200],
  ['desk', 9000],
]) {
  // prettier-ignore
  const held = new Map(); // key -> when it was let go of last
  let most = 0,
    brought = 0,
    twice = 0,
    frames = 0;
  const gone = new Set();
  O.x = O.z = 0;
  for (let s = 0; s < way; s += 40) {
    const E = (E1 * s) / way + 300 * Math.sin(s / 700),
      N = (N1 * s) / way + 300 * Math.cos(s / 500),
      [x, z] = toScene(E, N),
      to = leaving(x, z);
    if (to) {
      const before = toCountry(x, z);
      O.x = to.x;
      O.z = to.z;
      const now = toScene(...before);
      assert(Math.max(...now.map(Math.abs)) <= SIDE / 2, 'the eye is well inside the new frame');
      assert(!leaving(...now), 'and stays there');
      frames++;
    }
    around(E, N, R + 3200, (k, d) => {
      if (!wanted(d, R) || held.has(k)) return;
      held.set(k, s);
      brought++;
      if (gone.has(k)) twice++;
    });
    for (const k of held.keys()) {
      const [e, n] = mid(k);
      if (past(Math.hypot(e - E, n - N), R)) (held.delete(k), gone.add(k));
    }
    most = Math.max(most, held.size);
  }
  console.log(
    `${name}: ${(way / 1000).toFixed(0)} km, ${brought} tiles brought, never more than ${most} held, ${twice} brought twice, ${frames} frames`,
  );
  assert(most <= (R < 5000 ? 13 : 32) && !twice && frames <= 9);
}
console.log('streaming ok');
