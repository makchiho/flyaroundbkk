// The ghosts of Dan Sai as figures of the kit: on their stands, and as doubles of the dancers further off.
import { GHOSTS, mask, rags } from './mask.js';
// the pen of the kit
export const pen = (g) => ({
  sheet: (c, f, nu, nv) => g.ink('lacquer', c, { age: 0.05 }).sheet(f, nu, nv),
  tube: (c, p, n) => g.ink('lacquer', c, { age: 0.05 }).tube(p, n),
});
// the same for what they wear
export const soft = (g) => ({
  sheet: (c, f, nu, nv) => g.ink('cloth', c, { age: 0.2 }).sheet(f, nu, nv),
  tube: (c, p, n) => g.ink('cloth', c, { age: 0.2 }).tube(p, n),
});
export const fineOf = (g) => (g.close ? 1 : 0);

// ---- figures ----
// a ghost that does not dance: trousers, rags, sleeves and mask, on a foot; 1.75 m to the crown
export function dummy(g, i, foot = true, cloth = null) {
  const p = pen(g), q = soft(g), f = fineOf(g), S = GHOSTS[i % 4], C = [0x2456a0, 0x7c2f86, 0xc62a22, 0x2a8a56], [T, B] = cloth ?? [C[(i + 1) % 4], C[i % 4]]; // prettier-ignore
  if (foot) g.ink('teak', 0x4a3020, { age: 0.2 }).box(0, 0, 0, 0.8, 0.1, 0.7);
  g.push().move(0, foot ? 0.1 : 0, 0);
  for (const m of [-1, 1]) {
    q.tube(B, [[m * 0.1, 0.72, 0, 0.13], [m * 0.13, 0.4, 0.01, 0.12], [m * 0.14, 0.1, 0, 0.125], [m * 0.14, 0.06, 0, 0.1]], 10); // prettier-ignore
    p.tube(0x5a4030, [[m * 0.14, 0.05, -0.06, 0.045], [m * 0.15, 0.045, 0.06, 0.05], [m * 0.155, 0.035, 0.15, 0.03]], 7); // prettier-ignore
    // one arm up, one out: they stand as they dance
    const up = (i + (m > 0 ? 1 : 0)) % 2;
    q.tube(T, up ? [[m * 0.12, 1.38, 0, 0.075], [m * 0.3, 1.36, 0.04, 0.062], [m * 0.42, 1.56, 0.12, 0.055], [m * 0.44, 1.74, 0.16, 0.068]] : [[m * 0.12, 1.38, 0, 0.075], [m * 0.3, 1.27, 0.02, 0.062], [m * 0.44, 1.12, 0.12, 0.055], [m * 0.54, 1.06, 0.26, 0.085]], 9); // prettier-ignore
    const h = up ? [m * 0.445, 1.8, 0.17] : [m * 0.57, 1.05, 0.31];
    g.ink('lacquer', 0xb88a64).ball(...h, 0.05, 0.055, 0.045, 8);
  }
  q.tube(T, [[0, 1.0, 0, 0.18], [0, 1.25, 0, 0.19], [0, 1.4, -0.01, 0.16], [0, 1.5, -0.01, 0.07], [0, 1.7, 0, 0.06]], 12); // prettier-ignore
  rags(q, (cloth ? (i >> 2) % 2 : i) * 4 + 1, f);
  g.push().move(0, 1.742, -0.012);
  mask(p, S, f);
  g.pop().pop();
}
