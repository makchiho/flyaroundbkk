// Daylight in the shelter, worked out where it falls: through the glass in the roof on the floor and the kiln, through the hole in the vault and down
// the chimney into the chamber. And the flames of the kiln that burns at dusk.
import { M } from '../kit/mats.js';
import { CHAMBER } from './kiln.js';
import { skin as painted } from './pots.js';
const f = (v) => v.toFixed(3);
/** old: the mouth of the kiln [x, y, z]; hole: [from, to] along the old one; pane: [x0, x1, u0, u1] of the glass; eave, high: of the roof; hall: [x0, x1, z0, z1] */
export function light({ old, hole, pane, eave, high, hall }) {
  const m = (hall[2] + hall[3]) / 2, half = (hall[3] - hall[2]) / 2, k = high / half, e = 0.75; // prettier-ignore
  const up = (u) => [eave - e * k + u * (high + e * k), m + (half + e) * (1 - u)]; // y and z of the roof
  const [y0, z0] = up(pane[2]), [y1, z1] = up(pane[3]), c = [(pane[0] + pane[1]) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; // prettier-ignore
  const l = Math.hypot(1, k), n = [0, 1 / l, k / l], bay = (pane[1] - pane[0]) / 4, area = (pane[1] - pane[0]) * Math.hypot(y1 - y0, z1 - z0); // prettier-ignore
  const v = (a) => `vec3(${a.map(f)})`;
  return {
    glsl: `${painted.glsl}
${CHAMBER}
// light from an opening at c that looks along n, a square metres large
float from_(vec3 at, vec3 N, vec3 c, vec3 n, float a) {
  vec3 d = c - at; float r2 = dot(d, d) + .3 * a; d /= sqrt(dot(d, d));
  return a * (.12 + .88 * max(dot(N, d), 0.)) * max(-dot(n, d), 0.) / (3.1416 * r2);
}`,
    main: `${painted.main}
  if (vL.x > ${f(hall[0])} && vL.x < ${f(hall[1])} && vL.z > ${f(hall[2])} && vL.z < ${f(hall[3])} && vL.y < ${f(eave + high)} && vL.y > -.5) {
    vec3 q = vL - ${v(old)}, sky = uSkyCol * smoothstep(-.12, .1, uSun.y) + uSunCol * max(uSun.y, 0.) * .10; // and some sun that the panes scatter
    float in_ = q.x > -.25 && q.x < 10.45 ? chamber(q) : 9.;
    bool room = in_ < 1.10 && q.y < 4.6;
    // the way back to the sun: does it go through the glass, and for the chamber through the hole as well?
    vec3 sun = uSun * mat3(modelMatrix), sum = vec3(0.);
    float t = dot(${v(c)} - vL, ${v(n)}) / max(dot(sun, ${v(n)}), .02);
    vec3 h = vL + sun * t;
    float soft = .012 + t * .004, bar = (.5 - abs(fract((h.x - ${f(pane[0])}) / ${f(bay)}) - .5)) * ${f(bay)} - .03;
    float on = clamp(min(min(h.x - ${f(pane[0])}, ${f(pane[1])} - h.x), min(h.y - ${f(y0)}, ${f(y1)} - h.y)) / soft + .5, 0., 1.) * clamp(bar / soft + .5, 0., 1.);
    vec3 roof = q + sun * max((2.75 - q.y) / max(sun.y, .05), 0.);
    float gap = smoothstep(${f(hole[0] + 0.1)}, ${f(hole[0] + 0.4)}, roof.x) * smoothstep(${f(hole[1] - 0.1)}, ${f(hole[1] - 0.4)}, roof.x) * smoothstep(-.7, -.5, roof.z) * smoothstep(1.7, 1.5, roof.z);
    // what lies in the shade of the kiln: the way passes through its vault
    vec3 mid = q + sun * .9;
    if (room) on *= gap; else if (q.y < 3. && chamber(mid) < 1. && mid.x > 0. && mid.x < 9.) on = 0.;
    sum += uSunCol * smoothstep(.0, .08, uSun.y) * cloudSh(vP.xz) * on * max(dot(N, sun), 0.) * 2.2;
    if (room) {
      float a = from_(q, N, vec3(${f((hole[0] + hole[1]) / 2)}, 2.75, .55), vec3(0., -1., 0.), 4.5);
      if (q.x < 9.38) a += from_(q, N, vec3(9.45, 2.45, 0.), vec3(-1., 0., 0.), 1.1) * 2.2;
      else a += 1.1 * exp((q.y - 4.6) / 2.6);
      sum += sky * a * 5. + sky * .06;
    } else sum += sky * from_(vL, N, ${v(c)}, ${v(n.map((a) => -a))}, ${f(area)}) * 4.;
    glow += alb * sum * ao;
  }
  if (id == ${M.plain} && vX.x > .95) {
    // the glass: from below the sky stands in it, from above it is dark
    vec3 way = normalize(vP - uCam);
    alb = vec3(.03); ro = .15;
    if (way.y > 0.) glow = envMap(way, .05) * .9;
  }
  if (id == ${M.plain} && abs(vX.x - .8) < .006) {
    // fire: yellow at the root, red where it tears off
    float h = clamp(vW.y, 0., 1.), t = uTime;
    float a = textureLod(tNoise, vec2((vL.x + vL.z) * 1.3, vL.y * .55 - t * .8), 0.).r, b = textureLod(tNoise, vec2((vL.x - vL.z) * 3.1, vL.y * 1.1 - t * 1.5), 0.).g;
    float face = abs(dot(N, normalize((uCam - vP) * mat3(modelMatrix)))), body = face * .95 + (a - .5) * 2.2 + (b - .5) * 1.5 - h * .95 + .12;
    if (body < .16) discard;
    float hot = smoothstep(.1, 1.15, body);
    glow = mix(vec3(1., .13, .012) * .9, vec3(1., .50, .13) * 4., hot * hot);
    alb = vec3(0.);
  }
  if (id == ${M.plain} && abs(vX.x - .7) < .006) {
    // embers: they breathe under a crust of ash
    float a = textureLod(tNoise, vL.xz * 1.7 + vL.y, 0.).r, b = textureLod(tNoise, vL.xz * .4 + uTime * .05, 0.).g;
    glow = vec3(1., .17, .015) * 1.5 * smoothstep(.38, .62, a * .6 + b * .4 + .05);
    alb = vec3(.05, .045, .04);
  }
`,
  };
}
