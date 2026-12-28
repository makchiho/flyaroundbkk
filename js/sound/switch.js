// The Sound button. Browsers let a page sound only when somebody has touched it, and the strictest of them (Safari, above all on an iPhone)
// want the audio context made and woken inside that very touch, before anything is waited for. So press() does that first and builds the
// rest afterwards; nothing it waits for may hold it up for ever; and what went wrong once is tried afresh at the next press.
//   new Switch(desk, turned)   turned(on) is told whenever it changes; .press(yes, phone) -> is it on now?   .on .want .failed
// An iPhone takes the sound away for a call, an alarm, the locked screen, and does not always give it back: its context says "interrupted", or
// "running" while its clock stands still (bugs.webkit.org 263627, 273511, 276016). So once a second it is looked at. Whoever stands still is woken,
// at first often, then seldom; every touch tries, too; and when three touches in a row have not helped, the desk is built afresh inside the next.
// A phone that is told to be quiet gives everything back: context, worker and what was decoded.
const wait = (sec) => new Promise((r) => setTimeout(r, sec * 1000));
export class Switch {
  constructor(desk, turned) {
    Object.assign(this, { desk, turned, on: false, want: false, failed: false, phone: false });
    this.well();
    // a telephone call, headphones pulled out, a page that comes back: the context may be asleep, and only a touch wakes it
    if (typeof document !== 'undefined')
      for (const what of ['pointerup', 'touchend', 'keydown', 'click'])
        document.addEventListener(what, () => this.on && this.asleep() && this.touched(), { capture: true, passive: true });
    if (typeof document !== 'undefined') setInterval(() => this.look(), 1000).unref?.(); // unref: Node's, no test has to wait for it
  }
  well() {
    Object.assign(this, { stuck: 0, touches: 0, last: 0 });
  }
  asleep() {
    return !!this.desk.ctx && (this.desk.ctx.state !== 'running' || this.stuck > 0) && !document.hidden;
  }
  // once a second: does its clock go?
  look() {
    const { ctx } = this.desk;
    if (!this.on || !ctx || document.hidden) return void (this.seen = -1);
    const goes = ctx.state === 'running' && ctx.currentTime !== this.seen;
    this.seen = ctx.currentTime;
    if (goes) return this.well();
    const n = ++this.stuck;
    if (n < 3 || n === 5 || n % 10 === 0) this.desk.touch(n > 1);
  }
  touched() {
    const now = performance.now(),
      again = now - this.last < 500; // one touch comes as three events, and which of them counts for the browser is its own affair
    if (!again) ((this.last = now), this.touches++);
    // (while a call goes on nothing helps: then it is not built anew at every touch)
    if (this.touches < 4 || now - (this.renewed ?? -1e9) < 20000) return void this.desk.touch(this.touches > 1);
    this.renewed = now;
    this.desk.close();
    this.on = false;
    this.press(true, this.phone);
  }
  async press(yes = !this.want, phone = false) {
    const { desk } = this;
    this.want = yes;
    this.phone = phone;
    if (yes) {
      try {
        const made = desk.open(phone); // up to its first wait this makes the context, inside the touch
        desk.touch();
        await made; // a hasty second press waits for the same building, and its wish counts
        // some never answer when they refuse: then the next touch, wherever it is, wakes it
        if (this.want) await Promise.race([desk.touch(), wait(1)]);
      } catch (e) {
        if (!this.want) return false; // switched off again while it was being built
        console.warn('sound', e);
        this.failed = true;
        this.want = false;
        if (this.on) this.turned((this.on = false));
        return false;
      }
      this.failed = false;
    }
    if (this.want !== this.on) {
      this.well();
      this.seen = -1;
      this.turned((this.on = this.want));
    }
    if (!this.on) setTimeout(() => !this.want && (phone ? desk.close() : desk.ctx?.suspend()?.catch?.(() => {})), 900);
    return this.on;
  }
}
