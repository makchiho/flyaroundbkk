// Vertex shaders for the city: instanced boxes with roofs, and real footprints.
//   aG: height of the floor (the highest ground under the house), and how far the ground falls away below it: the plinth reaches down there.
//       For outlines the second number carries 64 * the square of the cell they stand in as well
//   tNear, uNear: 25 x 25 squares of 50 m in a cell; where the texel is 1 real geometry stands in for the low houses (js/th/houses/near.js)
// The style of a low house, its fronts and its part of the country are worked out in js/th/houses/rules.js.
import { HOUSES } from '../th/houses/rules.js';
import { TEMPLE_PICK } from '../th/kit/roofs.js';
import { WIN } from './common.js';
// the roofs of temple halls for the slim FACADE; the full one looks them up itself. r: s3 of facade.js
const TEMPLES = WIN
    ? `${TEMPLE_PICK}
float h11(float p) {
  p = fract(p * .1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
`
    : '',
  PICK = WIN ? 'templePick(vT.w, h11(vI.y * 57.3 + 3.));' : '';
const f = (x) => (Number.isInteger(x) ? x + '.' : String(x));
const FLOOR = `
attribute vec2 aG;
uniform highp sampler2D tNear;
uniform float uNear;
flat varying float vFloor;
`;
// the same sums as form() in js/th/houses/rules.js. a: rise, half length of the ridge, overhang, parapet; b: wall, height, lowest floor
export const ROOF_FORM = `
const vec4 HA[14] = vec4[14](${HOUSES.map((h) => `vec4(${h.slice(0, 4).map(f).join(', ')})`).join(', ')});
const vec2 HB[14] = vec2[14](${HOUSES.map((h) => `vec2(${h.slice(4).map(f).join(', ')})`).join(', ')});
void roofForm(float k, float st, float s, float L, float W, float H, inout vec4 a, inout vec3 b) {
  a = vec4(0., .5, 0., 0.);
  b = vec3(H, H, 0.);
  if (k < .5) {
    if (st > .5 && st < 4.5 && abs(st - 3.) > .5) {
      a.x = st > 3.5 ? min(W * .16, 1.4) : min(W * .3, 2.6);
      a.z = .5;
      b.x = max(H - a.x * .6, 2.4);
    } else if (abs(st - 5.) < .5)
      a.w = .9;
    else if (s < .22)
      a.xz = vec2(min(W * .22, 1.6), .25);
    else
      a.w = s > .35 ? .42 : 0.;
    if (a.x > 0. && W < 7.5 && L > 1.3 * W) a.y = max(.5 - W / L * .45, .02);
  } else if (k < 1.5) {
    vec4 q = HA[int(min(st, 13.))];
    vec2 z = HB[int(min(st, 13.))];
    if (abs(st - 3.5) < 1.) H = max(H, 5.4);
    if (abs(st - 9.5) < 1.) H = max(H, 4.4);
    a.x = min(W * mix(q.x, q.y, s), q.z);
    a.z = q.w;
    b = vec3(max(H - a.x * .55, z.y + 2.2 + 1.5 * a.z * a.x / max(W, 1.)), H, z.y);
    if (fract(s * 13.7) < z.x) a.y = max(.5 - W / L * .45, .02);
    if (abs(st - 11.) < .5) a.w = .6;
  } else if (k < 2.5) {
    bool pub = abs(st - 3.) < .5 || st > 5.5, hall = pub ? W < 20. : st > 3.5 || (abs(st - 2.) < .5 && s < .4);
    if (hall || (s < .18 && W < 16.)) {
      a.x = min(W * (st < .5 ? .13 : .24), 4.);
      a.z = pub ? 1.1 : .6;
      if (st > 3.5 && !pub) a.y = max(.5 - W / L * .45, .02);
      b.x = max(H - a.x * .5, 3.);
    } else
      a.w = .8;
  } else if (k < 5.5) {
    a.x = abs(st - 3.) < .5 ? min(W * .3, 7.) : abs(st - 1.) < .5 ? min(W * .2, 5.) : min(W * .13, 4.);
    a.z = abs(st - 4.) < .5 || abs(st - 2.) < .5 ? 1. : .45;
    if (abs(st - 3.) < .5) b.x = max(H - a.x * .5, 4.);
  } else if (k < 6.5) {
    a.w = 1.2;
  } else if (k < 7.5) {
    a.xz = vec2(W * .62, .9);
    b.x = H * .55;
  } else {
    b.z = max(H - .22, 2.);
    a.x = s > .5 ? min(W * .1, 1.2) : 0.;
  }
}
`;
// Instanced buildings. Template: position = corner in a unit box, aF = face (0-3 walls, 4-7 roof planes)
export const BOX_VS = `
attribute vec4 aA, aB;
attribute vec2 aK;  // where the boxes of many cells are drawn together: the cell in its square, whose corner uCell is then; and 4 more in y for the ordinary houses, 8 for the smallest
attribute float aF;
${FLOOR}uniform vec3 uCell;
uniform vec4 uLod;
uniform vec3 uCnt;
uniform vec3 uEye, uFace;
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec4 vT;  // style (towers 1 to 7, see massing.js), a number that differs from box to box, 1 for a front, .4 for the wall behind one (-1: nobody knows), region
${ROOF_FORM}${TEMPLES}
void main() {
  float L = aA.z / 50., W = aA.w / 50., H = aB.y / 20., ang = aB.x / 65535. * 3.14159265, lo = mod(aB.w, 256.), k = mod(lo, 16.), foot = floor(aB.w / 256.),
        base = k > 8.5 ? foot * .25 : 0.;
  bool lowk = k < 2.5 || (k > 4.5 && k < 8.5), typed = lowk && foot > 127.5;
  vec2 c = vec2(uCell.x + (aA.x / 65535. + aK.x) * uCell.z, uCell.y - (aA.y / 65535. + mod(aK.y, 4.)) * uCell.z);
  float id = float(gl_InstanceID) + floor(aK.y / 4.) * 1e6;
  float far = id < uCnt.x ? uLod.x : id < uCnt.y ? uLod.y : uLod.z, ds = length(vec3(c.x, aG.x, c.y) - uEye);
  float g = 1. - smoothstep(far * .82, far, ds);
  vec2 ax = vec2(cos(ang), -sin(ang)), az = vec2(sin(ang), cos(ang));  // length axis, width axis on the map
  // The template has one long and one short wall: the two of the four that can be seen. They turn to the eye, or to the sun in the shadow maps.
  vec2 to = dot(uFace, uFace) > .5 ? uFace.xz : uEye.xz - c;
  vec3 at = position, nm = normal;
  float fc = aF;
  if (aF < 3.5 && dot(to, aF < 1.5 ? ax : az) < 0.) {
    at.xz = -at.xz;
    nm.xz = -nm.xz;
    fc += 1.;
  }
  bool tower = k > 2.5 && k < 4.5;
  float own = fract(aA.x * .01371 + aA.y * .02713 + aB.x * .0077);
  // all parts of one tower share colour and angle, hence the seed that picks bay width, tint and crown
  float seed = tower || k > 9.5 ? floor(mod(aB.z * 37. + aB.x * 101., 1021.) + .5) / 1021. : own;
  float slope = tower && lo > 127.5 ? min(L * .3, 13.) : 0.;  // a roof cut at a slant
  float hr = 0., rl = .5, ov = 0., par = 0., wt = H, st = lowk ? floor(lo / 16.) : tower ? floor(mod(lo, 128.) / 16.) : 0.;
  if (lowk) {
    vec4 fa;
    vec3 fb;
    roofForm(k, st, seed, L, W, H, fa, fb);
    hr = fa.x;
    rl = fa.y;
    ov = fa.z;
    par = fa.w;
    wt = fb.x;
    H = fb.y;
  } else if (tower)
    par = 1.3;
  else if (k < 9.5)
    base = max(H - base * 4. - .3, 0.);
  else
    base = max(H - base - .3, 0.);
  if (k < .5 || (k > 1.5 && k < 6.5)) par *= 1. - smoothstep(500., 1100., ds);
  vec3 p = at, n;
  vec2 uv;
  if (aF < 3.5) {
    float y = mix(base > .01 ? base : -aG.y, wt + par, p.y);
    n = nm;
    uv = vec2(abs(nm.x) > .5 ? p.z * W * nm.x * -1. : p.x * L * nm.z, y);
    p = vec3(p.x * L, y, p.z * W);
  } else {
    float rid = step(1.5, p.y);
    float X = rid > .5 ? sign(p.x) * rl * L : p.x * (L + 2. * (rl > .49 ? ov * .6 : ov)),
          Z = rid > .5 ? 0. : p.z * (W + 2. * ov);
    if (rid > .5 && rl > .49) X = sign(p.x) * (.5 * L + ov * .6);
    float drop = hr > 0. ? ov * hr / (W * .5) : 0.;
    p = vec3(X, wt + (rid > .5 ? hr : -drop), Z);
    if (aF < 4.5)
      n = normalize(vec3(0., W * .5 + 1e-3, hr));
    else if (aF < 5.5)
      n = normalize(vec3(0., W * .5 + 1e-3, -hr));
    else {
      float e = max(L * (.5 - rl), 0.);
      n = hr > 0. ? normalize(vec3(hr, e, 0.)) : vec3(0., 1., 0.);
      if (aF > 6.5) n.x *= -1.;
    }
    uv = vec2(X, Z);
    if (aF > 5.5 && lowk && hr > 0. && rl > .49) {  // a gable end stands in the wall, under the overhang: faces 10 and 11
      fc += 4.;
      p = vec3(sign(p.x) * .5 * L, wt + (rid > .5 ? hr : 0.), rid > .5 ? 0. : at.z * W);
      uv = vec2(p.z, p.y);
    }
  }
  if (slope > 0. && (aF > 3.5 || p.y > base + .01)) {
    p.y -= slope * (.5 - p.x / L);
    if (aF > 3.5)
      n = normalize(vec3(-slope / L, 1., 0.));
    else
      uv.y = p.y;
  }
  p.y = mix(-2. - aG.y, p.y, g) + aG.x;
  vec3 w = vec3(c.x + ax.x * p.x + az.x * p.z, p.y, c.y + ax.y * p.x + az.y * p.z);
  vP = w;
  vN = vec3(ax.x * n.x + az.x * n.z, n.y, ax.y * n.x + az.y * n.z);
  vU = uv;
  vS = vec4(L, W, wt, slope > 0. ? -slope : hr);
  vT = vec4(st, fract(own + aB.y * .0173), typed && aF < 3.5 ? max(mod(floor(foot / exp2(fc) + .001), 2.), .4 * mod(floor(foot / exp2(fc + 1. - 2. * mod(fc, 2.)) + .001), 2.)) : -1., typed ? mod(floor(foot / 16.), 8.) : 0.);
  vFloor = aG.x;
  vI = vec4(k, seed, fc, base);
  ${PICK}
  float q = aB.z;
  vC = vec3(floor(q / 2048.) / 31., mod(floor(q / 32.), 64.) / 63., mod(q, 32.) / 31.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  if (uNear > .5 && lowk && abs(k - 6.) > .5 && texelFetch(tNear, ivec2(aA.xy * 25. / 65536.), 0).r > .5) gl_Position = vec4(2., 2., 2., 1.);
}
`;

