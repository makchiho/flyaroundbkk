// The nearest dry ground on which a vehicle can stand, for one that has sunk or was wanted where there is only water and no road near.
//   bank(x, z, S, me) -> { x, z, y, a } or null     S: its numbers (vehicles-specs.js), me: the vehicle itself, which is not in its own way
// It stands with its back to the water. Flat ground first; if there is none within reach a slope will do.
import * as solid from './solid.js';
const NEAR = 280, // as far as things are solid, js/play/solid.js
  FAR = 1600; // beyond that only the land itself is known: for the middle of a wide lake
const { sin, cos, max, abs, hypot, PI } = Math,
  DEEP = 0.3, // it can stand in so much
  out = [0, 0, 0],
  g = { fixed: true };
export function bank(x, z, S, me = null) {
  const l = S.size[0] / 2,
    b = S.size[1] / 2,
    wet = (px, pz) => {
      const w = solid.wet(px, pz);
      return w !== null && w - solid.ground(px, pz, w + 0.5, g).y > DEEP;
    };
  for (const steep of [0.16, 0.45])
    for (let r = 0; r < FAR; r += r < 40 ? 3 : r < 100 ? 6 : r < NEAR ? 12 : 40)
      for (let i = 0, n = max(1, Math.ceil(r < 60 ? 14 : 28) * (r ? 1 : 0)); i < n; i++) {
        const t = (i / n) * 2 * PI,
          u = sin(t),
          w = cos(t);
        if (wet(x + u * r, z + w * r)) continue;
        // a few metres on from the edge
        const px = x + u * (r ? r + l + 1 : 0),
          pz = z + w * (r ? r + l + 1 : 0),
          a = r ? PI / 2 - Math.atan2(u, -w) : 0,
          y = solid.ground(px, pz, solid.bare(px, pz) + 0.3, g).y,
          c = cos(a),
          s = sin(a);
        let fine = !wet(px, pz);
        for (const p of [-1, 1])
          for (const q of [-1, 1]) {
            if (!fine) break;
            const cx = px + c * p * l + s * q * b,
              cz = pz - s * p * l + c * q * b;
            fine = !wet(cx, cz) && abs(solid.ground(cx, cz, y, g).y - y) < steep * hypot(l, b);
          }
        for (const p of [-0.35, 0, 0.35]) {
          if (!fine) break;
          const o = solid.push(px + c * p * S.size[0], pz - s * p * S.size[0], b + 0.2, y + 0.45, 1.3, out, me);
          fine = hypot(o[0], o[1]) < 0.02;
        }
        if (fine) return { x: px, z: pz, y, a };
      }
  return null;
}
