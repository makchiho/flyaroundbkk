// A raft of the Mae Klong as a list of canes, for the one that runs to the timetable (raft.js) and for those that lie at the bank (index.js).
// x forward, y = 0 at the water, z to the right. Plain numbers, runs anywhere.
export const HALF = 4.6, SIDE = 1.15, FLOOR = 0.2, SEAT = 0.56; // prettier-ignore
export const BENCHES = [-1.7, -0.2, 1.3];
const GREEN = 0x8f9450, STRAW = 0xb8a262, OLD = 0x9a8450, dice = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); }; // prettier-ignore
/** level 0 near, 1, 2 from afar -> [[colour, [x, y, z], [x, y, z], radius], ...] and the lashings of bast */
export function bars(level) {
  const L = [],
    n = level > 1 ? 6 : 13,
    r = level > 1 ? 0.18 : 0.087;
  // the floor: thick canes side by side, root ends and tips by turns, so that they end ragged
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) / n - 0.5) * 2 * SIDE, a = -HALF + 0.05 + 0.4 * dice(i), b = HALF - 0.05 - 0.45 * dice(i, 1), y = FLOOR - 0.09 + 0.012 * dice(i, 2); // prettier-ignore
    L.push([[GREEN, STRAW, OLD][Math.floor(dice(i, 3) * 3)], [a, y, z], [b, y + 0.03, z], r]);
  }
  const lash = [];
  // cross pieces, over and under
  for (const x of level > 1 ? [-3.3, 3.3] : [-3.7, -2.4, 0.5, 2.6, 3.8]) {
    L.push([OLD, [x, FLOOR + 0.035, -SIDE - 0.06], [x, FLOOR + 0.035, SIDE + 0.06], 0.045]);
    if (!level) for (let i = 1; i < n; i += 2) lash.push([x, FLOOR + 0.02, ((i + 0.5) / n - 0.5) * 2 * SIDE]);
  }
  if (level > 1) return { canes: L, lash };
  // the benches: a frame of canes on short legs, slats across
  for (const s of [1, -1]) {
    L.push([STRAW, [-2.15, SEAT - 0.09, s * 0.86], [1.75, SEAT - 0.09, s * 0.86], 0.04]);
    for (const x of [-2.05, -0.2, 1.65]) L.push([OLD, [x, FLOOR - 0.04, s * 0.86], [x, SEAT - 0.06, s * 0.86], 0.042]);
  }
  for (const x of BENCHES) for (let k = 0; k < 4; k++) L.push([k & 1 ? STRAW : GREEN, [x - 0.15 + k * 0.1, SEAT - 0.035, -0.98], [x - 0.15 + k * 0.1, SEAT - 0.035, 0.98], 0.048]); // prettier-ignore
  // the forked post at the stern with the long pole that steers, and a place to sit beside it
  L.push([OLD, [-3.95, FLOOR - 0.05, 0.42], [-3.95, 0.98, 0.42], 0.045], [OLD, [-3.95, 0.86, 0.42], [-3.95, 1.1, 0.54], 0.03], [OLD, [-3.95, 0.86, 0.42], [-3.95, 1.1, 0.3], 0.03]); // prettier-ignore
  L.push([STRAW, [-2.75, 1.16, 0.3], [-6.9, -0.35, 0.6], 0.038]);
  for (const s of [-1, 1]) L.push([OLD, [-3.3, FLOOR, s * 0.36], [-3.3, 0.5, s * 0.36], 0.045]);
  for (let k = 0; k < 3; k++) L.push([STRAW, [-3.4 + k * 0.1, 0.53, -0.5], [-3.4 + k * 0.1, 0.53, 0.5], 0.048]);
  return { canes: L, lash };
}
/** what goes with them: bags that keep dry, a box of ice; [colour, x, y, z, radius, height] */
export const BAGS = [[0xe0762a, 2.75, FLOOR, -0.55, 0.19, 0.58], [0x2f6fa8, 3.1, FLOOR, -0.2, 0.17, 0.5], [0xe3b52e, 2.7, FLOOR, 0.35, 0.18, 0.54]]; // prettier-ignore
