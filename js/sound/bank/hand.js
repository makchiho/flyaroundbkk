// What the player does: footsteps, doors, bumps, tools, and the few sounds of the interface. Entries as in wild.js.
import { TAU, cl, mix, ss, secs, white, pink, brown, filter, filterLoop, sweep, shape, slow, add, addLoop, seam, modes, harmonics, drive, gain } from '../dsp.js'; // prettier-ignore
import { series } from './tools.js';
const { sin, cos, exp, PI, pow, min } = Math;
/* prettier-ignore */
const puff = (sr, r, sec, type, f, q, fall, rise = 0.002) => shape(filter(white(sec * sr, r), sr, type, f, q), (t) => ss(0, rise, t) * exp(-t * fall), sr);
/* prettier-ignore */
const thud = (sr, f, sec, drop = 0.5) => harmonics(sec, sr, (t) => f * (1 + drop * exp(-t * 60)), [1, 0.15], (t) => ss(0, 0.003, t) * exp((-6 * t) / sec));
// a footstep: the heel, the roll of the sole, the ball. thump: weight of the ground, scuff: [hz, sharpness, loudness, seconds], grit: loose grains
/* prettier-ignore */
const tread = (sr, r, { thump = [90, 0.09, 0.5], scuff, grit, ring, wet, soft = 1 }) => {
  const d = secs(0.42, sr), gap = r.to(0.055, 0.085);
  for (const [at, a] of [[0.004, 1], [0.004 + gap, r.to(0.45, 0.7)]]) {
    if (thump) add(d, thud(sr, thump[0] * r.to(0.92, 1.08), thump[1]), at * sr, thump[2] * a);
    if (scuff) add(d, puff(sr, r, scuff[3] * 2, 'band', scuff[0] * r.to(0.85, 1.2), scuff[1], 4 / scuff[3], 0.004 * soft), at * sr, scuff[2] * a);
    if (ring) add(d, modes(0.35, sr, ring.map(([f, t, g]) => [f * r.to(0.98, 1.02), t, g * a])), at * sr);
  }
  if (grit) for (let i = 0; i < grit[0]; i++) add(d, puff(sr, r, 0.012, 'band', grit[1] * pow(2, r.to(-0.8, 0.8)), 2.5, 480, 0.0006), (0.004 + r() ** 1.2 * grit[3]) * sr, grit[2] * r() ** 1.6);
  if (wet) add(d, shape(sweep(pink(0.26 * sr, r), sr, 'band', (i) => wet[0] * (1 + (1.6 * i) / (0.26 * sr)), 1.2), (t) => ss(0, 0.02, t) * ss(0.26, 0.08, t), sr), 0.02 * sr, wet[1]);
  return d;
};
const STEP = { n: 7, ref: 1.6, reach: 26 };
/* prettier-ignore */
export const hand = {
  'step.asphalt': { ...STEP, level: -37, make: (sr, r) => tread(sr, r, { thump: [105, 0.06, 0.35], scuff: [1500, 0.7, 0.5, 0.035], grit: [7, 3600, 0.2, 0.12] }) },
  'step.concrete': { ...STEP, level: -37, make: (sr, r) => tread(sr, r, { thump: [120, 0.055, 0.35], scuff: [1900, 0.8, 0.45, 0.03], grit: [4, 4200, 0.15, 0.1] }) },
  'step.tile': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { thump: [150, 0.045, 0.3], scuff: [2400, 0.9, 0.4, 0.018], ring: [[1250, 0.035, 0.12], [2700, 0.025, 0.08]] }) },
  'step.wood': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { thump: [112, 0.13, 0.8], scuff: [900, 0.8, 0.25, 0.03], ring: [[205, 0.11, 0.35], [390, 0.07, 0.2], [760, 0.04, 0.1]] }) },
  'step.metal': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { thump: [130, 0.08, 0.5], scuff: [2100, 0.9, 0.2, 0.02], ring: [[430, 0.35, 0.14], [1130, 0.4, 0.1], [2060, 0.3, 0.07], [3420, 0.18, 0.04]] }) },
  'step.earth': { ...STEP, level: -39, make: (sr, r) => tread(sr, r, { thump: [80, 0.08, 0.8], scuff: [620, 0.6, 0.6, 0.05], grit: [9, 1900, 0.16, 0.14], soft: 2 }) },
  'step.gravel': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { thump: [85, 0.06, 0.4], scuff: [1700, 0.6, 0.3, 0.07], grit: [46, 2600, 0.6, 0.2], soft: 2 }) },
  'step.sand': { ...STEP, level: -39, make: (sr, r) => tread(sr, r, { thump: [70, 0.07, 0.35], scuff: [1300, 0.5, 0.7, 0.1], grit: [22, 3000, 0.08, 0.2], soft: 5 }) },
  'step.grass': { ...STEP, level: -39, make: (sr, r) => tread(sr, r, { thump: [75, 0.07, 0.5], scuff: [2300, 0.5, 0.5, 0.08], grit: [16, 4200, 0.18, 0.19], soft: 4 }) },
  'step.leaves': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { thump: [75, 0.07, 0.4], scuff: [2600, 0.5, 0.3, 0.08], grit: [38, 3700, 0.55, 0.24], soft: 3 }) },
  'step.mud': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { thump: [72, 0.09, 0.7], scuff: [520, 0.7, 0.5, 0.06], wet: [420, 0.9], soft: 3 }) },
  'step.water': { ...STEP, level: -33, make: (sr, r) => { const d = tread(sr, r, { thump: [70, 0.08, 0.25], scuff: [900, 0.5, 0.7, 0.11], wet: [650, 1.1], soft: 4 }); for (let i = 0; i < 6; i++) { const f = r.to(500, 1500); add(d, harmonics(0.05, sr, (t) => f * (1 + 6 * t), [1], (t) => exp(-t * 90) * ss(0, 0.001, t)), r.to(0.03, 0.3) * sr, r.to(0.05, 0.25)); } return d; } },
  'body.jump': { n: 4, level: -38, ref: 1.6, reach: 20, make: (sr, r) => add(shape(filter(pink(0.3 * sr, r), sr, 'band', 1200, 0.6), (t) => sin(PI * cl(t / 0.3)) ** 2, sr), puff(sr, r, 0.05, 'band', 1500, 0.8, 90), 0, 0.5) },
  'body.land': { n: 4, level: -31, ref: 1.6, reach: 30, make: (sr, r) => { const d = secs(0.4, sr); add(d, thud(sr, 78, 0.18), 0, 1); add(d, puff(sr, r, 0.12, 'band', 900, 0.6, 45), 0, 0.8); return add(d, puff(sr, r, 0.1, 'band', 1400, 0.7, 60), 0.05 * sr, 0.5); } },
  'body.fall': { n: 4, level: -29, ref: 2, reach: 35, make: (sr, r) => { const d = secs(0.9, sr); for (const [t, f, a] of [[0, 70, 1], [0.14, 92, 0.7], [0.3, 80, 0.45]]) { add(d, thud(sr, f * r.to(0.9, 1.1), 0.16), t * sr, a); add(d, puff(sr, r, 0.2, 'band', r.to(600, 1300), 0.6, 26), t * sr, a * 0.6); } return d; } },
  'body.climb': { n: 5, level: -37, ref: 1.6, reach: 20, make: (sr, r) => add(puff(sr, r, 0.25, 'band', 1100, 0.6, 18, 0.05), thud(sr, 130, 0.07), 0.1 * sr, 0.6) },
  breath: { n: 4, level: -42, ref: 1, reach: 8, make: (sr, r) => shape(filter(white(0.7 * sr, r), sr, 'band', r.to(1100, 1500), 0.9), (t) => (ss(0, 0.12, t) * ss(0.3, 0.2, t) * 0.7 + ss(0.33, 0.42, t) * ss(0.7, 0.5, t)), sr) },

  // ---- vehicles, apart from their engines (js/sound/engine.js) ----
  'door.car': { n: 3, level: -28, ref: 2, reach: 60, make: (sr, r) => { const d = secs(0.45, sr); add(d, puff(sr, r, 0.03, 'band', 2600, 1.2, 160), 0, 0.35); add(d, thud(sr, 74, 0.2), 0.02 * sr, 1.2); add(d, puff(sr, r, 0.16, 'low', 700, 0.8, 34), 0.02 * sr, 1.1); return add(d, modes(0.2, sr, [[410, 0.08, 0.15], [890, 0.05, 0.1], [2100, 0.03, 0.06]]), 0.025 * sr); } },
  'door.van': { n: 2, level: -28, ref: 2, reach: 70, make: (sr, r) => { const d = secs(1.15, sr); add(d, shape(filter(pink(0.75 * sr, r), sr, 'band', 620, 0.7), (t) => ss(0, 0.08, t) * ss(0.75, 0.68, t) * (0.7 + 0.3 * sin(TAU * 27 * t)), sr), 0, 0.8); add(d, thud(sr, 82, 0.2), 0.74 * sr, 1.1); return add(d, puff(sr, r, 0.2, 'low', 1500, 0.8, 28), 0.74 * sr, 1); } },
  'door.house': { n: 3, level: -32, ref: 2, reach: 40, make: (sr, r) => { const d = secs(0.6, sr); add(d, modes(0.1, sr, [[1900, 0.04, 0.3], [3100, 0.03, 0.2]])); add(d, thud(sr, 118, 0.16), 0.2 * sr, 0.9); return add(d, puff(sr, r, 0.12, 'low', 1100, 0.8, 45), 0.2 * sr, 0.7); } },
  starter: { n: 2, level: -28, ref: 2, reach: 60, make: (sr, r) => { const d = harmonics(0.75, sr, (t) => 210 + 26 * sin(TAU * 9 * t), [1, 0.7, 0.5, 0.5, 0.3, 0.2, 0.15, 0.1], (t) => ss(0, 0.04, t) * ss(0.75, 0.66, t) * (0.6 + 0.4 * sin(TAU * 9 * t))); return add(gain(d, 0.35), shape(filter(white(d.length, r), sr, 'band', 1500, 0.8), (t) => 0.4 * (0.5 + 0.5 * sin(TAU * 9 * t)) * ss(0, 0.03, t) * ss(0.75, 0.66, t), sr)); } },
  gear: { n: 4, level: -36, ref: 1.5, reach: 20, make: (sr, r) => add(add(secs(0.2, sr), thud(sr, 150, 0.06), 0, 0.7), modes(0.1, sr, [[1150, 0.03, 0.4], [2500, 0.02, 0.25]]), 0.004 * sr) },
  indicator: { loop: true, level: -42, ref: 1, reach: 8, make: (sr, r) => { const d = secs(0.72, sr); addLoop(d, modes(0.04, sr, [[2300, 0.012, 1], [3900, 0.008, 0.5]]), 0.02 * sr); return addLoop(d, modes(0.04, sr, [[1700, 0.012, 0.8], [3100, 0.008, 0.4]]), 0.38 * sr); } },
  bump: { n: 5, level: -23, ref: 4, reach: 120, make: (sr, r) => crash(sr, r, 0.5) },
  'bump.big': { n: 4, level: -17, ref: 5, reach: 300, make: (sr, r) => crash(sr, r, 1) },
  land: { n: 3, level: -22, ref: 3, reach: 90, make: (sr, r) => { const d = secs(0.6, sr); add(d, thud(sr, 58, 0.3), 0, 1.3); add(d, puff(sr, r, 0.25, 'low', 900, 0.7, 22), 0, 0.8); return add(d, modes(0.4, sr, [[230, 0.2, 0.15], [540, 0.14, 0.1], [1420, 0.1, 0.05]]), 0.02 * sr); } },
  scrape: { loop: true, level: -26, ref: 3, reach: 100, make: (sr, r) => { const s = seam(white(4.5 * sr, r), 0.5 * sr); filterLoop(s, sr, 'band', 2100, 0.6); const o = gain(s, 0.7); for (const f of [880, 1730, 2950]) add(o, filterLoop(seam(white(4.5 * sr, r), 0.5 * sr), sr, 'band', f, 18), 0, 1.6); const n = 14; return shape(o, (t) => 0.65 + 0.35 * sin((TAU * n * t) / 4) * sin((TAU * 23 * t) / 4), sr); } },
  // rubber that sticks and slips: a howl of a few tyres, each a little off and never steady, over the hiss of the road
  skid: { loop: true, level: -25, ref: 4, reach: 200, make: (sr, r) => {
    const sec = 4, n = seam(white((sec + 0.5) * sr, r), 0.5 * sr);
    filterLoop(n, sr, 'band', 1350, 0.8);
    gain(n, 0.4);
    for (const [hz, a] of [[905, 1], [968, 0.8], [1190, 0.45]]) {
      const p = [r() * 7, r() * 7, r() * 7], w = (t, k) => sin((TAU * k * t) / sec + p[k % 3]);
      add(n, harmonics(sec, sr, (t) => hz * (1 + 0.035 * w(t, 7) + 0.022 * w(t, 19) + 0.014 * w(t, 53)), [1, 0.7, 0.45, 0.3, 0.16, 0.08], (t) => (0.55 + 0.25 * w(t, 11) + 0.2 * w(t, 29)) * ss(0, 0.05, t) * ss(sec, sec - 0.05, t)).subarray(0, n.length), 0, 0.2 * a);
    }
    return n;
  } },
  'skid.loose': { loop: true, level: -28, ref: 3, reach: 90, make: (sr, r) => { const d = secs(3, sr), n = seam(pink(3.5 * sr, r), 0.5 * sr); filterLoop(n, sr, 'band', 700, 0.5); add(d, n, 0, 0.5); for (let i = 0; i < 700; i++) addLoop(d, puff(sr, r, 0.012, 'band', r.to(1200, 4500), 2, 480, 0.0006), r() * 3 * sr, 0.7 * r() ** 2); return d; } },
  glass: { n: 3, level: -24, ref: 3, reach: 120, make: (sr, r) => { const d = secs(1.4, sr); add(d, puff(sr, r, 0.12, 'high', 2600, 0.7, 50, 0.0008)); for (let i = 0; i < 34; i++) { const f = r.to(2200, 6800); add(d, modes(0.2, sr, [[f, 0.14, 0.5], [f * 1.63, 0.08, 0.25]]), (r() ** 2 * 1.1) * sr, 0.3 * r()); } return d; } },
  fuel: { loop: true, level: -36, ref: 1.5, reach: 20, make: (sr, r) => { const n = seam(pink(4.5 * sr, r), 0.5 * sr); filterLoop(n, sr, 'band', 1100, 0.8); return add(n, harmonics(4, sr, () => 100, [0.3, 1, 0.2, 0.6, 0.1, 0.2]).subarray(0, n.length), 0, 0.05); } },

  // ---- things in the hand, and the interface ----
  coin: { n: 4, level: -34, ref: 1.5, reach: 20, make: (sr, r) => { const f = r.to(3300, 4100), c = (g) => modes(0.5, sr, [[f * g, 0.35, 0.5], [f * g * 1.48, 0.25, 0.35], [f * g * 2.1, 0.15, 0.15]]); return series(sr, 0.7, [[0, c(1), 0.7], [0.07, c(1.06), 1], [0.17, c(1.01), 0.3]]); } },
  camera: { n: 2, level: -33, ref: 1.5, reach: 20, make: (sr, r) => series(sr, 0.25, [[0, puff(sr, r, 0.03, 'band', 3200, 1, 170), 1], [0.012, modes(0.05, sr, [[900, 0.03, 0.4], [2200, 0.02, 0.3]])], [0.075, puff(sr, r, 0.04, 'band', 2300, 1, 130), 0.8]]) },
  paper: { n: 4, level: -37, ref: 1.5, reach: 12, make: (sr, r) => { const d = secs(0.45, sr); for (let i = 0; i < 40; i++) add(d, puff(sr, r, 0.02, 'band', r.to(2000, 6500), 1.2, 260, 0.001), r.to(0.01, 0.38) * sr, 0.5 * r() ** 2); return d; } },
  'stamp.thump': { n: 2, level: -26, ref: 1.5, reach: 12, make: (sr, r) => { const d = secs(0.35, sr); add(d, thud(sr, 92, 0.14), 0, 1); add(d, puff(sr, r, 0.06, 'low', 1800, 0.8, 80), 0, 0.7); return add(d, puff(sr, r, 0.12, 'band', 2600, 0.8, 40, 0.02), 0.1 * sr, 0.15); } },
  'phone.buzz': { n: 1, level: -36, ref: 1, reach: 8, make: (sr) => harmonics(0.7, sr, () => 165, [1, 0.6, 0.5, 0.25, 0.2], (t) => (t < 0.28 ? ss(0, 0.02, t) * ss(0.28, 0.24, t) : ss(0.4, 0.42, t) * ss(0.7, 0.66, t))) },
  'ui.tap': { n: 2, level: -41, make: (sr, r) => modes(0.08, sr, [[1150, 0.035, 0.6], [2300, 0.02, 0.2]], 0.001) },
  'ui.on': { n: 1, level: -39, make: (sr) => series(sr, 0.35, [[0, modes(0.3, sr, [[784, 0.16, 0.7], [1568, 0.08, 0.15]], 0.002)], [0.07, modes(0.3, sr, [[1175, 0.2, 0.7], [2350, 0.08, 0.12]], 0.002)]]) },
  'ui.off': { n: 1, level: -39, make: (sr) => series(sr, 0.35, [[0, modes(0.3, sr, [[1175, 0.14, 0.7], [2350, 0.07, 0.12]], 0.002)], [0.07, modes(0.3, sr, [[784, 0.2, 0.7], [1568, 0.08, 0.15]], 0.002)]]) },
  'ui.no': { n: 1, level: -38, make: (sr) => series(sr, 0.4, [[0, modes(0.25, sr, [[330, 0.12, 0.8], [660, 0.08, 0.3]], 0.003)], [0.13, modes(0.25, sr, [[294, 0.16, 0.8], [588, 0.08, 0.3]], 0.003)]]) },
  'ui.tick': { n: 1, level: -42, make: (sr) => modes(0.05, sr, [[1900, 0.02, 0.6]], 0.0008) },
  'ui.beep': { n: 1, level: -34, make: (sr) => harmonics(0.14, sr, () => 880, [1, 0.1, 0.05], (t) => ss(0, 0.008, t) * ss(0.14, 0.1, t)) }, // countdown of a race
  'ui.go': { n: 1, level: -32, make: (sr) => harmonics(0.6, sr, () => 1319, [1, 0.12, 0.05], (t) => ss(0, 0.008, t) * exp(-t * 4) * ss(0.6, 0.4, t)) },
};
/* prettier-ignore */
function crash(sr, r, big) {
  const sec = 0.35 + 0.9 * big, d = secs(sec, sr);
  add(d, thud(sr, 88 - 30 * big, 0.12 + 0.16 * big), 0, 0.8 + 0.5 * big);
  add(d, puff(sr, r, 0.3, 'low', 1300 + 900 * big, 0.7, 26 - 10 * big, 0.001), 0, 0.9);
  // plastic and tin folding, piece after piece: short dull cracks, hardly a pitch
  for (let i = 0; i < 9 + 26 * big; i++) add(d, puff(sr, r, 0.09, 'band', 300 * pow(8, r()), r.to(2, 6), r.to(50, 130), 0.0008), r() ** 1.6 * sec * 0.65 * sr, 1.5 * r() ** 1.5);
  add(d, modes(0.5, sr, [[r.to(300, 420), 0.16, 0.12], [r.to(640, 900), 0.12, 0.07]]), 0.004 * sr, big);
  return shape(d, (t) => ss(sec, sec * 0.7, t), sr);
}
