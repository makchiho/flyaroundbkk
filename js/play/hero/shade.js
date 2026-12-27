// How skin, eyes, hair and cloth take the light of the page. Three programs (skin with the eyes, cloth with everything worn, hair), one
// vertex shader. Corners are worked out from the eye, not from the middle of the scene, so nothing trembles far from its origin.
import { KEY_GLSL } from './key.js';
import { COMMON as PLAIN } from '../../shade/common.js';
import { HEAD } from './face.js';
import { BONE, MAN, handFrame, rest } from './rig.js';

// The sky as a rough and rounded thing mirrors it: without this the horizon draws a hard line across cheeks and arms
const COMMON = PLAIN.replace(
  'float g = smoothstep(.02, -.10, d.y);',
  'float w = r * .85, g = smoothstep(.02 + w, -.10 - w, d.y);',
).replace('r * 7.)', 'min(r * 7. + 2. * smoothstep(.1, .4, r), 7.))');

/** what the vertex shaders share: bones, folds and sway. Others who draw these bodies in their own way can use it too */
export const SKINNING = `
attribute vec4 aN, aBones, aShares, aInfo, aFoldA, aFoldB, aTurnA, aTurnB;
uniform highp sampler2D tBones;  // three texels a bone, one row a person
uniform float uRow;
uniform vec4 uFold;  // how far the left and right arm are raised, and the left and right thigh, 0..1
uniform vec4 uSway;  // how the loose parts lag behind, metres in the body's frame; the fourth: how strongly the wind plays with them
uniform vec2 uStride;  // the sine of the angle of the left and right thigh to the hips, forwards positive
uniform float uBeat, uSwirl;  // uSwirl: how far a hem has stayed behind when the hips turned, radians
vec3 gBare, gLag;  // a point before its bones have moved it, and what lags behind after that: for before() in VS
mat4 bones() {
  mat4 m = mat4(0.);
  for (int i = 0; i < 4; i++) {
    int k = int(aBones[i] + .5) * 3, r = int(uRow + .5);
    m += aShares[i] * mat4(texelFetch(tBones, ivec2(k, r), 0), texelFetch(tBones, ivec2(k + 1, r), 0), texelFetch(tBones, ivec2(k + 2, r), 0), vec4(0., 0., 0., 1.));
  }
  return m;  // rows, so that a point is multiplied from the left
}
void body(out vec3 p, out vec3 n, out mat4 m) {
  // left and right pass into each other in the middle, softly where one sheet of cloth covers both
  vec2 f = mix(uFold.yw, uFold.xz, smoothstep(vec2(-1.), vec2(1.), position.xx / vec2(.05, aInfo.y > 3.5 && aInfo.y < 4.5 ? .13 : .02)));
  p = position + (aFoldA.xyz * f.x + aFoldB.xyz * f.y) * 1e-5;
  // for hair aTurnA is the way its strands run, no fold: with the arms up it would turn the normal round
  n = aN.xyz + (aTurnA.xyz * (abs(aInfo.x - 13.) < .5 ? 0. : f.x) + aTurnB.xyz * f.y) * 2.;
  if (aInfo.y > 3.5 && aInfo.y < 4.5) {
    // a shirt that hangs over the thighs is pushed by them: in front by the one that swings forwards, behind by the other
    float ahead = smoothstep(-.05, .06, position.z), a = mix(uStride.y, uStride.x, smoothstep(-.07, .07, position.x));
    p.z += (ahead * max(a, 0.) * (1. - max(f.x, f.y)) * clamp(.97 - position.y, 0., .2) * .75 + (1. - ahead) * min(a, 0.) * clamp(1.03 - position.y, 0., .26)) * smoothstep(.36, .29, abs(position.x));
  }
  m = bones();
  gBare = p;
  gLag = vec3(0.);
  float loose = aFoldA.w / 1000.;
  vec3 wave = vec3(sin(position.y * 21. + position.x * 9. - uBeat * 7.), 0., cos(position.y * 17. + position.z * 14. - uBeat * 8.3));
  p = (vec4(p, 1.) * m).xyz;
  n = n * mat3(m);
  if (loose > .001) {
    vec3 o = uSway.xyz + vec3(p.z, 0., -p.x) * uSwirl + wave * uSway.w * .011;
    gLag = o * loose * loose * mix(.4, 1., smoothstep(-.3, .3, dot(normalize(o + 1e-6), normalize(vec3(position.x, .001, position.z)))));  // the body is in the way inwards
    p += gLag;
  }
}
`;
// For the antialiasing: where a point stood in the last picture (WAS), and the way it has come since as the mark in alpha that js/engine.js
// describes at MARK. uGo 0: nobody knows, or it travels with the player's vehicle, which the plain mark says better.
export const WAS = `
uniform mat4 uWasRoot, uWasVP;
varying vec3 vWas, vNow;
void came(vec3 now_, vec3 was_) {
  vNow = (uWasVP * vec4(now_, 1.)).xyw;
  vWas = (uWasVP * uWasRoot * vec4(was_, 1.)).xyw;
}
`;
export const VS = `
precision highp float;
${SKINNING}
${WAS}
uniform highp sampler2D tWas;
uniform float uGo;
vec3 before() {
  if (uGo < .5) return gBare;
  mat4 m = mat4(0.);
  for (int i = 0; i < 4; i++) {
    int k = int(aBones[i] + .5) * 3, r = int(uRow + .5);
    m += aShares[i] * mat4(texelFetch(tWas, ivec2(k, r), 0), texelFetch(tWas, ivec2(k + 1, r), 0), texelFetch(tWas, ivec2(k + 2, r), 0), vec4(0., 0., 0., 1.));
  }
  return (vec4(gBare, 1.) * m).xyz + gLag;
}
uniform mat4 uRoot;  // turns, scales, and moves to the person's place as seen from the eye
uniform vec3 uCam, uCol[16], uAlt[16];
uniform float uPat[16], uBare;  // uBare 1: without the head, for the view through its eyes
varying vec3 vP, vN, vQ, vNb, vT, vE;  // vE: from the eye, for slopes: far from the middle of the scene vP has steps of millimetres
varying vec2 vUv;
varying vec4 vI;  // openness, metres to the hem, extra, looseness
flat varying int vStuff, vSlot;
flat varying vec3 vCol, vAlt;
flat varying float vPat;
void main() {
  vec3 p, n;
  mat4 m;
  body(p, n, m);
  mat3 R = mat3(uRoot);
  p = (uRoot * vec4(p, 1.)).xyz;
  came(p, before());
  vP = p + uCam;
  vE = p;
  vN = R * n;
  vQ = position;
  vNb = aN.xyz;
  vUv = uv;
  vStuff = int(aInfo.x + .5);
  vSlot = int(aInfo.y + .5);
  vI = vec4(aN.w, aInfo.z / 4000., aInfo.w, aFoldA.w / 1000.);
  vCol = uCol[vSlot];
  vAlt = uAlt[vSlot];
  vPat = uPat[vSlot];
  // for hair the way the strands run; for the eyes the way to the camera, seen from the eyeball
  vec3 v = -normalize(p) * R * transpose(mat3(m));
  vT = vStuff == 13 ? R * (aTurnA.xyz * mat3(m)) : v;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
  // skin and waistbands stand back a little behind what is worn over them, in depth only, so that they do not come through while both move
  float back_ = vSlot == 5 ? .034 * smoothstep(.68, .80, position.y) : vSlot == 0 ? .006 * smoothstep(.50, .44, abs(position.x)) + .02 * smoothstep(.075, .045, length(vec2(abs(position.x) - .165, position.y - 1.265))) : 0.;  // more in the armpit
  if (back_ > 0.) { vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * p * (1. + back_ / max(length(p), .1)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }
  if (uBare > .5 && (vSlot == 2 || vSlot == 3 || vSlot == 10 || vSlot == 11 || (vSlot >= 14 && position.y > 1.46))) gl_Position = vec4(0., 0., 2., 1.);
}
`;
export const CAST_VS = `
precision highp float;
${SKINNING}
uniform mat4 uFrom;  // body to the picture seen from the sun
varying vec2 vUv;
flat varying int vStuff;
void main() {
  vec3 p, n;
  mat4 m;
  body(p, n, m);
  vUv = uv;
  vStuff = int(aInfo.x + .5);
  gl_Position = uFrom * vec4(p, 1.);
}
`;
export const CAST_FS = `
precision highp float;
varying vec2 vUv;
flat varying int vStuff;
void main() {
  if (vStuff == 9) {
    // the weave of a straw hat lets points of light through, here and there
    vec2 g = vUv / .021, c = floor(g), f = fract(g) - .5;
    if (fract(sin(dot(c, vec2(12.99, 78.23))) * 437.58) > .66 && dot(f, f) < .15) discard;
  }
  gl_FragColor = vec4(1.);
}
`;

