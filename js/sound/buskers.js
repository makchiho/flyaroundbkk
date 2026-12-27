// Music in the street, P.sound('street music', x, y, z, { n: 3 | 1 }): a song of two minutes, a few hands that clap, a breath, and the next. By the clock
// of all players, and on the strokes of the hands (`strum` in js/th/folk/acts.js) where the players are `same: true`.
//   new Buskers(desk)   .look(ear, players, t, hour)   twice a second; players: [{ id, d, at, n }], those near by
//                       .hush    how loud people talk here: 1, less before the players
//                       .soft    how loud the radio of a bar may be: 1, less before the players
import { BUSK, busked } from './bank/pace.js';
const { min } = Math,
  ss = (a, b, x) => ((x = Math.max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const HANDS = [0.7, 1.5, 2.6]; // seconds after the last note has gone: who claps
export class Buskers {
  constructor(desk) {
    Object.assign(this, { desk, on: new Map(), hush: 1, soft: 1, was: 0 });
  }
  look(ear, players, t, hour) {
    const from = this.was;
    this.was = t;
    this.hush = this.soft = 1;
    const heard = new Set();
    for (const { id, d, at, n } of hour >= 18 ? players : []) {
      const shift = n > 1 ? 0 : BUSK.cycle / 2, // the two do not rest together
        p = busked(t, shift),
        end = 2 * BUSK.long;
      // it is begun in the silence before the first stroke, and let go in the silence after the last
      if (p < end - 0.4 || p > BUSK.cycle - 0.7) {
        heard.add(id);
        this.hush = min(this.hush, 0.7 + 0.3 * ss(8, 20, d));
        this.soft = min(this.soft, 0.25 + 0.75 * ss(10, 34, d));
        if (this.on.has(id)) this.on.get(id).set(at);
        else {
          const time = () => ((s) => (s < end ? s : s - BUSK.cycle + BUSK.long) % BUSK.long)(busked(this.desk.clock(), shift));
          this.on.set(id, new this.desk.Loop(n > 1 ? 'street.trio' : 'street.alone', { ...at, k: 0, rise: 0.3, time }));
        }
      }
      if (t > from && t - from < 3)
        for (const [i, s] of HANDS.entries())
          if (p >= end + s && busked(from, shift) < end + s)
            this.desk.shot('clap.few', {
              ...at,
              x: at.x + (i - 1) * 2.2,
              z: at.z + (i % 2 ? 1.5 : -1.5),
              k: i,
              gain: 1 - 0.15 * i,
            });
    }
    for (const [id, l] of this.on) if (!heard.has(id)) (l.stop(0.35), this.on.delete(id));
  }
}
