// node tools/test/mapfiles.mjs [folder] [--all] : reads the country's map tiles as the engine does and checks counts and known places;
// --all unpacks every single one, which takes a minute
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { mapIndex, has, mapTile, fileOf, unpack } from '../../js/land/mapfiles.js';
import { bytes } from '../../js/data.js';

const base = (process.argv.slice(2).find((v) => v !== '--all') || new URL('../../th', import.meta.url).pathname) + '/map/';
globalThis.fetch = async (url) => new Response(await readFile(url)); // files instead of a server

const index = await mapIndex(base);
const tileAt = (lon, lat) => geo(lon, lat).map((v, i) => Math.floor((v + [25500, 30000][i]) / 5000));
// what lies in the tile of a place, in country metres
async function look(lon, lat) {
  const [a, b] = tileAt(lon, lat);
  if (!has(a, b)) return null;
  const t = await mapTile(a, b);
  const sum = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => t.c.reduce((s, c) => s + c[k], 0));
  assert.equal(t.c.length, 16);
  assert.equal(t.bx.length, sum[0] + sum[1] + sum[2], `${a}_${b} boxes`);
  for (const k of ['by', 'bl', 'bw', 'ba', 'bh', 'bb', 'bk', 'bc']) assert.equal(t[k].length, t.bx.length, k);
  assert.equal(t.pr.length, sum[3], 'outlines');
  assert.equal(t.px.length, sum[4], 'points of outlines');
  assert.equal(t.rn.length, sum[5], 'roads');
  assert.equal(t.rx.length, sum[6], 'points of roads');
  assert.equal(t.tx.length, sum[7], 'trees');
  assert.equal(t.bu.length, t.bk.length, 'uses');
  assert.equal(t.pu.length, t.pk.length, 'uses of outlines');
  assert(t.bu.every((v) => v < 14) && t.pu.every((v) => v < 14), 'a use nobody knows');
  const spots = t.c.reduce((s, c) => s + (c[8] || 0), 0);
  for (const k of ['sx', 'sy', 'sk', 'sq']) assert.equal(t[k].length, spots, k);
  assert(
    t.sk.every((v) => v > 0 && v < 12),
    'a point of no known kind',
  );
  assert(t.sq.every((v) => v <= t.names.length) && t.rq.every((v) => v <= t.names.length), 'names');
  assert.equal(
    t.rn.reduce((s, n) => s + n, 0),
    t.rx.length,
  );
  assert.equal(
    t.rn.reduce((s, n, i) => s + (t.rf[i] & 4 ? n : 0), 0),
    t.rh.length,
    'heights',
  );
  const roads = [];
  for (let k = 0, i = 0, p = 0; k < 16; k++)
    for (let n = t.c[k][5]; n--; i++) {
      const line = [];
      for (let m = t.rn[i]; m--; p++)
        line.push([
          -25500 + 5000 * a + (k % 4) * 1250 + 625 + t.rx[p] / 10,
          -30000 + 5000 * b + (k >> 2) * 1250 + 625 + t.ry[p] / 10,
        ]);
      roads.push({ line, c: t.rc[i], f: t.rf[i], w: t.rw[i] / 10, name: t.rq[i] ? t.names[t.rq[i] - 1] : null });
    }
  for (const r of roads)
    for (const [x, y] of r.line)
      assert(
        Math.abs(x + 25500 - 5000 * a - 2500) < 6000 && Math.abs(y + 30000 - 5000 * b - 2500) < 6000,
        'a road far out of its tile',
      );
  return { a, b, t, sum, roads };
}
const named = (q, text) => q.roads.some((r) => r.name?.some((s) => s.includes(text)));

