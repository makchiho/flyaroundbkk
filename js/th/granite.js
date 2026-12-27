// Granite of the coasts and islands: the stone itself for P.skin(), and blocks the sea and the rain have rounded, as copies.
import { COPY } from './kit/mats.js';
const { sin, cos, abs, max, hypot, PI, floor } = Math;
export const dice = (seed) => {
  let s = (seed * 7919 + 11) % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
// Crystals of white, rose and smoky grey with black mica, orange and grey lichen, dark runs of the rain, black and wet by the tide
// dark, light: the colours of the stone between its crystals; own: how much one block differs from the next; stain, lichen: 0..1, dark tongues of rain and orange colonies
export const granite = ({ dark = '.30, .225, .155', light = '.42, .335, .25', own = 0, stain = 0, lichen = 0 } = {}) => `
  if (abs(kind - 12.) < .5) {
    vec3 bw = pow(abs(N), vec3(4.));
    bw /= bw.x + bw.y + bw.z;
    vec2 q = bw.y > max(bw.x, bw.z) ? vL.xz : bw.x > bw.z ? vL.zy : vL.xy;
    vec4 a0 = ns(q * .047), a1 = ns(q * .23 + .3), a2 = ns(q.yx * .71), a3 = ns(q * 1.83 + .7);
    float at = smoothstep(.012, .003, px), y = vL.y + (a1.g - .5) * .5;
    alb = mix(vec3(${dark}), vec3(${light}), smoothstep(.35, .65, a0.r * .6 + a1.b * .4)) * (1. + ${own.toFixed(2)} * (vG.z - .5));
    // the crystals
    alb *= mix(1., .74 + .52 * a3.r, at);
    alb = mix(alb, vec3(.62, .52, .44), smoothstep(.60, .70, a3.g) * .55 * at);
    alb = mix(alb, vec3(.055, .05, .05), smoothstep(.66, .73, a3.b) * .75 * at);
    // rain runs down the steep sides, dust and lichen lie on top
    float steep = smoothstep(.75, .35, abs(N.y)), run = textureLod(tNoise, vec2((bw.x > bw.z ? vL.z : vL.x) * .32, vL.y * .035), max(log2(px * 160.), 2.6)).r;
    alb = mix(alb, vec3(.11, .10, .09), smoothstep(.52, .70, run * .75 + a1.r * .25) * steep * .75);
    alb = mix(alb, vec3(.25, .235, .21), smoothstep(.54, .68, a1.g * .6 + a2.r * .4) * .6);
    alb = mix(alb, vec3(.46, .22, .055), smoothstep(.63, .70, a2.g * .55 + a0.b * .45) * .55);
    // broad dark tongues that the rain has drawn from the top, and colonies of lichen: rust-orange, some pale
    float tongue = textureLod(tNoise, vec2((bw.x > bw.z ? vL.z : vL.x) * .10 + vG.z, vL.y * .011), max(log2(px * 60.), 1.6)).g;
    alb = mix(alb, vec3(.085, .078, .068), smoothstep(.49, .62, tongue * .82 + a1.r * .18) * smoothstep(.93, .45, abs(N.y)) * ${(0.85 * stain).toFixed(2)});
    float crust = a1.b * .36 + a2.r * .32 + a3.r * .32 * at + .16 * (1. - at), here = smoothstep(.52, .70, a0.g);
    alb = mix(alb, vec3(.33, .125, .03) * (.7 + .6 * a2.g), smoothstep(.55, .64, crust) * here * ${(0.7 * lichen).toFixed(2)});
    alb = mix(alb, vec3(.42, .43, .36), smoothstep(.43, .36, crust) * smoothstep(.52, .68, a0.b) * ${(0.35 * lichen).toFixed(2)});
    // granite splits along three planes, nearly straight and many metres long, not every one of them open
    vec3 J = vec3(dot(vL, vec3(.30, .06, .11)), dot(vL, vec3(-.09, .10, .26)), dot(vL, vec3(.03, .36, .05))) + (a0.rgb - .5) * .16 + (a1.rgb - .5) * .02;
    vec3 open_ = step(.45, fract(floor(J + .5) * .618 + vec3(.1, .4, .7))) * smoothstep(.42, .52, ns(q * .17 + .5).rgb);
    float w = .012 + px * .7;
    vec3 c3 = (1. - smoothstep(w * .4, w, abs(.5 - abs(fract(J) - .5)) / .3)) * open_ * min(1., .014 / w);
    float cut = max(c3.x, max(c3.y, c3.z));
    alb *= 1. - .6 * cut;
    // the tide
    alb = mix(alb, vec3(.045, .043, .036), smoothstep(1.7, 1.0, y) * .85);
    ro = mix(.88, .38, smoothstep(1.1, .3, y));
    vec2 e = (ns((q + vec2(.05, 0.)) * .61).rg - ns(q * .61).rg) * .9 + (a3.rg - .5) * .16 * at;
    vec3 t = abs(N.y) > .7 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N));
    N = normalize(N + t * e.x + cross(N, t) * e.y);
    slope = vec2(0.);
    ao *= 1. - .4 * cut;
    age = 0.;
  }
`;
/** with its own colours: `P.skin({ main: GRANITE })` once, first thing in build(P); it is the material `rock` from then on */
export const GRANITE = granite();
// How far a block reaches from its middle along d (length 1): a box with round corners, cut flat along a few of the planes granite splits by
export function block(seed) {
  const r = dice(seed), planes = []; // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const a = r() * 2 * PI, y = r() * 1.3 - 0.45, l = hypot(1, y); // prettier-ignore
    planes.push([cos(a) / l, y / l, sin(a) / l, 0.74 + 0.2 * r()]);
  }
  const p = 2.3 + 0.7 * r(), a = r() * 9, b = r() * 9; // prettier-ignore
  return ([x, y, z]) => {
    let s = (abs(x) ** p + abs(y) ** p + abs(z) ** p) ** (8 / p);
    for (const [u, v, w, c] of planes) s += max(0, (x * u + y * v + z * w) / c) ** 8;
    return (
      s ** (-1 / 8) * (1 + 0.035 * sin(3.1 * x + a + 2 * sin(2.3 * z + b)) + 0.03 * sin(4.3 * y + b + 1.7 * x) * cos(3.7 * z + a))
    );
  };
}
const unit = ([x, y, z]) => ((l) => [x / l, y / l, z / l])(hypot(x, y, z));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** the block as a model of half length 1, for P.copies(); bend([x, y, z]) -> [x, y, z] gives it another figure; n: points along an edge at each level */
export const boulder =
  (reach, { bend = (p) => p, n = [3, 7, 14], colour = COPY } = {}) =>
  (g) => {
    // prettier-ignore
    const N = n[g.level], at = (d) => ((r) => bend([d[0] * r, d[1] * r, d[2] * r]))(reach(d)); // prettier-ignore
    g.push().ink('rock', colour, { q: 0, age: 0.6 }).base(-1);
    for (let f = 0; f < 6; f++) {
      const k = f >> 1, s = f & 1 ? 1 : -1, b = g.n; // prettier-ignore
      // points on the side of a cube, closer together towards its edges, blown up to a ball
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const u = Math.tan(((i / N) * 2 - 1) * PI / 4) * s, v = Math.tan(((j / N) * 2 - 1) * PI / 4), c = [0, 0, 0]; // prettier-ignore
          c[k] = s;
          c[(k + 1) % 3] = u;
          c[(k + 2) % 3] = v;
          const d = unit(c), e = unit(cross(d, abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), h = cross(d, e), t = 0.02, p = at(d), // prettier-ignore
          q = (w, m) => at(unit(d.map((x, o) => x + w[o] * m))),
          A = q(e, t), B = q(e, -t), C = q(h, t), D = q(h, -t); // prettier-ignore
          g.v(p, unit(cross([A[0] - B[0], A[1] - B[1], A[2] - B[2]], [C[0] - D[0], C[1] - D[1], C[2] - D[2]])), p[0] + p[2], p[1], undefined, 0.62 + 0.38 * Math.min(1, max(0, p[1] + 0.9))); // prettier-ignore
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = b + j * (N + 1) + i;
          g.face(a, a + 1, a + N + 2);
          g.face(a, a + N + 2, a + N + 1);
        }
    }
    g.pop();
  };
