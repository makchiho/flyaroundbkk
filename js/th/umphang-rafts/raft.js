// The raft that drifts down the Mae Klong to a timetable (js/th/transit/water.js, `umphang`), in the shapes of js/th/transit. Runs in Node.
import { Shape } from '../transit/shape.js';
import { K } from '../transit/kinds.js';
import { BAGS, BENCHES, FLOOR, HALF, SEAT, SIDE, bars } from './bars.js';
export function raft(lod) {
  const S = new Shape(),
    { canes, lash } = bars(lod);
  canes.forEach(([colour, a, b, r], i) => S.ink(K.wood, colour, { seed: i }).rod(a, b, r, { n: lod ? (lod > 1 ? 4 : 5) : 8, cap: !lod })); // prettier-ignore
  S.ink(K.curtain, 0x5b4a2c);
  for (const [x, y, z] of lash) S.rod([x - 0.06, y, z - 0.05], [x + 0.06, y + 0.05, z + 0.05], 0.022, { n: 4 });
  if (lod > 1) return S;
  for (const [colour, x, y, z, r, h] of BAGS) {
    S.ink(K.curtain, colour).rod([x, y, z], [x, y + h, z], r, { n: lod ? 6 : 10, cap: true });
    S.rod([x, y + h, z], [x, y + h + 0.12, z], r * 0.5, { n: lod ? 5 : 8, cap: true });
  }
  S.ink(K.paint, 0xd9dcd8).box(2.95, FLOOR, 0.55, 3.45, FLOOR + 0.34, 0.95).ink(K.paint, 0x2f6fa8).box(2.93, FLOOR + 0.34, 0.53, 3.47, FLOOR + 0.4, 0.97); // prettier-ignore
  // who steers is the first
  S.seats = [{ hip: [-3.3, 0.67, 0], f: 1, side: 0, crew: true }];
  for (const x of BENCHES) for (const s of [1, -1]) S.seats.push({ hip: [x, SEAT + 0.11, s * 0.5], f: 1, side: 0 });
  return S;
}
/** a line of BOATS in js/th/transit/boats.js */
export const RAFT = { make: raft, half: HALF, pitch: 10, side: SIDE, floor: FLOOR + 0.06, door: [2.2, 0.8], walk: [[-2.6, -0.16, 4, 0.16, FLOOR + 0.06], [2.05, -0.95, 2.5, 0.95, FLOOR + 0.06]] }; // prettier-ignore
