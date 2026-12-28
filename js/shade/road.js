// Streets and elevated decks.
import { HERO_CUT } from './ground.js';
import { CUT_GLSL } from './cut.js';
// Lamps every 32 m, on alternate sides, warm on back streets and whiter on main roads: the light they throw on street and pavement
const LAMP_POOL = `
vec3 lampPool(vec3 p, float u, float s, float hw, float c, float fs) {
  vec3 lc = mix(vec3(1., .56, .22), vec3(1., .80, .55),
                step(.5, h11(floor((p.x + uO.x) / 900.) + floor((p.z + uO.y) / 900.) * 7.) + (c < 3.5 ? .15 : -.1)));
  float sp = c < 3.5 ? 32. : 26.;
  float q = (fract(s / sp) - .5) * sp;
  float v = u - (mod(floor(s / sp), 2.) * 2. - 1.) * hw * .7;
  float pool = exp(-(q * q + v * v) / 60.) * 1.6 + .10;
  pool = mix(pool, .62, smoothstep(3., 12., fs));
  // close by, asphalt stays asphalt; from far off each street has to glow as a line
  float far = smoothstep(.3, 3., fs);
  // where the night is dark the lamps of small streets are few and weak, and the eye is wide open: at a city's strength they shone white
  lc *= mix(c < 3.5 ? .6 : .3, 1., uHere.x * uHere.x);
  // eyes in the middle of that light take most of its colour out: grey tar stays grey brown and does not turn into sand
  lc = mix(vec3(dot(lc, vec3(.2126, .7152, .0722))), lc, mix(.45, 1., far));
  return lc * pool * uNight * (c < 3.5 ? mix(1.5, 5.2, far) : c < 5.5 ? mix(1.05, 2.1, far) : mix(.8, 1.3, far));
}
`;
export const ROAD_VS = `
attribute vec4 aR;
uniform vec3 uCell;
uniform float uPull;  // how much nearer to the eye it is drawn, as a share of the way: lifts it off uneven ground without moving it in the picture
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
flat varying float vM;  // which of its edges lie on another street, js/traffic/mouth.js: 1 left, 2 right
void main() {
  vP = (modelMatrix * vec4(position.x + uCell.x + uCell.z * .5, position.y, position.z + uCell.y - uCell.z * .5, 1.)).xyz;
  vR = aR.xyz;
  vM = floor(aR.w / 8192.);
  vK = vec2(mod(aR.w, 16.), floor((aR.w - vM * 8192.) / 16.));
  vec4 p = viewMatrix * vec4(vP + vec3(0., .04, 0.), 1.);
  // and a third of a dot higher in the picture, for the ground has fewer corners far away (LIFT in js/land/coarse.js)
  p.xyz = p.xyz * (1. - uPull) + mat3(viewMatrix) * vec3(0., 1., 0.) * uPull * .08 * length(p.xyz);
  gl_Position = projectionMatrix * p;
}
`;
export const DECK_VS = `
attribute vec4 aR;
uniform vec3 uCell;
varying vec3 vP;
varying vec3 vR;
varying vec3 vN;
flat varying vec2 vK;
void main() {
  vP = (modelMatrix * vec4(position.x + uCell.x + uCell.z * .5, position.y, position.z + uCell.y - uCell.z * .5, 1.)).xyz;
  vN = normal;
  vR = aR.xyz;
  float side = mod(floor(aR.w / 32.), 2.);
  vK = vec2(mod(aR.w, 16.), floor(aR.w / 64.) + side * 1000.);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
// The same lamps mirrored in worn asphalt: long streaks towards the eye, from the lamps beyond the spot one looks at.
const LAMP_GLINT = `
vec3 lampGlint(vec3 p, float u, float s, float hw, float c) {
  vec3 V = uCam - p;
  float d = length(V), k = smoothstep(260., 90., d) * uNight * (1. - uWet * .6);
  if (k < .01 || c > 5.5) return vec3(0.);
  // the street's own axes on the ground, from how its coordinates run across the screen
  vec2 X = dFdx(p.xz), Y = dFdy(p.xz), S = vec2(dFdx(s), dFdy(s)), U = vec2(dFdx(u), dFdy(u));
  float det = X.x * Y.y - X.y * Y.x;
  if (abs(det) < 1e-9) return vec3(0.);
  vec2 along = vec2(Y.y * S.x - X.y * S.y, X.x * S.y - Y.x * S.x) / det, across = vec2(Y.y * U.x - X.y * U.y, X.x * U.y - Y.x * U.x) / det;
  // on a ramp the eye is higher above the road than above the horizon: without its slope the way up glowed like a sheet of light
  vec3 up = cross(dFdx(p), dFdy(p));
  up /= max(length(up), 1e-9) * (up.y < 0. ? -1. : 1.);
  vec3 W = normalize(vec3(dot(V.xz, across), max(dot(V, up), .02 * d), dot(V.xz, along)));
  k *= mix(.22, 1., smoothstep(.9972, .9995, up.y));  // and from the slope the lamps farther up are hidden behind each other's light
  float sp = c < 3.5 ? 32. : 26., dir = W.z > 0. ? -1. : 1., n0 = floor(s / sp), sum = 0.;
  for (int i = 0; i < 4; i++) {
    float n = n0 + dir * float(i);
    vec3 T = vec3((mod(n, 2.) * 2. - 1.) * hw * .7 - u, c < 3.5 ? 9. : 6.5, (n + .5) * sp - s);
    float r2 = dot(T, T);
    vec3 H = normalize(T / sqrt(r2) + W);
    float q = H.y * H.y * -.93 + 1., f = 1. - max(dot(H, W), 0.);
    sum += (.04 + .96 * f * f * f * f * f) * .07 / (3.14 * q * q) / r2;
  }
  vec3 lc = mix(vec3(1., .56, .22), vec3(1., .80, .55), step(.5, h11(floor((p.x + uO.x) / 900.) + floor((p.z + uO.y) / 900.) * 7.) + (c < 3.5 ? .15 : -.1)));
  lc = mix(vec3(dot(lc, vec3(.2126, .7152, .0722))), lc, .6);  // as in lampPool()
  return lc * k * sum * (c < 3.5 ? 110. : 60.) / (4. * W.y + .25);
}
`;
const ROADFN =
  HERO_CUT +
  LAMP_POOL +
  LAMP_GLINT +
  `
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
float flag(float fl, float b) { return mod(floor(fl / b), 2.); }
// the flags are listed in js/worker.js: 1 link, 2 one-way, 8 unpaved, 64 track, 128 without lamps, 256 only walked on (js/traffic/isles.js)
float gMouth = 0.;  // as vM
float gWear = 0., gRough = .82, gSoft = .25;  // how ragged its edges are, metres; how rough it is where the eye looks; over how much it fades out
// A road that nobody has paved: laterite, washed out and driven into two tracks
vec3 laterite(vec2 p, vec4 n, vec4 m, float u, float s, float hw, float track, float px) {
  vec4 q = ns(p * 1.7);
  float fine = 1. - smoothstep(.02, .25, px);
  vec3 a = mix(vec3(.30, .125, .055), vec3(.44, .235, .125), n.r * .6 + m.g * .5) * (.78 + .4 * m.b);
  a = mix(a, vec3(.36, .28, .20), smoothstep(.55, .8, n.b) * .6);              // sandier in places
  float ruts = exp(-pow((abs(u) - .78) / .34, 2.)) * (hw < 2.4 ? 1. : .55);     // where the wheels go
  a = mix(a, a * 1.22 + vec3(.03, .022, .015), ruts * (.55 + .45 * m.r));
  // a crest between them, green on tracks
  float crest = smoothstep(.55, .15, abs(u) + (m.g - .5) * .5) * track * smoothstep(.35, .6, m.r + .25 * q.g);
  a = mix(a, vec3(.075, .115, .03) * (.6 + .9 * q.r), crest * .85);
  // loose gravel at the sides, ripples across the wheel tracks, pebbles
  a *= 1. + fine * ((q.a - .5) * .7 + .22 * sin(s * 9. + m.r * 4.) * ruts * smoothstep(.45, .7, n.g));
  a = mix(a, vec3(.46, .36, .28), fine * smoothstep(.72, .80, q.b) * .55);
  return a;
}
// A lane on an island without cars: grey and red paving blocks in the village, slabs of concrete farther out, else sand; and sand blown over all of it
vec3 footway(vec2 p, vec4 n, vec4 m, float u, float s, float hw, float bare, float dark, float fu, float fs) {
  vec4 q = ns(p * 1.9);
  float px = max(fu, fs * .5), fine = 1. - smoothstep(.01, .12, px), id = h11(floor(hw * 7.) + floor((p.x + uO.x) / 420.) * 3. + floor((p.y + uO.y) / 420.) * 5.);
  vec3 sand = mix(vec3(.50, .42, .30), vec3(.62, .55, .43), n.r * .6 + m.g * .4) * (.80 + .3 * m.b);
  sand *= 1. + fine * ((q.a - .5) * .35 + (smoothstep(.3, .7, q.g) - .5) * .22);  // trodden: dents of many feet
  sand = mix(sand, vec3(.34, .27, .18), smoothstep(.55, .85, m.r * .6 + n.b * .4) * .4);
  gWear = .3;
  if (bare > .5) return mix(sand, sand * .84, exp(-u * u / (hw * hw * .3)) * .6);
  gWear = .03;  // laid or cast between boards: a clean edge, but for the sand on it
  gSoft = .03 + fu;
  vec3 a;
  if (dark < .5 && id < .6) {
    // blocks of 20 by 10 cm, every other row shifted by half a block
    vec2 t = vec2(u / .2, s / .1);
    t.x += .5 * mod(floor(t.y), 2.);
    float one = mix(h21(floor(t)), .5, smoothstep(.03, .12, px)), gap = max(pulse(t.x, 0., .04, fu / .2), pulse(t.y, 0., .07, fs / .1));
    vec3 tone = id < .3 ? vec3(.33, .175, .13) : vec3(.31, .30, .28);
    // a border of the other colour along both edges
    tone = mix(tone, id < .3 ? vec3(.33, .32, .30) : vec3(.33, .175, .13), smoothstep(hw - .62 - fu, hw - .62, abs(u)));
    a = tone * (.72 + .5 * one) * (.8 + .4 * n.r);
    a = mix(a, sand * .55, gap * .6);
  } else {
    float slab = s / 3.;
    a = vec3(.375, .345, .29) * (.74 + .3 * n.r + .16 * m.g) * (.88 + .22 * h21(vec2(floor(slab), hw)));
    a *= 1. - .5 * pulse(slab, 0., .008, fs / 3.);
    a *= 1. + fine * ((q.a - .5) * .16 + .07 * sin(s * 150.) * step(fs, .012));   // drawn over with a broom
  }
  a *= 1. - .22 * smoothstep(.5, .8, m.g * .6 + q.g * .4);
  return mix(a, sand, max(smoothstep(.14, 0., hw - abs(u) - .9 * max(m.g * .7 + q.r * .3 - .42, 0.)) * .8, smoothstep(.62, .82, n.g * .5 + m.r * .5) * .5));
}
// asphalt with lane paint; returns emission from lamps and moving traffic after dark
vec3 street(float c, float fl, out vec3 em) {
  float u = vR.x, s = vR.y, w = vR.z, hw = w * .5;
  vec4 n = ns(vP.xz * .05), m = ns(vP.xz * .6);
  float fu = length(vec2(dFdx(u), dFdy(u))) + 1e-4, fs = length(vec2(dFdx(s), dFdy(s))) + 1e-4;
  bool one = flag(fl, 2.) > .5;
  float shut = flag(gMouth, u < 0. ? 1. : 2.);
  float dirt = flag(fl, 8.), track = flag(fl, 64.), dark = flag(fl, 128.);
  float lane = c < 1.5 ? 3.6 : c < 4.5 ? 3.25 : 2.7;
  float ln = max(1., floor((w - .8) / lane));
  float lw = (w - .8) / ln;
  float x = (u + hw - .4) / lw;
  vec3 a = mix(vec3(.075, .074, .073), vec3(.145, .14, .13),
               c < .5    ? .75
               : c < 3.5 ? .25
                         : .55) *
           (.72 + .42 * n.r + .22 * m.g);
  a *= 1. - .13 * pulse(x * 2., .35, .65, fu / lw * 2.);
  a = mix(a, a * .5, smoothstep(.60, .72, n.b) * .5);
  // lanes far out are cast of concrete as often as not: pale slabs with a joint every ten metres
  float slab = dark * step(4.5, c) * step(h11(floor(w * 7.) + floor((vP.x + uO.x) / 1700.) * 3. + floor((vP.z + uO.y) / 1700.) * 5.), .45);
  if (slab > .5) {
    float id = h21(vec2(floor(s / 10.), w));
    a = vec3(.33, .315, .28) * (.72 + .3 * n.r + .2 * m.g) * (.9 + .2 * id);
    a *= 1. - .55 * max(pulse(s / 10., 0., .004, fs / 10.), smoothstep(.02 + fu, .01, abs(u)) * min(1., .04 / fu));
  }
  // close up: grain, trenches cut and filled, tarred seams, iron covers
  float near = 1. - smoothstep(.02, .16, max(fu, fs * .5)), worn = 1.;
  if (near > .01) {
    vec4 q = ns(vP.xz * .83);
    a *= mix(1., .72 + .56 * q.a + .2 * (q.g - .5), near);
    float ix = floor(clamp(x, 0., ln - .01)), sy = s / 11. + h11(ix + w) * 5., r = h21(vec2(ix + w * 3., floor(sy)));
    vec2 f = vec2(fract(x) * lw, fract(sy) * 11.), z = vec2(lw * (.45 + .5 * h11(r * 91.)), 1. + 8. * h11(r * 57.)), o = vec2((lw - z.x) * h11(r * 33.), 1.);
    vec2 e = min(f - o, o + z - f) / vec2(fu, fs);
    float in_ = clamp(min(e.x, e.y) + .5, 0., 1.) * step(.60, r) * step(0., x) * step(x, ln);
    a = mix(a, a * (r > .84 ? 1.45 : .58), in_ * near * .9);
    a *= 1. - .65 * near * in_ * smoothstep(.07, .02, min(min(f.x - o.x, o.x + z.x - f.x), min(f.y - o.y, o.y + z.y - f.y)));
    float sm = abs(fract(x + .5) - .5) * lw - .17, h = h21(vec2(ix, floor(s / 19.) + w));
    a *= 1. - .6 * near * smoothstep(.02 + fu, .01, abs(sm)) * smoothstep(.45, .6, m.g);
    vec2 c0 = vec2((fract(x) - .5) * lw - (h - .5) * 1.2, (fract(s / 19.) - .5) * 19.);
    float rd = length(c0), px = max(fu, fs);
    a = mix(a, vec3(.055, .053, .05) * (.8 + .5 * pulse(rd / .1, 0., .4, px / .1)), near * step(h, .55) * smoothstep(.38 + px, .38, rd));
    worn = mix(1., smoothstep(.80, .55, m.g * .5 + q.g * .5), near * .8);
    // dust along the kerb, and the kerb stones themselves, painted on main roads
    a *= 1. - .35 * near * (1. - shut) * smoothstep(hw - 1.1, hw - .2, abs(u)) * m.r;
    float k = smoothstep(hw - .20 - fu, hw - .20, abs(u));
    vec3 kc = vec3(.40, .39, .36);
    if (c < 3.5 && c > 1.5) kc = mix(h11(floor(s / 130.) + w) < .55 ? vec3(.46, .03, .025) : vec3(.60, .38, .02), vec3(.60, .59, .56), pulse(s / 2., 0., .5, fs / 2.));
    a = mix(a, kc * (.7 + .5 * q.r), k * near * (1. - shut) * step(1.5, c) * step(c, 5.5) * (1. - dark));
  }
  float edge = smoothstep(.10 + fu, .06, abs(abs(u) - (hw - .35))) * min(1., .16 / fu) * (1. - shut);
  float dash = pulse(s / 9., 0., .36, fs / 9.);
  float inner = x > .5 && x < ln - .5 ? 1. : 0.;
  float li = smoothstep(.09 + fu, .05, abs(fract(x + .5) - .5) * lw) * min(1., .14 / fu) * inner;
  if (c < 4.5) {
    a = mix(a, vec3(.62), edge * .8 * worn * step(c, 3.5));
    bool mid = !one && abs(x - ln * .5) < .4 && ln > 1.5;
    a = mix(a, mid ? vec3(.62, .44, .06) : vec3(.62), li * worn * (mid ? 1. : dash) * .85);
  }
  gRough = .82;
  gWear = 0.;
  if (dark > .5 && c < 7.5) {
    // no kerb out here: the soil creeps over the edge, and breaks it off on the lanes
    gWear = c < 4.5 ? .15 : .45;
    a = mix(a, vec3(.30, .20, .125) * (.7 + .6 * m.r), smoothstep(c < 4.5 ? .5 : .9, .0, hw - abs(u) - .35 * m.g) * .8 * (1. - dirt));
  }
  if (dirt > .5) {
    a = laterite(vP.xz, n, m, u, s, hw, track, max(fu, fs * .5));
    gWear = .7;
    gRough = .95;
  }
  // holes on the small roads, some filled with tar again; after rain water stands in the others
  if (c > 4.5 && c < 7.5 && max(fu, fs) < .3) {
    float T = dirt > .5 ? 6. : 13., y = s / T + h11(w) * 9., i = floor(y), g = h21(vec2(i, w + c));
    vec2 o = vec2((h11(i * 7.1 + w) - .5) * (w - 1.6), .5 + (h11(i * 3.7) - .5) * .5);
    vec2 e = vec2(u - o.x, (fract(y) - o.y) * T);
    float R = .22 + .5 * h11(i * 1.9 + c), rr = length(e * vec2(1., .8)) + (m.g - .5) * .35 + (m.r - .5) * .2, px = max(fu, fs);
    float hole = smoothstep(R + .02 + px, R - .02, rr) * step(g, dirt > .5 ? .55 : .3 * step(.5, dark + step(5.5, c) * .6));
    float fill = step(.55, h11(i * 5.3)) * (1. - dirt);
    vec3 in_ = fill > .5 ? vec3(.06, .058, .056) * (.8 + .5 * m.b) : a * .52 + vec3(.012, .009, .006);
    float rim = smoothstep(.10, .0, abs(rr - R)) * (1. - fill);
    a = mix(a, in_, hole * .92) * (1. + .25 * rim * (1. - hole));
    gRough = mix(gRough, .05, hole * (1. - fill) * smoothstep(.15, .5, uWet));
    a = mix(a, vec3(.10, .065, .04), hole * (1. - fill) * smoothstep(.15, .5, uWet) * .7);
  }
  float curb = smoothstep(hw - .02, hw + .0, abs(u));
  em = vec3(0.);
  vec3 pool = vec3(0.);
  // tar is the darkest thing on a street, by lamplight too
  if (dark < .5) pool = lampPool(vP, u, s, hw, c, fs) * mix(dirt > .5 || fl > 255.5 ? 1. : .55, 1., smoothstep(.3, 3., fs));
  if (dark < .5) em = a * pool + lampGlint(vP, u, s, hw, c) * (.6 + .8 * m.r) * (1. - curb);
  if (c < 4.5) {
    float dr = length(uCam - vP);
    float g = dFdx(dr) * dFdx(s) + dFdy(dr) * dFdy(s);
    float li2 = floor(x);
    float dir = one ? 1. : (li2 < ln * .5 ? -1. : 1.);
    float sp2 = (c < .5 ? 22. : c < 2.5 ? 12. : 8.) * (.8 + .4 * h11(li2 + c));
    float per = c < 1.5 ? 26. : 20.;
    float t = s / per - dir * uTime * sp2 / per + h11(li2 * 7.) * 9.;
    float id = floor(t), f = (fract(t) - .5) * per;
    float on = step(h21(vec2(id, li2 + floor(w))), .62);
    float ty = (fract(x) - .5) * lw;
    float away = g * dir;
    float hd = smoothstep(.6, -.6, away / (abs(g) + 1e-5));
    vec3 cl = mix(vec3(1., .07, .03) * .8, vec3(1., .93, .80) * 1.5, hd);
    float sz = max(.9, fs * .75), sy = max(.55, fu * .6);
    float bl = exp(-(f * f / (sz * sz) + ty * ty / (sy * sy))) * min(1., 2.4 / (fs + 1.2));
    em += cl * bl * on * uNight * 7. * smoothstep(6500., 9500., dr);  // nearer than this, traffic.js draws every lamp
  }
  if (fl > 255.5) {
    a = footway(vP.xz, n, m, u, s, hw, max(dirt, track), dark, fu, fs);
    em = a * pool;
    gRough = .92;
  }
  return a;
}
`;
export const ROAD_FS =
  ROADFN +
  CUT_GLSL +
  `
