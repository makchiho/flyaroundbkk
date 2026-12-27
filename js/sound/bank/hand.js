// What the player does: footsteps, doors, bumps, tools, and the few sounds of the interface. Entries as in wild.js.
import { TAU, cl, mix, ss, secs, white, pink, brown, filter, filterLoop, sweep, shape, slow, add, addLoop, seam, modes, harmonics, drive, gain, peak } from '../dsp.js'; // prettier-ignore
import { series } from './tools.js';
const { sin, cos, exp, PI, pow, min, max } = Math;
/* prettier-ignore */
const puff = (sr, r, sec, type, f, q, fall, rise = 0.002) => shape(filter(white(sec * sr, r), sr, type, f, q), (t) => ss(0, rise, t) * exp(-t * fall), sr);
/* prettier-ignore */
const thud = (sr, f, sec, drop = 0.5) => harmonics(sec, sr, (t) => f * (1 + drop * exp(-t * 60)), [1, 0.15], (t) => ss(0, 0.003, t) * exp((-6 * t) / sec));
// something knocked that has no pitch: a short push of noise through broad resonances [[hz, sharpness, loudness], ...]; hard: seconds of the push
const dull = (sr, r, sec, hard, F) => {
  const push = shape(white(sec * sr, r), (t) => ss(0, 0.0012, t) * exp(-t / hard), sr),
    d = secs(sec, sr);
  for (const [f, q, g] of F) {
    const b = filter(Float32Array.from(push), sr, 'band', f * r.to(0.88, 1.13), q);
    add(d, b, 0, (g * r.to(0.8, 1.2)) / (peak(b) || 1));
  }
  return shape(d, (t) => ss(sec, sec * 0.6, t), sr);
};
// a footstep: the heel, the roll of the sole, the ball. body: what the ground answers (see dull), hard: how short the blow; rub: friction
// [hz, sharpness, loudness, seconds, how slowly it comes]; grit: loose grains [how many, hz, loudness, seconds]; ring: what sings on;
// flap: the sandal that slaps against the heel a moment later, as most people here wear them
const tread = (sr, r, { body, hard = 0.006, long = 0.12, rub, grit, ring, flap = 0 }) => {
  const d = secs(0.46, sr),
    toe = r.to(0.06, 0.1);
  for (const [at, a] of [
    [0.004, 1],
    [0.004 + toe, r.to(0.35, 0.65)],
  ]) {
    add(d, dull(sr, r, long, hard * r.to(0.85, 1.3), body), at * sr, a);
    if (rub) {
      const [f, q, g, sec, slow] = rub,
        fall = sec * r.to(0.8, 1.2);
      add(d, shape(filter(white((slow + fall * 3) * sr, r), sr, 'band', f * r.to(0.85, 1.2), q), (t) => ss(0, slow, t) * exp(-max(0, t - slow) / (fall * 0.6)) * ss(slow + fall * 3, slow + fall * 1.5, t), sr), at * sr, g * a); // prettier-ignore
    }
    if (ring) add(d, modes(0.35, sr, ring.map(([f, t, g]) => [f * r.to(0.98, 1.02), t, g * a])), at * sr); // prettier-ignore
  }
  if (grit)
    for (let i = 0; i < grit[0]; i++)
      add(d, puff(sr, r, 0.012, 'band', grit[1] * pow(2, r.to(-0.9, 0.9)), 2.2, r.to(350, 900), 0.0006), (0.004 + r() ** 1.3 * grit[3]) * sr, grit[2] * r() ** 2); // prettier-ignore
  if (flap && r() < 0.8)
    add(d, dull(sr, r, 0.05, 0.004, [[1300, 0.8, 0.8], [2900, 0.9, 0.5]]), r.to(0.15, 0.2) * sr, flap * r.to(0.4, 1)); // prettier-ignore
  return d;
};
// air shut in under water and let go: a short tone that climbs
const bubble = (sr, r, f, sec) => harmonics(sec * 3, sr, (t) => f * (1 + (0.12 * t) / sec), [1], (t) => ss(0, 0.0015, t) * exp(-t / (sec * 0.6)) * ss(sec * 3, sec * 2, t)); // prettier-ignore
const STEP = { n: 7, ref: 1.6, reach: 26 };
/* prettier-ignore */
export const hand = {
  'step.asphalt': { ...STEP, level: -37, make: (sr, r) => tread(sr, r, { body: [[170, 1, 0.8], [520, 0.9, 0.7], [1500, 0.8, 0.35]], hard: 0.005, rub: [2100, 0.7, 0.22, 0.04, 0.006], grit: [9, 3600, 0.3, 0.13], flap: 0.35 }) },
  'step.concrete': { ...STEP, level: -37, make: (sr, r) => tread(sr, r, { body: [[190, 1, 0.75], [640, 0.9, 0.7], [1800, 0.8, 0.4]], hard: 0.0045, rub: [2400, 0.8, 0.2, 0.035, 0.005], grit: [5, 4200, 0.25, 0.1], flap: 0.4 }) },
  'step.tile': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { body: [[230, 1.1, 0.6], [900, 1, 0.8], [2300, 0.9, 0.55]], hard: 0.003, long: 0.09, rub: [3200, 0.9, 0.1, 0.02, 0.004], ring: [[1250, 0.045, 0.07], [2700, 0.03, 0.05]], flap: 0.6 }) },
  'step.wood': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { body: [[135, 4, 0.8], [290, 5, 0.9], [610, 4.5, 0.55], [1250, 2, 0.25]], hard: 0.007, long: 0.2, rub: [1500, 0.8, 0.1, 0.03, 0.005], flap: 0.25 }) },
  // a mat of split bamboo on canes: soft, hollow, and it gives with a crackle
  // a bare foot on rock with water running over it: a soft pat, no heel, a little water pressed aside
  'step.wet': { ...STEP, level: -38, make: (sr, r) => {
    const d = tread(sr, r, { body: [[140, 0.9, 0.7], [420, 0.8, 0.6], [1100, 0.8, 0.25]], hard: 0.012, rub: [2300, 0.5, 0.22, 0.07, 0.015] });
    for (let i = 0; i < 7; i++) add(d, bubble(sr, r, r.to(900, 2600), r.to(0.01, 0.025)), r.to(0.03, 0.25) * sr, 0.16 * r() ** 1.2);
    return d;
  } },
  'step.bamboo': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { body: [[118, 3, 0.7], [255, 4, 0.8], [470, 5, 0.5]], hard: 0.014, long: 0.16, rub: [1900, 0.6, 0.16, 0.06, 0.02], grit: [16, 1500, 0.55, 0.16] }) },
  // an old plank over nothing: it knocks on its nails and complains
  'step.plank': { ...STEP, level: -35, make: (sr, r) => {
    const d = tread(sr, r, { body: [[96, 4, 0.9], [215, 5, 0.9], [520, 4, 0.5], [1100, 2, 0.2]], hard: 0.008, long: 0.26, rub: [1400, 0.8, 0.1, 0.03, 0.006] });
    if (r() < 0.6) { // stick and slip, a tone that climbs a little
      const f = r.to(330, 560), sec = r.to(0.16, 0.34), o = harmonics(sec, sr, (t) => f * (1 + (0.25 * t) / sec) * (1 + 0.02 * r.to(-1, 1)), [1, 0.7, 0.5, 0.3, 0.2], (t) => ss(0, 0.03, t) * ss(sec, sec * 0.6, t));
      const e = new Float32Array(Math.max(d.length, ((0.1 + sec) * sr) | 0) + 1); e.set(d); return add(e, o, 0.07 * sr, r.to(0.05, 0.14));
    }
    return d;
  } },
  'step.metal': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { body: [[160, 1.4, 0.5], [480, 1.4, 0.6], [1500, 1, 0.3]], hard: 0.004, rub: [2100, 0.9, 0.1, 0.02, 0.004], ring: [[430, 0.35, 0.14], [1130, 0.4, 0.1], [2060, 0.3, 0.07], [3420, 0.18, 0.04]] }) },
  'step.earth': { ...STEP, level: -38, make: (sr, r) => tread(sr, r, { body: [[115, 0.9, 0.7], [310, 0.8, 0.9], [760, 0.7, 0.3]], hard: 0.013, rub: [1100, 0.5, 0.3, 0.05, 0.014], grit: [14, 2100, 0.3, 0.17] }) },
  'step.gravel': { ...STEP, level: -34, make: (sr, r) => tread(sr, r, { body: [[130, 0.9, 0.35], [420, 0.8, 0.4]], hard: 0.01, rub: [1900, 0.5, 0.3, 0.07, 0.012], grit: [70, 2700, 1, 0.24] }) },
  'step.sand': { ...STEP, level: -39, make: (sr, r) => tread(sr, r, { body: [[95, 0.8, 0.3], [240, 0.7, 0.35]], hard: 0.02, rub: [1500, 0.35, 0.7, 0.09, 0.035], grit: [60, 3400, 0.3, 0.26] }) },
  'step.grass': { ...STEP, level: -39, make: (sr, r) => tread(sr, r, { body: [[110, 0.8, 0.45], [280, 0.7, 0.4]], hard: 0.015, rub: [2700, 0.45, 0.5, 0.08, 0.025], grit: [22, 4400, 0.4, 0.2] }) },
  'step.leaves': { ...STEP, level: -36, make: (sr, r) => tread(sr, r, { body: [[110, 0.8, 0.35], [300, 0.7, 0.3]], hard: 0.014, rub: [2700, 0.45, 0.25, 0.08, 0.02], grit: [55, 3700, 1, 0.27] }) },
  'step.mud': { ...STEP, level: -36, make: (sr, r) => {
    const d = tread(sr, r, { body: [[105, 0.9, 0.7], [270, 0.8, 0.6]], hard: 0.02, rub: [620, 0.6, 0.5, 0.06, 0.02] });
    add(d, shape(sweep(pink(0.16 * sr, r), sr, 'band', (i) => 380 * pow(4, i / (0.16 * sr)), 1.6), (t) => ss(0, 0.05, t) * ss(0.16, 0.12, t), sr), 0.17 * sr, 1.3);
    return add(d, bubble(sr, r, r.to(500, 800), 0.03), r.to(0.3, 0.33) * sr, 0.35);
  } },
  // shallow: the slap of the sole, what it throws up, the hollow that closes behind the foot, and drops that fall back
  'step.water': { ...STEP, level: -33, make: (sr, r) => {
    const d = secs(0.85, sr);
    add(d, dull(sr, r, 0.1, 0.008, [[260, 0.8, 0.7], [900, 0.7, 0.8], [2400, 0.7, 0.5]]), 0.004 * sr, 1);
    add(d, shape(sweep(white(0.4 * sr, r), sr, 'band', (i) => 1300 * pow(2.6, i / (0.4 * sr)), 0.5), (t) => ss(0, 0.018, t) * exp(-t * 11) * ss(0.4, 0.3, t) * (0.75 + 0.25 * sin(TAU * r.to(17, 19) * t)), sr), 0.012 * sr, 0.8);
    for (let i = 0; i < 9; i++) add(d, bubble(sr, r, r.to(450, 1500), r.to(0.02, 0.05)), r.to(0.05, 0.3) * sr, r.to(0.05, 0.3));
    for (let i = 0; i < 16; i++) add(d, bubble(sr, r, r.to(1600, 4800), r.to(0.006, 0.016)), (0.14 + 0.62 * r() ** 1.3) * sr, 0.22 * r() ** 1.5);
    return d;
  } },
  'body.jump': { n: 4, level: -38, ref: 1.6, reach: 20, make: (sr, r) => add(shape(filter(pink(0.3 * sr, r), sr, 'band', 1200, 0.6), (t) => sin(PI * cl(t / 0.3)) ** 2, sr), puff(sr, r, 0.05, 'band', 1500, 0.8, 90), 0, 0.5) },
  'body.land': { n: 4, level: -31, ref: 1.6, reach: 30, make: (sr, r) => { const d = secs(0.4, sr); add(d, thud(sr, 78, 0.18), 0, 1); add(d, puff(sr, r, 0.12, 'band', 900, 0.6, 45), 0, 0.8); return add(d, puff(sr, r, 0.1, 'band', 1400, 0.7, 60), 0.05 * sr, 0.5); } },
  'body.fall': { n: 4, level: -29, ref: 2, reach: 35, make: (sr, r) => { const d = secs(0.9, sr); for (const [t, f, a] of [[0, 70, 1], [0.14, 92, 0.7], [0.3, 80, 0.45]]) { add(d, thud(sr, f * r.to(0.9, 1.1), 0.16), t * sr, a); add(d, puff(sr, r, 0.2, 'band', r.to(600, 1300), 0.6, 26), t * sr, a * 0.6); } return d; } },
  'body.climb': { n: 5, level: -37, ref: 1.6, reach: 20, make: (sr, r) => add(puff(sr, r, 0.25, 'band', 1100, 0.6, 18, 0.05), thud(sr, 130, 0.07), 0.1 * sr, 0.6) },
  breath: { n: 4, level: -42, ref: 1, reach: 8, make: (sr, r) => shape(filter(white(0.7 * sr, r), sr, 'band', r.to(1100, 1500), 0.9), (t) => (ss(0, 0.12, t) * ss(0.3, 0.2, t) * 0.7 + ss(0.33, 0.42, t) * ss(0.7, 0.5, t)), sr) },

  // ---- vehicles, apart from their engines (js/sound/engine.js) ----
  // sheet metal with felt behind it, the air pressed out by the seal, the lock in two clicks
  'door.car': { n: 4, level: -30, ref: 2, reach: 60, make: (sr, r) => {
    const d = secs(0.5, sr);
    add(d, dull(sr, r, 0.03, 0.003, [[2300, 1.6, 0.7], [4100, 1.4, 0.4]]), 0, 0.3);
    add(d, dull(sr, r, 0.34, 0.012, [[78, 1.8, 1], [165, 2, 0.9], [330, 1.8, 0.65], [720, 1.3, 0.35], [1700, 1, 0.14]]), 0.022 * sr, 1);
    add(d, shape(filter(pink(0.12 * sr, r), sr, 'band', 900, 0.5), (t) => ss(0, 0.01, t) * exp(-t * 34), sr), 0.018 * sr, 0.7);
    return add(d, dull(sr, r, 0.05, 0.003, [[1500, 2.4, 0.8], [2900, 2, 0.5]]), r.to(0.045, 0.06) * sr, 0.3);
  } },
  // rolls in its rail, meets the stop, and the lock draws it in
  // wipers on wet glass, up and back: the rubber turns over, slides, hums a little; the motor behind the dashboard
  'car.wiper': { n: 2, level: -37, ref: 1, reach: 12, make: (sr, r, k) => {
    const T = 0.62, on = (t) => ss(0.02, 0.12, t) * ss(T, T - 0.1, t), f = k ? 1250 : 1500,
      rub = shape(filter(white(0.7 * sr, r), sr, 'band', f, 1.1), (t) => on(t) * (0.55 + 0.45 * sin((PI * t) / T)), sr),
      motor = harmonics(0.7, sr, (t) => 88 + 9 * sin((PI * t) / T), [1, 0.5, 0.35, 0.2], (t) => 0.16 * on(t));
    add(rub, motor); add(rub, dull(sr, r, 0.09, 0.006, [[210, 2, 1], [560, 3, 0.5]]), 0, 0.5);
    return rub;
  } },
  'door.van': { n: 3, level: -30, ref: 2, reach: 70, make: (sr, r) => {
    const d = secs(1.35, sr), at = r.to(0.68, 0.78);
    add(d, shape(add(filter(pink(at * sr, r), sr, 'band', 480, 0.6), filter(white(at * sr, r), sr, 'band', 1900, 0.8), 0, 0.12), (t) => ss(0, 0.12, t) * (0.35 + 0.65 * (t / at)) * ss(at, at - 0.02, t) * (0.75 + 0.25 * sin(TAU * (14 + 16 * t) * t)), sr), 0, 0.8);
    add(d, dull(sr, r, 0.4, 0.014, [[70, 1.8, 1], [150, 2, 0.9], [340, 1.8, 0.7], [800, 1.3, 0.4], [1900, 1, 0.18]]), at * sr, 1.2);
    return add(d, dull(sr, r, 0.05, 0.003, [[1300, 2.2, 0.8], [2600, 2, 0.5]]), (at + 0.07) * sr, 0.35);
  } },
  // the handle, then wood on wood
  'door.house': { n: 4, level: -34, ref: 2, reach: 40, make: (sr, r) => {
    const d = secs(0.75, sr), at = r.to(0.19, 0.26);
    add(d, dull(sr, r, 0.05, 0.003, [[1500, 2.4, 0.7], [3000, 2, 0.4]]), 0, 0.3);
    add(d, dull(sr, r, 0.3, 0.009, [[120, 2, 1], [245, 2.2, 0.9], [520, 2, 0.6], [1100, 1.4, 0.3]]), at * sr, 1);
    return add(d, dull(sr, r, 0.04, 0.002, [[1900, 2.4, 0.7], [3400, 2, 0.4]]), (at + 0.03) * sr, 0.35);
  } },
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
