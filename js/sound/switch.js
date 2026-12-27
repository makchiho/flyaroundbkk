// The Sound button. Browsers let a page sound only when somebody has touched it, and the strictest of them (Safari, above all on an iPhone)
// want the audio context made and woken inside that very touch, before anything is waited for. So press() does that first and builds the
// rest afterwards; nothing it waits for may hold it up for ever; and what went wrong once is tried afresh at the next press.
//   new Switch(desk, turned)   turned(on) is told whenever it changes; .press(yes, phone) -> is it on now?   .on .want .failed
const wait = (sec) => new Promise((r) => setTimeout(r, sec * 1000));
export class Switch {
  constructor(desk, turned) {
    Object.assign(this, { desk, turned, on: false, want: false, failed: false });
    // a telephone call, headphones pulled out, a page that comes back: the context may be asleep, and only a touch wakes it
    if (typeof document !== 'undefined')
      for (const what of ['pointerup', 'touchend', 'keydown', 'click'])
        document.addEventListener(what, () => this.on && this.asleep() && desk.touch(), { capture: true, passive: true });
  }
  asleep() {
    return !!this.desk.ctx && this.desk.ctx.state !== 'running' && !document.hidden;
  }
  async press(yes = !this.want, phone = false) {
    const { desk } = this;
    this.want = yes;
    if (yes) {
      try {
        const made = desk.open(phone); // up to its first wait this makes the context, inside the touch
        desk.touch();
        await made; // a hasty second press waits for the same building, and its wish counts
        // some never answer when they refuse: then the next touch, wherever it is, wakes it
        if (this.want) await Promise.race([desk.touch(), wait(1)]);
      } catch (e) {
        console.warn('sound', e);
        this.failed = true;
        this.want = false;
        if (this.on) this.turned((this.on = false));
        return false;
      }
      this.failed = false;
    }
    if (this.want !== this.on) this.turned((this.on = this.want));
    if (!this.on) setTimeout(() => !this.want && desk.ctx?.suspend()?.catch?.(() => {}), 900);
    return this.on;
  }
}
