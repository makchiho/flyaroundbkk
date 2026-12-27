// What those do who come to the shrine: they stand before the urn, palms together with the sticks of incense between them, and bow three times.
import { ACTS } from '../folk/acts.js';
import { AT, mix, slow, ss } from '../folk/pose.js';
const to = (P, name, k, ...v) => v.forEach((x, j) => (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
ACTS['before the urn'] = (P, k, t, w) => {
  const T = (t + (w.seed ?? 0) * 21) % 21; // a prayer lasts twenty-one seconds, with three bows at its end
  let bow = 0;
  for (const a of [11, 13.6, 16.2]) bow = Math.max(bow, ss(a, a + 0.8, T) * (1 - ss(a + 1.1, a + 2.1, T)));
  const up = 0.12 * ss(1, 3, T) * (1 - ss(9, 10.5, T)),
    calm = 0.005 * slow(t * 0.4 + (w.seed ?? 0) * 7);
  for (const s of ['L', 'R']) {
    const m = s === 'L' ? 1 : -1;
    P[AT['want' + s]] = k;
    to(P, 'hand' + s, 1, 0.013 * m, 0.01 + up + 0.05 * bow + calm, 0.2);
    to(P, 'dir' + s, 1, 0, 0.93, 0.32);
    to(P, 'palm' + s, 1, -m, 0, 0);
    to(P, 'out' + s, 1, 0.28);
    to(P, 'grip' + s, k, 0.12, 0, 0, 0, 0);
  }
  to(P, 'chest', k * bow, 0.42, 0, 0);
  to(P, 'head', k, 0.14 + 0.42 * bow, 0, 0);
};
