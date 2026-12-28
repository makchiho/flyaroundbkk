/** a slender yellow candle in the sand, 18 cm, with its flame */
export function glassCandle(g) {
  const n = g.close ? 8 : 5;
  g.solid(false).ink('plain', 0xe8b84a, { age: 0.05 }).round([[0.0075, 0], [0.007, 0.178], [0, 0.18]], n); // prettier-ignore
  g.ink('lamp', 0xffb050, { p: 0.9 }).round([[0.001, 0.182], [0.009, 0.196], [0.006, 0.22], [0, 0.245]], n); // prettier-ignore
}
