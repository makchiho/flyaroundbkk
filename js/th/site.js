// Where a place stands in the country. Pure sums: the page, the workers and Node all read it.
// A place is measured from its own origin: x to its right, y up, z towards you, all in metres. yaw is the compass bearing, in degrees
// clockwise from north, of the direction in which its -z points; with yaw 0 x is east and -z north.
import { geo } from '../land/frame.js';
const RAD = Math.PI / 180;
export function site(place) {
  const [E, N] = geo(place.lon, place.lat),
    turn = -(place.yaw || 0) * RAD, // as a rotation about y
    c = Math.cos(turn),
    s = Math.sin(turn);
  return {
    E,
    N,
    turn,
    c,
    s,
    toCountry: (x, z) => [E + x * c + z * s, N + x * s - z * c],
    toPlace: (e, n) => [(e - E) * c + (n - N) * s, (e - E) * s - (n - N) * c],
  };
}
