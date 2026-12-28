// Beaten silver, for the street of the smiths and for their temple (../silver-temple)
const { sin, cos, PI } = Math;
export const SILVER = 0xd2d6dc, PALE = 0xe6e8ec; // prettier-ignore
/** a disc of beaten silver R across half its width, in the plane z = 0, looking to +z */
export const disc = (g, R) => {
  g.push().tilt(90).round([[1, 0], [0.95, 0.07], [0.65, 0.01], [0.6, 0.06], [0.25, 0.02], [0.2, 0.08], [0, 0.09]].map(([a, b]) => [a * R, b * R]), g.close ? 24 : 10).pop(); // prettier-ignore
  if (g.close) for (let i = 0; i < 12; i++) g.ball(sin((i * PI) / 6) * R * 0.8, cos((i * PI) / 6) * R * 0.8, 0.03 * R, R * 0.09, R * 0.09, R * 0.05, 6); // prettier-ignore
};
