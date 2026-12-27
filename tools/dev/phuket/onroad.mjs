// What of a place stands on or near a road of the plan: node tools/dev/phuket/onroad.mjs ID PLAN.json [metres] -> parts stay unseen, but trees, copies, crowds are listed
import { readFile } from 'node:fs/promises';
import { site } from '../../../js/th/site.js';
const [id, file, lim = 4.5] = process.argv.slice(2);
const { place } = await import(`../../../js/th/${id}/place.js`), { build } = await import(`../../../js/th/${id}/index.js`); // prettier-ignore
const d = JSON.parse(await readFile(file)), A = site({ lon: d.lon, lat: d.lat, yaw: d.yaw || 0 }), B = site(place); // prettier-ignore
const lines = d.things.filter((t) => t.kind === 'segment' && !/footway|path|steps|pedestrian|cycleway/.test(t.class)).map((t) => [t.class, t.shape.map((L) => L.map(([x, z]) => B.toPlace(...A.toCountry(x, z))))]); // prettier-ignore
const road = (x, z) => { let best = [99]; for (const [c, S] of lines) for (const L of S) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))), q = Math.hypot(a[0] + u * t - x, a[1] + v * t - z); if (q < best[0]) best = [q, c]; } return best; }; // prettier-ignore
const note = (what, x, z) => { const [q, c] = road(x, z); if (q < +lim) console.log(what, x.toFixed(0), z.toFixed(0), q.toFixed(1) + ' m', c); }; // prettier-ignore
const none = () => ({}), P = new Proxy({ ground: () => 1, tree: (k, x, z) => note('tree', x, z), crowd: (x, z, n, r, o = {}) => o.y === undefined && note('crowd', x, z), copies: (n, o, m, rows) => (rows.forEach(([x, , z]) => note(n, x, z)), {}), rows: { people: [] }, waters: [] }, { get: (o, k) => o[k] ?? none }); // prettier-ignore
const r = build(P);
if (r?.next) while (!r.next().done);
