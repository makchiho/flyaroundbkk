// Every sound of the game that is neither music nor an engine, by name; see ../names.md. render() makes one, the same every time.
import { dice, hash, loudness, unDC, fade } from '../dsp.js';
import { wild } from './wild.js';
import { air } from './air.js';
import { town } from './town.js';
import { hand } from './hand.js';
import { north } from './north.js';
import { dances } from './dances.js';
import { street } from './street.js';
import { south } from './south.js';
export const BANK = { ...wild, ...air, ...town, ...hand, ...north, ...dances, ...street, ...south };
// -> { ch: [Float32Array, ...], sr, gain }: with that gain it is as loud as its `level` says, heard from `ref` metres
// small: for a phone. One channel instead of two; `wide` says that there were two and that the desk may make them again out of the one.
// Not so with `beat: true`: what has a beat must not be heard twice.
export function render(name, k, sr, small = false) {
  const s = BANK[name];
  sr = s.sr ? Math.min(s.sr, sr) : sr;
  let ch = s.make(sr, dice(hash(name, k)), k);
  if (!Array.isArray(ch)) ch = [ch];
  const wide = small && ch.length > 1 && !!s.loop && !s.beat;
  if (small && ch.length > 1) ch = [ch[0].map((v, i) => (v + ch[1][i]) * Math.SQRT1_2)];
  for (const d of ch) {
    unDC(d);
    if (!s.loop) fade(d, 0.001 * sr, 0.004 * sr);
  }
  // for something that happens once the loudest 0.4 s count, for what goes on all of it
  let L = -99;
  const w = Math.min(ch[0].length, s.loop ? Infinity : (0.4 * sr) | 0);
  for (let i = 0; i + w <= ch[0].length; i += Math.max(1, w >> 1)) L = Math.max(L, loudness(ch.map((d) => d.subarray(i, i + w)), sr)); // prettier-ignore
  if (ch.length === 1) L += 3; // one channel comes out of two loudspeakers
  return { ch, sr, wide, gain: Math.pow(10, ((s.level ?? -30) - L) / 20) };
}