export const POLY_VS = `
attribute vec3 aQ0;
attribute vec2 aQ1;
${FLOOR}uniform vec3 uCell;
varying vec3 vP;
varying vec2 vU;
varying vec3 vN;
flat varying vec4 vS;
flat varying vec4 vI;
flat varying vec3 vC;
flat varying vec4 vT;
${TEMPLES}void main() {
  bool r = normal.y > .5;
  float square = floor(aG.y / 64.), y = position.y > .01 ? position.y : square * 64. - aG.y;
  vec3 w = vec3(position.x + uCell.x + uCell.z * .5, y + aG.x, position.z + uCell.y - uCell.z * .5);
  vP = w;
  vN = normal;
  vU = r ? w.xz : vec2(aQ0.x, y);
  float q1 = floor(aQ1.x), k = mod(q1, 16.);
  bool typed = k < 2.5 || (k > 4.5 && k < 8.5);  // LOW_KINDS of js/th/houses/rules.js
  vS = vec4(r ? 40. : 14., r ? 40. : aQ0.y, aQ1.y, 0.);
  vI = vec4(k, fract(aQ1.x), r ? 4. : 0., 0.);
  vT = vec4(typed ? mod(floor(q1 / 16.), 16.) : 0., fract(fract(aQ1.x) * 7.31), typed && !r ? mod(floor(q1 / 256.), 2.) : -1., typed ? mod(floor(q1 / 512.), 8.) : 0.);
  vFloor = aG.x;
  ${PICK}
  float q = aQ0.z;
  vC = vec3(floor(q / 2048.) / 31., mod(floor(q / 32.), 64.) / 63., mod(q, 32.) / 31.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  if (uNear > .5 && (k < 2.5 || k > 4.5) && k < 8.5 && abs(k - 6.) > .5 && texelFetch(tNear, ivec2(mod(square, 25.), square / 25.), 0).r > .5) gl_Position = vec4(2., 2., 2., 1.);
}
`;
