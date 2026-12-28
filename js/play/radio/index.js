// The receiver: in a car, in the hand, at a stall. The music comes from the worker half a second at a time (station.js) and is laid end to
// end here; the clock decides what is on, so that two friends in one car hear the same song. Between the stations there is the noise of a
// turning knob, and behind the mountains they come in worse.
//
//   on(where, { x, y, z })   where: 'car' (default), 'phone', 'stall' (a place in the world); off()
//   next(1 | -1), tune(i)    turn the knob; i: number in `list`, or an id;   volume(0..1);   playing;   where
//   now()                    { station, th, at, title, titleTh, by, byTh, talk } or null
//   list, station            [{ id, th, name, kind, at, home, gift }] what the dial has now, and which of them is chosen
//   given(ids)               the stations that stories have given (book.s.radio): only then they stand on the dial. true if one is new
//   strong                   0..1 how well it comes in here
import { clock } from '../online/clock.js';
import { list, dial } from './list.js';
const { max, min, random } = Math;
const AHEAD = 4; // seconds that lie ready
const all = new Set(); // every receiver there is; a piece knows by its number for whom it is
let runs = 0;
export class Radio {
  constructor(desk, alive) {
    Object.assign(this, {
      desk,
      alive,
      list: dial(),
      station: 1, // in this.list
      playing: false,
      where: 'car',
      loud: 0.7,
      strong: 1,
      run: 0,
      song: null,
      next1: 0,
      relief: 0,
      region: 'central',
      roof: false,
      held: false, // something else has the word for a moment
      beside: false, // it may play while others do: the radios of a street of bars
      shift: 0, // seconds: a tape of the same music that began at another time
      rise: 0, // seconds in which it comes up
    });
    all.add(this);
  }
  on(where = 'car', at) {
    this.where = where;
    this.spot = at;
    this.playing = true;
    if (this.chain) this.drop();
    this.wake();
    return this;
  }
  off(sec = 0.25) {
    if (!this.playing) return;
    this.playing = false;
    this.silence(sec);
    this.desk.worker?.postMessage({ radio: { station: -1, run: this.run } });
    this.song = null;
  }
  given(ids = []) {
    const now = dial(ids),
      first = !this.book; // what is written in the book from last time is no news
    this.book = true;
    if (now.length === this.list.length && now.every((s, i) => s === this.list[i])) return false;
    const was = this.list[this.station],
      fresh = now.filter((s) => !this.list.includes(s));
    this.list = now;
    // one goes on hearing what one heard; a set that is off opens on the gift, if it has just been given
    const heir = now.find((s) => s.instead === was.id),
      to = !this.playing && !first && fresh.length ? fresh[fresh.length - 1] : now.includes(was) ? was : heir;
    this.station = Math.max(0, now.indexOf(to));
    if (heir && this.playing && !now.includes(was)) this.wake();
    return fresh.length > 0;
  }
  next(d = 1) {
    this.tune(this.station + (d < 0 ? -1 : 1));
  }
  tune(i) {
    const asked = typeof i === 'string';
    if (asked) i = this.list.findIndex((s) => s.id === i);
    if (i < 0 && asked) return;
    const n = this.list.length;
    this.station = ((i % n) + n) % n;
    if (!this.playing || this.held || !this.ready()) return;
    this.hiss(0.9);
    this.begin(0.75);
  }
  volume(v) {
    this.loud = max(0, min(1, v));
    if (this.chain) this.desk.glide(this.chain.out.gain, this.level(), 0.08);
  }
  now() {
    if (!this.playing) return null;
    const s = this.list[this.station];
    return {
      station: s.name,
      th: s.th,
      at: s.at,
      kind: s.kind,
      title: this.song?.title ?? '',
      titleTh: this.song?.th ?? '',
      by: this.song?.by ?? '',
      byTh: this.song?.byTh ?? '',
      talk: !!this.song?.talk,
    };
  }
  ready() {
    const { ctx, worker } = this.desk;
    // the desk was taken down and built afresh: a receiver of the old one is no good any more
    if (this.chain && this.chain.out.context !== ctx) {
      Object.assign(this, { chain: null, end: 0 });
      if (this.once) this.once.till = 0;
    }
    return this.alive() && ctx && worker;
  }
  level = () => this.loud * { car: 0.62, phone: 0.4, stall: 1 }[this.where];
  // after a pause of the page, or when the sound is switched on: to where the clock is
  wake() {
    if (!this.playing || this.held || !this.ready()) return;
    this.begin(0.6);
  }
  // the way from the station to the ear: what a small speaker leaves of it
  build() {
    if (this.chain) return this.chain;
    const { desk } = this,
      { ctx } = desk,
      make = (f) => (typeof f === 'string' ? ctx[f]() : f),
      biquad = (type, f, q, g = 0) => {
        const b = ctx.createBiquadFilter();
        b.type = type;
        b.frequency.value = min(f, ctx.sampleRate / 2);
        b.Q.value = q;
        b.gain.value = g;
        return b;
      },
      input = make('createGain'),
      far = biquad('lowpass', 16000, 0.5), // closes when it comes in badly
      box =
        this.where === 'car'
          ? [biquad('highpass', 55, 0.7), biquad('peaking', 180, 0.9, 2), biquad('highshelf', 6500, 0.7, -4)]
          : this.where === 'phone'
            ? [biquad('highpass', 420, 0.7), biquad('peaking', 1800, 0.8, 4), biquad('lowpass', 7500, 0.7)]
            : [biquad('highpass', 220, 0.7), biquad('peaking', 1200, 0.8, 4), biquad('lowpass', 5200, 0.7)],
      out = make('createGain'),
      noise = make('createGain');
    noise.gain.value = 0;
    out.gain.value = this.rise ? 0 : this.level();
    [input, far, ...box, out].reduce((a, b) => (a.connect(b), b));
    noise.connect(box[0]);
    let placed = null;
    if (this.where === 'stall') placed = new desk.Place(out, { ref: 2.2, ...this.spot, bus: 'music', reach: 90 });
    else out.connect(desk.bus.music);
    // the noise between the stations, always there, mostly unheard
    const n = ctx.createBuffer(1, ctx.sampleRate * 1.4, ctx.sampleRate),
      d = n.getChannelData(0);
    let a = 0;
    for (let i = 0; i < d.length; i++) d[i] = a = a * 0.55 + (random() * 2 - 1) * 0.45;
    const src = ctx.createBufferSource();
    src.buffer = n;
    src.loop = true;
    src.connect(noise);
    src.start();
    return (this.chain = { input, far, box, out, noise, src, placed, queue: [] });
  }
  // take the receiver apart, within so many seconds
  drop(sec = 0.15) {
    const c = this.chain;
    if (!c) return;
    this.chain = null;
    this.desk.glide(c.out.gain, 0, sec / 3);
    setTimeout(
      () => {
        c.queue.forEach((s) => s.stop());
        c.src?.stop();
        c.placed?.stop();
        c.out.disconnect();
      },
      sec * 1000 + 150,
    );
  }
  silence(sec) {
    const c = this.chain;
    if (!c) return;
    this.desk.glide(c.out.gain, 0, sec / 3);
    setTimeout(() => !this.playing && this.drop(), sec * 1000 + 100);
  }
  // hear a station from `wait` seconds from now on; the worker needs that long to find the place in the song
  begin(wait) {
    const c = this.build(),
      { ctx, worker, glide } = this.desk;
    glide(c.out.gain, this.level(), max(0.05, this.rise / 3));
    c.queue.forEach((s) => s.stop(ctx.currentTime + 0.12));
    c.queue = [];
    c.fade = ctx.currentTime + 0.05;
    const old = this.run;
    this.run = ++runs;
    const at = clock.time() + wait;
    this.from = at;
    this.t0 = Math.round((ctx.currentTime + wait) * ctx.sampleRate) / ctx.sampleRate; // on a whole sample: the pieces must fit without a seam
    this.end = 0;
    this.late = 0;
    this.song = null;
    this.asked = AHEAD;
    this.desk.listeners.radio = (m) => all.forEach((r) => r.take(m));
    worker.postMessage({ radio: { ...this.wish(at + this.shift), run: this.run, ahead: AHEAD, beside: this.beside, old } });
  }
  wish = (time) => ({ station: list.indexOf(this.list[this.station]), time });
  take({ radio, n, time, ch, song }) {
    if (radio !== this.run || !this.playing || !this.chain) return;
    const { ctx } = this.desk,
      c = this.chain,
      rate = this.desk.rate,
      b = ctx.createBuffer(2, n, rate),
      s = ctx.createBufferSource();
    ch.forEach((d, i) => b.copyToChannel(d, i));
    // every piece has its moment on the clock; what comes too late is left out, so that nobody lags behind the others
    const at = this.t0 + (time - this.shift - this.from),
      late = ctx.currentTime + 0.01 - at,
      sec = n / rate;
    this.asked -= sec;
    this.end = at + sec;
    if (late > sec - 0.02) {
      this.late++;
      return;
    }
    s.buffer = b;
    s.connect(c.input);
    s.start(max(at, ctx.currentTime), max(0, late));
    c.queue.push(s);
    s.onended = () => c.queue.splice(c.queue.indexOf(s), 1);
    if (!this.song || at - ctx.currentTime < 1) this.song = song;
    else setTimeout(() => radio === this.run && (this.song = song), (at - ctx.currentTime) * 1000);
  }
  // the knob between two stations: noise swells, a whistle slides through zero
  hiss(sec) {
    const c = this.build(),
      { ctx } = this.desk,
      t = ctx.currentTime,
      g = c.noise.gain,
      o = ctx.createOscillator(),
      w = ctx.createGain();
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.16, t, 0.03);
    g.setTargetAtTime(this.hum(), t + sec * 0.7, 0.09);
    o.frequency.setValueAtTime(2600, t);
    o.frequency.exponentialRampToValueAtTime(60, t + sec * 0.45);
    o.frequency.exponentialRampToValueAtTime(1900, t + sec * 0.8);
    w.gain.setValueAtTime(0, t);
    w.gain.linearRampToValueAtTime(0.018, t + 0.08);
    w.gain.linearRampToValueAtTime(0, t + sec * 0.85);
    o.connect(w).connect(c.box[0]);
    o.start(t);
    o.stop(t + sec);
  }
  hum = () => 0.1 * (1 - this.strong) ** 1.4;
  // a few times a second: keeps the store full, and listens how well it comes in
  update(dt) {
    if (!this.playing || this.held || !this.ready()) return;
    if (!this.chain) return this.begin(0.6);
    const { ctx, worker, glide } = this.desk,
      left = this.end - ctx.currentTime;
    if (this.end && left + this.asked < AHEAD) {
      this.asked += 1;
      worker.postMessage({ more: 1, run: this.run });
    }
    // out of step with the clock (the page slept, the time was put right): find the place again
    if (this.end && Math.abs(clock.time() - this.from - (ctx.currentTime - this.t0)) > 1.5) return this.begin(0.9);
    if ((this.next1 -= dt) > 0) return;
    this.next1 = 0.5;
    const s = this.list[this.station],
      home = s.home === this.region || s.home === 'central' ? 1 : 0.8,
      hills = max(0, min(1, (this.relief - 90) / 420)),
      t = clock.time(),
      // in the valleys it comes and goes as one moves
      flutter = 0.5 + 0.5 * Math.sin(t * 0.37 + this.station) * Math.sin(t * 1.13),
      want = this.where === 'phone' ? 1 : max(0.12, home * (1 - 0.62 * hills * (0.5 + 0.5 * flutter)) * (this.roof ? 0.35 : 1));
    this.strong += (want - this.strong) * 0.35;
    const c = this.chain,
      q = this.strong;
    glide(c.far.frequency, min(1400 + 14600 * q ** 1.6, ctx.sampleRate / 2), 0.25);
    glide(c.input.gain, 0.45 + 0.55 * q, 0.25);
    if (ctx.currentTime > (c.fade || 0) + 1.2) glide(c.noise.gain, this.hum(), 0.25);
  }
}