/** the person's own shadow: a small map that follows them; q is measured from the eye */
export const OWN = `
uniform sampler2DShadow tOwn;
uniform mat4 uOwn;
uniform vec4 uOwnAt;  // corner and size of this person's square in the sheet, size of a dot in metres
float own(vec3 q, vec3 N, float soft) {
  vec3 u = (uOwn * vec4(q + N * uOwnAt.w * 1.6, 1.)).xyz;
  if (u.x < .01 || u.y < .01 || u.x > .99 || u.y > .99 || u.z > 1.) return 1.;
  float a = ign() * 6.2832, s = 0.;
  for (int i = 0; i < 8; i++) {
    float f = float(i);
    vec2 o = vec2(cos(a + f * 2.4), sin(a + f * 2.4)) * sqrt((f + .5) / 8.) * soft;
    s += textureLod(tOwn, vec3(uOwnAt.xy + clamp(u.xy + o, .002, .998) * uOwnAt.z, u.z - .0012), 0.);
  }
  return s * .125;
}
`;
const START = `
varying vec3 vP, vN, vQ, vNb, vT, vE;  // vE: from the eye, for slopes: far from the middle of the scene vP has steps of millimetres
varying vec2 vUv;
varying vec4 vI;
flat varying int vStuff, vSlot;
flat varying vec3 vCol, vAlt;
flat varying float vPat;
${OWN}
${KEY_GLSL}
// a small relief, h in metres, pressed into the surface
vec3 press(vec3 N, float h) {
  vec3 a = dFdx(vE), b = dFdy(vE), r = cross(b, N), s = cross(N, a);
  float d = dot(a, r);
  // seen edge on, a slope measured from one point of the picture to the next knows no bounds: it gets some
  vec3 g = (dFdx(h) * r + dFdy(h) * s) / max(abs(d), .1 * length(a) * length(b) + 1e-14);
  // and where it is steeper than any fold, two pieces of a pattern meet: that is no edge to throw a dark line
  float l = length(g);
  return normalize(N - sign(d) * g * min(1., .9 / max(l, 1e-6)) * smoothstep(3., 1.3, l));
}
// mud out of a wet field: thick on shins, hands and knees, splashes further up; q: the place on the body. What it leaves dry has a paler edge
uniform float uMud;
float muddy(vec3 q, inout vec3 a) {
  if (uMud < .01) return 0.;
  vec2 u = vec2(q.x + q.z * .7, q.y - q.z * .3);
  float n = textureLod(tNoise, u * 1.7, 0.).r * .55 + textureLod(tNoise, u * 6.1 + .3, 0.).r * .3 + textureLod(tNoise, u * 19., 0.).r * .15,
    low = 1. - smoothstep(.25, 1.75, q.y), on = n - .74 + uMud * (.2 + .34 * low), m = smoothstep(-.01, .035, on);
  vec3 earth = mix(vec3(.21, .125, .07), vec3(.095, .052, .028), smoothstep(.0, .13, on)) * (.8 + .5 * textureLod(tNoise, u * 31., 0.).r);
  a = mix(a, earth, m * .95);
  return m * smoothstep(.02, .15, on);
}
float noise(vec2 p, float px) { return textureLod(tNoise, p, max(log2(max(px, 1e-6) * 512.), 0.)).r - .5; }
// folds: soft ridges that follow the zero lines of the noise, 0..1
float swell(vec2 p) {
  p *= 8.;
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y) - .5;
}
// the grain of skin: the noise does not quite meet itself at the edge of its tile, and a jump in height would draw a line across a forehead
float pore(vec2 p) { return swell(p * 4.); }
float fold(vec2 p) { float a = swell(p) / .15; return 1. / (1. + a * a); }
float ridge(vec2 p, float px) { float a = noise(p, px) / .062; return 1. / (1. + a * a); }
`;
// After dark the light comes from somewhere: from the signs and lamps on each side, as the map of the town's lights has them, and where
// there is no map from a street lamp now ahead, now behind. lit() knows such light only as an even glow, which leaves a body flat.
// wrap: how far it creeps round; gleam: how much of the shine is wanted
export const LAMPS = `
float ggx(vec3 N, vec3 V, vec3 L, float rough) {
  vec3 H = normalize(V + L);
  float a = max(rough * rough, .002), nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.), nv = max(dot(N, V), .02), d = nh * nh * (a * a - 1.) + 1., k = a * .5;
  return min(a * a / (PI * d * d) * nl / (4. * (nv * (1. - k) + k) * (nl * (1. - k) + k)), 40.);
}
vec3 lamplight(vec3 alb, vec3 N, vec3 V, vec3 P, float rough, float f0, float ao, float wrap, float gleam) {
  if (uNight < .02) return vec3(0.);
  vec3 c = vec3(0.), col[4];
  float most = 0.;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5708 + .5;
    vec4 t = lampMap(P.xz + vec2(cos(a), sin(a)) * 6.);
    col[i] = t.rgb * exp(-max(P.y - t.a * 32., 0.) / 8.);
    most = max(most, col[i].r + col[i].g + col[i].b);
  }
  float street = uHere.x * .10 * exp(-max(P.y - uHere.y, 0.) / 6.), turn = (P.x + P.z * .7) * .16;
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 1.5708 + .5, l = i < 4 ? col[i].r + col[i].g + col[i].b : 0.;
    vec3 L = i < 4 ? normalize(vec3(cos(a), .42, sin(a))) : normalize(vec3(cos(turn), 1.1, sin(turn)) + V * .9),  // somewhat towards whoever looks: a face lit from behind has no form
      k = i < 4 ? col[i] * l / max(most, 1e-4) * .80 : vec3(1., .68, .40) * street * 3.4;
    float n = clamp((dot(N, L) + wrap) / (1. + wrap), 0., 1.);
    c += k * (alb * n * n * mix(ao, 1., .15) * .85 + gleam * ggx(N, V, L, max(rough, .2)) * (f0 + (1. - f0) * pow(1. - max(dot(normalize(V + L), V), 0.), 5.)) * ao * 2.);
  }
  return c * uNight;
}
`;
const AT = rest(MAN),
  V3 = (a) => `vec3(${a.map((q) => q.toFixed(4)).join(', ')})`;

