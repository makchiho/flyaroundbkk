// node tools/dev/chiangrai/cost.mjs PLACE : triangles of every part and copy at levels 0, 1, 2, dearest first
import { Paper, finish } from '../../../js/th/kit/paper.js';
import { Shape } from '../../../js/th/kit/mesh.js';
const { place, build } = await import(`../../../js/th/${process.argv[2]}/index.js`), P = new Paper(place, { ground: () => 0, small: false, flat: true }), L = []; // prettier-ignore
await finish(build(P));
const count = async (f) => { const o = []; for (const l of [0, 1, 2]) { const g = new Shape(l); await finish(f(g)); o.push(g.tris | 0); } return o; }; // prettier-ignore
for (const p of P.parts) L.push([p.name, `near ${p.near ?? 240} close ${p.close ?? 26}`, ...(await count(p.f))]);
for (const c of P.sets) L.push([`${c.name} x${c.rows.length}`, `near ${c.near} close ${c.close} far ${c.far}`, ...(await count(c.model))]);
L.sort((a, b) => b[3] - a[3]);
for (const l of L) console.log(l[0].padEnd(30), l[1].padEnd(34), l.slice(2).map((n) => String(n).padStart(7)).join(''));
