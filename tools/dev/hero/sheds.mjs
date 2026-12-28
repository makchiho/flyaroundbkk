// node tools/dev/hero/sheds.mjs [square metres, 80] : houses of the hand-made district (data/hero.json) whose middle lies on a carriageway of its surveyed streets
// (data/hero-ground.json): number, block, name, size, middle in plan metres, metres inside the kerb. Look at each before it goes into ASTRAY (js/hero/list.js): a station
// or a roof may well hang over a street. The generated city needs none of this, js/aside.js sets its houses back from the streets of the map.
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url),
  most = +(process.argv[2] || 80);
globalThis.document ??= { baseURI: root.href };
globalThis.location ??= { search: '', hash: '' };
globalThis.fetch = (u) => readFile(new URL(u)).then((b) => new Response(b));
const { heroData, ASTRAY } = await import('../../../js/hero/list.js'),
  G = JSON.parse(await readFile(new URL('data/hero-ground.json', root)));
const streets = G.lane.map(([name, w, , , a]) => {
  const line = [];
  for (let i = 0, x = 0, y = 0; i < a.length; i += 2) line.push([(x += a[i]) / G.unit, (y += a[i + 1]) / G.unit]);
  return { name, half: w / 20, line };
});
// metres inside the kerb of the carriageway it is deepest in
function deep(x, y) {
  let best = [-Infinity, ''];
  for (const { name, half, line } of streets)
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        dx = line[i][0] - ax,
        dy = line[i][1] - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
        d = half - Math.hypot(ax + dx * t - x, ay + dy * t - y);
      if (d > best[0]) best = [d, name];
    }
  return best;
}
for (const [block, L] of Object.entries(await heroData()))
  for (const b of L) {
    const [d, name] = deep(...b.c);
    if (d <= 0 || b.area > most) continue;
    console.log(b.id, block, b.name || b.kind, `${b.area.toFixed(0)} m2, ${b.h} m high, at ${b.c.map((v) => v.toFixed(1)).join(', ')}: ${d.toFixed(1)} m inside ${name}${ASTRAY.includes(b.id) ? ', left out' : ''}`); // prettier-ignore
  }
