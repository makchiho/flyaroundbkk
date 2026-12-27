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
// across the ring, narrower: the way of the boat one can hire, js/th/lotus-lake/ride.js
export const SHORT = [[-62, 196], [-34, 222], [6, 236], [50, 234], [86, 224]]; // prettier-ignore
// the boats under way and the one for hire, set by js/th/lotus-lake every picture: x, z from the pier, the way they head times their metres a second
export const BOATS = new Float32Array(6 * 4);
const vec = ([x, z]) => `vec2(${x.toFixed(1)}, ${z.toFixed(1)})`;
export const LOTUS_GLSL = `
uniform vec4 uLotusBoat[6];
// slope of the water behind the boats: a V of small waves, and what the screw has stirred up; z: how much
vec3 lotusWake(vec2 p, float foot) {
  vec3 o = vec3(0.);
  for (int i = 0; i < 6; i++) {
    vec2 q = p - uLotusBoat[i].xy, f = uLotusBoat[i].zw;
    float v = length(f);
    if (v < .1) continue;
    f /= v;
    float b = 4. - dot(q, f), side = dot(q, vec2(-f.y, f.x)), w = abs(side);
    if (b < -.5 || b > 60. || w > b * .4 + 2.) continue;
    float fade = smoothstep(60., 8., b) * smoothstep(-.5, 1.5, b), arm = (w - .32 * b - .1) / (.45 + .035 * b), lam = 1.1 + b * .02;
    o.xy += normalize(vec2(-f.y, f.x) * sign(side) + f * .5) * exp(-arm * arm) * sin((w - .3 * b) * 6.2832 / lam) * fade * .16 * smoothstep(lam * .5, lam * .15, foot);
    float t = exp(-w * w / (.25 + b * .03)) * smoothstep(8., 10.5, b) * smoothstep(38., 10., b);
    o.xy += (textureLod(tNoise, q * .45, max(log2(foot * 230.), 0.)).rg - .5) * t * .5;
    o.z = max(o.z, t);
  }
  return o;
}
const vec2 LOTUSWAY[${WAY.length}] = vec2[${WAY.length}](${WAY.map(vec).join(', ')});
const vec2 LOTUSSHORT[${SHORT.length}] = vec2[${SHORT.length}](${SHORT.map(vec).join(', ')});
// metres to the middle of the boats' way, and to the basin before the pier
float lotusWay(vec2 p) {
  float d = length((p - vec2(6., 2.)) * vec2(1., .8)) - 34.;
  if (max(abs(p.x - 40.), abs(p.y - 320.)) > 420.) return min(d, 99.);
  for (int i = 0; i < ${WAY.length}; i++) {
    vec2 a = LOTUSWAY[i], b = LOTUSWAY[(i + 1) % ${WAY.length}] - a, q = p - a;
    d = min(d, length(q - b * clamp(dot(q, b) / dot(b, b), 0., 1.)));
  }
  for (int i = 0; i < ${SHORT.length - 1}; i++) {
    vec2 a = LOTUSSHORT[i], b = LOTUSSHORT[i + 1] - a, q = p - a;
    d = min(d, length(q - b * clamp(dot(q, b) / dot(b, b), 0., 1.)) + 1.2);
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
  // metres from the shore, as offshore() in land-water.js: they stand thinner towards the bank, and not everywhere as far out
  float bank = depth < 1.08 ? depth / .09 : 12. + (depth - 1.08) / .035;
  float grow = smoothstep(.31, .45, a.g * .6 + b.r * .4) * smoothstep(4., 46., bank + (b.g - .5) * 90. + (n - .5) * 24.) * smoothstep(2.4, 4.4, lotusWay(p) + (b.b - .5) * 11. + (n - .5) * 3.);
  if (grow < .01) return vec4(0.);
  float ny = max(V.y, .03), cot = length(V.xz) / ny;
  vec2 vh = V.xz / max(length(V.xz), 1e-4);
  const vec3 GREEN = vec3(.045, .105, .028), BRONZE = vec3(.105, .075, .032), PINK = vec3(.95, .075, .27), PALE = vec3(.98, .37, .50);
  // Further off: drifts of flowers with leaves and open water between them. The noise is taken as fine as a pixel is on the middle of its two
  // sides, for on flat water it is much longer than wide.
  float thick = grow * smoothstep(.18, .58, n * .5 + b.g * .5), long_ = foot * sqrt(clamp(cot, 1., 20.));
  vec2 sd = uSun.xz / max(length(uSun.xz), .1);
  float n1 = lotusN(p, 23., .13, long_).g, n2 = lotusN(p, 97., .57, long_).r, n3 = lotusN(p * vec2(1., .6), 410., .21, long_).g, fine = lotusN(p, 7.3, .41, long_).r;
  float drift = smoothstep(.40, .60, n1 * .5 + n2 * .3 + n3 * .2), open = smoothstep(.36, .47, n2 * .5 + n3 * .3 + n1 * .2);
  // the flatter one looks, the more the flowers close up over the water
  float flat2 = smoothstep(12., 110., cot);
  open = mix(open, 1., .55 * flat2);
  float full = grow * open, pink = full * mix(mix(.12, .5, flat2), 1., drift) * mix(.14, 1.25, smoothstep(3., 45., cot)) * (.45 + 1.1 * fine);
  float leaf = full * (.50 + .55 * (fine - .3));
  // the low sun lights one side of a drift
  float side = clamp(1. + (n1 - lotusN(p + sd * 3.2, 23., .13, long_).g) * 7. * (1.1 - uSun.y), .55, 1.5);
  vec3 bloom = mix(PINK, PALE, clamp(.12 + .5 * drift * fine + .5 * (a.b - .4), 0., .7));
  vec4 far = vec4(mix(mix(GREEN, BRONZE, .2 + .5 * b.a), bloom, clamp(pink / max(leaf + pink - leaf * pink, .01), 0., 1.)) * side, 1. - (1. - leaf) * (1. - min(pink, 1.)));
  // and out of them single tufts: always a few pixels wide, so there are fewer and larger ones the further one looks
  float oct = max(log2(foot * 8. / 1.1), 0.), into = smoothstep(.02, .06, foot);
  if (into > 0.) for (int k = 0; k < 2; k++) {
    float e = floor(oct) + float(k), S = 1.1 * exp2(e), w = k == 0 ? 1. - fract(oct) : fract(oct);
    vec2 g = p / S + e * vec2(.37, .71), i = floor(g), f = g - i - .5;
    vec3 h = lotusDice(i + 311. + e * 17.);
    if (h.x > full * (.14 + .82 * drift) * (.55 + .9 * fine)) continue;
    f -= (h.yz - .5) * .5;
    vec2 q = vec2(dot(f, vec2(-vh.y, vh.x)), dot(f, vh) / clamp(cot * .45, 1., 3.));
    float on = smoothstep(.18 + .08 * h.y, .10 + .04 * h.y, length(q)) * w * into * smoothstep(9., 3.5, S);
    far = mix(far, vec4(mix(PINK, PALE, h.z * .75) * (.85 + .3 * side), 1.), on);
  }
  float close = 1. - smoothstep(.06, .20, foot);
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
    vec2 s = vec2(dot(f, vec2(-vh.y, vh.x)), -dot(f, vh) / clamp(cot, 1., 6.));
    f -= vh * dot(f, vh) * squeeze;
    float r = .085 + .045 * h.y, l = length(f), w = max(foot / .95, .004), t = atan(f.y, f.x) + 6.2832 * h.z;
    float star = r * (.58 + .42 * pow(abs(cos(t * 4.)), .7)), on = smoothstep(star + w, star - w, l);
    vec3 c = mix(mix(PINK, PALE, h.z * .6), PALE, smoothstep(r, r * .3, l) * .8) * (.72 + .28 * abs(cos(t * 4.)));
    c = mix(c, vec3(.85, .55, .06), smoothstep(r * .24, r * .16, l));
    // from a boat one sees it from the side: a fan of pointed petals, a second one behind it
    float across = smoothstep(.9, 1.8, cot);
    if (across > 0.) {
      s.y += r * .42;
      float R = length(s), a = atan(s.x, s.y * 1.25) + (h.z - .5) * .3, up = smoothstep(2., 1.75, abs(a));
      // from the middle of a petal, 0, to where it meets the next, 1
      float u = abs(fract(a * 1.5 + .5) - .5) * 2., v = abs(fract(a * 1.5) - .5) * 2.;
      float A = r * 1.2 * (1. - .74 * pow(u, .8)), B = r * 1.3 * (1. - .7 * pow(v, .8));
      float fr = smoothstep(A + w, A - w, R) * up, bk = smoothstep(B + w, B - w, R) * up;
      vec3 petal = mix(mix(PINK, PALE, h.z * .5 + .1), PALE, smoothstep(r, r * .25, R) * .6) * (1. - .3 * u);
      petal = mix(PINK * .6, petal, fr);
      c = mix(c, petal, across);
      on = mix(on, max(fr, bk), across);
    }
    o = mix(o, vec4(c, 1.), on);
  }
  return mix(far, o, close);
}
`;
