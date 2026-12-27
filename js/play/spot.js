// Where somebody is put down who comes from the air or from the map: on a pavement or a square closed to cars, and where the first picture is a
// good one: room for the camera behind (else it is taken over the player's ear), a free view ahead, and rather in the sun.
//   choose(x, z, yaw, sun, over)  -> { x, z, y, yaw, sure }   near x, z, looking along yaw (the street there); sun: towards it, or null;
//                           over: { x, z } of the flight, from which it should not be far; sure: one of the places below, yaw is its own
//   faults(s, yaw)          -> how many things are wrong with standing at s: 0 is what is wanted
//   blind(x, z)             the kerbs of the district round Siam are not known yet: nobody can say where a pavement is there
// tools/test/landings.mjs tries it from everywhere along the opening flight.
import * as solid from './solid.js';
import { among } from './lanes.js';
import * as walk from './walk.js';
import * as camera from './camera.js';
import { hooks } from '../hooks.js';
import { O, home } from '../land/frame.js';
// The first picture on foot for whoever presses "Walk" over Siam: the pavement of Henri Dunant Road to the north, open sky, the Skytrain
// across the street ahead, people, free kerb 9 to 12 m on; on a phone held upright too, by day and by night
export const START = [520.5, -30, 0.42];
// Seen with one's own eyes, for whoever comes before the kerbs or where nothing else is any good: east, north, the way to look
const KNOWN = [
  START,
  [327.2, 145.6, 1.8],
  [480.6, 118.2, -1.4],
  [579.9, 104.9, -1.74],
  [297.4, 118.8, -1.4],
  [79.1, 159.2, 1.74],
  [747.9, 102.1, 3.14],
  [-228.8, 208.5, -3],
];
const district = (x, z) => home() && x + O.x > -264 && x + O.x < 1896 && -(z + O.z) > -496 && -(z + O.z) < 592;
export const blind = (x, z) => !hooks.groundY && district(x, z);
const paved = (x, z, y) => {
  const g = solid.ground(x, z, y + 0.3);
  return g.kind !== 'asphalt' && g.water === null;
};
const free = (s, a, far) =>
  far * solid.ray(s.x, s.y + 1.5, s.z, s.x + Math.sin(a) * far, s.y + 1.5, s.z - Math.cos(a) * far, 0.35, true);
// (so close together that a kiosk ten metres away does not stand between two of them)
const FAN = [0, -0.05, 0.05, -0.1, 0.1, -0.15, 0.15],
  ahead = (s, yaw) => FAN.reduce((far, a) => (far < 6 ? far : Math.min(far, free(s, yaw + a, 24))), 24);
export function faults(s, yaw) {
  let n = 0;
  // on the carriageway, or with a foot over the kerb
  if (!paved(s.x, s.z, s.y) || [0, 1.57, 3.14, 4.71].some((a) => !paved(s.x + Math.sin(a) * 0.8, s.z + Math.cos(a) * 0.8, s.y)))
    n++;
  if (among(s.x, s.z, s.y)) n++;
  // on the strip between two carriageways: asphalt on both sides, a few steps away
  const t = solid.street(s.x, s.z, 40);
  if (t) {
    if (t.off < t.half - 0.3 && !hooks.groundY) n++;
    let wide = 0;
    for (const k of [1, -1]) {
      let d = 0.5;
      while (d < 12 && paved(s.x - t.dz * d * k, s.z + t.dx * d * k, s.y)) d += 0.5;
      wide += d >= 12 ? 99 : d;
    }
    if (wide < 16) n++;
  }
  if (camera.room(s.x, s.y + 1.5, s.z, yaw, 3.4) < 3.1) n++;
  if (ahead(s, yaw) < 14) n++;
  if (solid.inside(s.x, s.z, 0.28, s.y + 0.5, 1.1).length) n += 2;
  return n;
}
function known(x, z) {
  let best = null,
    far = 400;
  for (const [E, N, yaw] of KNOWN) {
    const d = Math.hypot(E - O.x - x, -N - O.z - z);
    if (d < far) ((far = d), (best = { x: E - O.x, z: -N - O.z, yaw }));
  }
  return best && { ...best, sure: true, y: solid.ground(best.x, best.z, solid.bare(best.x, best.z) + 0.5).y };
}
const ALONG = [0, 5, -5, 11, -11, 19, -19, 30, -30],
  ACROSS = [0, 16, -16, 26, -26, 38, -38];
/** ms: how long it may look, with something good in hand and with nothing; last: how the last search went, for the tests */
export const tune = { ms: [45, 160] },
  last = { tries: 0, of: 0, ms: 0, wrong: 0 };
export function choose(x, z, yaw, sun = null, over = null) {
  if (Math.hypot(START[0] - O.x - x, -START[1] - O.z - z) < 1) return known(x, z);
  const o = over || { x, z },
    distant = (s) => Math.hypot(s.x - o.x, s.z - o.z) > 195;
  if (blind(x, z)) {
    const k = known(o.x, o.z);
    if (k) return k;
  }
  const first = walk.pavement(x, z);
  if (yaw === undefined) return first;
  const fx = Math.sin(yaw),
    fz = -Math.cos(yaw),
    t0 = performance.now(),
    tries = ALONG.flatMap((a) => ACROSS.map((b) => [a, b])).sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
  let best = first,
    most = -1e9,
    wrong = 9;
  Object.assign(last, { tries: 0, of: tries.length });
  for (const [along, across] of tries) {
    const s = along || across ? walk.pavement(x + fx * along - fz * across, z + fz * along + fx * across, 10) : first,
      off = Math.hypot(s.x - first.x, s.z - first.z);
    if (off <= 60 && Math.abs(s.y - first.y) < 1.5 && solid.ready(s.x, s.z, 6) && solid.ready(s.x + fx * 14, s.z + fz * 14, 12)) {
      const n = faults(s, yaw) + (distant(s) ? 1 : 0),
        lit =
          sun?.y > 0.05 &&
          solid.ray(s.x, s.y + 1.5, s.z, s.x + sun.x * 90, s.y + 1.5 + sun.y * 90, s.z + sun.z * 90, 0.35, true) === 1,
        worth = -20 * n + ahead(s, yaw) * 0.12 + (lit ? 1.5 : 0) - off * 0.04;
      if (worth > most) ((most = worth), (best = s), (wrong = n));
    }
    // it is a moment in which the picture stands: longer only as long as nothing good has been found
    const ms = performance.now() - t0;
    Object.assign(last, { ms, wrong });
    last.tries++;
    if (ms > tune.ms[1] || (ms > tune.ms[0] && !wrong)) break;
  }
  return (wrong && district(x, z) && known(o.x, o.z)) || best;
}
