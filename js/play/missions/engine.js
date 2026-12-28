// Plays one mission. Knows nothing of the page or of three.js: all it sees of the world is W (world.js in the game, tools/test/robot.mjs
// in the tests), and all it says is `ui`, which the interface draws. Every step can be begun again on its own, so failing costs seconds.
//
//   W.me      { E, N, up (metres above what is below), yaw, v (m/s), g (felt sideways and lengthways, m/s2), bump, ride: { id, name, kind, damage } | null }
//   W.hour, W.sky, W.crew ([{ E, N, i, ready }] others in the same party), W.use / left / up / right (pressed in this frame), W.shot (a picture taken)
//   W.at(place) -> { E, N, h, yaw }     W.path([places], ride, f)  f gets [[E, N], ...] along roads or water
//   W.clock(hour, sec)  W.weather(kind, sec)  W.cue(name)  W.fade(dark, sec)  W.move(place or pose, { ride, yaw, hour })
//   W.actor(who, place | null, o)  W.company(who, on)  W.vehicle(name, ride, place)  W.mover(key, { kind, who } | null)  W.pose(key, E, N, yaw, v)
//   W.scene(spec | null, run)  W.spoken(line, side, n) when a line begins   W.sees(place) -> how far off the middle of the picture, radians
//   W.give(gifts, mission)  W.train(from, to) -> { p: 0..1, there } | null   W.done(id, step) a step is finished: worth saving
//
// A scene with `at` and `you` puts the player there, on foot on land, still in the boat on water. Steps only ever lead forward (a retry stays on
// the same step), so in company whoever is furthest is right: see share() and adopt().
import { flatten, readTime } from './steps.js';
import { holds } from './cond.js';
import { RIDES, fits } from './rides.js';
import { Path, Mover } from './mover.js';
import { WAY_IN } from './points.js';
const { max, min, hypot, abs, exp, sin, cos } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  gap = (a, b) => hypot(a.E - b.E, a.N - b.N),
  arr = (a) => (Array.isArray(a) ? a : a === undefined ? [] : [a]);

// these steps lead their own conversation; in all others people talk while something else goes on
const TALKERS = ['say', 'meet', 'scene', 'choose', 'title', 'cook', 'leap'];

// not everything one carries is soup
const BROKEN = { th: 'บุบสลาย', en: 'Damage' },
  SHAKEN = { th: 'ช้ำ', en: 'Bruised' };
export const HARM = { any: { th: 'หก', en: 'Spilled' }, garland: SHAKEN, cabbage: SHAKEN, durian: SHAKEN, greens: SHAKEN, bulb: BROKEN, eggs: BROKEN, jar: BROKEN, pot: BROKEN, lamp: BROKEN, drum: BROKEN, star: BROKEN, shells: BROKEN, pole: BROKEN, tray: BROKEN, candle: BROKEN, shirt: { th: 'ยับ', en: 'Creased' } }; // prettier-ignore
const LOST = {
  garland: ['มะลิร่วงหมด ร้อยใหม่ ไปต่อ', 'Petals everywhere. We string it again and go on.'],
  shirt: ['ยับหมดแล้ว รีดใหม่ ไปต่อ', 'Creased beyond rescue. We iron it and go on.'],
};
for (const [id, h] of Object.entries(HARM))
  if (h === BROKEN || h === SHAKEN) LOST[id] ??= ['พังหมดแล้ว ซ่อมก่อน แล้วไปต่อ', 'Too many knocks. We patch it up and go on.'];
// what is said when something goes wrong and the step has no words of its own
export const OOPS = {
  time: ['ไม่ทันแล้ว ลองใหม่นะ', 'Too late. Let’s try that again.'],
  spill: ['หกหมดแล้ว ตักใหม่ ไปต่อ', 'All of it spilled. We refill, we go on.'],
  lost: ['คลาดกันแล้ว', 'Lost them.'],
  seen: ['ใกล้ไป เขาเห็นแล้ว', 'Too close. We were seen.'],
  woke: ['ตื่นแล้ว! ถอยก่อน', 'It’s awake! Back up.'],
  broke: ['รถไม่ไหวแล้ว ซ่อมก่อน', 'This machine has had enough. Quick repair.'],
  fell: ['ต้นไม้ชนะ เอาใหม่อีกที', 'The tree won. Once more.'],
  beaten: ['เขาถึงก่อน เอาใหม่', 'They got there first. Again.'],
  missed: ['ยังไม่อร่อย ลองอีกหม้อ', 'Not quite dinner yet. Another pot.'],
  edge: ['ตกขอบทาง ขึ้นไปใหม่', 'Over the edge. Up you get.'],
  speed: ['ความเร็วหลุดแล้ว', 'Lost the right speed.'],
};
/** the nearest point of a way [[E, N], ...]: { i: the piece it lies on, d: metres to it, E, N, yaw along it } */
export function onto(w, me) {
  let q = { i: 0, d: 1e9 };
  for (let i = 1; i < w.length; i++) {
    const [a, b] = [w[i - 1], w[i]],
      [e, n] = [b[0] - a[0], b[1] - a[1]],
      t = cl(((me.E - a[0]) * e + (me.N - a[1]) * n) / (e * e + n * n || 1)),
      [E, N] = [a[0] + e * t, a[1] + n * t],
      d = hypot(me.E - E, me.N - N);
    if (d < q.d) q = { i: i - 1, d, E, N, yaw: Math.atan2(e, n) };
  }
  return q;
}
/** The next bend of a way on foot, one after the other, if it is clearly longer than the straight line (stairs, round a railing); else null. m keeps that and how far one has come */
export function bends(w, me, m) {
  if (!w?.length) return null;
  m.k ??= 0;
  // near enough to a later piece of it: that far one has come, also by a short cut
  for (let i = m.k; i < w.length; i++) {
    if (hypot(w[i][0] - me.E, w[i][1] - me.N) < 0.9) m.k = i + 1;
    else if (i > m.k && onto([w[i - 1], w[i]], me).d < 0.8) m.k = i;
  }
  const next = w[m.k],
    end = w.at(-1);
  if (!next) return null;
  if (m.round === undefined) {
    let left = hypot(next[0] - me.E, next[1] - me.N);
    for (let i = m.k + 1; i < w.length; i++) left += hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
    m.round = left > 1.3 * hypot(end[0] - me.E, end[1] - me.N) + 2;
  }
  return m.round ? { E: next[0], N: next[1] } : null;
}
/** the same way with its bends round, a point every metre or so: a bridge or a raised path is not bent at its points */
export function round(w) {
  const out = [];
  for (let i = 0; i + 1 < w.length; i++) {
    const [a, b, c, d] = [w[i - 1] ?? w[i], w[i], w[i + 1], w[i + 2] ?? w[i + 1]],
      n = max(1, Math.round(hypot(c[0] - b[0], c[1] - b[1])));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); // prettier-ignore
    }
  }
  if (w.length) out.push(w.at(-1));
  return out;
}
const THE_WAY_IN = ['ทางเข้า', 'The way in'];
/** Where a story stands before its step i: { at: a place's id, ride: a name or null, hour, sky }, for whoever takes it up again in the middle */
export function sofar(steps, i, W) {
  const o = { at: null, ride: null, hour: undefined, sky: undefined };
  for (const s of steps.slice(0, i)) {
    const sc = s.spec ?? s.scene ?? {},
      by = arr(s.by)[0],
      at = s.do === 'ride' ? s.at : (s.path?.at(-1) ?? s.to ?? sc.at ?? s.from ?? s.at);
    if (s.do !== 'jump' && typeof at === 'string') o.at = at;
    if (s.do === 'ride') o.ride = s.kind;
    else if (s.do === 'off' || by === 'foot' || (sc.at && sc.you && W.at(sc.at).kind !== 'water')) o.ride = null;
    else if (by) o.ride = by;
    o.hour = s.arrive ?? s.hour ?? sc.hour ?? o.hour;
    o.sky = s.sky ?? sc.sky ?? o.sky;
  }
  // out of the boat: ashore, that is where one goes next
  if (!o.ride && o.at && W.at(o.at).kind === 'water') {
    const next = steps.slice(i).map((s) => s.to ?? s.spec?.at ?? s.at); // prettier-ignore
    o.at = next.find((p) => typeof p === 'string' && W.at(p).kind !== 'water') ?? o.at;
  }
  return o;
}
/** Where a story that was left at step i goes on: a question, or a scene that only goes on with other shots, needs the stage of the scene before it */
export function whence(steps, i) {
  const on = (s) => s.spec?.keep || s.do === 'choose';
  let k = i;
  while (k > 0 && steps[k] && (on(steps[k]) || ['jump', 'set'].includes(steps[k].do))) k--;
  return steps[i] && on(steps[i]) && ['scene', 'meet'].includes(steps[k].do) ? k : i;
}
export const blank = () => ({
  mission: null, // { id, name, line }
  goal: null, // ['ไทย', 'English']: the one thing to do now
  more: null, // a smaller line below it
  press: null, // what "use" does here, in two languages: the key's name, or the button on the glass, comes with it
  marks: [], // [{ E, N, h, r, kind: go | who | ride | find | gate | rival | photo, at: a place's id, name: words, or whose it is }]
  route: null, // { E, N, by }: draw the way there
  clock: null, // { left, of }: seconds
  meters: [], // [{ id, th, en, v: 0..1, bad }]
  line: null, // { who, th, en, t, of, n, on, side: 'scene' | 'radio' | 'talk' }
  ask: null, // { who, th, en, of: [{ th, en, i }] }
  beat: null, // { t, notes: [{ at, key, th, en, hit }], score, of }: cooking along
  title: null, // { th, en, sub, t, of }
  again: null, // { th, en, t, of, pass }: something went wrong; pass: may be skipped
  card: null, // the result: { name, baht, stamp, car, outfit, radio, items, time, best }
  wide: false, // a cutscene is on: bars above and below, other things out of the way
});

