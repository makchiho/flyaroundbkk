// the edges of a beach that looks west: node tools/dev/phuket/shore.mjs LON LAT x0 x1 z0 z1 step -> rows [z, x of the waterline, x where the sand ends, height there]
import { ground } from './land.mjs';
const [lon, lat, x0, x1, z0, z1, step] = process.argv.slice(2).map(Number);
const f = await ground({ lon, lat, yaw: 0, level: 0 }, Math.max(...[x0, x1, z0, z1].map(Math.abs)) + 100, true);
const out = [];
for (let z = z0; z <= z1; z += step) {
  let sea = null, end = null; // prettier-ignore
  for (let x = x0; x <= x1; x++) {
    const h = f(x, z);
    if (h < 0.35) ((sea = x), (end = null));
    else if (sea !== null && end === null && f.kind(x, z) !== 8 && x - sea > 6 && f.kind(x + 3, z) !== 8) end = x;
  }
  out.push([z, sea, end, end === null ? null : +f(end, z).toFixed(1)]);
}
console.log(JSON.stringify(out));
