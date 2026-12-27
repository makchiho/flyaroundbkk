// A train at the platform, for whoever stands there: the voice under the roof, brakes, doors, the guard's whistle and the pull through the
// couplings. (Chime and brass bell are rung by js/th/transit/platform.js, engine and wheels by passers.js, the horn by noise.js.) What
// sounds when follows from the timetable and the clock alone, so it is the same for all who stand there.
//   score(q, t, doors) -> [[at, name, x, up, gain, k], ...]   the sounds of the calls at station q around the clock's second t; x: metres up the line
//   new Platform(desk, toScene)   .look(ear, E, N, t, transit, waiting)   twice a second
import { dice } from '../play/online/clock.js';
const { hypot, abs, floor, min, max } = Math;
const AHEAD = 0.6; // seconds: the next look comes after half a second, and what falls in between is ordered now
export function score(q, t, doorsOf) {
  const l = q.line,
    out = [],
    calls = new Map();
  // whoever arrives soon or did a moment ago, and whoever leaves soon or did
  for (const [what, list] of [
    ['come', l.arrivals(q, t - 20, 4)],
    ['go', l.departures(q, t - 20, 4)],
  ])
    for (const a of list) {
      if (a.in > 50 || l.kindOf(a.no) === 'freight') continue;
      const key = `${a.no}:${a.way}`;
      calls.set(key, { ...calls.get(key), no: a.no, way: a.way, [what]: t - 20 + a.in });
    }
  for (const { no, way, come, go } of calls.values()) {
    const r = (k) => dice(floor(q.s), no, way, k),
      D = doorsOf(q, no, way);
    if (come !== undefined) {
      if (q.rank <= 4) out.push([come - 16, 'station.announce', 6, 3.4, 1, no]);
      out.push([come + 0.3, 'rail.hiss', way * 30, 0.6, 1, no], [come + 1.1 + r(1), 'rail.hiss', way * -25, 0.6, 0.6, no + 1]);
      // one after the other, as people get to them
      D.forEach(
        (x, i) => r(10 + i) < 0.7 && out.push([come + 0.9 + 5 * r(40 + i), 'rail.door', x, 1.4, 0.55 + 0.4 * r(70 + i), i + no]),
      );
    }
    if (go !== undefined) {
      D.forEach(
        (x, i) =>
          r(110 + i) < 0.6 && out.push([go - 7 + 4.5 * r(140 + i), 'rail.door', x, 1.4, 0.7 + 0.4 * r(170 + i), i + no + 2]),
      );
      out.push([go - 2.6, 'whistle.guard', way * 12, 1.7, 1, no], [go - 0.9, 'rail.hiss', way * 20, 0.6, 0.8, no + 2]);
      // from the engine backwards, faster than one can run
      for (let i = 0; i < 6; i++) out.push([go + 0.7 + i * 0.16, 'rail.jerk', way * (60 - 22 * i), 0.9, 0.9 - 0.08 * i, no + i]);
    }
  }
  return out;
}
const P = [0, 0, 0, 0, 0];
const on = (q, E, N) => {
  q.line.course.at(q.s, P);
  const x = (E - P[0]) * P[2] + (N - P[1]) * P[3],
    z = (E - P[0]) * P[3] - (N - P[1]) * P[2];
  return [x, abs(x) < (q.rank <= 1 ? 125 : 80) && abs(z) < 16];
};
// there is a loudspeaker every thirty metres: the nearest speaks to whoever stands there
const speaker = (x) => 30 * Math.round(max(-75, min(75, x)) / 30);
export class Platform {
  constructor(desk, toScene) {
    Object.assign(this, { desk, toScene, from: null });
  }
  look(ear, E, N, t, { transit, railTop, rise }, { doors, spot, sideOf }) {
    const from = this.from ?? t;
    this.from = t + AHEAD;
    if (abs(t + AHEAD - from) > 4) return; // the clock has leapt
    for (const l of transit.lines) {
      if (l.city || !l.plan || !l.course) continue;
      for (const q of l.stations) {
        if (q.E === undefined || hypot(q.E - E, q.N - N) > 220) continue;
        // on the platform or beside it: the street steps back while somebody speaks, as it does in the head of whoever waits for a train
        const [along, beside] = on(q, E, N);
        for (const [at, name, x, up, gain, k] of score(q, t, doors)) {
          if (at < from || at >= t + AHEAD) continue;
          const speaks = name === 'station.announce';
          let [e, n] = spot(q, sideOf(q, 1), x, speaks ? 4 : -1);
          if (speaks) {
            // (P: the line at the station, from on())
            const m = speaker(along) - x;
            e += P[2] * m;
            n += P[3] * m;
          }
          const [sx, sz] = this.toScene(e, n);
          if (speaks && beside) (this.desk.duck(0.5, 9.2, ['vehicles'], 0.5), this.desk.duck(0.45, 9.2, ['world'], 0.5));
          this.desk.shot(name, {
            x: sx,
            y: railTop(l, q.s) + (speaks ? rise(q) : 0) + up,
            z: sz,
            gain: speaks ? 2.3 * gain : gain,
            bus: speaks ? 'voices' : undefined,
            k,
            delay: at - t,
            patience: 2,
          });
        }
      }
    }
  }
}