const joint = (n) => [0, 1, 2].map((i) => AT[BONE[n]][i]);
export const SKIN_FS = `
${COMMON}
${START}
${LAMPS}
uniform vec4 uFace;   // half the mouth, how full the lips are, length of the lower face, stubble
uniform vec4 uFace2;  // thickness of the brows, their height, half the opening of an eye, blush; below 0 it says instead how old the skin is
uniform vec4 uGaze;   // which way the left and the right eye have turned
uniform vec3 uIris, uBrow, uLip;
uniform float uSweat, uSoaked, uGrin;
// no face is the same on both sides: the one in face.js, so that what is painted stays on what is shaped
vec2 uneven(vec3 h) {
  float front = smoothstep(.03, .06, h.z);
  return front * vec2(.0009 * smoothstep(.0, -.03, h.y) - .0021 * smoothstep(-.066, -.092, h.y) * smoothstep(-.13, -.112, h.y),
    .0009 * clamp(h.x / .026, -1., 1.) * exp(-pow((h.y + .072) / .016, 2.)) + .0012 * smoothstep(-.004, .02, h.x) * exp(-pow((h.y - .024) / .0085, 2.)));
}
float dab(vec2 p, vec2 at, vec2 r) { p = (p - at) / r; return exp(-dot(p, p)); }
void main() {
  vec3 N = normalize(vN), V = -vE;
  float d = length(V), px = d * .0008, sunny = 0.;
  V /= d;
  bool eye = vStuff == 1;
  if (!gl_FrontFacing) N = -N;
  vec3 alb = vCol, h = vQ - ${V3(HEAD)};
  h.y = h.y < 0. ? h.y / uFace.z : h.y;
  if (vSlot == 2) h.xy -= uneven(h);
  float X = abs(h.x), ao = clamp(vI.x, 0., 1.), rough = .46, wetSkin = max(uSoaked, uSweat * .55), relief = 0., pink = 0.;
  // flat coordinates that follow the skin, whichever way it faces
  vec3 w = abs(vNb);
  vec2 flat_ = w.z > max(w.x, w.y) ? vQ.xy : w.x > w.y ? vQ.zy : vQ.xz;
  if (vSlot == 1) flat_ = vUv;  // hands have a flat map of their own
  // where the choice between the three ways flips, the pattern would jump and look like a facet: it fades out there
  float most = max(w.x, max(w.y, w.z)), sure = vSlot == 1 ? 1. : smoothstep(0., .16, most - (w.x + w.y + w.z - most - min(w.x, min(w.y, w.z))));
  float mottle = sure * noise(flat_ * 2.3, px * 2.3) * .6 + sure * noise(flat_ * 9.1 + .3, px * 9.1) * .4;
  bool head = vSlot == 2;
  float brow = 0., lip = 0., beard = 0., upper = 0.;
  if (head) {
    // brows: a band that rises, bends and thins out, made of short strokes
    float t = (X - .0115) / .038, mid = .0205 + uFace2.y + .0068 * sin(clamp(t, 0., 1.) * 2.35) - .0035 * t * t, half_ = .0044 * uFace2.x * smoothstep(-.03, .12, t) * smoothstep(1.10, .62, t);
    float slant = X * 1.6 + (h.y - mid) * mix(.35, -1.5, smoothstep(.0, .5, t));
    float hairs = noise(vec2(slant * 5.2, (h.y - mid) * .8 + X * .4), px * 5.) * .6 + noise(vec2(slant * 14., (h.y - mid) * 2.1 + X), px * 14.) * .75 + .5;
    float off = abs(h.y - mid + .0012 * noise(vec2(slant * 9., .3), px * 9.) * 2.);
    brow = smoothstep(half_ * 1.6, half_ * .1, off) * step(.03, h.z) * smoothstep(-.05, .70, hairs + .34 * smoothstep(half_, 0., off));
    brow *= smoothstep(-.06, .10, t) * smoothstep(1.08, .85, t);
    // lips
    float m = min(X / uFace.x, 1.), k = pow(max(1. - pow(m, 2.4), 0.), .72), y0 = -.0722 - .0007 * exp(-pow(X / .0052, 2.)) + .0004 * exp(-pow((X - .0095) / .006, 2.)) + .0013 * smoothstep(.4, 1., m), dy = h.y - y0;
    float up = .0082 * uFace.y * k * (1. - .17 * exp(-pow(X / .0034, 2.)) + .1 * exp(-pow((X - .0066) / .0045, 2.))) * (1. - .18 * m), lo = .0101 * uFace.y * k * (1. - .12 * m);
    lip = h.z > .055 && X < uFace.x ? smoothstep(up * 1.16 + .0008, up * .66, dy) * smoothstep(-lo * 1.12 - .0010, -lo * .62, dy) : 0.;
    upper = smoothstep(-.0006, .0012, dy);
    pink = .80 * exp(-pow((X - .040) / .019, 2.) - pow((h.y + .030) / .017, 2.)) * smoothstep(.02, .05, h.z) + .85 * exp(-pow(X / .014, 2.) - pow((h.y + .036) / .014, 2.)) * smoothstep(.06, .085, h.z);
    pink = pink * (.5 + max(uFace2.w, 0.)) - .35 * exp(-pow((X - .030) / .017, 2.) - pow((h.y + .014) / .006, 2.)) * smoothstep(.05, .06, h.z);
    beard = uFace.w * smoothstep(-.048, -.066, h.y - .28 * max(0., .045 - h.z)) * smoothstep(-.03, .02, h.z) * (1. - lip) * smoothstep(-.135, -.105, h.y);
    beard += uFace.w * .45 * smoothstep(.030, .012, X) * smoothstep(-.048, -.058, h.y) * (1. - lip) * smoothstep(-.074, -.062, h.y) * step(.05, h.z);  // evenly up to the lip: with an edge of its own it is a moustache
    // where little light gets to on any face, also when the sun stands right before it: beside the root of the nose, under the brow, along the
    // nose and round its wings, below it, and under the lower lip
    vec2 f = vec2(X, h.y);
    float dim = .34 * dab(f, vec2(.0165, .0075), vec2(.0075, .0085)) + .26 * dab(f, vec2(.031, .0128), vec2(.016, .0042)) + .20 * exp(-pow((X - .0155) / .0048, 2.)) * smoothstep(.0, -.012, h.y) * smoothstep(-.046, -.034, h.y)
      + .30 * dab(f, vec2(.0200, -.0430), vec2(.0030, .0075)) + .42 * dab(f, vec2(0., -.0550), vec2(.0135, .0046)) + .34 * dab(f, vec2(0., -.0868), vec2(.0155, .0040)) + .16 * dab(f, vec2(uFace.x + .002, -.0725), vec2(.004, .005));
    alb *= 1. - dim * smoothstep(.04, .06, h.z) * vec3(.58, .74, .80);
  } else if (vSlot == 1) pink = .12 * smoothstep(.2, .7, -dot(vNb, ${V3(handFrame().c)} * vec3(sign(vQ.x), 1., 1.))) * step(.6, vQ.y) * smoothstep(-.1, .3, mottle);
  else if (vSlot == 3) pink = .3;
  float palm = vSlot == 1 && vQ.y > .6 ? smoothstep(.35, .8, dot(vNb, ${V3(handFrame().c)} * vec3(sign(vQ.x), 1., 1.))) : 0.;
  float nail = vSlot == 1 ? smoothstep(150., 200., vI.z) : 0.;
  alb = mix(alb, sqrt(alb) * vec3(.74, .55, .46), palm * .45);
  alb *= 1. + (mottle * vec3(.16, .25, .28) + noise(flat_ * 27., px * 27.) * vec3(.10, .17, .19));
  if (head) {
    // the nostrils, too small for the corners of a face further off
    vec2 q = (vec2(X, h.y) - vec2(.0080, -.0496)) / vec2(.0040, .0023);
    float hole = smoothstep(1.25, .55, length(q)) * step(.072, h.z);
    alb *= 1. - .78 * hole;
    ao *= 1. - .85 * hole;
  }
  alb = mix(alb, alb * vec3(1.10, .80, .76), clamp(pink, -1., 1.));
  alb = mix(alb, mix(alb, vec3(.62, .36, .30), .45) * 1.12, nail);
  // the backs of finger joints, veins on hands and forearms, a mole here and there
  float knuckle = vSlot == 1 ? smoothstep(45., 115., vI.z) * (1. - nail) : 0., vein = 0., fold_ = 0.;
  if (vSlot == 1 && vQ.y > .6) {
    fold_ = knuckle * (.5 + .5 * sin(vUv.x * 2600. + 14. * noise(vUv * 9., 0.))) * (.6 + 1.2 * noise(vUv * 31., 0.)) * smoothstep(.0009, .0003, px);
    alb *= mix(vec3(1.), vec3(.86, .74, .70), knuckle * .75);
  }
  if ((vSlot == 1 || vSlot == 0) && vQ.y > .6 && palm < .5) {
    vein = ridge(vec2(flat_.x * 2.1 + flat_.y * .5, flat_.y * .8), px * 2.1) * smoothstep(.45, .1, palm);
    vein = sure * vein * vein * smoothstep(.0022, .0008, px) * (1. - knuckle) * smoothstep(.24, .30, abs(vQ.x));  // on the chest it would be a scar
    alb = mix(alb, alb * vec3(.86, .97, 1.0), vein * .5);
  }
  // arms and legs are never one tone: browner where the sun gets at them, darker and drier over elbow and kneecap, redder with a crease in the
  // hollow behind the knee and the bend of the arm, and short hairs on forearm and shin that are only a grain from two steps away
  float crease = 0., dry = 0.;
  // hands as brown as the arm they hang on, the palm less
  if (vSlot == 1 && vQ.y > .6)
    alb *= mix(vec3(1.), mix(vec3(1.09, 1.10, 1.10), vec3(.84, .76, .70), smoothstep(-.7, .8, dot(vNb, normalize(vec3(sign(vQ.x) * .75, .5, -.35))) + mottle * .5)), 1. - palm);
  if (vSlot == 0) {
    float side = sign(vQ.x), X_ = abs(vQ.x);
    bool leg = vQ.y < .8 && X_ < .28;
    vec3 out_ = leg ? normalize(vec3(side * .8, .1, .5)) : normalize(vec3(side * .75, .5, -.35));
    float limb = leg ? 1. : smoothstep(.20, .27, X_), sun = smoothstep(-.7, .8, dot(vNb, out_) + mottle * .5);
    alb *= mix(vec3(1.), mix(vec3(1.09, 1.10, 1.10), vec3(.84, .76, .70), sun), limb);
    vec3 joint = leg ? ${V3(joint('shinL'))} : ${V3(joint('foreL'))}, q = vec3(X_, vQ.yz) - joint;
    float at = min(1., 1.6 * exp(-dot(q, q) / .0040)), rear = vNb.z * (leg ? 1. : -1.);  // the kneecap is in front, the point of the elbow behind
    dry = at * smoothstep(.2, .8, rear);
    float soft_ = at * smoothstep(-.2, -.8, rear);
    alb *= mix(vec3(1.), vec3(.80, .72, .69), dry * .7);
    alb *= mix(vec3(1.), vec3(.97, .86, .84), soft_ * (leg ? .8 : .5));
    float along = leg ? q.y : dot(q, vec3(.61, -.77, .17));
    crease = soft_ * exp(-pow((along + .004 * sin(q.x * 90.)) / .0036, 2.));
    if (leg) {
      // behind: two sinews beside the hollow of the knee, a furrow between the two halves of the calf, their lower edge, and the heel's own sinew
      float behind = smoothstep(-.1, -.7, vNb.z), y = q.y - .02 * smoothstep(-.02, .02, q.x) - .25 * abs(q.x);
      float furrow = exp(-pow((q.x + .002) / .0075, 2.)) * smoothstep(-.045, -.09, y) * smoothstep(-.235, -.19, y), tendon = exp(-pow(q.x / .0085, 2.)) * smoothstep(-.24, -.31, y);
      relief += behind * (.0035 * exp(-dot(q, q) / .004) * exp(-pow((abs(q.x) - .027) / .009, 2.)) - .0032 * furrow + .0045 * smoothstep(-.225, -.185, y) * smoothstep(-.12, -.17, y) + .0042 * tendon);
      ao *= 1. - behind * (.22 * furrow + .20 * smoothstep(-.185, -.215, y) * smoothstep(-.29, -.24, y) * (1. - tendon));
      alb *= mix(vec3(1.), vec3(.93, .80, .76), .7 * smoothstep(-.33, -.38, q.y));  // ankles redden
    }
    alb *= 1. - (leg ? .16 : .05) * crease;
    vec2 st = leg ? vec2(flat_.x, flat_.y * .16) : vec2(dot(flat_, vec2(.77, .61)), dot(flat_, vec2(.61, -.77)) * .16);
    float where_ = (leg ? smoothstep(.0, -.09, q.y) * smoothstep(-.40, -.30, q.y) : smoothstep(.02, .09, along) * smoothstep(.27, .2, along) * smoothstep(-.6, .3, dot(vNb, out_)));
    float hairs = smoothstep(.12, .34, noise(st * 30., px * 9.) + .5 * noise(st * 71. + .3, px * 20.));
    alb *= 1. - where_ * (.10 + .45 * uFace.w) * mix(.35, hairs, smoothstep(.0016, .0004, px)) * vec3(.8, .95, 1.);
  }
  vec2 mc = floor(flat_ * 26.), mo = h22(mc + float(vSlot) * 7.);
  float mole = step(.965, h21(mc + 3.7)) * smoothstep(.0011, .0005, length(fract(flat_ * 26.) - .25 - .5 * mo) / 26.) * (1. - lip) * (1. - nail);
  alb = mix(alb, alb * vec3(.35, .27, .24), mole * .8);
  float dots = smoothstep(.12, .3, .75 * noise(flat_ * 38., px * 38.) + .75 * noise(mat2(.8, .6, -.6, .8) * flat_ * 53. + .37, px * 53.) + .12);  // two, turned: one alone shows its tiles
  alb = mix(alb, uBrow * 1.6 + alb * .25, clamp(beard * mix(.36, .22 + .30 * dots, smoothstep(.0005, .00018, px)), 0., .8));
  alb = mix(alb, uLip * mix(vec3(1.08, .96, 1.04), vec3(.86, .72, .80), upper) * mix(1., .82 + .5 * noise(vec2(h.x * 26., h.y * 3.), px * 26.), .7), lip * .78);
  alb = mix(alb, uBrow, brow * .86);
  if (head) alb = mix(alb, mix(uBrow * .5, vec3(.10, .028, .022), step(.99, vI.z / 255.)), vI.z / 255.);  // the roots of the lashes, and the dark between the lips
  rough = mix(mix(.56, .46, head ? smoothstep(.03, .0, X) * smoothstep(-.05, .0, h.y) : 0.), .34, max(lip * .8, nail));
  float fine = smoothstep(.0011, .00025, px);
  relief += (pore(flat_ * 21.) * .00012 + pore(mat2(.8, .6, -.6, .8) * flat_ * 47. + .7) * .00007) * fine * (1. - nail) + lip * noise(vec2(h.x * 17., h.y * 1.7), px * 17.) * .0003 * fine;
  relief += dry * noise(flat_ * vec2(9., 31.), px * 31.) * .0009 - crease * .0006;
  relief += vein * .00035 + mole * .0002 - fold_ * .00022 + sure * pore(flat_ * 7.3) * .0003 * smoothstep(.004, .001, px);
  if (head && uGrin > .45) {
    // whoever smiles has a fold from the wing of the nose round the corner of the mouth, round cheeks above it, and fine lines beside the eyes
    float g = smoothstep(.45, 1., uGrin), t = clamp((-.043 - h.y) / .034, 0., 1.), at = mix(.0215, uFace.x + .0095, pow(t, .7));
    float run = smoothstep(-.038, -.048, h.y) * smoothstep(-.084, -.070, h.y) * step(.04, h.z), fold = exp(-pow((X - at) / .0024, 2.)) * run;
    relief -= g * (.0011 * fold - .0012 * exp(-pow((X - at - .008) / .007, 2.)) * run);
    alb *= 1. - g * vec3(.08, .13, .14) * fold;
    ao *= 1. - .15 * g * fold;
    vec2 q = vec2(X - .0475, h.y + .001);
    float rib = sin(atan(q.y, q.x) * 4.6 + .5) * 2.1;
    relief -= g * .0003 * exp(-rib * rib) * smoothstep(.0015, .004, q.x) * smoothstep(.015, .006, length(q)) * smoothstep(.0016, .0004, px);
  }
  float old = max(-uFace2.w, 0.);
  if (old > 0.) {
    // lines across the forehead, between the brows, at the corners of the eyes; fine ones on neck and hands; spots the sun has left
    float line = 0., thin_ = smoothstep(.0016, .0004, px);
    if (head) {
      float bend = h.y + .004 * noise(h.xy * 5., 0.) - .0016 * cos(X * 80.), k = (bend - .034) / .0088;
      line = exp(-pow((fract(k) - .5) * 5.5, 2.)) * step(0., k) * step(k, 3.) * smoothstep(.044, .02, X + .012 * noise(h.xy * 3.1 + floor(k), 0.)) * smoothstep(.04, .06, h.z);
      line = max(line, .8 * exp(-pow((X - .0062) / .0011, 2.)) * smoothstep(.006, .013, h.y) * smoothstep(.031, .024, h.y) * step(.05, h.z));
      vec2 q = vec2(X - .0475, h.y + .001);
      float fan = atan(q.y, q.x);
      float rib = sin(fan * 4.6 + .5) * 2.1;
      line = max(line, .8 * exp(-rib * rib) * smoothstep(.0015, .004, q.x) * smoothstep(.017, .008, length(q)));
    }
    float weave = .5 + noise(vec2(flat_.x * 9., flat_.y * 34.), px * 34.) + .6 * noise(mat2(.8, .6, -.6, .8) * flat_ * 31., px * 31.);
    line = max(line, (head ? .3 : .45) * smoothstep(.62, .9, weave)) * thin_ * (1. - lip) * (1. - nail);
    alb *= 1. - vec3(.24, .32, .34) * line * old;
    relief -= line * .00045 * old;
    float spot = smoothstep(.17, .30, noise(flat_ * 6.1 + .6, px * 6.1) + .5 * noise(flat_ * 17., px * 17.)) * sure;
    alb = mix(alb, alb * vec3(.68, .58, .54), spot * .6 * old * (vSlot == 1 || head ? 1. : .4));
  }
  float drop = 0.;
  if (!eye) {
    vec2 g = flat_ * vec2(105., 82.), c0 = floor(g), o = h22(c0 + 4.);
    float r = .10 + .17 * h21(c0 + 9.), l = length(fract(g) - mix(vec2(.38), vec2(.62), o)) / r;
    drop = step(.66, h21(c0)) * sqrt(max(1. - l * l, 0.)) * wetSkin * smoothstep(.0016, .0005, px);
  }
  relief += drop * .00042;
  relief += brow * .0003 - beard * dots * .00004 * fine;
  rough += (noise(flat_ * 13., px * 13.)) * .22 + knuckle * .08;
  // ---- the eye: white, iris seen through the clear part, wet all over ----
  vec3 E = N;  // the clear part over the iris bulges: it catches a lamp or the sky from more sides than the white does
  float iris = 0., lid = 1.;
  {
    vec3 v = normalize(vT);
    vec2 e = vUv, g = vQ.x > 0. ? uGaze.xy : uGaze.zw;
    float r0 = length(e);
    vec2 q = e - v.xy / max(v.z, .35) * .085 * smoothstep(.62, .3, r0);  // the iris lies deeper
    float r = length(q), a = atan(q.y, q.x), px_ = px * 100.;
    float ring = smoothstep(.60 + px_, .56 - px_, r), pupil = smoothstep(.215 + px_, .19 - px_, r);
    float ray = noise(vec2(a * .9, r * .16), px_ * .5) + .5 * noise(vec2(a * 2.3 + .4, r * .3), px_);
    vec3 c = uIris * (1. + 1.5 * ray) * mix(1.35, .55, smoothstep(.24, .58, r));
    c = mix(c, uIris * .18, smoothstep(.47, .60, r) * .8);
    c = mix(c, vec3(.004), pupil);
    float side = abs(e.x);
    vec3 white = vec3(.82, .79, .76) * (1. - .10 * smoothstep(.5, 1., r0));
    white = mix(white, vec3(.55, .30, .25), .30 * smoothstep(.85, 1.25, side) + .16 * smoothstep(.08, .2, noise(e * vec2(.9, 2.3) + .2, px_)) * smoothstep(.5, 1., side));
    vec3 col = mix(white, c, ring);
    // the lids throw their shade on the ball, most of all the upper one
    float y = e.y + g.y * 1.36;
    lid = mix(.42, 1., smoothstep(.52, .02, y)) * mix(.55, 1., smoothstep(-.62, -.3, y)) * mix(.55, 1., smoothstep(1.4, .9, abs(e.x + g.x * 1.36)));
    vec3 out_ = normalize(E - v * dot(E, v) + 1e-5);
    if (eye) E = normalize(E + out_ * .30 * smoothstep(.66, .5, r0) * smoothstep(0., .5, r0));
    if (eye && e.x > 5.) { col = vec3(.90, .82, .67); ring = 0.; lid = 1.; E = N; }  // teeth: warm, not as white as an eye
    if (eye) { alb = col; iris = ring; ao = lid * vI.x; rough = .3; relief = 0.; pink = 0.; }
  }
  vec3 M = press(N, relief);
  if (eye) M = N;
  float dirt = eye ? 0. : muddy(vQ, alb);
  if (uMud > .01 && !eye) rough = mix(rough, .34, dirt);
  // ---- light ----
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, N) * cloudSh(vP.xz) : 0., self = own(vE, N, .0055);
  if (eye && vUv.x > 5.) self = mix(self, 1., .6);  // what falls in between the lips is thrown about in there
  if (vSlot == 3 && !eye) self *= .4;  // the hair behind an ear is finer than the shadow map
  // water stands in drops and runs in tracks: no even varnish
  if (!eye) rough = mix(rough, mix(.44, .25, smoothstep(-.12, .2, noise(vec2(flat_.x * 6., flat_.y * 1.3), px * 6.) + .6 * drop)), wetSkin);
  gVis = 0.;
  gWet = 0.;
  gLoc = .16;
  gGlow = .25;
  // light that has been under the skin comes out red, and most where the surface turns away
  vec3 a3 = pow(vec3(ao), vec3(.74, .96, 1.04));
  // seen edge on, down and pores break the mirror up: without that the sky stands along arms and hands like ice, indoors most of all
  float graze = eye ? 0. : pow(1. - max(dot(N, V), 0.), 1.5) * (1. - .6 * wetSkin);
  vec3 c = lit(alb, M, vP, mix(rough, .94, graze), 0., eye ? .010 : .019, 1.) * mix(a3, vec3(1.), .0);
  c += lamplight(alb, M, V, vP, eye ? .25 : rough, .028, eye ? lid : ao, eye ? .6 : .35, 1.);
  float n0 = dot(N, uSun), n1 = dot(M, uSun);
  vec3 wrap = eye ? vec3(.1) : vec3(.25, .12, .08);
  vec3 dif = clamp((mix(vec3(n1), vec3(n0), vec3(.75, .35, .2)) + wrap) / (1. + wrap), 0., 1.);
  dif *= mix(dif, vec3(1.), .4);
  vec3 vis = eye ? vec3(self * lid) : pow(vec3(self), vec3(.76, .95, 1.));
  c += alb * uSunCol * dif * vis * sh;
  // skylight goes under the skin too and comes back warm: a face in the shade is dim, but never grey
  if (!eye) {
    vec3 am = mix(uGndCol, uSkyCol, N.y * .5 + .5);
    c += .55 * alb * a3 * (vec3(1.15, .66, .46) * dot(am, vec3(.3, .55, .15)) - am * .3);
  }
  // ears, fingers and the wings of the nose let the sun through
  float thin = vSlot == 3 && !eye ? .5 * clamp(.6 + 1.1 * mottle, .25, 1.) : vSlot == 1 ? .42 * smoothstep(.6, .5, abs(vNb.y)) : head ? .18 * smoothstep(.085, .092, h.z) : 0.;
  c += sqrt(alb) * vec3(1., .16, .07) * uSunCol * sh * thin * .24 * clamp(-n0 * .8 + .25, 0., 1.) * mix(.4, 1., self);
  float f = .028 + .97 * pow(1. - max(dot(normalize(V + uSun), V), 0.), 5.);
  if (!eye) f *= smoothstep(-.02, .16, n0) * (vSlot == 3 ? .3 : 1.);  // no glitter on edges that face away from the sun
  c += uSunCol * sh * self * f * (eye ? ggx(E, V, uSun, .13) * lid : .72 * ggx(M, V, uSun, rough) + .28 * ggx(M, V, uSun, rough * .66)) * mix(.4, 1., ao);
  if (eye) {
    // wet: the sky stands in it as a small bright window, cut off below by the ground and above by the lid
    float fr = .03 + .6 * pow(1. - max(dot(E, V), 0.), 5.);
    vec3 R = reflect(-V, E);
    if (vUv.x > 5.) fr *= .25;  // no blue sky on teeth
    c += envMap(R, .12) * fr * lid * lid * vI.x * .8;
    c += mix(vec3(dot(uSkyCol, vec3(.33))), uSkyCol, .4) * smoothstep(.30, .40, R.y) * smoothstep(.74, .64, R.y) * smoothstep(.27, .17, abs(dot(R, normalize(vec3(-V.z, 0., V.x) + 1e-5)) + .24)) * .3 * lid * vI.x;
    // and one point of light, always on the same side: without it eyes look at nothing
    vec3 aside = normalize(vec3(V.z, 0., -V.x) + 1e-5);
    c += (.6 * dot(uSkyCol, vec3(.33)) + .5 * dot(uSunCol, vec3(.33)) * sh + .35 * uNight) * smoothstep(.985, .994, dot(R, normalize(V + aside * .42 + vec3(0., .52, 0.)))) * iris * vI.x;
  }
  c += key(alb, eye ? N : M, V) * (eye ? lid : ao);
  gl_FragColor = vec4(c, 1.);
}
`;

