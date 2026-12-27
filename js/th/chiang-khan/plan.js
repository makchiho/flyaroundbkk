// Where the houses of the old street stand: for the street itself and for its market in the evening (../chiang-khan-street).
import { hash } from '../../land/noise.js';
import { KINDS } from './house.js';
const { hypot, atan2, PI, abs } = Math;
export const STREET = [[-300.9, 33.2], [-262.8, 25.7], [-236.7, 20.7], [-146.8, 1.8], [-96.5, -3.6], [-49, -2.7], [0, 0], [68.9, 6.9], [121.9, 17.9], [169.3, 24.2], [188.2, 25.9], [276.5, 35.8], [320.5, 37.4]]; // prettier-ignore
export const SOIS = [
  [-236.7, 1],
  [-146.8, 1],
  [-96.5, 1],
  [-49, 1],
  [0, 1],
  [68.9, 1],
  [121.9, 1],
  [169.3, 1],
  [276.5, 0],
]; // x, side (1 inland, 0 both)
export const FRONT = 4.6; // from the middle of the street to the houses
const TONES = [0x967049, 0x805a3c, 0xab8a5e, 0x705039, 0x978064, 0x896548, 0xa29079, 0x664733];
/** a ruler along a line: so many metres on, so many aside (+ towards +z) */
export const ruler = (L) => {
  const S = [0];
  for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const at = (s, off = 0) => {
    let i = 1;
    while (i < L.length - 1 && S[i] < s) i++;
    const [a, b] = [L[i - 1], L[i]], l = S[i] - S[i - 1], u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, t = s - S[i - 1]; // prettier-ignore
    return [a[0] + u * t - v * off, a[1] + v * t + u * off, (atan2(-v, u) * 180) / PI];
  };
  return { at, long: S[S.length - 1], S };
};
/** [x, y, z, turn] so many metres along the street and aside of it, on the land */
export const placer =
  (P, R) =>
  (s, off, face = 0) => {
    const [x, z, a] = R.at(s, off);
    return [x, P.ground(x, z), z, a + face];
  };
export function lay(here) {
  const R = ruler(STREET);
  const spot = SOIS.map(([x, one]) => { let s = 0; while (R.at(s)[0] < x) s += 0.5; return [s, one]; }); // prettier-ignore
  // ---- the houses ----
  const rows = KINDS.map(() => []), lots = []; // prettier-ignore
  for (const side of [-1, 1]) {
    let s = side < 0 ? 4 : 6, i = 0, last = -1; // prettier-ignore
    while (s < R.long - 6) {
      i++;
      const q = hash(i * 3.7, side * 5 + 9);
      let k = Math.floor(q * KINDS.length);
      if (k === last) k = (k + 3) % KINDS.length;
      const sx = 0.92 + 0.2 * hash(i, 3 + side), w = KINDS[k].w * sx, cut = spot.find(([c, one]) => (side > 0 || !one) && abs(s + w / 2 - c) < w / 2 + 2.4); // prettier-ignore
      if (cut) {
        s = cut[0] + 2.5;
        continue;
      }
      last = k;
      const m = s + w / 2, back = 0.35 * hash(i, 11 + side), sy = 0.95 + 0.13 * hash(i, 17 + side); // prettier-ignore
      const [x, y, z, turn] = here(m, side * (FRONT + back), side < 0 ? 0 : 180);
      rows[k].push([
        x,
        y + 0.02,
        z,
        turn,
        [sx, sy, 0.92 + 0.14 * hash(i, 23)],
        TONES[Math.floor(hash(i, 29 + side) * TONES.length)],
        0.6 * hash(i, 31),
      ]);
      lots.push({ s: m, side, k, w, off: FRONT + back, i });
      // here and there a gap with a gate and a garden behind
      s += w + (hash(i, 41 + side) < 0.1 ? 2.6 : 0.06);
    }
  }
  return { rows, lots, spot };
}
