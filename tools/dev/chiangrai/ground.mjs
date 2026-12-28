// In the page: what lies on the ground of a place, by its own metres. ground.mjs?: scan(id, x0, x1, dx, z0, z1, dz) -> for every x the runs along z: kind, from, height
import { ground } from '../../../js/play/solid.js';
import { site } from '../../../js/th/site.js';
import { list } from '../../../js/th/list.js';
import { zero } from '../../../js/th/index.js';
import { O } from '../../../js/land/frame.js';
export function scan(id, x0, x1, dx, z0, z1, dz = 0.25) {
  const s = site(list.find((p) => p.id === id)),
    y0 = zero(id),
    out = [];
  for (let x = x0; x <= x1; x += dx) {
    const runs = [];
    let was = '';
    for (let z = z0; z <= z1; z += dz) {
      const [E, N] = s.toCountry(x, z),
        g = ground(E - O.x, -N - O.z, y0 + 6),
        k = g.kind + ' ' + (g.y - y0).toFixed(2);
      if (k !== was) runs.push(`${z.toFixed(2)}:${k}`);
      was = k;
    }
    out.push(x + ' | ' + runs.join('  '));
  }
  return out.join('\n');
}
