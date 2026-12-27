// One story for two: the driver plays it by all the rules of engine.js, the friend on the back seat sees the same aim, words, scenes and card and
// has nothing to win or to break. Everything the friend's page has to know is one whole number of 32 bits that the driver's page says when it changes:
//   word(run) -> n     on the driver's side
//   new Guest(MISSIONS, W, n)  .hear(n)     on the friend's: the picture of it. It never ends a step, never fails, gives nothing and moves nobody
// A question with `theirs: true` is answered by the friend, if there is one: guest.answer(k) is told to whoever carries it over to the driver's run.choose(k).
//   bits 0-6 which story, counted from 1; 0: none     7-8 as it goes on | done | left | something went wrong
//   goes on:  9-14 the step   15-19 which of its lines, from 1; 0: none   20-27 what is left of the time, from 1, in 5 s   28-31 harm to the load, 0..15
//   done:     9-31 the time it took, in seconds       wrong:  9-14 the step   15-19 what (OOPS in engine.js)   20 a step may be passed over
import { flatten, readTime } from './steps.js';
import { OOPS, HARM, blank } from './engine.js';
import { RIDES } from './rides.js';
const WHY = Object.keys(OOPS),
  [ON, DONE, LEFT, WRONG] = [0, 1, 2, 3],
  cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  gap = (a, b) => Math.hypot(a.E - b.E, a.N - b.N);
