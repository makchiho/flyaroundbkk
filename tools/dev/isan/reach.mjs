// node tools/dev/isan/reach.mjs PLACE ... : parts that come late. The distance to a part counts from its plain model, as far as it has one; where that is much smaller than the one for
// near by (a lid on a tower, a pole of a stall), whoever stands in the middle of it may still be too far off, on phones above all, which count little over half of `near`.
// Named are parts of which a corner lies further from the plain model than they reach on a phone.
import { readdirSync, existsSync } from 'node:fs';
const R = new URL('../../../js/th/', import.meta.url),
  { Smith } = await import(R + 'kit/smith.js'),
  { Shape } = await import(R + 'kit/mesh.js'),
  { finish } = await import(R + 'kit/paper.js');
const given = process.argv.slice(2),
  names = given.length ? given : readdirSync(R).filter((n) => existsSync(new URL(n + '/place.js', R)));
for (const id of names)
  try {
    const { place, build } = await import(`${R}${id}/index.js`),
      s = new Smith(place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) }, small: true });
    await s.open(build);
    for (const p of s.P.parts) {
      const [A, B] = await Promise.all(
        [0, 1].map(async (l) => {
          const g = new Shape(l);
          await finish(p.f(g));
          return g.n ? g.bounds(0) : null;
        }),
      );
      if (!A || !B) continue; // without a plain model the kit measures the finer one
      const gap = [0, 1, 2].map((k) => Math.max(A[k] - B[k], B[k + 3] - A[k + 3], 0)),
        off = Math.hypot(...gap);
      // the ground is flat here: where the plain model lies on it and the finer one knows its height, the height is no fault
      if (off > p.near * 0.55) console.log(`${id} / ${p.name}: near ${p.near}, on a phone ${(p.near * 0.55).toFixed(0)} m, but it goes ${off.toFixed(0)} m beyond its plain model, ${gap[1].toFixed(0)} m of that in height`); // prettier-ignore
    }
  } catch (e) {
    console.log(id, e.message.slice(0, 120));
  }
process.exit(0);
