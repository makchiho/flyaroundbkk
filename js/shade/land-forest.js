// Woods from about half a kilometre to eight: the pictures of the city's trees (js/shade/tree.js), set out by the graphics card itself. One instance is
// one crown; 256 of them share a square of ground, and each asks the land what grows there. Further out crowns are fewer and wider.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { TREE_VS } from './tree.js';
const swap = (s, a, b) => {
  if (!s.includes(a)) throw new Error('land-forest.js: TREE_VS has changed at ' + a);
  return s.replace(a, b);
};
let s = TREE_VS;
s = swap(
  s,
  'attribute vec4 aT;\nattribute float aY;  // height of the ground, 0 where a group has none\nuniform vec3 uCell;\nuniform float uFar, uCount;',
  `precision highp int;
#define uCam uEye
uniform vec4 uRing;  // distances: nothing, all there, still all there, nothing
attribute vec4 iP;   // the square: west and south edge, side, a number of its own`,
);
s = swap(
  s,
  'void main() {',
  `${LAND_GLSL}${COVER_GLSL}
vec2 rnd(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vU = vC = vec2(0.); vP = vX = vY = vZ = vec3(0.); vI = vF = vG = vec4(0.);
  int id = gl_InstanceID & 255;
  float gap = iP.z / 16.;
  vec2 ij = vec2(id & 15, id >> 4), r1 = rnd(ij + iP.w * 911.), r2 = rnd(ij * 3.1 + iP.w * 577. + 40.), g = (ij + .08 + .84 * r1) * gap, spot = iP.xy + vec2(g.x, -g.y);
  vec2 ground = landW(spot);
  float ds0 = length(vec3(spot.x, ground.x + 6., spot.y) - uEye);
  float there = min(smoothstep(uRing.x, uRing.y, ds0), 1. - smoothstep(uRing.z, uRing.w, ds0));
  if (r2.x > there || ground.y > ground.x) return;
  float kind = groundKind(spot), dens = 0., tall = 0., n = textureLod(tNoise, spot / 900., 2.).r;
  float sl = r2.y < .34 ? 5. : r2.y < .62 ? 2. : r2.y < .8 ? 3. : r2.y < .93 ? 4. : 0.;
  if (kind == 1.) { dens = .97; tall = 9. + 14. * n + 5. * r1.x * r1.x; if (fract(r2.x * 7.) > .93) sl = 12.; }
  else if (kind == 14.) { dens = .97; tall = 14. + 2. * r1.y; sl = 16.; }
  else if (kind == 15.) { dens = .95; tall = 8.5 + r1.y; sl = 13.; }
  else if (kind == 16.) { dens = .8; tall = 13. + 5. * r1.y; sl = 13.; }
  else if (kind == 11.) { dens = 1.; tall = 6.5 + 2. * r1.y; sl = r2.y < .5 ? 2. : 5.; }
  else if (kind == 12.) { dens = .75; tall = 5.5 + r1.y; sl = 4.; }
  else if (kind == 2.) { dens = .22; tall = 5. + 4. * r1.y; sl = 3.; }
  else if (kind == 13.) { dens = .55; tall = 4. + 3. * r1.y; }
  else if (kind == 3. || kind == 0.) { dens = .05; tall = 6. + 5. * r1.y; }
  else if (kind == 4. || kind == 5.) { dens = .02 * gap / 10.; tall = 8. + 5. * r1.y; sl = r2.y < .5 ? 0. : 3.; }
  if (kind == 1. || kind == 13.) {
    // what clings to a wall is small
    float e = 9., rise = length(vec2(landH(spot + vec2(e, 0.)), landH(spot + vec2(0., e))) - ground.x) / e;
    float wall = smoothstep(1., 1.7, rise);
    tall = mix(tall, 4., wall);
    dens *= 1. - .6 * wall;
  }
  if (fract(r2.x * 53. + r1.x) > dens) return;
  float aY = ground.x - .3;`,
);
s = swap(
  s,
  'float th = mod(aT.z, 256.), sl = mod(floor(aT.z / 256.), 32.), lamp = floor(aT.z / 8192.) / 7.;',
  'float th = tall * 7. * (1. + .16 * step(12., gap) + .2 * step(24., gap)), lamp = 0.;',
);
s = swap(s, 'float wd = .6 + .1 * mod(aT.w, 8.), s = floor(aT.w / 8.) / 8192.;', 'float s = r1.y;');
s = swap(
  s,
  'vec3 o = vec3(uCell.x + aT.x / 65535. * uCell.z, aY, uCell.y - aT.y / 65535. * uCell.z);',
  'vec3 o = vec3(spot.x, aY, spot.y);',
);
s = swap(
  s,
  'float h = th / 7., k = h / z3.y;',
  'float h = th / 7., k = h / z3.y, wd = (dens < .5 ? 1. : .62 * gap * (.85 + .3 * r1.x) / (z3.x * k));',
);
s = swap(s, 'float share = pow(uFar / max(ds, 1.), 2.2), rank = (float(gl_InstanceID) + .5) / uCount;', '');
s = swap(
  s,
  'float keep = (1. - smoothstep(share * .88, share, rank)) * smoothstep(uFar * 2.6, uFar * 2.1, ds) * mix(1.3, 1., min(share, 1.));',
  'float keep = smoothstep(r2.x - .02, r2.x + .15, there);',
);
export const FOREST_VS = s;