/** all that is said in a step, in order: its own words, then the groups on the way */
const flat = (l) => (!l ? [] : !Array.isArray(l) ? Object.values(l).flatMap(flat) : Array.isArray(l[0]?.[0]) ? l.flat() : l);
export const linesOf = (s) => [...flat(s?.lines), ...flat(s?.talk)];
/** what a friend beside the driver has to know */
export function word(run, stories) {
  const no = stories.findIndex((m) => m.id === run?.mission.id) + 1;
  if (!no) return 0;
  const pack = (state, rest) => (no + state * 128 + rest * 512) >>> 0;
  if (run.over === 'done') return pack(DONE, cl(Math.floor(run.time), 0, 0x7fffff));
  if (run.over) return pack(LEFT, 0);
  const s = run.step_,
    at = run.i;
  if (run.down) return pack(WRONG, at + Math.max(0, WHY.indexOf(run.why)) * 64 + (run.ui.again?.pass ? 2048 : 0));
  const n = run.talk?.on ? linesOf(s).indexOf(run.talk.on) + 1 : 0,
    c = run.ui.clock,
    harm = run.ui.meters.find((m) => m.id === 'spill');
  return pack(ON, at + n * 64 + (c ? 1 + cl(Math.ceil(c.left / 5), 0, 254) : 0) * 2048 + (harm ? cl(Math.round(harm.v * 15), 0, 15) : 0) * 524288); // prettier-ignore
}
export function read(n) {
  const rest = Math.floor(n / 512),
    state = (n >>> 7) & 3,
    o = { no: (n & 127) - 1, state };
  if (state === DONE) return { ...o, time: rest };
  const clock = (rest >>> 11) & 255;
  return { ...o, i: rest & 63, n: (rest >>> 6) & 31, left: clock ? (clock - 1) * 5 : null, harm: (rest >>> 19) / 15 };
}
export class Guest {
  constructor(stories, W, n) {
    Object.assign(this, { stories, W, guest: true, i: -1, over: null, time: 0, t: 0, m: {}, vars: {}, along: new Set(), movers: {}, talk: null, said: 0, down: 0, left: null }); // prettier-ignore
    this.mission = stories[read(n).no];
    Object.assign(this, flatten(this.mission.steps));
    this.ui = blank();
    this.ui.mission = { id: this.mission.id, name: this.mission.name, line: this.mission.line };
    this.hear(n);
  }
  get step_() {
    return this.steps[this.i];
  }
  /** is this word about the story that is shown? */
  same(n) {
    return this.stories[read(n).no] === this.mission;
  }
  hear(n) {
    if (this.over || n === this.last || !this.same(n)) return;
    this.last = n;
    const o = read(n),
      { ui, W } = this;
    if (o.state === DONE) return this.finish(o.time);
    if (o.state === LEFT) return this.quit();
    if (o.i !== this.i) this.enter(o.i);
    if (o.state === WRONG) {
      const s = this.step_,
        w = s?.oops?.[WHY[o.n]] ?? OOPS[WHY[o.n]] ?? OOPS.time;
      if (!this.down) W.cue('oops');
      this.down = 0.001;
      ui.again = { th: w[0], en: w[1], t: 0, of: 2.6, pass: false };
      return;
    }
    this.down = 0;
    ui.again = null;
    this.harm = o.harm;
    // the clock runs on by itself between two words
    if (o.left === null) this.left = null;
    else if (this.left === null || Math.abs(this.left - o.left + 2.5) > 4) this.left = o.left;
    if (o.n !== this.said) this.speak(o.n);
  }
  enter(i) {
    const { W, ui } = this,
      was = this.i;
    if (this.staged) this.staged = void W.scene(null, this);
    // whoever came later, or whose line was slow, has missed the hour of a scene
    let late;
    for (let k = Math.max(was, 0); k < i; k++) {
      const q = this.steps[k];
      if (k > was || (q.do === 'meet' && !this.met)) late = q.scene?.hour ?? q.spec?.hour ?? q.hour ?? late;
    }
    if (late !== undefined) W.clock(late, 4);
    this.i = i;
    const s = this.step_;
    if (!s) return;
    Object.assign(this, { t: 0, m: {}, said: 0, talk: null, met: false, picked: null });
    Object.assign(ui, { goal: s.goal ?? null, more: null, marks: [], route: null, clock: null, meters: [], line: null, ask: null, again: null, wide: false }); // prettier-ignore
    // who was put there just before; what was put there earlier, too, for somebody who comes into the middle of it
    for (let k = was < 0 ? 0 : i - 1; k < i; k++)
      if (this.steps[k].do === 'put') for (const w in this.steps[k].who) W.actor(w, this.steps[k].who[w]);
    const { hour, sky, quick, slow } = { ...s.spec, ...s };
    if (hour !== undefined && s.do !== 'until') W.clock(hour, quick ?? 5);
    if (sky) W.weather(sky, slow ?? 8);
    if (s.music) W.cue(s.music, 'music');
    if (s.do === 'title') ui.title = { th: s.th, en: s.en, sub: s.sub, t: 0, of: 3.4 };
    if (s.do === 'leap' && s.title) ui.title = { th: s.title[0], en: s.title[1], sub: s.title[2], t: 0, of: 4.2 };
    if (s.do === 'meet' && s.at) W.actor(s.who, s.at, { pose: s.pose, wait: true });
    if (s.do === 'scene') this.stage(s.spec);
  }
  /** the same scene from the same camera; whoever sits in the back stays there */
  stage(spec) {
    this.staged = true;
    this.talk = { lines: linesOf(this.step_), n: 0 };
    this.W.scene({ ...spec, you: null }, this);
    this.ui.wide = true;
  }
  speak(n) {
    const s = this.step_,
      l = linesOf(s)[n - 1];
    this.said = n;
    if (!l) return void ((this.ui.line = null), (this.talk = null));
    if (s.do === 'meet' && !this.met) {
      this.met = true;
      if (s.scene?.hour !== undefined) this.W.clock(s.scene.hour, 4);
      if (s.scene?.sky) this.W.weather(s.scene.sky, 6);
      this.stage({ who: s.who, at: null, cast: { [s.who]: null }, ...s.scene });
    }
    const side = s.do === 'scene' || s.do === 'meet' ? 'scene' : 'radio';
    if (l[3]?.sky) this.W.weather(l[3].sky, 5);
    if (l[3]?.cue) this.W.cue(l[3].cue);
    this.talk = { lines: linesOf(s), n: n - 1 };
    this.ui.line = {
      who: l[0],
      th: l[1],
      en: l[2],
      t: 0,
      of: l[3]?.wait ?? readTime(l[1], l[2]),
      n: n - 1,
      on: l[3] ?? {},
      side,
    };
    this.W.spoken?.(l, side, n - 1);
  }
  step(dt) {
    if (this.over) return;
    const { ui, W } = this,
      s = this.step_;
    this.t += dt;
    if (!s) return;
    if (ui.title && (ui.title.t += dt) > ui.title.of) ui.title = null;
    if (this.down) return void (ui.again.t = Math.min((this.down += dt), ui.again.of));
    if (ui.line) {
      ui.line.t += dt;
      // the last word has been said, and the next has not come: a line does not stay for ever
      if (ui.line.t > ui.line.of + 6) ui.line = null;
    }
    ui.marks.length = ui.meters.length = 0;
    ui.goal = ui.wide ? null : (s.goal ?? null);
    ui.more = null;
    ui.clock =
      this.left === null ? null : { left: (this.left = Math.max(0, this.left - dt)), of: Math.max(s.time ?? 0, this.left) };
    if (s.carry) ui.meters.push({ id: 'spill', ...(HARM[s.carry] ?? HARM.any), v: this.harm ?? 0, bad: true, what: s.carry });
    if (s.do === 'choose') this.ask(s);
    if (ui.wide) return;
    const to = s.to ?? s.path?.at?.(-1) ?? s.at,
      p =
        typeof to === 'string' && !['leap', 'say', 'title'].includes(s.do)
          ? (s.do === 'ride' && W.vehicle?.where?.(s.as ?? s.kind)) || W.at(to)
          : null;
    if (!p) return;
    ui.marks.push({ E: p.E, N: p.N, h: p.h ?? 0, r: s.r ?? 6, kind: s.do === 'meet' ? 'who' : s.do === 'ride' ? 'ride' : 'go', at: to, name: s.do === 'meet' ? s.who : s.do === 'ride' ? [RIDES[s.kind].th, RIDES[s.kind].en] : null }); // prettier-ignore
    if (gap(W.me, p) > 90) ui.route = { E: p.E, N: p.N, by: W.me.ride?.name ?? 'foot', wet: !!RIDES[W.me.ride?.name]?.water };
    else ui.route = null;
  }
  ask(s) {
    const [who, th, en, on = {}] = s.ask,
      { ui } = this;
    if (s.theirs && this.picked === null) {
      ui.wide = true;
      ui.ask = { who, th, en, on, of: s.of.map(([a, b, o = {}], i) => ({ th: a, en: b, o, i })) };
    } else {
      ui.ask = null;
      ui.wide = false;
      if (!s.theirs) ui.more = ['คนขับกำลังตอบ', 'The driver is answering'];
    }
  }
  /** what the friend picks; index.js hands it on */
  choose(k) {
    if (!this.step_?.theirs || this.picked !== null) return;
    this.picked = k;
    this.answered?.(k, this.i);
  }
  // it is not theirs to hurry
  say() {}
  skip() {}
  pass() {}
  finish(time) {
    this.close('done');
    const { name, items } = this.mission;
    this.time = time;
    this.ui.card = { name, items: items ?? [], time, friend: true };
  }
  quit() {
    if (!this.over) this.close('left');
  }
  close(how) {
    this.over = how;
    if (this.staged) this.W.scene(null, this);
    this.staged = false;
    Object.assign(this.ui, blank(), { mission: this.ui.mission });
  }
}
