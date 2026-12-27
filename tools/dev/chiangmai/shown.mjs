// node tools/dev/chiangmai/shown.mjs PLACE ... : how many triangles of a place are really shown, from a grid of standpoints all over it.
// tools/test/place.mjs adds up every model that has been made, both levels of a part; this counts the one that is on. Uses the same empty engine.
import { readFileSync } from 'node:fs';
const test = new URL('../../test/place.mjs', import.meta.url);
let s = readFileSync(test, 'utf8');
s = s.slice(0, s.indexOf('const only = ')).replaceAll('import.meta.url', JSON.stringify(test.href)).replace('./shell.mjs', new URL('shell.mjs', test).href);
const own = async () => {
  for (const name of names) {
    globalThis.calls = {};
    const { place, build } = await import(root + `js/th/${name}/index.js`),
      P = new Place(place, { flat: true }),
      cost = {};
    P.begin(build);
    const rest = async (eye) => {
      for (const t = performance.now(); performance.now() - t < 30000;) {
        P.update(3, eye, 1);
        runJobs(30, eye);
        await new Promise((r) => setTimeout(r));
        if (P.idle && !jobs.length) break;
      }
      for (let i = 0; i < 3; i++) P.update(3, eye, 1);
    };
    await rest({ x: P.at[0], y: P.y0 + 400, z: P.at[1] });
    const part = P.pool.part.bind(P.pool);
    P.pool.part = (k, l, o) => ((cost[k + ' ' + l] = o.tris), part(k, l, o));
    const sum = () => {
      const by = P.parts.map((p) => [p.s > 0.01 ? cost[p.k + ' ' + Math.ceil(p.s)] || 0 : 0, p.name + ' ' + Math.ceil(p.s)]);
      for (const c of P.sets) (c.count || []).forEach((n, i) => i && by.push([n * (c.lists[i]?.tris | 0), c.name + ' x' + n]));
      return { all: by.reduce((n, b) => n + b[0], 0), by: by.sort((a, b) => b[0] - a[0]) };
    };
    const R = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const eye = { x: P.at[0] + i * 22, y: P.y0 + 2, z: P.at[1] + j * 22 };
        await rest(eye);
        const r = sum();
        R.push([r.all, i * 22, j * 22, r.by]);
      }
    if (process.env.LEVELS) console.log(Object.entries(cost).filter((c) => c[1] > 15000).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => { const [i, l] = k.split(" "); return P.parts.find((p) => p.k == i)?.name + " " + l + " " + ((v / 1000) | 0) + "k"; }).join("; ")); // prettier-ignore
    R.sort((a, b) => b[0] - a[0]);
    const k = (n) => (n / 1000).toFixed(0) + 'k';
    console.log(`${name}: most ${k(R[0][0])} at ${R[0][1]}, ${R[0][2]} (east, south); middle ${k(R[12][0])}; ` + R[0][3].slice(0, 9).map((b) => b[1] + ' ' + k(b[0])).join(', ')); // prettier-ignore
  }
  process.exit(0);
};
await import('data:text/javascript,' + encodeURIComponent(s + `\nawait (${own})();`));
