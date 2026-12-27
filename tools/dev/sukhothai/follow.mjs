// Walks a line of a place in the whole game, for play.js: every step is the game's own, only the hand is ours.
//   js=return (await import('/sukhothai/tools/dev/sukhothai/follow.mjs')).go('erawan-falls', 300)
// goes on for so many metres from where the last call stopped, and tells where it stands and where it could not get on.
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
import { TRAIL } from '../../../js/th/erawan-falls/ways.js';
const { hypot, atan2, round } = Math;
// the way up, from the road to the seventh level, over the three bridges
const WAY = { 'erawan-falls': () => [...TRAIL[0], ...TRAIL[1].slice(0, 2), ...TRAIL[2].slice(1), ...TRAIL[3], ...TRAIL[4].slice(0, TRAIL[4].findIndex((p) => p[0] === 30.7) + 1), ...TRAIL[5].slice(1)] }; // prettier-ignore
let line, at = 0, gone = 0; // prettier-ignore
export async function go(id, metres) {
  const { T, play, camera } = window,
    { me } = play;
  if (!line) {
    const { place } = await import(`../../../js/th/${id}/place.js`),
      s = site(place);
    line = [];
    WAY[id]().forEach((p, i, L) => {
      const q = L[i - 1] || p, n = Math.max(1, round(hypot(p[0] - q[0], p[1] - q[1]))); // prettier-ignore
      for (let k = 1; k <= n; k++) {
        const x = q[0] + ((p[0] - q[0]) * k) / n, z = q[1] + ((p[1] - q[1]) * k) / n; // prettier-ignore
        line.push([...toScene(...s.toCountry(x, z)), x, z]);
      }
    });
  }
  const stuck = [], until = gone + metres; // prettier-ignore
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
    low = Math.min(low, me.y);
    high = Math.max(high, me.y);
  }
  T.hand.move = [0, 0];
  return { gone, of: line.length, y: +me.y.toFixed(1), low: +low.toFixed(1), high: +high.toFixed(1), t: round(T.t), stuck };
}
