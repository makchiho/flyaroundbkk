// A dragon jar of Ratchaburi, a metre high at scale 1: brown glaze, a yellow dragon in relief once round the belly. o.claw: false leaves one foot a claw short.
const { sin, cos, PI, min } = Math;
const BODY = [[0.2, 0], [0.24, 0.03], [0.34, 0.22], [0.405, 0.45], [0.42, 0.62], [0.385, 0.78], [0.3, 0.88], [0.265, 0.92], [0.3, 0.97], [0.31, 1], [0.27, 1], [0.24, 0.92], [0.28, 0.84]]; // prettier-ignore
const wide = (y) => { for (let i = 1; i < 9; i++) if (y <= BODY[i][1]) { const [a, b] = [BODY[i - 1], BODY[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return 0.3; }; // prettier-ignore
export function dragonJar(g, h = 1) {
  const k = (r) => r * h,
    fine = g.close,
    at = (a, y, out = 0.008) => [k((wide(y) + out) * sin(a)), k(y), k((wide(y) + out) * cos(a))];
  g.ink('glaze', 0x5a3018, { age: 0.25 }).round(BODY.map(([r, y]) => [k(r), k(y)]), fine ? 44 : 18); // prettier-ignore
  const GOLD = 0xd89a30;
  g.ink('glaze', GOLD);
  for (const y of [0.24, 0.8]) for (let i = 0, n = fine ? 40 : 14; i < n; i++) g.ball(...at((i / n) * 2 * PI, y), k(0.013), k(0.013), k(0.013), 5); // prettier-ignore
  // the body winds from the head, that looks at whoever stands in front, once round to the tail
  const spine = (t) => [0.32 + t * 5.3, 0.55 + 0.1 * sin(t * 15 + 0.6) * (1 - 0.3 * t)],
    thick = (t) => 0.05 * min(1, 0.55 + t * 5) * (1 - t) ** 0.55 + 0.005,
    n = fine ? 90 : 26;
  g.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [a, y] = spine(t); return [...at(a, y, 0.006), k(thick(t))]; }), fine ? 8 : 4); // prettier-ignore
  if (!g.fine) return g;
  for (let i = 2; i < 62; i++) { const t = i / 66, [a, y] = spine(t), q = thick(t); g.ball(...at(a, y + q * 0.95, 0.012), k(0.008), k(0.02 * (1 - t * 0.6)), k(0.008), 4); } // prettier-ignore
  // four feet of five claws
  for (const t of [0.13, 0.24, 0.55, 0.68]) {
    const [a, y] = spine(t), s = t === 0.24 || t === 0.68 ? 1 : -1, b = a + 0.17, z = y + s * 0.1; // prettier-ignore
    g.tube([[...at(a, y), k(0.02)], [...at(a + 0.12, y + s * 0.045), k(0.017)], [...at(b, z), k(0.014)]], 6); // prettier-ignore
    for (let i = 0; i < 5; i++) { const w = -1.2 + i * 0.6; g.tube([[...at(b, z), k(0.009)], [...at(b + 0.1 * cos(w), z + 0.04 * sin(w)), k(0.007)], [...at(b + 0.14 * cos(w), z + 0.055 * sin(w) - 0.008), k(0.002)]], 5); } // prettier-ignore
  }
  // the head
  const [a, y] = spine(0);
  g.ball(...at(a - 0.07, y + 0.012, 0.014), k(0.052), k(0.043), k(0.036), 12).ball(...at(a - 0.2, y - 0.002, 0.012), k(0.034), k(0.022), k(0.024), 9).ball(...at(a - 0.18, y - 0.04, 0.008), k(0.03), k(0.011), k(0.018), 7); // prettier-ignore
  for (const s of [0, 1]) g.tube([[...at(a - 0.02, y + 0.045), k(0.011)], [...at(a + 0.1 + s * 0.06, y + 0.1 - s * 0.03, 0.02), k(0.008)], [...at(a + 0.24, y + 0.115 - s * 0.035, 0.02), k(0.002)]], 5); // prettier-ignore
  for (let i = 0; i < 5; i++) g.tube([[...at(a - 0.02 + i * 0.03, y - 0.03), k(0.008)], [...at(a + 0.04 + i * 0.04, y - 0.085), k(0.005)], [...at(a - 0.02 + i * 0.05, y - 0.12), k(0.002)]], 4); // prettier-ignore
  g.tube([[...at(a - 0.23, y + 0.006), k(0.005)], [...at(a - 0.38, y + 0.05, 0.02), k(0.004)], [...at(a - 0.5, y + 0.02, 0.01), k(0.002)]], 4); // prettier-ignore
  g.ink('plain', 0xf4f0e0).ball(...at(a - 0.1, y + 0.03, 0.045), k(0.013), k(0.013), k(0.011), 8).ink('plain', 0x14100c).ball(...at(a - 0.112, y + 0.03, 0.055), k(0.006), k(0.008), k(0.005), 6); // prettier-ignore
  // the pearl it follows
  g.ink('glaze', 0xf0d890).ball(...at(a - 0.62, y + 0.02), k(0.026), k(0.026), k(0.016), 10);
  return g;
}
