// node tools/test/roadtrees.mjs : no tree on a road, also where the road lies in the map tile next door (a village in Isan at the edge of its tile)
import assert from 'node:assert/strict';
import './city.mjs';
import * as H from '../../js/land/height.js';
import { woods, CELL } from '../../js/land/woods.js';
import { mapIndex, mapTile, has } from '../../js/land/mapfiles.js';
import { geo } from '../../js/land/frame.js';
await mapIndex(new URL('../../th/map/', import.meta.url).href);
const [E, N] = geo(103.454, 14.928),
  A = Math.floor((E - H.WEST) / 5000),
  B = Math.floor((N - H.SOUTH) / 5000),
  roads = [];
let next = 0;
for (let b = B - 1; b <= B + 1; b++)
  for (let a = A - 1; a <= A + 1; a++) {
    const T = has(a, b) && (await mapTile(a, b));
    if (!T) continue;
    for (let k = 0, r = 0, v = 0; k < 16; k++)
      for (let i = 0; i < T.c[k][5]; i++, r++) {
        const X = H.WEST + a * 5000 + ((k % 4) + 0.5) * 1250,
          Y = H.SOUTH + b * 5000 + ((k >> 2) + 0.5) * 1250;
        for (let j = 1; j < T.rn[r]; j++) {
          const p = [X + T.rx[v + j - 1] / 10, Y + T.ry[v + j - 1] / 10, X + T.rx[v + j] / 10, Y + T.ry[v + j] / 10];
          if (Math.hypot(p[0] - E, p[1] - N) > 1800) continue;
          if (!(T.rf[r] & (4 | 16 | 32))) roads.push([...p, T.rw[r] / 20]);
          if (b !== B && Math.max(p[1], p[3]) > H.SOUTH + B * 5000 && Math.min(p[1], p[3]) < H.SOUTH + (B + 1) * 5000) next++;
        }
        v += T.rn[r];
      }
  }
assert(next > 0, 'a road of the tile next door comes in here');
const a0 = Math.floor((E - H.WEST) / CELL),
  b0 = Math.floor((N - H.SOUTH) / CELL);
let trees = 0,
  on = 0;
for (let b = b0 - 1; b <= b0 + 1; b++)
  for (let a = a0 - 1; a <= a0 + 1; a++) {
    const w = await woods({ a, b });
    for (let i = 0; i < w.n * 4; i += 4) {
      const e = H.WEST + (a + w.t[i] / 65535) * CELL,
        n = H.SOUTH + (b + w.t[i + 1] / 65535) * CELL;
      trees++;
      for (const [ax, ay, bx, by, r] of roads) {
        const dx = bx - ax,
          dy = by - ay,
          t = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1e-6)));
        if (Math.hypot(e - ax - t * dx, n - ay - t * dy) < r - 0.3) {
          on++;
          break;
        }
      }
    }
  }
assert(trees > 1000, 'trees: ' + trees);
assert.equal(on, 0, on + ' trees on a road');
console.log('roadtrees ok:', trees, 'trees,', roads.length, 'pieces of road');
process.exit(0);
