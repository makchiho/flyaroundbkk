// Every engine as a wav: idle, a blip, through two gears, lift, idle.  node tools/dev/sound/engines.mjs FOLDER
import fs from 'node:fs';
import { Engine } from '../../../js/sound/engine.js';
import { loudness, peak } from '../../../js/sound/dsp.js';
import { wav } from '../../sound/wav.mjs';
const sr = 48000,
  out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const R = {
  scooter: [1600, 9000],
  bigbike: [1200, 10500],
  tuktuk: [1100, 6000],
  car: [750, 6500],
  taxi: [750, 6000],
  sports: [900, 7500],
  suv: [750, 4500],
  pickup: [750, 4400],
  songthaew: [750, 4000],
  van: [650, 3500],
  bus: [550, 2600],
  truck: [550, 2600],
  longtail: [700, 3600],
  speedboat: [700, 6000],
  jetski: [1300, 8000],
  ferry: [350, 900],
  loco: [350, 1000],
  electric: [0, 9000],
  bicycle: [0, 90],
};
for (const k of Object.keys(R)) {
  const e = new Engine(k, sr, 3),
    [lo, hi] = R[k],
    sec = 12,
    d = new Float32Array(sec * sr),
    n = 128,
    b = new Float32Array(n);
  // idle 2 s, blip, pull through two gears, lift, idle
  const rpm = (t) =>
    t < 2
      ? lo
      : t < 2.6
        ? lo + (hi - lo) * 0.4 * Math.sin(((t - 2) / 0.6) * Math.PI)
        : t < 3.5
          ? lo
          : t < 6
            ? lo + (hi * 0.85 - lo) * ((t - 3.5) / 2.5)
            : t < 8.5
              ? hi * 0.5 + hi * 0.4 * ((t - 6) / 2.5)
              : t < 10.5
                ? hi * 0.9 - (hi * 0.9 - lo) * ((t - 8.5) / 2)
                : lo;
  const load = (t) => (t < 2 ? 0 : t < 2.4 ? 0.8 : t < 3.5 ? -0.2 : t < 8.5 ? 1 : t < 10.5 ? -0.6 : 0);
  const sp = (t) =>
    k === 'bicycle'
      ? Math.min(6, Math.max(0, t - 3))
      : Math.max(0, Math.min(28, (t - 3.5) * 5.6)) * (t < 9 ? 1 : Math.max(0, 1 - (t - 9) / 2));
  let t0 = performance.now();
  for (let i = 0; i + n <= d.length; i += n) {
    const t = i / sr;
    e.run(b, n, {
      rpm: k === 'bicycle' ? sp(t) * 30 : rpm(t),
      load: load(t),
      speed: sp(t),
      slip: t > 5.6 && t < 6 ? 0.8 : 0,
      inside: 0,
      surface: 'asphalt',
    });
    d.set(b, i);
  }
  const ms = performance.now() - t0;
  const seg = (a, b) => loudness([d.slice(a * sr, b * sr)], sr).toFixed(1);
  console.log(
    k.padEnd(10),
    'cpu',
    (ms / sec / 10).toFixed(2) + '%',
    'idle',
    seg(0.5, 2),
    'pull',
    seg(4, 6),
    'cruise',
    seg(7, 8.5),
    'over',
    seg(9, 10),
    'peak',
    peak(d).toFixed(2),
  );
  wav(`${out}/eng-${k}.wav`, [d], sr);
}
