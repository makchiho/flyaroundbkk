// Grass, rice, crops and undergrowth: every blade is a narrow strip that starts in a hill (a tuft) and bends over. js/land/plants.js lays
// squares full of hills round the eye; here each hill asks what the ground is and becomes that plant, or nothing.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { PLACE_GLSL } from './land-soil.js';
import { CUT_GLSL } from './cut.js';
export const PLANT_VS = `
#define COVERED(q) texture(tCover, q)
precision highp float;
precision highp int;
uniform sampler2D tNoise;
uniform float uTime, uWet;
uniform vec3 uCam;
${LAND_GLSL}
${COVER_GLSL}
${CUT_GLSL}
uniform float uNight;
${PLACE_GLSL}
attribute vec4 aH;  // hill: place in the square 0..1, two random numbers
attribute vec4 aB;  // blade: how far up 0..1, side 0 or 1, two random numbers
attribute vec3 iP;  // the square: west and south edge in the scene, side
#ifdef SURVEY
attribute vec2 iQ;  // its dot in the picture of all that are asked for
#endif
uniform vec4 uRing; // distances: nothing, all there, still all there, nothing
uniform vec4 uHill; // metres between hills, pieces of a blade, how much wider they are than real, metres to a dot of the picture at 1 m
uniform vec2 uCorner;
uniform sampler2D tFloor;
uniform vec4 uOld; // Bangkok's own ground in the scene: west, north, east, south
uniform vec3 uFloor;  // its west and south edge, 1 / its side; 0: no floor about
uniform vec3 uEarth;
varying vec3 vP, vN, vC;
varying vec4 vB;    // up the blade, shade from the neighbours, light that comes through, shine
varying vec4 vLf;   // up the leaf, across it (1: half its greatest width), 0 blade 1 leaf 2 fern, a number of its own
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// y0: blades start up to so high; len, wid: metres; up: slope at the start, radians; droop: how much of it is lost to the tip; dens: share of
// the hills that are there; lo, hi: colour at foot and tip; sat: how much of the colour comes from the satellite's picture; row: metres between rows
struct Form { float y0, len, wid, up, droop, dens, spread, row; vec3 lo, hi; float sat; };
Form formOf(float k, float stage, float r, float clump, float far, float sort) {
  Form f = Form(0., .26, .0045, 1.32, .9, .45 + clump, 1., 0., vec3(.085, .112, .026), vec3(.185, .245, .052), .35);
  vec3 straw = vec3(.42, .33, .16);
  if (k == 1.) {
    // the floor of a forest is not the same everywhere: dry hills under grass and bamboo shoots, slopes of saplings, damp hollows of ginger,
    // and ferns where it is cool. sort: 0 dry to 1 wet, below 0 the plain
    if (sort < 0.) {
      // on the plain it is no jungle but orchards and the ground behind the houses: rough grass, weeds, hardly a broad leaf
      f = Form(0., .16 + .34 * clump, .005, 1.3, 1., clump * 1.3 + .1, 1., 0., vec3(.05, .07, .02), mix(vec3(.14, .20, .045), straw, .35 * r), .25);
      if (r > .93) f = Form(.25, .16, .050, .5, .9, .4 + clump, 1.3, 0., vec3(.03, .05, .012), vec3(.09, .15, .03), .1);
    }
    else if (sort < .34) {
      f = Form(0., .52, .009, 1.25, 1.3, clump * 1.1 + .34, 1.1, 0., vec3(.06, .07, .02), mix(vec3(.13, .18, .04), straw, .15 + .45 * r), .25);
      if (r > .62) f = Form(.3 + 1.1 * fract(r * 37.), .27, .052, .5, .9, .42 + clump, 1.3, 0., vec3(.04, .055, .014), vec3(.11, .16, .03), .1);
    }
    else if (sort < .58) {
      f = Form(0., .30, .007, 1.2, 1.2, clump * .8 + .3, 1.1, 0., vec3(.03, .045, .012), vec3(.11, .16, .035), .1);
      if (r > .4) f = Form(.45 + 1.1 * fract(r * 37.), .30, .055, .6, 1., .55 + clump, 1.4, 0., vec3(.022, .042, .010), vec3(.075, .135, .026), .1);
    }
    else if (sort < .76) {
      f = Form(.05, .42, .036, .95, 1.5, clump * .8 + .1, 1.5, 0., vec3(.022, .042, .010), vec3(.080, .150, .028), .1);
      if (r > .6) f = Form(.35 + .6 * fract(r * 41.), .62, .060, 1.05, 1.7, .12 + .8 * clump, 1.2, 0., vec3(.022, .040, .010), vec3(.090, .165, .030), .1);
    }
    else {
      f = Form(.04, .38 + .28 * fract(r * 53.), .036, 1.05, 1.5, clump * 1.2 + .1, 1.7, 0., vec3(.018, .038, .009), vec3(.062, .125, .024), .1);
      if (r > .92) f = Form(.5 + 7. * (r - .92), .26, .050, .55, 1., .5 + clump, 1.3, 0., vec3(.022, .042, .010), vec3(.075, .135, .026), .1);
      else if (r > .72) f = Form(0., .16, .005, 1.2, 1., .5 + clump, 1., 0., vec3(.03, .05, .012), vec3(.10, .17, .035), .1);
    }
  }
  else if (k == 2.) {
    f = Form(0., .75, .007, 1.36, .8, .5 + clump * .7, 1., 0., vec3(.06, .055, .02), mix(vec3(.17, .19, .055), straw, .5), .35);
    if (r > .8) f = Form(.7, .24, .05, .55, .9, .6 + clump, 1.4, 0., vec3(.03, .045, .012), vec3(.09, .15, .03), .2);
  }
  else if (k == 3.) {
    f.dens = .62 + clump; f.len = .24 + .50 * clump; f.hi = mix(f.hi, straw, clamp(clump * 1.6 - .35, 0., .7));
    if (sort >= 0.) {
      // above the plain nobody mows: grass to the waist with pale plumes, and weeds with broad leaves between
      f = Form(0., .55 + .75 * clump, .010, 1.38, 1.05, .6 + clump, 1.2, 0., vec3(.055, .07, .02), mix(vec3(.15, .205, .045), straw, .2 + .5 * r * r), .3);
      if (r > .74) f = Form(.25 + .75 * fract(r * 37.), .27, .050, .55, .95, .35 + clump, 1.4, 0., vec3(.03, .048, .012), vec3(.095, .155, .03), .1);
    }
  }
  else if (k == 4.) {
    float crop = fract(stage * 97.3);
    if (stage < .3) f.dens = .02;
    else if (stage > .87) f = Form(0., .22, .010, 1.45, .1, .8, .5, 1.2, vec3(.20, .15, .07), straw, .3);
    else if (crop < .4) f = Form(1.15, .34, .045, .35, .9, .95, 2.2, 1.2, vec3(.05, .055, .018), vec3(.10, .19, .035), .2);  // cassava
    else if (crop < .8) f = Form(1.3, 1.45, .036, 1.25, 1.35, 1., 1.6, 1.2, vec3(.10, .11, .04), vec3(.15, .24, .05), .25);  // sugar cane
    else f = Form(1.2, .85, .055, 1.05, 1.7, 1., 1.3, 1.2, vec3(.08, .10, .03), vec3(.14, .22, .05), .25);  // maize
  }
  else if (k == 5.) {
    if (stage < .27) f.dens = -1.;
    else if (stage < .46) f = Form(0., .34, .0055, 1.42, .35, 1., .55, .25, vec3(.07, .11, .02), vec3(.20, .36, .05), .15);
    else if (stage < .72) f = Form(0., .78, .008, 1.40, .65, 1., .8, 0., vec3(.03, .055, .010), vec3(.13, .24, .035), .3);
    else if (stage < .88) f = Form(0., .88, .0085, 1.36, 1.5, 1., .9, 0., vec3(.10, .09, .025), vec3(.52, .36, .085), .35);
    else f = Form(0., .25, .0075, 1.40, .15, .96, .34, .25, vec3(.20, .15, .07), straw * 1.12, .25);  // stubble: tussocks as they were planted
  }
  else if (k == 6.) {
    // round houses the ground is swept and trodden: bare in the middle, short grass, a taller tuft left at the edges
    f.dens = clump * 1.25 - .22; f.len = .06 + .16 * clump * clump + .22 * step(.93, r); f.wid = .0035; f.hi = mix(f.hi, straw, .25);
  }
  else if (k == 7.) { f.dens = clump * .35 - .06; f.hi = mix(f.hi, straw, .6); }
  else if (k == 8.) {
    // beach morning glory: runners over the last sand, round leaves close to the ground, here and there a mauve flower
    f = Form(.03, .13, .085, .55, .6, clump * 1.6 - .95, 3.2, 0., vec3(.05, .075, .02), vec3(.115, .20, .045), .05);
    if (r > .94) { f.y0 = .09; f.len = .07; f.up = 1.2; f.lo = vec3(.30, .10, .28); f.hi = vec3(.62, .30, .58); }
  }
  else if (k == 10.) f = Form(0., 1.45, .010, 1.45, .55, .5 + clump, 1., 0., vec3(.05, .06, .018), vec3(.17, .21, .06), .3);
  else if (k == 11.) {
    f = Form(0., .17, .012, 1.56, .02, .5 + clump * .4, 2.5, 0., vec3(.05, .042, .032), vec3(.12, .10, .075), 0.);  // breathing roots
    // stilt roots: they leave the trunk at a man's height and bend down into the mud
    if (r > .80) f = Form(1.25, 1.55, .026, .62, 2.05, clump * .75 - .22, 1., 0., vec3(.13, .098, .068), vec3(.115, .088, .062), 0.);
  }
  else if (k == 12.) f.dens = .25 + clump * .8;
  else if (k == 13.) f = Form(0., .34, .02, 1.1, 1.3, clump * .45 - .1, 1.2, 0., vec3(.03, .045, .012), vec3(.09, .15, .035), .1);
  else if (k == 14.) {
    f = Form(.05, .30, .026, 1., 1.3, clump * .5 - .02, 1.4, 0., vec3(.03, .055, .012), vec3(.12, .20, .035), .1);
    if (r > .5) f = Form(0., .24, .006, 1.3, .9, clump * 1.1 - .15, 1., 0., vec3(.05, .07, .018), vec3(.17, .23, .05), .1);
  }
  else if (k == 15.) f = Form(0., .45, .022, 1.1, 1.4, .1 + clump * .8, 1.2, 0., vec3(.025, .042, .01), vec3(.08, .15, .028), .1);
  else if (k == 16.) f.dens = clump * .9 - .1;
  return f;
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vP = uCam; vN = vec3(0., 1., 0.); vC = vec3(0.); vB = vec4(0.); vLf = vec4(0.);
  vec2 q0 = iP.xy - uCorner, s = mod(floor(q0 / iP.z + .5), 9600. / iP.z);  // the same number again when uCorner jumps
  float r1 = hash(s * 7.31 + aH.xy * 91.7), r2 = hash(s * 3.17 + aH.yx * 57.3 + 9.), r3 = fract(r1 * 57. + aH.z), r4 = fract(r2 * 43. + aH.w);
  vec2 l = vec2(aH.x * iP.z + (r1 - .5) * uHill.x * .95, -aH.y * iP.z + (r2 - .5) * uHill.x * .95), p = iP.xy + l, q = q0 + l;
  // nothing grows on the floors of a place made by hand (js/land/floors.js)
  vec2 fl = vec2(p.x - uFloor.x, uFloor.y - p.y) * uFloor.z;
  float laid = uFloor.z > 0. && min(min(fl.x, fl.y), 1. - max(fl.x, fl.y)) > 0. ? textureLod(tFloor, fl, 0.).r : 0.;
  if (laid > .75) return;
  // half: an old garden of Bangkok, on the city's flat ground
  bool lush = laid > .25;
  if (!lush && p.x > uOld.x && p.x < uOld.z && p.y > uOld.y && p.y < uOld.w) return;
  float d = length(vec3(p.x - uCam.x, uCam.y - uLandY, p.y - uCam.z));
  // hills come and go one after the other
  float show = min(smoothstep(uRing.x, uRing.y, d + (r3 - .5) * (uRing.y - uRing.x)), 1. - smoothstep(uRing.z, uRing.w, d + (r3 - .5) * (uRing.w - uRing.z) * .6));
#ifdef SURVEY
  show = 1.;
#endif
  if (show < .02) return;
  vec4 n1 = textureLod(tNoise, q / 48., 0.), n2 = textureLod(tNoise, q / 7.5, 0.), I = lush ? vec4(1., .3, 8., 0.) : groundInfo(p + fray(n1, n2));
  if (!lush && groundInfo(p).x > 25.5) return;  // edges are frayed, but not into concrete: pave() of js/land/stream.js
  float k = I.x, edge = I.z + (n2.b - .5) * .3;
  if (k == 25. && cutAt(p, 0.).y > .04) k = 0.;  // the verge: what was marked for a road and is not asphalt
  if (k < 0. || k == 9. || k > 16.5) return;
  if (k == 0.) k = 3.;  // nobody knows: grass
  float bank = 0.;
  if ((k == 4. || k == 5.) && edge < .8) { k = 0.; bank = 1.; }
  float clump = clumps(n1, n2);
  if (k == 6. && r3 < smoothstep(.3, .75, I.w / 3.1416 + (n1.b - .5) * .4 + (n2.g - .5) * .2) * .97) return;  // a swept yard, see js/shade/land.js
  // light falls on the bank beside a road through the woods: grass and weeds take it
  if (!lush && wooded(k) && k != 11. && r2 > .3 && cutAt(p, 0.).y > .04) { k = r1 > .8 ? 2. : 0.; clump = max(clump, .35); }
  // damp and cool lie in patches of some hundred metres, more of them up high; the ground of a hill in the far north dries out below 700 m
  float sort = textureLod(tNoise, q / 390., 0.).g * .75 + (n1.r - .5) * .3 + .12 + smoothstep(700., 1300., landW(p).x) * .5;
  sort = mix(sort, .36 + .5 * sort, uSouth);
  if (landW(p).x < 22. + 14. * (n1.g - .5) && uSouth < .5) sort = -1.;
  if (lush) sort = .40 + .42 * n1.g;
  clump += .25 * uSouth * step(.5, wooded(k) ? 1. : 0.);
  Form f = formOf(k, I.y, r4, clump, d, sort);
  if (k == 8.) { vec2 h = landW(p); f.dens += .95 * smoothstep(1.4, 2.6, h.x - h.y + (n1.b - .5) * 1.4) * smoothstep(.25, .6, clump + .2); }
  if (bank > 0.) { f.dens = .92; f.len = .22 + .26 * r2; f.hi = mix(vec3(.17, .235, .05), vec3(.38, .30, .13), r1 * .7); }
  // broad leaves: the strip is drawn wide and the outline is cut out of it dot by dot, or they look like folded paper
  float leaf = uHill.z < 2. && k != 11. && (f.y0 > .3 || f.wid > .015) ? 1. : 0.;
  if (leaf > .5 && f.y0 < .3 && (k == 1. || k == 13. || k == 14. || k == 15.)) { leaf = 2.; f.wid = .17; f.len *= 1.15; }
  // further out one broad strip stands for a whole frond or leaf, or the floor of the forest looks bare from there on
  if (uHill.z > 2. && f.wid > .015 && f.y0 < .3 && (k == 1. || k == 13. || k == 14. || k == 15.)) f.wid *= 1.9;
  if (r3 > f.dens) return;
  if (f.row > 0.) {
    // set out in rows, as wide apart as the crop wants, along the field
    vec2 e = vec2(cos(I.w), -sin(I.w)), o = vec2(sin(I.w), cos(I.w));
    float u = dot(q, o), a = (floor(u / f.row) + .5) * f.row + (r1 - .5) * .12 * f.row - u;
    p += o * a;
    if (uHill.x < f.row * .6) { float w = dot(q, e); p += e * ((floor(w / f.row) + .5) * f.row + (r2 - .5) * .1 - w) * step(.9, f.row) * step(k, 4.5) * step(f.y0, 1.25); }
  }
  vec2 w = lush ? vec2(0., -9.) : landW(p);
  if (w.y > w.x + (k == 10. ? .5 : .02) || (k == 8. && w.x - w.y < .9)) return;
  // not on roads, nor under houses; their banks are green down to the shoulder
  vec4 cut = lush ? vec4(0.) : cutAt(p, w.x);
  if (cut.y > .97 || cut.w > .1) return;
#ifdef SURVEY
  // js/land/survey.js: here something grows, and that is all it wants to know
  gl_Position = vec4(iQ, 0., 1.);
  gl_PointSize = 1.;
  return;
#endif
  w.x = cut.x;
  vec3 tint = lush ? vec3(.075, .10, .035) : ashore(groundTint(p, 2.), w.x - w.y);
  if (k == 3.) f.hi = mix(vec3(.185, .245, .052), f.hi, parched(tint));
  f.sat *= I.x == 25. ? .1 : vivid(tint);
  // the blade
  float a = (aB.z + r1) * 6.2832, t = aB.x, side = aB.y * 2. - 1., tall = mix(.65, 1.2, aB.w) * mix(.75, 1.15, r2) * show;
  // far off a leaf is one triangle: it stands on its point and carries its broad end, in the light. The other way round nothing of it was left
  bool turned = uHill.z > 2. && k != 4. && k != 5. && k != 11. && (f.y0 > .3 || f.wid > .015);
  if (turned) t = .8 * (1. - t);
  vec2 dir = vec2(cos(a), sin(a));
  float len = f.len * tall, th = f.up + (aB.w - .5) * .35, dr = f.droop * mix(.6, 1.3, fract(aB.w * 7.)) + .02;
  float out_ = (sin(th) - sin(th - dr * t)) / dr, high = (cos(th - dr * t) - cos(th)) / dr;
  float y0 = f.y0 * mix(.35, 1., aB.w) * mix(.8, 1.1, r2) * show;
  vec3 b = vec3(dir.x * out_, high, dir.y * out_) * len;
  float root = uHill.x * .33 * f.spread;
  b.xz += dir * root * fract(aB.z * 13. + r2) * (f.y0 > .3 ? .12 : 1.) + dir.yx * vec2(1., -1.) * root * (fract(aB.w * 17. + r1) - .5) * (f.y0 > .3 ? .1 : 1.);
  // wind comes in gusts that run across the field
  vec2 wq = q / 26. - uTime * vec2(.055, .021);
  float gust = textureLod(tNoise, wq, 1.).r, flut = sin(uTime * (3.1 + r1 * 2.) + r2 * 20. + t * 2.);
  vec2 blow = vec2(.92, .38) * ((gust - .38) * .62 + flut * .05);
  b.xz += blow * t * t * len;
  b.y -= dot(blow, blow) * t * t * len * .6;
  // never thinner than a dot of the picture
  float real = f.wid * (turned ? .1 + 1.1 * t : f.y0 > .3 || f.wid > .015 ? 4. * t * (1. - t) + .25 * (1. - t) : 1. - .85 * t * t), px = d * uHill.w,
        wid = max(real * uHill.z, px * .55 * (1. - .7 * t));
  if (leaf > .5) {
    float room = uHill.y > 2.5 ? 1.12 : 2.04;  // so that the outline fits into the last piece, which ends in a point
    wid = f.wid * mix(.75, 1.2, r2) * mix(1., 1.25, uHill.z - 1.) * room;
    vLf = vec4(t, side * room, leaf, fract(aB.w * 23. + r1));
  }
  vec3 P = vec3(p.x, w.x - .03 + y0, p.y) + b;
  vec3 along = normalize(vec3(dir.x * cos(th - dr * t), sin(th - dr * t), dir.y * cos(th - dr * t))), V = normalize(uCam - P);
  vec3 flat_ = vec3(-dir.y, 0., dir.x), face = normalize(cross(along, V));
  // blades turn a little towards the eye, so that few are seen edge on
  vec3 across = normalize(mix(flat_, face * (dot(face, flat_) < 0. ? -1. : 1.), .55));
  P += across * side * wid * .5;
  vec3 N = normalize(cross(across, along));
  if (dot(N, V) < 0.) N = -N;
  vN = normalize(N * .55 + vec3(0., 1., 0.) + across * side * .35);
  float lum = dot(tint, vec3(.3, .55, .15)) + .003, own = dot(f.hi, vec3(.3, .55, .15));
  vec3 hi = mix(f.hi, tint * mix(1.25, own / lum, .6), f.sat), lo = mix(f.lo, tint * .45, f.sat * .5);
  // dry and yellowed blades among the green
  hi = mix(hi, vec3(.36, .27, .10), step(.86, fract(aB.w * 31. + r1)) * (k == 11. ? 0. : k == 1. ? .3 : .7)) * mix(.70, 1.28, fract(aB.z * 5. + r2)) * mix(.82, 1.12, n2.b);
  vC = mix(lo, hi, smoothstep(-.1, .75, t + (f.y0 > .3 ? .5 : 0.)));
  float crowd = clamp(f.dens, 0., 1.) * min(f.len * 2.2, 1.);
  vB = vec4(t, mix(1., mix(.42, 1., smoothstep(0., .7, t + (f.y0 > .3 ? .35 : 0.))), crowd), .55, wooded(k) ? .70 : k == 5. ? .58 : .66);
  vP = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}
`.replace(
  'attribute vec4 aH;',
  'uniform float uSouth;  // 1: rain all year\nuniform float uLandY;  // height of the ground under the eye\nattribute vec4 aH;',
);
export const PLANT_FS = `
varying vec3 vP, vN, vC;
varying vec4 vB;
varying vec4 vLf;
void main() {
  if (veiled(vP)) discard;
  vec3 N = normalize(vN), V = normalize(uCam - vP), col = vC;
  float t = vLf.x, y = abs(vLf.y), ft = fwidth(vLf.x) + 1e-5, fy = fwidth(vLf.y) + 1e-5;
  if (vLf.z > 1.5) {
    // a frond: leaflets on both sides of a thin stalk, slanting towards the tip, the longest at a third
    float n = 17., w = 1.05 * smoothstep(-.02, .32, t) * pow(max(1. - t, 0.), .7) * 1.25, u = t * n - y * 1.5 + step(0., vLf.y) * .5, c = abs(fract(u) - .5) * 2.;
    float seen = 1. - smoothstep(.25, .6, ft * n), taper = 1. - smoothstep(.35, 1., y / max(w, .01)) * .75;
    if (y > w || (y > .035 + fy && c > mix(1., .84 * taper, seen))) discard;
    col *= mix(1., (.72 + .5 * (1. - c)) * mix(1.15, .9, y), seen);
    col = mix(col, vec3(.10, .085, .035), (1. - smoothstep(.02, .035 + fy, y)) * .7);
  } else if (vLf.z > .5) {
    // a leaf: pointed oval on a short stalk, a pale midrib, and veins that run to the edge
    float w = max(pow(max(sin(3.1416 * pow(clamp((t - .06) / .94, 0., 1.), .8)), 0.), .8), .05 * step(t, .3)) * (1. + .03 * sin(t * 40. + vLf.w * 9.));
    if (y > w) discard;
    float vein = abs(fract(t * 15. - y * 1.6) - .5) * 2., seen = 1. - smoothstep(.2, .5, ft * 15.);
    col *= mix(1., .86 + .22 * smoothstep(.0, .35, vein), seen) * mix(1.06, .92, y / max(w, .05));
    col = mix(col, col * vec3(1.7, 1.55, 1.5), 1. - smoothstep(.03, .07 + fy, y));
    col = mix(col, vec3(.24, .19, .07), smoothstep(.75, 1., t) * step(.8, vLf.w) * .8);  // some have a dry tip
    N = normalize(N + (vein - .5) * .22 * seen * normalize(dFdx(vP) + 1e-6));
  }
  gWet = .35;
  gLoc = byLamps(vP.xz);
  vec3 c = lit(col, N, vP, vB.w + .2, 0., .02, vB.y);
  // the sun shines through leaves
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, N) * cloudSh(vP.xz) : 0.;
  c += col * vec3(1.05, 1.15, .5) * uSunCol * sh * vB.z * vB.y * (.25 + 1.5 * pow(max(dot(-V, uSun), 0.), 4.));
  // and the sky does, from above and behind
  c += col * (uSkyCol * vB.z + uSunCol * max(uSun.y, 0.) * .05) * .6 * vB.y;
  gl_FragColor = vec4(c, 1.);
}
`;
