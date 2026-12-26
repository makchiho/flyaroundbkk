// node tools/dev/frames/plinth.mjs [lon,lat]: how high the bare foot is on which houses stand on a slope, in the nine tiles round a place
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url),
  [lon, lat] = (process.argv[2] || '98.9867,18.7883').split(',').map(Number);
globalThis.fetch = async (url) =>
  new Response(await readFile(new URL(String(url).split('?')[0], root)).catch(() => null), { status: 200 });
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../../js/worker.js');
const { geo } = await import('../../../js/land/frame.js'),
  ask = (id) => new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } }))),
  c = geo(lon, lat),
  A = Math.floor((c[0] + 25500) / 5000),
  B = Math.floor((c[1] + 30000) / 5000);
console.log('country metres', c.map(Math.round).join(' '));
for (let a = A - 1; a <= A + 1; a++)
  for (let b = B - 1; b <= B + 1; b++) {
    const r = await ask(a + '_' + b),
      high = [];
    let outlines = 0;
    r.cells.forEach((D, k) => {
      const ox = -25500 + a * 5000 + (k % 4) * 1250,
        oy = -30000 + b * 5000 + (k >> 2) * 1250;
      for (let i = 0; i < (D.ag?.length || 0); i += 2)
        if (D.ag[i + 1] > 12)
          high.push(
            [D.ag[i + 1], ox + (D.a[i * 2] / 65535) * 1250 - c[0], oy + (D.a[i * 2 + 1] / 65535) * 1250 - c[1]].map(Math.round),
          );
      for (let i = 1; i < (D.poly?.ag?.length || 0); i += 2) if (D.poly.ag[i] > 12) outlines++;
    });
    high.sort((p, q) => q[0] - p[0]);
    console.log(
      `${a}_${b}: ${high.length} boxes on a foot over 12 m, ${outlines} corners of outlines; [foot, m east, m north]`,
      JSON.stringify(high.slice(0, 5)),
    );
  }
process.exit();
