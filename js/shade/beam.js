// A sunbeam through a row of doorways, worked out exactly instead of in steps: the lit air is a box along the axis of the house, cut by the
// opening on the sunny side as the sun sees it. Used by the haze pass (js/shade/sky.js); js/sky/beam.js fills in the numbers.
export const BEAM_GLSL = `
uniform vec4 uBeamAt;            // the place in the scene: x, height, z, and its turn in radians
uniform vec3 uBeamA, uBeamB;     // corners of the row of doors, as wide and high as one of them
uniform vec4 uBeamDoor;          // the opening that lets the sun in: west, east, sill, lintel
uniform vec4 uBeamSun;           // which way the beam leans for each metre along the axis (x, y), where along the axis the opening is, how much of the sun the eye sees
uniform vec3 uBeamC;             // its light
void slab(float o, float d, float a, float b, inout float t0, inout float t1) {
  float q = abs(d) < 1e-5 ? 1e-5 : d, u = (a - o) / q, w = (b - o) / q;
  t0 = max(t0, min(u, w));
  t1 = min(t1, max(u, w));
}
// eye: from the place's zero, both in the axes of the scene; d: how far one sees
vec3 beamLight(vec3 eye, vec3 dir, float d, float toSun) {
  float c = cos(uBeamAt.w), s = sin(uBeamAt.w), sum = 0.;
  vec3 o = vec3(eye.x * c - eye.z * s, eye.y, eye.x * s + eye.z * c), v = vec3(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c);
  // where the ray from a point to the sun passes the opening, as a line along the view
  vec2 q = o.xy + uBeamSun.xy * (uBeamSun.z - o.z), k = v.xy - uBeamSun.xy * v.z;
  float D = 0.;
  slab(q.x, k.x, uBeamDoor.x, uBeamDoor.y, D, d);
  slab(q.y, k.y, uBeamDoor.z, uBeamDoor.w, D, d);
  float t0 = D, t1 = d;
  slab(o.x, v.x, uBeamA.x, uBeamB.x, t0, t1);
  slab(o.y, v.y, uBeamA.y, uBeamB.y, t0, t1);
  slab(o.z, v.z, uBeamA.z, uBeamB.z, t0, t1);
  if (t1 > t0) {
    // dust that drifts through the light
    vec3 p = o + v * mix(t0, t1, .5);
    float n = textureLod(tNoise, vec2(p.z * .11 + p.x * .3 + uTime * .006, p.y * .23 - uTime * .004), 0.).r * .6 + textureLod(tNoise, vec2(p.z * .43 - uTime * .011, p.y * .7 + p.x * .5), 0.).g * .4;
    sum += (t1 - t0) * (.35 + 1.3 * smoothstep(.3, .7, n));
  }
  // and the glare of the sun in the eye itself, over whatever stands round the opening
  float a = acos(min(toSun, 1.));
  vec3 core = uBeamC.r * vec3(1., .80, .50);
  return uBeamC * ((1. - exp(-sum * .08)) * (.035 + .24 * pow(max(toSun, 0.), 24.)) + uBeamSun.w * (1. * exp(-a * 20.) + .11 * exp(-a * 5.))) + core * uBeamSun.w * 15. * exp(-a * 95.);
}
`;
