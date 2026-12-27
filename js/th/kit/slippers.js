// What stands beside the door of a hall: the slippers and shoes of those who are inside. Nobody goes in with them on.
const { abs, cos, floor, sin, PI } = Math;
const INK = [0x2a2a2c, 0x6a4026, 0x2f4f7e, 0xa9a498, 0x8a2f34, 0x3c5a48];
// half a sole, from the heel to the toes: [out, along]
const SOLE = [[0.018, -0.122], [0.031, -0.1], [0.032, -0.03], [0.036, 0.03], [0.044, 0.075], [0.036, 0.115], [0.016, 0.133]]; // prettier-ignore
const plan = [...SOLE, ...SOLE.map(([x, z]) => [-x, z]).reverse()];

/** n pairs side by side, the row begins at 0 and runs along +x; toes towards the wall at -z. seed: which ones */
export function slippers(g, n, seed = 1) {
  const r = (i) => {
    const v = sin(seed * 91.7 + i * 37.3) * 43758.5;
    return v - floor(v);
  };
  const hard = g.hard;
  g.solid(false);
  for (let i = 0; i < n; i++) {
    if (r(i) < 0.12) continue; // somebody has just gone home
    const c = INK[floor(r(i + 20) * INK.length)],
      thong = r(i + 40) < 0.55;
    g.at(
      i * 0.27 + (r(i + 60) - 0.5) * 0.05,
      0,
      (r(i + 80) - 0.5) * 0.1,
      180 + (r(i + 100) - 0.5) * 34,
      0.88 + 0.16 * r(i + 120),
      (g) => {
        for (const s of [-1, 1])
          g.at(s * (0.056 + 0.012 * r(i + s + 140)), 0, 0.03 * s * (r(i + 160) - 0.5), s * (4 + 12 * r(i + s + 180)), 1, (g) => {
            g.ink('plain', c, { age: 0.2, glow: 0 }).courses(plan, [[0, 0.002], [0.001, 0.02, 0.8]]); // prettier-ignore
            if (thong)
              // two straps that meet between the toes
              for (const e of [-1, 1]) g.tube([[e * 0.037, 0.012, -0.005], [e * 0.027, 0.047, 0.04], [0, 0.02, 0.088]], 4, { r: 0.0055, smooth: 2 }); // prettier-ignore
            // or one broad band over the instep
            else {
              const at = (k, z) => [cos((k / 6) * PI) * 0.045, 0.012 + sin((k / 6) * PI) * 0.05, z];
              for (let k = 0; k < 6; k++) g.quad(at(k, 0.075), at(k, 0.02), at(k + 1, 0.02), at(k + 1, 0.075));
              for (let k = 0; k < 6; k++) g.quad(at(k + 1, 0.075), at(k + 1, 0.02), at(k, 0.02), at(k, 0.075), { ao: 0.35 });
            }
          });
      },
    );
  }
  return g.solid(hard);
}
/** a number for a row that is the same every time: from where it stands */
export const seedOf = (...q) => 1 + (abs(q.reduce((a, b) => a * 7.3 + b, 0)) % 97);