/** Lines one after another */
class Talk {
  constructor(lines, run, side = 'talk') {
    this.lines = lines.filter((l) => holds(l[3]?.if, run));
    this.run = run;
    this.n = 0;
    this.t = 0;
    this.side = side;
    this.said = -1;
  }
  get on() {
    return this.lines[this.n];
  }
  get long() {
    const l = this.on;
    return l ? (l[3]?.wait ?? readTime(l[1], l[2])) : 0;
  }
  next() {
    this.n++;
    this.t = 0;
  }
  step(dt) {
    if (!this.on) return true;
    if (this.said !== this.n) {
      const { W } = this.run,
        o = this.on[3] ?? {};
      this.said = this.n;
      if (o.sky) W.weather(o.sky, 5);
      if (o.cue) W.cue(o.cue);
      W.spoken?.(this.on, this.side, this.n);
    }
    this.t += dt;
    if (this.t > this.long + 0.18) this.next();
    return !this.on;
  }
  show() {
    const l = this.on;
    return l ? { who: l[0], th: l[1], en: l[2], t: this.t, of: this.long, n: this.n, on: l[3] ?? {}, side: this.side } : null;
  }
}

export class Run {
  constructor(mission, W, { book = null, from = null } = {}) {
    Object.assign(this, {
      mission,
      W,
      book,
      vars: {},
      along: new Set(),
      i: -1,
      tries: 0,
      fails: 0,
      t: 0,
      time: 0,
      over: null,
      m: {},
    });
    Object.assign(this, flatten(mission.steps));
    this.talk = null;
    this.movers = {};
    this.ready = false; // in company: this player has done the present step
    this.down = 0; // seconds since something went wrong
    this.friend = false; // somebody sits behind and sees the same story, see guest.js
    this.ui = blank();
    this.ui.mission = { id: mission.id, name: mission.name, line: mission.line };
    if (from) this.adopt(from);
    else this.enter(0);
  }
  get step_() {
    return this.steps[this.i];
  }

  // ---- from step to step ----
  enter(i, again = false) {
    for (; i < this.steps.length; i++) {
      const s = this.steps[i];
      if (s.do === 'jump') {
        if (!s.unless || !holds(s.unless, this)) i = this.where(s.to) - 1;
        continue;
      }
      if (s.if && !holds(s.if, this)) continue;
      if (s.do === 'set') Object.assign(this.vars, s.vars);
      else if (s.do === 'give') this.W.give(s.gifts, this.mission);
      else if (s.do === 'put') for (const k in s.who) this.W.actor(k, ...(Array.isArray(s.who[k]) ? s.who[k] : [s.who[k]]));
      else break;
    }
    this.i = i;
    if (!again) this.tries = 0;
    if (i >= this.steps.length) return this.finish();
    this.begin(this.steps[i], again);
  }
  where(name) {
    const i = this.names[name];
    if (i === undefined) throw new Error(`${this.mission.id}: no place called ${name}`);
    return i;
  }
  begin(s, again) {
    const { W, ui } = this;
    this.t = 0;
    this.ready = false;
    this.m = {};
    // people stay where the scene put them while the player answers and while the same scene goes on
    if (this.staged && s.do !== 'choose' && !(s.do === 'scene' && s.spec.keep)) this.unstage();
    Object.assign(ui, { goal: s.goal ?? null, more: null, marks: [], route: null, clock: null, meters: [], line: null, ask: null, beat: null, again: null, wide: false }); // prettier-ignore
    if (!again) {
      if (s.hour !== undefined && !['until', 'leap'].includes(s.do)) W.clock(s.hour, s.quick ?? 5);
      // the pictures of a scene begin with a cut: its sky is there in the first one, and not the rain of whatever was played before
      if (s.sky) W.weather(s.sky, s.slow ?? (s.do === 'scene' && !s.spec.keep ? 0 : 8));
      if (s.feast) W.feast?.(s.feast);
      if (s.music) W.cue(s.music, 'music');
      for (const w of arr(s.with)) if (!this.along.has(w)) (this.along.add(w), W.company(w, true));
      for (const w of arr(s.without)) if (this.along.delete(w)) W.company(w, false);
      this.back = { E: W.me.E, N: W.me.N, y: W.me.floor, up: W.me.up, yaw: W.me.yaw, ride: W.me.ride?.name ?? W.me.ride?.id ?? null, hour: W.hour, sky: W.sky }; // prettier-ignore
      this.first = this.back;
      this.mile = null;
    } else if (this.back.t) [this.t, this.m.d0] = [this.back.t, this.back.d0];
    this.talk = null;
    // what is said on the way: groups of lines, spread over the way or at their own share of it (at: 0..1)
    const T = s.talk;
    this.groups = !T || (again && this.tries > 1) ? [] : (Array.isArray(T[0]?.[0]) ? T : [T]).map((lines, k, all) => ({ lines, at: lines[0][3]?.at ?? k / all.length, done: false })); // prettier-ignore
    DO[s.do].start?.(this, s, this.m);
  }
  next(to) {
    const s = this.step_;
    this.W.done?.(this.mission.id, this.i);
    if (s?.after) Object.assign(this.vars, s.after);
    this.enter(to === undefined ? this.i + 1 : this.where(to));
  }
  stage(spec) {
    this.staged = true;
    // what is moored or parked there: [name, ride, place]
    for (const [name, ride, at] of spec.stands ?? []) (this.W.mover(name, null), this.W.vehicle(name, ride, at));
    this.W.scene(spec, this);
  }
  unstage() {
    if (this.staged) (this.W.scene(null, this), (this.out = true));
    this.staged = false;
  }
  finish() {
    if (this.over) return;
    this.over = 'done';
    for (const w of this.along) this.W.company(w, false);
    for (const k in this.movers) this.W.mover(k, null);
    for (const b of this.mates ?? []) this.W.mover(b.key, null);
    this.unstage();
    Object.assign(this.ui, blank(), { mission: this.ui.mission });
    const { gives = {}, name, items } = this.mission;
    this.ui.card = { name, ...gives, items: items ?? [], time: this.time };
  }
  /** Leaves the mission. It can be taken up again where it was */
  quit() {
    if (this.over) return;
    this.over = 'left';
    for (const w of this.along) this.W.company(w, false);
    for (const k in this.movers) this.W.mover(k, null);
    for (const b of this.mates ?? []) this.W.mover(b.key, null);
    this.unstage();
    Object.assign(this.ui, blank());
  }

