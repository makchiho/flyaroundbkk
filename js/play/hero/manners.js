// What a person does of their own accord when others are about: they look at whoever speaks to them or comes close, look away again, and
// answer a wai with a wai. Only the player's own body has manners; others' bodies are told what to do from elsewhere.
//   const { look, wai } = manners.step(dt, at, S, folk)    look: a point in the world, or null; wai: true at the moment to begin one
import { abs, atan2, hypot } from './maths.js';

const NEAR = 5.5, // how far off somebody is noticed, m
  AGAIN = 40; // seconds until the same person is greeted once more
const turn = (a) => atan2(Math.sin(a), Math.cos(a));

/** where the eyes of the other one are, lower when they sit */
const eyes = (p) => [p.x, p.y + 1.52 - (p.seat || 0), p.z];

export class Manners {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.time = 0;
    this.who = null;
    this.till = 0; // the glance lasts until then
    this.rest = 1; // and the next one comes no sooner than this
    this.owed = 0; // when to answer a wai, 0: nobody waits for one
    this.greeted = new Map(); // person -> when
  }
  step(dt, at, S, folk) {
    this.time += dt;
    const t = this.time,
      standing = (S.mode ?? 'foot') === 'foot' && !S.act && hypot(S.vx ?? 0, S.vz ?? 0) < 1.8;
    // in a conversation one looks at the other, whatever else goes on
    for (const p of folk?.minds ?? []) if (p.with && hypot(p.x - at.x, p.z - at.z) < NEAR) return { look: eyes(p), wai: false };
    if (!folk?.minds || !standing || S.still || S.look) {
      this.who = null;
      this.owed = 0;
      return { look: null, wai: false };
    }
    let best = null,
      most = 0;
    for (const p of folk.minds) {
      const x = p.x - at.x,
        z = p.z - at.z,
        d = hypot(x, z);
      if (!(d < NEAR) || d < 0.3 || p.inside || abs(p.y - at.y) > 1.5) continue;
      const off = abs(turn(atan2(x, -z) - at.yaw)), // how far to the side of the way one faces
        faces = abs(turn(atan2(-x, z) - p.yaw)) < 0.7;
      if (off > 1.5) continue;
      if (p.act === 'wai' && faces && t - (this.greeted.get(p) ?? -AGAIN) >= AGAIN) {
        this.greeted.set(p, t);
        this.owed = t + 0.45;
        [this.who, this.till] = [p, t + 3];
      }
      const pull = (p.speak > 0 ? 2 : 0) + (faces ? 0.8 : 0) + 1 - d / NEAR - off * 0.3;
      if (pull > most) [best, most] = [p, pull];
    }
    for (const [p, when] of this.greeted) if (t - when > AGAIN) this.greeted.delete(p);
    // nobody stares: a look lasts a second or three, longer while the other one speaks
    if (this.who && (t > this.till || hypot(this.who.x - at.x, this.who.z - at.z) > NEAR * 1.3)) {
      this.who = null;
      this.rest = t + 1.2 + this.rnd() * 4;
    }
    if (!this.who && best && (t > this.rest || best.speak > 0)) {
      this.who = best;
      this.till = t + (best.speak > 0 ? 2.5 : 0.9) + this.rnd() * 1.8;
    }
    // whoever is walking stops first; after three seconds it would answer nothing any more
    const wai = this.owed > 0 && t >= this.owed && hypot(S.vx ?? 0, S.vz ?? 0) < 0.1;
    if (wai || t > this.owed + 3) this.owed = 0;
    return { look: this.who && eyes(this.who), wai };
  }
}
