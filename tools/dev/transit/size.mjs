// height, half width and triangles of every car
import { root } from './stub.mjs';
const { CARS } = await import(root + 'js/th/transit/cars.js'),
  { table } = await import(root + 'js/th/transit/text.js');
for (const n in CARS) {
  let y = 0,
    z = 0;
  const P = CARS[n].make(0, () => [0, 0, 1, 1]).arrays().position;
  for (let i = 0; i < P.length; i += 3) {
    y = Math.max(y, P[i + 1]);
    z = Math.max(z, Math.abs(P[i + 2]));
  }
  console.log(n, 'width', (2 * z).toFixed(2), 'height', y.toFixed(2));
}
process.exit(0);