  // ---- what the player says to it ----
  /** A picture has been taken with the camera of the interface */
  snapped() {
    const s = this.step_;
    if (s && !this.over) DO[s.do].snapped?.(this, s, this.m);
  }
  /** The next line at once */
  say() {
    this.talk?.next();
  }
  /** The whole scene */
  skip() {
    if (this.step_?.do === 'title') this.t = 99;
    else if (this.talk && this.step_ && ['scene', 'meet', 'say', 'choose'].includes(this.step_.do)) {
      // as if one had watched: the weather that would have come with a line is there, and no time is served out
      const sky = this.talk.lines.slice(this.talk.said + 1).findLast((l) => l[3]?.sky)?.[3].sky;
      if (sky) this.W.weather(sky, 1);
      this.talk.n = this.talk.lines.length;
      this.t = Math.max(this.t, (this.step_.spec?.least ?? 0) + 0.01);
    }
  }
  choose(k) {
    this.m.chosen = k;
  }
  /** After several tries one may go on regardless */
  pass() {
    if (this.ui.again?.pass) {
      const s = this.step_,
        end = s.to ?? s.path?.at(-1);
      this.down = 0;
      if (end) this.W.move(end, { ride: this.back.ride, leap: true });
      this.next(s.lost);
    }
  }
  fail(why) {
    const s = this.step_,
      w = s.oops?.[why] ?? (why === 'spill' ? LOST[s.carry] : null) ?? OOPS[why] ?? OOPS.time;
    this.tries++;
    this.fails++;
    this.down = 0.001;
    this.why = why;
    this.W.cue('oops');
    this.ui.again = { th: w[0], en: w[1], t: 0, of: 2.6, pass: this.tries >= 3 };
  }
  retry() {
    this.down = 0;
    this.unstage();
    // a long way with something fragile goes on from the last good place, not from the beginning; against the clock from the start
    const lost = this.why === 'spill' || this.why === 'broke';
    if (lost && this.mile) this.back = this.mile;
    else if (!lost && this.why !== 'edge' && this.back.t) this.back = this.first;
    // whoever began on foot beside the bicycle does not have to fetch it out of the ditch first
    const by = arr(this.step_?.by);
    this.W.move(this.back, {
      ride: this.back.ride ?? (by.length === 1 && by[0] !== 'foot' && !RIDES[by[0]].water && !RIDES[by[0]].air ? by[0] : null),
      again: true,
    });
    this.out = true; // on foot: with the goal before one's eyes, not behind one's back
    this.enter(this.i, true);
  }

  // ---- a frame ----
  step(dt) {
    if (this.over) return;
    const { W, ui } = this;
    this.time += dt;
    if (ui.title && this.step_.do !== 'title') {
      ui.title.t += dt;
      if (ui.title.t > ui.title.of) ui.title = null;
    }
    if (this.down) {
      this.down += dt;
      ui.again.t = this.down;
      if (this.down > ui.again.of) this.retry();
      return;
    }
    // the day turns to that of the feast behind closed eyes: the step begins when they open
    if (W.turning?.()) return;
    this.t += dt;
    const s = this.step_,
      m = this.m;
    // just climbed out: one comes back to where one then stood, not to the rail one was climbing over
    if (
      this.t < 1.6 &&
      !this.tries &&
      this.steps[this.i - 1]?.do === 'off' &&
      !W.me.ride &&
      (W.me.floor ?? 0) >= (this.back.y ?? 0) - 0.3
    )
      this.back = this.first = { ...this.back, E: W.me.E, N: W.me.N, y: W.me.floor, up: W.me.up, yaw: W.me.yaw };
    // whoever plays in the next scene stands there before one comes, and what is held up in it is made
    if ((this.ahead = (this.ahead ?? 0) - dt) < 0) ((this.ahead = 0.4), W.soon?.(this.coming(), s.do === 'meet'));
    ui.marks.length = ui.meters.length = 0;
    ui.goal = s.goal ?? null;
    ui.more = ui.press = null;
    const r = DO[s.do].step(this, s, m, dt);
    // out of a scene one looks where it goes on, or the goal lies behind one's back and one runs towards the camera
    if (this.out && !this.staged && (ui.marks.length || this.t > 0.5)) {
      this.out = false;
      if (ui.marks.length) this.W.faces?.(ui.marks[0]);
    }
    // the last steps on foot need no signpost: the mark stands there
    if (ui.route?.by === 'foot' && ui.marks.length && gap(W.me, ui.route) < 90 && !m.bend) ui.route = null;
    this.chatter(s, m, dt);
    if (this.steps[this.i] !== s || this.over) return;
    if (r) {
      if (r.fail) return this.fail(r.fail);
      this.ready = true;
      if (s.who === 'all' && W.crew?.some((c) => c.i === this.i && !c.ready)) {
        ui.more = ['รอเพื่อนก่อน', 'Waiting for the others'];
        return;
      }
      return this.next(r.to);
    }
    // what may go wrong in any step
    if (s.time) {
      const of = s.time * (s.carry ? 1.25 : 1) * (1 + 0.2 * min(this.tries, 4));
      ui.clock = { left: max(0, of - this.t), of };
      if (this.t > of) return s.late ? this.next(s.late) : this.fail('time');
    }
    if (s.whole !== undefined && (W.me.ride?.damage ?? 0) > (s.carry ? (1 + s.whole) / 2 : s.whole) + 0.15 * this.tries)
      return this.fail('broke');
    if (s.carry) {
      const load = (m.load ??= { v: 0 }),
        // at the wheel a bend at 50 costs nothing, a hard brake a cabbage or two, and only a crash or falling over the rest
        [limit, cost] = W.me.ride ? [5.5 + 0.4 * min(this.tries, 5), 0.03] : [3.1 + 0.4 * min(this.tries, 5), 0.085],
        felt = W.me.ride ? (W.me.g ?? 0) : W.me.v > 4.4 ? 5.4 : 0; // walking is safe, running is not (js/play/walk.js: 3.4 with a key held, 6.4 at a run)
      if (
        s.do === 'go' &&
        W.me.ride &&
        !s.lane &&
        W.me.v > 4 &&
        felt < 2 &&
        !W.me.bump &&
        load.v < 0.6 &&
        gap(W.me, this.mile ?? this.back) > 100
      )
        this.mile = {
          ...this.first,
          E: W.me.E,
          N: W.me.N,
          up: 0,
          yaw: W.me.yaw,
          ride: W.me.ride.name ?? this.first.ride,
          t: this.t,
          d0: m.d0,
        };
      // one knock counts once, however long one scrapes along the wall after it, and never costs all; a touch at a walk costs nothing
      const hit = W.me.bump ?? 0,
        fresh = max(0, hit - max(0.2, this.sore ?? 0));
      this.sore = max(hit, (this.sore ?? 0) - dt * 0.4);
      load.v = cl(load.v + max(0, felt - limit) * cost * dt + (fresh * 0.25) / (1 + 0.3 * min(this.tries, 5)));
      W.cargo?.(s.carry, load.v);
      ui.meters.push({ id: 'spill', ...(HARM[s.carry] ?? HARM.any), v: load.v, bad: true, what: s.carry });
      if (load.v >= 1) return this.fail('spill');
    }
    if (s.keep) {
      // a speed that has to be held, km/h. Who is too slow has twenty seconds: there are crossings and others on the road
      const [a, b] = s.keep,
        v = W.me.v * 3.6;
      m.off = this.t < 7 ? 0 : cl((m.off ?? 0) + (v > b ? dt / (4 + this.tries) : v < a ? dt / (20 + 5 * this.tries) : -dt / 3));
      ui.meters.push({
        id: 'speed',
        th: a ? `${a}–${b} กม./ชม.` : `ไม่เกิน ${b} กม./ชม.`,
        en: a ? `${a}–${b} km/h` : `Under ${b} km/h`,
        v: 1 - m.off,
        now: v,
        a,
        b,
      });
      if (m.off >= 1) return this.fail('speed');
    }
  }
  chatter(s, m, dt) {
    if (this.talk && !TALKERS.includes(s.do)) {
      if (this.talk.step(dt)) this.talk = null;
    } else if (!this.talk && this.groups?.length) {
      const g = this.groups.find((q) => !q.done);
      if (g && this.t > 1.2 && (m.p ?? 0) >= g.at - 0.001) {
        g.done = true;
        this.talk = new Talk(g.lines, this, 'radio');
      }
    }
    this.ui.line = this.talk?.show() ?? null;
  }

