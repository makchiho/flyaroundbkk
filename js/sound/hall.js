// The khantoke hall (js/th/khantoke) by ear: to every dance its own piece (js/sound/bank/dances.js), begun on a footfall of the dancers, which all go
// by the clock; hands clap when it is over; and while the candles are carried nobody talks.
//   starts(id, begins)     the moment of the clock when the music of a dance sets in that begins then: at a footfall of its first steps
//   new Hall(desk)         .look(ear, p, t, hour)   twice a second; p: js/th/index.js standing.get('khantoke'), or undefined
//                          .hush                    how loud people talk where the ear is: 1, less while there is music, hardly at all by candlelight
import { clock } from '../play/online/clock.js';
import { TIME } from './bank/pace.js';
const { floor, hypot, max, min } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const REHEARSAL = 9.5, // hours: by day they play to empty mats
  GUESTS = 17.6,
  CLOSED = 21.7,
  OVER = 55; // seconds after which the dancers walk off
// js/th/folk/index.js counts the steps of the people by the clock within 5000 seconds, and 15 more for those who move together (stir.js)
const phase = (t) => (t % 5000) + 15;
export function starts(id, begins) {
  const { step, land } = TIME[id],
    p = phase(begins) / step - land;
  return begins + (Math.ceil(p) - p) * step;
}
export class Hall {
  constructor(desk) {
    Object.assign(this, { desk, hush: 1, now: null, was: 0, on: null });
  }
  look(ear, p, t, hour) {
    this.hush = 1;
    const row = p?.at && p.rows?.sounds?.find((q) => q.kind === 'northern band'),
      open = hour > REHEARSAL && hour < CLOSED;
    const [x, z] = row ? p.toScene(row.x, row.z) : [1e9, 0],
      d = hypot(x - ear.x, z - ear.z);
    if (d > 140 || !open) return this.stop();
    if (!this.on) {
      this.on = () => null;
      import('../th/khantoke/dance.js').then((D) => (this.on = D.on)).catch((e) => console.error('hall', e.message));
    }
    const { dance, u } = this.on(t) ?? {};
    if (!dance) return;
    const { id } = dance,
      set = starts(id, t - u),
      // (one looks twice a second: it may come in half a second early, on the last stroke of the round before)
      gain = 1.2 * ss(-0.75, -0.5, t - set) * (1 - ss(OVER - 1.5, OVER + 1, u));
    if (this.now?.id !== id) {
      this.stop();
      // it is made while the stage is still empty
      const long = TIME[id].beats * TIME[id].beat,
        time = () => (((clock.time() - set) % long) + long) % long,
        l = new this.desk.Loop('dance.' + id, { x, y: p.y0 + row.y, z, reach: 130, gain: 0, rise: 0.05, time });
      this.desk.fetch('dance.' + id);
      this.now = { id, set, l };
    }
    this.now.l.set({ x, y: p.y0 + row.y, z, gain });
    const near = 1 - ss(16, 26, d),
      guests = hour > GUESTS;
    if (guests && this.was < OVER && u >= OVER && u < OVER + 2) {
      const [a, b] = p.toScene(0, 0);
      this.desk.shot('applause', { x: a, y: p.y0 + 1.2, z: b, gain: id === 'tian' ? 0.5 : 0.9, k: floor(t / 72) });
    }
    this.was = u;
    this.hush = 1 - near * (id === 'tian' && u > -2 && u < OVER ? 0.75 : gain ? 0.28 : 0);
  }
  stop() {
    this.now?.l.stop(0.8);
    this.now = null;
  }
}