/** height of the upper side of a copy [x, y, z, turn, [a, b, c]] of this block over a point, or -Infinity beside it */
export function over(reach, [X, Y, Z, turn, [a, b, c]], x, z) {
  const t = (turn * PI) / 180, dx = x - X, dz = z - Z, u = (dx * cos(t) - dz * sin(t)) / a, w = (dx * sin(t) + dz * cos(t)) / c; // prettier-ignore
  if (hypot(u, w) > 1.25) return -Infinity;
  for (let v = 1.2; v > -0.6; v -= 0.02) {
    const l = hypot(u, v, w) || 1e-6;
    if (l < reach([u / l, v / l, w / l])) return Y + v * b;
  }
  return -Infinity;
}
/** Blocks strewn over an outline: -> rows for P.copies(), one list for each of `shapes`. step: metres between them; size: [least, most] half length;
 *  ground(x, z); high: how far the middle of a block lies above the ground, a share of its half height; free(x, z, r): may one of radius r lie here? */
export function strewn(
  shapes,
  box,
  { on, step, size, ground, high = 0.15, flat = [0.6, 0.95], share = 1, free = () => true, seed = 1 },
) {
  const r = dice(seed), out = shapes.map(() => []), [x0, z0, x1, z1] = box; // prettier-ignore
  for (let z = z0; z < z1; z += step)
    for (let x = x0; x < x1; x += step) {
      const X = x + r() * step, Z = z + r() * step, a = size[0] + (size[1] - size[0]) * r() ** 1.6, b = a * (flat[0] + (flat[1] - flat[0]) * r()), c = a * (0.65 + 0.35 * r()), k = floor(r() * shapes.length), t = r() * 360, go = r() < share; // prettier-ignore
      if (!go || !on(X, Z) || !free(X, Z, a)) continue;
      out[k].push([X, ground(X, Z) + b * high, Z, t, [a, b, c]]);
    }
  return out;
}