  /** The next scene or talk, if nothing is still to be decided before it and no more than two other steps are left: a step or null */
  coming() {
    for (let i = this.i + 1, n = 0; i < this.steps.length && n < 3; i++) {
      const s = this.steps[i];
      if (['scene', 'meet'].includes(s.do)) return s.if && !holds(s.if, this) ? null : s;
      if (s.if || s.do === 'choose' || s.do === 'leap' || s.do === 'train') return null;
      if (s.do === 'jump') {
        if (s.unless) return null;
        i = this.where(s.to) - 1;
        n++;
      } else if (!['set', 'give', 'put', 'title', 'say'].includes(s.do)) n++;
    }
    return null;
  }

  // ---- small helpers for the steps ----
  // name: words in both languages, or somebody's id when kind is 'who' or 'rival'. at: the place's id, for whoever wants to know
  mark(p, kind, r, at, h, name = null) {
    const g = WAY_IN[at],
      me = this.W.me;
    if (g) {
      const near = Math.hypot(g[0] - me.E, g[1] - me.N);
      if (near < 4) this.through = at;
      else if (near > 120 && this.through === at) this.through = null;
      if (this.through !== at)
        return void this.ui.marks.push({ E: g[0], N: g[1], h: 0, r: 5, kind, at, name: name ?? THE_WAY_IN });
    }
    const y = p.floor ? p.y : p.deck; // on a floor above the land
    this.ui.marks.push({ E: p.E, N: p.N, h: h ?? p.h ?? 0, y, r, kind, at, name });
  }
  /** Is everybody (or anybody) of the party there? */
  there(p, r, s) {
    const { me } = this.W,
      // a floor above or below this one is not there yet
      y = p.floor ? p.y : p.deck,
      // and as long as its place is still being built nobody knows how high it lies
      far = p.point ? this.t < 40 : y !== undefined && me.y !== undefined && abs(me.y - y) > 3.5,
      d = far ? 1e9 : gap(me, p);
    return d < r || (s.who !== 'all' && this.W.crew?.some((c) => gap(c, p) < r)) || false;
  }
  /** In the wrong vehicle, or in none: say so and point at the right one. -> true when all is well */
  aboard(s) {
    if (!s.by || fits(s.by, this.W.me.ride)) return true;
    const want = arr(s.by).find((b) => b !== 'foot'),
      at = this.W.vehicle?.where?.(want);
    if (!want) this.ui.goal = ['ลงเดิน', 'Go on foot'];
    else {
      const R = RIDES[want];
      this.ui.goal = [`กลับไปขึ้น${R.th}`, `Back to the ${R.en}`];
      this.ui.route = at ? { E: at.E, N: at.N, by: 'foot' } : null; // the line leads there too, not on to where one was riding
      if (at && (R.water || R.air || gap(at, this.W.me) < 600)) this.mark(at, 'ride', 3, null, undefined, [R.th, R.en]);
      else if (this.t > (this.m.sent === undefined ? 1.5 : this.m.sent + 12)) {
        // it is brought to you; on a way that no map knows onto the way itself, or it would lie in the ditch beside it
        this.m.sent = this.t;
        let to = null;
        if (s.lane) this.W.path([s.lane, s.to], null, (way) => { const q = onto(way, this.W.me); if (q.d < 6) to = { E: q.E, N: q.N, yaw: q.yaw, stays: true }; }); // prettier-ignore
        this.W.vehicle(want, want, to, !!to);
      }
    }
    return false;
  }
  way(names, by, f) {
    this.W.path(names, by, (pts) => f(new Path(pts)));
  }

  // ---- for keeping and for sharing ----
  /** Everything another player of the party needs, or a later visit: well under 200 bytes */
  share() {
    const v = {};
    for (const k in this.movers) v[k] = [Math.round(this.movers[k].s), +this.movers[k].v.toFixed(1)];
    return { id: this.mission.id, i: this.i, v: this.vars, a: [...this.along], t: Math.round(this.time), r: this.ready ? 1 : 0, ...(Object.keys(v).length ? { m: v } : {}) }; // prettier-ignore
  }
  adopt(o) {
    if (o.v) this.vars = { ...o.v };
    this.time = max(this.time, o.t ?? 0);
    if (o.i !== this.i) {
      // steps were left out: the hour and the weather they brought
      if (o.i > this.i + 1) {
        const { hour, sky } = sofar(this.steps, o.i, this.W);
        if (hour !== undefined) this.W.clock(hour, 0);
        if (sky) this.W.weather(sky, 1);
      }
      for (const w of o.a ?? []) if (!this.along.has(w)) (this.along.add(w), this.W.company(w, true));
      this.enter(o.i);
    }
    for (const k in o.m ?? {}) if (this.movers[k] && abs(this.movers[k].s - o.m[k][0]) > 25) this.movers[k].s = o.m[k][0];
  }
}

