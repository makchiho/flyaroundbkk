// What belongs to the things on the sand (js/th/beach): the radio of the bar and the bottles on its counter, water under the hulls of the
// boats at anchor, and by day, on the Andaman side, now and then a long-tail that goes by far out, behind the haze. The waves are surf() in
// js/mod/sound.js, the guests js/sound/crowd.js.
//   passing(key, t, hour)    where the long-tail off that square of the beach is: { off, along } in metres, or null; the same for everybody
//   new Beach(desk, toScene, radio)   .look(ear, E, N, t, hour, squares, quiet)   twice a second; squares: 'i_j' -> what lay() made of it;
//                                     quiet: the player listens to something else; inn: { id, d, at }, a bar of a place made by hand
//                                     .shift()     the scene has a new origin
import { dice } from '../play/online/clock.js';
import { andaman } from '../th/beach/lay.js';
import { strikes } from './standing.js';
const { hypot, floor, min } = Math;
const TURN = 170, // seconds from one long-tail to the next, if there is one
  UNDER = 120, // that long it is on its way past
  PACE = 8.5; // m/s
const word = (key) => [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991;
export function passing(key, t, hour) {
  if (hour < 6.3 || hour > 18.6) return null;
  const n = floor(t / TURN),
    s = t - n * TURN,
    w = word(key);
  if (s > UNDER || dice(w, n, 1) > 0.6) return null;
  return { off: 230 + 260 * dice(w, n, 2), along: (dice(w, n, 3) < 0.5 ? -1 : 1) * (s - UNDER / 2) * PACE };
}
export class Beach {
  constructor(desk, toScene, radio) {
    Object.assign(this, { desk, toScene, radio, bar: null, hull: null, boat: null, of: null, was: 0 });
  }
  look(ear, E, N, t, hour, squares, quiet, inn = null) {
    let bar = inn,
      hull = null,
      edge = null;
    for (const [key, made] of squares ?? []) {
      if (!made) continue;
      for (const q of made.list) {
        const d = hypot(q.E - E, q.N - N);
        if (q.name === 'beachBar' && d < (this.bar?.id === key ? 95 : 75) && !(bar?.d < d)) bar = { id: key, d, q };
        if (q.y !== undefined && d < 45 && !(hull?.d < d)) hull = { d, q };
      }
      for (const e of made.edge) {
        const d = hypot(e[0] - E, e[1] - N);
        // a boat that is on its way stays with the square it belongs to, though one walks into the next
        if (
          d < (this.of === key ? 600 : 260) &&
          !(edge && (edge.key === this.of ? key !== this.of || edge.d < d : key !== this.of && edge.d < d))
        )
          edge = { d, key, e: made.edge[0] };
      }
    }
    this.play(ear, bar, t, (hour > 9.5 || hour < 1) && !quiet);
    this.lap(hull);
    this.pass(edge, t, hour);
  }
  play(ear, bar, t, open) {
    const { radio, desk } = this,
      from = this.was;
    this.was = t;
    if (!bar || !open || ear.y > 400) {
      this.bar = null;
      return radio.off();
    }
    const [x, z] = bar.at ? [bar.at.x, bar.at.z] : this.toScene(bar.q.E, bar.q.N),
      y = bar.at ? bar.at.y : desk.ground(x, z) + 1.7;
    if (this.bar?.id !== bar.id) {
      this.bar = bar;
      radio.off();
      radio.region = 'south';
      radio.tune('reggae');
      // the bar of a street wants to be found; the hut on the sand is for those who sit there
      radio.on('stall', { x, y, z, ...(bar.at && { ref: 5 }) });
    }
    if (t - from < 3)
      for (const n of strikes(word(bar.id), 21, from, t)) desk.shot('bottles', { x, y: y - 0.7, z, k: n, gain: 0.7 });
  }
  lap(hull) {
    if (!hull) return (this.hull = void this.hull?.stop(1.5));
    const [x, z] = this.toScene(hull.q.E, hull.q.N);
    this.hull ??= new this.desk.Loop('water.lap', { x, y: 0, z, gain: 0.8, ref: 4, k: 0, rise: 1.5 });
    this.hull.set({ x, y: hull.q.y, z });
  }
  pass(edge, t, hour) {
    const p = edge && passing(edge.key, t, hour),
      [e, n, x, y] = edge?.e ?? [];
    this.of = p && andaman(e, n) ? edge.key : null;
    if (!this.of) return (this.boat = void this.boat?.stop(2));
    // out to sea is against [x, y], which points to the land
    const [X, Z] = this.toScene(e - x * p.off - y * p.along, n - y * p.off + x * p.along);
    this.boat ??= new this.desk.Motor('longtail', { x: X, y: 0.6, z: Z, ref: 20, reach: 1200, own: false });
    this.boat.set({
      x: X,
      y: 0.6,
      z: Z,
      rpm: 2500,
      load: 0.6,
      speed: PACE,
      surface: 'water',
      gain: min(1, (UNDER / 2 - Math.abs(p.along) / PACE) / 8),
    });
  }
  shift() {
    this.radio.off();
    this.hull?.stop(0.1);
    this.boat?.stop(0.1);
    this.bar = this.hull = this.boat = null;
  }
}
