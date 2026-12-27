// Sounds of the country itself inside a song: a gibbon, rain on a roof, applause, taken from the bank of js/sound/.
//   s.events.push({ inst: 'air', t, d, name, k, g })     once; g: loudness, 1 = as loud as an instrument
//   bed(s, name, from, to, { g, pan, k })                goes on for so many seconds, from side to side if there are two channels
import { BANK, render } from '../../sound/bank/index.js';
const { min, floor, round, sin, PI } = Math;
export const shelf = { sounds: 14 }; // for so many there is room; the worker of a phone says less
const kept = new Map(); // a few whole sounds; a slice of them is cheap
function whole(name, k, sr) {
  const key = `${name} ${k} ${sr}`;
  let q = kept.get(key);
  if (!q) {
    const { ch, sr: own, gain } = render(name, k, sr),
      g = gain * 10 ** ((-17 - (BANK[name].level ?? -30)) / 20);
    q = ch.map((d) => {
      // many are made at a lower rate: read between the samples, and so that a loop still closes
      const n = round((d.length * sr) / own),
        step = d.length / n,
        at = (i) => d[((i % d.length) + d.length) % d.length];
      return Float32Array.from({ length: n }, (_, i) => {
        const p = i * step,
          j = floor(p),
          f = p - j;
        if (!f) return d[j] * g;
        const [a, b, c, e] = [at(j - 1), at(j), at(j + 1), at(j + 2)];
        return g * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))));
      });
    });
    kept.set(key, q);
    if (kept.size > shelf.sounds) kept.delete(kept.keys().next().value);
  }
  return q;
}
/** one stretch of a sound: at = seconds from its beginning, undefined = all of it */
export function air(sr, { name, k = 0, d, at, side = 0, g = 1 }) {
  const ch = whole(name, k, sr),
    q = ch[side % ch.length],
    loop = !!BANK[name].loop;
  if (at === undefined) {
    const o = q.slice(0, min(q.length, floor(d * sr))),
      n = min(o.length, floor(0.05 * sr));
    for (let i = 0; i < o.length; i++) o[i] *= g * min(1, (o.length - i) / n);
    return o;
  }
  // slices overlap by a fifth, and what one gives up the next one takes
  const o = new Float32Array(floor(d * sr)),
    a = floor(at * sr),
    edge = o.length / 5;
  for (let i = 0; i < o.length; i++) {
    const j = loop ? (((a + i) % q.length) + q.length) % q.length : a + i;
    if (j < 0 || j >= q.length) continue;
    const e = min(1, i / edge, (o.length - i) / edge);
    o[i] = q[j] * g * (e < 1 ? sin((e * PI) / 2) ** 2 : 1);
  }
  return o;
}
const STEP = 4;
export function bed(s, name, from, to, { g = 0.3, pan = 0.7, k = 0, rise } = {}) {
  const loop = !!BANK[name].loop;
  for (let t = loop ? from : from - 1, i = 0; t < to; t += STEP, i++)
    for (const side of loop ? [0, 1] : [0]) {
      const q = (t - from) / (to - from);
      // the other ear hears the same loop from another place in it, if there is only one channel
      s.events.push({ inst: 'air', t, d: STEP * 1.25, m: 60, v: 1, name, k, side, at: t - from + side * 3.7, g: g * (rise ? rise(q) : 1), pan: loop ? (side ? pan : -pan) : pan }); // prettier-ignore
    }
  return s;
}