// ---- what cloth is printed with ----
const PRINTS = `
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
float blob(vec2 p, vec2 c, vec2 r) { p = (p - c) / r; return (length(p) - 1.) * min(r.x, r.y); }
// a small elephant, some two units long, walking to the right
float elephant(vec2 p) {
  float s = blob(p, vec2(-.12, .12), vec2(.56, .40));
  s = min(s, blob(p, vec2(.50, .26), vec2(.27, .28)));
  s = min(s, seg(p, vec2(.70, .18), vec2(.84, -.18)) - .085);
  s = min(s, seg(p, vec2(.84, -.18), vec2(.98, -.10)) - .06);
  s = min(s, seg(p, vec2(-.46, -.02), vec2(-.50, -.52)) - .115);
  s = min(s, seg(p, vec2(-.14, -.05), vec2(-.10, -.52)) - .11);
  s = min(s, seg(p, vec2(.20, -.05), vec2(.24, -.52)) - .11);
  s = min(s, seg(p, vec2(-.64, .20), vec2(-.76, -.12)) - .03);
  return max(s, -(abs(blob(p, vec2(.33, .24), vec2(.17, .22))) - .022));
}
float leaf(vec2 p, float l, float w) { p.x = abs(p.x); float t = clamp(p.y / l, 0., 1.); return max(p.x - w * sin(t * 3.1416) * (1. - .35 * t), max(-p.y, p.y - l)); }
// a, b: the two colours; u: metres on the cloth; q: place on the resting body; w: metres a dot of the picture covers
vec3 print_(int k, vec2 u, vec3 q, vec3 a, vec3 b, float girth, float w) {
  float soft = max(w, .0004);
  #define INK(s) smoothstep(soft, -soft, s)
  vec3 c = a;
  if (k == 1) c = mix(a, b, pulse(u.y / .034, 0., .38, w / .034));
  else if (k == 2) c = mix(a, b, pulse(u.x / .021, 0., .16, w / .021) * .8);
  else if (k == 3) {
    float x = pulse(u.x / .052, 0., .5, w / .052), y = pulse(u.y / .052, 0., .5, w / .052);
    c = mix(a, b, .5 * x + .5 * y) * (1. - .25 * (pulse(u.x / .052 + .22, 0., .06, w / .052) + pulse(u.y / .052 + .22, 0., .06, w / .052)));
  } else if (k == 4) {
    // leaves and blossoms strewn about
    for (int i = 0; i < 2; i++) {
      float g = i == 0 ? .078 : .062;
      vec2 z = u / g + float(i) * vec2(.37, .61), id = floor(z), f = fract(z) - .5;
      vec2 r = h22(id + float(i) * 31.);
      float t = r.x * 6.2832;
      f = mat2(cos(t), -sin(t), sin(t), cos(t)) * (f - (r - .5) * .25);
      if (i == 0) {
        float s = 9.;
        for (int j = 0; j < 5; j++) {
          float an = (float(j) - 2.) * .62;
          s = min(s, leaf(mat2(cos(an), sin(an), -sin(an), cos(an)) * (f + vec2(0., .22)), .56, .085));
        }
        c = mix(c, mix(a, b, .55), INK(s * g));
      } else if (r.y > .35) {
        float an = atan(f.y, f.x), l = length(f), s = l - .23 - .09 * cos(an * 5.);
        c = mix(c, b * (1. - .35 * smoothstep(.25, .0, l)), INK(s * g));
        c = mix(c, vec3(.75, .42, .06), INK((l - .055) * g));
      }
    }
  } else if (k == 5) {
    // rows of elephants between bands of diamonds
    float band = u.y / .155, row = floor(band), y = fract(band) * .155;
    vec2 z = vec2(u.x / .098 + row * .5, (y - .060) / .082), id = floor(z);
    vec2 f = vec2(fract(z.x) - .5, z.y) * vec2(2.35, 2.);
    if (mod(row, 2.) > .5) f.x = -f.x;
    c = mix(c, b, INK(elephant(f) * .040));
    vec2 di = vec2(fract(u.x / .026) - .5, (y - .131) / .026);
    float m = abs(di.x) + abs(di.y);
    c = mix(c, b, INK((abs(m - .36) - .07) * .026) + INK((m - .14) * .026));
    c = mix(c, b, INK(abs(y - .112) - .0016) + INK(abs(y - .1505) - .0016) + INK(abs(y - .106) - .0006));
    vec2 o = vec2(fract(u.x / .049 + .25 + row * .5) - .5, (y - .092) / .049);
    c = mix(c, b, INK((abs(length(o) - .10) - .022) * .049));
  } else if (k == 6 && q.z > 0. && girth > .1) {
    // on the chest: a sun over the sea with a longtail boat
    vec2 p = vec2(q.x, q.y - 1.225) / .098;
    float disc = length(p) - 1., sea = p.y + .22 + .035 * sin(p.x * 9.);
    float bars = p.y < .1 ? 1. : smoothstep(.30, .36, abs(fract(p.y * 5.5) - .5) * 1.2 + .22);
    c = mix(c, b, INK(max(disc, -sea) * .098) * bars);
    float hull = max(abs(p.y + .30 - .22 * p.x * p.x - .1 * p.x) - .055, abs(p.x) - .72);
    float roof = max(abs(p.y + .06) - .02, abs(p.x + .1) - .26);
    roof = min(roof, max(abs(p.y + .16) - .1, abs(abs(p.x + .1) - .22) - .012));
    c = mix(c, a, INK((min(hull, roof) - .045) * .098));
    c = mix(c, vec3(.02, .05, .07), INK(min(hull, roof) * .098));
    float wv = abs(p.y + .52 + .035 * sin(p.x * 12.)) - .03;
    wv = min(wv, abs(p.y + .70 + .035 * sin(p.x * 12. + 1.6)) - .03);
    c = mix(c, b, INK(max(wv, disc) * .098));
  } else if (k == 7 || k == 11) {
    // sports shirt: a panel down each side and piping, no badge; 11 has a number on the back
    float s = girth > .1 ? abs(abs(u.x / girth) - 1.5708) * girth - .035 : abs(u.x / girth - 1.5708) * girth - .018;
    // it ends short of the seam round the shoulder, from either side: there one flat pattern meets the other along the ragged edge of the net
    float seam = (abs(q.x) - .160) * .66 - (q.y - 1.402) * .75 - .012;
    s = max(s, girth > .1 ? seam + .022 : .022 - seam);
    c = mix(c, b, INK(s));
    c = mix(c, vec3(.8), INK(abs(s - .006) - .0018));
    if (k == 11 && girth > .1 && q.z < 0.) {
      vec2 p = vec2(-q.x, q.y - 1.19);  // seen from behind
      float n = min(seg(p, vec2(-.05, .085), vec2(.05, .085)), seg(p, vec2(.05, .085), vec2(-.015, -.09)));
      c = mix(c, b, INK(n - .0155));
    }
  } else if (k == 8) c = girth < .1 ? b : a;
  else if (k == 9) {
    // woven diamonds with feathered edges
    vec2 z = u / vec2(.066, .085), f = abs(fract(z) - .5);
    float j = (h21(floor(vec2(u.x / .0021, z.y * 9.))) - .5) * .06 * smoothstep(.003, .0008, w), m = f.x + f.y + j;
    float s = min(abs(m - .42) - .04, min(abs(m - .25) - .025, m - .1));
    c = mix(c, b, smoothstep(.03, -.03, s));
    c = mix(c, a * .5 + b * .5, smoothstep(.02, -.02, abs(fract(z.y) - .02) - .02));
  } else if (k == 10) {
    // the hem band of a tube skirt
    c = mix(a, b, pulse(u.y / .012, 0., .5, w / .012) * smoothstep(.62, .60, u.y));
  }
  return c;
}
`;
// The compiler of Windows takes long over everything that clothes can be. SORT 1: only what is sewn, that is cloth but no shoes; 2: only the
// rest; 0: all of it. Whoever draws with 1 and 2 sorts the triangles by sortOf(), see js/th/folk/close.js
export const sortOf = (stuff, slot) =>
  (stuff === 2 || stuff === 3 || stuff === 4 || stuff === 7) && !(slot >= 6 && slot <= 9) ? 1 : 2;
