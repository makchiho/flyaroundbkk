// node tools/dev/fast/ways.mjs : works out the ways of tools/dev/fast/bench.cjs, so that every run takes the same one -> ways.json next to it,
// and those of moments.cjs -> ways-fast.json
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
  bangkok: { car: [100.5285, 13.7468, 100.561, 13.7375], foot: [100.5301, 13.7465, 100.5405, 13.7441] }, // Rama I to Asok
  nan: { car: [100.765, 18.764, 100.779, 18.7935], foot: [100.7705, 18.7755, 100.7765, 18.7795] }, // through the old town
  'doi suthep': { car: [98.9445, 18.8085, 98.9216, 18.805], foot: null }, // the road up to the temple; on foot its last kilometre
  // for moments.cjs, at 150 km/h
  expressway: { car: [100.556, 13.718, 100.564, 13.848] },
  motorway: { car: [100.7, 13.729, 101.02, 13.56] }, // out of the city to the east
};
const out = {};
for (const [name, W] of Object.entries(WAYS)) {
  out[name] = {};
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
const { expressway, motorway, ...slow } = out;
await writeFile(new URL('ways.json', import.meta.url), JSON.stringify(slow) + '\n');
await writeFile(new URL('ways-fast.json', import.meta.url), JSON.stringify({ expressway, motorway }) + '\n');
