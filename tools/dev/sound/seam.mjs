// The change from one programme to the next as one hears it, loudness every half second.
//   node tools/dev/sound/seam.mjs STATION NUMBER OUT.wav [seconds before it] [seconds in all]
import { Station, slotOf } from '../../../js/play/radio/station.js';
import { list } from '../../../js/play/radio/list.js';
import { loudness } from '../../../js/sound/dsp.js';
import { wav } from '../../sound/wav.mjs';
const [id, n, out, before = 25, sec = 50] = process.argv.slice(2),
  i = list.findIndex((s) => s.id === id),
  sr = 48000,
  st = new Station(i, sr, +n * slotOf(i) - before, 1),
  L = [[], []],
  v = [];
let was = '';
for (let t = 0; t < sec; t += 0.5) {
  const p = st.next();
  p.ch.forEach((d, k) => L[k].push(...d));
  v.push(loudness(p.ch, sr).toFixed(0));
  const s = p.song.title + ' / ' + p.song.by + (p.song.talk ? ' (talk)' : '');
  if (s !== was) console.log((t - before).toFixed(1), (was = s));
}
console.log(v.join(' '));
wav(
  out,
  L.map((d) => Float32Array.from(d)),
  sr,
);
