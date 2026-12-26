// What you can stand on and what you bump into, on foot and at the wheel. Scene metres.
import { land } from '../land/index.js';
// the highest surface not more than 1.2 m above y: ground, road deck, pier, roof
export const ground = (x, z, y = 0) => ({ y: land.at(x, z), kind: land.kind(x, z), nx: 0, ny: 1, nz: 0 });
// moves an upright cylinder (radius r, from y to y + h) out of walls: out = [dx, dz, how many it touched]
export const push = (x, z, r, y, h, out = [0, 0, 0]) => ((out[0] = out[1] = out[2] = 0), out);
// how much of the way from a to b is free, 0 to 1
export const ray = (ax, ay, az, bx, by, bz) => 1;
export const add = (id, shapes) => {};
export const remove = (id) => {};
