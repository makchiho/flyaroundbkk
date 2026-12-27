// Where the eyes of somebody are, from picture to picture. Eyes never glide: they rest on a point for a second or so, then jump to the next in
// a few hundredths of a second. The head comes later and goes only part of the way, and not at all for a small glance. Whoever looks somebody
// in the face goes from eye to eye to mouth, and looks away for a moment every few seconds: a look that never leaves is what makes a figure eerie.
//   const G = new Gaze(rnd); each picture: G.step(dt, { yaw, pitch, held, face, calm })
//   yaw, pitch: where to look, radians from straight ahead (to the left, downwards); held: there is something to look at; face: it is a face;
//   calm: standing still, with time to look about
//   -> G.head: [yaw, pitch] of the head, G.eye: [yaw, pitch] of the eyes in it, G.shut: how far a blink has closed them, 0..1
// Plain numbers, no three.js: whoever draws other people can keep one of these for each of those who are close.
import { clamp, hypot, ss } from './maths.js';

export const TURN = [0.82, 0.75], // the share of the way that the head takes in the end
  REACH = [0.42, 0.25, 0.3]; // the eyes in it: to a side, up, down
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export class Gaze {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.want = [0, 0]; // of the head, before its share is taken
    this.head = [0, 0];
    this.eye = [0, 0];
    this.at = [0, 0]; // the point the eyes rest on, seen from the body
    this.off = [0, 0]; // beside what one looks at
    this.next = 1; // until the next point
    this.off_ = 2.5; // until one looks away from a face
    this.away = false;
    this.jump = null; // { from, t, T }
    this.blink = 2;
    this.shut = 0;
  }
  /** the next point to rest on */
  choose(held, face, calm) {
    const { rnd } = this;
    if (held && face) {
      if (this.away) ((this.away = false), (this.off_ = 2.4 + rnd() * 3.6));
      else if (this.off_ < 0) {
        this.away = true;
        // aside and rather down than up
        this.off = [(rnd() < 0.5 ? -1 : 1) * (0.16 + rnd() * 0.2), -0.05 + rnd() * 0.2];
        return (this.next = 0.45 + rnd() * 0.8);
      }
      const p = rnd();
      this.off = p < 0.36 ? [0.022, 0] : p < 0.72 ? [-0.022, 0] : [0, 0.045];
      return (this.next = 0.5 + rnd() * 1.4);
    }
    this.away = false;
    if (held) return ((this.off = [(rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.04]), (this.next = 0.7 + rnd() * 1.6));
    const back = rnd() < 0.35; // straight ahead again
    this.off = back ? [0, 0] : [(rnd() - 0.5) * (calm ? 1.7 : 0.6), (rnd() - 0.45) * (calm ? 0.4 : 0.2)];
    return (this.next = 1 + rnd() * 2);
  }
  step(dt, { yaw = 0, pitch = 0, held = false, face = false, calm = true }) {
    this.next -= dt;
    if (held && face) this.off_ -= dt;
    // something new to look at does not wait for the end of a rest
    if (this.next < 0 || held !== this.was) this.choose(held, face, calm);
    this.was = held;
    const G = [yaw + this.off[0], pitch + this.off[1]],
      share = held ? 0.25 : hypot(...this.off) < 0.2 ? 0.15 : 1; // of a glance aside, what the head goes along with
    if (!dt) ((this.at = [...G]), (this.want = [yaw, pitch]), (this.jump = null));
    const far = hypot(G[0] - this.at[0], G[1] - this.at[1]);
    if (this.jump) {
      const j = this.jump;
      j.t += dt;
      const w = ss(0, 1, j.t / j.T);
      this.at = [0, 1].map((i) => j.from[i] + (G[i] - j.from[i]) * w);
      if (j.t >= j.T) this.jump = null;
    } else if (far > 0.03) {
      this.jump = { from: [...this.at], t: 0, T: 0.025 + 0.12 * Math.min(1, far) };
      this.late = 0.09 + this.rnd() * 0.1;
      if (this.rnd() < ss(0.1, 0.5, far) * 0.75) this.blink = Math.min(this.blink, 0.01); // a wide jump is made behind the lids
    } else this.at = [0, 1].map((i) => this.at[i] + (G[i] - this.at[i]) * ease(12, dt)); // what moves is followed
    // the head
    this.late = (this.late ?? 0) - dt;
    if (this.late <= 0) {
      const e = ease(calm ? 4.5 : 7, dt);
      this.want[0] += (yaw + this.off[0] * share - this.want[0]) * e;
      this.want[1] += (pitch + this.off[1] * share - this.want[1]) * e;
    }
    this.head = [clamp(this.want[0], -1.25, 1.25) * TURN[0], this.want[1] * TURN[1]];
    // while the head comes after, the eyes turn back in it and stay on their point
    this.eye = [clamp(this.at[0] - this.head[0], -REACH[0], REACH[0]), clamp(this.at[1] - this.head[1], -REACH[1], REACH[2])];
    // shut quickly, open a little slower
    this.blink -= dt;
    if (this.blink < -0.2) this.blink = 1.6 + this.rnd() * 3.8;
    this.shut = this.blink < 0 ? ss(0, 0.06, -this.blink) * ss(0.2, 0.1, -this.blink) : 0;
  }
}
