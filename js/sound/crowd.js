// The voices of the people one sees: a murmur as thick as the crowd is, from the side where most of them are, and single ones who say
// something, each from the mouth it belongs to. Nobody talks where nobody stands. js/mod/sound.js calls these a few times a second.
//   new Crowd(desk)   .look(ear, nearby, hour)   twice a second; nearby(eye, R, f(numbers, index, place, distance)) of js/mod/people.js
//                     .call(t0, t1)              who opens the mouth between two moments of the clock
//                     .say(at, who, secs, mood)  somebody speaks to the player (the words are on the screen)
//                     .n                         how many people that is as heard: ten round a table are ten, ten across the road are two
import { dice } from '../play/online/clock.js';
const { min, max, hypot, floor, sqrt, exp } = Math,
  TURN = 0.7, // seconds in which at most one of them begins
  EAR = 42; // metres; further away a voice is lost among the others
let whoIs = null; // who has which voice: js/th/folk/cast.js
export class Crowd {
  constructor(desk) {
    Object.assign(this, { desk, n: 0, near: [], beds: {}, busy: 0 });
    import('../th/folk/cast.js').then((m) => (whoIs = m.whoIs)).catch(() => {});
  }
  look(ear, nearby, hour, open = 1) {
    this.open = open;
    this.low = hour > 4 && hour < 7 ? 0.6 : 1; // who is up before the sun speaks low
    let n = 0,
      x = 0,
      y = 0,
      z = 0;
    this.near.length = 0;
    if (nearby && ear.y < 1e4)
      nearby(ear, EAR, (a, i, p, d) => {
        const w = (4 / max(4, d)) ** 2;
        n += w;
        x += (p[0] - ear.x) * w;
        y += (p[1] + 1.5 - ear.y) * w;
        z += (p[2] - ear.z) * w;
        if (d < 17) this.near.push({ a, i, x: p[0], y: p[1] + 1.5, z: p[2], d });
      });
    this.near.sort((a, b) => a.d - b.d);
    this.n = n;
    // evenings are louder than mornings: supper, beer, friends
    const late = hour > 17.5 || hour < 4 ? 1 : 0,
      g = min(1.5, sqrt(n / 9)) * min(1, max(0, (n - 1.2) / 2.5)) * open,
      k = n > 0 ? min(1, 5 / (hypot(x, y, z) / n + 0.1)) / n : 0;
    for (const [name, v] of [
      ['crowd.night', g * late * 0.64],
      ['crowd.market', g * (1 - late) * 0.55],
    ]) {
      // prettier-ignore
      let l = this.beds[name];
      if (v > 0.03) {
        l ??= this.beds[name] = new this.desk.Loop(name, { x: ear.x, y: ear.y, z: ear.z, gain: 0, k: 1, rise: 1.2 });
        // never further than arm's length of the loudspeakers: how far they all are is in the sum already
        l.set({ x: ear.x + x * k, y: ear.y + y * k, z: ear.z + z * k, gain: v });
      } else if (l) {
        l.stop(2);
        delete this.beds[name];
      }
    }
  }
  call(t0, t1) {
    const L = this.near;
    if (!L.length || t1 < this.busy) return;
    for (let n = floor(t0 / TURN) + 1; n <= floor(t1 / TURN); n++) {
      // two people alone say something now and then, forty never stop
      if (dice(91, n) > (1 - exp(-this.n / 7)) * min(1, this.open)) continue;
      const q = L[floor(dice(92, n) ** 1.6 * min(L.length, 16))],
        w = whoIs?.(q.a, q.i + 12, q.a[q.i + 8]);
      if (w?.role === 'monk') continue;
      const kind = dice(93, n) < (this.n > 4 ? 0.1 : 0.04) ? 'laugh' : 'talk';
      this.desk.shot(`${kind}.${this.voice(w, q.a[q.i + 8])}`, {
        x: q.x,
        y: q.y,
        z: q.z,
        gain: 1.05 * (0.25 + 0.75 * this.open) * this.low,
        k: floor(dice(94, n) * 97),
      });
    }
  }
  voice(w, seed = 0) {
    if (w?.age === 'child') return 'child';
    const she = w ? /^(f|she|woman|w)/.test(String(w.sex)) : dice(floor(seed * 1e5), 7) < 0.5;
    return she ? 'woman' : 'man';
  }
  say(at, who, secs = 2, mood = 'plain') {
    if (!at) return;
    const v = this.voice(who, who?.seed),
      grown = v === 'child' ? 'talk.child' : (mood === 'shout' ? 'shout.' : mood === 'laugh' ? 'laugh.' : 'talk.') + v;
    this.desk.shot(grown, { x: at[0], y: at[1], z: at[2], gain: mood === 'shout' ? 0.75 : 1.6, k: floor(dice(floor((who?.seed ?? 0.4) * 1e6), floor(secs * 10)) * 97), patience: 1.2 }); // prettier-ignore
    this.busy = 0;
  }
  stop() {
    for (const k in this.beds) (this.beds[k].stop(0.5), delete this.beds[k]);
  }
}
