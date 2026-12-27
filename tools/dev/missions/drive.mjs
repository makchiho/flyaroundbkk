// node tools/dev/missions/drive.mjs PLACE PLACE ... : the way a car may go from place to place, one-way streets kept, as a line for ways.js
import fs from 'node:fs';
import path from 'node:path';
import { find } from '../../../js/play/route.js';
import { landOf, joined } from '../../../js/play/hud/nets.js';
import { net } from '../../../js/land/netfiles.js';
import { linesOf, netOf, tileOf } from '../../../js/play/hud/roads.js';
import { table } from '../../../js/data.js';
import P from '../../../js/play/missions/places.js';
const root = path.resolve(import.meta.dirname, '../../..');
globalThis.fetch = async (url) => new Response(await fs.promises.readFile(url)); // files instead of a server
const file = (f) => ({ ok: true, url: f, arrayBuffer: () => new Uint8Array(fs.readFileSync(path.join(root, f))).buffer });
const names = process.argv.slice(2),
  at = names.map((n) => P[n] ?? n.split(',').map(Number)),
  nets = [],
  box = [0, 1].map((k) => [Math.min(...at.map((p) => p[k])) - 1500, Math.max(...at.map((p) => p[k])) + 1500]),
  cover = (of, there) => {
    const [a0, b0] = of(box[0][0], box[1][0]),
      [a1, b1] = of(box[0][1], box[1][1]),
      L = [];
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) if (fs.existsSync(path.join(root, there(a, b)))) L.push([a, b]);
    return L;
  };
const town = cover(tileOf, (a, b) => `data/t${a}_${b}.png`);
// a town with a map of its own only counts if both ends lie in it
if (at.every((p) => town.some(([a, b]) => tileOf(p[0], p[1]).join() === a + ',' + b))) {
  const L = [];
  for (const [a, b] of town) L.push(...linesOf(await table(file(`data/t${a}_${b}.png`)), a, b));
  nets.push(netOf(L));
} else
  nets.push(
    joined(
      await Promise.all(
        cover(landOf, (a, b) => `th/net/${a}_${b}.png`).map(([a, b]) => net(path.join(root, `th/net/${a}_${b}.png`))),
      ),
    ),
  );
// fewer points: none that lies nearer than 1.2 m to the line without it
const thin = (L) => {
  if (L.length < 3) return L;
  const [a, b] = [L[0], L.at(-1)],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0,
    k = 0;
  L.forEach((p, i) => {
    const d =
      l < 2 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l;
    if (d > far) ((far = d), (k = i));
  });
  return far < 1.2 ? [a, b] : [...thin(L.slice(0, k + 1)).slice(0, -1), ...thin(L.slice(k))];
};
let heading = null;
for (let i = 1; i < at.length; i++) {
  const r = find({ main: null, fine: nets }, at[i - 1].slice(0, 2), at[i].slice(0, 2), { by: 'car', heading });
  if (!r) {
    console.log(names[i - 1], names[i], 'no way');
    continue;
  }
  const L = [];
  for (let k = 0; k < r.line.length; k += 2) L.push([r.line[k], r.line[k + 1]]);
  const T = thin(L);
  heading = Math.atan2(T.at(-1)[0] - T.at(-2)[0], T.at(-1)[1] - T.at(-2)[1]);
  console.log(
    `// ${Math.round(r.length)} m, ${r.steps.length} corners: ${r.steps.map((s) => s.kind + '@' + Math.round(s.at)).join(' ')}`,
  );
  console.log(
    `  '${names[i - 1]}>${names[i]}': [${T.flat()
      .map((v) => Math.round(v))
      .join(', ')}],`,
  );
}
