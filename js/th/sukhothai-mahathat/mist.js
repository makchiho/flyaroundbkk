// Morning over still water, for the places of Sukhothai: a mist that lies on the pools before the sun is high, and water so quiet that all stands
// on its head in it. Both are the ink 'water' of the kit with a look of its own: P.skin(morning)
//   q = 1: a sheet of mist, p how thick;  q = 0: water, p how still (ink { p: 1 })
import { M } from '../kit/mats.js';
export const morning = {
  main: `
  if (id == ${M.water} && vX.y > .5) {
    // there from the first light until the sun stands a hand's breadth over the trees: it is in the east then
    float hour = smoothstep(-.16, -.03, uSun.y) * (1. - smoothstep(.20, .42, uSun.y)) * smoothstep(-.05, .15, uSun.x);
    if (hour < .01 || uRain > .3 || uRefl < .5) discard; // uRefl: not in the picture the water shows
    vec3 V = normalize(uCam - vP);
    vec2 w = vL.xz;
    float t = uTime, n = textureLod(tNoise, w * .0065 + vec2(t * .0009, seed), 0.).r * .6 + textureLod(tNoise, w.yx * .023 - vec2(t * .0021, seed * 3.), 1.).g * .4;
    float a = 1. - exp(-vX.x * .032 * smoothstep(.40, .64, n) / max(abs(V.y), .035));
    a *= hour * smoothstep(1.5, 9., dist) * smoothstep(.0, .35, abs(uCam.y - vP.y)); // a sheet at the height of the eye would be a line
    a *= 1. - smoothstep(.10, .34, abs(V.y)); // looked down on, so thin a veil would be no more than scattered dots
    if (a <= g0) discard;
    float ahead = pow(max(dot(-V, uSun), 0.), 6.), sh = shadow(vP, vec3(0.));
    gl_FragColor = vec4(envMap(normalize(vec3(-V.x, .22, -V.z)), .55) * .92 + uSunCol * sh * (.07 + .55 * ahead) + localLight(vP, vec3(0., 1., 0.)) * .5, 1.);
    return;
  }`,
};
// height over the water and how thick there
const LAYERS = [[0.12, 0.8], [0.38, 0.9], [0.72, 0.9], [1.15, 0.6], [1.5, 0.3]]; // prettier-ignore
/** sheets of mist over the water at height y within `plan`, thinning out over `wide` metres beyond its edge */
export function mist(g, plan, y, { wide = 12, k = 1 } = {}) {
  const n = plan.length, turn = Math.sign(plan.reduce((s, [x, z], i) => { const [a, b] = plan[(i + 1) % n]; return s + x * b - a * z; }, 0)); // prettier-ignore
  const out = plan.map(([x, z], i) => {
    const [ax, az] = plan[(i + n - 1) % n], [bx, bz] = plan[(i + 1) % n], a = Math.hypot(x - ax, z - az), b = Math.hypot(bx - x, bz - z); // prettier-ignore
    const nx = (z - az) / a + (bz - z) / b, nz = -(x - ax) / a - (bx - x) / b, l = Math.hypot(nx, nz) || 1; // prettier-ignore
    return [x + (nx / l) * wide * turn, z + (nz / l) * wide * turn];
  });
  g.solid(false);
  for (const [h, thick] of LAYERS) {
    g.ink('water', 0xffffff, { p: thick * k, q: 1 }).flat(plan, y + h);
    const c = (p, own) => g.v([p[0], y + h, p[1]], [0, 1, 0], p[0], p[1], undefined, 1, own * thick * k);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, q = [c(plan[i], 1), c(plan[j], 1), c(out[j], 0), c(out[i], 0)]; // prettier-ignore
      g.face(q[0], q[1], q[2]);
      g.face(q[0], q[2], q[3]);
    }
  }
  return g.solid(true);
}
