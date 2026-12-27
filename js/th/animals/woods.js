// Where the trees really stand, for those that live in them: those of the towns' cells and of the woods and fields outside, as they arrive
import { hooks } from '../../hooks.js';
import { CITY } from '../../city.js';
import { O } from '../../land/frame.js';
import { SPECIES, kindOf, heightOf } from '../../species.js';
const S = 1250,
  { x: GX, y: GY } = CITY.grid,
  all = new Map(); // who brought them -> { x, z: south-west corner in country metres, z minus north, side, t }
hooks.wild.push((id, w) => (w?.t ? all.set(id, w) : all.delete(id)));
hooks.cell.push((c, D) => {
  if (D.t?.length) all.set(c, { x: c.x0 ?? GX + c.cx * S, z: (c.z0 ?? -(GY + (c.cy + 1) * S)) + S, side: S, t: D.t });
});
hooks.drop.push((c) => all.delete(c));
/** the trees within r metres of a place in the scene, at least `least` metres tall: [[x, z, height, radius of the crown, sort, how it is turned, how full it is], ...] */
export function trees(x, z, r, least = 3) {
  const out = [],
    X = x + O.x,
    Z = z + O.z;
  for (const w of all.values()) {
    const a = (X - w.x) / w.side,
      b = (w.z - Z) / w.side,
      q = r / w.side;
    if (a < -q || a > 1 + q || b < -q || b > 1 + q) continue;
    const { t } = w,
      k = 65535 / w.side;
    for (let i = 0; i < t.length; i += 4) {
      const dx = t[i] / k + w.x - X,
        dz = w.z - t[i + 1] / k - Z;
      if (dx * dx + dz * dz > r * r) continue;
      const h = heightOf(t[i + 2]);
      if (h < least) continue;
      const kind = SPECIES[kindOf(t[i + 2])];
      const full = 0.6 + 0.1 * (t[i + 3] & 7); // how full its crown is
      out.push([x + dx, z + dz, h, h * (kind?.wide ?? 0.4) * full, kind?.id, ((t[i + 3] >> 3) / 8192) * 62.8318, full]);
    }
  }
  return out;
}