uniform vec4 uPh;
flat varying float vM;
// a railway of the map that nobody rides on: a siding, a branch, the second track beside ours. Metre gauge, flat: grey gravel gone brown between
// the rails, weathered sleepers half buried in it, two rusty rails with a worn top, weeds from the sides
vec3 siding(vec2 p, float u, float s, float hw) {
  vec4 q = ns(p * 1.7), m = ns(p * .21);
  float fu = fwidth(u) + 1e-4, fs = fwidth(s) + 1e-4, fine = 1. - smoothstep(.03, .3, max(fu, fs * .5)), r = h11(floor(s / .65) * .37);
  vec3 a = mix(vec3(.17, .153, .13), vec3(.13, .10, .07), smoothstep(.9, .2, abs(u)) * .7) * (.72 + .5 * m.r);
  a *= 1. + fine * (q.a - .5) * .9;
  float tie = pulse(s / .65, 0., .34, fs / .65) * smoothstep(1. + fu, 1. - fu, abs(u));
  a = mix(a, vec3(.27, .25, .215) * (.65 + .5 * r) * (.8 + .4 * q.r), tie * (.85 - .5 * smoothstep(.45, .7, m.g + .2 * q.g)));
  a = mix(a, vec3(.10, .14, .045) * (.6 + .8 * q.r), smoothstep(.5, .75, m.g * .6 + q.g * .3 + .35 * smoothstep(hw * .55, hw, abs(u))) * .75);
  float e = abs(u) - .5, w = min(1., .07 / fu);  // from the middle of a rail; one thinner than a pixel is as much fainter
  a = mix(a, a * .35, smoothstep(.14 + fu, .04, abs(e)) * w * .8);
  a = mix(a, vec3(.17, .085, .05), smoothstep(.055 + fu, .035, abs(e)) * w);
  return mix(a, vec3(.36, .33, .30), smoothstep(.022 + fu, .012, abs(e)) * w * .8);
}
void main() {
  if (heroGround(vP.xz)) discard;
  float d = length(uCam - vP);
  vec3 em;
  gMouth = vM;
  vec3 a = street(vK.x, vK.y, em);
  // a road without lamps has the light of those it meets: no black end of it on the crossing
  if (uNight > .01 && vK.x < 7.5 && flag(vK.y, 128.) > .5) em += a * vec3(1., .66, .36) * uNight * lampSpill(vP.xz) * mix(.3, 1., uHere.x * uHere.x) * .95;
  float hw = vR.z * .5;
  // a kerb ends sharply; away from the towns the edge frays
  vec4 torn = ns(vP.xz * .43);
  float fray = gWear * (torn.g * 1.3 + torn.a * .5 - .3);
  float al = 1. - smoothstep(hw - gSoft, hw, abs(vR.x) + fray);
  if (uPh.w > .5)
    al *= 1. - smoothstep(130., 420., d);
  else
    al *= mix(.94, .55, smoothstep(1500., 6000., d));
  // the far view of the country: up to uPh.x metres js/th/transit lays the track itself, in cuttings and tunnels, where this one would hang in the air
  if (uPh.w < -.5 && vK.x > 7.5) al *= smoothstep(.85, 1., d / uPh.x);
  if (al <= 0.) discard;
  gStreet = 0.;
  vec3 c = vK.x > 7.5 ? lit(siding(vP.xz, vR.x, vR.y, hw), vec3(0., 1., 0.), vP, .9, 0., .03, .9)
                      : lit(a, vec3(0., 1., 0.), vP, gRough, 0., .04, .9);
  gl_FragColor = vec4(c * al + (vK.x > 7.5 ? vec3(0.) : em), al);
}
`;
export const DECK_FS =
  ROADFN +
  `
