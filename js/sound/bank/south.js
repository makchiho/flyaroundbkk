// The shadow theatre of the south (js/th/nang-talung): a pair of goblet drums, a small barrel drum, two gongs in a box, finger cymbals and an oboe,
// and one man behind the cloth who does every voice. No words, and the tune is made up here. js/sound/shadow.js plays it by the clock. Entries as in wild.js.
import { add, addLoop, hz, modes } from '../dsp.js';
import { sing, talk } from '../voice.js';
import { BAND } from '../../play/radio/inst.js';
import { pong, tup } from './north.js';
import { SHADOW } from './pace.js';
const { floor, pow } = Math;
const { beat: BEAT, beats: BEATS } = SHADOW;
// seven notes to the octave and nearly even: [step, beats], null is a breath
const STEPS = [0, 1.75, 3.45, 5.1, 7, 8.75, 10.4],
  tone = (n) => hz(69 + 12 * floor(n / 7)) * pow(2, STEPS[((n % 7) + 7) % 7] / 12);
const TUNE = [
  [4, 1], [4, 0.5], [5, 0.5], [4, 1], [2, 1], [3, 0.5], [2, 0.5], [1, 1], [2, 1.5], [null, 0.5], // prettier-ignore
  [2, 1], [3, 0.5], [4, 0.5], [6, 1], [5, 1], [4, 0.5], [5, 0.5], [4, 0.5], [2, 0.5], [4, 1.5], [null, 0.5], // prettier-ignore
  [7, 1.5], [6, 0.5], [7, 1], [8, 1], [7, 0.5], [6, 0.5], [5, 0.5], [4, 0.5], [6, 1.5], [null, 0.5], // prettier-ignore
  [5, 0.5], [6, 0.5], [5, 0.5], [4, 0.5], [2, 1], [1, 1], [2, 0.5], [1, 0.5], [-1, 0.5], [1, 0.5], [0, 1.5], [null, 0.5], // prettier-ignore
]; // prettier-ignore
const ching = (sr, shut) => modes(shut ? 0.1 : 0.7, sr, [[2960, shut ? 0.035 : 0.35, 1], [2997, shut ? 0.035 : 0.3, 0.8], [5210, 0.1, 0.45]], 0.0008), // prettier-ignore
  // the barrel drum is beaten with two sticks: short and high
  tok = (sr, r, v) => add(modes(0.25, sr, [[318, 0.075, v], [497, 0.05, 0.6 * v], [742, 0.03, 0.35 * v]], 0.0008), tup(sr, r, 300, v), 0, 0.35), // prettier-ignore
  VOICE = { ref: 5, reach: 75, sr: 16000 };
const tape = (sr) => {
  const d = new Float32Array(Math.round(BEATS * BEAT * sr));
  return [d, (s, b, late, g) => addLoop(d, s, (((b * BEAT + late) * sr) % d.length + d.length) % d.length, g)]; // prettier-ignore
};
export const south = {
  // the oboe is a part of its own: it rests while somebody speaks
  'shadow.pi': { loop: true, beat: true, level: -27, ref: 6, reach: 170, sr: 16000, make(sr, r) {
    const [d, put] = tape(sr);
    let at = 0,
      was = null;
    for (const [n, len] of TUNE) {
      if (n !== null) put(BAND.pi(sr, r, { f: tone(n), d: len * BEAT * 0.94, v: r.to(0.7, 1), from: was === null ? -1.5 : was === n ? -0.4 : (was < n ? -1 : 1) * r.to(0.5, 1.3), vib: 0.45 }), at, r.to(0, 0.03), 0.2); // prettier-ignore
      was = n;
      at += len;
    }
    if (at !== BEATS) throw Error(`the tune has ${at} beats, not ${BEATS}`);
    return d;
  } },
  'shadow.band': { loop: true, beat: true, level: -23, ref: 6, reach: 170, sr: 24000, make(sr, r) {
    const [d, put] = tape(sr);
    for (let bar = 0; bar < BEATS / 4; bar++) {
      const b = bar * 4,
        low = (q, v) => put(pong(sr, 128 * r.to(0.985, 1.015), v), b + q, r.to(0, 0.012), 0.42),
        high = (q, v) => put(pong(sr, 205 * r.to(0.985, 1.015), v), b + q, r.to(0, 0.012), 0.34),
        slap = (q, v) => put(tup(sr, r, 240, v), b + q, r.to(0, 0.012), 0.34);
      // the pair of goblet drums, one hand on each; every fourth bar they answer
      low(0, 1), slap(0.5, 0.6), high(1, 0.8), slap(1.25, 0.5), high(1.5, 0.7), low(2, 0.9), slap(2.5, 0.7), high(3, 0.9);
      if (bar % 4 === 3) for (const [q, v] of [[2.75, 0.5], [3.25, 0.7], [3.5, 0.9], [3.75, 1]]) q % 0.5 ? high(q, v) : low(q, v); // prettier-ignore
      else if (r.is(0.6)) slap(3.5, 0.8);
      for (const q of bar % 2 ? [0, 1.5, 2, 3, 3.5] : [0, 0.75, 2, 3]) put(tok(sr, r, r.to(0.55, 0.9)), b + q, r.to(0, 0.01), 0.2);
      // two gongs by turns, a fourth apart, and the cymbals open and shut
      for (let q = 0; q < 4; q++) put(BAND.khong(sr, r, { f: q % 2 ? 392 : 294, d: 0.5, v: q % 2 ? 0.5 : 0.8 }), b + q, 0, 0.085);
      for (let q = 0; q < 4; q++) put(ching(sr, q % 2 === 1), b + q + 0.5, 0, q % 2 ? 0.07 : 0.05);
    }
    return d;
  } },
  // the two clowns by turns: even ones squeak through the nose, odd ones have a voice from the belly and take their time
  'shadow.clown': { ...VOICE, n: 12, level: -23, make: (sr, r, k) =>
    talk(sr, r, k % 2 ? { who: 'man', base: 92, sec: 2.95, mood: 0.6, pace: 0.85, soft: 0.25, polite: 0 } : { who: 'man', base: 212, sec: 2.95, mood: 1, pace: 1.2, soft: 0.05, polite: 0.2 }) }, // prettier-ignore
  // the hermit walks across to a verse, half sung
  'shadow.hermit': { ...VOICE, n: 3, level: -25, make(sr, r, k) {
    const notes = [];
    let t = 0.05;
    for (const [i, st] of [[0, 2, 0, -3, 0, 2, 4, 2, 0], [4, 2, 0, 2, 0, -3, 0, -3, -5], [0, 0, 2, 4, 2, 0, 2, 0, -3]][k % 3].entries()) {
      const d = i % 3 === 2 ? 0.85 : r.to(0.34, 0.44);
      notes.push({ t, d, f: 131 * pow(2, st / 12), v: r.to(0.7, 0.95), vowel: r.pick(['a', 'O', 'e', 'a', 'U']), on: r.pick(['n', 'l', '']) });
      t += d + (i % 3 === 2 ? 0.16 : 0);
    }
    return sing(sr, r, notes, { who: 'man', soft: 0.35, vibrato: 0.5, turn: 0.6 });
  } },
  'shadow.giant': { ...VOICE, n: 3, level: -22, make: (sr, r) => talk(sr, r, { who: 'man', base: 70, sec: 2.6, mood: 1, pace: 0.75, soft: 0, polite: 0 }) }, // prettier-ignore
}; // prettier-ignore
