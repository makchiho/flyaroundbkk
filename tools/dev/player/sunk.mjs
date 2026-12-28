// node tools/dev/player/sunk.mjs a_b [...] [@E,N]: main roads (classes 0 to 4) that lie more than 15 cm below the ground beside them although they
// are no underpass, square by square as the tile worker lays them. Reads .work/th first (what serve.py has fetched), then th/,
// then asks tools/serve.py itself, if it runs (port 8800, NAME: the folder of the checkout).
// @E,N: also prints every road within 60 m of that place, point by point: along it, road, ground, bridge or not
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url),
  args = process.argv.slice(2),
  spot = args.find((q) => q[0] === '@')?.slice(1).split(',').map(Number),
  lost = new Set(),
  ask = globalThis.fetch,
  far = `http://localhost:8800/${root.pathname.split('/').at(-2) === 'flyaroundbkk' ? 'player-desk' : root.pathname.split('/').at(-2)}/`;
globalThis.fetch = async (url) => {
  const u = new URL(String(url).split('?')[0], root),
    p = u.href.slice(root.href.length),
    b = await readFile(new URL('.work/' + p, root))
      .catch(() => readFile(u))
      .catch(() => (p.startsWith('th/') ? ask(far + p).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : null)) : null))
      .catch(() => null);
  if (!b) lost.add(p);
  return new Response(b, { status: b ? 200 : 404 });
};
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../../js/worker.js');
const { mapIndex } = await import('../../../js/land/mapfiles.js'),
  land = await import('../../../js/land/height.js');
await mapIndex(new URL('th/map/', root).href);
for (const id of args.filter((q) => q[0] !== '@')) {
  const [a, b] = id.split('_').map(Number),
    r = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } })));
  if (!r?.cells) {
    console.log(id, 'not here:', r?.err ?? [...lost].slice(0, 4).join(' '));
    continue;
  }
  let km = 0,
    sunk = 0;
  const worst = [];
  r.cells.forEach((D, k) => {
    const ox = -25500 + a * 5000 + ((k % 4) + 0.5) * 1250,
      oy = -30000 + b * 5000 + ((k >> 2) + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
      if (!L.g || L.c > 4 || L.f & 32) continue;
      const near =
        spot &&
        L.x.some((x, i) => {
          if (!i) return false;
          const [px, py, ux, uy] = [ox + L.x[i - 1], oy + L.y[i - 1], x - L.x[i - 1], L.y[i] - L.y[i - 1]],
            t = Math.max(0, Math.min(1, ((spot[0] - px) * ux + (spot[1] - py) * uy) / (ux * ux + uy * uy || 1)));
          return Math.hypot(px + ux * t - spot[0], py + uy * t - spot[1]) < 60;
        });
      if (near) console.log(`c${L.c} w${L.w} flags ${L.f}`);
      for (let i = 0; i < L.x.length; i++) {
        const E = ox + L.x[i],
          N = oy + L.y[i],
          top = L.g[i] + (L.h ? L.h[i] : 0),
          at = land.at(E, N),
          l = i ? Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]) : 0;
        km += l / 1000;
        if (near)
          console.log(`   ${E.toFixed(0)},${N.toFixed(0)}  road ${top.toFixed(2)}  ground ${at.toFixed(2)}${L.f & 16 ? '  bridge' : ''}`);
        if (top < at - 0.15) {
          sunk += l;
          worst.push([+(at - top).toFixed(2), Math.round(E), Math.round(N), L.c, L.f]);
        }
      }
    }
  });
  worst.sort((p, q) => q[0] - p[0]);
  console.log(`${id}: ${km.toFixed(0)} km of main road, ${sunk.toFixed(0)} m below the ground; missing files ${lost.size}`);
  for (const w of worst.slice(0, 6)) console.log('   ', w.join(' '));
}
process.exit(0);
