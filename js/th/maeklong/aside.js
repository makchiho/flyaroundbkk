// Whoever stands on the rails when the train comes: they step aside by themselves in good time, as everybody does there, and no key keeps them on the
// track in the last two seconds. Whoever is set down where a train is just then stands beside it. Never through it, never pushed along before it.
import { track } from './track.js';
const { abs, hypot } = Math;
const WIDE = 1.42 + 0.42, // half a car and half a person
  SOON = 5, // seconds before the front is there: they go
  LAST = 2.2; // and now nobody stays
/** seconds until a train is at u; 0: it is there; Infinity: it has gone by, or stands */
export function until(T, u) {
  let s = Infinity;
  for (const [a, b, v, way] of T) {
    const ahead = way > 0 ? u - b : a - u, behind = way > 0 ? a - u : u - b; // prettier-ignore
    if (ahead <= 0.4 && behind <= 0.4) return 0;
    if (ahead > 0 && v > 0.3) s = Math.min(s, ahead / v);
  }
  return s;
}
/** u of the point of the track next to x, z, and metres beside it (over 0: south); null: off the track */
export function onTrack(x, z, wide = WIDE) {
  let u = x;
  for (let i = 0; i < 6; i++) {
    const p = track(u), q = track(u + 1); // prettier-ignore
    u += (x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1]);
  }
  const p = track(u), q = track(u + 1), side = (z - p[1]) * (q[0] - p[0]) - (x - p[0]) * (q[1] - p[1]); // prettier-ignore
  return abs(side) < wide && u > -146 && u < 220 ? [u, side] : null;
}
/** the next free spot beside the rail. free(x, z): may one stand there? */
export function refuge(u, side, free) {
  const first = side < 0 ? -1 : 1;
  for (const along of [0, 1.2, -1.2, 2.4, -2.4, 4, -4, 6, -6])
    for (const s of [first, -first])
      for (const d of [2.25, 2.05, 2.6]) {
        const p = track(u + along), q = track(u + along + 1), // prettier-ignore
          x = p[0] - (q[1] - p[1]) * d * s,
          z = p[1] + (q[0] - p[0]) * d * s;
        if (free(x, z)) return [x, z];
      }
  return null;
}
/** -> f(T): once a frame */
export function stepAside(P, { play, solid, walk }) {
  const b = walk.body;
  let gone = 0;
  return (T) => {
    if (play.mode !== 'foot' || !T.length || abs(b.y - P.y0) > 1.6) return;
    const [x, z] = P.toLocal(b.x, b.z),
      on = onTrack(x, z);
    if (!on) return void (gone = 0);
    const s = until(T, on[0]);
    if (s > SOON) return void (gone = 0);
    if (gone === 1 && s > LAST) return; // told once; whoever walks on has the choice still
    const spot = refuge(on[0], on[1], (x, z) => {
      const [X, Z] = P.toScene(x, z),
        y = solid.ground(X, Z, b.y + 0.5).y;
      return abs(y - b.y) < 0.55 && !solid.inside(X, Z, 0.32, y + 0.5, 1.1).length;
    });
    if (!spot) return;
    const [X, Z] = P.toScene(...spot);
    if (s === 0) return walk.put(X, Z, b.yaw, solid.ground(X, Z, b.y + 0.5).y);
    gone = 1;
    if (hypot(X - b.x, Z - b.z) > 0.2) play.walkTo(X, Z, undefined, () => {});
  };
}
