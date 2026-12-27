// Lifts of the places by hand, to ride in: a place says P.rides = [{ ... }] and nothing else, for the viewer and the workers know no game.
//   id, label: { th, en }, cars: how many
//   where(time, i)   -> { p: [x, y, z], turn: degrees, stop: index of the stop where it stands, or -1 }: a pure function of the clock, in metres of the place
//   cabin            as the `model` of a carriage in ride.js, x forward (the -z of the car as the place draws it), z to its right; back: how far off one sees it from outside
//                    sit: true if one sits down on getting on; outside: { up, pitch, swing ... } of the view from there, see play/camera.js
//   stops: [{ th, en, door: x of the door there, out: [x, y, z] of the place where one steps out, yaw: degrees of the place one looks to then }]
//   t                the time for which the place has drawn its cars in this frame (it writes that down in its tick, which comes before the player's
//                    step). The rider is put where the car was drawn: some milliseconds apart, one would tremble in the other
import { play, solid } from '../../play/index.js';
import { O } from '../../land/frame.js';
import { standing } from '../index.js';
import { transit } from './index.js';
import { world } from './axes.js';
import { aboard } from './ride.js';
const { hypot, sin, cos, atan2, PI } = Math,
  RAD = PI / 180;
// the axes of a car in the country, as ride.js wants them
function axes(P, ride, i, t, out = {}) {
  const a = ride.where(t, i),
    b = ride.where(t + 0.05, i),
    [x, y, z] = a.p,
    [E, N] = P.site.toCountry(x, z),
    [E1, N1] = P.site.toCountry(x - sin(a.turn * RAD), z - cos(a.turn * RAD));
  return Object.assign(out, { E, N, h: P.y0 + y, a: atan2(N1 - N, E1 - E), pitch: 0, roll: 0, stop: a.stop, v: a.stop < 0 ? hypot(...b.p.map((q, k) => q - a.p[k])) / 0.05 : 0 }); // prettier-ignore
}
function trip(P, ride, i) {
  const W = {},
    model = { ...ride.cabin, door: null };
  let from = null, // where it stood last
    first = null; // and where one got on
  return {
    kind: 'lift',
    key: `lift ${P.spec.id} ${ride.id} ${i}`,
    ride,
    line: { id: 'lift', stations: [], ...ride.label },
    no: i,
    way: 1,
    label: ride.label,
    back: ride.cabin.back,
    outside: ride.cabin.outside,
    get to() {
      return ride.stops[from === null ? 1 : 1 - from];
    },
    parts: [{ name: 'road', model, at: 0, turned: false }], // 'road': nobody made up sits in it
    when(t) {
      if (P.state === 'gone') return null;
      axes(P, ride, i, Math.abs(ride.t - t) < 1 ? ride.t : t, W);
      if (W.stop >= 0) from = W.stop;
      first ??= from;
      // there one gets off at the door; at the other end of the way from wherever one stands, for the cabin is small
      model.door = [from === first ? ride.stops[from ?? 0].door : transit.me.x, 0];
      return W;
    },
    place: (_, w, out) => Object.assign(out, w),
    here: (w) => ride.stops[w.stop] ?? null,
    ahead: () => [],
    next: () => [],
    beside: () => out(P, ride, W.stop < 0 ? (from ?? 0) : W.stop),
    end: () => play.enter('foot', { ...out(P, ride, from ?? 0), from: 'drive' }),
  };
}
function out(P, ride, k) {
  const s = ride.stops[k],
    [x, z] = P.toScene(s.out[0], s.out[2]);
  return { x, z, y: solid.ground(x, z, P.y0 + s.out[1] + 0.5).y, yaw: s.yaw * RAD - P.site.turn };
}
const lifts = function* () {
  for (const P of standing.values()) if (P.rides && !P.rough && !P.hidden) for (const ride of P.rides) for (let i = 0; i < ride.cars; i++) yield [P, ride, i]; // prettier-ignore
};
const A = {},
  Q = [0, 0, 0];
play.use('lift', (m, reach) => {
  let best = null;
  for (const [P, ride, i] of lifts()) {
    if (hypot(m.x - P.at[0], m.z - P.at[1]) > P.spec.reach) continue;
    axes(P, ride, i, transit.time(), A);
    if (A.stop < 0) continue;
    const s = ride.stops[A.stop];
    world(A, s.door, ride.cabin.floor, 0, Q);
    const d = hypot(Q[0] - m.x, Q[2] - m.z);
    if (d < reach + 1 && Math.abs(Q[1] - m.y) < 1.2 && (!best || d < best.d))
      best = { P, ride, i, d, s, to: ride.stops[1 - A.stop] };
  }
  if (!best) return null;
  const { P, ride, i, d, s, to } = best;
  return {
    id: 'ride',
    d,
    en: 'Get on',
    th: 'ขึ้น',
    say: { en: `Get on: ${ride.label.en} to ${to.en}`, th: `ขึ้น${ride.label.th} ไป${to.th}` },
    go: () => aboard(trip(P, ride, i), { part: 0, x: s.door * 0.8, z: 0, keep: !ride.cabin.sit, seat: ride.cabin.sit }),
  };
});
// nobody walks through a car, but whoever rides in it is not pushed out
play.movers.push((x, z, r, list) => {
  const mine = play.mode === 'aboard' ? transit.riding()?.trip : null;
  for (const [P, ride, i] of lifts()) {
    if (hypot(x - P.at[0], z - P.at[1]) > P.spec.reach || (mine?.ride === ride && mine.no === i)) continue;
    axes(P, ride, i, ride.t ?? transit.time(), A);
    const X = A.E - O.x,
      Z = -A.N - O.z,
      { half, side, floor } = ride.cabin;
    if (hypot(X - x, Z - z) < r + half) list.push({ x: X, z: Z, y0: A.h, y1: A.h + floor + 2.2, yaw: A.a, hl: half, hw: side, v: A.v, id: `lift ${P.spec.id} ${ride.id} ${i}` }); // prettier-ignore
  }
});
