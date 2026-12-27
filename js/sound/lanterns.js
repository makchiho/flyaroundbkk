// Yi Peng by ear (js/th/lanna/yipeng.js): the breath of the flame in a paper lantern that people hold near by, cheers and hands that clap when
// many are let go at once, and a temple drum from across the water. What the guests say is js/sound/crowd.js, as everywhere.
//   new Lanterns(desk)   .look(ear, places, t, k, risen)   twice a second; places: all that stand (js/th/index.js); k: how much of a festival
//                        it is, 0..1; risen(site, t): seconds since they last let go together there
import { strikes } from './standing.js';
const { hypot, sin, cos, PI } = Math;
const HELD = 16, // seconds in the hands of people, as in yipeng.js
  FLAMES = [1.5, 5, 8.5, 12, 15.4], // of these: when one hears it
  CLAPS = [
    // seconds after they are let go, what, compass bearing, metres off, gain
    [1.2, 'crowd.cheer', 200, 16, 0.35],
    [2.6, 'applause', 250, 9, 0.8],
    [3.4, 'applause', 20, 14, 0.8],
    [5.1, 'applause', 130, 20, 0.7],
  ];
export class Lanterns {
  constructor(desk) {
    Object.assign(this, { desk, was: new Map(), last: 0 });
  }
  look(ear, places, t, k, risen) {
    const from = this.last;
    this.last = t;
    if (!(k > 0.25) || t < from || t - from > 3) return;
    for (const p of places) {
      const f = p.rows?.festival;
      if (!f?.state || p.state !== 'on' || hypot(p.at[0] - ear.x, p.at[1] - ear.z) > 90) continue;
      this.flames(ear, p, f);
      this.clap(ear, risen(f.site, from), risen(f.site, t));
      for (const n of strikes(7, 34, from, t))
        this.desk.shot('temple.drum', { x: p.at[0] + 260, y: p.y0 + 6, z: p.at[1] - 190, k: n, gain: 2.6 });
      return;
    }
  }
  flames(ear, p, { rings, state }) {
    rings.forEach(([x, z, y = 0], i) => {
      const key = p.id + i,
        a = state[i],
        was = this.was.get(key) ?? a;
      this.was.set(key, a);
      if (a < 0) return;
      const [X, Z] = p.toScene(x, z);
      if (hypot(X - ear.x, Z - ear.z) > 12) return;
      const n = FLAMES.findIndex((s) => a >= s && (was < s || was > a));
      if (n >= 0 && a < HELD + 1)
        this.desk.shot('flame.breath', { x: X, y: p.y0 + y + 1.2, z: Z, k: i + n, gain: 0.7 + 0.1 * n });
    });
  }
  clap(ear, was, now) {
    for (const [i, [s, name, bearing, d, gain]] of CLAPS.entries())
      if (now >= s && (was < s || was > now)) {
        const a = (bearing * PI) / 180;
        this.desk.shot(name, { x: ear.x + sin(a) * d, y: ear.y, z: ear.z - cos(a) * d, k: i, gain });
      }
  }
}
