// node tools/dev/transit/entries.mjs [folder of th/net] : where on a trunk road a coach may set off for each town of js/th/transit/cities.js: a place 2.5 to 9 km
// outside from which 1100 m of main road lead towards the town with as few junctions as possible. Prints metres of the country
import { readFile } from 'node:fs/promises';
globalThis.fetch = async (u) => new Response(await readFile(u));
import { net } from '../../../js/land/netfiles.js';
import { geo } from '../../../js/land/frame.js';
import { CITIES, lay } from '../../../js/th/transit/cities.js';
lay(geo);
const M = await net((process.argv[2] ?? process.env.HOME + '/thai/th/net') + '/main.png'),
  out = Array.from({ length: M.nodes }, () => []);
const line = (e, back) => {
  const L = [[M.x[M.from[e]] / 10, M.y[M.from[e]] / 10]];
  for (let i = M.first[e]; i < M.first[e + 1]; i++) L.push([M.px[i] / 10, M.py[i] / 10]);
  L.push([M.x[M.to[e]] / 10, M.y[M.to[e]] / 10]);
  return back ? L.reverse() : L;
};
const turn = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]),
  wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
for (let e = 0; e < M.edges; e++) {
  if (M.cls[e] > 2 || M.flags[e] & 33) continue;
  out[M.from[e]].push([e, false]);
  if (!(M.flags[e] & 2)) out[M.to[e]].push([e, true]);
}
for (const c of CITIES) {
  let best = null;
  for (let n = 0; n < M.nodes; n++) {
    const x = M.x[n] / 10,
      y = M.y[n] / 10,
      d = Math.hypot(x - c.E, y - c.N);
    if (d < 2500 || d > 9000) continue;
    for (const first of out[n]) {
      let [e, back] = first,
        go = 0,
        k = 0,
        slow = 0,
        bad = 0;
      const A = line(e, back);
      while (go < 1100 && k < 40) {
        const L = line(e, back);
        go += M.long[e];
        slow += M.cls[e] * M.long[e];
        k++;
        const node = back ? M.from[e] : M.to[e],
          a = turn(L[L.length - 2], L[L.length - 1]),
          next = out[node].filter(([f]) => f !== e).map((q) => [Math.abs(wrap(turn(...line(...q)) - a)), q]).sort((p, q) => p[0] - q[0])[0]; // prettier-ignore
        bad += out[node].length > 2 ? 1 : 0;
        if (!next || next[0] > 0.6) break;
        [e, back] = next[1];
      }
      if (go < 1100) continue;
      const to = Math.cos(turn(...A) - Math.atan2(c.N - y, c.E - x)),
        score = to * 3 - k * 0.6 - bad * 0.8 - (slow / go) * 1.5 - d / 4000;
      if (to > 0.3 && (!best || score > best.score)) best = { score, x, y, d, k, cls: slow / go, a: turn(...A) };
    }
  }
  console.log(c.id.padEnd(13), best ? `in: [${Math.round(best.x)}, ${Math.round(best.y)}],  ${(best.d / 1000).toFixed(1)} km out, ${best.k} pieces, class ${best.cls.toFixed(1)}, to the town ${best.score.toFixed(1)}` : 'nothing'); // prettier-ignore
}
