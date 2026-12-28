// node tools/dev/ground/hills/feet.mjs WORK HILLS N [part/parts]: houses and roads at the hills that were given back. In N tiles with many of them the ground
// under every house (four corners) and along every road near one is asked for with and without them. WORK: what survey.mjs and hills.py wrote, with
// th/land/ in WORK/../th. HILLS: the folder of the hills.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const [, , WORK, HILLS, N = '10', PART = '0/1'] = process.argv;
let on = true;
globalThis.fetch = async (u) => {
  let f = String(u).split('?')[0];
  if (f.includes('/land/hills/')) f = on ? `${HILLS}/${f.split('/').pop()}` : '';
  try {
    return new Response(fs.readFileSync(f.startsWith('file:') ? fileURLToPath(f) : f));
  } catch {
    return new Response(null, { status: 404 });
  }
};
const F = await import('../../../../js/land/files.js'),
  { squares } = await import('../../../../js/land/hills/list.js'),
  list = fs
    .readFileSync(`${HILLS}/list.js`, 'utf8')
    .match(/'(.*)'\.split/)[1]
    .split(' ');
F.setRoot(pathToFileURL(`${WORK}/../th/land/`).href);
const bad = [];
const hills = JSON.parse(fs.readFileSync(`${WORK}/hills.json`)),
  by = new Map();
for (const h of hills) {
  const k = `${Math.floor((h[0] + 25500) / 20000)}_${Math.floor((h[1] + 30000) / 20000)}`;
  by.has(k) || by.set(k, []);
  by.get(k).push(h);
}
const names = [...by].sort((a, b) => b[1].length - a[1].length),
  [part, parts] = PART.split('/').map(Number),
  some = names
    .filter((_, i) => i % Math.ceil(names.length / 2 / N) === 0)
    .slice(0, N)
    .filter((_, i) => i % parts === part),
  all = { houses: 0, moved: 0, crooked: [], roads: 0, steep: [] },
  floats = (f) => new Float32Array(new Uint8Array(fs.readFileSync(f)).buffer);
for (const [k, l] of some) {
  const close = (E, N) => l.some((h) => Math.abs(h[0] - E) < 600 && Math.abs(h[1] - N) < 600),
    m = floats(`${WORK}/${k}.m`),
    r = floats(`${WORK}/${k}.r`),
    houses = [],
    roads = [];
  for (let i = 0; i < m.length; i += 3) if (close(m[i], m[i + 1])) houses.push([m[i], m[i + 1], Math.min(m[i + 2], 30)]);
  for (let i = 0; i < r.length; i += 5) {
    const long = Math.hypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]);
    if (long > 8 && close(r[i], r[i + 1]))
      for (let d = 0; d + 8 <= long; d += 16)
        roads.push(
          [d, d + 8].flatMap((v) => [r[i] + ((r[i + 2] - r[i]) * v) / long, r[i + 1] + ((r[i + 3] - r[i + 1]) * v) / long]),
        );
  }
  const look = async (way) => {
    on = way;
    squares.clear();
    if (way) for (const s of list) squares.add(s);
    const H = await import('../../../../js/land/height.js?' + way + k);
    const [A, B] = k.split('_').map(Number),
      E = -25500 + 20000 * A + 1e4,
      N_ = -30000 + 20000 * B + 1e4;
    await H.need(E, N_, E, N_);
    const at = (x, y) => H.sample(x, y, 1.22);
    const out = [
      houses.map(([x, y, s]) =>
        [
          [0, 0],
          [s, 0],
          [-s, 0],
          [0, s],
          [0, -s],
        ].map(([a, b]) => at(x + a * 0.8, y + b * 0.8)),
      ),
      roads.map(([a, b, c, d]) => [at(a, b), at(c, d)]),
    ];
    H.tidy(-1);
    return out;
  };
  const [h0, r0] = await look(false),
    [h1, r1] = await look(true),
    span = (v) => Math.max(...v) - Math.min(...v);
  houses.forEach(([E, N_, s], i) => {
    all.houses++;
    const moved = Math.max(...h1[i].map((v, j) => Math.abs(v - h0[i][j])));
    if (moved > 1) {
      all.moved++;
      bad.push([Math.round(E), Math.round(N_)]);
    }
    const more = span(h1[i]) - span(h0[i]);
    if (more > 2.5)
      all.crooked.push([
        Math.round(more * 10) / 10,
        Math.round(E),
        Math.round(N_),
        Math.round(s),
        Math.round(h1[i][0] - h0[i][0]),
      ]);
  });
  roads.forEach(([E, N_], i) => {
    all.roads++;
    const more = Math.abs(r1[i][0] - r1[i][1]) - Math.abs(r0[i][0] - r0[i][1]);
    if (more > 0.6) bad.push([Math.round(E), Math.round(N_)]);
    if (more > 1.6) all.steep.push([Math.round(more * 10) / 10, Math.round(E), Math.round(N_), Math.round(r1[i][0] - r0[i][0])]);
  });
}
// hills.py leaves out the hills beside these: run it again, and then this, until there are none
const file = `${WORK}/bad${part || ''}.json`,
  before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
fs.writeFileSync(file, JSON.stringify([...before, ...bad]));
const worst = (l) => JSON.stringify(l.sort((a, b) => b[0] - a[0]).slice(0, 8));
console.log(some.length, 'tiles,', all.houses, 'houses within 600 m,', all.moved, 'where the ground moves by more than 1 m');
console.log(
  all.crooked.length,
  'houses with 2.5 m more fall under them; the worst [m, E, N, half its size, lifted]:',
  worst(all.crooked),
);
console.log(
  all.steep.length,
  'of',
  all.roads,
  'pieces of road 20 % steeper; the worst [m in 8, E, N, lifted]:',
  worst(all.steep),
);
