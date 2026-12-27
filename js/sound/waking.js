// The first minute after a night (js/play/sleep.js). While one lies there the world goes quiet; then the ears wake before the head does: at first only
// what is right underneath and beside one, then one voice from far away, an answer, and only then does the morning fill up.
//   new Waking(desk)   .look(ear, mode, hour, floor)   ten times a second
//                      .open      0..1: how much of the usual morning is there; 1 when nobody has just woken
const { max, min, PI, sin, cos, hypot } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  rad = PI / 180;
// seconds after waking, what, compass bearing, metres off, metres up, gain, which of its kind
const SCENES = {
  // on the raft: the planks take one's weight, a fish jumps, and the gibbons greet each other from wall to wall
  'cheow-lan': [
    [1.6, 'raft.creak', 200, 2, 0, 0.9, 1],
    [5.2, 'raft.creak', 100, 4, 0, 0.6, 3],
    [8.5, 'gibbon', 60, 420, 190, 2.8, 0],
    [15, 'splash.small', 300, 24, 0, 0.7, 2],
    [24, 'gibbon', 215, 560, 215, 2.8, 1],
    [33, 'raft.creak', 20, 5, 0, 0.5, 2],
    [40, 'gibbon', 65, 430, 190, 2.8, 2],
    [52, 'bird.wings', 300, 30, 18, 2.6, 1],
    [62, 'bird.hornbill', 130, 190, 50, 1.8, 1],
  ],
  // in the tent over the bay: cocks in the village far below, a long-tail that goes out to its nets
  'samet-nangshe': [
    [3.5, 'bird.rooster', 70, 190, -60, 2.2, 2],
    [11, 'bird.rooster', 110, 230, -70, 2, 4],
    [17, 'bird.bulbul', 25, 22, 3, 0.8, 1],
    [27, 'bird.owl', 260, 70, 8, 0.8, 0],
    [36, 'bird.koel', 320, 160, 0, 0.8, 1],
    [44, 'bird.rooster', 80, 200, -60, 2, 1],
  ],
};
const LONG = 75;
export class Waking {
  constructor(desk) {
    Object.assign(this, { desk, open: 1, at: null, from: null, was: 0, slept: false });
  }
  look(ear, mode, hour, id, now = performance.now() / 1000) {
    if (mode === 'sleep') {
      if (!this.slept) {
        this.from = hour;
        // (made while the stars go round)
        for (const [, name, , , , , k] of SCENES[id] ?? []) this.desk.fetch?.(name, k);
      }
      this.slept = true;
      this.at = null;
      this.open = 0;
      // the long breath out: what was there sinks away, and stays away
      this.desk.duck(0.94, 0.6, ['world'], 0.8, 1.6);
      return;
    }
    if (this.slept) {
      this.slept = false;
      // a nap among friends is no morning
      this.at = Math.abs(hour - (5 + 2 / 3)) < 0.05 && hour !== this.from ? now : null;
      this.was = 0;
    }
    if (this.at === null) return void (this.open = 1);
    const t = now - this.at;
    this.open = ss(6, LONG - 15, t);
    if (t > LONG) return void (this.at = null);
    for (const [at, name, turn, d, y, gain, k] of SCENES[id] ?? [])
      if (at >= this.was && at < t)
        this.desk.shot(name, {
          x: ear.x + d * sin(turn * rad),
          y: ear.y + y,
          z: ear.z - d * cos(turn * rad),
          gain,
          k,
          patience: 3,
        });
    this.was = t;
  }
  /** the place whose bed that was: the nearest that has a scene */
  static near(ear, standing) {
    for (const id in SCENES) {
      const p = standing.get(id);
      if (p?.at && hypot(p.at[0] - ear.x, p.at[1] - ear.z) < (p.reach ?? 600) + 200) return id;
    }
  }
}