let n = 0;
const places = [
  // lon, lat, least number of buildings, name of a road, number of a road
  ['Chiang Mai, the old town', 98.987, 18.788, 12000, 'Ratchadamnoen'],
  ['Phuket old town', 98.388, 7.884, 9000, 'Thalang'],
  ['Pattaya', 100.892, 12.935, 15000, 'Pattaya'],
  ['Hat Yai', 100.47, 7.006, 9000, ''],
  ['Khon Kaen', 102.83, 16.43, 9000, ''],
];
for (const [what, lon, lat, least, road] of places) {
  const q = await look(lon, lat);
  if (!q) {
    console.log('  not made yet:', what);
    continue;
  }
  n++;
  assert(q.sum[0] + q.sum[1] + q.sum[2] + q.sum[3] > least, `${what}: only ${q.sum}`);
  if (road) assert(named(q, road), `${what}: no road called ${road}`);
  const h = [...q.t.bh, ...q.t.ph].map((v) => v / 20).sort((x, y) => x - y);
  assert(h[0] >= 2 && h[h.length >> 1] > 3 && h[h.length >> 1] < 9, `${what}: heights ${h[0]} ${h[h.length >> 1]}`);
  console.log(`  ${what}: tile ${q.a}_${q.b} in ${fileOf(q.a, q.b)}.png, ${q.sum}, highest ${h.at(-1)} m, ${q.t.bytes} bytes`);
}
assert(!has(4, 6), 'Bangkok has its own tiles');
// Bangkok's own tiles and the country's: every square along the seam has one of the two, and no road stands in both
const own = (a, b) => a > 0 && a < 14 && b >= 0 && b < 11 && !(b === 0 && a >= 12);
for (let a = 0; a < 14; a++) for (let b = 0; b < 12; b++) assert.equal(has(a, b), !own(a, b), `tile ${a}_${b}`);
const middles = (t, a, b) => {
  const out = [];
  for (let k = 0, i = 0, p = 0; k < 16; k++)
    for (let n = t.c[k][5]; n--; i++) {
      const x = [],
        y = [];
      for (let m = t.rn[i]; m--; p++) {
        x.push((a * 4 + (k % 4)) * 1250 + 625 + t.rx[p] / 10);
        y.push((b * 4 + (k >> 2)) * 1250 + 625 + t.ry[p] / 10);
      }
      for (let j = 1; j < x.length; j++)
        for (let u = 0.25; u < 1; u += 0.5) out.push([x[j - 1] + (x[j] - x[j - 1]) * u, y[j - 1] + (y[j] - y[j - 1]) * u]);
    }
  return out;
};
let same = 0,
  all = 0;
for (const [a, b, c, d] of [
  [0, 5, 1, 5],
  [6, 11, 6, 10],
  [11, 11, 11, 10],
]) {
  const here = middles(await mapTile(a, b), a, b),
    there = new Set(
      middles(unpack(await bytes(new URL(`../../data/t${c}_${d}.png`, import.meta.url).pathname)), c, d).map(
        (q) => q.map(Math.round) + '',
      ),
    );
  for (const [x, y] of here) {
    all++;
    if (there.has([Math.round(x), Math.round(y)] + '')) same++;
  }
}
assert(same < all / 1000, `${same} of ${all} points of roads along the seam are drawn twice`);
console.log(`  the seam to Bangkok: ${same} of ${all} points of roads twice`);
assert(!has(-60, 0), 'nothing in the Andaman sea');
assert.equal(await mapTile(-60, 0), null);
// neighbours in the same file cost nothing
const land = Object.entries(index.land).find(([, [m, c]]) => c === 16 && (m & 3) === 3);
if (land) {
  const [A, B] = land[0].split('_').map(Number);
  const first = await mapTile(4 * A, 4 * B),
    second = await mapTile(4 * A + 1, 4 * B);
  assert(first.bytes > 0 && second.bytes === 0);
}
if (process.argv.includes('--all')) {
  let tiles = 0,
    houses = 0;
  for (const [k, [mask]] of Object.entries(index.land))
    for (let i = 0; i < 16; i++) {
      if (!((mask >> i) & 1)) continue;
      const [A, B] = k.split('_').map(Number),
        t = await mapTile(A * 4 + (i & 3), B * 4 + (i >> 2)),
        sum = (j) => t.c.reduce((s, c) => s + c[j], 0);
      assert.equal(t.bx.length, sum(0) + sum(1) + sum(2), k);
      for (const [name, j] of Object.entries({ pr: 3, px: 4, rn: 5, rx: 6, tx: 7 }))
        assert.equal(t[name].length, sum(j), `${k} ${name}`);
      tiles++;
      houses += t.bx.length + t.pr.length;
    }
  console.log(`  all ${tiles} tiles unpacked, ${houses} houses`);
}
console.log(`map files ok: ${Object.keys(index.land).length} land tiles, ${n} places checked`);
