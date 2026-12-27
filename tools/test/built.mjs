// node tools/test/built.mjs : roads that run on across the border of a map tile are known on the other side too, so that no tree and no rock
// stands on them there (js/land/built.js). Looks round Pai Canyon, where route 1095 does that. Says `built ok`
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(new URL(String(u).split('?')[0], root)), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
const { mapIndex, mapTile, has } = await import('../../js/land/mapfiles.js'),
  { built, ROAD, TRACK } = await import('../../js/land/built.js'),
  { WEST, SOUTH } = await import('../../js/land/height.js');
await mapIndex(new URL('th/map/', root).href);
const A = -40,
  B = 129; // the tile whose roads reach over
if (!has(A, B)) {
  console.log('no map here: run tools/dev/setup.sh first');
  process.exit(0);
}
const T = await mapTile(A, B);
let n = 0,
  missing = 0,
  v = 0,
  road = 0;
for (let k = 0; k < 16; k++)
  for (let i = 0; i < T.c[k][5]; i++, road++) {
    for (let j = v; j < v + T.rn[road] - 1; j++) {
      // the middle of each stretch, in country metres
      const E = WEST + A * 5000 + ((k % 4) + 0.5) * 1250 + (T.rx[j] + T.rx[j + 1]) / 20,
        N = SOUTH + B * 5000 + ((k >> 2) + 0.5) * 1250 + (T.ry[j] + T.ry[j + 1]) / 20;
      if (N > SOUTH + B * 5000 - 3 || T.rf[road] & (4 | 16 | 32) || E < WEST + A * 5000 || E > WEST + (A + 1) * 5000) continue;
      n++;
      const on = await built(E - 5, N - 5, E + 5, N + 5);
      if (!on || on(E, N) < Math.min(ROAD, TRACK)) missing++;
    }
    v += T.rn[road];
  }
assert(n > 5, `only ${n} places beyond the border`);
assert.equal(missing, 0, `${missing} of ${n} places on a road are unknown beyond the border`);
console.log(`built ok, ${n} places`);
