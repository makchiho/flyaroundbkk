// Somebody else on the way: a rival, one who flees, one who shows the way. A point that runs along a line of country metres, faster or
// slower depending on where the player is, so that a chase stays a chase whatever the machine or the skill.
const { hypot, max, min, atan2, exp } = Math;
export class Path {
  constructor(points) {
    this.p = points.filter((q, i) => !i || hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 0.3);
    this.at = [0];
    for (let i = 1; i < this.p.length; i++)
      this.at.push(this.at[i - 1] + hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1]));
    this.long = this.at.at(-1);
    this.hint = 0;
  }
  /** Where one is after s metres: [E, N, heading (0 north, clockwise)] */
  pose(s, out = [0, 0, 0]) {
    const { p, at } = this;
    if (p.length < 2) return ((out[0] = p[0][0]), (out[1] = p[0][1]), out);
    s = max(0, min(this.long, s));
    let a = 0,
      b = at.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      at[m] <= s ? (a = m) : (b = m);
    }
    const t = (s - at[a]) / (at[b] - at[a] || 1),
      dx = p[b][0] - p[a][0],
      dy = p[b][1] - p[a][1];
    out[0] = p[a][0] + dx * t;
    out[1] = p[a][1] + dy * t;
    out[2] = atan2(dx, dy);
    return out;
  }
  /** How far along the line somebody is, and how far from it. Looks near the last answer first, so a way that crosses itself is no riddle */
  along(E, N, near = null) {
    let best = 1e18,
      s = 0;
    const { p, at } = this;
    for (let i = 1; i < p.length; i++) {
      const ax = p[i - 1][0],
        ay = p[i - 1][1],
        ux = p[i][0] - ax,
        uy = p[i][1] - ay,
        L = ux * ux + uy * uy || 1,
        t = max(0, min(1, ((E - ax) * ux + (N - ay) * uy) / L)),
        q = at[i - 1] + (at[i] - at[i - 1]) * t,
        d = hypot(ax + ux * t - E, ay + uy * t - N) + (near === null ? 0 : max(0, Math.abs(q - near) - 150) * 0.4);
      if (d < best) [best, s] = [d, q];
    }
    return { s, off: best };
  }
  /** How sharply it bends within the next metres, as the speed one can keep there */
  easy(s, look = 30, grip = 3.4) {
    const a = this.pose(s)[2],
      b = this.pose(s + look)[2],
      turn = Math.abs(b - a - 2 * Math.PI * Math.round((b - a) / (2 * Math.PI)));
    return turn < 0.05 ? 99 : Math.sqrt((grip * look) / turn);
  }
}
export class Mover {
  // pace m/s; mood: 'race' keeps near the player, ahead or behind; 'flee' lets the distance grow but not without end; 'lead' waits
  constructor(path, pace, mood = 'race', s = 0) {
    Object.assign(this, { path, pace, mood, s, v: 0, out: [0, 0, 0] });
  }
  step(dt, mine, ease = 1) {
    const gap = this.s - mine; // ahead of the player is plus
    let k = 1;
    if (this.mood === 'race')
      k = max(0.62, min(1, 0.93 - gap / 400)); // never faster than its machine: whoever drives well gets away
    else if (this.mood === 'flee') k = max(0.36, min(1.3, 1.22 - max(0, gap - 15) / 130));
    else if (this.mood === 'lead') k = gap > 130 ? 0 : max(0.25, min(1.2, 1.25 - max(0, gap - 25) / 105));
    const want = min(this.pace * k * ease, this.path.easy(this.s));
    this.v += (want - this.v) * (1 - exp(-dt * 1.3));
    this.s = min(this.path.long, this.s + this.v * dt);
    this.path.pose(this.s, this.out);
    return this.s >= this.path.long;
  }
}
