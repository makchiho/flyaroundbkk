// Whoever climbs in or out of a long-tail on the beach goes over its low side: never with the feet through the planks, never through the bow.
import { overboard, line } from "../../js/th/andaman-life.js";
const { sin, PI, abs, max, min } = Math;
// the same hull as boat() in js/th/kit/town.js, eleven metres
const l = 11, w = l * 0.145, dep = l * 0.055; // prettier-ignore
const half = (t) =>
  (w / 2) *
  sin(PI * min(1, 0.06 + t * 0.94)) ** 0.55 *
  (t > 0.75 ? 1 - ((t - 0.75) / 0.25) ** 1.8 * 0.94 : 1);
const sheer = (t) => dep * 0.55 + l * 0.17 * max(0, (t - 0.6) / 0.4) ** 2;
let bad = 0;
for (const seat of [
  [-0.3, 1.5],
  [0.3, 1.45],
  [-0.3, 0.2],
  [0.32, 0.15],
  [0, -1.1],
])
  // prettier-ignore
  for (const side of [-1, 1]) {
    const o = overboard(seat, side), way = line(o.pts); // prettier-ignore
    for (let s = 0; s <= way.long; s += 0.02) {
      const [x, z] = way.at(s), t = z / l + 0.5, foot = 0.1 + 0.42 * o.step(s) - 0.6 * o.down(s); // prettier-ignore
      if (t > 1) continue;
      const edge = abs(abs(x) - half(t)) < 0.14, // the foot on the planks of the side
        inside = abs(x) < half(t);
      if ((edge && foot < sheer(t) - 0.06) || (inside && foot < 0.09)) {
        bad++;
        console.log('through the hull', { seat, side, x: +x.toFixed(2), z: +z.toFixed(2), foot: +foot.toFixed(2), edge: +sheer(t).toFixed(2) });
        break;
      }
    }
  }
console.log(
  bad ? bad + " ways go through the boat" : "everybody goes over the side",
);
process.exit(bad ? 1 : 0);
