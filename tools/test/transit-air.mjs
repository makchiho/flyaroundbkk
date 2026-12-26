// The airliners of js/th/transit/air.js: nobody jumps, spins or runs into anybody.   node tools/test/transit-air.mjs
import { readFile } from 'node:fs/promises';
import { readAir, PLANES } from '../../js/th/transit/air.js';
const F = readAir(JSON.parse(await readFile(new URL('../../js/th/transit/data/air.json', import.meta.url), 'utf8')));
const T0 = 3e7;
let faults = 0;
const told = {};
// three of each sort are enough to read
const fault = (...a) => (
  (told[a[0] + a[3] + a[4] + a[6]] = (told[a[0] + a[3] + a[4] + a[6]] || 0) + 1) < 3 &&
    faults < 60 &&
    console.log('  FAULT', ...a),
  faults++,
  0
);
const turn = (a) => Math.abs(a - 2 * Math.PI * Math.round(a / (2 * Math.PI)));
let least = 1e9;
for (const f of F) {
  if (!f.slots.length) continue;
  const seen = {};
  // one flight of every slot from the first sight to the last, in tenths of a second
  for (let k = 0; k < f.slots.length; k++) {
    if (!f.slots[k]) continue;
    const no = Math.ceil(T0 / f.beat / f.slots.length) * f.slots.length + k;
    let was = null,
      bad = 0;
    const [, kind, beats] = f.slots[k];
    for (let x = -340; x < (beats + 0.5) * f.beat + 280; x += 0.1) {
      const w = f.where(no, no * f.beat + x);
      if (w) {
        seen[w.stage] = (seen[w.stage] || 0) + 1;
        if (!Object.values(w).every((v) => typeof v === 'string' || v === v))
          bad ||= fault(f.id, no, 'not a number', w.stage) || 1;
        if (was) {
          const d = Math.hypot(w.E - was.E, w.N - was.N, w.h - was.h),
            most = Math.max(Math.abs(w.v), Math.abs(was.v)) * 0.1 + 0.35;
          if (d > most && !bad)
            bad =
              fault(
                f.id,
                'slot',
                k,
                kind,
                was.stage,
                '>',
                w.stage,
                'jumps',
                d.toFixed(2),
                'at',
                x.toFixed(1),
                'v',
                w.v.toFixed(1),
              ) || 1;
          if (turn(w.a - was.a) > 0.06 && !bad) bad = fault(f.id, 'slot', k, kind, was.stage, '>', w.stage, 'spins', turn(w.a - was.a).toFixed(3), 'at', x.toFixed(1)) || 1; // prettier-ignore
          if (Math.abs(w.pitch - was.pitch) > 0.02 && !bad)
            bad = fault(f.id, 'slot', k, 'nods', was.stage, w.stage, x.toFixed(1)) || 1;
        }
      }
      was = w && { ...w };
    }
  }
  // everybody at once, on the ground, for one whole round
  let near = 1e9;
  for (let t = T0; t < T0 + f.round; t += 1.7) {
    const L = [];
    f.each(t, (no, w) => w.h < 25 && L.push([w.E, w.N, PLANES[w.kind].half, no, w.stage]));
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1]) - L[i][2] - L[j][2];
        if (d < near) near = d;
        if (d < 0) fault(f.id, L[i][3], L[i][4], 'touches', L[j][3], L[j][4], d.toFixed(1));
      }
  }
  least = Math.min(least, near);
}
let n = 0,
  t0 = performance.now();
for (let i = 0; i < 200; i++) for (const f of F) f.each(T0 + i * 0.02, () => n++);
console.log(
  'fields',
  F.length,
  'planes at any time',
  (n / 200).toFixed(0),
  'all of them',
  ((performance.now() - t0) / 200).toFixed(3),
  'ms a frame',
);
const b = F.find((f) => f.id === 'cnx');
console.log('Chiang Mai:', b.departures(T0, 3, F).map((q) => `${q.to.en} in ${(q.in / 60).toFixed(1)} min`).join('; ')); // prettier-ignore
console.log('nearest two wing tips', least.toFixed(1), 'm');
console.log(faults ? faults + ' faults' : 'all well');