// ---- the steps ----
const reach = (s, me) => s.r ?? (me.ride ? (RIDES[me.ride.name]?.r ?? 14) : 4);
const farther = (m, d) => (m.d0 = max(m.d0 ?? 0, d));
export const DO = {
  go: {
    step(run, s, m, dt) {
      const { W, ui } = run,
        p = W.at(s.to),
        d = gap(W.me, p),
        r = reach(s, W.me);
      // until: the picture is cut on the way, when that share of it is behind and everything has been said
      m.p = (1 - d / (farther(m, d) || 1)) / (s.until ?? 1);
      if (!run.aboard(s)) return;
      if (s.bed) W.cargo?.(s.bed, 0); // what was loaded on the way, without a care for knocks
      if (s.until && m.p >= 1 && !run.talk && run.groups.every((g) => g.done)) return true;
      // lane: the place where a way begins that no map of the streets knows: a light goes ahead along it
      if (s.lane) {
        if (!m.lane) W.path([s.lane, s.to], null, (way) => (m.lane = way));
        const w = m.lane ?? [],
          q = onto(w, W.me);
        if (w[q.i + 2]) run.mark({ E: w[q.i + 2][0], N: w[q.i + 2][1] }, s.mark ?? 'go', 1.5, s.to);
        else run.mark(p, s.mark ?? 'go', r, s.to);
        // over the edge of it there is no way back up on wheels: one is set down again where one left it
        const inner = (q.i > 1 || W.at(s.lane).kind !== 'road') && q.i < w.length - 3;
        // a way that ends up there on its posts is held to its end
        const held = inner || (q.i > 1 && W.at(s.to).kind === 'path');
        if (m.lane) m.bent ??= round(m.lane);
        // beside a raised way one is off it as well, however near: what counts then is how low one is
        const high = W.me.y ?? 0,
          b = m.lane ? onto(m.bent, W.me) : q,
          // under it or beside its last metres as well, where it does not come down to the ground
          low = !!m.good && high < (W.floor?.(b.E, b.N) ?? m.high) - 0.5;
        if (q.d < 0.6 && held && !low) ((m.good = q), (m.high = high));
        W.rim?.(held && !low && W.me.ride ? b : null);
        m.over = (low && b.d < 12) || (inner && q.d > 1.35 && (m.good || q.d < 4)) ? (m.over ?? 0) + dt : 0;
        if (m.over > 0.7) {
          const { E, N, yaw } = m.good ?? q;
          run.back = { ...run.back, E, N, yaw, y: m.high ?? run.back.y, ride: W.me.ride?.name ?? run.back.ride, exact: true };
          return { fail: 'edge' };
        }
      } else run.mark(p, s.mark ?? 'go', r, s.to);
      // way: the place from which it is known, for paths the map of the streets does not have
      if (s.way && !m.way) W.path([s.way, s.to], null, (way) => (m.way = way));
      ui.route =
        s.lane || s.open // open: over open ground, where one sees the mark and no street leads
          ? null
          : { E: p.E, N: p.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water, line: m.way };
      if (s.hush) {
        // so slowly that nothing stirs, m/s
        m.wake = cl((m.wake ?? 0) + ((W.me.v - s.hush) / s.hush) * 0.25 * dt);
        ui.meters.push({ id: 'hush', th: 'เบา ๆ', en: 'Quietly', v: m.wake, bad: true });
        if (m.wake >= 1) return { fail: 'woke' };
      }
      return run.there(p, r, s) && (!s.stop || W.me.v < 1.2);
    },
  },
  ride: {
    start(run, s, m) {
      run.W.vehicle(s.as ?? s.kind, s.kind, s.at, !!s.way);
    },
    step(run, s, m) {
      const { W } = run,
        p = W.vehicle.where?.(s.as ?? s.kind) ?? W.at(s.at),
        d = gap(W.me, p);
      m.p = 1 - d / (farther(m, d) || 1);
      if (W.me.ride && fits(s.kind, W.me.ride)) return true;
      if (s.way && !m.way) W.path([s.way, s.at], null, (way) => (m.way = way)); // as in go
      const bend = (m.bend = W.me.ride ? null : bends(m.way, W.me, m)); // down the stairs, not over the railing
      run.mark(bend || p, bend ? 'go' : 'ride', bend ? 1.2 : 3, s.at, undefined, [RIDES[s.kind].th, RIDES[s.kind].en]);
      run.ui.route = { E: p.E, N: p.N, by: 'foot', line: m.way };
      run.ui.goal = s.goal ?? [`ขึ้น${RIDES[s.kind].th}`, `Get ${RIDES[s.kind].astride ? 'on' : 'into'} the ${RIDES[s.kind].en}`];
    },
  },
  off: {
    step(run, s) {
      run.ui.goal = s.goal ?? ['ลงจากรถ', RIDES[run.W.me.ride?.name ?? run.W.me.ride?.id]?.astride ? 'Get off' : 'Get out'];
      return !run.W.me.ride;
    },
  },
  fly: {
    start(run, s, m) {
      m.n = 0;
    },
    step(run, s, m) {
      const { W, ui } = run,
        G = s.gates ?? [];
      if (!run.aboard(s)) return W.me.fell ? { fail: 'fell' } : undefined;
      const p = W.at(s.to),
        g = G[m.n];
      // how far along the whole way, gate after gate
      if (G.length && (m.on !== m.n || m.near === undefined)) ((m.on = m.n), (m.near = gap(W.me, g ? W.at(g[0]) : p)));
      m.p = G.length
        ? (m.n + cl(1 - gap(W.me, g ? W.at(g[0]) : p) / (m.near || 1), 0, 0.99)) / (G.length + 1)
        : 1 - gap(W.me, p) / (farther(m, gap(W.me, p)) || 1);
      if (g) {
        const q = W.at(g[0]),
          h = g[1] ?? 40,
          r = (g[2] ?? 45) + 10 * run.tries;
        run.mark(q, 'gate', r, g[0], h);
        if (G[m.n + 1]) run.mark(W.at(G[m.n + 1][0]), 'gate', G[m.n + 1][2] ?? 45, G[m.n + 1][0], G[m.n + 1][1] ?? 40);
        if (W.me.auto) ui.goal = ['จับแฮนด์ไว้', 'Take the handlebars']; // nobody is holding it
        ui.more = [`อีก ${G.length - m.n}`, `${G.length - m.n} to go`];
        // a gate one has flown past counts as missed only when it was far off; being kind keeps the flow
        if (gap(W.me, q) < r && (s.free || abs(W.me.up - h) < r)) (m.n++, W.cue('gate'));
      }
      if (!s.strict || !g) {
        run.mark(p, 'go', s.r ?? 45, s.to, s.h);
        ui.route = null; // no streets up here: the lanterns show the way
        const low = s.h === undefined || W.me.up < s.h + 15;
        return !g && run.there(p, s.r ?? 45, s) && low && (!s.stop || W.me.v < 2);
      }
    },
  },
  leap: {
    start(run, s) {
      run.W.fade(1, 0.7);
      run.ui.title = s.title ? { th: s.title[0], en: s.title[1], sub: s.title[2], t: 0, of: 4.2 } : null;
    },
    step(run, s, m) {
      if (!m.gone && run.t > 0.9) {
        m.gone = true;
        // on open water nothing says which way is on: the bow does
        const p = run.W.at(s.to),
          n = run.steps[run.i + 1],
          to = p.kind === 'water' && (n?.to ?? n?.at),
          q = to && run.W.at(to);
        run.W.move(s.to, {
          ride: s.by === 'foot' ? null : (s.by ?? run.W.me.ride?.name ?? null),
          hour: s.hour,
          leap: true,
          ...(q && { yaw: Math.atan2(q.E - p.E, q.N - p.N) }),
        });
      }
      if (m.gone && run.t > 1.4 && (run.W.settled?.() ?? true)) {
        run.W.fade(0, 0.9);
        return true;
      }
    },
  },
  train: {
    step(run, s, m) {
      const { W } = run,
        p = W.at(s.from);
      if (!m.on) {
        run.mark(p, 'go', s.r ?? 25, s.from);
        run.ui.route = { E: p.E, N: p.N, by: 'foot' };
        run.ui.goal = s.goal ?? ['ไปรอที่ชานชาลา', 'Wait on the platform'];
        if (gap(W.me, p) > (s.r ?? 25) || W.me.ride) return;
        m.on = run.t;
        m.ride = W.train?.(s.from, s.to) ?? null;
      }
      m.p = m.ride ? (m.ride.p ?? 0) : cl((run.t - m.on) / 30);
      if (m.ride) return m.ride.there;
      // no trains yet: a few seconds of waiting, then the journey as a cut
      if (run.t - m.on < 3) return;
      if (!m.cut) ((m.cut = true), W.fade(1, 0.8));
      if (run.t - m.on > 4 && !m.gone) ((m.gone = true), W.move(s.to, { ride: null, hour: s.arrive, leap: true }));
      if (run.t - m.on > 5 && (W.settled?.() ?? true)) return (W.fade(0, 1), true);
    },
  },

  race: {
    start: (run, s, m) => pursue(run, s, m, 'race'),
    step(run, s, m, dt) {
      const { W, ui } = run,
        M = moved(run, s, m, dt);
      if (!M || !run.aboard(s)) return;
      const end = W.at(s.path.at(-1));
      // the places on the way, one after the other: a race counts along its way, so nobody is sent straight to the finish
      if (!m.gates) {
        let from = 0;
        m.gates = s.path.slice(1, -1).map((at) => ({ at, s: (from = m.road.along(W.at(at).E, W.at(at).N, from).s) }));
      }
      const was = m.gate,
        g = m.gates.find((q) => m.mine < q.s - 25),
        next = g ? W.at(g.at) : end;
      m.gate = g ? g.at + g.s : null;
      if (was !== undefined && was !== m.gate) W.cue('gate');
      run.mark(next, 'go', g ? 30 : reach(s, W.me), g?.at ?? s.path.at(-1));
      ui.route = { E: next.E, N: next.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water };
      const ahead = m.mine - M.s / m.share;
      ui.more =
        ahead > 0 ? [`นำอยู่ ${ahead | 0} ม.`, `${ahead | 0} m ahead`] : [`ตามอยู่ ${-ahead | 0} ม.`, `${-ahead | 0} m behind`];
      if (m.moors && ahead <= 0) ui.more = [ui.more[0] + ' เรือจอดรับคน', ui.more[1] + ', it has stopped'];
      m.p = m.mine / m.road.long;
      // a round course ends where it begins
      // (carried there in the dark after a lost race is not a finish)
      if (!m.tow && gap(W.me, end) < reach(s, W.me) && m.mine > m.road.long * 0.8) return ((run.vars.won = true), true);
      if (m.end_) {
        m.late = (m.late ?? 0) + dt; // a second or two of grace: photo finishes go to the player
        if (m.late <= 1.5) return;
        if (!s.lost) return { fail: 'beaten' };
        // the story goes on at the finish: whoever is far behind is not made to drive there alone
        if (!m.tow && gap(W.me, end) > 150) ((m.tow = run.t), W.fade(1, 0.6));
        if (m.tow) {
          if (!m.gone && run.t > m.tow + 0.8)
            ((m.gone = run.t), W.move(s.path.at(-1), { ride: W.me.ride?.name ?? null, leap: true }));
          if (!m.gone || run.t < m.gone + 0.6 || !(W.settled?.() ?? true)) return;
          W.fade(0, 0.9);
        }
        run.vars.won = false;
        return { to: s.lost };
      }
    },
  },
  chase: {
    start: (run, s, m) => pursue(run, s, m, 'flee', s.start ?? 45),
    step(run, s, m, dt) {
      const { W, ui } = run,
        M = moved(run, s, m, dt);
      if (!M || !run.aboard(s)) return;
      const d = hypot(M.out[0] - W.me.E, M.out[1] - W.me.N),
        near = s.near ?? 14;
      run.mark({ E: M.out[0], N: M.out[1], h: 2 }, 'rival', near, null, 2, s.whom);
      m.held = cl((m.held ?? 0) + (d < near ? dt / (s.hold ?? 2.5) : -dt / 4));
      ui.meters.push({ id: 'gap', th: 'ทันแล้ว', en: 'Alongside', v: m.held });
      ui.more = [`ห่าง ${d | 0} ม.`, `${d | 0} m away`];
      m.p = m.mine / M.path.long;
      if (m.held >= 1) return true;
      if (d > (s.lose ?? 420) || (m.end_ && !s.open && d > near * 3)) return s.lost ? { to: s.lost } : { fail: 'lost' };
      if (m.end_ && !s.open) return true; // the way ends, and they with it
    },
  },
  follow: {
    start: (run, s, m) => pursue(run, s, m, 'lead', s.start ?? 40),
    step(run, s, m, dt) {
      const { W, ui } = run,
        M = moved(run, s, m, dt);
      if (!M || !run.aboard(s)) return;
      const d = hypot(M.out[0] - W.me.E, M.out[1] - W.me.N);
      run.mark({ E: M.out[0], N: M.out[1], h: 2 }, 'who', 6, null, 2, s.whom);
      if (s.shy) {
        m.seen = cl((m.seen ?? 0) + (d < s.shy ? dt / 3 : -dt / 5));
        ui.meters.push({ id: 'seen', th: 'ใกล้ไป', en: 'Too close', v: m.seen, bad: true });
        if (m.seen >= 1) return { fail: 'seen' };
      }
      m.p = M.s / M.path.long;
      m.away = d > (s.lose ?? 260) ? (m.away ?? 0) + dt : 0;
      if (m.away > 5) return { fail: 'lost' };
      return m.end_ && d < max(30, (s.shy ?? 0) + 15);
    },
  },

  find: {
    start(run, s, m) {
      m.left = [...s.among];
      m.hit = s.is ?? s.among[(run.vars.luck ?? s.among.length - 1) % s.among.length]; // the right one is known to the story, not to the player
      m.need = s.all ? s.among.length : 1;
      m.got = 0;
      if (s.fills) run.W.fetched?.([]);
    },
    step(run, s, m) {
      const { W, ui } = run,
        r = s.r ?? (W.me.ride ? 16 : 3.5);
      let near = 1e9;
      if (s.fills && m.got) W.cargo?.(s.fills, (1 - m.got / m.need) / 0.55); // so much of it is drawn
      for (const n of m.left) {
        const p = W.at(n),
          d = gap(W.me, p);
        if (s.all || n === m.hit) near = min(near, d);
        if (!s.warm) run.mark(p, 'find', r, n);
        // where something is loaded one has to stop
        if (s.stop && d < r + 14) ui.goal = s.stop;
        const there = d < r && (!s.stop || W.me.v < 1.5) && (!s.by || run.aboard(s));
        // reached while they still speak at the last one: it counts, and has its turn when they are done
        if (there && run.talk && !s.all) m.due ??= n;
        if (m.due ? m.due === n && !run.talk : there) {
          m.due = null;
          m.left = m.left.filter((q) => q !== n);
          if (s.all) {
            W.cue('found');
            if (s.fills) W.fetched?.(s.among.filter((q) => !m.left.includes(q)));
            if (++m.got >= m.need) return true;
            const l = s.lines?.[n];
            if (l) run.talk = new Talk(l, run, 'talk');
          } else if (n === m.hit) return true;
          else {
            W.cue('nothing');
            const l = s.lines?.[n];
            if (l) run.talk = new Talk(l, run, 'talk');
          }
          break;
        }
      }
      if (s.all) ui.more = [`${m.got} / ${m.need}`, `${m.got} of ${m.need}`];
      if (s.warm) {
        const v = cl(exp(-near / s.warm));
        ui.meters.push({ id: 'warm', th: 'ใกล้แล้ว', en: 'Warmer', v });
        // after a minute or so nobody is left to wander for ever
        if (run.t > (s.patience ?? 75)) run.mark(W.at(s.all ? m.left[0] : m.hit), 'find', r, null);
      }
      m.p = s.all ? m.got / m.need : 1 - m.left.length / s.among.length;
    },
  },
  photo: {
    /** the camera of the interface has taken one: is it the picture that was wanted? */
    snapped(run, s, m) {
      const { W } = run;
      if (gap(W.me, W.at(s.from ?? s.of)) <= (s.r ?? (s.from ? 12 : 60)) && W.sees(W.at(s.of)) < 0.35) m.taken = true;
    },
    step(run, s, m) {
      const { W, ui } = run,
        o = W.at(s.of),
        from = W.at(s.from ?? s.of),
        d = gap(W.me, from),
        r = s.r ?? (s.from ? 12 : 60);
      m.p = 1 - d / (farther(m, d) || 1);
      if (d > r) {
        run.mark(from, 'photo', r, s.from ?? s.of);
        if (s.way && !m.way) W.path([s.way, s.from ?? s.of], null, (way) => (m.way = way)); // as in go
        ui.route = { E: from.E, N: from.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water, line: m.way };
        return;
      }
      const off = W.sees(o);
      ui.more = off < 0.35 ? ['ได้มุมแล้ว กดถ่าย', 'That’s the one. Take it.'] : ['หันกล้องหาให้เจอ', 'Turn until you see it'];
      run.mark(o, 'photo', 0, s.of);
      if (m.taken) return (W.cue('shutter'), true); // with the camera of the interface
      if (off < 0.35) ui.press = ['ถ่ายรูป', 'Take the picture'];
      if (!(W.shot || W.use)) return;
      if (off < 0.35) return (W.cue('shutter'), true);
      ui.more = ['ยังไม่เข้าเฟรม', 'Not in the picture yet'];
    },
  },
  sneak: {
    start(run, s, m) {
      m.wake = 0;
    },
    step(run, s, m, dt) {
      const { W, ui } = run,
        p = W.at(s.to);
      let ear = 0;
      for (const q of arr(s.past)) {
        const d = gap(W.me, W.at(q));
        ear = max(ear, cl(1.25 - d / (s.ear ?? 15)));
      }
      m.ear = ear;
      if (ear > 0.02 && (m.soft = (m.soft ?? 0) + dt) < 7)
        ui.more = ['ย่องอยู่ วิ่งได้ แต่ดัง', 'On tiptoe. Running is quicker, and louder.'];
      const loud = (W.me.v / (W.me.ride ? 2.2 : 1.45)) ** 2 - 0.55 + (W.horn ? 9 : 0) + (W.me.bump ?? 0) * 6;
      m.wake = cl(m.wake + ear * loud * dt * (0.42 - 0.08 * min(run.tries, 3)) - (ear < 0.05 ? dt * 0.12 : 0));
      m.p = 1 - gap(W.me, p) / (farther(m, gap(W.me, p)) || 1);
      run.mark(p, 'go', s.r ?? 4, s.to);
      ui.meters.push({ id: 'wake', th: 'ตื่น', en: 'Awake', v: m.wake, bad: true });
      if (m.wake >= 1) return { fail: 'woke' };
      return gap(W.me, p) < (s.r ?? 4);
    },
  },
  tune: {
    step(run, s, m) {
      const { W, ui } = run,
        p = W.at(s.at),
        d = gap(W.me, p),
        far = farther(m, d);
      m.p = 1 - d / (far || 1);
      if (!run.aboard(s)) return;
      // the aerial points where the bonnet points: turn, and the needle moves
      if (s.peaks) {
        // two summits that stand in line from one place only: they are marked, and slide together or apart as one goes
        const [a, b] = s.peaks.map(([E, N]) => Math.atan2(E - W.me.E, N - W.me.N)),
          off = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        for (const [E, N, y, th, en] of s.peaks) ui.marks.push({ E, N, y, h: 4, r: 1, kind: 'peak', at: null, name: [th, en] });
        ui.meters.push({ id: 'peaks', th: 'ซ้อนกัน', en: 'In line', v: cl(0.8 * exp(-off / 0.05) + 0.2 * m.p) });
        if (run.t > (s.patience ?? 150))
          ui.route = { E: p.E, N: p.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water };
        return d < reach(s, W.me);
      }
      const to = Math.atan2(p.E - W.me.E, p.N - W.me.N) - W.me.yaw,
        face = (1 + Math.cos(to)) / 2;
      ui.meters.push({ id: 'signal', th: 'สัญญาณ', en: 'Signal', v: cl((0.25 + 0.75 * m.p) * (0.35 + 0.65 * face)) });
      if (run.t > (s.patience ?? 150))
        ui.route = { E: p.E, N: p.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water };
      return d < reach(s, W.me);
    },
  },
  cook: {
    start(run, s, m) {
      m.beat = 60 / (s.bpm ?? 96);
      const lead = 4 * m.beat;
      // the same bars several times over, each a little faster
      const bars = Math.ceil(s.beats.at(-1)[0] + 1.01);
      m.notes = [];
      for (let k = 0, at = lead; k < (s.rounds ?? 1); at += bars * m.beat, m.beat *= 0.93, k++)
        for (const [b, key, th, en] of s.beats) m.notes.push({ at: at + b * m.beat, key, th, en, hit: null });
      m.long = m.notes.at(-1).at + 1.2;
      run.W.cue(s.tune ?? 'cook', { bpm: s.bpm ?? 96, beats: s.beats, rounds: s.rounds ?? 1 });
      // seen like a scene: people in their places, and the camera cuts with the beat
      if (s.scene) run.stage(s.scene);
    },
    step(run, s, m) {
      const { W, ui } = run,
        slack = 0.2 + 0.05 * run.tries,
        keys = ['left', 'up', 'right', 'use'].filter((k) => W[k]);
      for (const k of keys) {
        const n = m.notes.find((q) => q.hit === null && abs(q.at - run.t) < slack && (q.key === k || W.plain)); // plain: any key will do
        if (n) ((n.hit = 1 - abs(n.at - run.t) / slack / 2), W.cue('hit'));
      }
      for (const n of m.notes) if (n.hit === null && run.t > n.at + slack) ((n.hit = 0), W.cue('miss'));
      const score = m.notes.reduce((a, n) => a + (n.hit || 0), 0) / m.notes.length;
      if (s.scene) {
        const k = max(
            0,
            m.notes.findLastIndex((n) => n.at <= run.t + 0.06),
          ),
          [a, b] = [m.notes[k].at, m.notes[k + 1]?.at ?? m.long];
        W.beat?.(s, k, cl((run.t - a) / (b - a)), k !== m.k && run.t >= a - 0.06, run.t, m.notes);
        if (run.t >= a - 0.06) m.k = k;
      }
      ui.beat = { t: run.t, notes: m.notes, score, of: m.long, dish: s.dish };
      m.p = run.t / m.long;
      if (run.t < m.long) return;
      const got = m.notes.filter((n) => n.hit > 0).length / m.notes.length;
      run.vars.taste = got;
      return got >= (s.pass ?? 0.55) - 0.12 * run.tries ? true : { fail: 'missed' };
    },
  },
  until: {
    start(run, s, m) {
      const d = (((s.hour - run.W.hour) % 24) + 24) % 24;
      m.sec = d < 0.05 ? 0 : cl(d * 0.9, 2.5, 7);
      run.W.clock(s.hour, m.sec);
    },
    step: (run, s, m) => ((m.p = cl(run.t / (m.sec || 1))), run.t > m.sec + 0.3),
  },
  wait: {
    // something outside the mission has to come true: the player takes the handlebars, the rain stops
    step(run, s, m) {
      m.p = cl(run.t / 12);
      return holds(s.cond, run) || run.t > (s.most ?? 1e9);
    },
  },
  hold: {
    start(run, s) {
      if (s.herd) run.W.herd?.(s.herd);
    },
    step(run, s, m, dt) {
      const { W, ui } = run,
        ok = (!s.at || gap(W.me, W.at(s.at)) < (s.r ?? 5)) && (!s.still || W.me.v < 0.7) && (!s.key || W.held?.[s.key]);
      // once it is the right place and one is still, nothing stands in the picture
      if (s.at && !(ok && s.still)) run.mark(W.at(s.at), 'go', s.r ?? 5, s.at);
      if (ok && s.herd && !m.went) ((m.went = true), (run.staged = !!s.shots), W.herd?.go(s.shots));
      if (m.went && s.shots) ui.wide = true;
      m.held = cl((m.held ?? 0) + (ok ? dt / s.sec : -dt / (s.sec * 1.5)));
      m.p = m.held;
      if (s.bar) ui.meters.push({ id: 'hold', th: s.bar[0], en: s.bar[1], v: m.held });
      return m.held >= 1;
    },
  },

  say: {
    start(run, s) {
      run.talk = new Talk(s.lines, run, 'radio');
    },
    step(run, s, m, dt) {
      if (run.talk.step(dt)) return ((run.talk = null), true);
    },
  },
  meet: {
    start(run, s, m) {
      if (s.at) run.W.actor(s.who, s.at, { pose: s.pose, wait: true });
      // who is with them from the first moment, not only once they speak: { who: [right, ahead, turn, pose] } of the place
      for (const [id, [right, ahead, to = 0, pose]] of Object.entries(s.beside ?? {})) {
        const p = run.W.at(s.at),
          yaw = p.yaw ?? 0;
        run.W.actor(
          id,
          {
            ...p,
            E: p.E + cos(yaw) * right + sin(yaw) * ahead,
            N: p.N - sin(yaw) * right + cos(yaw) * ahead,
            yaw: yaw + (to * Math.PI) / 180,
          },
          { pose, wait: true },
        );
      }
    },
    step(run, s, m, dt) {
      const { W } = run;
      if (!m.met) {
        const p = W.where?.(s.who) ?? W.at(s.at),
          d = gap(W.me, p);
        m.p = 1 - d / (farther(m, d) || 1);
        run.mark(p, 'who', 3.2, s.at, undefined, s.who);
        if (d < 9 && !s.pose) W.turns?.(s.who); // who waits for us sees us come
        if (s.way && !m.way) W.path([s.way, s.at], null, (way) => (m.way = way)); // as in go
        run.ui.route = { E: p.E, N: p.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water, line: m.way };
        // one has arrived and nothing happens as long as one sits: said there, and not before
        if (W.me.ride && !s.sit && d < 16 && !RIDES[W.me.ride.name]?.water)
          run.ui.goal = ['จอดแล้วลงไปหา', RIDES[W.me.ride.name]?.astride ? 'Stop and get off' : 'Stop and get out'];
        // on foot and beside them; from the saddle a little further off, if the step allows it
        if (W.me.ride ? !(s.sit && d < 9 && W.me.v < 1.5) : !(d < (W.use ? 5 : 3.2) && (W.me.v < 2.6 || W.use))) return;
        m.met = true;
        run.ui.goal = null;
        run.groups = [];
        run.talk = new Talk(s.lines, run, 'scene');
        if (s.scene?.hour !== undefined) W.clock(s.scene.hour, 4);
        if (s.scene?.sky) W.weather(s.scene.sky, 6);
        run.stage({ who: s.who, at: null, cast: { [s.who]: null }, ...s.scene });
      }
      run.ui.goal = null;
      run.ui.marks.length = 0;
      run.ui.route = null;
      run.ui.wide = true;
      return run.talk.step(dt) ? ((run.talk = null), true) : undefined;
    },
  },
  scene: {
    start(run, s, m) {
      const { at, you, keep } = s.spec;
      // a cut to somewhere else: dark until the place stands
      m.dark = at && you && !keep && gap(run.W.me, run.W.at(at)) > 120 ? 0.3 : 0;
      run.talk = new Talk(s.lines, run, 'scene');
      run.stage(s.spec);
      // nor does anybody turn up out of nothing: a short dark until all of them stand there
      if (at && !keep && !(run.W.ready?.() ?? true)) m.dark ||= 0.15;
      if (m.dark) run.W.fade(1, 0);
      run.ui.wide = true;
    },
    step(run, s, m, dt) {
      run.ui.wide = true;
      if (m.dark) {
        if ((m.dark = max(0.01, m.dark - dt)) > 0.01 || !(run.W.settled?.() ?? true)) return;
        m.dark = 0;
        run.W.fade(0, 0.6);
      }
      if (run.talk.step(dt) && run.t > (s.spec.least ?? 0)) return ((run.talk = null), true);
    },
  },
  choose: {
    start(run, s, m) {
      m.of = s.of.map(([th, en, o = {}], i) => ({ th, en, o, i })).filter((c) => holds(c.o.if, run));
    },
    step(run, s, m) {
      const [who, th, en, on = {}] = s.ask;
      run.ui.goal = null;
      run.ui.wide = true;
      // the friend on the back seat answers this one (guest.js); after a while whoever drives may, too
      if (s.theirs && run.friend && run.t < 25 && m.chosen === undefined)
        return void (run.ui.more = ['เพื่อนข้างหลังกำลังตอบ', 'Your friend in the back is answering']);
      run.ui.ask = { who, th, en, on, of: m.of };
      const c = m.of.find((q) => q.i === m.chosen);
      if (!c) return ((m.chosen = undefined), undefined);
      run.ui.ask = null;
      if (c.o.set) Object.assign(run.vars, c.o.set);
      if (c.o.keep) Object.assign((run.book ?? { flags: {} }).flags, c.o.keep);
      if (c.o.give) run.W.give(c.o.give, run.mission);
      return { to: c.o.to };
    },
  },
  title: {
    start(run, s) {
      run.ui.title = { th: s.th, en: s.en, sub: s.sub, t: 0, of: 3.4 };
      run.W.cue('title');
    },
    step(run) {
      run.ui.title.t = run.t;
      if (run.t > 3.4) return ((run.ui.title = null), true);
    },
  },
};
// somebody sets out along a way
function pursue(run, s, m, mood, start = 0) {
  const key = s.rival ?? s.whom,
    kind = s.kind ?? 'blackpickup';
  m.key = key;
  run.W.vehicle(key, null); // it was lying there already
  run.W.mover(key, { kind, who: s.driver ?? key });
  // other: a rival with a way of its own, a boat beside the street; how far each has come counts by the share of the way
  let road = null;
  run.way(s.path, kind, (path) => (road = path));
  run.way(s.other ?? s.path, kind, (path) => {
    if (run.step_ !== s) return;
    road ??= path;
    m.road = road;
    m.share = path.long / road.long;
    const me = road.along(run.W.me.E, run.W.me.N);
    m.M = run.movers[key] = new Mover(
      path,
      s.pace ?? RIDES[kind].pace,
      mood,
      mood === 'race' ? me.s * m.share + (s.start ?? 12) : max(me.s, 0) + start,
    );
    m.mine = me.s;
  });
}
function moved(run, s, m, dt) {
  const { W } = run,
    M = m.M;
  if (!M) return null;
  m.mine = m.road.along(W.me.E, W.me.N, m.mine).s;
  // stops: [[share of its way, seconds, at most], ...]: there it puts in and takes people on; with a third number it lies there until one has caught up
  const stop = s.stops?.[(m.calls ??= 0)];
  m.moors = !!stop && M.s >= stop[0] * M.path.long;
  if (m.moors) {
    M.v *= Math.exp(-dt * 2.5);
    M.s += M.v * dt;
    M.path.pose(M.s, M.out);
    if ((m.lain = (m.lain ?? 0) + dt) > (M.s - m.mine * m.share > 20 ? (stop[2] ?? stop[1]) : stop[1])) ((m.lain = 0), m.calls++);
  } else if (run.t > (s.wait ?? 1.5)) {
    // waits: so many metres ahead it dawdles, for whoever stands at a red light
    const far = s.waits ? cl((M.s - m.mine * m.share - s.waits) / 60) : 0;
    m.end_ = M.step(dt, m.mine * m.share, (1 - 0.06 * min(run.tries, 4)) * (1 - 0.85 * far));
  } else M.path.pose(M.s, M.out);
  // the line lies in the middle of the road: they keep to their side of it
  const l = s.left ?? 0;
  M.out[0] -= cos(M.out[2]) * l;
  M.out[1] += sin(M.out[2]) * l;
  if (s.mates) fleet(run, s, m, dt);
  else W.pose(m.key, M.out[0], M.out[1], M.out[2], M.v);
  return M;
}
/** A whole fleet instead of one rival. mates: [[who, metres before or behind the one in front, to the left], ...]. They weave a little, and give way
 *  to whoever comes too near, for a boat has no brakes */
