// How one walks round a chedi: the palms together before the breast with a candle between them, the eyes on the way. Only in the page.
import { ACTS, PROP } from '../folk/acts.js';
import { AT, mix } from '../folk/pose.js';
const to = (P, name, k, ...v) => v.forEach((x, j) => (P[AT[name] + j] = mix(P[AT[name] + j], x, k)));
export function teach(name) {
  PROP[name] = ['candle', 'R'];
  ACTS[name] = (P, k) => {
    for (const [s, m] of [['L', 1], ['R', -1]]) {
      P[AT['want' + s]] = Math.max(P[AT['want' + s]], k);
      to(P, 'hand' + s, k, 0.022 * m, -0.1, 0.24);
      to(P, 'dir' + s, k, -0.12 * m, 0.72, 0.62);
      to(P, 'palm' + s, k, -m, 0, 0);
      to(P, 'out' + s, k, 0.28);
      to(P, 'grip' + s, k, 0.25, 0.12, 0.12, 0.14, 0.16);
    }
    to(P, 'head', k, 0.16, 0, 0);
  }; // prettier-ignore
}
