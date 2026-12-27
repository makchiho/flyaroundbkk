// Boats that are under way at the places made by hand (P.moves() of js/th/*/): each has an engine while it moves, and for a few seconds after. Whoever
// builds a boat needs to do nothing: its name says what it is, its place from one look to the next how fast it goes. (Boats that are P.copies() are told
// with P.afloat = () => [{ id: 'speedboat 1', x, z }, ...].)
// Where banks of rock keep the noise in, P.engines = 380 says from how many metres on none is heard. Those of the
// timetable (js/th/transit/) are in passers.js, those of Cheow Lan in lake.js.
//   engineOf(name)        'longtail', 'speedboat' or null for what has no engine: wakes, oars, kayaks, rafts, sails, what lies at anchor
//   new Underway(desk)    .look(ear, places, t)   twice a second; places: standing of js/th/index.js
//                         .shift()                the scene has a new origin
const { hypot, min } = Math;
const FAR = 900, // metres at which one is still heard
  MOST = 2,
  IDLE = 9; // seconds for which an engine runs on after landing
export function engineOf(name) {
  if (/wake|paddle|oar\b|kayak|raft|anchor|yacht|racing|krathong|carriage|balloon/i.test(name)) return null;
  if (/speed ?boat/i.test(name)) return 'speedboat';
  return /long-?tail|\bboat\b|^taxi|ferry/i.test(name) ? 'longtail' : null;
}
const at = ({ x, y, z }) => ({ x, y, z });
export class Underway {
  constructor(desk) {
    Object.assign(this, { desk, known: new Map(), motors: new Map(), was: 0 });
  }
  look(ear, places, t) {
    const dt = t - this.was,
      near = [];
    this.was = t;
    for (const p of places.values()) {
      if (!p.at || !(p.movers?.length || p.afloat) || p.id === 'cheow-lan') continue;
      if (hypot(p.at[0] - ear.x, p.at[1] - ear.z) > (p.reach ?? 1000) + FAR) continue;
      const boats = p.movers.map((m) => ({ m, name: m.name, ...at(m.o.position) }));
      for (const b of p.afloat?.() ?? []) boats.push({ m: p.id + b.id, name: b.id, y: 0, ...b });
      for (const { m, name, x, y, z } of boats) {
        const kind = engineOf(name);
        if (!kind) continue;
        const q = this.known.get(m) ?? { x, z, v: 0, still: 1e9 },
          go = dt > 0.2 && dt < 3 ? hypot(x - q.x, z - q.z) / dt : 0;
        // a leap is a new round, not a journey
        q.v += ((go < 30 ? go : 0) - q.v) * 0.5;
        q.still = q.v > 0.6 ? 0 : q.still + min(dt, 3);
        Object.assign(q, { x, z });
        this.known.set(m, q);
        const [X, Z] = p.toScene(x, z),
          d = hypot(X - ear.x, Z - ear.z);
        // (what is not there for the moment waits far below the water)
        if (d < (p.engines ?? FAR) && q.still < IDLE && y > -15)
          near.push({
            d: this.motors.has(m) ? d * 0.8 : d,
            m,
            kind,
            q,
            gain: p.engines ? min(1, (1 - d / p.engines) * 2.5) : 1,
            at: { x: X, y: p.y0 + y + 0.5, z: Z },
          });
      }
    }
    const keep = new Set();
    for (const { m, kind, q, gain, at } of near.sort((a, b) => a.d - b.d).slice(0, MOST)) {
      keep.add(m);
      if (!this.motors.has(m))
        this.motors.set(m, new this.desk.Motor(kind, { ...at, ref: kind === 'longtail' ? 20 : 10, reach: FAR, own: false }));
      const rpm = kind === 'longtail' ? 900 + 230 * min(q.v, 9) : 850 + 270 * min(q.v, 14);
      this.motors.get(m).set({ ...at, gain, rpm, load: 0.15 + 0.05 * min(q.v, 11), speed: q.v, surface: 'water' });
    }
    for (const [m, motor] of this.motors)
      if (!keep.has(m)) {
        motor.stop(1.5);
        this.motors.delete(m);
      }
  }
  shift() {
    for (const m of this.motors.values()) m.stop(0.1);
    this.motors.clear();
  }
}
