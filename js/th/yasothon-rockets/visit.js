// With the afternoon chosen on the card of the map (js/th/lanna/evening.js) the procession is just coming along, and the next rocket goes up in 50 s.
import { play } from '../../play/index.js';
import * as walk from '../../play/walk.js';
import { clock } from '../../play/online/clock.js';
import * as times from './times.js';
import * as way from './way.js';
const set = (now) => {
  const t = now?.id === 'yasothon' ? clock.time() : null;
  times.start(t);
  way.start(t);
};
play.on('evening', set);
if (play.evening?.now?.()) set(play.evening.now());

// ---- what is heard of a rocket: it, then those who look on; of the one that stays the hiss, the laughter and the splash ----
const RISE = [[0, 'rocket.rise', 1, 0], [7.6, 'crowd.cheer', 0.8, 1], [9.4, 'applause', 0.7, 1]], STAYS = [[0, 'rocket.fizz', 1, 0], [9.5, 'crowd.cheer', 1, 1], [11, 'laugh.man', 1, 1], [12.2, 'laugh.woman', 1, 1], [23.4, 'splash', 1, 2], [24.2, 'crowd.cheer', 1, 1], [25.5, 'laugh.man', 1, 2]]; // prettier-ignore
let was = null, desk = null; // prettier-ignore
import('../../mod/sound.js').then((m) => (desk = m)).catch(() => {});
/** before every picture; at: the ramp, those who look on, the mud, each [x, y, z] of the place */
export function hear(P, since, dud, at) {
  const from = was;
  was = since;
  if (from === null || since < from || since - from > 1.5)
    return void (since < 0.5 && from !== null && from > 60 && ring(P, dud, -1, since, at));
  ring(P, dud, from, since, at);
}
function ring(P, dud, from, to, at) {
  for (const [s, name, gain, i] of dud ? STAYS : RISE)
    if (s > from && s <= to) {
      const [x, y, z] = at[i], [X, Z] = P.toScene(x, z); // prettier-ignore
      desk?.play(name, { x: X, y: P.y0 + y, z: Z, gain });
    }
}

/** whoever stands in the way of a wagon is moved out of it, gently, to the nearer side; at(i): where wagon i is on the road, n of them */
export function aside(P, dt, at, n) {
  const b = walk.body;
  if (play.mode !== 'foot' || b.mode !== 'foot') return;
  const [x, z] = P.toLocal(b.x, b.z);
  for (let i = 0; i < n; i++) {
    const [u, v, t] = way.between(at(i) - 2.4, at(i) + 2.4), a = (t * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); // prettier-ignore
    const l = (x - u) * s + (z - v) * c,
      d = (x - u) * c - (z - v) * s; // along the wagon, across it // prettier-ignore
    if (Math.abs(l) > 5.6 || Math.abs(d) > 1.85) continue;
    const go = (d < 0 ? -1 : 1) * Math.min(1.85 - Math.abs(d), 2.4 * dt), [x1, z1] = P.toScene(x + c * go, z - s * go); // prettier-ignore
    ((b.x = x1), (b.z = z1));
    return;
  }
}
