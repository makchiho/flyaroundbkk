// Rice by the calendar. The picture from space was taken in the dry season; in the rains every paddy stands in water, then in green. s: how far the
// field has come by its picture (stage() in paint.js), seed: its own number, 0 to 1. From November on the picture is right again.
export const rice = (s, seed, month) =>
  month === 7
    ? 0.17 + 0.22 * seed
    : month === 8
      ? 0.27 + 0.24 * seed
      : month === 9
        ? 0.47 + 0.22 * seed
        : month === 10
          ? 0.54 + 0.3 * seed
          : s;
// the same for the fields worked out in the shader
export const RICE_GLSL = `
uniform float uMonth;
float rice(float s, float seed) {
  return uMonth < 6.5 || uMonth > 10.5 ? s : uMonth < 7.5 ? .17 + .22 * seed : uMonth < 8.5 ? .27 + .24 * seed : uMonth < 9.5 ? .47 + .22 * seed : .54 + .3 * seed;
}
`;
