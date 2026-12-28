// The few cars near a place, of many hundred. Going through all of them for a handful costs a tenth of a millisecond, and several ask in every picture:
// so all are looked through a few times a second, as far as one can come near until the next time, and in between only those are asked.
import * as sim from './sim.js';
const R = 48, // metres that are served from the list; who wants more goes through all
  MORE = 14, // what a car drives until the next look, and the player with it
  NEXT = 0.12; // seconds of the traffic's own clock
const list = [];
let since = -1e9,
  n = -1, // how many there were: a new one counts at once
  of = null,
  X = 1e9,
  Z = 1e9;
/** f(car) for every car within r metres of x, z in both directions, scene metres (a car's own y is north); s: the traffic, if it is not the page's own */
export function each(x, z, r, f, s = sim) {
  const { cars, clock: now } = s;
  let from = cars;
  if (r <= R) {
    if (of !== cars || n !== cars.size || Math.abs(now - since) > NEXT || Math.abs(x - X) > 4 || Math.abs(z - Z) > 4) {
      since = now;
      n = cars.size;
      of = cars;
      X = x;
      Z = z;
      list.length = 0;
      const far = R + MORE;
      // forEach: for..of over a Set makes an object for every one of them
      cars.forEach((v) => void (Math.abs(v.x - x) < far && Math.abs(v.y + z) < far && list.push(v)));
    }
    from = list;
  }
  if (from === cars) cars.forEach((v) => void (Math.abs(v.x - x) <= r && Math.abs(v.y + z) <= r && f(v)));
  else for (const v of from) if (Math.abs(v.x - x) <= r && Math.abs(v.y + z) <= r && cars.has(v)) f(v);
}
