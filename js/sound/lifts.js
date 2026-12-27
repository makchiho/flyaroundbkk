// The glass lifts of the elevated stations (js/th/transit/elevator.js) go by the clock: two notes and the doors where one stops, the doors before it
// goes, and a hum on the way.
//   new Lifts(desk)   .look(ear, lifts, t, toCountry, toScene)   twice a second; lifts: { all(), place(shaft, t, out) }
//                     .shift()                                   the scene has a new origin
const { hypot } = Math;
const NEAR = 32;
export class Lifts {
  constructor(desk) {
    Object.assign(this, { desk, here: new Map() });
  }
  look(ear, lifts, t, toCountry, toScene) {
    const [E, N] = toCountry(ear.x, ear.z),
      near = new Set();
    for (const s of lifts?.all?.() ?? []) {
      if (hypot(s.o.E - E, s.o.N - N) > 160) continue;
      const w = lifts.place(s, t, {}),
        [x, z] = toScene(w.E, w.N),
        at = { x, y: w.h + 1.2, z };
      if (hypot(x - ear.x, at.y - ear.y, z - ear.z) > NEAR) continue;
      near.add(s.id);
      const h = this.here.get(s.id) ?? { stop: w.stop, hum: null };
      this.here.set(s.id, h);
      if (w.stop >= 0 && h.stop < 0) {
        this.desk.shot('lift.ding', { ...at, k: w.stop });
        this.desk.shot('doors.slide', { ...at, delay: 0.7, gain: 0.7 });
      } else if (w.stop < 0 && h.stop >= 0) this.desk.shot('doors.slide', { ...at, k: 1, gain: 0.7 });
      h.stop = w.stop;
      if (w.stop < 0) (h.hum ??= new this.desk.Loop('lift.hum', { ...at, rise: 0.9 })).set(at);
      else h.hum = void h.hum?.stop(0.8);
    }
    for (const [id, h] of this.here) if (!near.has(id)) (h.hum?.stop(0.8), this.here.delete(id));
  }
  shift() {
    for (const h of this.here.values()) h.hum?.stop(0.1);
    this.here.clear();
  }
}