function fleet(run, s, m, dt) {
  const { W } = run,
    M = m.M,
    out = [0, 0, 0];
  if (!m.mates) {
    m.mates = [[s.driver, 0, s.left ?? 0], ...s.mates].map(([who, on, left], i) => ({
      key: i ? m.key + ' ' + i : m.key,
      who,
      on,
      left,
      push: 0,
      i,
      v: 0,
    }));
    for (const b of m.mates) if (b.i) W.mover(b.key, { kind: s.kind, who: b.who, n: b.i });
    run.mates = m.mates;
  }
  for (const b of m.mates) {
    const t = run.t + b.i * 9,
      at = max(0, min(M.path.long, M.s + b.on * (0.75 + 0.35 * sin(t * 0.11)))),
      off = cl(at / 110); // out of the mooring in a string, abreast where there is room
    M.path.pose(at, out);
    const [E, N, a] = out,
      side = b.left * off - 5 * (1 - off) + 1.6 * sin(t * 0.23),
      dE = W.me.E - E,
      dN = W.me.N - N,
      ahead = dE * sin(a) + dN * cos(a),
      left = dN * sin(a) - dE * cos(a) - side,
      near = (1 - cl((abs(ahead) - 9) / 14)) * max(0, 5.5 - abs(left - b.push));
    b.push += near * (left > b.push ? -1 : 1) * min(1, dt * 1.6) - b.push * min(1, dt * 0.08);
    const l = side + b.push,
      e = E - cos(a) * l,
      n = N + sin(a) * l;
    b.yaw = a + (b.E === undefined ? 0 : max(-0.22, min(0.22, -(l - b.l) / max(dt, 0.004) / 14)));
    b.v += (M.v - b.v) * min(1, dt * 2);
    Object.assign(b, { E: e, N: n, l });
    W.pose(b.key, e, n, b.yaw, b.v);
  }
}
/** the race is over: they shut the engines off and run on a little */
function coast(run, dt) {
  for (const b of run.mates) {
    if (b.E === undefined || b.v < 0.05) continue;
    b.v *= Math.exp(-dt * 0.45);
    b.E += sin(b.yaw) * b.v * dt;
    b.N += cos(b.yaw) * b.v * dt;
    run.W.pose(b.key, b.E, b.N, b.yaw, b.v);
  }
}