export const CLOTH_FS = `
#ifndef SORT
#define SORT 0
#endif
${COMMON}
${START}
${LAMPS}
${PRINTS}
uniform float uSoaked, uSweat, uTwist, uBow;
uniform vec2 uReach;  // how far the left and the right upper arm point forwards, -1..1
// uTwist: shoulders against hips, radians; uBow: how far the back is bent
void main() {
  bool back = !gl_FrontFacing;
  vec3 N = vN, V = -vE, flat_ = cross(dFdx(vE), dFdy(vE));
  float d = length(V), px = d * .0008;
  V /= d;
  if (back) N = -N;
  // where cloth is stretched between two legs its corners look different ways: there the way the surface itself faces counts
  flat_ *= sign(dot(flat_, V)) / max(length(flat_), 1e-12);
  float torn = smoothstep(.55, .15, length(N));
  N = normalize(mix(N, flat_ + V * .15, torn));
  N = normalize(N + V * max(.12 - dot(N, V), 0.));  // and none looks away from the eye: bent back only as far as needed, or the triangles show
  int k = vStuff;
  float hem = vI.y, girth = vI.z / 1000., angle = girth > .01 ? vUv.x / girth : 0., ao = clamp(vI.x, 0., 1.);
  float turns = fwidth(angle * .155) * .5;  // out here: Windows wants no derivatives in branches
#if SORT == 1
  const bool sewn = true, shoe = false;
#else
  bool shoe = vSlot >= 6 && vSlot <= 9, sewn = SORT == 0 && !shoe && (k == 2 || k == 3 || k == 4 || k == 7);
#endif
  if (back && sewn && girth < .01) discard;  // the hem is folded inwards: seen from outside it has no back
#if SORT == 2
  vec3 alb = vCol;  // only what is sewn has a print
#else
  vec3 alb = print_(int(vPat + .5), vUv, vQ, vCol, vAlt, girth, px);
#endif
  float rough = .86, f0 = .035, metal = 0., h = 0., through = 0., fuzz = .5;
  float fine = smoothstep(.0009, .0002, px), mid = smoothstep(.004, .0010, px);
  vec2 u = vUv;
  float n1 = noise(u * 3.1, px * 3.1), n2 = noise(u * vec2(23., 9.) + .2, px * 23.);
  if (k == 2) {          // jersey: fine ribs, soft; it pulls slantwise from the armpits and lies in shallow folds over the waist
    h += (sin(u.x * 5200.) * .00006 + sin(u.y * 5200. + 3. * sin(u.x * 2600.)) * .00003) * smoothstep(.0004, .0001, px);
    alb *= 1. + .06 * n1 + .05 * n2 * mid;
    through = .10;
  } else if (k == 3) {   // linen: thicker threads here and there, crumpled
    float a = noise(vec2(u.x * .7, u.y * 31.), px * 31.), b = noise(vec2(u.x * 31., u.y * .7) + .4, px * 31.);
    alb *= 1. + (.16 * a + .13 * b) * mid + .05 * n1;
    h += (a + b) * .00012 * mid + noise(vec2(u.x * 5.3, u.y * 2.1), px * 5.3) * .0011 + noise(u * 11. + .5, px * 11.) * .00035;
    through = .22;
    rough = .80;
  } else if (k == 4) {   // denim: a slant of white and blue, worn where it rubs
    float tw = sin((u.x + u.y) * 4200.) * smoothstep(.0005, .00015, px), worn = smoothstep(.05, .35, noise(u * 1.7 + .1, px * 1.7) + .30 * smoothstep(.035, .0, hem) + .1);
    alb = mix(alb, sqrt(alb) * vec3(.62, .66, .70), .30 * worn + .10 * n2 * mid + .12 * tw);
    h += tw * .00006;
    rough = .9;
    fuzz = .25;
  } else if (k == 7) {   // sports cloth: tiny holes, a slight sheen
    vec2 g = fract(u / .0032) - .5;
    float hole = smoothstep(.24, .16, length(g)) * smoothstep(.0011, .0004, px);
    alb *= 1. - .5 * hole;
    h -= hole * .0002;
    rough = .62;
    fuzz = .35;
    through = .06;
  }
#if SORT != 1
  else if (k == 5) {   // rubber
    rough = .62;
    h += noise(u * 31., px * 31.) * .00012 * fine;
    fuzz = 0.;
    if (vSlot == 8) {
      // a sole in two layers: what touches the ground is darker and grooved, and the heel has an edge of its own
      float up = vUv.y / .03, z = vUv.x - .5, low = smoothstep(.36, .30, up), heel = smoothstep(.0035, .0015, abs(z + .012)) * smoothstep(.62, .5, up);
      alb = mix(alb, alb * vec3(.34, .30, .27), low);
      float groove = smoothstep(.0016, .0006, abs(fract(z / .011) - .5) * .011) * smoothstep(.0035, .0012, px);
      h -= low * groove * .0012 + heel * .0016 + smoothstep(.05, .0, abs(up - .36)) * .0008;
      ao *= 1. - .35 * max(low * groove, heel);
      alb *= 1. - .25 * smoothstep(.9, .3, up) * smoothstep(-.1, .25, noise(u * 7., px * 7.));  // the street clings to it
    }
  } else if (k == 6) {   // leather
    rough = .48 + .25 * n2;
    h += noise(u * 19., px * 19.) * .0004 * mid;
    alb *= 1. + .25 * n1;
    f0 = .04;
    fuzz = 0.;
  } else if (k == 8) {   // smooth plastic
    rough = .22;
    f0 = .045;
    fuzz = 0.;
  } else if (k == 9) {   // plaited straw
    vec2 g = u / .0062;
    float o = mod(floor(g.x) + floor(g.y), 2.), a = o > .5 ? g.x : g.y, b = o > .5 ? g.y : g.x;
    float s = sin(fract(b) * PI) * (.6 + .4 * sin(fract(a) * PI));
    alb *= mix(.80, .45 + .7 * s, mid) * (1. + .5 * (h21(floor(g)) - .5) * mid);
    h += s * .0008 * mid;
    rough = .72;
    through = .15;
    fuzz = 0.;
  } else if (k == 10) { metal = 1.; rough = .32; fuzz = 0.; }
  else if (k == 11) { rough = .06; f0 = .08; fuzz = 0.; }
  else if (k == 12) {    // webbing
    float web = sin(u.y * 3100.) * smoothstep(.0008, .0003, px);
    h += web * .0002;
    alb *= .94 - .06 * web;
    rough = .7;
    fuzz = .1;
  }
#endif
#if SORT != 2
  if (sewn) {
    // the folds of a body that moves: they run slantwise as the shoulders turn against the hips, heap up over the waistband, hang from the
    // shoulder blades, and shoot from the armpits; heavy cloth folds less and broader
    float big = k == 4 ? .55 : k == 7 ? .8 : 1., s = 0., room = 0.;  // room: where folds may be at all; between them it is darker
    // round the trunk the flat pattern is torn down the middle of the back; this way across goes round without a jump
    vec2 v = vec2(vSlot == 4 && girth > .1 ? vQ.x * 1.15 + vQ.z * .6 : u.x, vQ.y);
    v += .05 * vec2(swell(v * .9), swell(v.yx * .9 + .4));
    // away from the edge of the sleeve's flat pattern, which reaches past the armpit onto the trunk: region() in build.js
    vec2 o = vec2(abs(vQ.x) - .175, vQ.y - 1.39);
    float seam = vSlot == 4 ? smoothstep(.012, .055, abs(min(min(o.x * .66 - o.y * .75 - .012, o.x * .75 + o.y * .66 + .1), o.x + .06))) : 1.;
    if (vSlot == 4 && girth > .1) {
      float t = clamp(uTwist * 5., -1., 1.), low = smoothstep(1.20, 1.03, vQ.y) * smoothstep(.86, .97, vQ.y), mid_ = smoothstep(.93, 1.05, vQ.y) * smoothstep(1.40, 1.24, vQ.y);
      s += low * (.55 + 1.2 * abs(uBow)) * fold(vec2(v.x * .55 + v.y * .25, v.y * 2.1));
      s += mid_ * max(t, 0.) * fold(vec2(v.x * .55 - v.y * .5, v.y * 1.25 + v.x * 1.15));
      s += mid_ * max(-t, 0.) * fold(vec2(v.x * .55 + v.y * .5 + .3, v.y * 1.25 - v.x * 1.15));
      s += mid_ * .55 * (1. - .6 * abs(t)) * fold(vec2(v.x * 1.7 + .2, v.y * .32));
      // the back: an arm that goes forward draws the cloth tight from its armpit across to the spine, one that goes back pushes it together
      // beside the shoulder blade; and from the neck it always hangs in two or three long soft folds
      float behind = smoothstep(.02, -.03, vQ.z), arm = vQ.x > 0. ? uReach.x : uReach.y, X = abs(vQ.x), high = smoothstep(1.02, 1.12, vQ.y) * smoothstep(1.42, 1.34, vQ.y);
      vec2 b = vec2(X + .03 * swell(v * 1.3 + .7), vQ.y);
      s += behind * high * max(arm, 0.) * 1.5 * smoothstep(.0, .06, X) * fold(vec2(b.x * .45 + b.y * .3, b.y * 1.9 - b.x * .75 + (vQ.x > 0. ? .37 : 0.)));
      s += behind * high * max(-arm, 0.) * 1.6 * smoothstep(.04, .10, X) * fold(vec2(b.x * 2.6 + .11, b.y * .5));
      s += behind * .5 * smoothstep(.90, 1.0, vQ.y) * smoothstep(1.40, 1.22, vQ.y) * fold(vec2(vQ.x * 1.35 + .06 * swell(v.yx * 1.1) + .52, vQ.y * .30 + .2));
      room = smoothstep(.86, .97, vQ.y) * smoothstep(1.43, 1.30, vQ.y);
    } else if (vSlot == 4) s += .75 * fold(vec2(vUv.x * 1.2 + vUv.y * .8, vUv.y * 2.4 - vUv.x * .9)) * smoothstep(.0, .05, hem);
    else if (vSlot == 5) {
      // trousers: a fan from the crotch, rings above the knee and where they meet the shoe
      vec2 c = vec2(abs(vQ.x) - .01, vQ.y - .80);
      float r = length(c), an = atan(c.y, c.x), fan = smoothstep(.26, .05, r) * smoothstep(.0, .04, r);
      s += fan * fold(vec2(an * .38, r * 1.1 + .15 * vQ.z)) + (.55 * smoothstep(.10, .0, abs(vQ.y - .50)) + .8 * smoothstep(.30, .10, vQ.y) + .18) * fold(vec2(vUv.x * .9 + vUv.y * .3, vUv.y * 2.1));
    }
    // and a few that shoot from the armpit towards the breast and the shoulder blade
    if (vSlot == 4) {
      vec2 c = vec2(abs(vQ.x) - .165, vQ.y - 1.285);
      float r = length(c);
      s += .5 * smoothstep(.17, .06, r) * smoothstep(.02, .08, r) * fold(vec2(atan(c.y, -c.x) * .26 + .1 * sign(vQ.z), r * .7));
    }
    s *= smoothstep(.0, .03, hem) * big * seam;
    h += s * .0135;
    ao *= mix(1., .58 + .42 * smoothstep(.0, .55, s), mix(.4, max(room, .4), seam));  // sleeve and trunk meet with the same shade
    alb *= .88 + .15 * min(s, 1.);
  }
  if (sewn) {
    // hems: folded over, held by a double line of stitches; at the neck of a T-shirt a ribbed band
    float neck = vSlot == 4 && k != 3 ? step(1.36, vQ.y) : 0., wide = mix(k == 4 ? .026 : .021, .017, neck);
    h += .0007 * smoothstep(wide + .0012, wide - .0004, hem);
    float two = k == 4 || k == 3 ? .0016 : .0045, y = min(abs(hem - wide + .0035), abs(hem - wide + .0035 + two));
    float line = smoothstep(.0010 + px * .5, .0003, y) * mix(.75, pulse(u.x / .0034, 0., .66, px / .0034), mid) * smoothstep(.006, .0015, px) * (1. - neck);
    h -= .0005 * smoothstep(.0022, .0, y) * mid * (1. - neck);
    vec3 thread = k == 4 ? vec3(.42, .22, .07) : alb * 1.25 + .02;
    alb = mix(alb, thread, line * (k == 4 ? .9 : .5));
    h += neck * smoothstep(wide, wide - .002, hem) * sin(angle * .155 * 2600.) * .0003 * smoothstep(.0007, .00022, max(px, turns));
    alb = mix(alb, vAlt * .0 + alb * .93, neck * smoothstep(wide + .001, wide - .001, hem));
    // the seams down the sides
    float side = girth > .1 || girth > .07 ? abs(abs(angle) - 1.5708) * girth : abs(angle + 1.5708) * girth;
    side = girth > .01 ? side : 1.;
    h -= .0007 * smoothstep(.0028, 0., side) * mid;
    if (k == 4) alb = mix(alb, thread, smoothstep(.0009 + px * .5, .0003, abs(side - .0042)) * pulse(u.y / .0036, 0., .66, px / .0036) * smoothstep(.005, .0015, px) * .8);
  }
#endif
#if SORT != 1
  if (shoe && k == 7) {
    // seams of the shoe: a toe cap and a heel patch
    float z = vUv.x - .5, s = min(abs(z - .150 + vUv.y * .35), abs(z + .035 - vUv.y * .55));
    h -= .0009 * smoothstep(.0022, .0, s) * mid;
    alb = mix(alb, vAlt, smoothstep(.001, -.001, z + .035 - vUv.y * .55) * .9);
  }
#endif
  if (back) { alb *= .82; ao *= .7; }
  bool cotton = sewn && k != 7;
  if (cotton) { rough = .97; f0 = .012; }  // threads throw the light every way: no gleam, or it is plastic
  float wet = clamp(uSoaked, 0., 1.) * (k == 5 || k == 8 || k == 10 || k == 11 ? .3 : 1.);
  // soaked cloth is darker, and shines in patches where it lies on the body with water in it; it is heavier below, where the water runs to
  float film = 0.;
#if SORT != 2
  if (wet > .01 && sewn) {
    float lies = smoothstep(-.02, .10, swell(vec2(u.x * .8, vQ.y * .45) + .7) - .42) + (vSlot == 4 ? .8 * smoothstep(1.26, 1.40, vQ.y) : 0.) + .5 * smoothstep(.12, .0, hem);
    film = wet * clamp(lies, 0., 1.) * (.65 + .7 * noise(u * 9., px * 9.) + .5 * noise(u * 41., px * 41.));
    h += wet * (noise(u * 23., px * 23.) * .0004 + noise(u * 3.1 + .2, px * 3.1) * .002);  // water draws it into small puckers
  }
  // whoever is hot sweats through between the shoulder blades, down the spine and under the arms: darker, with an edge that wanders
  if (sewn && vSlot == 4 && k != 7 && uSweat > .02) {
    float edge = .05 * swell(vQ.xy * 2.3 + .3) + .02 * swell(vQ.xy * 7.);
    float spine = (abs(vQ.x) + edge) / mix(.030, .085, smoothstep(1.05, 1.30, vQ.y)), pit = length(vec2(abs(vQ.x) - .165, (vQ.y - 1.27) * .7)) + edge * .6;
    float damp = smoothstep(1.15, .75, spine) * smoothstep(-.01, -.05, vQ.z) * smoothstep(1.44 , 1.36, vQ.y + edge) * smoothstep(1.24 - .28 * uSweat, 1.34 - .26 * uSweat, vQ.y + edge);
    damp = max(damp, smoothstep(.075, .045, pit) * (girth > .1 ? 1. : .8));
    alb *= mix(vec3(1.), vec3(.70, .71, .74), damp * smoothstep(0., .7, uSweat) * (1. - wet));
  }
#endif
  alb = mix(alb, alb * alb * .55 + alb * .24, wet * (.5 + .5 * film));
  rough = mix(rough, mix(.62, .33, film), wet);
  if (uMud > .01) rough = mix(rough, .4, muddy(vQ, alb));
  f0 = mix(f0, .065, film);
  vec3 M = press(N, back ? -h : h);
  M = normalize(M + V * max(.03 - dot(M, V), 0.));
  float n0 = dot(N, uSun);
  gVis = own(vE, N, .005);
  gWet = 0.;
  gLoc = .16;
  gGlow = .25;
  vec3 c = lit(alb, M, vP, rough, metal, f0, ao);
  c += lamplight(alb, M, V, vP, rough, f0, ao, .25, .75);
  // threads stand up from the cloth and catch the light at its edge; thin cloth glows with the sun behind it
  float nv = max(dot(M, V), 0.);
  // by the form of the body more than by its folds: a bright line along each of them is satin
  float rim = cotton ? .55 * pow(1. - mix(max(dot(N, V), 0.), nv, .3), 3.5) : pow(1. - nv, 3.5);
  c += fuzz * (1. - wet) * (1. - torn) * rim * mix(sqrt(alb), alb, cotton ? .6 : 0.) * (mix(uGndCol, uSkyCol, N.y * .5 + .5) * .35 * ao + uSunCol * gVis * .10 * max(n0 + .4, 0.));
  if (through > 0. && n0 < 0. && uSunCol.r > 1e-4) c += alb * uSunCol * -n0 * through * shadow(vP + uSun * .05, uSun) * cloudSh(vP.xz) * mix(.5, 1., own(vE + uSun * .05, uSun, .02));
  // inside a sleeve or a hem that stands open the day comes through the cloth, in its own colour: no dark hole
  // the turned-in edge is a sheet of its own (no girth) that shows its front: its two inner rings are the ones that lie in the shade
  float within = back ? 1. : sewn && girth < .01 ? smoothstep(.62, .48, vI.x) : 0.;
  c += within * alb * mix(vec3(1.), sqrt(alb), .5) * (uSkyCol * .8 + uSunCol * .10 * max(uSun.y, 0.)) * (.4 + through);
  c += key(alb, M, V) * ao;
  gl_FragColor = vec4(c, 1.);
}
`;