varying vec3 vN;
void main() {
  vec3 em = vec3(0.), a, N = normalize(vN);
  bool side = vK.y > 999.;
  float fl = mod(vK.y, 1000.);
  vec4 n = ns(vec2(vP.x + vP.z, vP.y * 3.) * .04), m = ns(vP.xz * .2);
  float ao = 1.;
  if (!side && vK.x < 7.5) {
    a = street(vK.x, fl, em);
    ao = .9;  // as on the ground: no step where a ramp begins
  }
  else if (!side) {
    a = vec3(.34, .33, .31) * (.8 + .3 * m.r);
    float r = smoothstep(.10, .05, abs(abs(vR.x) - .72));
    a = mix(a, vec3(.42, .36, .32), r);
    a = mix(a, vec3(.22), step(abs(vR.x), 1.25) * .45);
  } else {
    a = vec3(.50, .49, .46) * (.68 + .42 * n.r);
    a *= 1. - .35 * smoothstep(.5, .8, ns(vec2(vR.y * .09, vP.y * .05)).g);
    a *= 1. - .12 * pulse(vR.y / 12., 0., .03, fwidth(vR.y) / 12.);
    ao = N.y < -.3 ? .45 : .85;
    if (vR.x > 98.) {   // the island round the foot of a pier: painted at its edge
      if (abs(N.y) < .5) a = mix(vec3(.035), vec3(.62, .61, .57), smoothstep(-.02, .02, abs(fract(vR.y / 1.2) - .5) - .25)) * (.7 + .4 * n.r);
      ao = .95;
    }
    // joints from span to span, and a dark streak below every drain
    float fy = fwidth(vR.y), rim = smoothstep(.45, 1., abs(vR.x) / (vR.z * .5)), under = smoothstep(-.1, -.6, N.y);
    if (fy > 1e-5 && abs(vR.x) < 90.) {
      float k = floor(vR.y / 7.);
      a *= 1. - .5 * pulse(vR.y / 28., 0., .006, fy / 28.);
      a *= 1. - .6 * h11(k) * smoothstep(.10 + .06 * m.r, .02, abs(fract(vR.y / 7.) - .3 - .4 * h11(k + 7.))) * rim * smoothstep(.25, .05, fy / 7.);
      a *= 1. - .25 * under;
    }
    // the lamps stand on the deck: from below their light is seen at its edge alone
    em = a * vec3(1., .62, .3) * uNight * .22 * mix(1., .06 + .5 * rim * rim, under);
    // those of a railway have none: only what comes up from the street, less the higher they are
    if (vK.x > 7.5) em *= .5 * exp(-.09 * max(vP.y - 5., 0.));
  }
  if (dot(N, uCam - vP) < 0.) N = -N;
  gStreet = 0.;
  gl_FragColor = vec4(lit(a, N, vP, side ? .88 : gRough, 0., .04, ao) + em, 1.);
}
`;

// Pavements of the ordinary city: the same ribbons, wider, laid before the asphalt (js/mod/citystreets.js). vR.z = width with both pavements.
export const WALK_FS =
  HERO_CUT +
  LAMP_POOL +
  `
