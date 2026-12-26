// node tools/dev/ground/probe.mjs E,N ... : height, water, metres to the shore and kind of ground round a place, as js/land/height.js has them
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(new URL(String(u).split('?')[0], root)), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
const H = await import(new URL('js/land/height.js', root).href);
await H.rough();
const pts = process.argv.slice(2).map((s) => s.split(',').map(Number));
for (const [E, N] of pts) {
  await H.need(E - 300, N - 300, E + 300, N + 300);
  for (let r = 0; r <= 200; r += 40)
    for (const a of r ? [0, 90, 180, 270] : [0]) {
      const e = E + r * Math.sin((a * Math.PI) / 180),
        n = N + r * Math.cos((a * Math.PI) / 180);
      const h = H.sample(e, n, 1);
      console.log(r, a, 'h', h.toFixed(1), 'near', H.S.near, 'shore', H.S.shore.toFixed(0), 'kind', H.kind(e, n));
    }
}
