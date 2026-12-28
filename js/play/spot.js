// Where somebody is put down who comes from the air or from the map: on a pavement or a square closed to cars, and where the first picture is a
// good one: room for the camera behind (else it is taken over the player's ear), a free view ahead, and rather in the sun.
//   choose(x, z, yaw, sun, over, either)  -> { x, z, y, yaw, sure }   near x, z, looking along yaw (the street there); sun: towards it, or null;
//                           over: { x, z } of the flight, from which it should not be far; sure: one of the places below, yaw is its own;
//                           either: along the street the other way will do as well -> yaw: the better one, good: nothing is wrong with it
//   faults(s, yaw)          -> how many things are wrong with standing at s: 0 is what is wanted
//   wheel(x, z, room, S)    the same for whoever comes at the wheel: a road wide enough, open sky, and nothing before the lens. room(x, z, yaw) finds
//                           a free place on the street there, S is the vehicle's own (js/play/garage/) -> { x, z, y, a } or null
//   furnished(x, z)         poles, stands and signs stand there too: before that nobody can say what will be before the lens
//   blind(x, z)             the kerbs of the district round Siam are not known yet: nobody can say where a pavement is there
// tools/test/landings.mjs tries it from everywhere along the opening flight.
import * as solid from './solid.js';
import { against, among } from './lanes.js';
import * as walk from './walk.js';
import * as camera from './camera.js';
import { hooks } from '../hooks.js';
import { cells, S } from '../engine.js';
import { O, home } from '../land/frame.js';
// The first picture on foot for whoever presses "Walk" over Siam: the pavement of Henri Dunant Road to the north, open sky, the Skytrain
// across the street ahead, people, free kerb 9 to 12 m on; on a phone held upright too, by day and by night
export const START = [520.5, -30, 0.175];
// And for whoever presses "Drive" there: the nearest lane lies in the shade under the skytrain. Chosen by hand instead: open sky, the sun of the afternoon
// on the houses ahead and a free road, past the last side street that keeps the traffic waiting: 250 m to the first corner
export const LANE = [505.2, -170, 0.148];
// Everybody who is online begins at one of the two, so not on the very same stone: along the pavement and across it, or further up the lane, wherever it is
// just as good (tools/dev/hud/slots.mjs). An invited friend is put beside the friend anyway
const any = (n) => Math.floor(Math.random() * n);
export function start(from) {
  const [e, n, yaw] = from,
    [on, side] = from === START ? [any(7) * 3 - 9, any(3) * -1.2] : [any(8) * 10, 0];
  return [e + Math.sin(yaw) * on + Math.cos(yaw) * side, n + Math.cos(yaw) * on - Math.sin(yaw) * side, yaw];
}
// Seen with one's own eyes, for whoever comes before the kerbs or where nothing else is any good: east, north, the way to look
const KNOWN = [
  START,
  [327.2, 145.6, 1.8],
  [500, 118, 1.57],
  [579.9, 104.9, -1.74],
  [249, 118, -2.75],
  [79.1, 159.2, 1.74],
  [747.9, 102.1, 3.14],
  [-228.8, 208.5, -3],
];
const district = (x, z) => home() && x + O.x > -264 && x + O.x < 1896 && -(z + O.z) > -496 && -(z + O.z) < 592;
export const blind = (x, z) => !hooks.groundY && district(x, z);
// What stands along the roads (poles, stands, signs: js/th/roadside/) comes a second or two after the houses. Is it there, round x, z?
// (this file comes after the first picture: what stood by then is not announced again, and nobody waits for it)
const lined = new Set(cells.keys());
hooks.stuff.push((key) => lined.add(key));
hooks.drop.push((cell) => lined.delete(cell.key));
export function furnished(x, z, reach = 20) {
  if (!hooks.roadside) return true;
  for (const [key, c] of cells)
    if (!lined.has(key) && Math.max(Math.abs(c.mid.x - x), Math.abs(c.mid.z - z)) < S / 2 + reach) return false;
  return true;
}
const paved = (x, z, y) => {
  const g = solid.ground(x, z, y + 0.3);
  return g.kind !== 'asphalt' && g.water === null;
};
const free = (s, a, far) =>
  far * solid.ray(s.x, s.y + 1.5, s.z, s.x + Math.sin(a) * far, s.y + 1.5, s.z - Math.cos(a) * far, 0.35, true);
