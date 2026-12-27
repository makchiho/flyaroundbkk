// Ponies that go before a carriage (js/th/lanna/round.js): each hoof is heard as it comes down, the bells of the harness with every other one, and the
// wheels behind them.
//   new Hooves(desk)   .step(ear, ponies)   every frame; ponies: beasts of js/th/animals, { id, x, y, z, v: metres a second, yaw,
//                                           body: { feet: { phase: 0..1 of a stride, now: { down: when in it each of the four comes down } } } }
//                      .shift()             the scene has a new origin
const { hypot, floor, cos, sin, min } = Math;
const FAR = 75, // metres
  MOST = 3;
/** which of the four hoofs come down while the stride goes on from a to b (0 to 1, and round again) */
export const landed = (down, a, b) =>
  a === b ? [] : [0, 1, 2, 3].filter((i) => floor(b + (b < a ? 1 : 0) - down[i]) > floor(a - down[i]));
export class Hooves {
  constructor(desk) {
    Object.assign(this, { desk, all: new Map() });
  }
  step(ear, ponies = []) {
    const near = ponies
      .map((p) => ({ p, d: hypot(p.x - ear.x, p.y - ear.y, p.z - ear.z) }))
      .filter((q) => q.d < FAR)
      .sort((a, b) => a.d - b.d)
      .slice(0, MOST);
    for (const { p } of near) {
      const feet = p.body?.feet;
      let q = this.all.get(p.id);
      if (!q) this.all.set(p.id, (q = { was: feet?.phase, wheels: null, n: 0 }));
      const goes = p.v > 0.3;
      if (feet && q.was !== undefined && goes)
        for (const i of landed(feet.now.down, q.was, feet.phase)) {
          this.desk.shot('hoof.road', {
            x: p.x,
            y: p.y + 0.15,
            z: p.z,
            gain: min(1, 0.55 + 0.17 * p.v) * (i < 2 ? 1 : 0.8),
            k: i,
            vary: 0.05,
          });
          if (q.n++ % 2 === 0)
            this.desk.shot('harness.bells', { x: p.x, y: p.y + 1.2, z: p.z, gain: min(1, 0.4 + 0.2 * p.v), vary: 0.03 });
        }
      q.was = feet?.phase;
      // the carriage is three metres behind
      const at = {
        x: p.x - 3 * cos(p.yaw),
        y: p.y + 0.4,
        z: p.z + 3 * sin(p.yaw),
        gain: min(1, p.v / 2.5),
        pitch: 0.8 + 0.08 * p.v,
      };
      if (goes && !q.wheels) q.wheels = new this.desk.Loop('carriage.wheels', { ...at, rise: 0.8 });
      else if (goes) q.wheels.set(at);
      else if (q.wheels) (q.wheels.stop(0.6), (q.wheels = null));
    }
    for (const [id, q] of this.all) if (!near.some(({ p }) => p.id === id)) (q.wheels?.stop(0.5), this.all.delete(id));
  }
  shift() {
    for (const q of this.all.values()) q.wheels?.stop(0.1);
    this.all.clear();
  }
}
