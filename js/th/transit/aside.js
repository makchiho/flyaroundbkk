// Whoever stands on the rails when a train comes: a few seconds before it is there they walk off the track by themselves, and in the last two nobody
// stays: they stand beside it, on the platform where there is one. A train never goes through a player. (The market of Maeklong has its own.)
const { abs } = Math;
export const WIDE = 1.5 + 0.35, // half a train and half a person
  SOON = 5, // seconds before the front is there: they go
  LAST = 2.2; // and now nobody stays
/** seconds until a train with its middle at s is at q; 0: it is there; Infinity: it has gone by, or stands. way: +1, -1 up or down the line */
export function until(q, s, v, way, half) {
  const ahead = (q - s) * way; // of its middle
  if (abs(ahead) <= half + 0.4) return 0;
  return ahead > 0 && abs(v) > 0.3 ? (ahead - half) / abs(v) : Infinity;
}
/** where to: spots beside a track, nearest first, as [metres along the line, metres to the left of its middle]. off: of the player, mid: of the track */
export function spots(off, mid) {
  const out = [],
    first = off < mid ? -1 : 1;
  for (const along of [0, 1.5, -1.5, 3, -3, 6, -6, 10, -10, 16, -16])
    for (const k of [first, -first]) for (const d of [2.4, 2.1, 2.9, 3.5]) out.push([along, mid + k * d]);
  return out;
}
const P = [0, 0, 0, 0, 0],
  C = { E: 0, N: 0, h: 0, a: 0, pitch: 0, roll: 0 };
/** once a frame. M: { play, solid, walk, O, near, passing, placeCar, put(line, s) } */
export function guard(M) {
  const { play, solid, walk, O } = M,
    b = walk.body;
  let told = null, // the train they are walking away from
    turn = 0,
    by = false; // is there a line close by?
  const point = (l, s, off) => {
    l.course.at(s, P);
    return [P[0] - P[3] * off - O.x, -(P[1] + P[2] * off) - O.z];
  };
  return (t) => {
    if (play.mode !== 'foot') return;
    const E = b.x + O.x,
      N = -(b.z + O.z);
    // most of the time there is none
    if (turn++ % 8 === 0) by = M.near.lines.some(([l]) => l.course.project(E, N, 24));
    if (!by) return;
    let due = Infinity,
      T = null;
    const all = []; // [line, where on it, the middle of the track] of every train that is near or comes soon
    M.passing(E, N, 420, t, (what, l, no, way, w) => {
      if (what !== 'train') return;
      const at = l.course.project(E, N, 14);
      if (!at || (l.hand?.bare && at[0] > l.hand.bare)) return;
      const s = until(at[0], w.s, w.v, way, w.long / 2);
      if (s > SOON + 3) return;
      M.placeCar(l, way, at[0], 0, 1, C);
      if (abs(b.y - C.h) > 2.2 && !(b.y > C.h && b.y < C.h + 4)) return; // under the viaduct, or on a bridge over the line
      // of the track there, to the left of the line
      l.course.at(at[0], P);
      const mid = (C.N - P[1]) * P[2] - (C.E - P[0]) * P[3];
      all.push([l, at[0], mid]);
      if (abs(at[1] - mid) < WIDE && s < due)
        ((due = s), (T = { l, s: at[0], off: at[1], mid, h: C.h, key: `${l.id}:${no}:${way}` }));
    });
    if (!T || due > SOON) return void (told = null);
    if (told === T.key && due > LAST) return; // told once; whoever walks on has the choice still
    const free = (low, high) => {
      for (const [d, off] of spots(T.off, T.mid)) {
        if (all.some(([l, , m]) => l === T.l && abs(off - m) < WIDE)) continue; // not in front of the other one
        const [x, z] = point(T.l, T.s + d, off),
          g = solid.ground(x, z, T.h + 1.5);
        if (g.y - b.y > high || g.y - b.y < low || (g.water ?? null) !== null) continue;
        if (!solid.inside(x, z, 0.3, g.y + 0.5, 1.1).length) return [x, z, g.y];
      }
      return null;
    };
    if (due > LAST) {
      // on their own feet, if it can be walked
      const q = free(-0.6, 0.5);
      told = T.key;
      if (q && b.mode === 'foot') play.walkTo(q[0], q[1], undefined, () => {});
      return;
    }
    const q = free(-1.2, 0.5) ?? free(-1.2, 2.4);
    if (q) walk.put(q[0], q[1], b.yaw, q[2]);
    else M.put?.(T.l, T.s); // a bridge without a ledge: the next station
    told = null;
  };
}
