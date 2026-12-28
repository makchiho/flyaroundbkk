// The few cars near a place, of many hundred. Going through all of them for a handful costs a tenth of a millisecond, and several ask in every picture:
// so all are looked through a few times a second, as far as one can come near until the next time, and in between only those are asked.
import * as sim from './sim.js';
const R = 48, // metres that are served from the list; who wants more goes through all
  MORE = 14, // what a car drives until the next look, and the player with it
  NEXT = 0.12; // seconds of the traffic's own clock
const list = [], // written over and counted, never emptied: an empty one gives its memory back
  P = new Float64Array(3); // of the last look: x, z and the traffic's clock
let many = 0,
  n = -1, // how many cars there were: a new one counts at once
  of = null;
P[0] = P[1] = 1e9;
P[2] = -1e9;
const FAR = R + MORE,
  note = (v) => {
    if (Math.abs(v.x - P[0]) < FAR && Math.abs(v.y + P[1]) < FAR) list[many++] = v;
  };
/** f(car) for every car within r metres of x, z in both directions, scene metres (a car's own y is north); s: the traffic, if it is not the page's own */
export function each(x, z, r, f, s = sim) {
  const { cars, clock: now } = s;
  // forEach: for..of over a Set makes an object for every one of them
  if (r > R) return all(cars, x, z, r, f);
  if (of !== cars || n !== cars.size || Math.abs(now - P[2]) > NEXT || Math.abs(x - P[0]) > 4 || Math.abs(z - P[1]) > 4) {
    P[0] = x;
    P[1] = z;
    P[2] = now;
    n = cars.size;
    of = cars;
    const had = many;
    many = 0;
    cars.forEach(note);
    for (let i = many; i < had; i++) list[i] = null; // whoever is gone is let go
  }
  for (let i = 0; i < many; i++) {
    const v = list[i];
    if (Math.abs(v.x - x) <= r && Math.abs(v.y + z) <= r && cars.has(v)) f(v);
  }
}
// (on its own: a function that holds another makes an object at every call)
const all = (cars, x, z, r, f) => cars.forEach((v) => void (Math.abs(v.x - x) <= r && Math.abs(v.y + z) <= r && f(v)));
