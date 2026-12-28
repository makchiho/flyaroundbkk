// Two players run into each other. Each page moves only its own vehicle, and hears of the other's a quarter of a second late; still both should see
// the same crash, once. So:
//   whoever feels it first tells the other: how much speed they get from it, and where they were hit (wire.js, BUMP)
//   Answer   here the other one gives way at once, as it should, until its own page has had time to say what really became of it
//   Knocks   if the other page has felt the same crash by itself, only what is missing is added
// No imports, so that tools/test/online-crash.mjs can try it in numbers.
const { hypot, exp, max, min, abs } = Math,
  SAME = 900, // ms: within so long two reports are of one crash
  PASS = 450; // ms for which whoever has just knocked me is no obstacle: here they still seem to come on
export class Knocks {
  own = new Map(); // who -> { t, x, z }: what my page has already done to me by itself
  felt = new Map(); // who -> when their knock was given to me
  /** my own page has found the crash with `who`: x, z what it did to my speed, m/s */
  mine(who, x, z, t) {
    const o = this.own.get(who);
    if (o && t - o.t < SAME) Object.assign(o, { x: o.x + x, z: o.z + z });
    else this.own.set(who, { t, x, z });
  }
  /** they say I got x, z from them. -> [x, z] what of it is still to be given to me, or null */
  told(who, x, z, t) {
    const l = hypot(x, z);
    if (!(l > 0)) return null;
    const o = this.own.get(who);
    let rest = l;
    if (o && t - o.t < SAME) {
      const had = max(0, min(l, (o.x * x + o.z * z) / l));
      rest -= had;
      // what has been set against this one counts no more against the next
      o.x -= (x / l) * had;
      o.z -= (z / l) * had;
    }
    if (rest < 0.05) return null;
    if (rest > 0.5) this.felt.set(who, t);
    return [(x / l) * rest, (z / l) * rest];
  }
  passes = (who, t) => t - (this.felt.get(who) ?? -1e9) < PASS;
}
export class Answer {
  x = 0; // how far the other one stands from where its own page last said
  z = 0;
  vx = 0; // and how much faster it is
  vz = 0;
  a = 0; // how far it is turned, and how fast it turns (heading, as the scene counts it)
  w = 0;
  till = 0;
  from = null; // its speed as told when I hit it
  get on() {
    return this.x !== 0 || this.z !== 0 || this.vx !== 0 || this.vz !== 0 || this.a !== 0 || this.w !== 0;
  }
  /** I gave it x, z m/s and w turns it, rad/s (see turn); its page can have answered after `wait` ms */
  knock(x, z, now, wait, w = 0) {
    this.w = max(-6, min(6, this.w + w));
    this.vx += x;
    this.vz += z;
    this.from = null;
    this.till = now + min(1200, max(150, wait));
  }
  /** vx, vz: its speed as its page tells it */
  step(dt, now, vx, vz) {
    if (!this.on) return;
    const l = hypot(this.vx, this.vz);
    if (l) {
      this.from ??= [vx, vz];
      const had = ((vx - this.from[0]) * this.vx + (vz - this.from[1]) * this.vz) / l;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      this.a += this.w * dt;
      this.w *= exp(-3 * dt); // its tyres hold it
      if (now > this.till || had > l * 0.6) this.vx = this.vz = this.w = 0;
    } else {
      const k = exp(-2.2 * dt);
      this.x *= k;
      this.z *= k;
      this.a *= k;
      this.w = 0;
      if (hypot(this.x, this.z) < 0.01 && abs(this.a) < 0.01) this.x = this.z = this.a = 0;
    }
  }
}
/** how fast a vehicle is set turning by x, z m/s given it at dx, dz from its middle; long, wide: its size */
export const turn = (x, z, dx, dz, long, wide) => (7 * (dz * x - dx * z)) / (long * long + wide * wide);
