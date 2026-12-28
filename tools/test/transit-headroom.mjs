// node tools/test/transit-headroom.mjs [--map URL] [a_b ...] : the bridges of the map's roads over the tracks of js/th/transit, as js/worker.js lays
// them: a train passes below each. Without names: a few tiles with low ones; --all: every tile the lines run through (with --map, ten minutes).
// --all --write: makes js/th/transit/data/low.json anew, by which lift() of clear.js raises them.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url),
  args = process.argv.slice(2),
  map = args.includes('--map') ? args.splice(args.indexOf('--map'), 2)[1].replace(/\/?$/, '/') : null,
  every = args.includes('--all') && args.splice(args.indexOf('--all'), 1),
  write = args.includes('--write') && args.splice(args.indexOf('--write'), 1),
  LOW = new URL('js/th/transit/data/low.json', root);
const get = globalThis.fetch;
globalThis.fetch = async (url) => {
  const u = new URL(String(url).split('?')[0], root),
    far = map && u.href.startsWith(root.href + 'th/') && (await get(map + u.href.slice(root.href.length)).catch(() => null));
  if (far?.ok) return far;
  const b = await readFile(u).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../js/worker.js');
const { readLines } = await import('../../js/th/transit/lines.js'),
  { carried } = await import('../../js/th/transit/way.js'),
  { HEAD } = await import('../../js/th/transit/clear.js');
const read = async (f) => {
  const b = await readFile(new URL('js/th/transit/data/' + f, root));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const lines = (await readLines(read)).filter((l) => !l.city && !l.joined),
  ask = (id) => new Promise((ok) => ((answer = ok), self.onmessage({ data: { id } })));
// the tracks by tile: a point every 4 m
const T = new Map();
for (const l of lines) {
  await l.load(read);
  for (let s = 0; s < l.len; s += 4) {
    if (l.same?.(s) || carried(l, s) !== 'bank') continue;
    const [E, N, , , h] = l.course.at(s, []),
      id = Math.floor((E + 25500) / 5000) + '_' + Math.floor((N + 30000) / 5000);
    T.get(id)?.push([E, N, h, l.id, s]) ?? T.set(id, [[E, N, h, l.id, s]]);
  }
}
const tiles = every ? [...T.keys()] : args.length ? args : ['-16_-134', '-1_1', '-3_0', '-19_106'];
const low = [];
let seen = 0;
for (const id of tiles) {
  const [a, b] = id.split('_').map(Number),
    W = -25500 + a * 5000,
    S = -30000 + b * 5000,
    r = await ask(id);
  if (r.err || !r.cells?.length) continue;
  const at = new Map();
  for (const p of T.get(id) ?? []) {
    const c = Math.floor(p[0] / 8) + '_' + Math.floor(p[1] / 8);
    at.get(c)?.push(p) ?? at.set(c, [p]);
  }
  const worst = new Map();
  r.cells.forEach((D, k) => {
    const ox = W + ((k % 4) + 0.5) * 1250,
      oy = S + ((k >> 2) + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
      if (!L.h || L.c >= 8) continue;
      for (let i = 1; i < L.x.length; i++) {
        const dx = L.x[i] - L.x[i - 1],
          dy = L.y[i] - L.y[i - 1],
          n = Math.ceil(Math.hypot(dx, dy) / 3) || 1;
        for (let k = 0; k <= n; k++) {
          const E = ox + L.x[i - 1] + (dx * k) / n,
            N = oy + L.y[i - 1] + (dy * k) / n,
            h = L.h[i - 1] + ((L.h[i] - L.h[i - 1]) * k) / n;
          if (h < 0.3) continue;
          for (let u = -1; u < 2; u++)
            for (let v = -1; v < 2; v++)
              for (const p of at.get(Math.floor(E / 8) + u + '_' + (Math.floor(N / 8) + v)) ?? []) {
                if (Math.hypot(p[0] - E, p[1] - N) > 3.5) continue;
                const key = p[3] + ' ' + Math.round(p[4] / 60);
                if (!worst.has(key) || h < worst.get(key)[0]) worst.set(key, [h, p[3], p[4], L.c, E, N]);
              }
        }
      }
    }
  });
  seen += worst.size;
  for (const [h, line, s, c, E, N] of worst.values())
    if (h < HEAD - 0.1) low.push([+h.toFixed(2), line, s, c, Math.round(E), Math.round(N), id]);
}
low.sort((p, q) => p[0] - q[0]);
for (const q of low.slice(0, 400)) console.log(q.join(' '));
console.log(`${seen} bridges over the tracks in ${tiles.length} tiles, ${low.length} of them lower than ${HEAD} m`);
// where the ramp has hardly left the ground no swelling helps: those stay as they are (docs/thailand/handover/transit.md)
const flat = low.filter((q) => q[0] < 2.5),
  mend = low.filter((q) => q[0] >= 2.5);
if (write) {
  // what is still missing is added to what is written there already: begin with an empty list ([]), and once or twice more for bridges with few points
  const out = JSON.parse(await readFile(LOW, 'utf8')),
    now = new Map();
  for (const [h, , , , E, N] of mend) {
    let q = out.find((q) => q[2] >= 0 && Math.hypot(q[0] - E, q[1] - N) < 45);
    if (!q) out.push((q = [E, N, 0]));
    if (!now.has(q)) now.set(q, HEAD - h);
  }
  for (const [, , , , E, N] of flat) if (!out.some((q) => Math.hypot(q[0] - E, q[1] - N) < 90)) out.push([E, N, -1]);
  for (const [q, d] of now) q[2] = +(q[2] + d * (q[2] ? 1.5 : 1)).toFixed(2);
  out.sort((p, q) => p[1] - q[1]);
  await writeFile(LOW, '[\n' + out.map((q) => '  ' + JSON.stringify(q)).join(',\n') + '\n]\n');
  console.log(`${out.length} places written to ${LOW.pathname}`);
} else assert.equal(mend.length, 0);
console.log(`all well${flat.length ? `, but for ${flat.length} ramps at the rails` : ''}`);
process.exit(0);
