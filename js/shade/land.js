// The ground of the country (js/land). Heights come out of tLand in the vertex shader, colours and kinds out of tCover_.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { PLACE_GLSL, SOIL_GLSL } from './land-soil.js';
import { DEPTH_GLSL, HILLS_GLSL } from './land-water.js';
import { MIRROR_GLSL } from './mirror.js';
import { CUT_GLSL } from './cut.js';
import { PARCEL_GLSL } from './parcels.js';
import { RICE_GLSL } from '../land/rice.js';
// one square of the quadtree: position.xy counts its 32 x 32 meshes, iP is its west and south edge, its side, and what is drawn
// of it: -1 all with few corners in the middle, 0 to 3 one quarter, 4 to 7 the same with few corners, 8 all with all corners
export const LAND_VS = `
precision highp float;
precision highp int;
${LAND_GLSL}
${CUT_GLSL}
attribute vec4 iP;
uniform vec4 uLook;  // eye x and z, its height above the ground, how fine (K of js/land/quadtree.js)
uniform vec2 uCorner;  // a place near the eye whose country metres are multiples of 9600: patterns are counted from there
varying vec3 vP;
varying vec2 vQ;
uniform vec3 uNear;  // a place at most 240 m from the eye, a multiple of 480 m in the country, at a height near the eye's
varying vec3 vR;     // from there: in numbers this small a dot close to the eye is still many steps wide
void main() {
  float cell = iP.z / 32.;
  float part = iP.w < 0. || iP.w > 7.5 ? 0. : mod(iP.w, 4.);
  vec2 h = position.xy, g = h + 16. * vec2(mod(part, 2.), floor(part * .5)), p = iP.xy + vec2(g.x, -g.y) * cell;
  // towards the far edge of its ring every second corner slides on to its neighbour, until the mesh is that of the next ring
  float d = length(vec3(p - uLook.xy, uLook.z)) / iP.z, m = clamp((d - uLook.w - 1.45) / (uLook.w - 1.55), 0., 1.);
  vec2 odd = mod(g, 2.) * m;
  p -= vec2(odd.x, -odd.y) * cell;
  vQ = (iP.xy - uCorner) + (vec2(g.x, -g.y) - vec2(odd.x, -odd.y)) * cell;
  // cut into the slope for a road, or banked up under it; a hand below the asphalt, which lies there on its own
  vec4 c = cutAt(p, landH(p));
  // (not where the middle of a square has few corners, js/land/coarse.js: one of them would take too much down with it)
  bool few = (iP.w < 0. || iP.w > 3.5 && iP.w < 7.5) && min(min(h.x, h.y), (iP.w < 0. ? 32. : 16.) - max(h.x, h.y)) > .5;
  vP = vec3(p.x, c.x - (few ? 0. : .12 * c.y * c.y), p.y);
  vR.xz = (iP.xy - uNear.xz) + (vec2(g.x, -g.y) - vec2(odd.x, -odd.y)) * cell;
  vR.y = vP.y - uNear.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const LAND_NORMAL = `
