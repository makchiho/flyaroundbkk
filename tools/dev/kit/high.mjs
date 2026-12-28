// Copies that stand high up on something and shine at night as if the floodlights stood at their feet.
//   node tools/dev/kit/high.mjs [PLACE ...]
// Floodlight and damp count from the zero of a model (Shape.foot). A copy on a terrace or a roof has its zero up there; `ground: y` in P.copies tells the whole set where the lamps stand, g.base(-height) one model.
// For every copy that the floodlight reaches: what lies under it, and how much light falls on that at this height. Named: more than 1.5 times as much on the copy, and by a fifth of the full light.
// It does not see what hangs in the air, nor copies that stand on copies. Images in niches may be named and yet be meant so.
import { readdirSync, existsSync } from 'node:fs';
const R = new URL('../../../js/th/', import.meta.url),
  { Smith } = await import(R + 'kit/smith.js'),
  { Shape } = await import(R + 'kit/mesh.js'),
  { M } = await import(R + 'kit/mats.js'),
  { finish } = await import(R + 'kit/paper.js');
/** the floodlight at h metres over its foot, for one that reaches w: the same as `fall` in kit/shade.js */
export const fall = (h, w) => 0.05 + 1.45 * Math.exp(-Math.max(h, 0) / (w * 0.27));
/** -> [[times too bright, name, how many, [x, y, z] of the worst, foot below, reach of the light], ...] */
export async function high(place, build) {
  const s = new Smith(place, { flat: true });
  await s.open(build);
  const note = s.P.notes.filter(([k]) => k === 'flood').pop(),
    w = note?.[1]?.[2] ?? 14,
    sets = [];
  if (note && !(note[1][1] ?? 1)) return [];
  for (const c of s.P.sets) {
    const g = new Shape(1, c.small?.[1]);
    await finish(c.model(g));
    if (!g.n) continue;
    // the lowest corners the light reaches
    const y0 = g.bounds()[1];
    let foot = null;
    for (let i = 0; i < g.n; i++)
      if (g.X[i * 4 + 2] > 60 && (g.C[i * 4 + 3] & 127) !== M.lamp && g.P[i * 3 + 1] < y0 + 1.5)
        foot = Math.min(foot ?? 1e9, g.G[i * 2] / 20);
    if (foot === null) continue;
    const rows = c.rows.map(([x, y, z, , size = 1]) => ({
      x,
      z,
      y: y + y0 * (size[1] ?? size),
      foot: c.ground ?? y + foot * (size[1] ?? size),
      under: null,
    }));
    sets.push({ c, rows });
  }
  if (!sets.length) return [];
  const spots = new Map(), S = 4, all = sets.flatMap((q) => q.rows); // prettier-ignore
  for (const r of all) {
    const k = Math.floor(r.x / S) + ',' + Math.floor(r.z / S);
    spots.has(k) ? spots.get(k).push(r) : spots.set(k, [r]);
  }
  for (const p of s.P.parts) {
    const { position: [P] = [], aG: [G] = [], index: I } = await s.part(p.k, 1); // prettier-ignore
    if (!P) continue;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
        ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2], d = uz * vx - ux * vz; // prettier-ignore
      if (d < 1e-5) continue; // from below, or upright
      const X = [P[a], P[b], P[c]], Z = [P[a + 2], P[b + 2], P[c + 2]]; // prettier-ignore
      for (let j = Math.floor(Math.min(...X) / S); j <= Math.floor(Math.max(...X) / S); j++)
        for (let l = Math.floor(Math.min(...Z) / S); l <= Math.floor(Math.max(...Z) / S); l++)
          for (const r of spots.get(j + ',' + l) ?? []) {
            const e = r.x - P[a], f = r.z - P[a + 2], q = (f * vx - e * vz) / d, t = (uz * e - ux * f) / d; // prettier-ignore
            if (q < 0 || t < 0 || q + t > 1) continue;
            const y = P[a + 1] + q * (P[b + 1] - P[a + 1]) + t * (P[c + 1] - P[a + 1]);
            if (y > r.y + 0.4 || y < r.y - 0.8 || (r.under && r.under.y > y)) continue;
            r.under = { y, foot: G[(a / 3) * 2] / 20 };
          }
    }
  }
  const out = [];
  for (const { c, rows } of sets) {
    let n = 0, worst = null; // prettier-ignore
    for (const r of rows) {
      if (!r.under) continue;
      const mine = fall(r.y - r.foot, w), its = fall(r.y - r.under.foot, w), k = mine / its; // prettier-ignore
      if (k < 1.5 || mine - its < 0.3) continue; // both nearly dark: nobody sees it
      n++;
      if (!worst || k > worst[0]) worst = [k, r];
    }
    if (n) out.push([worst[0], c.name, n, [worst[1].x, worst[1].y, worst[1].z], worst[1].under.foot, w]);
  }
  return out.sort((a, b) => b[0] - a[0]);
}
if (process.argv[1]?.endsWith('high.mjs')) {
  const names =
    process.argv.length > 2 ? process.argv.slice(2) : readdirSync(R).filter((n) => existsSync(new URL(n + '/place.js', R)));
  for (const id of names)
    try {
      const { place, build } = await import(`${R}${id}/index.js`);
      for (const [k, name, n, at, foot, w] of await high(place, build))
        console.log(
          `${k.toFixed(1)} times  ${id} / ${name}  ${n} of them, worst at ${at.map((v) => v.toFixed(1)).join(' ')}, the ground of the light at ${foot.toFixed(1)}, light reaches ${w} m`,
        );
    } catch (e) {
      console.log(id, e.message.slice(0, 120));
    }
}
