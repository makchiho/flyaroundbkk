// The bats of a cave at dusk (js/th/animals/, sites.js): a million pairs of wings go by overhead, a rushing as of a far waterfall that swells and
// thins; near the mouth also the few of their calls that are low enough for people.
//   new Bats(desk)   .look(ear, caves)   twice a second; caves: [{ id, on: 0..1 how many are out, at(d): [x, y, z] of the ribbon d metres from the mouth }]
//                    .shift()            the scene has a new origin
const { hypot, random } = Math;
const FAR = 420, // metres
  ALONG = [0, 12, 30, 55, 90, 135, 190, 260]; // where the ribbon is looked at
export class Bats {
  constructor(desk) {
    Object.assign(this, { desk, on: new Map() });
  }
  look(ear, caves) {
    const heard = new Set();
    for (const { id, on, at } of (caves ?? []).filter((c) => c.on > 0.02)) {
      let best = null;
      for (const m of ALONG) {
        const [x, y, z] = at(m),
          d = hypot(x - ear.x, y - ear.y, z - ear.z);
        if (!best || d < best.d) best = { d, m, x, y, z };
      }
      if (best.d > FAR) continue;
      heard.add(id);
      const { x, y, z } = best,
        to = { x, y, z, gain: on };
      if (this.on.has(id)) this.on.get(id).set(to);
      else this.on.set(id, new this.desk.Loop('bats.wings', { ...to, rise: 3 }));
      const [X, Y, Z] = at(random() * 40);
      if (random() < 0.7 * on) this.desk.shot('bats.call', { x: X, y: Y, z: Z, delay: random() * 0.4, vary: 0.15 });
    }
    for (const [id, l] of this.on) if (!heard.has(id)) (l.stop(3), this.on.delete(id));
  }
  shift() {
    for (const l of this.on.values()) l.stop(0.1);
    this.on.clear();
  }
}
