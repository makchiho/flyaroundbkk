// What a person does of their own accord when others are about: they look at whoever speaks to them or comes close, look away again, and
// answer a wai with a wai. In a conversation they greet, nod while they listen, move lips and hands while they speak; before a camera they
// smile and strike a pose. Only the player's own body has manners; others' bodies are told what to do from elsewhere.
//   const M = manners.step(dt, at, S, folk)
//   M.look: a point in the world, or null; M.wai: true at the moment to begin one; M.tell: time for a gesture of speech, until telling is set to false;
//   M.smile, M.nod, M.jaw: the face, undefined: as always; M.pose: a movement to hold; M.turn: radians the body would like to turn
//   M.deep: the wai is the deep one, M.back: a step back is due, both for a monk
//   manners.speaks(seconds): the player says something
//   S.view: { x, y, z } from where the one who plays sees it
//   S.camera: { x, y, z, shots } a camera that takes pictures, shots: how many so far; S.holy: a place for a wai, not for fingers in the air
import { BONE } from './rig.js';
import { abs, atan2, hypot, max, sin, ss } from './maths.js';

const HEAD = BONE.head * 3,
  NEAR = 5.5, // how far off somebody is noticed, m
  AGAIN = 40, // seconds until the same person is greeted once more
  POSES = ['peace', null, 'hip', 'wave', 'cheer'],
  QUIET = [null, 'clasp', 'wai']; // before a temple
// a monk is greeted with a deeper wai, again on parting; hands stay folded, the smile is a small one, and there is room between the two
const monk = (p) => p?.who?.role === 'monk',
  ROOM = [1.45, 1.75]; // nearer than the first: step back, as far as the second
const turn = (a) => atan2(Math.sin(a), Math.cos(a));

/** where the eyes of the other one are, lower when they sit */
const eyes = (p) => {
  const b = p.body;
  return b?.p && b.toScene && !p.fresh
    ? b.toScene([b.p[HEAD], b.p[HEAD + 1] + 0.07, b.p[HEAD + 2]])
    : [p.x, p.y + 1.52 - (p.seat || 0), p.z];
};

/** how far to the side of the way one faces, radians, to the right positive */
const off = (at, p) => turn(atan2(p.x - at.x, -(p.z - at.z)) - at.yaw);

