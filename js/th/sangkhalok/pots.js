// What came out of the kilns: dishes with fish, flowers and wheels under the glaze, bottles, covered boxes, and the tubes of clay they stood on.
// The painting is no picture file: strokes of a brush worked out in the shader, for whoever bends down over a dish.
import { M } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
const { sin, cos, PI } = Math;
export const LEAN = 52; // how far the dishes on show are tilted towards the eye, in degrees
/** the dishes on show: [x, y, z, radius, painting]; 0 two fish, 1 one fish, 2 flower, 3 wheel, 4 celadon with carved petals. All look to -z */
const at = 1.5 + 0.98;
export const DISHES = [
  [-11.2, at, 3.35, 0.15, 4],
  [-8.9, at, 3.35, 0.14, 2],
  [-6.6, at, 3.35, 0.155, 1],
  [-0.6, at + 0.02, 3.3, 0.19, 0],
  [3.2, at, 3.35, 0.145, 3],
  [5.5, at, 3.35, 0.15, 4], // prettier-ignore
];
const c = cos((LEAN * PI) / 180), s = sin((LEAN * PI) / 180); // prettier-ignore
const num = (v) => v.toFixed(4);
export const skin = {
  glsl: `
float dab(float d, float w, float e) { return smoothstep(e, -e, abs(d) - w); }
vec2 swing(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
// a fish drawn with a few strokes, its head to +x, 1 long to each side: how much iron lies here
float fish(vec2 p, float e) {
  p.y += .10 * sin(p.x * 2.4 + .6);
  float t = clamp((p.x + .62) / 1.5, 0., 1.), body = .30 * pow(sin(3.1416 * pow(t, .72)), .8), on = step(-.62, p.x) * step(p.x, .88);
  float a = dab(abs(p.y) - body, .022 + .014 * t, e) * on, in_ = smoothstep(e, -e, abs(p.y) - body + .04) * on;
  // the head is parted off by a bow, with an eye; the scales are a net of quick strokes
  a = max(a, dab(length(p - vec2(.98, 0.)) - .46, .018, e) * in_);
  a = max(a, dab(length(p - vec2(.70, .07)) - .045, .016, e));
  float trunk = in_ * step(p.x, .50);
  vec2 q = vec2(p.x + p.y, p.x - p.y) * 7.;
  a = max(a, trunk * .75 * max(dab(fract(q.x) - .5, .09, e * 7.), dab(fract(q.y) - .5, .09, e * 7.)));
  // tail and fins: fans of strokes
  vec2 k = p + vec2(.60, 0.);
  float r = length(k), w = atan(k.y, -k.x), fan = smoothstep(.62, .56, abs(w)) * smoothstep(.44, .40, r + .05 * cos(w * 5.)) * step(.03, r);
  a = max(a, fan * (.35 + .65 * dab(fract(w * 5.) - .5, .16, e * 5. / max(r, .1))));
  k = p - vec2(.02, .26);
  a = max(a, dab(fract((k.x + k.y * .5) * 9.) - .5, .16, e * 9.) * smoothstep(e, -e, abs(k.x + k.y * .4) - .26 + k.y) * step(0., k.y) * step(k.y, .20));
  k = p - vec2(.12, -.27);
  a = max(a, dab(fract((k.x - k.y * .8) * 9.) - .5, .16, e * 9.) * smoothstep(e, -e, abs(k.x - k.y * .6) - .16) * step(k.y, 0.) * step(-.16, k.y));
  return clamp(a, 0., 1.);
}
// the painting of a dish. p: -1..1 over it; e: a pixel. x: iron, y: how deep it is carved
vec2 paint(vec2 p, float kind, float e, vec4 n) {
  float r = length(p), w = atan(p.y, p.x), a = 0., cut = 0.;
  r += (n.r - .5) * .018; // a hand, not a compass
  if (kind > 3.5) {
    // celadon: petals cut with a knife all round, a flower scratched into the middle
    float m = fract(w * 16. / 6.2832) - .5, tip = .90 - .14 * (1. - sqrt(max(0., 1. - 4. * m * m)));
    cut = max(dab(r - tip, .012, e) * step(.5, r), dab(abs(m) - .47, .05, e * 3.) * step(.52, r) * step(r, tip));
    cut = max(cut, dab(r - .50, .014, e));
    cut = max(cut, dab(r - .19 - .17 * abs(cos(w * 3.)), .012, e));
    return vec2(0., cut);
  }
  a = max(max(dab(r - .95, .014, e), dab(r - .90, .008, e)), max(dab(r - .60, .010, e), dab(r - .565, .006, e)));
  // sprigs round the side
  float m = fract(w * 9. / 6.2832) - .5, u = m * .70 * r * 1.6, v = (r - .75) / .13;
  // each a curl of stem with leaves to both sides of it, full where the brush was set down
  float su = u - .10 * sin(v * 2.6), side = sign(su), lv = v * 2.1 + .5 * step(0., side) - abs(su) * 3.6, lk = fract(lv) - .5;
  float stem = dab(su, .010, e), leaf = smoothstep(e, -e, abs(lk) * .16 - .060 * sin(3.1416 * clamp(abs(su) / .17, 0., 1.)));
  a = max(a, max(stem, leaf * step(.012, abs(su)) * step(abs(su), .17)) * smoothstep(.95, .86, abs(v)));
  if (kind < .5) {
    // two fish, each after the other's tail
    a = max(a, fish(swing(p - vec2(0., .24), .22) / vec2(.46, -.46), e / .46) * step(r, .55));
    a = max(a, fish(swing(-p - vec2(0., .24), .22) / vec2(.46, -.46), e / .46) * step(r, .55));
  } else if (kind < 1.5) a = max(a, fish(swing(p, -.12) / .52, e / .52) * step(r, .55));
  else if (kind < 2.5) {
    float k = abs(fract(w * 11. / 6.2832) - .5), l = r / .46;
    a = max(a, dab(k - .46 * sqrt(max(0., 1. - pow(abs(l * 2. - 1.25), 2.) * .9)), .05, e * 4.) * step(.18, r) * step(r, .48));
    a = max(a, max(dab(r - .16, .014, e), step(r, .15) * dab(fract((p.x + p.y) * 11.) - .5, .15, e * 11.)));
  } else {
    float k = fract((w + r * 5.5) * 7. / 6.2832) - .5;
    a = max(a, smoothstep(.17, .11, abs(k)) * step(.10, r) * step(r, .50));
    a = max(a, dab(r - .07, .03, e));
  }
  // the brush runs dry
  return vec2(a * (.62 + .50 * n.g), 0.);
}`,
  main: `
  if (id == ${M.glaze} && vX.x > .5) {
    vec4 dish = vec4(0.); float kind = -1.;
    ${DISHES.map(([x, y, z, r, k]) => `if (distance(vL, vec3(${num(x)}, ${num(y)}, ${num(z)})) < ${num(r * 1.12)}) { dish = vec4(${num(x)}, ${num(y)}, ${num(z)}, ${num(r)}); kind = ${num(k)}; }`).join('\n    ')}
    if (kind > -.5) {
      vec3 d = vL - dish.xyz;
      vec2 p = vec2(-d.x, d.y * ${num(s)} + d.z * ${num(c)}) / dish.w;
      vec4 n = textureLod(tNoise, p * .11 + kind * .23, 0.);
      vec2 a = paint(p, kind, px / dish.w * .8 + .004, n);
      float inside = smoothstep(1.01, .99, length(p));
      vec3 iron = mix(vec3(.060, .040, .030), vec3(.16, .085, .040), n.b);
      alb = mix(alb, iron, a.x * inside * .93);
      alb *= mix(1., .55, a.y * inside);
      alb *= .90 + .18 * n.a;
      // where the glaze has pooled, and the fine net of cracks in it
      alb *= 1. - .16 * smoothstep(.40, .0, abs(length(p) - .52));
      vec4 k1 = textureLod(tNoise, p * .55 + kind, 0.);
      float crack = min(abs(k1.r - .5), abs(k1.g - .5));
      alb *= 1. - .22 * smoothstep(.010, .002, crack) * smoothstep(.0016, .0004, px);
    }
  }
`,
};
/** the grey-green of celadon, the ground of painted wares, iron brown, raw clay */
export const CELADON = 0x7f9a78, PALE = 0xb9b7a4, BROWN = 0x4a2c18, CLAY = 0x9a8570; // prettier-ignore
/** a dish r wide from the middle to the rim, lying; own: painted by the skin */
export function dish(g, r, colour = PALE, own = false) {
  g.ink('glaze', colour, { p: own ? 1 : 0, age: 0.1 });
  g.round([[0.36, 0], [0.38, 0.05], [0.72, 0.17], [0.97, 0.33], [1, 0.36], [0.97, 0.365], [0.7, 0.21], [0.4, 0.1], [0, 0.075]].map(([a, y]) => [a * r, y * r]), own ? 56 : 24, { least: own ? 48 : 5 }); // prettier-ignore
}
export function bowl(g, r, colour = CELADON) {
  g.ink('glaze', colour, { age: 0.2 });
  g.round([[0.4, 0], [0.42, 0.12], [0.78, 0.42], [0.98, 0.86], [1, 0.9], [0.95, 0.89], [0.72, 0.46], [0.3, 0.2], [0, 0.18]].map(([a, y]) => [a * r, y * r]), 16); // prettier-ignore
}
const turned = (g, h, P, colour, n = 20) => g.ink('glaze', colour, { age: 0.2 }).round(P.map(([r, y]) => [r * h, y * h]), n); // prettier-ignore
/** a bottle with two ears at its shoulder */
export function bottle(g, h, colour = BROWN) {
  turned(g, h, [[0.2, 0], [0.22, 0.04], [0.33, 0.3], [0.34, 0.42], [0.25, 0.6], [0.09, 0.72], [0.075, 0.86], [0.13, 0.97], [0.14, 1], [0.11, 1], [0.06, 0.88]], colour); // prettier-ignore
  g.both((g) => g.tube([[0.09 * h, 0.78 * h, 0, 0.022 * h], [0.19 * h, 0.77 * h, 0, 0.024 * h], [0.23 * h, 0.66 * h, 0, 0.022 * h], [0.21 * h, 0.6 * h, 0, 0.018 * h]], 7)); // prettier-ignore
}
/** a covered box, its lid like a mangosteen */
export function box(g, h, colour = PALE) {
  turned(
    g,
    h,
    [
      [0.3, 0],
      [0.33, 0.04],
      [0.56, 0.24],
      [0.58, 0.42],
      [0.56, 0.44],
    ],
    colour,
  );
  turned(
    g,
    h,
    [
      [0.57, 0.45],
      [0.58, 0.5],
      [0.46, 0.7],
      [0.2, 0.82],
      [0.12, 0.84],
      [0.1, 0.92],
      [0.13, 1],
      [0, 1.02],
    ],
    BROWN,
  );
}
/** a tube of clay that a pot stood on, h high; its foot was pushed into the sand */
export function stand(g, h = 0.26, colour = CLAY) {
  g.ink('plain', colour, { age: 0.4 });
  g.round([[0.062, 0], [0.05, 0.05], [0.046, h * 0.6], [0.06, h - 0.012], [0.062, h], [0.044, h], [0.036, h - 0.05], [0, h - 0.06]], 11); // prettier-ignore
}
/** bowls that sank into one another in too hot a fire and were thrown away */
export function waster(g, seed = 1, n = 6) {
  const r = dice(seed);
  let y = 0;
  g.push();
  for (let i = 0; i < n; i++) {
    g.move((r() - 0.5) * 0.02, y ? 0.036 : 0, (r() - 0.5) * 0.02).tilt((r() - 0.4) * 9);
    y = 1;
    bowl(g, 0.085 + 0.01 * r(), [0x6d7f62, 0x5f6a50, 0x7c7a5c][(r() * 3) | 0]);
  }
  g.pop();
}
/** a sherd: a bent piece with a sharp edge, some 7 cm; its colour comes from the copy */
export function sherd(g, colour, form) {
  const P = [[[-0.05, -0.02], [0.03, -0.035], [0.05, 0.02], [-0.01, 0.045]], [[-0.03, -0.04], [0.045, -0.01], [-0.01, 0.05]], [[-0.055, 0], [-0.01, -0.035], [0.05, -0.02], [0.03, 0.03], [-0.03, 0.028]]][form]; // prettier-ignore
  g.solid(false).ink('glaze', colour, { age: 0.5 });
  const up = ([x, z]) => 0.02 - 5 * (x * x + z * z);
  for (let i = 1; i + 1 < P.length; i++) {
    const [a, b, c] = [P[0], P[i], P[i + 1]].map(([x, z]) => [x, up([x, z]), z]);
    g.tri(a, c, b, { E: false });
  }
  if (g.fine) {
    g.ink('plain', 0xb59c82, { age: 0.3 });
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = up(p), b = up(q); g.quad([q[0], b - 0.007, q[1]], [p[0], a - 0.007, p[1]], [p[0], a, p[1]], [q[0], b, q[1]], { E: false }); }); // prettier-ignore
  }
}
