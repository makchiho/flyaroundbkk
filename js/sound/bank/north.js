// Music of the north as it is played on a mat in the street: a bowed salo, a plucked sueng and a pair of small drums. All three know the same
// slow tune, each in the way of the own instrument, nobody quite in tune with the others and nobody quite together. The tune is made up here.
// Entries as in wild.js. (inst.js knows the bank as well, by way of air.js: use what comes from it only inside make().)
import { TAU, addLoop, add, filter, hz, modes, white } from '../dsp.js';
import { BAND } from '../../play/radio/inst.js';
const { sin, floor, exp, pow } = Math;
export const STEPS = [0, 2, 4, 7, 9], // five notes to the octave
  GROUND = 62,
  BEAT = 60 / 71;
export const pitch = (n) => GROUND + 12 * floor(n / 5) + STEPS[((n % 5) + 5) % 5];
// three lines of sixteen beats: [step, beats], null is a breath
const LINES = {
  a: [[4, 2], [5, 1], [4, 1], [3, 3], [2, 1], [3, 1.5], [4, 0.5], [6, 2], [5, 3], [null, 1]], // prettier-ignore
  b: [[7, 2], [6, 1], [5, 1], [6, 2], [4, 2], [5, 1], [4, 1], [3, 1], [2, 1], [3, 3], [null, 1]], // prettier-ignore
  c: [[2, 2], [3, 1], [5, 1], [4, 3], [3, 1], [2, 1], [1, 1], [2, 1], [3, 1], [2, 3], [null, 1]], // prettier-ignore
};
// a drum of the size of two fists: the open stroke in the middle, and the flat of the hand
export const pong = (sr, f, v) => modes(0.6, sr, [[f, 0.42, v], [f * 1.52, 0.2, 0.4 * v], [f * 2.1, 0.12, 0.25 * v], [f * 0.92, 0.09, 0.6 * v]], 0.002), // prettier-ignore
  tup = (sr, r, f, v) => {
    const w = white(floor(0.05 * sr), r);
    for (let i = 0; i < w.length; i++) w[i] *= 0.5 * v * exp(-i / sr / 0.009);
    return add(modes(0.2, sr, [[f * 1.6, 0.07, 0.6 * v], [f * 2.7, 0.04, 0.4 * v]], 0.001), filter(w, sr, 'band', 1500, 0.8)); // prettier-ignore
  };
export const north = {
  // k: another order of the lines and other mistakes
  'band.north': { n: 2, loop: true, beat: true, level: -24, ref: 4, reach: 130, sr: 24000, make(sr, r, k) {
    const order = ['abac', 'cabc'][k % 2],
      beats = order.length * 16,
      d = new Float32Array(floor(beats * BEAT * sr)),
      // the time breathes with the line, and comes out even where the tape begins again
      when = (b) => b * BEAT + 0.09 * sin((TAU * b) / 16) - 0.05 * sin((TAU * b) / 32),
      put = (s, b, late, g) => addLoop(d, s, (when(b) + late) * sr, g),
      tune = [];
    [...order].forEach((l, i) => {
      let b = i * 16;
      for (const [n, len] of LINES[l]) (n !== null && tune.push({ n, b, len }), (b += len));
    });
    // every finger has its own idea of where a note lies
    const off = STEPS.map(() => r.to(-14, 14)),
      cent = (n, c) => hz(pitch(n)) * pow(2, (c + off[((n % 5) + 5) % 5]) / 1200);
    // the salo carries the tune: slides into it, and shakes a long note once before it goes on
    let was = null;
    for (const { n, b, len } of tune) {
      const f = cent(n, 9 + r.to(-7, 7)),
        from = was === null ? -1.2 : was === n ? 0 : (was < n ? -1 : 1) * r.to(0.7, 1.8),
        late = r.to(0.02, 0.09),
        turn = len >= 2 && r.is(0.6) ? 0.5 : 0,
        v = r.to(0.6, 0.95),
        sing = (n, b, len, from) => put(BAND.salo(sr, r, { f: n === null ? f : cent(n, 9), d: len * BEAT * 0.97, v, from }), b, late, 0.34);
      if (turn) {
        sing(null, b, len - 0.5, from);
        sing(n + 1, b + len - 0.5, 0.25, -0.6);
        sing(null, b + len - 0.25, 0.25, 0.6);
      } else sing(null, b, len, from);
      was = n;
    }
    // the sueng goes twice as fast round the same notes, with its low string between
    for (let h = 0; h < beats * 2; h++) {
      const b = h / 2,
        on = [...tune].reverse().find((q) => q.b <= b) ?? tune[0],
        next = tune.find((q) => q.b > b) ?? tune[0],
        first = on.b === b;
      if (!first && r.is(0.14)) continue; // the hand rests
      const n = first ? on.n : h % 4 === 2 ? on.n - (r.is(0.5) ? 5 : 2) : h % 2 ? on.n + r.pick([1, -1, 0]) : next.b - b <= 0.5 ? next.n : on.n;
      put(BAND.sueng(sr, r, { f: cent(n, -8 + r.to(-4, 4)), d: 0.6, v: first ? 0.9 : r.to(0.4, 0.7) }), b, r.to(-0.015, 0.035), first ? 0.5 : 0.36);
      if (first && on.len >= 2 && r.is(0.4)) put(BAND.sueng(sr, r, { f: cent(n, -8), d: 0.4, v: 0.5 }), b + 0.25, 0, 0.3);
    }
    // the drums: low and high, a slap between; before a new line a little more
    for (let bar = 0; bar < beats / 4; bar++) {
      const b = bar * 4,
        hit = (at, low, v) => put(pong(sr, (low ? 118 : 176) * r.to(0.985, 1.015), v * r.to(0.8, 1)), b + at, r.to(0, 0.03), 0.34),
        slap = (at, v) => put(tup(sr, r, 176, v * r.to(0.7, 1)), b + at, r.to(0, 0.03), 0.3);
      hit(0, true, 1);
      slap(1, 0.5);
      if (r.is(0.7)) slap(1.5, 0.7);
      hit(2, false, 0.8);
      slap(3, 0.6);
      if (bar % 4 === 3) (hit(2.5, false, 0.6), hit(3, false, 0.7), hit(3.5, true, 0.7));
      else if (r.is(0.4)) hit(3.5, false, 0.45);
    }
    return d;
  } },
}; // prettier-ignore
