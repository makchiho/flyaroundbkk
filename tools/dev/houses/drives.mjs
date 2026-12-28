// node tools/dev/houses/drives.mjs : three long ways by car for tools/dev/fast/bench.cjs --ways tools/dev/houses/drives.json; as tools/dev/fast/ways.mjs
// { place: { car: [E, N, ...], foot: [E, N, ...] } }, country metres, whole ones
import { readFile, writeFile } from 'node:fs/promises';
import { geo } from '../../../js/land/frame.js';
import { find } from '../../../js/play/route.js';
import { joined, landOf } from '../../../js/play/hud/nets.js';
import { net } from '../../../js/land/netfiles.js';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (url) => new Response(await readFile(new URL(String(url).split('?')[0], root)));
// longitude, latitude of both ends, to drive and to walk
const WAYS = {
  yaowarat: { car: [100.5168, 13.7378, 100.4915, 13.7445] }, // Hua Lamphong, the neon street, Wang Burapha, the river
  oldtown: { car: [100.5128, 13.7585, 100.4925, 13.744] }, // Phan Fa to Wat Pho
  hatyai: { car: [100.4722, 7.0145, 100.4775, 6.985] }, // from the north through the town
};
const out = {};
for (const [name, W] of Object.entries(WAYS)) {
  out[name] = { ref: W.car.slice(0, 2) };
  for (const [by, ends] of Object.entries(W)) {
    if (!ends) {
      const L = out[name].car;
      let i = L.length - 2;
      for (let l = 0; l < 1000; i -= 2) l += Math.hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]);
      out[name][by] = L.slice(i);
      continue;
    }
    const [a, b, c, d] = ends,
      from = geo(a, b),
      to = geo(c, d),
      [p, q] = [landOf(...from), landOf(...to)],
      keys = [];
    for (let i = Math.min(p[0], q[0]); i <= Math.max(p[0], q[0]); i++)
      for (let j = Math.min(p[1], q[1]); j <= Math.max(p[1], q[1]); j++) keys.push(i + '_' + j);
    const F = await Promise.all(keys.map((k) => net(new URL(`th/net/${k}.png`, root).href)));
    const r = find({ main: null, fine: [joined(F)] }, from, to, { by });
    if (!r) throw new Error(`${name}: no way`);
    out[name][by] = [...r.line].map(Math.round);
    console.log(name, by, Math.round(r.length), 'm', out[name][by].length / 2, 'points', Math.round(r.seconds), 's');
  }
}
await writeFile(new URL('drives.json', import.meta.url), JSON.stringify(out) + '\n');
