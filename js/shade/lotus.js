// The red water lilies of Nong Han Kumphawapi as they lie on the water of the lake, for js/shade/land-water.js: leaves and flowers one by one
// near by, further off how much green and pink the eye sees over each other. Flowers of solid form stand along the boats' way: js/th/lotus-lake.
export const PIER = { E: 263679, N: 387386.6 }; // country metres of the head of the pier at Ban Diam. Everything below is counted from here, x east, z south
// the way the boats go through the flowers and back, a ring: the water is open there
const TURNS = [[-14, 30], [-4, 78], [28, 140], [86, 224], [160, 316], [204, 430], [186, 540], [104, 612], [-6, 606], [-92, 526], [-128, 420], [-104, 304], [-62, 196], [-34, 104]]; // prettier-ignore
// a point between every two, on the curve through all of them, so that it bends like a way and not like a fence
export const WAY = TURNS.flatMap((b, i) => {
  const [a, c, d] = [-1, 1, 2].map((k) => TURNS[(i + k + TURNS.length) % TURNS.length]);
  return [b, [0, 1].map((j) => (9 * (b[j] + c[j]) - a[j] - d[j]) / 16)];
});
const vec = ([x, z]) => `vec2(${x.toFixed(1)}, ${z.toFixed(1)})`;
export const LOTUS_GLSL = `
const vec2 LOTUSWAY[${WAY.length}] = vec2[${WAY.length}](${WAY.map(vec).join(', ')});
// metres to the middle of the boats' way, and to the basin before the pier
float lotusWay(vec2 p) {
  float d = length((p - vec2(6., 2.)) * vec2(1., .8)) - 34.;
  if (max(abs(p.x - 40.), abs(p.y - 320.)) > 420.) return min(d, 99.);
  for (int i = 0; i < ${WAY.length}; i++) {
    vec2 a = LOTUSWAY[i], b = LOTUSWAY[(i + 1) % ${WAY.length}] - a, q = p - a;
    d = min(d, length(q - b * clamp(dot(q, b) / dot(b, b), 0., 1.)));
  }
  return d;
}
vec3 lotusDice(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
// no derivatives, for this is called in a branch
vec4 lotusN(vec2 p, float s, float o, float foot) { return textureLod(tNoise, p / s + o, max(log2(foot * 512. / s), 0.)); }
// p: metres from the pier, x east, y south; V: towards the eye; foot: metres a pixel covers; depth of the water.
// Gives the colour (before light) and how much of the water it hides
vec4 lotus(vec2 p, vec3 V, float foot, float depth) {
  if (length(p - vec2(700., 4300.)) > 6700.) return vec4(0.);
  vec4 a = lotusN(p, 310., 0., foot), b = lotusN(p, 43., .31, foot);
  float n = lotusN(p, 6.5, .7, foot).g;
  float grow = smoothstep(.31, .45, a.g * .6 + b.r * .4) * smoothstep(.15, .8, depth) * smoothstep(2.4, 4.4, lotusWay(p) + (b.b - .5) * 4. + (n - .5) * 3.);
  if (grow < .01) return vec4(0.);
  float ny = max(V.y, .03), cot = length(V.xz) / ny;
  vec2 vh = V.xz / max(length(V.xz), 1e-4);
  const vec3 GREEN = vec3(.045, .105, .028), BRONZE = vec3(.105, .075, .032), PINK = vec3(.93, .085, .34), PALE = vec3(.97, .40, .60);
  // far off: flowers stand up and hide more of the leaves the flatter one looks
  float thick = grow * smoothstep(.18, .58, n * .5 + b.g * .5);
  float pink = 1. - exp(-thick * (.13 + .062 * min(cot, 26.))), leaf = grow * .74;
  vec4 far = vec4(mix(mix(GREEN, BRONZE, .25 + .3 * b.a), mix(PINK, PALE, .25), pink), 1. - (1. - leaf) * (1. - pink));
  float close = 1. - smoothstep(.035, .15, foot);
  if (close <= 0.) return far;
  // near by: three layers of leaves, two of flowers
  vec4 o = vec4(0.);
  for (int k = 0; k < 3; k++) {
    vec2 g = p / .56 + float(k) * vec2(.37, .71), i = floor(g), f = g - i - .5;
    vec3 h = lotusDice(i + float(k) * 71.);
    if (h.x > grow * .78) continue;
    f -= (h.yz - .5) * .18;
    float r = .27 + .13 * h.z, l = length(f), w = max(foot / .56, .01), t = atan(f.y, f.x) + 6.2832 * h.y;
    t = abs(mod(t, 6.2832) - 3.1416); // 0 at the notch
    float on = smoothstep(r + w, r - w, l) * smoothstep(.0, w / max(l, .03), t - .10 - .5 * max(0., l - r * .6));
    vec3 c = mix(GREEN, BRONZE, smoothstep(.45, 1., h.y)) * (.75 + .5 * h.z) * (1. + .22 * cos(t * 22.) * smoothstep(.02, .2, l) * (1. - w * 4.));
    c = mix(c, vec3(.13, .17, .05), smoothstep(r - .05, r, l) * .5);
    o = mix(o, vec4(c, 1.), on);
  }
  // a flower stands a hand's breadth over the water: look it up where the ray passes at that height
  vec2 q = p + vh * min(cot, 9.) * .12;
  float flat_ = smoothstep(.004, .016, foot); // right under the eye they would look like paper on the water: those of solid form stand there
  float squeeze = 1. - 1. / (1. + .45 * min(cot, 6.));
  for (int k = 0; k < 2; k++) {
    vec2 g = q / .95 + float(k) * vec2(.43, .57), i = floor(g), f = g - i - .5;
    vec3 h = lotusDice(i * 1.7 + 190. + float(k) * 37.);
    if (h.x > thick * .74 * flat_) continue;
    f -= (h.yz - .5) * .3;
    f -= vh * dot(f, vh) * squeeze;
    float r = .085 + .045 * h.y, l = length(f), w = max(foot / .95, .004), t = atan(f.y, f.x) + 6.2832 * h.z;
    float star = r * (.58 + .42 * pow(abs(cos(t * 4.)), .7)), on = smoothstep(star + w, star - w, l);
    vec3 c = mix(mix(PINK, PALE, h.z * .6), PALE, smoothstep(r, r * .3, l) * .8) * (.72 + .28 * abs(cos(t * 4.)));
    c = mix(c, vec3(.85, .55, .06), smoothstep(r * .24, r * .16, l));
    o = mix(o, vec4(c, 1.), on);
  }
  return mix(far, o, close);
}
`;