// west, east, north, south
vec2 side4(int i) { return (i < 2 ? vec2(1., 0.) : vec2(0., 1.)) * ((i & 1) == 0 ? -1. : 1.); }
// normal of the ground, from heights no finer than px metres
vec3 landN(vec2 xz, float px) {
  vec2 q = abs(xz - uLandC);
  float d = max(q.x, q.y);
  int l = 0;
  for (int i = 0; i < 4; i++) if (l == i && (d > uLand[i].w * .9 || px * uLand[i].z > 1.2)) l = i + 1;
  float e = 1. / uLand[l].z;
  vec2 s = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec2 o = side4(i);
    s -= o * landL(l, xz + o * e).x;
  }
  return normalize(vec3(s.x, 2. * e, s.y));
}
`;
// The ground has two programs, or Windows would work on one for a quarter of a minute: with FAR before it this is the one for squares that lie
// wholly beyond NEAR metres, without what only shows near the eye; without FAR it leaves out what is only for land beyond the finest table of
// kinds. js/land/show.js gives each square its own; both must say the same where they meet
export const NEAR = 260,
  FAR = '#define FAR\n',
  // Near the eye it has more: a square with no water anywhere near does without beach and bed, one without a slope without the walls.
  // What stands between these switches must come to nothing there, or squares would show their edges
  DRY = '#define DRY\n',
  GENTLE = '#define GENTLE\n',
  // What only one square in thousands ever shows is added to the ground by the sea, never both: the player's footprints, and what a diver sees of the bed
  TROD = '#define TROD\n',
  DIVING = '#define DIVING\n',
  // and until it rains for the first time none of them knows of rain, a fifth of the compiler's work
  UNSOAKED = '#define UNSOAKED\n';
export const LAND_FS = `
${LAND_GLSL}
${COVER_GLSL}
${LAND_NORMAL}
${PLACE_GLSL}
${SOIL_GLSL}
${DEPTH_GLSL}
${CUT_GLSL}
${MIRROR_GLSL}
${HILLS_GLSL}
uniform vec3 uStone, uStoneOwn;  // colour of the rock in this part of the country, and round a place that names its own (js/land/soil.js)
uniform vec4 uStoneAt;
uniform vec4 uRock;  // a finer sheet of ground lies here (js/land/patch.js): its middle, half its side, 1 when it is there
${PARCEL_GLSL}
uniform float uHills;  // 0: no search for hills in the way of the sun
uniform float uWoods;  // so far away trees are drawn one by one; beyond, the ground has the colour of their crowns
uniform vec4 uStep[28];  // footprints of the player in the sand (js/th/beach/prints.js): x, z from uNear, the way they point (turned by 10 for a left foot), whole
// seconds of age + how deep; [0].w: how many
varying vec3 vP;
uniform vec3 uNear;
uniform vec2 uCorner;
varying vec3 vR;
varying vec2 vQ;
// The sea runs up the sand and back (the last line of surge() in js/shade/land-water.js: keep the two alike). up: metres above its level.
// -> seconds since the water last left this spot, counting on while the next wave covers it, 99 where it does not come; metres of water above it now;
// 1 while the water goes down
vec3 ebbed(vec2 q, float up) {
  float f = uTime * .92 + textureLod(tNoise, q / 240., 2.).r * 16., s = clamp(up / .15, -1., 1.);
  if (up > .15) return vec3(99., 0., 1.);
  return vec3(mod(f - (3.14159265 - asin(s)), 6.2831853) / .92, max(sin(f) - s, 0.) * .15, smoothstep(.25, -.25, cos(f)));
}
// one footprint, a sole from heel to toes with its inner side hollow; o: from its middle, y the way it points, x to the outer side -> height, how much pressed
vec2 sole(vec2 o) {
  float y = clamp((o.y + .13) / .27, 0., 1.), half_ = mix(.034, .047, smoothstep(.25, .72, y)), mid = .010 * smoothstep(.15, .45, y) * smoothstep(.75, .5, y);
  float e = length(vec2(max(abs(o.x - mid) - half_ + .03, 0.), max(abs(o.y - .005) - .105, 0.))) - .03;  // metres out of its edge
  float in_ = smoothstep(.006, -.014, e), heel = smoothstep(.30, .1, y), ball_ = smoothstep(.55, .72, y);
  return vec2(-.026 * in_ * (.62 + .38 * max(heel, ball_)) + .010 * smoothstep(-.002, .012, e) * smoothstep(.06, .015, e), in_);
}
// height of what lies loose: the grain of the two grounds a and b, b's share m, and on sand the dents of many feet
float grainH(float a, float b, float m, vec2 q, float dent, float px, float lp, vec2 gx, vec2 gy) {
  float g = dent > 0. ? textureLod(tNoise, rounded(q / 24. * 512., 1. - smoothstep(.01, .03, px)) / 512., max(lp - 4.6, 0.)).a - .5 : 0.;
  return mix(textureGrad(tSoil, vec3(q / 2.4, a), gx / 1.2, gy / 1.2).a, textureGrad(tSoil, vec3(q / 3.2, b), gx / 1.6, gy / 1.6).a, m) * .035 + g * dent;
}
// where weed grows on the bed of the sea: whole stretches have none
float meadow(vec2 xz) {
  vec2 p = xz + uO * vec2(1., -1.);
  return mix(.12, 1., smoothstep(.46, .60, textureLod(tNoise, p / 2900., 0.).r * .6 + textureLod(tNoise, p / 1130. + .4, 0.).b * .4));
}
// how far a field has come: stage() of js/land/paint.js once more, for those beyond its reach. c: the picture's own colour, 0 to 1
float stageOf(vec3 c, float seed) {
  float l = c.r + c.g + c.b + .004, green = (2. * c.g - c.r - c.b) / l, warm = (c.r - c.b) / l;
  if (l < .6 && green < .06) return .2 + .1 * seed;
  if (green > .1) return .45 + .25 * clamp((green - .1) * 4., 0., 1.) + .06 * (seed - .5);
  if (green > .045) return seed < .35 ? .32 + .1 * seed : warm > .13 ? .78 : .5;
  if (warm > .16) return seed < .4 ? .8 : seed < .8 ? .95 : .1;
  return seed < .25 ? .25 : seed < .42 ? .1 : seed < .55 ? .36 : .95;
}
${RICE_GLSL}
vec3 paddyAt(float s) {
  // mud that has stood under water for months is greyer than the earth of the uplands
  return s < .16 ? mix(uEarth, vec3(.175, .140, .098), .6) : s < .30 ? vec3(.085, .072, .045) : s < .46 ? vec3(.105, .165, .040) : s < .72 ? vec3(.085, .150, .026) : s < .88 ? vec3(.40, .28, .075) : vec3(.33, .25, .125);
}
vec3 cropAt(float s) { return s < .3 ? mix(uEarth, vec3(.20, .155, .10), .4) : s > .87 ? vec3(.33, .25, .125) : vec3(.095, .155, .035); }
// hills between the sun and a place far outside the shadow maps: along the ray, in steps that grow
float hillSun(vec3 P) {
  float v = 1., a = 80.;
  for (int i = 0; i < 6; i++) {
    vec3 q = P + uSun * a;
    v = min(v, (q.y - landR(q.xz) + 3.) / (a * .05) + .6);
    a *= 2.2;
  }
  return clamp(v, 0., 1.);
}
// a wall of rock or earth, seen from the side: pattern and height, of layer l by its scale s.x and of m by s.y. gx, gy: what a dot of the picture covers
void wall(float l, float m, vec2 s, vec3 P, vec3 N, vec3 gx, vec3 gy, out vec4 a, out vec4 b) {
  vec2 w = abs(N.xz);
  float k = smoothstep(.35, .65, w.x / (w.x + w.y + 1e-4));
  a = b = vec4(0.);
  for (int i = 0; i < 4; i++) {
    bool x = (i & 1) == 0;
    vec4 t = soilTex(i < 2 ? l : m, x ? P.xy : P.zy, i < 2 ? s.x : s.y, x ? gx.xy : gx.zy, x ? gy.xy : gy.zy) * (x ? 1. - k : k);
    if (i < 2) a += t;
    else b += t;
  }
}
void main() {
  if (oldSide(vP.xz)) discard;
  if (uRock.w > 0. && max(abs(vP.x - uRock.x), abs(vP.z - uRock.y)) < uRock.z) discard;
  if (vP.y < -1.7 && uCam.y > -1.5) {
    // the bed of the Gulf or a river, seen at a flat angle through the water of Bangkok before it (1.6 m below the streets): that hides it
    vec2 thru = mix(uCam.xz, vP.xz, (uCam.y + 1.6) / (uCam.y - vP.y)), in_ = min(thru - uOld.xy, uOld.zw - thru);
    if (min(in_.x, in_.y) > 0.) discard;
  }
  vec2 rim = min(vP.xz - uOld.xy, uOld.zw - vP.xz);
  if (min(rim.x, rim.y) > 0.) {
    float wet = groundKind(vP.xz);
    if (vP.y < -.2 || wet == 9. || wet == 24.) discard;  // a river of Bangkok's, which this would cover
  }
  vec3 sx = dFdx(vR), sy = dFdy(vR);
  vec2 gx = sx.xz, gy = sy.xz, qn = vR.xz;  // qn: for patterns that repeat in 480 m
  float d = length(uCam - vP), px = max(length(gx), length(gy));
  vec3 N = landN(vP.xz, px * .7), tint = groundTint(vP.xz, px * .6), a = tint;
  vec4 way_ = cutAt(vP.xz, 0.);
  if (way_.y > 0.) {
    // the bank beside a road, from its finished heights: the slope of the triangles themselves showed each of them, sharp as folded paper
    vec2 s_ = vec2(0.), q_ = abs(vP.xz - uCut[0].xy - .5 / uCut[0].z) * uCut[0].z;
    float o_ = max(1.2, px);
    o_ = mix(o_, max(o_, 5.), smoothstep(.44, .5, max(q_.x, q_.y)));  // the wide sheet has 5 m to a dot
    for (int i = 0; i < 4; i++) {
      vec2 to = side4(i), at = vP.xz + to * o_;
      s_ -= to * cutAt(at, landH(at)).x;
    }
    N = normalize(mix(N, normalize(vec3(s_.x, 2. * o_, s_.y)), min(1., way_.y * 4.)));
  }
  // earth and turf swallow the sky between their crumbs and blades: with any shine all that lies in the shade turns grey
  float rough = .99, f0 = .008, H = 0., ao = 1., wetness = 0.;
  vec2 dH = vec2(0.);  // what is known of the slope of H from dot to dot
  float fine_ = min(length(gx), length(gy)), k = groundKind(vP.xz);
  vec2 lw = landW(vP.xz);
  // the bed of a lake that stands above its water, in teeth along the bank, is land too
  float dry_ = lw.y > -400. ? smoothstep(-.7, -.1, lw.x - lw.y) : 0.;
  if (k != 9. && k != 24.) {
    // the farther table knows the ground in squares of ten metres and more: nothing out there ends in steps. Water keeps to its shore
    vec2 z1 = textureLod(tNoise, vQ / 48., max(log2(px * 10.7), 0.)).rg - .5, z2 = textureLod(tNoise, vQ / 9.6, max(log2(px * 57.), 0.)).gb - .5;
    float k_ = groundKind(vP.xz + z1 * 26. + z2 * 9.);
    if (k_ != 9. && k_ != 24.) k = k_;
    dry_ = 1.;
  }
  a = tint = mix(tint, ashore(tint, lw.x - lw.y), dry_);
  if (wooded(k) && d < uWoods) {
    // under the trees: earth and, where the wood is wild, the green of all that wants to become a tree
    Soil S = soilOf(k, 0., tint);
    vec3 young = vec3(.052, .078, .022) * (.7 + .6 * textureLod(tNoise, vQ / 20., max(log2(px * 24.), 0.)).b);
    a = mix(mix(mix(S.ca, S.cb, S.m) * .8, young, (k == 1. ? .92 : .25) * smoothstep(14., 55., d)), tint, smoothstep(uWoods * .7, uWoods, d));
  }
  if (d < 5000.) {
    // what is smaller than a dot of the satellite's picture: patches in the grass and on the fields, and in a town gardens between yards
    float lm = log2(max(px, 1e-3) * 512.);
    vec4 m1 = textureLod(tNoise, vQ / 32., max(lm - 5., 0.)), m2 = textureLod(tNoise, vQ / 96. + .3, max(lm - 6.6, 0.));
    float far = 1. - smoothstep(2500., 5000., d), patch_ = (m1.r - .5) * .6 + (m2.g - .5) * .5;
    if (k == 6.) {
      float garden = smoothstep(-.42, .26, patch_ + (m1.b - .5) * .35);  // worn by degrees: with hard edges it is camouflage
      a = mix(a, mix(a * vec3(1.06, 1., .93), vec3(.088, .115, .036), garden * .85), far);
    } else a *= 1. + patch_ * .55 * far;
  }
  // fields keep what stands on them as far as anyone knows it: water, young green, gold, stubble, with the rows of the plough
  float afar = 0.;
  if (k == 5. || k == 4.) {
    vec4 I = groundInfo(vP.xz);
    vec2 off_ = abs(vP.xz - uLandC);
    float reach_ = max(off_.x, off_.y), out_ = smoothstep(.85, .98, reach_ / max(uCover_[0].w, 1.)), in_ = smoothstep(.5, 1.2, I.z + px * .25) * (1. - out_);
#ifdef FAR
    if (out_ > 0. && N.y > .97) {
      // beyond the table of fields: the same parcels, worked out here; and where they are smaller than a dot, the colour of them all together.
      // The picture from space alone would leave a bare plain
      float fine = 1. - smoothstep(9., 34., px);
      vec3 all_ = k == 5. ? (uMonth > 6.5 && uMonth < 10.5 ? paddyAt(rice(0., .5)) : vec3(.225, .178, .082)) : mix(vec3(.225, .200, .080), uEarth, .3), c = all_;
      float bund = 0.;
      if (fine > 0.) {
        Parcel F = parcel(vec2(vP.x + uO.x, -vP.z - uO.y));
        vec2 m = vec2(F.mid.x - uO.x, -F.mid.y - uO.y);
        float s = stageOf(tintL(reach_ < uCover_[2].w * .95 ? 2 : 3, m).rgb, F.seed);
        if (k == 5.) s = rice(s, F.seed);
        c = (k == 5. ? paddyAt(s) : cropAt(s)) * (.88 + .24 * fract(F.seed * 37.));
        bund = (1. - smoothstep(.4, 1. + px, F.edge)) * min(1., 1.6 / px);
        c = mix(c, vec3(.100, .115, .045), bund);
        if (k == 5.) afar = out_ * fine * (1. - bund) * smoothstep(.15, .18, s) * (1. - smoothstep(.40, .46, s)) * (s > .3 ? .5 : .8);
      }
      float lum = clamp(dot(a, vec3(.3, .55, .15)) / .16, .65, 1.35);
      a = mix(a, mix(all_, c, fine) * lum, out_ * .78);
    }
#endif
    if (I.x == k && in_ > 0.) {
      float s = I.y, lum = dot(a, vec3(.3, .55, .15)) / .13;
      vec3 c = k == 5. ? paddyAt(s) : cropAt(s);
      vec2 e = vec2(-sin(I.w), cos(I.w));
      float row = dot(vec2(vQ.x, -vQ.y), e), w = k == 4. ? 1.2 : 3.6;
      c *= 1. + (k == 4. || s > .7 || s < .16 ? .22 : .08) * cos(row * 6.2831853 / w) * (1. - smoothstep(.15, .5, px / w));
      c *= .86 + .28 * textureLod(tNoise, vQ / 27., max(log2(max(px, 1e-3) * 19.), 0.)).g;
      a = mix(a, c * mix(1., clamp(lum, .5, 1.6), .5), in_ * .72);
      if (k == 5.) afar += in_ * smoothstep(.15, .18, s) * (1. - smoothstep(.40, .46, s)) * (s > .3 ? .62 : .95);
    }
  }
  // Terraces beyond the finest table, which alone has them in its heights (paddies() of js/land/height.js, the same steps): level ground, a wall of
  // grass, level ground
  float lean_ = length(N.xz) / max(N.y, .1), wide_ = px * lean_ / 1.1;
  vec2 to_ = abs(vP.xz - uLandC);
  float terr = k == 5. ? smoothstep(.050, .065, lean_) * smoothstep(.80, .98, max(to_.x, to_.y) / max(uLand[0].w, 1.)) * (1. - smoothstep(.3, .8, wide_)) : 0.;
  if (terr > 0.) {
    float i_ = floor(lw.x / 1.1);
    i_ -= step(lw.x, (i_ + .18 * sin(i_ * 2.399)) * 1.1);
    i_ += step((i_ + 1. + .18 * sin((i_ + 1.) * 2.399)) * 1.1, lw.x);
    float lo_ = (i_ + .18 * sin(i_ * 2.399)) * 1.1, up_ = (i_ + 1. + .18 * sin((i_ + 1.) * 2.399)) * 1.1;
    float half_ = clamp(lean_ * .82, .085, .25), at_ = abs((lw.x - lo_) / (up_ - lo_) - .97 + half_), wall = 1. - smoothstep(half_ - wide_ * .5, half_ + wide_ * .5, min(at_, 1. - at_));
    a = mix(a, mix(a * (.86 + .28 * fract(i_ * .618)), vec3(.075, .110, .032), wall), terr);
    N = normalize(mix(N, mix(vec3(0., 1., 0.), normalize(vec3(N.x / lean_ * .8, 1., N.z / lean_ * .8)), wall), terr));
    afar *= 1. - terr * wall;
  }
  // in reach of the finest table the banks are in the ground, and grass holds them
  if (k == 5.) a = mix(a, vec3(.075, .110, .032), smoothstep(.16, .34, lean_) * (1. - terr) * .8);
  vec2 sea_ = lw;
  // sand is never greener than it is red: there the picture from space has the shallows beside it
  if (k == 8.) a = mix(a, uSand * .85, smoothstep(.0, .05, tint.g - tint.r));
  if (k == 9. && sea_.y > -400.) {
    // the bed of water; and what has been raised out of it, the bank of a pier or a road, is sand and not the blue of the picture
    vec3 sand_ = mix(vec3(.20, .17, .12), vec3(.42, .36, .26), smoothstep(.02, .10, dot(tint, vec3(.3, .5, .2))));
    a = mix(sand_, abs(sea_.y) < .3 ? uSand * .85 : uEarth, smoothstep(-.1, .3, vP.y - sea_.y));
  }
  vec3 base = a;
  float near = (1. - smoothstep(.10, .32, fine_)) * (1. - smoothstep(70., 260., d)) * (1. - smoothstep(.75, .95, max(abs(vP.x - uLandC.x), abs(vP.z - uLandC.y)) / max(uCover_[0].w, 1.)));
#ifndef FAR
  if (near > 0.) {
    float lp = log2(max(px, 1e-4) * 512.);
    vec4 n1 = textureLod(tNoise, qn / 48., max(lp - 5.6, 0.)), n2 = textureLod(tNoise, qn / 7.5, max(lp - 2.9, 0.));
    float again = smoothstep(45., 170., d);  // from afar one sees that small patterns repeat
    n2 = mix(n2, vec4(.5), again * .85);
    vec4 I = groundInfo(vP.xz + fray(n1, n2));
    k = I.x;
    // the bed of the sea is sand, with dark patches of weed and stones where it is deeper
    vec2 sea = lw;
    float under = k == 9. && abs(sea.y) < .3 && I.y < .24 ? 1. : 0.;  // (more than .24: a river or canal in reach of the tide, whose bed is mud)
    if (under > .5) k = 8.;
    float field = float(k == 4. || k == 5.), flood = 0.;
    float ridge = field * (1. - smoothstep(.35, .75, I.z + (n2.b - .5) * .3));
    if (k == 5.) ridge = max(ridge, smoothstep(.14, .30, lean_ + (n2.b - .5) * .1));
    if (ridge > .5) k = 0.;
    Soil S = soilOf(k, I.y, tint);
    vec4 A = vec4(0.), A2 = A, B = A;
    for (int i = 0; i < 3; i++) {
      vec4 t = soilTex(i < 2 ? S.a : S.b, i == 1 ? qn.yx : qn, i == 0 ? 1. / 2.4 : i == 1 ? 1. / 10. : 1. / 3.2, i == 1 ? gx.yx : gx, i == 1 ? gy.yx : gy);
      if (i == 0) A = t;
      else if (i == 1) A2 = t;
      else B = t;
    }
    // The photographs are kept in shares of their mean: among green sprouts brown earth is then "less green", which is pink
    float pale = S.a == SPROUTS ? .7 : 0.;
    A.rgb = mix(A.rgb, vec3(dot(A.rgb, vec3(.3, .55, .15))), pale);
    A2.rgb = mix(A2.rgb, vec3(dot(A2.rgb, vec3(.3, .55, .15))), pale);
    float m = S.m + (n1.r - .5) * 1.5 + (n2.g - .5) * .9 + (B.a - A.a) * .30;
    m += smoothstep(.2, .9, way_.y) * .7 * step(.05, abs(way_.x));  // bare earth where it has been cut
    // and where feet and wheels leave the road: a ragged strip along its edge, trodden through here, grown over there
    m += smoothstep(.15, .95, way_.y + (n2.r - .5) * .9 + (n1.a - .5) * .5) * step(.01, way_.y) * .75;
    float swept = k == 6. ? smoothstep(.3, .75, I.w / 3.1416 + (n1.b - .5) * .4 + (n2.g - .5) * .2) : 0.;  // a yard under the broom (js/land/paint.js)
    m = mix(smoothstep(.38, .62, m), 1., swept);
    vec3 ca = S.ca * A.rgb * mix(vec3(1.), A2.rgb, .55 * (1. - .8 * again)), cb = S.cb * B.rgb;
    // no lawn is one green: dry where the soil is thin, lush where water stands, in patches of half a metre to three
    float turf = S.a == GRASS ? 1. - .8 * again : 0., thirst = smoothstep(.36, .68, n2.g * .55 + n1.r * .45 + (n2.a - .5) * .25);
    vec3 hue_ = mix(vec3(1.), mix(vec3(.80, .98, .80), vec3(1.45, 1.20, .84), thirst), turf);
    ca *= hue_;
    if (swept > 0.) {
      // trodden smooth, the broom's strokes in wide arcs, and what has fallen from the trees since the morning
      cb = mix(cb, mix(uEarth, vec3(dot(uEarth, vec3(.4))), .25) * 1.25 * (.75 + .25 * B.rgb) * (.86 + .28 * n1.a), swept);
      if (px < .03) {
        vec2 c_ = floor(qn / .15), at_ = fract(qn / .15) - .5;
        float r_ = h21(c_ + 3.1), t_ = r_ * 41.;
        at_ = mat2(cos(t_), sin(t_), -sin(t_), cos(t_)) * (at_ - (vec2(h21(c_ + 17.7), h21(c_ + 29.3)) - .5) * .5) * .15;
        float leaf_ = abs(at_.y) - .016 * (1. - at_.x * at_.x / (.034 * .034)), there = step(fract(r_ * 13.), .10 + .75 * smoothstep(.50, .72, n2.b * .7 + n1.g * .3));
        leaf_ = smoothstep(px * .6, -px * .6, leaf_) * step(abs(at_.x), .034) * there * (1. - smoothstep(.008, .03, px));
        cb = mix(cb, mix(vec3(.13, .062, .024), vec3(.33, .21, .07), fract(r_ * 7.)) * (.75 + .5 * smoothstep(.0, .004, abs(at_.y))), leaf_ * swept);
      }
    }
    a = mix(ca, cb, m);
    // The slope of its grain for every dot by itself: dFdx() is one for each four, and in low light beaches and lawns fell into squares, as if woven.
    // Over more than a dot of the photograph, whose own grid would show otherwise
    float dry = smoothstep(.45, .9, sea.x - sea.y + (n1.g - .5) * .3), dent = k == 8. && sea.y > -400. ? .10 * dry * (1. - smoothstep(.05, .2, px)) : 0., s0 = 0.;
    float far_ = max(1., 3.6 / float(textureSize(tSoil, 0).x) / max(px, 1e-4)), m_ = k == 8. ? 0. : m;
    for (int i = 0; i < 3; i++) {
      float h_ = grainH(S.a, S.b, m_, qn + (i == 0 ? vec2(0.) : i == 1 ? gx : gy) * far_, dent, px, lp, gx, gy);
      if (i == 0) s0 = h_;
      else dH += (i == 1 ? vec2(1., 0.) : vec2(0., 1.)) * (h_ - s0) / far_;
    }
    dH *= (1. - .6 * swept) * (1. - .45 * turf * (1. - m));  // (as deep as earth it looked like moss)
    ao = mix(1., .55 + .75 * mix(A.a, B.a, m), .7);
    // some steps away the blades hide the ground, also where the card draws none of them
    vec4 lawn = sward(k, I.y, clumps(n1, n2) * (1. - swept), tint);
    lawn.w *= 1. - .95 * swept;
    // (near by one looks between the blades down to where hardly any light comes; the further off, the more one sees only their tips)
    float tips = smoothstep(6., 45., d);
    lawn.w *= smoothstep(2., 14., d);
    a = mix(a * mix(1., .62, lawn.w * (1. - tips)), lawn.rgb * mix(vec3(1.), hue_, .55) * mix(.16 + .62 * A.a * A.a + .30 * n2.b * n1.r, .42 + .5 * A.a + .3 * n2.b, tips) * (.80 + .42 * n1.b), lawn.w * .85);
    dH *= 1. - lawn.w * .7;
    // where a beach ends its sand has blown over the soil, and soil has washed down on the sand (not where it ends in the sea)
    if (under < .5 && k != 9. && k < 24.5) {
      float s = shareOf(8., vP.xz + fray(n1, n2) * .8);
      if (s > .0 && s < 1.) {
        float both = smoothstep(.0, .9, 1. - abs(2. * s - 1.) + (n2.a - .5) * .5) * .9 * (sea.y > -400. ? smoothstep(.35, .9, sea.x - sea.y) : 1.);
        a = mix(a, mix(uSand, uEarth, .42) * .85 * mix(vec3(1.), A.rgb, .5), both);
        ao = mix(ao, 1., both * .5);
      }
    }
    // rows
    vec2 e = vec2(cos(I.w), sin(I.w));
    vec2 o_ = uNear.xz - uCorner;
    float row = dot(vec2(qn.x, -qn.y), vec2(-e.y, e.x)) + mod(dot(vec2(o_.x, -o_.y), vec2(-e.y, e.x)), 1.2);
    if (k == 4.) {
      float c = .5 + .5 * cos(row * 6.2831853 / 1.2 + (n2.r - .5) * 1.4);
      c = mix(c, .5, smoothstep(.12, .5, px));
      H += c * .16;
      ao *= .65 + .5 * c;
    }
    if (k == 5.) {
      // water stands in the field from the first harrowing until the grain ripens
      flood = smoothstep(.12, .2, I.y) * (1. - smoothstep(.45, .56, I.y));
      flood *= smoothstep(.0, .05, .62 + (n1.b - .5) * .7 - A.a * .4 * smoothstep(.3, .1, I.y));
      a = mix(a, a * .45 + vec3(.012, .012, .006), flood);
      ao = mix(ao, 1., flood);
      H *= 1. - flood;
      dH *= 1. - flood;
    }
    if (k == 11.) {
      // the last tide has left puddles between the roots, and the mud shines
      flood = smoothstep(.50, .56, n1.b * .6 + n2.g * .25 + (1. - A.a) * .22);
      a = mix(a * 1.15, a * .5 + vec3(.010, .011, .007), flood);
      ao = mix(ao, 1., flood);
      H *= 1. - flood;
      dH *= 1. - flood;
      rough = .86;
      f0 = .012;
    }
    // sand and earth by the water's edge
    vec2 w = lw;
    float shore = smoothstep(.42, .05, w.x - w.y + (n1.g - .5) * .25) * step(-400., w.y);
#ifndef DRY
    if (k == 8. && w.y > -400.) {
      // a beach: soft and full of dents where it is dry, in ripples where the water runs off, and the line of the last tide between the two:
      // twigs, leaves, bits of coral
      float up = w.x - w.y;
      vec4 g1 = textureLod(tNoise, rounded(qn / 24. * 512., 1. - smoothstep(.01, .03, px)) / 512., max(lp - 4.6, 0.)), g2 = textureLod(tNoise, qn.yx / 6., max(lp - 2.6, 0.));
      H += sin((up * 9. + (n2.r - .5) * 3. + (n1.b - .5) * 9.) * 6.28) * .006 * (1. - dry) * (1. - smoothstep(.02, .06, px));
      a *= mix(1., .90 + .22 * g1.a, dry);
      float line = smoothstep(.22, .02, abs(up - .85 - (n1.r - .5) * .9 - (n2.b - .5) * .2)), bits = smoothstep(.56, .68, g2.a * .6 + n2.a * .4);
      a = mix(a, mix(vec3(.17, .125, .085), vec3(.55, .50, .44), step(.62, g2.r)), line * mix(bits, .25, smoothstep(.03, .15, px)) * .55);
    }
#endif
    a *= mix(1., k == 8. ? mix(.64, .82, smoothstep(.0, .5, w.y - w.x)) : .6, shore);
    if (under > .5) a = mix(a, vec3(.035, .042, .018), smoothstep(.54, .66, n1.g * .7 + textureLod(tNoise, vQ / 160., max(lp - 7.3, 0.)).r * .4 + n2.r * .12 - .06) * smoothstep(.7, 1.8, w.y - w.x) * .8 * meadow(vP.xz));
    // where the last wave has just run off the sand shines like glass
    float sheen = 0., film = 0., rise = w.x - w.y, gone_ = 99.;
#ifndef DRY
    if (k == 8. && w.y > -400. && rise > -.17 && rise < .5) {
      // the grains drink the water: a mirror at first, then dark and dull until the next wave
      // under the wave it is the water that shines, not the sand, and further down it is the sea's bed like any other: no line between the two
      vec3 tide_ = ebbed(vQ, rise + (n2.g - .5) * .02);
      float cover = tide_.y, bare = smoothstep(.035, .0, cover), down = smoothstep(-.17, -.02, rise) * smoothstep(.15, .085, rise + (n2.g - .5) * .02);
      // the front comes in lobes (js/shade/land-water.js): what it is about to reach is still as dull as the last wave left it, and wet once it is over it
      float fresh_ = cover > 0. ? max(smoothstep(.02, .06, cover), tide_.z) : 0., since = tide_.x * (1. - fresh_);
      gone_ = cover > 0. ? 0. : since;
      film = exp(-since * .30) * bare;
      sheen = max(smoothstep(.24, .12, rise + (n1.g - .5) * .10) * .55, min(1., exp(-since * .28) * 1.1)) * smoothstep(.12, .03, cover) * down;
      a *= mix(1., .80, exp(-since * .22) * down) * mix(1., .92, smoothstep(.30, .16, rise + (n1.g - .5) * .08) * down);
      float flat_ = mix(1., .22, smoothstep(.34, .16, rise + (n1.g - .5) * .08) * down);
      H *= flat_;
      dH *= flat_;
      // bubbles stay behind in threads, thickest where the wave turned, and burst one after another
      vec4 w1 = textureLod(tNoise, vQ / 1.9, max(lp - .93, 0.)), w2 = textureLod(tNoise, vQ.yx / .7 + .4, max(lp + .5, 0.));
      float web = min(min(abs(w1.r - .5), abs(w1.g - .5)), min(abs(w2.r - .5), abs(w2.b - .5)) + .01), left = exp(-since * .8) * smoothstep(-.05, .13, rise) * step(.02, since);
      float lace = max(smoothstep(.05 * left + .004, .0, web) * left, smoothstep(.018, .0, abs(rise - .138 + (w1.b - .5) * .03)) * step(.52, w2.g) * exp(-since * .5) * step(since, 50.));
      a = mix(a, vec3(.80, .82, .80), lace * bare * .8);
      film *= 1. - lace;
    }
#endif
    rough = mix(mix(rough, .42, shore), .09, sheen);
    f0 = mix(f0, .03, max(shore, sheen));
    H *= 1. - .92 * sheen;
    dH *= 1. - .92 * sheen;
    // footprints, deeper where the sand is wet. The next wave runs over them from the sea inward: soft edges are left, the one after it takes the rest
#ifdef TROD
    if (k == 8. && d < 26. && uStep[0].w > 0.) {
      float soft_ = mix(1., 1.45, smoothstep(.34, .16, rise));
      for (int i = 1; i < 28; i++) {
        if (uStep[i].w <= 0.) continue;
        vec2 o = vR.xz - uStep[i].xy;
        if (dot(o, o) > .06) continue;
        float left_ = uStep[i].z > 5. ? -1. : 1., t_ = uStep[i].z - (left_ < 0. ? 10. : 0.), cs = cos(t_), sn = sin(t_), age = floor(uStep[i].w), deep_ = fract(uStep[i].w) / .95 * soft_;
        deep_ *= age <= gone_ ? 1. : age <= gone_ + 6.8 ? .38 : 0.;
        vec2 X = vec2(cs, sn) * left_, Y = vec2(sn, -cs), p_ = vec2(dot(o, X), dot(o, Y));
        vec2 h_ = sole(p_);
        const float E = .003;
        vec2 g_ = vec2(sole(p_ + vec2(E, 0.)).x, sole(p_ + vec2(0., E)).x) - h_.x;
        dH *= 1. - h_.y * min(deep_, 1.);  // the sole presses the grain flat
        vec2 lean_ = (X * g_.x + Y * g_.y) / E * deep_ * (1. - smoothstep(.02, .05, px));
        dH += vec2(dot(lean_, gx), dot(lean_, gy));
        a *= 1. - .26 * h_.y * min(deep_, 1.);
        ao *= 1. - .35 * h_.y * min(deep_, 1.);
      }
    }
#endif
    wetness = max(mix(afar, flood, near), film * near * .8);
    a = mix(base, a, near);
    H *= near;
    dH *= near;
    ao = mix(1., ao, near);
  }
#endif
  if (near <= 0.) wetness = afar;
  // walls: nothing that lies on level ground holds there
  float steep = k == 4. || k == 5. ? smoothstep(.58, .42, N.y) : smoothstep(.80, .58, N.y);  // the bank of a field is earth and grass, no rock
  wetness *= smoothstep(.90, .965, N.y);  // water lies level: on the steps of a terrace, not on the walls between them
#ifndef GENTLE
  if (steep > 0.) {
    vec3 q = vec3(vQ.x, vP.y, vQ.y);
    float worn = float(k == 17. || k == 8. || (uRock.w > 0. && (k == 9. || k == 24.))), lime = k == 13. || worn > .5 ? 1. : smoothstep(.70, .52, N.y);
    // what was dug for a road or a railway shows the country's earth, and by degrees: its slope changes from one triangle to the next
    float dug = smoothstep(.02, .12, way_.y) * step(.05, abs(way_.x));
    if (k != 13.) lime *= 1. - dug;
    bool rock = lime > .5;
    vec4 w1, w2;
    // From some hundred metres off its cracks have run into one grey, and walls hung there like curtains: then the same look takes the rock
    // in the large, ledges and hollows of twenty metres. Between the two sizes it says nothing for a moment
    float big = rock && px > .3 ? smoothstep(.3, .6, px) : 0., small_ = px > .3 && rock ? 0. : rock ? smoothstep(.3, .15, px) : 1.;
    wall(rock ? CLIFF : LATERITE, rock ? KARST : STONE, vec2(rock ? (px > .3 ? 1. / 160. : 1. / 9.) : 1. / 4., 1. / 34.), q, N, sx, sy, w1, w2);
    w1 = mix(vec4(1., 1., 1., .5), w1, big + small_);
    float lp = log2(max(px, 1e-4) * 512.);
    // Seen along both axes of the map, and what is seen is mixed: measured along the wall itself, by its direction, a place thousands of metres from
    // the middle jumped by streets with every bend, and the rock had the grain of sawn wood
    vec2 side_ = abs(N.xz);
    float turn_ = smoothstep(.35, .65, side_.x / (side_.x + side_.y + 1e-4));
    // rain has drawn dark and rust-red streaks down the limestone
    float s1 = mix(textureLod(tNoise, q.xy / vec2(40., 420.), max(lp - 5.3, 0.)).r, textureLod(tNoise, q.zy / vec2(40., 420.) + vec2(.55, 0.), max(lp - 5.3, 0.)).r, turn_);
    float s2 = mix(textureLod(tNoise, q.xy / vec2(96., 700.) + .3, max(lp - 6.4, 0.)).g, textureLod(tNoise, q.zy / vec2(96., 700.) + .8, max(lp - 6.4, 0.)).g, turn_);
    vec3 stone = mix(uStone, uStoneOwn, uStoneAt.w * smoothstep(1.25, 1., length(vP.xz - uStoneAt.xy) / max(uStoneAt.z, 1.)));
    vec3 c = rock ? stone * mix(1., .34, smoothstep(.45, .66, s1)) : uEarth * .9;
    if (rock) c = mix(c, vec3(.42, .24, .11), smoothstep(.56, .7, s2) * .7);
    if (worn > .5) c = tint * mix(.62, .8, s2);  // sandstone in the bed of a river: washed clean every year
    float tile = 1. - smoothstep(.08, .4, px);  // from afar one sees that the pattern repeats
    c *= mix(vec3(1.), w1.rgb, .8 - .4 * worn + .35 * big) * mix(vec3(1.), w2.rgb, (.25 + .45 * tile) * (1. - .55 * worn));
    // shrubs in every crack and on every ledge
    vec4 g1 = mix(textureLod(tNoise, q.xy / vec2(25., 19.), max(lp - 4.4, 0.)), textureLod(tNoise, q.zy / vec2(25., 19.) + .4, max(lp - 4.4, 0.)), turn_);
    vec4 g2 = mix(textureLod(tNoise, q.xy / vec2(5.3333333, 5.3), max(lp - 2.4, 0.)), textureLod(tNoise, q.zy / vec2(5.3333333, 5.3) + .2, max(lp - 2.4, 0.)), turn_);
    // the first repeats after 26 m: from afar larger patches, which do not, decide
    float g0 = mix(textureLod(tNoise, q.xy / vec2(240., 141.), max(lp - 7.4, 0.)).r, textureLod(tNoise, q.zy / vec2(240., 141.) + .7, max(lp - 7.4, 0.)).r, turn_);
    g1.b = mix(mix(g0, g1.b, .3), g1.b, tile);
    float leaf = smoothstep(.50, .58, g1.b * .72 + g2.r * .28 + (N.y - .42) * .42 + (1. - mix(.5, w2.a, tile)) * .10 - .03) * (rock ? 1. : .8);
    leaf *= 1. - worn;
    c = mix(c, mix(vec3(.030, .052, .012), vec3(.085, .125, .028), smoothstep(.35, .65, g2.g)) * (.45 + .9 * w1.a), leaf);
    a = mix(a, c, steep);
    H = mix(H, w1.a * (.12 + 5. * big) + w2.a * .5, steep);
    dH *= 1. - steep;
    ao = mix(ao, .55 + .5 * mix(w2.a, w1.a, big), steep);
  }
#endif
  vec2 level = lw;
  float depth = level.y - vP.y;
  // (a cliff that the picture from space took for water, in its shade, is none)
  bool river = near <= 0. && N.y > (level.y > -400. ? .85 : .985) && (k == 24. || (k == 9. && level.y < -400.));
  if (river && depth < -.02 && d < (level.y > -400. ? 2500. : 1000.)) {
    // the foot of the bank: marked as river, but already above the water. As water it would be a row of white teeth
    river = false;
    a = mix(uEarth * .55, tint, .6);
  }
  if (river) {
    // a lake or river too far away for a skin of its own, and from afar the bed of every river, which would
    // shine green through the last metres of a skin: in the skin's colour, by the picture from space
    N = vec3(0., 1., 0.);
    float lum = dot(uBody[1], vec3(.3, .5, .2)) / (dot(tint, vec3(.3, .5, .2)) + .004);
    a = mix(mix(uBody[1], tint * clamp(lum, .3, 3.), .38), SILT, silted(vP.xz, 1.));
    a = twins(vP.xz, a);
    rough = .22;
    f0 = .02;
  }
#ifndef DRY
  else if (depth > 0.) {
    // the bed, as the water above it lets it be seen, with the light that waves gather into lines
    // rivers, moats and ponds lie on dark mud; with the bright ground of their banks they would look like a lawn
    if (near < 1. && abs(level.y) < .3) {
      // weed and stones, as near by
      float w_ = textureLod(tNoise, vQ / 48., max(log2(px * 10.7), 0.)).g * .7 + textureLod(tNoise, vQ / 160., max(log2(px * 3.2), 0.)).r * .4;
      a = mix(a, vec3(.035, .042, .018), smoothstep(.54, .66, w_) * smoothstep(.7, 1.8, depth) * mix(.8, .45, smoothstep(.3, 1.5, px)) * meadow(vP.xz) * (1. - near) * (1. - smoothstep(1500., 4000., d)));
    }
    a = mix(a, vec3(.050, .046, .026), .85 * fresh(level.y) * smoothstep(.05, .7, depth));
    float l1 = textureLod(tNoise, vQ / 6. + uTime * vec2(.021, .013), max(log2(px * 85.), 0.)).r, l2 = textureLod(tNoise, vQ.yx / 5. - uTime * vec2(.017, .023), max(log2(px * 102.), 0.)).g;
    float net = pow(1. - min(1., abs(l1 - l2) * 5.), 4.) * (1. - smoothstep(.03, .25, px)) * smoothstep(.05, .5, depth) * exp(-depth * .35) * (1. - .85 * fresh(level.y));
    // a diver has only the way down in this light: the way to the eye is drawn with the water (js/th/animals/deep.js), and sees ripples in the sand
    float dive = uCam.y < level.y ? 1. - fresh(level.y) : 0.;
    vec3 rock = a;
    a *= bedLight(vP.xz, depth * (1. - .72 * dive), level.y) * (1. + 1.3 * net);
    // (a hand's breadth down the sand lies bare each time the wave draws back, and shines like that above it)
    float down_ = smoothstep(.02, .20, depth);
    rough = mix(rough, 1., down_);
    f0 *= 1. - down_;
    H *= 1. - .5 * down_;
    dH *= 1. - .5 * down_;
#ifdef DIVING
    if (dive > 0.) {
      float q = dot(vQ, vec2(.8, .6)) * 38. + 14. * textureLod(tNoise, vQ / 9.6, 0.).r + 5. * l1, w = (.5 + .5 * sin(q + .6 * sin(q))) * smoothstep(.012, .003, px) * smoothstep(.75, .35, textureLod(tNoise, vQ / 23., 0.).g);
      H += .016 * w * dive;
      a *= 1. + (.34 * w - .12) * dive;
      // no rock in the warm sea is bare: crusts of pink, brown and ochre, dark sponge between them, and in the Andaman Sea the soft purple ones
      // gardens on the sand, where the corals are planted: the ground between them is broken coral and low growth, further than single corals are drawn
      float bed = 0.;
      if (uRich > 0. && depth < 14.5) {
        vec2 en = vec2(vP.x, -vP.z);
        float fringe = textureLod(tNoise, vQ / 7.3, 0.).r - .5;
        bed = .5 + .5 * sin(en.x / 11. + uBeds.x + 2. * sin(en.y / 17. + uBeds.y)) * cos(en.y / 13. + uBeds.z + 1.7 * sin(en.x / 19. + uBeds.w));
        if (uPlot.z > 0.) bed = mix(bed, (.6 + .16 * bed) * (1. - smoothstep(8.6, 10.2, depth)), smoothstep(uPlot.z, uPlot.z * .6, length(vP.xz - uPlot.xy)));
        bed = smoothstep(.46, .60, bed + .3 * fringe) * uRich * smoothstep(1., 2., depth) * (1. - smoothstep(12.5, 14.5, depth));
        // patches with sand between them: lobe() of js/th/animals/garden.js
        bed *= mix(.12, 1., smoothstep(-.16, .10, sin(en.x / 2.3 + uPatch.x + 1.7 * sin(en.y / 3.1 + uPatch.y)) * cos(en.y / 2.7 + uPatch.z + 1.3 * sin(en.x / 4.1 + uPatch.w)) + .5 * fringe));
      }
      float reef = step(length(vP.xz - uReef.xy), uReef.z) * smoothstep(-.6, .6, vP.y - uReef.w),
        stony = max(max(step(abs(k - 13.), .5), reef), max(smoothstep(.75, .55, N.y), .85 * bed)) * dive;
      if (stony > 0.) {
        vec2 e = N.y > .75 ? vP.xz : abs(N.x) > abs(N.z) ? vP.zy : vP.xy;
        vec4 e1 = textureLod(tNoise, e / 11., 0.);
        if (textureLod(tNoise, e / 37. + .1, 0.).g > .5) e = mat2(.8, .6, -.6, .8) * e * .87 + 5.3; // pieces of the pattern turned about, or a wall shows it in rows
        vec4 e2 = textureLod(tNoise, e / 3.1 + .3, max(log2(px * 160.), 0.)), e3 = textureLod(tNoise, e.yx / .83, max(log2(px * 600.), 0.));
        float wet = e2.r * .65 + e3.g * .35, by = e2.b * .6 + e3.r * .4;
        rock = mix(vec3(.13, .105, .06), vec3(.27, .20, .10), smoothstep(.35, .65, e2.g));
        rock = mix(rock, vec3(.36, .15, .19), smoothstep(.50, .56, wet) * .85);
        rock = mix(rock, vec3(.42, .24, .05), smoothstep(.62, .66, by) * mix(.8, .22, bed));
        rock = mix(rock, vec3(.10, .085, .05), bed * .65 * smoothstep(.42, .6, e1.r * .5 + e2.b * .5));
        rock = mix(rock, vec3(.035, .035, .045), smoothstep(.60, .68, e1.b * .5 + e3.b * .5) * .7);
        rock = mix(rock, mix(vec3(.26, .055, .24), vec3(.46, .15, .47), smoothstep(.3, .7, e3.g)), smoothstep(.48, .58, e1.g * .35 + e2.r * .4 + e3.b * .25) * smoothstep(.9, .6, N.y) * mix(.25, .9, andaman(vP.xz)));
        // further than single corals are drawn they thin out as patches: lumps of ochre, violet and pale brown with their shade below them
        float grown = smoothstep(13., 24., d) * (1. - smoothstep(38., 72., d)) * max(reef, bed);
        rock = mix(rock, vec3(.17, .125, .13), .75 * smoothstep(10., 45., d)); // the crusts themselves become one dark colour, or the blue water makes a carpet of them
        if (grown > 0.) {
          float l2 = max(log2(px * 130.), 0.);
          vec4 g1 = textureLod(tNoise, e / 5.1 + .6, l2), g2 = textureLod(tNoise, e / 5.1 + .6 + vec2(0., .045), l2);
          float lump = smoothstep(.53, .60, g1.r * .7 + g1.g * .3), below = smoothstep(.53, .60, g2.r * .7 + g2.g * .3);
          vec3 of = mix(mix(vec3(.40, .33, .10), vec3(.25, .17, .42), smoothstep(.46, .54, e1.r)), vec3(.46, .36, .34), smoothstep(.55, .62, e1.g));
          rock = mix(rock * (1. - .55 * below * grown), of * (.7 + .6 * g1.b), lump * grown);
          H += .22 * lump * grown;
        }
        rock *= (.55 + .9 * e3.r) * mix(vec3(1.), vec3(1.9, .88, 1.12), smoothstep(3., 15., d)); // the red that far water takes: as on the corals (reef.js)
        a = mix(a, rock * (1. + 1.1 * net * max(N.y, 0.)), stony);
        H += (.05 * e2.r + .02 * e3.r) * stony;
      }
    }
#endif
  }
#endif
  // small bumps, from the height of the pattern
  vec3 r1 = cross(sy, N), r2 = cross(N, sx);
  float det = dot(sx, r1);
  vec3 bump = normalize(abs(det) * N - sign(det) * ((dFdx(H) + dH.x) * r1 + (dFdy(H) + dH.y) * r2) + N * 1e-9);
  // Loose ground slips where it is steeper than some 35 degrees, and in sand the light from grain to grain softens it further: dents steeper than that
  // turned away from the sun, and lay as blue-black specks in every beach
  vec3 lean = bump / max(dot(bump, N), .05) - N;
  bump = normalize(N + lean / sqrt(1. + dot(lean, lean) * mix(k == 8. ? 4.6 : 1.6, .05, steep)));
  // never so steep that single dots turn black
  float tilt = max(dot(bump, N), .05);
  bump = normalize(mix(N, bump, min(1., .9 / (sqrt(1. - min(tilt * tilt, 1.)) / tilt + 1e-3))));
  N = normalize(mix(N, bump, .85));
  if (wetness > 0.) {
    vec2 rip = textureLod(tNoise, vQ / 1.9 + uTime * vec2(.02, .013), max(log2(px * 270.), 0.)).rg + textureLod(tNoise, vQ.yx / .8 - uTime * vec2(.03, .01), max(log2(px * 640.), 0.)).rg - 1.;
    N = normalize(mix(N, vec3(rip.x * .03, 1., rip.y * .03), wetness));
    rough = mix(rough, .06, wetness);
    f0 = mix(f0, .025, wetness);
  }
  if (uHills > .5 && d > 120. && uSun.y < .75 && uSunCol.r + uSunCol.b > 1e-4) gVis = mix(1., hillSun(vP), smoothstep(120., 400., d));
  gLoc = byLamps(vP.xz);
  vec3 c = lit(a, N, vP, rough, 0., f0, ao);
  // beside the woods as well: what is not shone upon there has green light from the crowns above, not the blue of the open sky alone
  float leafy = wooded(k) ? 1. : 0.;
#ifndef FAR
  if (leafy < .5 && d < 260. && (k < 3.5 || k == 6. || k == 7.)) {
    float dot_ = ign() * 6.2832;  // the cells of the map have corners, the light has none
    vec2 at_ = vP.xz + vec2(cos(dot_), sin(dot_)) * 9. * sqrt(fract(ign() * 57.31));
    for (int i = 0; i < 4; i++) leafy += .25 * float(wooded(groundKind(at_ + (i < 2 ? vec2(9., 4.) : vec2(-4., 9.)) * ((i & 1) == 0 ? 1. : -1.))));
  }
#endif
  if (leafy > 0. && leafy < .99) c += a * ao * uSkyCol * vec3(.75, .55, .12) * leafy * (1. - smoothstep(150., 260., d));
  if (wooded(k) && d < uWoods) {
    // light that has come down from leaf to leaf, and the few spots where the sun gets through
    float hole = smoothstep(.60, .72, textureLod(tNoise, vQ / 9. + uSun.xz * .3, max(log2(px * 57.), 0.)).g) * (1. - smoothstep(60., 200., d));
    c += a * ao * (uSkyCol * .7 + uSunCol * max(uSun.y, 0.) * (.035 + .30 * hole)) * (1. - smoothstep(uWoods * .7, uWoods, d));
  }
  if (wetness > 0.) {
    // a flooded field: the sky, the hills and the trees along its bunds stand in it, the mud shows at one's feet
    vec3 V = (uCam - vP) / d, R = reflect(-V, N);
    R.y = abs(R.y);
    float F = .02 + .98 * pow(1. - max(dot(N, V), .0), 5.);
    // (the smallest ripples turn to the eye those of their sides that show the sky higher up, not the white haze above the horizon)
    vec3 r = envMap(normalize(R + vec3(0., .16 * smoothstep(.25, .0, R.y), 0.)), .05);
    if (uHills > .5 && F > .05 && d < 2500.) r = hillsIn(vP, R, r, .02, 0.);
    vec4 near_ = mirrored(vP, N, d);
    r = mix(r, near_.rgb, near_.a);
    if (k == 11.) r = mix(r, vec3(.035, .055, .020) * (uSkyCol + uSunCol * .3), .8);  // crowns overhead, hardly any sky
    vec3 mud = a * (uSunCol * max(uSun.y, 0.) * gSun + uSkyCol) * .8;
    c = mix(c, mud * (1. - F) + r * F, wetness);
  }
  gl_FragColor = vec4(c, 1.);
}
`;
// Inside Bangkok's border the country throws no shadow: what is seen there is flat, but the bed of the Gulf drops by 26 m where the two grounds
// stop mixing, and the edge of that drop, itself never drawn, laid a dark strip over the water
export const LAND_DEPTH = `
uniform vec4 uOld;
varying vec3 vP;
void main() {
  vec2 a = min(vP.xz - uOld.xy, uOld.zw - vP.xz);
  if (min(a.x, a.y) > 0.) discard;
  gl_FragColor = vec4(1.);
}`;
