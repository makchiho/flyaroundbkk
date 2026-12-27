// What people here look like: hair nearly black, skin from light to dark brown, clothes for 33 degrees. Colours as on a screen, 0xRRGGBB.
// A colour replaces the MEAN of its region; folds, strands and blush of the picture stay. -1 leaves the figure as it was painted
export const HAIR = [0x1a1512, 0x14110f, 0x211a16, 0x2a201a, 0x181414],
  GREY = [0x6d6864, 0x8f8a85, 0x4a4542],
  SKIN = [0xe6b08c, 0xdaa27c, 0xcd936b, 0xbf845c, 0xae744e, 0x996342, 0x835236],
  TOP = [0xf0ede4, 0xe9e4d6, 0x9cb9cf, 0x5f86a8, 0xd9b45a, 0xc96f57, 0x7f9a78, 0x33475c, 0xe3b7b0, 0x8c4a4a, 0xb8c7b0, 0x3c3c40],
  LEGS = [0x2f3f58, 0x46566e, 0x8a8068, 0xb9ab8e, 0x2b2b2f, 0x5a5348, 0x6f7f92];
/** the light a colour means: 0..1 red, green, blue */
export const light = (c) => [16, 8, 0].map((s) => (((c >> s) & 255) / 255) ** 2.2);
/** one person's colours [hair, skin, top, legs]; r: a function that gives numbers 0..1; old: 0..1 how grey */
export function looks(r, old = 0) {
  const one = (a) => a[Math.min(Math.floor(r() * a.length), a.length - 1)];
  return [one(r() < old ? GREY : HAIR), one(SKIN), one(TOP), one(LEGS)];
}
/**
 * dressed(colour, mask, hair, skin, top, legs): colours with 1 behind them, or 0 for "leave it"; uTones: the means (tones() below).
 * The mask: hair red, skin green, top blue, trousers red and blue together
 */
export const DRESS_GLSL = `
uniform vec3 uTones[4];
vec3 dressed(vec3 a, vec3 m, vec4 hair, vec4 skin, vec4 top, vec4 legs) {
  const vec3 Y = vec3(.25, .6, .15);
  float l = dot(a, Y), b = min(m.r, m.b);
  a = mix(a, a / max(uTones[1], vec3(.004)) * skin.rgb, m.g * skin.a);
  a = mix(a, min(l / max(dot(uTones[0], Y), .004), 3.) * hair.rgb, clamp(m.r - b, 0., 1.) * (1. - m.g) * hair.a);
  a = mix(a, min(l / max(dot(uTones[2], Y), .004), 1.8) * top.rgb, clamp(m.b - b, 0., 1.) * top.a);
  return mix(a, min(l / max(dot(uTones[3], Y), .004), 1.8) * legs.rgb, b * legs.a);
}`;
/** for the corners of a crowd: a colour out of one number of a person */
export const UNPACK_GLSL = `vec4 unpacked(float c) { return c < 0. ? vec4(0.) : vec4(pow(vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255., vec3(2.2)), 1.); }`;
export const tones = (h) => ['hair', 'skin', 'top', 'legs'].map((k) => h.tones?.[k] ?? [0.5, 0.5, 0.5]);