export class Manners {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.time = 0;
    this.who = null;
    this.till = 0; // the glance lasts until then
    this.rest = 1; // and the next one comes no sooner than this
    this.deep = this.backs = false;
    this.owed = 0; // when to answer a wai, 0: nobody waits for one
    this.greeted = new Map(); // person -> when
    this.with = null; // whom one talks with, since when, and until when one's own words last
    this.since = this.told = this.began = this.nods = 0;
    this.shown = 0; // how long a camera has been there
    this.meets = this.met = 0; // when to look at the one who plays, and until when
  }
  speaks(seconds) {
    this.began = this.time;
    this.told = this.time + seconds;
    this.telling = seconds > 1.5; // a "Goodbye" needs no hands
  }
  /** in a scene of a story: at: () => a point or null, where to look for so many seconds, and how long one's own words last, 0: one listens */
  attends(at, seconds, words = 0) {
    this.scene = { at, till: this.time + seconds };
    if (words) this.speaks(words);
  }
  /** lips that move with one's own words; out: what step() gives back */
  words(out) {
    const t = this.time;
    // syllables, some four a second, no two alike; between them the lips hardly meet, only between words they close for a moment
    const u = t - this.began,
      open = 0.5 + 0.5 * sin(u * 25 - 1.2 + 1.6 * sin(u * 7.3)),
      words = ss(-0.97, -0.75, sin(u * 3.4 + 0.3)) * ss(0, 0.12, u) * ss(0, 0.15, this.told - t);
    out.jaw = (0.012 + (0.07 + 0.035 * sin(u * 9.1)) * open) * words;
    out.smile = max(0, out.smile + 0.16 * sin(u * 11.3) * words); // wide for one sound, narrow for the next
  }
  /** face to face: the eyes on the other one, nods in the pauses of what they say, hands and lips when it is one's own turn */
  talk(p, at, dt, free) {
    const t = this.time,
      out = { look: eyes(p), wai: false, turn: off(at, p) };
    if (this.with !== p) {
      this.with = p;
      this.since = t;
      if (t - (this.greeted.get(p) ?? -AGAIN) >= AGAIN) {
        this.greeted.set(p, t);
        this.owed = t + 0.35;
        this.deep = monk(p);
      }
    }
    // on stage, on the move or with full hands it is only the eyes
    if (!free) return ((this.owed = 0), { look: out.look, wai: false });
    if (monk(p)) {
      const far = hypot(p.x - at.x, p.z - at.z);
      this.backs = far < ROOM[this.backs ? 1 : 0];
      if ((out.back = this.backs)) this.owed &&= max(this.owed, t + 0.3); // first the step, then the wai
    }
    if (this.owed && t >= this.owed) ((this.owed = 0), (out.wai = true), (out.deep = this.deep), (this.folds = t + 2.4));
    if (monk(p) && !this.owed && !out.back && t > (this.folds ?? 0)) out.pose = 'fold';
    const mine = t < this.told,
      glad = p.mood === 'laugh' ? 0.95 : p.mood === 'glad' ? 0.7 : p.mood === 'cross' ? 0 : 0.35;
    out.smile = max(glad, 0.75 * ss(2.4, 1.2, t - this.since));
    if (mine) {
      this.words(out);
      out.tell = this.telling && !monk(p) && !out.wai && this.told - t > 0.5;
    } else if (p.speak > 0) {
      this.nods -= dt;
      if (this.nods < -0.55) this.nods = 1 + this.rnd() * 1.6;
      if (this.nods < 0) out.nod = 0.16 * sin((-this.nods / 0.55) * Math.PI * 2) ** 2 * (1 + this.nods);
    } else this.nods = 0.3; // and one when they are done
    if (monk(p)) out.smile *= 0.5;
    return out;
  }
  /** whoever stands there while the player looks them in the face from close by looks back now and then, about a seventh of the time and never twice within five seconds */
  watched(v, at, S) {
    const near = v && hypot(S.vx ?? 0, S.vz ?? 0) < 0.1 && hypot(v.x - at.x, v.z - at.z) < 3.6 && abs(off(at, v)) < 1.1;
    if (!near) return ((this.meets = Math.max(this.meets, this.time + 1 + this.rnd() * 2)), (this.met = 0), null);
    if (this.time > this.meets) ((this.met = this.time + 1 + this.rnd() * 0.8), (this.meets = this.met + 5 + this.rnd() * 6));
    return this.time < this.met ? [v.x, v.y, v.z] : null;
  }
  /** before a camera, unless it stands behind: that is a picture of the view, not of a face */
  pose(cam, at, S) {
    const t = this.time,
      a = off(at, cam);
    if (hypot(cam.x - at.x, cam.z - at.z) > 9 || abs(a) > 1.5) return ((this.shown = 0), null);
    this.shown ||= t;
    const list = S.holy ? QUIET : POSES,
      n = (cam.shots ?? 0) + Math.floor((t - this.shown) / 9);
    return {
      look: [cam.x, cam.y, cam.z],
      wai: false,
      smile: 0.85,
      turn: a,
      pose: t - this.shown > 0.6 ? list[n % list.length] : null,
    };
  }
  step(dt, at, S, folk) {
    this.time += dt;
    const t = this.time,
      standing = (S.mode ?? 'foot') === 'foot' && !S.act && hypot(S.vx ?? 0, S.vz ?? 0) < 1.8;
    if (this.scene && t < this.scene.till) {
      const out = { look: this.scene.at(), wai: false, smile: 0.3 };
      if (t < this.told) this.words(out);
      return out;
    }
    this.scene = null;
    // in a conversation one looks at the other, whatever else goes on
    for (const p of folk?.minds ?? [])
      if (p.with && hypot(p.x - at.x, p.z - at.z) < NEAR) return this.talk(p, at, dt, standing && !S.still);
    if (monk(this.with) && standing && hypot(this.with.x - at.x, this.with.z - at.z) < NEAR) {
      [this.who, this.till] = [this.with, t + 3];
      [this.owed, this.deep] = [t + 0.35, true];
    }
    this.with = null;
    this.backs = false;
    const shown = S.camera && standing && hypot(S.vx ?? 0, S.vz ?? 0) < 0.1 ? this.pose(S.camera, at, S) : null;
    if (shown) return shown;
    if (!S.camera) this.shown = 0;
    if (!folk?.minds || !standing || S.still || S.look) {
      this.who = null;
      this.owed = 0;
      return { look: null, wai: false };
    }
    const seen = this.watched(S.view, at, S);
    let best = null,
      most = 0;
    for (const p of folk.minds) {
      const x = p.x - at.x,
        z = p.z - at.z,
        d = hypot(x, z);
      if (!(d < NEAR) || d < 0.3 || p.inside || abs(p.y - at.y) > 1.5) continue;
      const aside = abs(off(at, p)),
        faces = abs(turn(atan2(-x, z) - p.yaw)) < 0.7;
      if (aside > 1.5) continue;
      if (p.act === 'wai' && faces && t - (this.greeted.get(p) ?? -AGAIN) >= AGAIN) {
        this.greeted.set(p, t);
        this.owed = t + 0.45;
        this.deep = false;
        [this.who, this.till] = [p, t + 3];
      }
      const pull = (p.speak > 0 ? 2 : 0) + (faces ? 0.8 : 0) + 1 - d / NEAR - aside * 0.3;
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
    return { look: this.who ? eyes(this.who) : seen, wai, deep: this.deep };
  }
}
