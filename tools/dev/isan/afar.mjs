// node tools/dev/isan/afar.mjs [PLACE ...] : copies and parts whose plain model, the one for afar, has more than two thirds of the triangles of the one for near by.
// The plain one is drawn for every copy up to `far`, so this is where a picture pays most for what nobody can see. Without names: all places.
import { readdirSync, existsSync } from 'node:fs';
const R = new URL('../../../js/th/', import.meta.url),
  { Smith } = await import(R + 'kit/smith.js'),
  { Shape } = await import(R + 'kit/mesh.js'),
  { finish } = await import(R + 'kit/paper.js');
const names =
  process.argv.length > 2 ? process.argv.slice(2) : readdirSync(R).filter((n) => existsSync(new URL(n + '/place.js', R)));
const out = [];
for (const id of names)
  try {
    const { place, build } = await import(`${R}${id}/index.js`),
      s = new Smith(place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) }, small: true });
    await s.open(build);
    for (const c of s.P.sets) {
      const t = [];
      for (const l of [0, 1]) {
        const g = new Shape(l, c.small?.[l]);
        await finish(c.model(g));
        t.push(g.i / 3);
      }
      if (t[0] > 60 && t[0] > t[1] * 0.67)
        out.push([(t[0] - t[1] / 3) * c.rows.length, id, c.name, t.join(' afar, ') + ' near', c.rows.length + ' of them']);
    }
  } catch (e) {
    console.log(id, e.message.slice(0, 120));
  }
for (const [n, ...r] of out.sort((a, b) => b[0] - a[0])) console.log(`${(n / 1e3).toFixed(1)}k`, r.join(' / '));
