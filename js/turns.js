// Helpers off the page that take turns on phones. Each brings its own set of land tiles, tables and garbage, a hundred megabytes and more, and
// after a jump all of them used to work at once: that was the highest moment of a journey. With turns only one of these works, and whoever has
// finished is let go before the next begins. helper(name, rank, make) stands in for the worker itself: it takes postMessage and terminate and
// gives onmessage and onerror, and onlost if it was let go with questions unanswered: whoever still wants them asks again. Only for a worker that answers every message exactly once and remembers nothing the page counts on.
export const turns = {
  on: false, // js/engine.js: on phones and tablets
  first: () => false, // is something at work that comes before all of them? The squares and the land round the feet
  patience: 9000, // but not for longer than this, ms
  hold: 5000, // so long one may keep its turn while others wait
  pause: 500, // it asks for more within this time, or its turn is over
  lost: 30000, // no answer for so long: there will be none, and the turn must not hang on it
  rest: 12000, // nobody waits: kept so long for the next question
};
const staff = [];
let at = null, // whose turn it is
  since = 0,
  quiet = 0, // when it last gave an answer
  held = 0, // since when something else has come first
  clock = 0;
const now = () => performance.now();
export const stat = { turns: 0, waited: 0 };
class Helper {
  constructor(name, rank, make) {
    Object.assign(this, { name, rank, make, w: null, line: [], owed: 0, asked: 0, onmessage: null, onerror: null, onlost: null });
    staff.push(this);
  }
  postMessage(m, give = []) {
    if (!turns.on) return this.send(m, give);
    if (at === this && !(this.over && others(this))) return this.send(m, give);
    if (!this.line.length) this.asked = now();
    this.line.push([m, give]);
    look();
  }
  send(m, give) {
    if (!this.w) {
      this.w = this.make();
      this.w.onmessage = (e) => {
        this.owed--;
        quiet = now();
        this.onmessage?.(e);
      };
      this.w.onerror = (e) => this.onerror?.(e); // what else it was asked may still be answered
    }
    if (!this.owed++) quiet = now();
    this.w.postMessage(m, give);
  }
  /** what it holds goes; the next question wakes a fresh one */
  rest() {
    this.w?.terminate();
    this.w = null;
    this.owed = 0;
  }
  terminate() {
    this.rest();
    this.line = [];
    if (at === this) at = null;
    if (staff.includes(this)) staff.splice(staff.indexOf(this), 1);
  }
}
const others = (h) => staff.some((q) => q !== h && q.line.length);
function look() {
  if (!clock) clock = setInterval(step, 100);
  step();
}
function step() {
  const t = now();
  if (at) {
    const wanted = others(at);
    at.over = wanted && t - since > turns.hold; // it finishes what it has begun and is given nothing new
    if (at.owed ? t - quiet < turns.lost : t - quiet < (wanted ? (at.over ? 0 : turns.pause) : turns.rest)) return;
    const was = at,
      lost = at.owed;
    at.over = false;
    at.rest();
    at = null;
    if (lost) was.onlost?.(lost);
  }
  const next = staff.filter((q) => q.line.length).sort((a, b) => a.rank - b.rank || a.asked - b.asked)[0];
  if (!next) {
    clearInterval(clock);
    clock = held = 0;
    return;
  }
  if (turns.first() && t - (held ||= t) < turns.patience) return;
  held = 0;
  // whoever has waited long comes before a better rank, or the last one would never have a turn
  const old = staff.filter((q) => q.line.length && t - q.asked > 15000).sort((a, b) => a.asked - b.asked)[0];
  at = old || next;
  since = quiet = t;
  stat.turns++;
  stat.waited = Math.max(stat.waited, t - at.asked);
  const all = at.line;
  at.line = [];
  for (const [m, give] of all) at.send(m, give);
}
export const helper = (name, rank, make) => new Helper(name, rank, make);
