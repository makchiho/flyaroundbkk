// node tools/sound/bank.mjs DIR name name ...   (or a beginning such as bird.)  a WAV of every sound, loops twice round to hear the seam
import { BANK, render } from '../../js/sound/bank/index.js';
import { wav } from './wav.mjs';
import { peak } from '../../js/sound/dsp.js';
const [dir, ...want] = process.argv.slice(2);
for (const name of Object.keys(BANK)) {
  if (want.length && !want.some((w) => name === w || (/[.]$/.test(w) && name.startsWith(w)))) continue;
  const t = performance.now(),
    b = render(name, +(process.env.V || 0), 48000),
    ms = performance.now() - t;
  let ch = b.ch;
  if (BANK[name].loop) ch = ch.map((c) => Float32Array.from({ length: c.length * 2 }, (_, i) => c[i % c.length]));
  const g = 0.5 / peak(...ch);
  wav(
    `${dir}/${name}.wav`,
    ch.map((c) => c.map((v) => v * g)),
    b.sr,
  );
  console.log(
    name.padEnd(20),
    ms.toFixed(0) + ' ms',
    (b.ch[0].length / b.sr).toFixed(2) + ' s',
    'x' + b.ch.length,
    'peak in the game',
    (b.gain * peak(...b.ch)).toFixed(3),
  );
}
