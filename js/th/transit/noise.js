// What trains and boats sound like: the diesel in front, the wheels over the joints, the horn before a crossing and when it leaves. Only the
// nearest train has a voice of its own; the horn of any other is heard from afar. js/mod/sound.js does the rest: distance, echo, the pitch
// of what goes by.
import { O } from '../../land/frame.js';
import { consist } from './consist.js';
import { passage } from './barrier.js';
let M,
  sound = null,
  heart = null, // the engine
  wheels = null,
  was = null, // time of the last frame
  mute = 0;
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
  let best = null,
    least = 1000;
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
        // how far its nearest wheel is
        const along = (E0 - B[0]) * B[2] + (N0 - B[1]) * B[3],
          x = Math.max(-con.len / 2, Math.min(con.len / 2, along)),
          D = Math.max(3, Math.hypot(B[0] + B[2] * x - E0, B[1] + B[3] * x - N0));
        if (D < least) ((least = D), (best = { l, s: s + x, nose: nose - way * 9, v: Math.abs(v), key }));
      });
  }
  if (going.size > 80) going.clear();
  was = t;
  if (!best) {
    if (heart && ++mute > 60) (heart.stop(0.6), wheels.stop(0.4), (heart = wheels = null));
    return;
  }
  mute = 0;
  const { l, s, nose, v } = best,
    run = Math.min(1, v / 22),
    e = place(l, nose, 2),
    w = place(l, s, 0.3);
  heart ??= sound.loop('rail.diesel', { ...e, gain: 0 });
  wheels ??= sound.loop('rail.joints', { ...w, gain: 0 });
  heart.set({ ...e, gain: 0.45 + 0.55 * Math.min(1, v / 7), pitch: 0.82 + 0.4 * run });
  wheels.set({ ...w, gain: v < 0.4 ? 0 : 0.25 + 0.75 * run, pitch: 0.45 + 0.75 * run });
}
