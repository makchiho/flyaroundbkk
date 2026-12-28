// The music under a story: js/play/radio/score.js writes it in the worker, here it is laid end to end like the radio's, without the small
// speaker, the noise and the mountains. It keeps silent while the player listens to the radio.
//   mood(name)               from now on this mood, until the next one; 'none' or null: fades out
//   tune(name, how, radio)   the notes of a cooking pot, a brush, a stage: begins now, once; how: { bpm, beats, rounds }; a radio waits for it
//   update(radio)            a few times a second
import { Radio } from './index.js';
export class Under extends Radio {
  constructor(desk, alive) {
    super(desk, alive);
    this.where = 'under';
    this.loud = 1;
    this.want = null;
    this.once = null;
  }
  mood(name) {
    this.want = name && name !== 'none' ? name : null;
  }
  tune(name, how, radio) {
    if (!this.ready()) return;
    if (radio.playing) {
      radio.held = true;
      radio.drop(0.4);
    }
    this.once = { tune: name, how, till: this.desk.ctx.currentTime + this.long(how) };
    this.start({ tune: name, how }, 0.2);
  }
  // how long it is until all the rounds are played
  long({ bpm = 96, beats = [], rounds = 1 } = {}) {
    const bars = Math.ceil((beats.at(-1)?.[0] ?? 0) + 1.01);
    let s = 4 * (60 / bpm) + 1.6;
    for (let k = 0, one = 60 / bpm; k < rounds; k++, one *= 0.93) s += bars * one;
    return s;
  }
  start(score, fade) {
    this.drop(fade);
    this.score = score;
    this.playing = true;
    this.begin(score.tune ? 0 : 0.5);
  }
  halt(sec) {
    this.playing = false;
    this.score = null;
    this.drop(sec);
    this.desk.worker?.postMessage({ radio: { station: -1, run: this.run } });
  }
  wish = (time) => ({ score: this.score, time });
  level = () => (this.score?.tune ? 0.62 : 0.5);
  now = () => null;
  build() {
    if (this.chain) return this.chain;
    const { ctx, bus } = this.desk,
      out = ctx.createGain();
    out.gain.value = this.level();
    out.connect(bus.music);
    return (this.chain = { input: out, out, queue: [] });
  }
  update(radio) {
    if (!this.ready()) return;
    const { ctx, worker } = this.desk;
    if (this.once && ctx.currentTime > this.once.till) {
      this.once = null;
      this.halt(0.4);
      radio.held = false;
      radio.wake();
    }
    if (!this.once) {
      const want = radio.playing ? null : this.want;
      if (this.playing && this.score?.mood !== want) this.halt(radio.playing ? 0.4 : 2.4);
      if (!this.playing && want) this.start({ mood: want, from: (this.turns = (this.turns || 0) + 1) }, 2.4);
    }
    if (!this.playing) return;
    if (!this.chain) return this.begin(0.5);
    const left = this.end - ctx.currentTime;
    if (this.end && left + this.asked < 4) {
      this.asked += 1;
      worker.postMessage({ more: 1, run: this.run });
    }
  }
}
