// The breath of a lake at first light: a thin sheet of mist that lies on still water, drifts in rags and is gone when the sun stands high.
//   P.skin(breath({ x, z, w, d, y, high }))   middle and half sizes of the lake (an ellipse), height of the water and of the sheet above it
// It is no thing in the scene: whatever of the place lies behind it is seen through it, the water too. No draw call, eighteen reads a pixel and
// only while there is any.
const f = (x) => Number(x).toFixed(3);
export const breath = ({ x, z, w, d, y, high = 2 }) => ({
  glsl: `
uniform vec3 uDay;
float rags(vec3 q) {
  vec2 a = q.xz * .021 + vec2(uTime * .0016, uTime * .0007), b = q.xz * .083 - vec2(uTime * .0022, 0.) + q.y * .05;
  float n = textureLod(tNoise, a, 0.).r * .62 + textureLod(tNoise, b, 0.).g * .38;
  float h = (q.y - ${f(y)}) / ${f(high)}, m = length((q.xz - vec2(${f(x)}, ${f(z)})) / vec2(${f(w)}, ${f(d)}));
  // tufts stand up where it is thick
  return smoothstep(.42, .62, n) * smoothstep(1., .1, h / (.35 + 1.3 * smoothstep(.42, .7, n))) * smoothstep(1., .72, m);
}`,
  after: `
  // the sun stands in the east
  float dawn = smoothstep(.50, .14, uDay.y) * smoothstep(-.10, .25, uDay.x);
  if (dawn > .01 && uRefl > -.5) {
    vec3 D = (vP - uCam) * mat3(modelMatrix), A = vL - D;
    float far = length(D), y0 = ${f(y)}, y1 = ${f(y + high)}, a = 0., b = 1.;
    if (abs(D.y) > 1e-4) {
      float p = (y0 - A.y) / D.y, q = (y1 - A.y) / D.y;
      a = clamp(min(p, q), 0., 1.), b = clamp(max(p, q), 0., 1.);
    } else if (A.y > y1 || A.y < y0) b = 0.;
    float run = (b - a) * far;
    if (run > .05) {
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715)))), sum = 0.;
      for (int i = 0; i < 9; i++) sum += rags(A + D * mix(a, b, (float(i) + j) / 9.));
      float t = 1. - exp(-sum / 9. * run * .075 * dawn), mu = max(dot(D / far, uSun), 0.);
      vec3 c = uSkyCol * 1.9 + uSunCol * max(uSun.y + .05, 0.) * (.35 + 1.2 * pow(mu, 6.));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, c, t * .9);
    }
  }`,
});
