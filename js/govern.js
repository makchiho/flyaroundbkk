// Keeps the picture smooth: watches how long frames take and moves up and down a ladder of settings, 0 being the best.
// Down as soon as a second of frames is clearly too slow, two or three rungs when it is bad. Up only after a long quiet stretch, one
// rung at a time; a rung that turns out too slow is left alone for longer after every failure, so it never swings to and fro.
const SLOW = 1000 / 55,
  HALF = 1000 / 28, // thirty pictures a second, for machines that cannot do sixty at any setting
  WINDOW = 1000, // milliseconds of frames looked at together
  STALL = 180; // longer than this is a hitch (loading, another program, a hidden tab), not the pace of the machine
export class Governor {
  // rungs: how many there are. start: where to begin. apply(rung): puts it into effect. eager: begins low on purpose (phones, while they load)
  // and climbs quickly until a rung turns out too slow for the first time
  // hold: the lowest rung sixty pictures a second are worth; those below it are only for who cannot do thirty there
  constructor({ rungs, start = 0, apply, eager = false, hold = rungs - 1 }) {
    this.eager = this.keen = eager;
    this.first = start;
    this.fixed = null; // the rung a visitor has picked: nothing is judged then
    this.hold = hold;
    this.rungs = rungs;
    this.level = start;
    this.apply = apply;
    this.ms = new Float32Array(400);
    this.sorted = new Float32Array(400);
    this.fails = new Uint8Array(rungs); // how often a rung was tried and found too slow
    this.until = new Float64Array(rungs); // not again before this time
    this.goal = SLOW;
    this.now = 0;
    this.pause(600);
    this.quiet = 0;
    this.last = 0; // pace of the last window
    this.floor = 0; // seconds on the lowest rung, and still too slow
    this.again = this.eased = 0; // when sixty is tried once more, and how often that has failed
    this.hitches = this.late = 0;
    this.tried = -1; // the rung being tried on the way up
    this.fall = null; // { from, pace }: where the way down began
    this.held = false;
    this.owed = null; // where it wants to go as soon as it may
  }
  // forget the frames so far and look away for a while
  pause(ms) {
    this.n = 0;
    this.sum = 0;
    this.blind = ms;
  }
  go(level) {
    level = Math.max(0, Math.min(this.rungs - 1, level));
    // another rung is another size of every picture: a stand-still, and not while somebody speaks in a scene
    if (this.held) {
      this.owed = level;
      return this.pause(700);
    }
    this.level = level;
    this.apply(this.level);
    this.quiet = 0;
    this.late = 0;
    this.pause(700);
  }
  /** a scene is on: the rung stays until a cut (cut: this is one), and is not raised at all before the scene is over */
  still(on, cut = false) {
    const owed = this.owed;
    this.held = false;
    if (owed !== null && owed !== this.level && (!on || (cut && owed > this.level))) this.go(owed);
    if (!on || cut) this.owed = null;
    this.held = on;
  }
  // a rung picked by the visitor stays, however slow it is. null: up to this again, which begins afresh
  fix(rung) {
    this.fixed = rung;
    if (rung !== null) return this.go(rung);
    this.eager = this.keen;
    this.until.fill(0);
    this.fails.fill(0);
    this.goal = SLOW;
    this.eased = this.floor = 0;
    this.fall = null;
    this.tried = -1;
    this.go(Math.min(this.level, this.first));
  }
  // one frame took ms
  frame(ms) {
    if (this.fixed !== null) {
      // begun lower to load, or gone lower to change places: there as soon as things are calm
      if (this.level !== this.fixed && (this.blind -= ms) <= 0) this.go(this.fixed);
      return;
    }
    if (ms > STALL) {
      // the odd hitch counts for nothing; a machine that does nothing but hitch is told by several in a row
      if (++this.hitches < 6) return this.pause(200);
    } else this.hitches = 0;
    this.now += ms;
    if (this.blind > 0) {
      this.blind -= ms;
      return;
    }
    if (this.n < 400) this.ms[this.n++] = ms;
    this.sum += ms;
    if (this.sum < WINDOW || this.n < 8) return;
    // the middle eighty in a hundred: a mean, because a display that waits for its beat gives only whole beats
    const s = this.sorted.subarray(0, this.n);
    s.set(this.ms.subarray(0, this.n));
    s.sort();
    const a = Math.floor(this.n * 0.1),
      b = Math.ceil(this.n * 0.9);
    let t = 0;
    for (let i = a; i < b; i++) t += s[i];
    // one frame in ten that misses its beat hardly moves that mean, and is seen as a judder all the same
    let skips = 0;
    for (let i = this.n - 1; i >= 0 && s[i] > this.goal * 1.5; i--) skips++;
    this.judge(Math.max(t / (b - a), skips > this.n * 0.1 ? this.goal * 1.01 : 0), s[b - 1] - s[a]);
    this.n = 0;
    this.sum = 0;
  }
  judge(pace, spread) {
    this.last = pace;
    if (this.eased && this.goal === HALF && this.now > this.again) this.goal = SLOW; // it may have cooled down, or stand somewhere easier
    if (pace > this.goal) {
      this.quiet = 0;
      // a little too slow has to be so twice
      if (pace < this.goal * 1.2 && !this.late) return (this.late = 1);
      if (this.tried === this.level) {
        this.eager = false;
        this.fails[this.level]++;
        this.until[this.level] = this.now + 15000 * 4 ** this.fails[this.level];
        this.tried = -1;
        return this.go(this.level + 1);
      }
      this.fall ??= { from: this.level, pace };
      // three rungs lower and nothing gained: the display itself is held at this pace, as phones do to save power. Back up, content
      if (this.level - this.fall.from >= 3 && pace > this.fall.pace * 0.96 && spread < 3 && pace < 45) {
        this.goal = pace * 1.12;
        const back = this.fall.from;
        this.fall = null;
        return this.go(back);
      }
      // the lowest rung does not bring sixty either: then an even thirty, as sharp as that allows, instead of the dimmest picture for nothing
      const last = this.goal < HALF ? this.hold : this.rungs - 1;
      if (this.level >= last && this.goal < HALF && ++this.floor >= 3) {
        this.floor = 0;
        this.goal = HALF;
        this.again = this.now + 90000 * 3 ** Math.min(this.eased++, 3);
        this.until.fill(0);
        this.fails.fill(0);
        this.fall = null;
        return;
      }
      if (this.level < last) this.go(Math.min(last, this.level + (pace > this.goal * 2.2 ? 3 : pace > this.goal * 1.5 ? 2 : 1)));
      return;
    }
    this.late = this.floor = 0;
    this.fall = null;
    this.quiet += WINDOW;
    if (this.tried === this.level && this.quiet >= 6000) {
      this.tried = -1; // the new rung holds
      this.fails[this.level] = 0;
    }
    const up = Math.max(this.level - (this.eager ? 2 : 1), Math.min(0, this.level - 1));
    // with a fast display the time left over can be seen; with a common one it has to be tried
    if (
      up >= 0 &&
      this.quiet >= (this.eager ? 1000 : pace < 12.5 || this.goal === HALF ? 3000 : 9000) &&
      this.now > this.until[up]
    ) {
      this.tried = up;
      this.go(up);
    }
  }
}
