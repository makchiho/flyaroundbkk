// Where things lie on the river Sakae Krang, in metres of the place. Banks, bridge and houses of the temple after open map data (OpenStreetMap
// by way of Overture Maps); where each raft lies is my own arrangement, for no map draws them. Pure sums: worker, page and Node.
import { dice } from '../kit/ruins.js';
const { hypot, atan2, floor, max, min, PI } = Math;
export const WATER = -4.6, // the river, below the ground of the temple
  DEG = 180 / PI;
/** the line of the water from the north to the south: the temple's side, on the island Ko Thepho, and the town's */
export const EAST = [[-50.6, -120], [-58, -95.7], [-60.5, -63.6], [-57.9, -42], [-44.9, -13], [-25.5, 10.7], [0.1, 39.9], [11.7, 48], [33, 69.3], [48, 58.3], [58, 66.8], [39.6, 101], [96.8, 126.7], [111.5, 122], [125.7, 116], [138, 114.5], [156.4, 118], [237.3, 152.7], [291.6, 197.1], [343.8, 262.2], [416.7, 336.2], [529, 479.8]], // prettier-ignore
  WEST = [[-175.6, -120], [-174.2, -99.4], [-172, -69], [-165.5, -51], [-161, -41], [-157.4, -30], [-147, -4], [-143.8, 5.5], [-143, 12.9], [-144, 25], [-137.7, 29.6], [-133, 35.4], [-130.8, 43.7], [-131.7, 51.4], [-134, 57], [-122.8, 66.7], [-117, 74], [-115, 81], [-113.8, 91], [-109.7, 99], [-105.9, 103.3], [-98.6, 108], [-90, 111.6], [-78.6, 116.3], [-68, 136], [-66.8, 138.4], [-14.8, 141], [10.9, 159.7], [62.9, 173.4], [74.9, 194.8], [140.7, 228.3], [186, 263.3], [216, 294.9], [269.8, 324.9], [314.3, 370.7], [358.4, 433.3], [378.9, 480]]; // prettier-ignore
/** a bank as points a metre apart, each with the way it runs (u, v) and the way to the water (nx, nz) */
export function line(bank, soft = 5) {
  const p = [];
  bank.slice(1).forEach((b, i) => {
    const a = bank[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]))); // prettier-ignore
    for (let k = 0; k < n; k++) p.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  const s = bank === EAST ? 1 : -1, w = soft; // prettier-ignore
  return p.map(([x, z], i) => {
    const a = p[max(0, i - w)], b = p[min(p.length - 1, i + w)], l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
    return { x, z, u, v, nx: -v * s, nz: u * s };
  });
}
export const BRIDGE = { a: [-76.8, 145.4], b: [36.3, 42.8] };
export const PIER = { x: -128, z: 47.4 }, // the landing below the market, on the line of the water
  TEMPLE = { x: -33, z: 1.6 }; // that of the temple
/** metres from a point to the piece a-b */
export function off(x, z, [ax, az], [bx, bz]) {
  const l = (bx - ax) ** 2 + (bz - az) ** 2, t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); // prettier-ignore
  return hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
}
export const KINDS = 6; // of raft houses
export const LONG = [12.4, 14.4, 13, 10.2, 11.4, 15.2]; // how much of the bank each takes
/** the rafts: { x, z, turn, k, seed, bank, foot: [x, z] of the bank behind it, r } ; +z of a raft looks out over the river */
export function rafts() {
  const out = [];
  for (const [bank, name] of [
    [EAST, 'east'],
    [WEST, 'west'],
  ]) {
    const L = line(bank, 9), r = dice(name === 'east' ? 7 : 23); // prettier-ignore
    let last = -1;
    for (let i = 14; i < L.length - 12;) {
      let k = floor(r() * KINDS);
      if (k === last) k = (k + 1) % KINDS;
      const w = LONG[k], at = L[min(L.length - 1, floor(i + w / 2))], q = 6.4 + r() * 1.4, x = at.x + at.nx * q, z = at.z + at.nz * q; // prettier-ignore
      // room for the bridge, the two landings, the hall afloat before the temple, the open front of the market, and the little bay
      const busy =
        off(x, z, BRIDGE.a, BRIDGE.b) < 15 ||
        (name === 'east' ? (z > -44 && z < 24 && x < 12) || (x > 2 && x < 60 && z < 108) : z > -66 && z < 142 && x < -66);
      // a bank that bends in here leaves no room
      const bent = [-w / 2, w / 2].some((d) => { const e = L[max(0, min(L.length - 1, floor(i + w / 2 + d)))]; return (e.x - at.x) * at.nx + (e.z - at.z) * at.nz > 2.6; }); // prettier-ignore
      const near = out.some((o) => hypot(o.x - x, o.z - z) < (LONG[o.k] + w) / 2 + 0.9);
      if (busy || bent || near) {
        i += 3;
        continue;
      }
      out.push({ x, z, turn: atan2(at.nx, at.nz) * DEG + (r() - 0.5) * 5, k, seed: out.length, bank: name, foot: [at.x, at.z], n: [at.nx, at.nz], r: [r(), r(), r(), r()] }); // prettier-ignore
      last = k;
      i += w + 1.6 + (r() < 0.2 ? 14 : 5) * r();
    }
  }
  return out;
}
