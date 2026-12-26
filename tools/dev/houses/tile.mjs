// node tools/dev/houses/tile.mjs a_b ...: how many boxes + corners of outlines each cell of a tile of the country holds (2 GB while it runs)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../', import.meta.url));
globalThis.fetch = async (u) => {
  const f = String(u);
  try {
    const b = readFileSync(f.startsWith('file:') ? fileURLToPath(f.split('?')[0]) : f);
    return new Response(b);
  } catch {
    console.log('missing', f.slice(-60));
    return new Response(null, { status: 404 });
  }
};
globalThis.self = { name: '', location: { href: 'file://' + R + 'js/worker.js' }, postMessage: (m) => self.answer(m) };
globalThis.document = { baseURI: 'file://' + R };
{
  const { readFileSync: rf } = await import('node:fs'),
    mb = /MemAvailable:\s+(\d+)/.exec(rf('/proc/meminfo', 'utf8'))[1] / 1024;
  if (mb < 5000) {
    console.log('only', mb | 0, 'MB free: a country tile would push the browsers of others out of memory; later');
    process.exit(3);
  }
}
await import(R + 'js/worker.js');
for (const id of process.argv.slice(2)) {
  const m = await new Promise((d) => {
    self.answer = d;
    self.onmessage({ data: { id, url: null } });
  });
  console.log(
    id,
    m.err || '',
    m.cells?.length,
    m.cells?.map((c) => (c ? (c.a?.length || 0) / 4 + '+' + (((c.poly?.a?.length || 0) / 5) | 0) : '-')).join(' '),
  );
}
