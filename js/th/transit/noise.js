// The horn of the trains: before a crossing and when they leave. Engine, wheels and the ride itself are in js/sound/passers.js, which asks
// passing(); js/mod/sound.js does the rest: distance, echo, the pitch of what goes by.
import { O } from '../../land/frame.js';
import { consist } from './consist.js';
import { passage } from './barrier.js';
import * as afloat from './afloat.js';
import { POSTS, whistled } from './rope.js';
import { world } from './axes.js';
let M,
  sound = null,
  was = null; // time of the last frame
const blown = new Map(), // train -> when it last blew
  going = new Map(), // train -> whether it ran in the last frame
  A = [0, 0, 0, 0, 0],
  B = [0, 0, 0, 0, 0];
export const init = (m) => {
  M = m;
  import('../../mod/sound.js').then((s) => (sound = s), console.warn);
};
const place = (l, s, up) => (l.course.at(s, A), { x: A[0] - O.x, y: M.railTop(l, s) + up, z: -A[1] - O.z });
const WARN = [13, 5]; // seconds before a crossing
function horn(key, l, s, t, last) {
  if (t - (blown.get(key) ?? -99) < 3.5) return;
  if (blown.size > 60) blown.clear();
  blown.set(key, t);
  sound.play('horn.train', {
    ...place(l, s, 3.5),
    last,
    gain: 0.9,
    pitch: 0.94 + ((key.length * 7 + key.charCodeAt(key.length - 3)) % 9) * 0.015,
  });
}
export function update(eye, t) {
  if (!sound || sound.context()?.state !== 'running') return void (was = null);
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  for (const [l, S] of M.near.lines) {
    if (l.city) continue;
    for (let q = 0; q < S.length; q += 2)
      l.each(t, S[q] - 150, S[q + 1] + 150, (no, way, kind, s, v) => {
        l.course.at(s, B);
        const d = Math.hypot(B[0] - E0, B[1] - N0);
        if (d > 2200) return;
        const key = `${l.id}:${no}:${way}`,
          con = consist(l, l.kindOf(no), no, way),
          nose = s + (way * con.len) / 2,
          runs = Math.abs(v) > 0.03;
        if (runs && going.get(key) === false) horn(key, l, nose, t, 0.9);
        going.set(key, runs);
        // two calls before every road that crosses
        if (was !== null && t - was < 1 && runs)
          for (const c of l.cross) {
            const far = way * (c[0] - nose);
            if (c[3] < 1 || far < 0 || far > 600) continue;
            const p = passage(l, no, way, c[0]);
            if (p) for (const w of WARN) if (t >= p[0] - w && was < p[0] - w) horn(key, l, nose, t, w > 6 ? 1.9 : 0.8);
          }
      });
  }
  // whoever stands at the stern of a river boat whistles it in, and off
  if (was !== null && t > was && t - was < 1)
    afloat.passing(E0, N0, 260, t, (v, no, w) => {
      const p = POSTS[v.trade.model];
      if (!p) return;
      for (const long of whistled(v, no, was, t)) {
        const [x, y, z] = world(w, p.work[0], v.boat.floor + 1.55, 0);
        sound.play('whistle.guard', {
          x,
          y,
          z,
          gain: 0.8,
          pitch: 1.04 + ((no * 3 + v.id.length) % 5) * 0.02,
          ...(long ? {} : { last: 0.24 }),
        });
      }
    });
  if (going.size > 80) going.clear();
  was = t;
}
