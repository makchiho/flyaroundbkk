// The music under the stories as wavs, with loudness.  node tools/dev/sound/score.mjs FOLDER SECONDS [mood | ~tune ...]
import fs from 'node:fs';
import { MOODS, Score, piece, tunes } from '../../../js/play/radio/score.js';
import { loudness, peak } from '../../../js/sound/dsp.js';
import { wav } from '../../sound/wav.mjs';
const [dir, sec, ...only] = process.argv.slice(2),
  sr = 32000,
  beats = Array.from({ length: 16 }, (_, i) => [i + (i % 3 === 2 ? 0.5 : 0), ['left', 'up', 'right', 'use'][(i * 7) % 4]]);
fs.mkdirSync(dir, { recursive: true });
for (const k of only.length ? only : [...Object.keys(MOODS), ...tunes.map((t) => '~' + t)]) {
  const tune = k[0] === '~' && k.slice(1),
    s = new Score(tune ? { tune, how: { bpm: 100, beats, rounds: 2 } } : { mood: k }, sr, 1),
    ch = [new Float32Array(sec * sr), new Float32Array(sec * sr)];
  for (let i = 0; i < sec * 2; i++) s.next().ch.forEach((d, j) => ch[j].set(d, (i * sr) / 2));
  wav(`${dir}/${tune ? 'tune-' + tune : k}.wav`, ch, sr);
  console.log(k.padEnd(12), tune ? '' : piece(k, 0).sec.toFixed(0) + ' s long', loudness(ch, sr).toFixed(1), 'LUFS, peak', peak(...ch).toFixed(2)); // prettier-ignore
}
