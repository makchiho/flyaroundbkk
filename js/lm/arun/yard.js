// The shapes of Wat Arun. Runs in a worker (../yard-worker.js): no drawing code, no three.js.
import { Clay } from './clay.js';
import { china } from './skin.js';
import { ballOf, cut } from '../ready.js';
import { all } from '../steps.js';
import { at, TURN } from './site.js';
import * as P from './prang.js';
import { halls, seats } from './halls.js';
import { ground, furnish } from './grounds.js';
// from the site's frame to the world: turned about the middle and moved there. The normals are bytes, -127 to 127
function world(b) {
  const o = b.raw(),
    p = o.a.position[0],
    n = o.a.aN[0],
    s = o.a.aS[0],
    c = Math.cos(TURN),
    d = Math.sin(TURN),
    byte = (x) => Math.round(x * 127);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i],
      z = p[i + 2];
    p[i] = c * x + d * z + at[0];
    p[i + 2] = -d * x + c * z - at[1];
  }
  for (let i = 0; i < n.length; i += 4) {
    const x = Math.max(n[i] / 127, -1),
      z = Math.max(n[i + 2] / 127, -1);
    n[i] = byte(x * c + z * d);
    n[i + 1] = byte(Math.max(n[i + 1] / 127, -1));
    n[i + 2] = byte(-x * d + z * c);
    n[i + 3] = byte(Math.max(n[i + 3] / 127, -1));
  }
  o.ball = ballOf(p);
  o.cut = cut(o.i, (i) => china(Math.round(s[i * 4 + 2])));
  return o;
}
// a satellite on its corner and the mondop on the side next to it
function corner(b, k, fine) {
  b.push().turn((k * Math.PI) / 2);
  b.push().move(P.SAT, 0, P.SAT);
  P.satellite(b, fine);
  b.pop().push().move(0, 0, P.MON);
  P.mondop(b, fine);
  b.pop().pop();
}
/** the whole site in its light version, and its ground */
export function far() {
  const b = new Clay(60000),
    g = new Clay(3000);
  P.platform(b, false);
  P.greatPrang(b, false);
  for (let k = 0; k < 4; k++) corner(b, k, false);
  all(halls(b, b, false));
  furnish(b, false);
  ground(g, true);
  return { site: world(b), ground: world(g) };
}
/** in full: the great prang; the satellites and mondops, two sides to a part; the halls to the north and west; those before the prang with the river front */
export function near() {
  seats.length = 0;
  const a = new Clay(70000),
    n = new Clay(60000),
    e = new Clay(70000);
  P.platform(a, true);
  P.greatPrang(a, true);
  const sides = [0, 2].map((side) => {
    const b = new Clay(40000);
    for (const k of [side, side + 1]) corner(b, k, true);
    return b;
  });
  all(halls(n, e, true));
  furnish(e, true);
  // where the figures find room comes out of the building
  return { parts: [a, ...sides, n, e].map(world), row: P.SATROW, seats };
}
