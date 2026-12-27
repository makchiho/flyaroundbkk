// Walks a line of a place in the whole game, for play.js: every step is the game's own, only the hand is ours.
//   js=return (await import('/sukhothai/tools/dev/sukhothai/follow.mjs')).go('erawan-falls', 300)
// a third word picks another line than that of the place's name; a list of [x, z] there is walked as it is (say it again in each call that goes on);
// goes on for so many metres from where the last call stopped, and tells where it stands and where it could not get on.
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
import { TRAIL } from '../../../js/th/erawan-falls/ways.js';
const { hypot, atan2, round } = Math;
// the way up, from the road to the seventh level, over the three bridges
const WAY = {
  // up to the shelter, by the two fish, down to the fire mouth and up again, round the pit and out to the river
  sangkhalok: () => [[-46, 2.6], [-36, 1.5], [-29, 1.4], [-16, 1.4], [-0.6, 2.2], [8, 1.4], [11, 3], [12.95, 3], [12.95, -1], [14.2, -2.2], [12.95, -1], [12.95, 3], [20, 3], [29, 2.8], [29, 1.6], [34, 1.6], [60, 4], [85, 3.6], [91.4, 3.2], [104.6, -8.6], [108.4, -8.6]], // prettier-ignore
  // over the ridge from one hill to the other, up the stair to the chedi and down again; and the last gate by itself
  fire: () => [[119, -128], [119.1, -135.7], [135.5, -188], [134, -193], [124, -196], [134, -193], [135.5, -188], [119.1, -135.7]], // prettier-ignore
  gold: () => [[125.9, -207], [110.9, -221], [97, -233.8], [15.2, -283.6], [-20, -303], [-52, -318], [-104, -343], [-109, -345], [-104, -343], [-52, -318], [-20, -303]],
  gate: () => [[0, 442], [0, 482], [-10.8, 486], [-11.5, 512], [-11, 540], [-10, 560], [0, 566], [0, 578]],
  // round the elephants, up to the hill of fire by its stair, through the gate of the garden of towers and on to the lady
  'si-satchanalai': () => [[0, 92], [0, 58], [-10.5, 56], [-20, 40], [-21, 4], [-20.5, -20.5], [0, -21.5], [0, -56], [60, -80], [119, -124], [119.1, -135.7], [135.5, -188], [134, -193], [124, -196], [134, -193], [135.5, -188], [119.1, -135.7], [122, -40], [100, 88], [-5, 100], [-5.4, 128], [-6, 150], [-10, 153.5], [-16, 164], [-20, 180], [-17, 196], [-14.5, 212], [-15, 228], [-6, 240.5], [-7, 262], [-5, 283], [-14, 292], [-14.5, 340], [-5, 366], [-3, 400], [0, 442], [0, 482], [-10.8, 486], [-11.5, 512], [-11, 540], [-10, 560], [0, 566]], 'erawan-falls': () => [...TRAIL[0], ...TRAIL[1].slice(0, 2), ...TRAIL[2].slice(1), ...TRAIL[3], ...TRAIL[4].slice(0, TRAIL[4].findIndex((p) => p[0] === 30.7) + 1), ...TRAIL[5].slice(1)] }; // prettier-ignore
let line, what = '', at = 0, gone = 0; // prettier-ignore
export async function go(id, metres, way = id) {
  const { T, play, camera } = window,
    { me } = play;
  if (what !== id + JSON.stringify(way)) {
    // another line than last time begins at its first point
    what = id + JSON.stringify(way);
    at = gone = 0;
    const { place } = await import(`../../../js/th/${id}/place.js`),
      s = site(place);
    line = [];
    (Array.isArray(way) ? way : WAY[way]()).forEach((p, i, L) => {
      const q = L[i - 1] || p, n = Math.max(1, round(hypot(p[0] - q[0], p[1] - q[1]))); // prettier-ignore
      for (let k = 1; k <= n; k++) {
        const x = q[0] + ((p[0] - q[0]) * k) / n, z = q[1] + ((p[1] - q[1]) * k) / n; // prettier-ignore
        line.push([...toScene(...s.toCountry(x, z)), x, z]);
      }
    });
  }
  const stuck = [], how = {}, until = gone + metres; // prettier-ignore
  let still = 0, settled = gone, low = 1e9, high = -1e9; // prettier-ignore
  while (gone < until && at < line.length) {
    const p = line[at], d = hypot(p[0] - me.x, p[1] - me.z); // prettier-ignore
    if (d < 0.9 || still > 10) {
      if (still > 10) stuck.push({ x: round(p[2]), z: round(p[3]), y: +me.y.toFixed(1), off: +d.toFixed(1), mode: play.mode });
      if (still > 10 && d > 12) break;
      at++;
      gone++;
      still = 0;
      continue;
    }
    if (gone - settled > 25) (await T.settle(120), (settled = gone));
    camera.view.yaw = atan2(p[0] - me.x, -(p[1] - me.z));
    Object.assign(T.hand, { move: [0, 1], look: [0, 0] });
    T.step(1 / 30);
    still += 1 / 30;
    how[play.body.mode] = round(100 * ((how[play.body.mode] || 0) + 1 / 30)) / 100; // seconds on foot, swimming, climbing...
    low = Math.min(low, me.y);
    high = Math.max(high, me.y);
  }
  T.hand.move = [0, 0];
  return { gone, of: line.length, y: +me.y.toFixed(1), low: +low.toFixed(1), high: +high.toFixed(1), t: round(T.t), how, stuck };
}
