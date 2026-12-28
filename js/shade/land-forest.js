// Woods from about half a kilometre to eight: the pictures of the city's trees (js/shade/tree.js), set out by the graphics card itself. One instance is
// one crown; uRow x uRow of them share a square of ground, and each asks the land what grows there. Further out crowns are fewer and wider.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { TREE_VS } from './tree.js';
import { slotOf } from '../species.js';
import { FALLOW_GLSL, THICKET, GROVE } from '../land/noise.js';
// one kind out of a list of [name, share], by a number r from 0 to 1, as pick() in js/land/woods.js
const deal = (r, list) => {
  let s = `${slotOf[list[0][0]]}.`,
    t = list[0][1];
  for (const [k, share] of list.slice(1)) {
    s = `(${r} > ${t.toFixed(3)} ? ${slotOf[k]}. : ${s})`;
    t += share;
  }
  return s;
};
const K = (k) => `${slotOf[k]}.`;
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
uniform vec3 uHome;  // the scene's origin in the country: east, north; and whether the teak is bare
uniform vec4 uRing;  // distances: nothing, all there, still all there, nothing
uniform int uRow;    // crowns along a side of the square
attribute vec4 iP;   // the square: west and south edge, side, a number of its own
#ifdef SURVEY
attribute vec2 iQ;   // js/land/survey.js
#endif`,
);
s = swap(
  s,
  'void main() {',
  `${LAND_GLSL}${COVER_GLSL}${FALLOW_GLSL}
vec2 rnd(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vU = vC = vec2(0.); vP = vX = vY = vZ = vec3(0.); vI = vF = vG = vec4(0.);
#ifdef SURVEY
  int id = gl_VertexID;
#else
  int id = gl_InstanceID - gl_InstanceID / (uRow * uRow) * (uRow * uRow);
#endif
  float gap = iP.z / float(uRow);
  vec2 ij = vec2(id - id / uRow * uRow, id / uRow), r1 = rnd(ij + iP.w * 911.), r2 = rnd(ij * 3.1 + iP.w * 577. + 40.), g = (ij + .08 + .84 * r1) * gap, spot = iP.xy + vec2(g.x, -g.y);
  vec2 ground = landW(spot);
  float ds0 = length(vec3(spot.x, ground.x + 6., spot.y) - uEye);
  float there = min(smoothstep(uRing.x, uRing.y, ds0), 1. - smoothstep(uRing.z, uRing.w, ds0));
#ifdef SURVEY
  there = 1.;
#endif
  if (r2.x > there || ground.y > ground.x) return;
  float kind = groundKind(spot), dens = 0., tall = 0., n = textureLod(tNoise, spot / 900., 2.).r;
  vec2 place = vec2(uHome.x + spot.x, uHome.y - spot.y);
  float south = smoothstep(-160000., -280000., place.y), isan = smoothstep(110000., 190000., place.x - .15 * place.y), above = place.y > 130000. ? ground.x : 0.;
  float wet = max(south, smoothstep(700., 1100., above));
  float ever = ${deal('r2.y', [
    ['jungle2', 0.4],
    ['jungle1', 0.36],
    ['fig', 0.14],
    ['angsana', 0.1],
  ])};
  float dry = ${deal('r2.y', [
    ['angsana', 0.34],
    ['tamarind', 0.26],
    ['teak', 0.16],
    ['mango', 0.14],
    ['jungle2', 0.1],
  ])};
  float sl = isan > .5 ? dry : ever, m = textureLod(tNoise, spot / 2400., 2.).g;
  if (kind == 1.) {
    dens = .97;
    tall = (wet > .5 ? 12. : 9.) + 12. * n + 9. * r1.x * r1.x * r1.x;
    float mesa = 0.;
    if (above > 950. && place.x > 55000. && place.y > 200000. && place.y < 480000.) {  // table() in js/land/woods.js
      float e = 9.;
      mesa = smoothstep(950., 1100., above) * (1. - smoothstep(.3, .6, length(vec2(landH(spot + vec2(e, 0.)), landH(spot + vec2(0., e))) - ground.x) / e));
    }
    if (above > 850. && above < 1650. + 200. * r2.y && m > .62 - (above - 850.) / 1800. - .6 * mesa) { dens -= .52 * mesa; sl = r2.y < .8 + .14 * mesa ? ${K('pine')} : ${K('jungle2')}; tall += 4.; }
    else if (wet < .5 && isan < .5) sl = m > .58 ? ${deal('r2.y', [
      ['teak', 0.72],
      ['angsana', 0.16],
      ['jungle2', 0.12],
    ])} : ${deal('r2.y', [
      ['jungle2', 0.3],
      ['angsana', 0.24],
      ['jungle1', 0.18],
      ['tamarind', 0.16],
      ['teak', 0.12],
    ])};
    if (fract(r2.x * 7.) > .95) sl = ${K('bamboo')};
    else if (fract(r2.x * 11.) > .955 && above < 850.) { sl = ${K('yang')}; tall = 26. + (8. + 8. * south) * r1.x; }
  }
  else if (kind == 14.) { dens = .97; tall = 14. + 2. * r1.y; sl = ${K('rubber')}; }
  else if (kind == 15.) { dens = .95; tall = 8. + 2. * r1.y; sl = ${K('oilpalm')}; }
  else if (kind == 16.) { dens = .8; tall = 13. + 5. * r1.y; sl = ${K('coconut')}; }
  else if (kind == 11.) { dens = 1.; tall = 6.5 + 2. * r1.y; sl = ${K('mangrove')}; }
  else if (kind == 12.) { dens = .75; tall = 5.5 + r1.y; sl = ${K('mango')}; }
  else if (kind == 2. || kind == 3. || kind == 0. && ground.x > 60.) {
    // thickets and young wood on land left to itself, patch for patch where js/land/woods.js plants them
    float w = fallow(place, kind == 2. ? 1. : kind == 3. ? 0. : 2.);
    if (w > ${GROVE}) { dens = .8; tall = 4. + 4. * r1.y + 5. * smoothstep(0., .5, w - ${GROVE}) * r1.x; if (south < .5 && isan < .5) sl = r2.y < .5 ? ${K('teak')} : ${K('jungle2')}; }
    else if (w > ${THICKET}) { dens = .6; tall = 2. + 2.2 * r1.y; sl = ${K('mango')}; }
    else { dens = .02; tall = 7. + 5. * r1.y; }
  }
  else if (kind == 13.) { dens = .55; tall = 4. + 3. * r1.y; }
  else if (kind == 0.) { dens = .05; tall = 6. + 5. * r1.y; }
  else if (kind == 4. || kind == 5.) { dens = .02 * gap / 10.; tall = 8. + 5. * r1.y; sl = r2.y < .5 ? ${K('rain')} : ${K('tamarind')};
    // sugar palms, as in js/land/woods.js
    float sweet = 1. - smoothstep(12000., 30000., length(place - vec2(-64666., -77150.))), dryer = max(isan, .7 * smoothstep(-330000., -200000., place.y) * smoothstep(260000., 120000., place.y));
    dens *= 1. + 1.5 * sweet;
    if (fract(r2.y * 17.) < max(.55 * dryer, .8 * sweet)) { sl = ${K('sugar')}; tall = 11. + 8. * r1.y; }
  }
  if (kind == 1. || kind == 13.) {
    // what clings to a wall is small
    float e = 9., rise = length(vec2(landH(spot + vec2(e, 0.)), landH(spot + vec2(0., e))) - ground.x) / e;
    float wall = smoothstep(1., 1.7, rise);
    tall = mix(tall, 4., wall);
    dens *= 1. - .6 * wall;
  }
  if (fract(r2.x * 53. + r1.x) > dens) return;
#ifdef SURVEY
  gl_Position = vec4(iQ, 0., 1.);
  gl_PointSize = 1.;
  return;
#endif
  if (sl == ${K('teak')} && fract(r1.y * 7.) < uHome.z) sl = ${K('teak2')};
  float aY = ground.x - .3;`,
);
s = swap(
  s,
  'float th = mod(aT.z, 256.), sl = mod(floor(aT.z / 256.), 32.), lamp = floor(aT.z / 8192.) / 7.;',
  // on open land a far crown stands for a clump of trees: it grows upwards as well, not only in width
  `bool loose = kind == 2. || kind == 3. || kind == 0.;
  float th = tall * 7. * (1. + .22 * step(12., gap) + .3 * step(24., gap)) * (loose ? 1. + .3 * step(12., gap) : 1.), lamp = 0.;`,
);
s = swap(s, 'float wd = .6 + .1 * mod(aT.w, 8.), s = floor(aT.w / 8.) / 8192.;', 'float s = r1.y;');
s = swap(
  s,
  'vec3 o = vec3(uCell.x + aT.x / 65535. * uCell.z, aY, uCell.y - aT.y / 65535. * uCell.z);',
  'vec3 o = vec3(spot.x, aY, spot.y);',
);
s = swap(
  s,
  'float h = th > 224.5 ? th * .5 - 80. : th / 7., k = h / z3.y;  // heightOf() in js/species.js',
  'float h = th / 7., k = h / z3.y, wd = (dens < .5 ? 1. : min(.95 * gap * (.68 + .4 * r1.x + .35 * fract(r2.y * 13.)) / (z3.x * k), loose ? 2. : tall < 4.6 ? 1.6 : 9.));  // only a closed wood is a roof: a bush or a grove on open land is no pancake',
);
s = swap(s, 'float share = pow(uFar / max(ds, 1.), 2.2), rank = (float(gl_InstanceID) + .5) / uCount;', '');
s = swap(
  s,
  'float keep = (1. - smoothstep(share * .88, share, rank)) * smoothstep(uFar * 2.6, uFar * 2.1, ds) * mix(1.3, 1., min(share, 1.));',
  'float keep = smoothstep(r2.x - .02, r2.x + .15, there);',
);
export const FOREST_VS = s;
