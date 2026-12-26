// table of heights over the sea round a point: node tools/dev/phuket/heights.mjs LON LAT x0 x1 z0 z1 step (metres from the point, x east, z south; ~ water)
import { ground } from './land.mjs';
const [lon, lat, x0, x1, z0, z1, step] = process.argv.slice(2).map(Number);
const f = await ground({ lon, lat, yaw: 0 }, Math.max(...[x0, x1, z0, z1].map(Math.abs)) + 100, true);
console.log('origin', f.y0.toFixed(2));
let s = 'z\\x  ';
for (let x = x0; x <= x1; x += step) s += String(x).padStart(5);
console.log(s);
for (let z = z0; z <= z1; z += step) {
  let l = String(z).padStart(5);
  for (let x = x0; x <= x1; x += step) {
    const h = f(x, z),
      w = f.water(x, z);
    l += w !== null && w > h ? '    ~' : (h + f.y0).toFixed(0).padStart(5);
  }
  console.log(l);
}
