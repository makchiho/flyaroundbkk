// An old steam engine for metre gauge that stands on the siding for show: six driving wheels, a tender for wood. No particular engine is meant.
const { PI, cos, sin, abs } = Math;
const BLACK = 0x23262a, GREEN = 0x1f4a3a, RED = 0xa8281c, BRASS = 0xc89a48; // prettier-ignore
/** stands on the rails at y = 0 and looks to +z; 15.6 m long, its middle at 0 */
export function engine(g) {
  const wheel = (x, z, r, spokes = 0) =>
    g.at(x, r, z, x > 0 ? 90 : -90, 1, (g) => {
      const open = spokes && g.fine;
      g.push().tilt(90);
      g.ink('paint', RED, { age: 0.3 }).round([[r, -0.06], [r, 0.05], [r * 0.84, 0.06], [r * 0.8, 0.0]], g.sides(20, 8)); // prettier-ignore
      g.round(open ? [[r * 0.22, 0], [r * 0.2, 0.09], [0, 0.1]] : [[r * 0.82, 0.02], [0.1, 0.03], [0, 0.03]], g.sides(16, 8)); // prettier-ignore
      g.pop();
      if (open) for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI; g.beam([0, 0, 0.02], [cos(a) * r * 0.86, sin(a) * r * 0.86, 0.02], 0.05, 0.05); } // prettier-ignore
    });
  const M = (o = {}) => g.ink('paint', BLACK, { age: 0.25, ...o });
  // frame, wheels, rods, cylinders
  M().box(0, 0.62, 2.0, 1.0, 0.36, 10.6, { under: true });
  for (const s of [-1, 1]) for (const z of [-0.6, 1.0, 2.6]) wheel(s * 0.6, z, 0.64, 12); // prettier-ignore
  for (const s of [-1, 1]) for (const z of [4.6, 5.7]) wheel(s * 0.58, z, 0.36); // prettier-ignore
  g.ink('steel', 0xa8a49c, { age: 0.3 }).both((g) => g.box(0.76, 0.52, 1.0, 0.06, 0.12, 3.5, { under: true }).beam([0.82, 0.62, 1.0], [0.82, 0.72, 4.4], 0.06, 0.09)); // prettier-ignore
  M().both((g) => { g.at(0.86, 0.72, 5.1, 0, 1, (g) => g.push().tilt(90).round([[0, -0.64], [0.27, -0.62], [0.27, 0.62], [0.12, 0.66], [0, 0.66]], g.sides(16, 8)).pop()); g.box(0.95, 1.3, 1.8, 0.5, 0.05, 7.8, { under: true }); }); // prettier-ignore
  // boiler, smoke box, chimney, domes
  g.push().move(0, 1.95, 0).tilt(90);
  g.ink('paint', GREEN, { age: 0.2 }).round(
    [
      [0.7, -1.4],
      [0.7, 4.2],
    ],
    g.sides(24, 10),
  );
  M().round(
    [
      [0.75, 4.2],
      [0.75, 5.9],
      [0.66, 6.0],
      [0.3, 6.08],
      [0, 6.1],
    ],
    g.sides(24, 10),
  );
  if (g.fine)
    for (const z of [-1.2, 0.2, 1.6, 3.0])
      g.ink('bronze', BRASS).round(
        [
          [0.715, z],
          [0.715, z + 0.07],
        ],
        24,
      );
  g.pop();
  M().at(0, 2.6, 5.1, 0, 1, (g) => g.round([[0.3, 0], [0.22, 0.14], [0.2, 0.7], [0.36, 1.05], [0.36, 1.16], [0.28, 1.16], [0.2, 0.8]], g.sides(16, 8))); // prettier-ignore
  g.ink('bronze', BRASS, { age: 0.2 }).at(0, 2.58, 3.2, 0, 1, (g) => g.round([[0.34, 0], [0.3, 0.12], [0.3, 0.42], [0.2, 0.58], [0, 0.64]], g.sides(16, 8))); // prettier-ignore
  M().at(0, 2.58, 1.5, 0, 1, (g) =>
    g.round(
      [
        [0.32, 0],
        [0.28, 0.1],
        [0.28, 0.36],
        [0.16, 0.48],
        [0, 0.52],
      ],
      g.sides(14, 8),
    ),
  );
  // lamp, beam and cow-catcher
  M().box(0, 2.62, 5.92, 0.36, 0.42, 0.34).ink('lamp', 0xffe8c0).at(0, 2.84, 6.1, 0, 1, (g) => g.push().tilt(90).round([[0.15, 0], [0, 0.02]], 12).pop()); // prettier-ignore
  g.ink('paint', RED, { age: 0.3 }).box(0, 0.62, 7.3, 2.2, 0.34, 0.2, { under: true });
  if (g.fine) for (let i = -4; i <= 4; i++) g.beam([i * 0.22, 0.62, 7.4], [i * 0.1, 0.12, 8.0 - abs(i) * 0.09], 0.05, 0.05);
  // the cab with its open sides
  g.ink('paint', GREEN, { age: 0.2 }).box(0, 1.0, -2.6, 2.3, 0.12, 2.3, { under: true }).box(0, 1.1, -1.5, 2.2, 0.5, 0.06);
  g.both((g) => g.box(1.12, 1.1, -2.6, 0.06, 1.0, 2.2).box(1.12, 2.1, -1.55, 0.06, 1.0, 0.12).box(1.12, 2.1, -3.65, 0.06, 1.0, 0.12).box(0.75, 1.6, -1.5, 0.66, 1.5, 0.06)); // prettier-ignore
  M().at(0, 3.1, -2.6, 0, 1, (g) =>
    g.box(0, 0, 0, 2.6, 0.1, 2.8, { under: true }).box(0, 0.1, 0, 2.5, 0.2, 2.8, { top: [0.4, 1] }),
  );
  // the tender with its logs
  g.push().move(0, 0, -5.9);
  M().box(0, 0.62, 0, 1.6, 0.4, 3.7, { under: true });
  for (const s of [-1, 1]) for (const z of [-1.2, 0, 1.2]) wheel(s * 0.58, z, 0.4); // prettier-ignore
  g.ink('paint', GREEN, { age: 0.2 }).box(0, 1.02, 0, 2.2, 1.35, 3.8);
  g.ink('bark', 0x6a5442);
  if (g.fine) for (let i = 0; i < 12; i++) g.at(-0.85 + (i % 6) * 0.34, 2.45 + ((i / 6) | 0) * 0.27, 0.05 * (i % 3), 0, 1, (g) => g.push().tilt(90).round([[0, -1.6], [0.15, -1.6], [0.14, 1.6], [0, 1.6]], 7).pop()); // prettier-ignore
  g.pop();
}
