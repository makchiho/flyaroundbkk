// The shadow theatre (js/th/nang-talung) by ear, P.sound('shadow play', ...): the band goes on through the whole evening and falls back while somebody on the
// cloth speaks; the hermit has his verses, the clowns speak by turns, the giant roars, the people laugh. All of it by the clock: everybody hears the same.
//   cues(round)              [[second of the round, sound, which, how loud, from the audience?], ...]
//   new Shadow(desk)         .look(ear, row, t, hour)   twice a second; row: { x, y, z } of the cloth in the scene, null when there is none near
//                            .hush                      how loud people talk where the ear is: 1, or less
import { FIRST, LOOP, SHOW, TURN, told } from '../th/nang-talung/play.js';
import { SHADOW } from './bank/pace.js';
const { hypot, max, min, floor } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  AHEAD = 0.7, // seconds: a sound is asked for before its moment
  LONG = SHADOW.beat * SHADOW.beats;
const JOKES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 18, 19, 20]; // the turns in which both clowns stand
export function cues(round) {
  const L = [14, 19.6, 25.2].map((t, i) => [t, 'shadow.hermit', round + i, 1.4]);
  for (const j of JOKES) L.push([FIRST + j * TURN + 0.12, 'shadow.clown', 2 * ((round * 5 + (j >> 1)) % 6) + (j % 2), 1.5]);
  for (const [i, t] of [68.4, 72.2, 76.4].entries()) L.push([t, 'shadow.giant', round + i, 1.1]);
  for (const [i, t] of [45.2, 58.7, 62.6, 65.4, 103.2].entries()) {
    L.push(
      [t, i % 2 ? 'laugh.man' : 'laugh.woman', round + i, 2.4, -2.4],
      [t + 0.25, i % 2 ? 'laugh.woman' : 'laugh.man', round + i, 2, 2.6],
    );
    if (i > 2) L.push([t + 0.5, 'laugh.child', round + i, 1.7, 0.6]);
  }
  return L.sort((a, b) => a[0] - b[0]);
}
// 1 from second a to b of the round, with soft edges
const during = (u, a, b, e = 1.2) => ss(a, a + e, u) * (1 - ss(b - e, b, u));
/** how loud the drums are at u seconds of the round, and the oboe: that one rests while somebody speaks */
export const band = (u) => 1 - 0.6 * max(during(u, 30.6, 66.4), during(u, 92, 104.8)) - 0.35 * during(u, 12.4, 30.8);
export const oboe = (u) =>
  1 - max(during(u, 30.6, 66.4), during(u, 92, 104.8), 0.75 * during(u, 12.4, 30.8), 0.7 * during(u, 67.6, 79.6));
const PARTS = [['shadow.band', band], ['shadow.pi', oboe]]; // prettier-ignore
export class Shadow {
  constructor(desk) {
    Object.assign(this, { desk, hush: 1, l: null, was: null });
  }
  look(ear, row, t, hour) {
    this.hush = 1;
    const d = row ? hypot(row.x - ear.x, row.z - ear.z) : 1e9;
    if (d > 190 || hour < SHOW[0] || hour >= SHOW[1]) return this.stop();
    const u = ((t % LOOP) + LOOP) % LOOP,
      soft = !told.on ? 1 : told.act === 'dark' ? 0 : 0.45, // a story is told here: only the band, below the words
      at = { x: row.x, y: row.y, z: row.z };
    if (!this.l) {
      const time = () => ((this.desk.clock() % LONG) + LONG) % LONG;
      this.l = PARTS.map(([name, f]) => new this.desk.Loop(name, { ...at, reach: 170, gain: f(u) * soft, rise: 1, time }));
      for (const [name] of PARTS) this.desk.fetch(name);
    }
    this.l.forEach((l, i) => l.set({ ...at, gain: PARTS[i][1](u) * soft }));
    this.hush = 1 - 0.55 * (1 - ss(14, 26, d));
    const from = this.was === null || t - this.was > 3 || t < this.was ? t + AHEAD : this.was + AHEAD;
    this.was = t;
    if (d > 80 || told.on) return;
    for (let n = floor(from / LOOP); n <= floor((t + AHEAD) / LOOP); n++)
      for (const [s, name, k, gain, side] of cues(n)) {
        const when = n * LOOP + s;
        if (when < from || when >= t + AHEAD) continue;
        // the voices come through the cloth, the laughter from the mats before it
        const o =
          side === undefined
            ? at
            : { x: row.x + side * row.ax + 6 * row.fx, y: row.y - 1.6, z: row.z + side * row.az + 6 * row.fz };
        this.desk.shot(name, { ...o, k, gain, delay: max(0, when - t), patience: 1.2 });
      }
  }
  stop() {
    this.l?.forEach((l) => l.stop(1.2));
    this.l = this.was = null;
  }
}
