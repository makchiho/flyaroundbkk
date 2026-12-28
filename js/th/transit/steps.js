// Moving stairs: how their steps look (for the skins of the stations and of the great terminal, js/lm/aphiwat). They come in
// pairs, one up and one down. Who stands on them is taken along: stairs.js
export const PACE = 0.6, // metres a second along the slope
  SLOPE = 1.72; // metres along for each metre up
const long = Math.hypot(SLOPE, 1),
  f = (x) => x.toFixed(4);
// The surface that is drawn is a smooth slope through the edges of the steps. What one sees of each step is worked out: from where the line of
// sight goes in, either the tread or the riser behind it is hit. u: metres across, v: metres up the slope, go: 1 up, -1 down; D: the line of sight;
// h: level direction in which it climbs. Returns the brightness, and how yellow
export const STEPS = `
vec2 stepAt(float u, float v, float go, vec3 D, vec2 h, vec2 fw) {
  const float L = .40, R = L / ${f(SLOPE)}, C = L * ${f(long / SLOPE)};
  float q = fract(v / C - go * fract(uTime * ${f(PACE)} / C)), blur = smoothstep(.25, .7, fw.y / C);
  vec2 p = q * vec2(L, R), d = vec2(dot(D.xz, h), D.y);
  float down = d.y < -1e-4 ? -p.y / d.y : 1e6, on = d.x > 1e-4 ? (L - p.x) / d.x : 1e6;
  bool tread = down < on;
  vec2 s = p + d * min(down, on);
  float rib = .72 + .28 * smoothstep(-.2, .2, sin(u * 420.)), fine = 1. - smoothstep(.002, .006, fw.x);
  float b = tread ? mix(1.15, .55, smoothstep(.25, 1., s.x / L)) : mix(.30, .62, clamp(s.y / R, 0., 1.));
  b *= mix(.86, rib, fine);
  float y = tread ? 1. - smoothstep(.030, .036, s.x) : 0.;
  return mix(vec2(b, y), vec2(.72, .07), blur);
}
`;