varying vec3 vP;
varying vec3 vR;
flat varying vec2 vK;
void main() {
  if (heroGround(vP.xz)) discard;
  float d = length(uCam - vP), hw = vR.z * .5, u = vR.x, s = vR.y;
  float fu = length(vec2(dFdx(u), dFdy(u))) + 1e-4, fs = length(vec2(dFdx(s), dFdy(s))) + 1e-4;
  float al = clamp((hw - abs(u)) / fu + .5, 0., 1.) * (1. - smoothstep(260., 620., d));
  if (al < .01) discard;
  vec4 n = ns(vP.xz * .043), m = ns(vP.xz * .17), q = ns(vP.xz * .83);
  float h = h11(floor(s / 170.) + vR.z * 3.), sz = h < .4 ? .4 : .3;
  vec2 t = vec2(u, s) / sz;
  t.y += .5 * mod(floor(t.x), 2.) * step(.4, h);
  float ln = max(pulse(t.x, 0., .035, fu / sz), pulse(t.y, 0., .035, fs / sz)), id = mix(h21(floor(t)), .5, smoothstep(.25, .7, max(fu, fs) / sz));
  float bar = pulse(t.y / 14., 0., h < .3 ? .14 : .25, fs / sz / 14.);
  vec3 a = h < .3 ? mix(vec3(.235, .125, .095), vec3(.32, .295, .25), bar) : h < .75 ? vec3(.30, .29, .268) : mix(vec3(.36, .345, .315), vec3(.22, .215, .205), bar);
  a *= (.68 + .42 * id) * (1. - .45 * ln) * (.75 + .5 * n.r) * (1. - .42 * smoothstep(.42, .86, m.g * .6 + q.g * .4));
  a *= .84 + .32 * mix(q.a, .5, smoothstep(.01, .05, fu));
  a = mix(a, vec3(.40, .39, .36), smoothstep(.12 + fu, .12, hw - abs(u)));  // edging
  gStreet = 0.;
  vec3 c = lit(a, vec3(0., 1., 0.), vP, .85, 0., .04, .9);
  c += a * lampPool(vP, u, s, hw - 1.6, vK.x, fs) * .7;
  gl_FragColor = vec4(c * al, al);
}
`;
