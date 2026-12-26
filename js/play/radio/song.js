// A sheet of music that fills up with notes: bars and beats become seconds here, with tempo, swing and the small unevenness of hands.
import { dice } from '../../sound/dsp.js';
import { inside } from './theory.js';
export class Song {
  // swing: 0.5 straight .. 0.67 triplets, on the grid of `grid` beats; human: seconds
  constructor({ seed = 1, bpm = 100, beats = 4, swing = 0.5, grid = 0.5, human = 0.006, ...rest }) {
    Object.assign(this, {
      r: dice(seed),
      seed,
      bpm,
      beats,
      swing,
      grid,
      human,
      room: { t60: 1.4, wet: 0.5 },
      echo: null,
      ...rest,
    });
    this.events = [];
    this.parts = {}; // instrument -> { g, pan, room, echo, bus }
    this.speeds = [[0, bpm]]; // from which beat on
    this.map = null;
    this.bars = 0;
  }
  // a new tempo from a bar on; `over` bars to get there
  tempo(bar, bpm, over = 0) {
    this.map = null;
    const b = bar * this.beats,
      was = this.speeds[this.speeds.length - 1][1],
      n = Math.ceil(over * this.beats);
    for (let i = 1; i <= n; i++) this.speeds.push([b + i - 1, was + ((bpm - was) * i) / n]);
    this.speeds.push([b + n, bpm]);
    return this;
  }
  // seconds from the beginning, of a beat counted from the beginning
  time(b) {
    if (this.swing !== 0.5) {
      const g = this.grid * 2,
        i = Math.floor(b / g + 1e-6),
        q = Math.max(0, b / g - i);
      b = (i + (q < 0.5 ? q * 2 * this.swing : this.swing + (q - 0.5) * 2 * (1 - this.swing))) * g;
    }
    if (!this.map) {
      let t = 0;
      this.map = this.speeds.map(([at, bpm], i) => {
        if (i) t += ((at - this.speeds[i - 1][0]) * 60) / this.speeds[i - 1][1];
        return [at, t, bpm];
      });
    }
    let k = this.map.length - 1;
    while (k && this.map[k][0] > b) k--;
    const [at, t, bpm] = this.map[k];
    return t + ((b - at) * 60) / bpm;
  }
  part(inst, how) {
    this.parts[inst] = { g: 0.5, pan: 0, room: 0.2, echo: 0, bus: 'music', ...this.parts[inst], ...how };
    return this;
  }
  // a note: beats from the beginning of a bar
  note(inst, bar, beat, len, m, v = 0.7, more) {
    const b = bar * this.beats + beat,
      t = Math.max(0, this.time(b) + (this.r() - 0.5) * 2 * this.human),
      d = this.time(b + len) - this.time(b);
    this.events.push({ inst, t, d, m, v, ...more });
    return this;
  }
  // a pattern of one line of characters over a bar: x loud, o softer, . ghost, - nothing
  beat(inst, bar, line, v = 0.8, more) {
    const s = line.replace(/\s/g, ''),
      step = this.beats / s.length;
    for (let i = 0; i < s.length; i++) {
      const k = { x: 1, X: 1.2, o: 0.62, '.': 0.32 }[s[i]];
      if (k) this.note(inst, bar, i * step, step, 60, v * k * (0.94 + 0.12 * this.r()), more);
    }
    return this;
  }
  // a tune for an instrument
  play(inst, bar, notes, { v = 1, up = 0, legato = 0.95, ...more } = {}) {
    for (const n of notes) this.note(inst, bar, n.b, n.d * legato, n.m + up, n.v * v, more);
    return this;
  }
  // the same for a throat: a phrase in one breath
  sing(inst, bar, notes, { v = 1, up = 0, words, ...more } = {}) {
    const r = this.r,
      base = bar * this.beats;
    // an instrument goes along softly with the singer, as many arrangers do: it rounds off a voice that is only arithmetic
    if (this.along?.[inst]) this.play(this.along[inst], bar, notes, { v: 0.5, up });
    let line = [];
    const out = () => {
      if (!line.length) return;
      const t0 = line[0].t - 0.06;
      this.events.push({ inst, t: Math.max(0, t0), d: line[line.length - 1].t + line[line.length - 1].d - t0, m: line[0].m, v: 1, notes: line.map((n) => ({ ...n, t: n.t - t0 })), ...more }); // prettier-ignore
      line = [];
    };
    notes.forEach((n, i) => {
      const a = this.time(base + n.b) + (r() - 0.4) * this.human,
        b = this.time(base + n.b + n.d),
        // vowels that a mouth likes to hold on long notes, others in passing
        vowel = words
          ? words[i % words.length]
          : n.d >= 1
            ? r.pick(['a', 'a', 'O', 'A', 'o'])
            : r.pick(['a', 'O', 'i', 'E', 'A', 'U', 'a', 'o']);
      if (line.length && (n.line !== notes[i - 1].line || a - line[line.length - 1].t - line[line.length - 1].d > 0.45)) out();
      line.push({ t: a, d: Math.max(0.07, (b - a) * (n.last ? 0.92 : 0.97)), m: n.m + up, v: n.v * v, vowel, to: n.d >= 1.5 && vowel === 'a' && r.is(0.3) ? 'O' : vowel, on: r.pick(['n', 'l', '', 'l']) }); // prettier-ignore
    });
    out();
    return this;
  }
  /** a second voice under a tune: a third or a sixth away, on tones of the scale */
  second(notes, L, chordAt, down = 2) {
    return notes.map((n) => {
      const i = L.reduce((a, b, k) => (Math.abs(b - n.m) < Math.abs(L[a] - n.m) ? k : a), 0);
      let k = Math.max(0, i - down);
      if (chordAt && n.d >= 0.5) {
        // a tone of the chord if there is one near, and never a half step above one
        const t = chordAt(n.b).tones,
          near = [k, k - 1, k + 1, k - 2].filter((q) => L[q] !== undefined && !inside(L[q] - 1, t));
        k = near.find((q) => inside(L[q], t)) ?? near[0] ?? k;
      }
      return { ...n, m: L[k], v: n.v * 0.8 };
    });
  }
  // everything so many times as long
  stretch(k) {
    if (k === 1) return this;
    for (const e of this.events) {
      e.t *= k;
      e.d *= k;
      e.notes?.forEach((n) => ((n.t *= k), (n.d *= k)));
    }
    if (this.echo) this.echo = { ...this.echo, sec: this.echo.sec * k };
    this.sec *= k;
    return this;
  }
  done(bars, tail = 2.5) {
    this.events.sort((a, b) => a.t - b.t);
    this.sec = this.time(bars * this.beats) + tail;
    return this;
  }
}
