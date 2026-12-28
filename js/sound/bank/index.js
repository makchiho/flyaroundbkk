// Every sound of the game that is neither music nor an engine, by name; see ../names.md. render() makes one, the same every time.
import { dice, fade, filter, hash, loudness, unDC } from '../dsp.js';
import { wild } from './wild.js';
import { air } from './air.js';
import { town } from './town.js';
import { hand } from './hand.js';
import { north } from './north.js';
import { dances } from './dances.js';
import { street } from './street.js';
import { south } from './south.js';
import { feast } from './feast.js';
import { knocks } from './knocks.js';
export const BANK = { ...wild, ...air, ...town, ...hand, ...north, ...dances, ...street, ...south, ...feast, ...knocks };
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
  if (small && s.loop && !s.beat && !s.whole) ch[0] = brief(ch[0], sr, name);
  if (small && dull(ch[0], sr)) [ch[0], sr] = [half(ch[0], sr, s.loop), sr / 2];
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

// ---- for phones, whose memory is dear ----
// Seconds: a loop without a beat is no longer. Each has a length of its own: with 12 s for all of them the whole street came round at once.
// `whole: true` on an entry leaves it as it is: waves and the birds of a village, whose return one would notice.
const LONG = [10.6, 13.2],
  MIX = 0.8; // and so long its end lies over its beginning
function brief(d, sr, name) {
  const n = 2 * Math.round(((LONG[0] + dice(hash(name, 5))() * (LONG[1] - LONG[0])) * sr) / 2),
    m = Math.round(MIX * sr);
  if (d.length < n + m) return d;
  const o = d.slice(0, n);
  for (let i = 0; i < m; i++) {
    const a = ((i / m) * Math.PI) / 2;
    o[i] = d[i] * Math.sin(a) + d[n + i] * Math.cos(a);
  }
  return o;
}
// has it nothing to say above 3000 Hz? Then every other sample is enough
function dull(d, sr) {
  if (sr < 20000) return false;
  const high = filter(filter(d.slice(), sr, 'high', 3000), sr, 'high', 3000),
    power = (x) => x.reduce((a, v) => a + v * v, 0);
  return power(high) < 0.001 * power(d);
}
function half(d, sr, loop) {
  // the filter has to be in full swing where a loop begins
  const lead = loop ? Math.min(d.length, sr >> 1) : 0,
    w = new Float32Array(d.length + lead);
  w.set(d.subarray(d.length - lead));
  w.set(d, lead);
  const f = filter(filter(w, sr, 'low', 5000), sr, 'low', 5000),
    // (an odd number of samples would leave a seam)
    o = new Float32Array((d.length + (loop ? 0 : 1)) >> 1);
  for (let i = 0; i < o.length; i++) o[i] = f[lead + 2 * i];
  return o;
}
