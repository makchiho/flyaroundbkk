// node tools/test/names.mjs [folder] : reads provinces, districts, places, the road network and the extra files of the country as the engine does
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { geo } from '../../js/land/frame.js';
import { placesAt, areas, places, placesOf, within } from '../../js/land/placefiles.js';
import { extraAt, extra } from '../../js/land/extrafiles.js';
import { net } from '../../js/land/netfiles.js';

const th = (process.argv[2] || new URL('../../th', import.meta.url).pathname) + '/';
globalThis.fetch = async (url) => new Response(await readFile(url)); // files instead of a server
const there = (f) =>
  readFile(th + f).then(
    () => true,
    () => false,
  );

placesAt(th);
if (await there('areas.png')) {
  const { provinces, districts, where } = await areas();
  assert.equal(provinces.length, 77);
  assert.equal(districts.length, 928);
  for (const [lon, lat, province, district] of [
    [100.4927, 13.7563, 'Bangkok', 'Phra Nakhon'],
    [98.9936, 18.7877, 'Chiang Mai', 'Mueang Chiang Mai'],
    [98.2963, 7.8965, 'Phuket', 'Kathu'],
    [100.0636, 9.5357, 'Surat Thani', 'Ko Samui'],
    [102.8347, 16.4322, 'Khon Kaen', 'Mueang Khon Kaen'],
    [98.4403, 19.3584, 'Mae Hong Son', 'Pai'],
    [101.2804, 6.5411, 'Yala', 'Mueang Yala'],
  ]) {
    const d = districts[where(...geo(lon, lat))];
    assert(d, `nothing at ${lon}, ${lat}`);
    assert.equal(`${d.en}, ${provinces[d.province].en}`, `${district}, ${province}`);
    assert(within(provinces[d.province], ...geo(lon, lat)), 'the province lies elsewhere');
  }
  // neighbours meet without a gap and without lying on each other
  let none = 0,
    twice = 0,
    all = 0;
  for (let i = 0; i < 4000; i++) {
    const [x, y] = [-200000 + ((i * 7919) % 400000), -100000 + ((i * 104729) % 800000)];
    if (!provinces.some((p) => within(p, x, y))) continue;
    all++;
    const n = districts.filter((d) => within(d, x, y)).length;
    none += n === 0;
    twice += n > 1;
  }
  assert(all > 1000 && none + twice < all * 0.002, `${none} gaps and ${twice} overlaps at ${all} places`);
  console.log(
    `areas ok: ${all} places looked up, ${none} gaps, ${twice} overlaps, ${districts.filter((d) => !d.th).length} districts without a name`,
  );
}
if (await there('places.png')) {
  const all = await places();
  const find = (kind, name) => all.find((r) => r[4] === kind && r[0].includes(name));
  for (const [kind, name] of [
    ['capital', 'Chiang Mai'],
    ['airport', 'Suvarnabhumi'],
    ['island', 'Ko Samui'],
    ['peak', 'Doi Inthanon'],
    ['beach', 'Patong'],
    ['park', 'Khao Yai'],
    ['waterfall', 'Thi Lo Su'],
    ['station', 'Hat Yai'],
    ['wat', 'Wat Pho'],
    ['wat', 'Wat Phra That Doi Suthep'],
    ['historic', 'Phanom Rung'],
  ])
    assert(find(kind, name), `no ${kind} called ${name}`);
  for (const r of all) assert(r[6] >= 0 && r[6] < 77 && r[5] >= 0 && r[5] <= 9 && (r[0] || r[1]), String(r));
  const near = await placesOf(-8, 29);
  assert(near.filter((r) => r[4] === 'wat').length > 100, 'temples in Chiang Mai');
  assert(
    near.filter((r) => r[4] === 'fuel' || r[4] === 'shop').every((r) => !r[0] && !r[1]),
    'brands',
  );
  assert.equal(await placesOf(-60, 0), null);
  console.log(`places ok: ${all.length} for the country, ${near.length} in Chiang Mai's land tile`);
}
if (await there('net/main.png')) {
  const main = await net(th + 'net/main.png'),
    tile = await net(th + 'net/-8_29.png'),
    at = new Set();
  for (let i = 0; i < tile.nodes; i++) at.add(tile.x[i] * 1e8 + tile.y[i]);
  let here = 0,
    both = 0;
  const [W, S] = [(-25500 - 8 * 20000) * 10, (-30000 + 29 * 20000) * 10];
  for (let i = 0; i < main.nodes; i++)
    if (main.x[i] > W && main.x[i] < W + 2e5 && main.y[i] > S && main.y[i] < S + 2e5) {
      here++;
      both += at.has(main.x[i] * 1e8 + main.y[i]);
    }
  assert(here > 200 && both > here * 0.995, `${both} of ${here} nodes of the main graph are nodes of the tile`);
  // from Bangkok one gets nearly everywhere
  const next = Array.from({ length: main.nodes }, () => []);
  for (let e = 0; e < main.edges; e++) {
    next[main.from[e]].push(main.to[e]);
    if (!(main.flags[e] & 2)) next[main.to[e]].push(main.from[e]);
  }
  const seen = new Uint8Array(main.nodes);
  let best = 0;
  for (let i = 0; i < main.nodes; i++) if (Math.hypot(main.x[i], main.y[i]) < Math.hypot(main.x[best], main.y[best])) best = i;
  const todo = [best];
  let n = (seen[best] = 1);
  while (todo.length) for (const i of next[todo.pop()]) if (!seen[i]) ((seen[i] = 1), n++, todo.push(i));
  assert(n > main.nodes * 0.93, `only ${n} of ${main.nodes} junctions can be reached`);
  console.log(
    `network ok: ${main.nodes} junctions, ${main.edges} stretches of main roads, ${((n / main.nodes) * 100).toFixed(1)} % reached from Bangkok`,
  );
}
if (await there('extra/index.json')) {
  extraAt(th + 'extra/');
  const [x, y] = geo(98.9626, 18.7668),
    L = await extra(Math.floor((x + 25500) / 20000), Math.floor((y + 30000) / 20000)),
    run = L.find((r) => r.kind === 'runway');
  assert(run && run.width >= 30, "Chiang Mai's runway");
  assert(Math.hypot(run.xy[0] - x, run.xy[1] - y) < 4000);
  console.log(`extra ok: ${L.length} things in Chiang Mai's land tile`);
}