export const HAIR_FS = `
${COMMON}
${START}
${LAMPS}
uniform float uSoaked;
void main() {
  // u across a lock, -1 to 1, v from root to tip; in extra: 0 the close cap (there u and v are metres), 1 a lock, 2 lashes
  vec3 N = normalize(vN), V = -vE;
  float d = length(V), px = d * .0008;
  V /= d;
  float kind = vI.z, id = kind < .5 ? 0. : floor(vI.y * 4000. + .5), v = vUv.y, a = 1., one = .5, deep = 0.;
  // a lock may be wound either way round, but what its normal says is right: outwards. Only what is seen from within is turned over
  if (dot(N, V) < -.35) N = -N;
  if (kind > 1.5) {
    float u = vUv.x * .0075 + id * .0131;
    a = mix(max(smoothstep(.0, .12, .55 - abs(fract(u * 1400.) - .5) * 1.15 - v * .42), smoothstep(.2, .1, v)), .85 - .75 * v, smoothstep(.0002, .0007, px));
  } else if (kind > .5) {
    // a lock is a bundle of some twenty strands side by side; each ends where it likes, the outer ones sooner, and they close up to points
    float x = vUv.x + (noise(vec2(id * .137, v * .11), 0.) * .5) * v, s = (x * .5 + .5) * 21. + id * 7., c = floor(s), f = abs(fract(s) - .5) * 2.;
    float r = h11(c + id * 3.1), clump = noise(vec2(x * .035 + id * .21, v * .02), 0.) * 1.6;
    float hangs = smoothstep(1.57, 1.50, vQ.y);  // long hair is cut to one length, short hair is thinned out
    float len = (mix(.62, .90, hangs) + mix(.42, .16, hangs) * r + mix(.25, .12, hangs) * clump) * (1. - mix(.42, .10, hangs) * x * x), end = smoothstep(len, len - mix(.45, .16, hangs), v), w = px * 21. / .012;
    float sharp = 1. - smoothstep(.35, 1.1, w);
    a = mix(clamp(end * (1.15 - .75 * x * x), 0., 1.), smoothstep(-.25, .25, end * 1.25 - f) * step(.001, end), sharp);
    a *= smoothstep(1.02, .80, abs(vUv.x));
    a *= mix(1., smoothstep(-.1, .45, abs(dot(N, V)) + r * .45 - v * .3), .8);  // against the sky the outermost hairs stand one by one
    a *= smoothstep(.02, .30, v + (r - .5) * .16 * sharp - .04 * x * x);  // it grows out of the hair below: a blunt root would lie there like a tile
    one = mix(.5 + clump * .5, r, sharp);
    deep = (f * .45) * sharp;
  } else {
    vec2 u = vUv;
    float s = u.x * 1650. + noise(u * 2.7, 0.) * 5., c = floor(s), sharp = 1. - smoothstep(.35, 1.1, px * 1650.);
    float lump = noise(vec2(u.x * 5., u.y * .6), px * 5.);
    one = clamp(.5 + lump * 1.1 + (h11(mod(c, 997.)) - .5) * .7 * sharp, 0., 1.);
    deep = abs(fract(s) - .5) * .8 * sharp;
    float nape = smoothstep(-.03, -.07, vQ.z);  // there it is cut shorter and shorter, and the skin shows through
    a = smoothstep(.0, .35, one * .42 + .2 * noise(u * vec2(9., 2.1), px * 9.)
      + (1. - nape) * (.55 * noise(u * vec2(64., 5.), px * 64.) - .12) + (vI.y - mix(.0068, .0095, nape)) * mix(48., 30., nape));  // the hairline is no edge: it thins out over a finger's breadth
  }
  float dither = fract(ign() + .5);
  if (a < .04 + .92 * dither) discard;
  float strand = one - .5;
  vec3 T = normalize(vT + N * strand * .10 + 1e-5);
  // black hair is a very dark brown, and a little lighter and redder where the sun has been at its tips
  vec3 alb = vCol * 2.0 * (1. + .8 * strand) * (1. - deep) * mix(vec3(.75), vec3(1.30, 1.12, 1.), smoothstep(0., 1., kind > .5 ? v : .3));
  alb = mix(alb, alb * .45, uSoaked);
  muddy(vQ + strand * .01, alb);
  float ao = clamp(vI.x, 0., 1.) * (1. - deep * .8) * (.8 + .4 * one), sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, N) * cloudSh(vP.xz) : 0.;
  // measured a finger's breadth out: a lock throws no hard shade on the one it lies on, only the head, a hat or a hand does
  float self = own(vE + N * .010 + uSun * .008, N, .016);
  gVis = 0.;
  gWet = 0.;
  gLoc = .16;
  gGlow = .25;
  vec3 c = lit(alb, N, vP, 1., 0., .0, ao);
  c += alb * uSkyCol * ao * .55;  // light gets in between hairs from all sides: in the shade it is dark, not a hole
  c += lamplight(alb * 1.5, normalize(N + T * strand), V, vP, mix(.42, .28, uSoaked), .05, ao * (.4 + .9 * one), .2, .55);
  // two gleams, one off the strands and one that has been through them, both square to the way they run
  vec3 H = normalize(V + uSun), T1 = normalize(T + N * (-.10 + .26 * strand)), T2 = normalize(T + N * (.15 + .26 * strand));
  float t1 = dot(T1, H), t2 = dot(T2, H), nl = dot(N, uSun), tl = dot(T, uSun);
  float g1 = pow(max(1. - t1 * t1, 0.), mix(70., 110., uSoaked)), g2 = pow(max(1. - t2 * t2, 0.), 14.);
  float front = clamp(nl * 1.3 + .25, 0., 1.);
  c += uSunCol * sh * self * (alb * sqrt(max(1. - tl * tl, 0.)) * clamp(nl * .75 + .25, 0., 1.) + front * (1. - deep) * (g1 * (.035 + .06 * uSoaked) + g2 * .16 * sqrt(alb)));
  // the sky leaves a soft band across the strands where they run square to the way to it, most of its blue lost
  vec3 U = normalize(vec3(0., 1., 0.) + V), sky = mix(vec3(dot(uSkyCol, vec3(.3, .6, .1))), uSkyCol, .45);
  float tu = dot(T1, U);
  c += sky * pow(max(1. - tu * tu, 0.), 7.) * smoothstep(-.1, .7, N.y) * ao * (1. - deep) * (.095 + .03 * uSoaked) * (.12 + 1.8 * one * one);
  // dry hair is not smooth: some of the light is thrown back by its scales, a dull grey-brown, more towards the outline, which it makes soft
  float edge = pow(1. - abs(dot(N, V)), 3.), dull = (.42 + 1.0 * one * one) * (1. - .8 * deep) * (1. - .8 * uSoaked);
  c += vec3(.030, .024, .019) * dull * (sky * ao * (1.5 + 1.3 * N.y) + uSunCol * sh * self * front * .8);
  c += (sky * ao * .17 + uSunCol * sh * mix(.3, 1., self) * .035) * vec3(1., .88, .76) * edge * dull;
  // light from behind sets the rim on fire
  c += (alb * 1.6 + .006) * uSunCol * sh * pow(max(dot(-V, uSun), 0.), 5.) * mix(.15, 1., self) * (1. - deep);
  c += key(alb, N, V) * ao;
  gl_FragColor = vec4(c, 1.);
}
`;