// (so close together that a kiosk ten metres away does not stand between two of them)
const FAN = [0, -0.05, 0.05, -0.1, 0.1, -0.15, 0.15],
  ahead = (s, yaw) => FAN.reduce((far, a) => (far < 6 ? far : Math.min(far, free(s, yaw + a, 24))), 24);
// What spoils the picture of a lens `back` metres behind x, y, z, `up` above and `side` to the right of it: something between the two, something within reach of the
// lens, or a post or a wall that fills a good part of what is seen. Only what stands for good counts.
export function clutter(x, y, z, yaw, back, up, side = 0) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    [px, py, pz] = [x - s * back + c * side, y + up, z + c * back + s * side],
    tip = Math.atan2(up, back);
  let n = solid.ray(x, y, z, px, py, pz, 0.15, true) < 1 ? 2 : 0;
  if (solid.inside(px, pz, 2, py - 0.6, 1.2).length) n++;
  let close = 0;
  for (let i = -4; i <= 4; i++)
    for (const e of [0.25, 0, -0.15]) {
      const a = yaw + i * 0.14,
        k = Math.cos(e - tip) * 4;
      close += solid.ray(px, py, pz, px + Math.sin(a) * k, py + Math.sin(e - tip) * 4, pz - Math.cos(a) * k, 0.02, true) < 1;
    }
  return n + (close > 1 ? 1 : 0);
}
export function faults(s, yaw) {
  let n = clutter(s.x, s.y + 1.5, s.z, yaw, 2.9, 0.55, 0.42);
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
/** ms: how long it may look, with something good in hand and with nothing; far: for whoever comes in the cloud; last: how the last search went, for the tests */
export const tune = { ms: [45, 160], far: [160, 400] },
  last = { tries: 0, of: 0, ms: 0, wrong: 0 };
const RINGS = [0, 12, 24, 36, 46],
  WIDE = 2.75; // half of a road on which one likes to begin
export function wheel(x, z, room, S) {
  const [back, high, low] = S.view.chase,
    seen = [],
    t0 = performance.now();
  let best = null,
    most = -1e9,
    wrong = 9;
  for (const far of RINGS) {
    for (let i = 0, n = far ? Math.ceil(far / 4) : 1; i < n; i++) {
      const q = solid.street(x + Math.sin((i / n) * 6.2832) * far, z + Math.cos((i / n) * 6.2832) * far, far ? 9 : 60);
      if (!q || seen.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 7) || !solid.ready(q.x, q.z, 6)) continue;
      seen.push(q);
      const yaw = Math.atan2(q.dx, -q.dz);
      for (const a of [yaw, yaw + Math.PI]) {
        const p = room(q.x, q.z, a);
        if (!p || Math.hypot(p.x - x, p.z - z) > 60) continue;
        const to = Math.PI / 2 - p.a, // a road on a bridge has its own mind
          d = Math.hypot(p.x - x, p.z - z);
        let k = clutter(p.x, p.y + low, p.z, to, back, high - low);
        if (q.half < WIDE) k += q.half < 2 ? 2 : 1;
        if (q.class === 0 || q.y > solid.bare(q.x, q.z) + 4) k++; // nobody means the motorway
        if (against(p.x, p.z, to)) k += 3;
        if (solid.ray(p.x, p.y + S.size[2] + 0.1, p.z, p.x, p.y + 12, p.z, 0.02, true) < 1) k++;
        const ahead =
          24 * solid.ray(p.x, p.y + 1.5, p.z, p.x + Math.sin(to) * 24, p.y + 1.5, p.z - Math.cos(to) * 24, 0.35, true);
        if (ahead < 14) k++;
        const worth = -20 * k + ahead * 0.12 + Math.min(q.half, 5) - d * 0.12 - (a === yaw ? 0 : 0.5);
        if (worth > most) ((most = worth), (best = p), (wrong = k));
      }
      if (performance.now() - t0 > tune.far[1]) return best;
    }
    if (!wrong && far) break;
  }
  return best;
}
export function choose(x, z, yaw, sun = null, over = null, either = false) {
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
  // of ten looks to both sides of the street that way, how many end at the front of a house close by: a row of shops has them all, a lawn none
  const rows = (s, q, way) => {
    const [ux, uz] = [Math.sin(way), -Math.cos(way)],
      far = q.half + 9;
    let n = 0;
    for (const k of [6, 13, 20, 27, 34])
      for (const side of [far, -far]) {
        const [px, pz] = [q.x + ux * k, q.z + uz * k];
        n += solid.ray(px, s.y + 3.2, pz, px - uz * side, s.y + 3.2, pz + ux * side, 0.02, true) < 1;
      }
    return n;
  };
  // from afar: rather beside a street where something happens than in the yard behind it
  const life = (s, q, way) => {
    const [ux, uz] = [Math.sin(way), -Math.cos(way)],
      // under or beside a stand: of many a roof only the posts or the bench below are solid, and it may hang right before the lens
      tight = [0, -1.5].some((k) => solid.inside(s.x + ux * k, s.z + uz * k, 1.9, s.y + 0.25, 2).length) ? 12 : 0;
    // a lane of concrete is no asphalt, but cars drive there just the same
    const lane = town && q && q.off < q.half + 0.2 ? 12 : 0;
    return (q ? Math.min(q.half, 5) * 1.6 - Math.max(0, q.off - q.half - 2) * 0.4 : 0) - tight - lane;
  };
  // whoever is sent to a street wants to stand beside it, not in the yard behind the houses because there is more room:
  // first up and down that street on both its pavements, whichever way the map happened to look at it
  const town = either ? solid.street(x, z, 12) : null,
    spots = tries.map(([a, b]) => (a || b ? [x + fx * a - fz * b, z + fz * a + fx * b] : null));
  if (town) {
    const rim = town.half + 1.3,
      along = [];
    for (let k = 0; k <= 56; k += 7)
      for (const a of k ? [k, -k] : [0])
        for (const b of [rim, -rim]) along.push([town.x + town.dx * a - town.dz * b, town.z + town.dz * a + town.dx * b]);
    spots.unshift(...along);
  }
  let best = first,
    most = -1e9,
    wrong = 9;
  Object.assign(last, { tries: 0, of: spots.length });
  for (const p of spots) {
    const s = p ? walk.pavement(...p, 10) : first,
      off = Math.hypot(s.x - first.x, s.z - first.z);
    if (off <= 60 && Math.abs(s.y - first.y) < 1.5 && solid.ready(s.x, s.z, 6) && solid.ready(s.x + fx * 14, s.z + fz * 14, 12)) {
      // nobody has said which way: along the street at whose side it is, this way or that
      const q = either && solid.street(s.x, s.z, 14);
      let way = q ? Math.atan2(q.dx, -q.dz) : yaw,
        n = faults(s, way),
        front = q ? rows(s, q, way) : 0;
      if (either) {
        const m = faults(s, way + Math.PI),
          back = q ? rows(s, q, way + Math.PI) : 0;
        if (m < n || (m === n && ahead(s, way + Math.PI) * 0.12 + back > ahead(s, way) * 0.12 + front + 0.24))
          ((n = m), (front = back), (way += Math.PI));
      }
      if (distant(s)) n++;
      if (town && (!q || q.off > q.half + 5)) ((n += 2), (front = 0));
      const lit =
          sun?.y > 0.05 &&
          solid.ray(s.x, s.y + 1.5, s.z, s.x + sun.x * 90, s.y + 1.5 + sun.y * 90, s.z + sun.z * 90, 0.35, true) === 1,
        worth =
          -20 * n + ahead(s, way) * 0.12 + (lit ? 1.5 : 0) - off * 0.04 + (either ? life(s, q, way) + front * (town ? 2 : 1) : 0);
      if (worth > most) ((most = worth), (best = either ? { ...s, yaw: way, good: !n } : s), (wrong = n));
    }
    // it is a moment in which the picture stands: longer only as long as nothing good has been found
    const ms = performance.now() - t0;
    Object.assign(last, { ms, wrong });
    last.tries++;
    const [some, none] = either ? tune.far : tune.ms;
    if (ms > none || (ms > some && !wrong)) break;
  }
  return (wrong && district(x, z) && known(o.x, o.z)) || best;
}
