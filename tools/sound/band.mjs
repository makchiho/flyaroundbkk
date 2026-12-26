// How loud each instrument of the radio is: the loudest tenth of a second of an ordinary note. Prints the table LEVEL of js/play/radio/inst.js
// that brings them all to -17 LUFS.   node tools/sound/band.mjs [DIR]   with a folder: also writes each as a wav, three notes
import { BAND } from '../../js/play/radio/inst.js';
import { DRUMS } from '../../js/play/radio/drums.js';
import { dice, hz, loudness, peak, add, secs } from '../../js/sound/dsp.js';
import { wav } from './wav.mjs';
const sr = 48000,
  low = { bass: 40, slap: 40, sub: 38, thum: 53, khong: 60, man: 55, guitar: 52, lead: 64, cut: 57 },
  out = {};
for (const [k, f] of Object.entries({ ...BAND, ...DRUMS })) {
  if (k === 'air') continue; // comes out of the bank at that loudness
  const m = BAND[k] ? (low[k] ?? 67) : 60,
    e = { m, d: 0.6, v: 0.8, notes: [{ t: 0.05, d: 0.5, m, v: 0.8, vowel: 'a' }] },
    t0 = performance.now(),
    d = f(sr, dice(3), { ...e, f: hz(m) }),
    ms = performance.now() - t0,
    w = Math.min(d.length, 0.1 * sr) | 0;
  let best = -99;
  for (let i = 0; i + w <= d.length; i += w / 2) best = Math.max(best, loudness([d.subarray(i, i + w)], sr));
  const g = 10 ** ((-17 - best) / 20);
  out[k] = +g.toPrecision(2);
  console.error(
    k.padEnd(11),
    best.toFixed(1).padStart(6),
    'LUFS, peak at that level',
    (peak(d) * g).toFixed(2),
    ms.toFixed(1),
    'ms',
    d.every(isFinite) ? '' : 'BROKEN',
  );
  if (process.argv[2]) {
    const o = secs(2.7, sr);
    [0, 4, 7].forEach((s, i) =>
      add(o, f(sr, dice(3 + i), { ...e, m: m + s, f: hz(m + s), notes: [{ ...e.notes[0], m: m + s }] }), i * 0.7 * sr, g),
    );
    wav(`${process.argv[2]}/${k}.wav`, [o], sr);
  }
}
console.log(JSON.stringify(out).replace(/"/g, '').replace(/,/g, ', ').replace(/:/g, ': '));
