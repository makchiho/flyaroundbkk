// Stones and boulders near the eye: one instance is one stone, a ball pushed out of shape. js/land/stones.js says where a small one can lie, and
// the ground says how large it is and whether it lies there; with BIG each has its place from js/land/boulders.js, where the walker finds it too.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { CUT_GLSL } from './cut.js';
import { LEAST } from '../land/boulders.js';
import { PLACE_GLSL, SOIL_GLSL } from './land-soil.js';
export const STONE_VS = `
#define COVERED(q) texture(tCover, q)
precision highp float;
precision highp int;
uniform sampler2D tNoise;
uniform vec3 uCam, uEarth, uStone;
${LAND_GLSL}
${COVER_GLSL}
${CUT_GLSL}
${PLACE_GLSL}
attribute vec4 iP;  // place in the scene, side of its square; BIG: place in the scene, size, number
attribute vec4 iQ;  // four numbers of its own; BIG: height and depth to a width of 1, turn, 1: moss grows on it, -1: washed by the sea
uniform vec2 uCorner;
varying vec3 vP, vN, vO, vC;
varying float vMoss;
vec2 rnd(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vP = vN = vO = vC = vec3(0.); vMoss = 0.;
#ifdef BIG
  vec2 a = rnd(iP.ww * 733.), b = rnd(iP.ww * 391. + 20.), p = iP.xy;
  float k = groundInfo(p).x, size = iP.z, turn = iQ.z;
  vec3 s = vec3(1., iQ.xy);
  vMoss = iQ.w;
  if (iQ.w < 0.) k = 13.;
#else
  vec2 a = iQ.xy, b = iQ.zw, p = iP.xy, q = p - uCorner;
  float d = length(vec3(p.x - uCam.x, 0., p.y - uCam.z)), big = pow(b.x, 9.);
  if (d > iP.z * (2.2 + 3.6 * big)) return;
  vec4 I = groundInfo(p);
  float k = I.x, n = textureLod(tNoise, q / 60., 1.).b, dens = 0., size = .05 + .10 * b.y;
  if (k == 13.) { dens = .85; size = .10 + .4 * b.y + 1.5 * big; }
  else if (k == 7.) { dens = .3; size += .4 * big; }
  else if (k == 2.) { dens = .22; size += .5 * big; }
  else if (k == 1.) { dens = .26 * smoothstep(.45, .7, n); size = .08 + .22 * b.y + .8 * big; vMoss = 1.; }
  else if (k == 0. || k == 3.) { dens = .010; }
  else if (k == 8.) { dens = .05 * smoothstep(.5, .7, n); size *= .6; }
  if (fract(b.x * 37. + a.y) > dens || size >= ${LEAST.toFixed(2)}) return;
  float turn = a.x * 40.;
  vec3 s = vec3(1., .55 + .35 * a.y, .7 + .5 * b.y);
#endif
  vec2 g = landW(p);
  vec4 cut = cutAt(p, g.x);
  if (cut.y > .1 || cut.w > .05) return;
  g.x = cut.x;
  vec3 o = normalize(position);
  // cut by planes and rounded by the weather
  vec3 f = o * 1.7 + a.xyx * 9.;
  float bump = sin(f.x * 2.1 + f.y) * sin(f.y * 2.7 + f.z) * sin(f.z * 1.9 + f.x * .7), flat_ = max(dot(o, normalize(vec3(a - .5, b.x - .4))), max(dot(o, normalize(vec3(b.yx - .5, a.x - .5).xzy)), dot(o, normalize(vec3(a.y - .5, .5, b.y - .5)))));
  vec3 v = o * (1. + .22 * bump) * (1. - .55 * max(flat_ - .62, 0.));
  vO = v * 1.3 + a.xyx * 5.;
  v *= s * size;
  mat2 R = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  v.xz = R * v.xz;
  vec3 N = normalize(o / s);
  N.xz = R * N.xz;
  vP = vec3(p.x, g.x + size * .18, p.y) + v;
  vN = N;
  vC = mix(vec3(.20, .19, .17), k == 13. ? uStone * .84 : uEarth * 1.1, k == 13. ? .8 : .35) * (.75 + .5 * b.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const STONE_FS = `
${SOIL_GLSL}
varying vec3 vP, vN, vO, vC;
varying float vMoss;
void main() {
  vec3 q = vO * .35, gx = dFdx(q), gy = dFdy(q), N = normalize(normalize(vN) + normalize(cross(dFdy(vP), dFdx(vP))) * .35);
  vec2 w = abs(vN.xz);
  vec4 t = mix(soilTex(STONE, q.xy, 1., gx.xy, gy.xy), soilTex(STONE, q.zy, 1., gx.zy, gy.zy), smoothstep(.4, .6, w.x / (w.x + w.y + 1e-3)));
  t = mix(t, soilTex(KARST, q.xz, 1., gx.xz, gy.xz), smoothstep(.55, .8, vN.y));
  vec3 a = vC * t.rgb;
  // moss in cushions on top, lichen in pale spots; the stone shows between them
  vec4 n = texture2D(tNoise, vO.xz * .21 + vO.y * .13), m = texture2D(tNoise, vO.xz * .9 + vO.y * .5);
  float moss = max(vMoss, 0.) * smoothstep(.48, .62, n.r * .5 + n.g * .2 + m.b * .2 + (vN.y - .45) * .28 + (t.a - .5) * .25 + .06);
  a *= mix(vec3(1.), vec3(1.5, 1.55, 1.35), smoothstep(.62, .70, m.g * .6 + n.b * .4) * .6);
  if (vMoss < 0.) a *= mix(vec3(.34, .33, .30), vec3(1.), smoothstep(.05, .55, vP.y + (m.g - .5) * .5));  // wet, and dark with weed, as high as the waves come
  a = mix(a, mix(vec3(.028, .040, .010), vec3(.075, .095, .022), m.r) * (.35 + 1.1 * t.a), moss);
  gl_FragColor = vec4(lit(a, N, vP, .9, 0., .03, .45 + .55 * smoothstep(-.6, .5, vN.y)), 1.);
}
`;
