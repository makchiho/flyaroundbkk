// The procession of the candles in Ubon for pictures, in play.js:
//   js=return (await import('/NAME/tools/dev/isan/candles.mjs')).show(3, 60)     wagon 3 (0 to 4) is s metres down the road, on the side of the temple; beyond its end it comes back
//   js=return (await import('/NAME/tools/dev/isan/candles.mjs')).stand(70, 5, 60, 3)   the player: metres down the road, metres to the west, and what they look at
import * as road from '../../../js/th/ubon-candles/road.js';
import { standing } from '../../../js/th/index.js';
import { clock } from '../../../js/play/online/clock.js';
import { play } from '../../../js/play/index.js';
import { folk } from '../../../js/th/folk/index.js';
import { body } from '../../../js/play/walk.js';
export const show = (i, s) => (
  road.set(clock.time(), s + (i * road.L) / 5),
  `once round ${road.L.toFixed(0)} m, road ${road.LONG.toFixed(0)} m`
);
export function stand(s, d, s1, d1) {
  const P = standing.get('ubon-candles'), [x, z] = P.toScene(...road.road(s, d)), [u, v] = P.toScene(...road.road(s1, d1)); // prettier-ignore
  Object.assign(body, { x, z, yaw: Math.atan2(u - x, -(v - z)) });
  return P.state;
}
/** the player stands by the free place on the rope of wagon i; answers what is offered there */
export function rope(i) {
  const P = standing.get('ubon-candles'), s = road.head(clock.time())[0] - (i * road.L) / 5 + 12.1, [x, z] = P.toScene(...road.lane(s, -1.6)), [u, v] = P.toScene(...road.lane(s - 6, -0.4)); // prettier-ignore
  const far = Math.hypot(body.x - x, body.z - z);
  if (far > 3) Object.assign(body, { x, z, yaw: Math.atan2(u - x, -(v - z)) });
  return JSON.stringify([far.toFixed(2), body.mode, body.speed.toFixed(2), play.offer?.en ?? play.offer?.say?.en]);
}
/** the wagons jump on by m metres, as after a while in another tab; answers where the player is and what is offered */
export function jump(m) {
  if (m) road.set(clock.time(), road.head(clock.time())[0] + m);
  return JSON.stringify([body.x.toFixed(1), body.z.toFixed(1), play.offer?.say?.en ?? play.offer?.en]);
}
/** who of the procession is a person now: here at all, with a shape, drawn as the fine figure; and what the sewing of the shapes takes */
export function folkNow() {
  const own = [...(folk.minds ?? [])].filter((p) => String(p.id).startsWith('ubon candles'));
  return JSON.stringify([
    own.length,
    own.filter((p) => p.fit).length,
    own.filter((p) => p.shown > 0.5).length,
    folk.stats(),
  ]);
}
