// What belongs to the things on the sand (js/th/beach): the radio of the bar and the bottles on its counter, water under the hulls of the
// boats at anchor, and by day, on the Andaman side, now and then a long-tail that goes by far out, behind the haze. The waves are surf() in
// js/mod/sound.js, the guests js/sound/crowd.js.
//   passing(key, t, hour)    where the long-tail off that square of the beach is: { off, along } in metres, or null; the same for everybody
//   new Beach(desk, toScene, radios)  .look(ear, E, N, t, hour, squares, quiet)   twice a second; squares: 'i_j' -> what lay() made of it;
//                                     quiet: the player listens to something else; inns: [{ id, d, at }], the bars of places made by hand
//                                     .soft        0..1: how loud the bars may be, less where somebody plays in the street
//                                     .shift()     the scene has a new origin
import { dice } from '../play/online/clock.js';
import { andaman } from '../th/beach/lay.js';
import { strikes } from './standing.js';
const { hypot, floor, min } = Math;
const TURN = 170, // seconds from one long-tail to the next, if there is one
  UNDER = 120, // that long it is on its way past
  PACE = 8.5, // m/s
  FADE = 2.5; // seconds in which the music of a bar comes and goes
const rank = (bar, on) => bar.d - (on.has(bar.id) ? 12 : 0);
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
  constructor(desk, toScene, radios) {
    Object.assign(this, { desk, toScene, radios, on: new Map(), soft: 1, hull: null, boat: null, of: null, was: 0 });
  }
  look(ear, E, N, t, hour, squares, quiet, inns = []) {
    const bars = [...inns];
    let hull = null,
      edge = null;
    for (const [key, made] of squares ?? []) {
      if (!made) continue;
      for (const q of made.list) {
        const d = hypot(q.E - E, q.N - N);
        if (q.name === 'beachBar' && d < (this.on.has(key) ? 95 : 75) && !bars.some((b) => b.id === key))
          bars.push({ id: key, d, q });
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
    this.play(ear, bars, t, (hour > 9.5 || hour < 1) && !quiet);
    this.lap(hull);
    this.pass(edge, t, hour);
  }
  // Each bar has its own radio, two are heard at most. One goes on until two others are clearly nearer: by then it is far enough to go unnoticed
  play(ear, bars, t, open) {
    const { desk, on } = this,
      from = this.was,
      many = (desk.limits?.().loops ?? 8) > 5 ? 2 : 1;
    this.was = t;
    const wanted = !open || ear.y > 400 ? [] : bars.sort((a, b) => rank(a, on) - rank(b, on)).slice(0, many);
    for (const [id, radio] of on)
      if (!wanted.some((b) => b.id === id)) {
        radio.off(open ? FADE : 0.25);
        on.delete(id);
      }
    for (const bar of wanted) if (!on.has(bar.id)) this.start(bar);
    for (const r of on.values()) r.volume?.((r.loud ?? 0) + (0.7 * this.soft - (r.loud ?? 0)) * 0.4);
    const near = wanted.reduce((a, b) => (a?.d < b.d ? a : b), null);
    if (near && t - from < 3) {
      const [x, y, z] = this.where(near);
      for (const n of strikes(word(near.id), 21, from, t)) desk.shot('bottles', { x, y: y - 0.7, z, k: n, gain: 0.7 });
    }
  }
  where({ at, q }) {
    if (at) return [at.x, at.y, at.z];
    const [x, z] = this.toScene(q.E, q.N);
    return [x, this.desk.ground(x, z) + 1.7, z];
  }
  start(bar) {
    const busy = [...this.on.values()],
      free = this.radios.filter((r) => !busy.includes(r)),
      radio = free.find((r) => !r.chain) ?? free[0], // rather not one that is still dying away
      [x, y, z] = this.where(bar),
      w = word(bar.id);
    this.on.set(bar.id, radio);
    // no two have the same tape in: mostly reggae, in a street also what the city hears
    Object.assign(radio, { region: 'south', beside: true, rise: FADE, shift: ((w * 97) % 400) * 60 });
    radio.tune(bar.at && w % 3 === 0 ? 'citypop' : 'reggae');
    // the bar of a street wants to be found; the hut on the sand is for those who sit there
    radio.on('stall', { x, y, z, ...(bar.at && { ref: 5 }) });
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
    for (const r of this.on.values()) r.off();
    this.on.clear();
    this.hull?.stop(0.1);
    this.boat?.stop(0.1);
    this.hull = this.boat = null;
  }
}
