// The cars in the yards, forecourts and car parks of the hand-made quarters are scenery (js/hero/furniture.js): right from a distance, folded paper from
// the pavement, and with no way in. Those that somebody comes near become cars of the streets, parked in the same place and of the same colour.
import { kinds } from '../hero/furniture.js';
import { S, GX, GY } from '../engine.js';
import { home } from '../land/frame.js';
export const NEAR = 55; // metres; the scenery changes its own models at 75 on a phone
const SORTS = { car: ['sedan', 'sedan', 'hatch', 'suv', 'sedan', 'hatch', 'suv'], pickup: ['pickup'] },
  last = { x: 1e9, z: 0, y: 0 };
/** Takes the rows near x, z out of the lists of one cell: the lists that stay, and the rows that came out */
export function pick(rows, x, z, r = NEAR) {
  const stay = [],
    out = [];
  for (let i = 0; i < rows.length; i += 12)
    (Math.hypot(rows[i] - x, rows[i + 2] - z) < r ? out : stay).push(rows.slice(i, i + 12));
  return [stay, out];
}
/** A row of the scenery as js/traffic.js wants its parked ones. seed: over 0.35 / 97.3 and under 1 / 97.3 it is never a taxi, see modelOf() */
export const asParked = (sort, [x, y, z, a, , , , look, red, green, blue, s]) => ({
  k: SORTS[sort][Math.abs(look) % SORTS[sort].length],
  m: undefined,
  vr: 0,
  col: [red, green, blue],
  sd: (0.4 + 0.55 * (s - Math.floor(s))) / 97.3,
  tone: 0,
  x,
  z,
  a,
  y,
  pitch: 0,
  fl: 0,
  rider: undefined,
  taken: false,
});
/** Called in every picture; looks again only after some steps. parked: the lists of js/traffic.js */
export function yards(eye, parked) {
  if (!home() || eye.y > 30 || Math.hypot(eye.x - last.x, eye.z - last.z) < 8) return;
  ((last.x = eye.x), (last.z = eye.z));
  for (const sort in SORTS)
    for (const name of [sort, sort + 'Kit', sort + 'Far'])
      for (const [key, rows] of kinds[name]?.cells ?? []) {
        const [i, j] = key.split('_').map(Number);
        if (Math.max(Math.abs(GX + (i + 0.5) * S - eye.x), Math.abs(GY + (j + 0.5) * S + eye.z)) > S / 2 + NEAR) continue;
        const [stay, out] = pick(rows, eye.x, eye.z);
        if (!out.length) continue;
        kinds[name].set(key, Float32Array.from(stay.flatMap((r) => [...r])));
        if (name !== sort) continue; // the same cars once more, for another distance
        const at = 'yard ' + key;
        parked.has(at) || parked.set(at, []);
        parked.get(at).push(...out.map((r) => asParked(sort, r)));
      }
}
