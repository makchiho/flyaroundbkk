// The rockets of Yasothon (js/th/yasothon-rockets): one that rises, one that does not.
import { TAU, add, fade, filter, secs, shape, sweep, white, pink } from '../dsp.js';
const { sin, exp, min } = Math;
const ss = (a, b, t) => ((t = min(1, Math.max(0, (t - a) / (b - a)))), t * t * (3 - 2 * t));
/** a roar that tears itself off the ground and grows thinner, over it the pipes tied to the tube: they howl, lower the farther away */
function rise(sr, r) {
  const sec = 13, o = secs(sec, sr); // prettier-ignore
  const roar = shape(sweep(white(sec * sr, r), sr, 'low', (i) => 3400 * exp((-i / sr) * 0.33) + 260, 0.8), (t) => ss(0, 0.25, t) * (0.25 + exp(-t * 0.42)) * ss(sec, 6, t), sr); // prettier-ignore
  const low = shape(
    filter(pink(sec * sr, r), sr, 'low', 150),
    (t) => ss(0, 0.4, t) * exp(-t * 0.35) * (0.75 + 0.25 * sin(t * 61 + 3 * sin(t * 23))),
    sr,
  );
  add(o, roar, 0, 0.7);
  add(o, low, 0, 2.2);
  for (let k = 0; k < 4; k++) {
    const f0 = 620 + 210 * k + r.to(-40, 40), d = secs(sec, sr); // prettier-ignore
    let p = r() * TAU;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      p += (TAU * f0 * (0.72 + 0.5 * ss(0, 1.4, t) - 0.52 * ss(1.4, 8, t)) * (1 + 0.006 * sin(t * 37 + k))) / sr;
      d[i] = (sin(p) + 0.3 * sin(2 * p)) * ss(0.1, 0.9, t) * exp(-t * 0.27) * ss(10.5, 5, t);
    }
    add(o, d, 0, 0.075);
  }
  return fade(o, 0.01 * sr, 0.5 * sr);
}
/** it hisses, spits, and thinks better of it */
function fizz(sr, r) {
  const sec = 7, d = filter(white(sec * sr, r), sr, 'band', 2600, 0.6); // prettier-ignore
  const o = shape(
    d,
    (t) => ss(0, 0.5, t) * (t < 4.2 ? 0.6 + 0.4 * sin(t * 19 + 2 * sin(t * 7)) : exp(-(t - 4.2) * 1.8) * 0.5),
    sr,
  );
  add(
    o,
    shape(filter(white(0.4 * sr, r), sr, 'low', 420), (t) => ss(0, 0.01, t) * exp(-t * 14), sr),
    4.2 * sr,
    2.4,
  ); // the last cough
  return fade(o, 0.01 * sr, 0.3 * sr);
}
export const feast = {
  'rocket.rise': { n: 2, level: -20, ref: 30, reach: 1500, make: rise },
  'rocket.fizz': { n: 1, level: -28, ref: 12, reach: 260, make: fizz },
};
