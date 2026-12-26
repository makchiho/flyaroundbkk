// A song of a radio station as a wav, with numbers.   node tools/sound/song.mjs STATION SEED OUT.wav [from seconds] [seconds] [only,these,parts]
import { Player } from '../../js/play/radio/mix.js';
import { loudness, peak } from '../../js/sound/dsp.js';
import { wav } from './wav.mjs';
const [id, seed, file, from = 0, sec = 999, only] = process.argv.slice(2),
  sr = 48000,
  m = await import(`../../js/play/radio/stations/${id}.js`);
let t0 = performance.now();
const song = m.compose(+seed, +seed),
  made = performance.now() - t0;
if (only) song.events = song.events.filter((e) => only.split(',').includes(e.inst));
const p = new Player(sr),
  n = sr / 2,
  len = Math.min(+sec, song.sec - from);
p.add(song, Math.round(-from * sr));
const L = [],
  c0 = process.cpuUsage(),
  R = [],
  parts = [];
let worst = 0;
t0 = performance.now();
for (let t = 0; t < len; t += 0.5) {
  const t1 = performance.now(),
    [l, r] = p.next(n);
  if (t) worst = Math.max(worst, performance.now() - t1);
  L.push(l);
  R.push(r);
  parts.push(loudness([l, r], sr));
}
const { user } = process.cpuUsage(c0),
  ms = user / 1000,
  flat = (a) => Float32Array.from({ length: a.length * n }, (_, i) => a[(i / n) | 0][i % n]),
  ch = [flat(L), flat(R)];
wav(file, ch, sr);
const loud = parts.filter((x) => x > -50).sort((a, b) => a - b);
console.log(
  `${id} ${seed}: ${song.sec.toFixed(1)} s, ${song.events.length} notes, composed in ${made.toFixed(1)} ms; ${((ms / len) * 0.1).toFixed(2)} % of a core, worst half second ${worst.toFixed(0)} ms; ${loudness(ch, sr).toFixed(1)} LUFS (${loud[(loud.length * 0.1) | 0]?.toFixed(1)} .. ${loud[(loud.length * 0.95) | 0]?.toFixed(1)}), peak ${peak(...ch).toFixed(2)}`,
);
