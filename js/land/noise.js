// Small repeatable random numbers for the land: the same place always gets the same field, gully and boulder, on the page and in every worker.
export const hash = (i, j, k = 0) => {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 1540483477);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
// smooth noise, -1 to 1, about one hill and one hollow every two units
export function noise(x, y, k = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v),
    p = hash(i, j, k),
    q = hash(i + 1, j, k),
    r = hash(i, j + 1, k),
    s = hash(i + 1, j + 1, k);
  return (p + (q - p) * a + (r - p + (p - q - r + s) * a) * b) * 2 - 1;
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
// Land that is neither wood nor field (KIND.grass and scrub) is never a lawn with single trees: fields left to themselves come back as tall grass,
// then thickets, then young wood, in patches. -1 to 1.2 about: open below THICKET, bushes above it, young trees above GROVE.
// The same sums on the graphics card (js/shade/land-forest.js), so that a thicket stands where it was seen from afar.
export const THICKET = 0.06,
  GROVE = 0.3;
// more: 0 for grass, 1 for scrub, 2 in hills of which the map says nothing: most of those are wooded
export const fallow = (E, N, more = 0) => noise(E / 170, N / 170, 130) * 0.75 + noise(E / 47, N / 47, 131) * 0.5 + 0.24 * more;
export const FALLOW_GLSL = `
float hashI(ivec2 p, uint k) {
  uint h = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u ^ k * 1274126177u;
  h = (h ^ (h >> 13)) * 1103515245u;
  h = (h ^ (h >> 16)) * 1540483477u;
  return float((h ^ (h >> 15)) >> 8) / 16777216.;
}
float noiseI(vec2 p, uint k) {
  ivec2 i = ivec2(floor(p));
  vec2 u = fract(p);
  u = u * u * (3. - 2. * u);
  return mix(mix(hashI(i, k), hashI(i + ivec2(1, 0), k), u.x), mix(hashI(i + ivec2(0, 1), k), hashI(i + 1, k), u.x), u.y) * 2. - 1.;
}
float fallow(vec2 p, float more) { return noiseI(p / 170., 130u) * .75 + noiseI(p / 47., 131u) * .5 + .24 * more; }
`;
