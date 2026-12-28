// Every vehicle of the game with its own engine, gearbox and weight, as one hears it at the wheel: stands 3 s, full throttle 12 s, lifts 4 s,
// brakes to a stand, stands. Prints the loudness of each part and what sticks out.   node tools/dev/sound/driven.mjs [FOLDER for the wavs]
import fs from 'node:fs';
import { Rig } from '../../../js/play/wheels.js';
import { Boat } from '../../../js/play/wheels-water.js';
import { SPECS, LIST } from '../../../js/play/vehicles-specs.js';
import { Engine, KINDS } from '../../../js/sound/engine.js';
import { loudness } from '../../../js/sound/dsp.js';
import { wav } from '../../sound/wav.mjs';
const sr = 32000,
  N = 128,
  out = process.argv[2],
  road = { wet: 0, ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: 'asphalt' }) },
  sea = { wet: 0, ground: () => ({ y: -6, nx: 0, ny: 1, nz: 0, kind: 'sand' }), water: () => 0 };
if (out) fs.mkdirSync(out, { recursive: true });
for (const id of LIST) {
  const S = SPECS[id],
    rig = S.water ? new Boat(S) : new Rig(S),
    sec = 26,
    d = new Float32Array(sec * sr),
    b = new Float32Array(N),
    p = { rpm: 0, load: 0, speed: 0, slip: 0, inside: 0, surface: S.water ? 'water' : 'asphalt' },
    trace = [];
  if (!KINDS[S.sound]) console.log(id, 'has no engine', S.sound);
  rig.assist = 1;
  rig.place(0, 0.02, 0, 0);
  const e = new Engine(S.sound, sr, 3);
  let next = 0;
  for (let i = 0; i + N <= d.length; i += N) {
    const t = i / sr;
    while (next <= t) {
      const hands = { gas: t > 3 && t < 15 ? 1 : 0, back: t > 19 && Math.abs(rig.speed) > 1 ? 1 : 0, steer: 0 };
      rig.step(1 / 60, hands, S.water ? sea : road);
      next += 1 / 60;
    }
    // as the worklet does it: from the last value to the next in some hundredths of a second
    const g = (k, v, s) => (p[k] += (v - p[k]) * (1 - Math.exp(-N / sr / s)));
    g('rpm', rig.revs, 0.03);
    g('load', rig.load, 0.05);
    g('speed', Math.abs(rig.speed), 0.05);
    g('slip', Math.min(1, Math.max(0, ...(rig.wheels || []).map((k) => (k.on && k.slide ? k.slip / 9 : 0)))), 0.05);
    e.run(b, N, p);
    d.set(b, i);
    if (i % (sr / 20) < N) trace.push([t, rig.gear, rig.revs]);
  }
  const at = (a, z) => loudness([d.slice(a * sr, z * sr)], sr),
    shifts = trace.filter((q, i) => i && q[0] > 3 && q[0] < 15 && q[1] !== trace[i - 1][1]).length,
    turns = trace.filter((q) => q[0] > 3 && q[0] < 15).map((q) => q[2]),
    // a click: a step between two samples far above what is usual around it
    steps = Array.from({ length: 260 }, (_, k) => {
      let m = 0;
      for (let i = (k * sr) / 10 + 1; i < ((k + 1) * sr) / 10; i++) m = Math.max(m, Math.abs(d[i] - d[i - 1]));
      return m;
    }),
    odd = steps.filter((v, i) => i > 1 && i < 258 && v > 0.08 && v > 3 * Math.max(steps[i - 2], steps[i + 2])).length,
    L = [at(1, 3), at(4, 7), at(11, 15), at(15.5, 18.5), at(24, 26)];
  console.log(
    `${id.padEnd(11)} ${S.sound.padEnd(10)} stands ${L[0].toFixed(0)}  pulls ${L[1].toFixed(0)}  runs ${L[2].toFixed(0)}  lifts ${L[3].toFixed(0)}  stands ${L[4].toFixed(0)}   ` +
      `turns ${Math.round(trace[50][2])} .. ${Math.round(Math.max(...turns))}  shifts ${shifts}  clicks ${odd}` +
      (d.every(Number.isFinite) ? '' : '  NOT A NUMBER') +
      (L[1] - L[0] < 4 && S.engine?.idle ? '  THROTTLE HARDLY HEARD' : ''),
  );
  if (out) wav(`${out}/${id}.wav`, [d], sr);
}
