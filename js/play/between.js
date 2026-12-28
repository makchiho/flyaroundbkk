// Who drives or waits between the lens and your own vehicle is drawn thin, or the one behind you in a queue would be all you see. Only the
// picture: it stays as solid as it is. Pure sums, runs in Node.
/** how much of a box { x, z, yaw, hl, hw, y0, y1 } to take away for a lens at e that looks at p, a point of your own: 0 .. 1 */
import { len } from './len.js';
export function thin(b, e, p) {
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    // both in the frame of the box
    ax = (e.x - b.x) * c - (e.z - b.z) * s,
    az = (e.x - b.x) * s + (e.z - b.z) * c,
    dx = (p.x - e.x) * c - (p.z - e.z) * s,
    dz = (p.x - e.x) * s + (p.z - e.z) * c,
    dy = p.y - e.y;
  // the lens in it, or right over its roof
  if (Math.abs(ax) < b.hl + 0.5 && Math.abs(az) < b.hw + 0.5 && e.y < b.y1 + 0.7 && e.y > b.y0 - 0.3) return 1;
  let from = 0,
    to = 1;
  for (const [a, d, lo, hi] of [
    [ax, dx, -b.hl - 0.2, b.hl + 0.2],
    [az, dz, -b.hw - 0.35, b.hw + 0.35],
    [e.y, dy, b.y0, b.y1 + 0.15],
  ]) {
    if (Math.abs(d) < 1e-6) {
      if (a < lo || a > hi) return 0;
      continue;
    }
    const u = (lo - a) / d,
      v = (hi - a) / d;
    from = Math.max(from, Math.min(u, v));
    to = Math.min(to, Math.max(u, v));
  }
  return from < to ? 0.74 : 0;
}
const some = new Set();
/** boxes: what stands about, as js/play/vehicles.js gives it; own: { x, y, z, half } or null. Sets v.thin of the vehicles of the traffic */
export function veil(boxes, e, own, dt) {
  const want = new Map();
  if (own) {
    // the back end of the vehicle, a little over its middle: that is what one looks at
    const l = len(e.x - own.x, e.z - own.z) || 1,
      k = Math.min(own.half * 0.7, l * 0.5) / l,
      p = { x: own.x + (e.x - own.x) * k, y: own.y + 0.8, z: own.z + (e.z - own.z) * k };
    for (const b of boxes) {
      const t = b.ride?.from === 'traffic' ? thin(b, e, p) : 0;
      if (t) (want.set(b.ride.v, t), some.add(b.ride.v));
    }
  }
  for (const v of some) {
    const t = want.get(v) || 0;
    v.thin = (v.thin || 0) + (t - (v.thin || 0)) * (1 - Math.exp(-dt * (t ? 9 : 4)));
    if (!t && v.thin < 0.04) (some.delete(v), (v.thin = 0));
  }
}
