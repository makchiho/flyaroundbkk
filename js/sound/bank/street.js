// Those who play in the street in the evening (js/th/patong/band.js): a slow song on three chords for two guitars and a hand drum, and one guitar alone
// that picks its chords string by string. Both tunes are made up here. js/sound/buskers.js says when they play and when they rest. The last bar of
// each dies away, so that it can end there as well as begin again. Entries as in wild.js.
import { addLoop, filter, add, hz, secs, shape, white } from '../dsp.js';
import { BAND } from '../../play/radio/inst.js';
import { DRUMS } from '../../play/radio/drums.js';
import { BUSK } from './pace.js';
const { exp, min, round } = Math;
const EIGHT = 8; // strokes in a bar
const CHORD = {
  G: [43, 47, 50, 55, 59, 67],
  C: [48, 52, 55, 60, 64],
  D: [50, 57, 62, 66],
  F: [41, 53, 57, 60, 65],
  // for the picking hand: bass, then the three strings above it
  c: [48, 55, 60, 64],
  f: [41, 57, 60, 65],
  g: [43, 55, 59, 62],
};
const SONG = 'G G C G C G D D C G D G C G D G'.split(' '),
  ALONE = 'c g f c f c g g f c g c f g c c'.split(' ');
// a bar in each line: [key, strokes], null is a breath
const TUNE = [
  [[71, 2], [74, 2], [76, 3], [74, 1]],
  [[71, 4], [67, 2], [null, 2]],
  [[72, 2], [76, 2], [79, 3], [76, 1]],
  [[74, 6], [null, 2]],
  [[76, 2], [74, 1], [72, 1], [76, 3], [74, 1]],
  [[71, 2], [69, 1], [67, 1], [71, 4]],
  [[69, 3], [71, 1], [74, 2], [69, 2]],
  [[69, 4], [66, 2], [69, 2]],
  [[79, 3], [76, 1], [72, 2], [76, 2]],
  [[74, 3], [71, 1], [74, 4]],
  [[78, 2], [76, 1], [74, 1], [69, 4]],
  [[71, 6], [null, 2]],
  [[76, 2], [79, 2], [76, 1], [74, 1], [72, 2]],
  [[74, 2], [71, 2], [67, 4]],
  [[69, 2], [71, 1], [69, 1], [66, 2], [69, 2]],
  [[67, 8]],
]; // prettier-ignore
const DOWN = [1, 0.4, 0.7, 0.45, 0.9, 0.4, 0.7, 0.5],
  UP = [0, 0.3, 0, 0.35, 0, 0.3, 0, 0.4],
  PICK = [0, 2, 1, 3, 2, 1, 3, 2],
  DRUM = [[0, 52, 0, 1], [2, 62, 1, 0.35], [3, 60, 0, 0.5], [4, 52, 0, 0.8], [6, 62, 1, 0.4], [7, 60, 0, 0.55]]; // prettier-ignore
function sheet(sr, r, write) {
  const { step, strokes } = BUSK,
    d = new Float32Array(round(strokes * step * sr));
  const put = (s, at, late, g) => addLoop(d, s, ((at * step + late) * sr) % d.length, g);
  const string = (m, at, late, sec, v, g) => put(BAND.guitar(sr, r, { f: hz(m), d: sec, v }), at, late, g);
  write(put, string);
  return d;
}
const all = { loop: true, beat: true, sr: 24000, reach: 70 };
export const street = {
  'street.trio': { ...all, level: -23, ref: 4, make: (sr, r) =>
    sheet(sr, r, (put, string) => {
      SONG.forEach((name, bar) => {
        const at = bar * EIGHT, last = bar === SONG.length - 1, low = CHORD[name];
        for (let i = 0; i < (last ? 1 : EIGHT); i++) {
          const sec = last ? 2.6 : BUSK.step * (i % 4 ? 1.1 : 2.4);
          low.forEach((m, k) => string(m, at + i, 0.004 + k * 0.011, sec, 0.35 + 0.35 * DOWN[i], 0.3 * DOWN[i] * r.to(0.85, 1)));
          if (UP[i] && !last) low.slice(-3).reverse().forEach((m, k) => string(m, at + i + 0.5, k * 0.009, 0.3, 0.3, 0.26 * UP[i]));
        }
        let b = at;
        for (const [m, len] of TUNE[bar]) {
          if (m) string(m, b, r.to(0.004, 0.022), min(2.6, len * BUSK.step * 1.15), r.to(0.6, 0.85), 0.62);
          b += len;
        }
        for (const [i, m, slap, v] of last ? [DRUM[0]] : DRUM) put(DRUMS.conga(sr, r, { m, slap }), at + i, r.to(0, 0.012), 0.34 * v * r.to(0.85, 1));
      });
    }) },
  'street.alone': { ...all, level: -24, ref: 3.5, make: (sr, r) =>
    sheet(sr, r, (_, string) => {
      ALONE.forEach((name, bar) => {
        const at = bar * EIGHT, last = bar === ALONE.length - 1;
        for (let i = 0; i < (last ? 4 : EIGHT); i++)
          string(CHORD[name][last ? i : PICK[i]], at + i * (last ? 0.25 : 1), r.to(0, 0.025), last ? 2.4 : i ? 1.1 : 2.2, i ? r.to(0.4, 0.6) : 0.7, i ? r.to(0.4, 0.55) : 0.6);
      });
    }) },
  // a handful of people who have stopped to listen
  'clap.few': { n: 3, level: -30, ref: 3, reach: 50, make(sr, r) {
    const d = secs(3.4, sr);
    for (let k = 0; k < 6; k++) {
      const f = r.to(900, 2200), gap = r.to(0.2, 0.31), stop = r.to(1.4, 3.1), loud = r.to(0.4, 1);
      const clap = shape(filter(white(0.03 * sr, r), sr, 'band', f, 1.6), (t) => exp(-t * 230) * min(1, t / 0.0008), sr);
      for (let t = r.to(0, 0.6); t < stop; t += gap * r.to(0.92, 1.08)) add(d, clap, t * sr, loud * r.to(0.7, 1));
    }
    return d;
  } },
};
