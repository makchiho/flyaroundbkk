// Trees. Three weights of the same models (js/grow.js), and pictures of them from sixteen sides and from above for everything further out. All share
// one light model. Where one hands over to the next, the next is there first, twig by twig, and then the first goes, twig by twig: at no time are
// there dots or holes.
// The blue code of a leaf texel: 0 to .2 wood, .25 to .6 leaf, .65 to 1 petal, dark to light.
import { slotOf } from '../species.js';
import { WIND_GLSL } from './wind.js';
import { CUT_GLSL } from './cut.js';
// how many pictures the sheet of trees has across and down (js/trees.js draws it)
export const SHEET = [16, 36];
// where the pictures of a kind lie: eight sides at two heights, then the one from straight above; column, row, how many across and down, and the
// first of its three rows of views. Below 32 kinds two rows of views from above, below those number 32 with its own beside it. TREE_VS says
// the same once more: tools/test/pictures.mjs compares the two
export const placesOf = (slot) => [
  slot > 31 ? [0, 34, 8, 2, 0] : [(slot % 2) * 8, (slot >> 1) * 2, 8, 2, 0],
  slot > 31 ? [8, 34, 1, 1, 2] : [slot % 16, 32 + (slot >> 4), 1, 1, 2],
];
const WIND = `
uniform float uRain, uTime;
uniform sampler2D tNoise;
${WIND_GLSL}
// how far the wind pushes a tree of height h at height y; gusts run through a wood as they do through grass
vec3 sway(vec3 o, float y, float h, float s) {
  vec2 w = windAt(o.xz);
  float v = length(w), t = uTime, k = pow(clamp(y / h, 0., 1.2), 1.6) * h * .013 * max(.45 * (v - .72), .12 + .25 * min(v, 1.2));
  w /= max(v, .01);
  float a = .62 + .55 * sin(t * 1.25 + s * 40. + o.x * .05) + .28 * sin(t * 2.7 + s * 90.), b = .4 * sin(t * 1.7 + s * 70.);
  return vec3(w.x * a - w.y * b, 0., w.y * a + w.x * b) * k;
}`;
// Palms by the sea lean out over the sand. js/land/woods.js marks them with the faintest lamplight there is (1 of 7) and picks a seed whose
// turn points to the water and whose tens say how far they lean
const LEAN = `
vec3 lean(float kind, float lamp, float s, float y, float h) {
  if (kind != ${slotOf.beachpalm}. || abs(lamp - .1429) > .01) return vec3(0.);
  // low over the sand first, then up towards the light: the crown stands upright on the end
  float q = clamp(y / h, 0., 1.), a = floor(s * 10.) * .062;
  return vec3(cos(s * 62.8318), -.4 * a, -sin(s * 62.8318)) * a * h * q * (1.95 - .95 * q);
}`;
const FADE = `
uniform vec3 uNear;  // how far each weight of the models reaches; pictures beyond
uniform vec3 uEye;
float comes(float reach, float d) { return smoothstep(reach * .76, reach * .88, d); }
float goes(float reach, float d) { return smoothstep(reach * .88, reach, d); }`;

// light on leaves: L = how much light gets through to here (average in w, direction in xyz), worked out when the tree was grown
const LEAF = `
uniform vec3 uLa[33], uLb[33], uFa[33], uFb[33], uBk[33];
flat varying float vRoot;  // height of the ground the tree stands on
uniform float uBloom[33], uFoot;  // uFoot: metres to a pixel, one metre away
// Bunches of leaves shading one another, about two pixels wide: what keeps a crown crisp at any distance. About -2 to 2.
// It is fixed to the world; as the eye comes closer one size hands over to the next finer one.
float grain(vec2 p, float far) {
  float l = log2(max(far * uFoot * 1.35, .045) / .045), i = floor(l), f = l - i, T = 64. * .045 * exp2(i);
  float x = textureLod(tNoise, p / T + i * .37, 1.8).a - .5, y = textureLod(tNoise, p / (T * 2.) + i * .37 + .37, 1.8).a - .5;
  return mix(x, y, f) / (.125 * sqrt(1. - 1.6 * f * (1. - f)));
}
vec2 flank(vec3 P, vec3 N) {
  vec3 a = abs(N);
  return a.y > max(a.x, a.z) ? P.xz : a.x > a.z ? P.zy : P.xy;
}
#ifdef WIN
// for Windows (see WIN in common.js): one look into the finest shadow map that covers the place, for the light that comes through leaves
float shade1(vec3 P) {
  P += gShift;
  vec3 a = (uSM0 * vec4(P + uSun * uTx.x * .9, 1.)).xyz, b = (uSM1 * vec4(P + uSun * uTx.y * .9, 1.)).xyz, c = (uSM2 * vec4(P + uSun * uTx.z * .9, 1.)).xyz;
  float x = textureLod(tS0, a - vec3(0., 0., uBias.x), 0.), y = textureLod(tS1, b - vec3(0., 0., uBias.y), 0.), z = textureLod(tS2, c - vec3(0., 0., uBias.z), 0.);
  return max(abs(a.x - .5), abs(a.y - .5)) < .485 && a.z < 1. ? x : max(abs(b.x - .5), abs(b.y - .5)) < .485 && b.z < 1. ? y : max(abs(c.x - .5), abs(c.y - .5)) < .49 && c.z < 1. ? z : 1.;
}
#else
#define shade1(P) shadow(P, uSun)
#endif
vec3 foliage(vec3 P, vec3 N, vec4 L, float code, float tone, float dry, int sl, float s, float lamp, float bark, float fine, float gn) {
  vec3 V = normalize(uCam - P);
  float q = fract(s * 7.7), t = clamp((code - .25) / .35, 0., 1.), petal = smoothstep(.61, .67, code), wood = max(bark, smoothstep(.235, .19, code));
  if (fract(s * 41.3) > uBloom[sl]) {
    t = mix(t, clamp((code - .65) / .35, 0., 1.) * .8, petal);
    petal = 0.;
  }
  vec4 n = ns(P.xz * .037 + P.y * .021), m = .5 * (ns(P.xy * .47 + P.z * vec2(.19, .08)) + ns(P.zy * .43 - P.x * vec2(.23, .11)));
  float far = length(uCam - P);
  float gr = (m.r - .5) * 1.1 * mix(.25, 1., smoothstep(5., 26., far)) * (1. - smoothstep(90., 420., far)) * (1. - wood);
  gn *= mix(.25, 1., smoothstep(4., 24., far)) * mix(1., .45, smoothstep(300., 2600., far)) * (1. - wood);
  t = clamp((t - .5) * 1.35 + .5 + gr * .9 + gn * .13, 0., 1.);
  vec3 a = mix(uLa[sl], uLb[sl], clamp(t * .72 + (tone - .5) * .5 + (n.g - .5) * .5, 0., 1.1));
  a *= mix(vec3(.88, .95, .92), vec3(1.26, 1.13, 1.06), q);
  // some are in new leaf, yellow-green, most of all on top; some are old and tired
  float age = fract(s * 23.9);
  a *= mix(vec3(1.), vec3(1.62, 1.30, .72), smoothstep(.70, .95, age) * (.45 + .55 * t));
  a *= mix(vec3(1.), vec3(1.38, .97, .82), smoothstep(.22, .04, age));
  a = mix(a, (sl == ${slotOf.sugar} ? vec3(.105, .088, .064) : vec3(.19, .125, .05)) * (.6 + .7 * t), dry);  // old fans of a sugar palm are grey
  vec3 pc = mix(uFa[sl], uFb[sl], clamp((code - .65) / .35 * .85 + (tone - .5) * .4 + .05, 0., 1.));
  pc = mix(pc, dot(pc, vec3(.3, .5, .2)) * vec3(1.15, .95, .9), .4 * uNight) * mix(1., .6, uNight);  // colours sink after dark
  a = mix(a, pc, petal);
  vec3 thr = mix(a * mix(vec3(1.50, 1.28, .40), vec3(.5, .42, .28), dry * (sl == ${slotOf.sugar} ? 1. : .7)), pc * .75, petal);  // colour of light that has come through a leaf
  // at arm's length the bark has its own picture; farther off, streaks and patches keep a trunk from being one flat tone
  vec4 st = ns(vec2((P.x + P.z) * .9 + s * 9., P.y * .11)), pa = ns(vec2((P.x - P.z) * .21, P.y * .23 + s * 5.));
  a = mix(a, uBk[sl] * mix(clamp(.35 + st.r * .85 + pa.g * .45, .45, 1.35), 1., fine), wood);
  // in the cloud on the high mountains moss covers the trunks, thickest at the foot, on the upper side of limbs and in broken cushions
  float cool = smoothstep(1200., 2200., vRoot) * wood;
  float moss = cool * smoothstep(.44, .60, pa.r * .35 + m.g * .40 + .16 * N.y + .16 * cool + .12 * smoothstep(3., 0., P.y - vRoot));
  a = mix(a, mix(vec3(.030, .046, .010), vec3(.105, .135, .026), clamp(st.g * .5 + m.a * .7 - .1, 0., 1.)) * mix(1., 1.35, fine), moss);
  float wet = uWet * mix(1., .75, wood);
  a *= mix(1., mix(.82, .52, wood), wet);  // bark drinks the rain, a leaf only shines
  thr *= mix(1., .92, wet);
  float sv = clamp(L.w + dot(L.xyz, uSun), 0., 1.);
  sv = sv * sv * (3. - 2. * sv);
  float ao = clamp(L.w * .9 + .42 * L.y, .05, 1.);
  ao *= mix(.42, 1., clamp(t * 1.25 + wood + petal, 0., 1.)) * mix(.7, 1., clamp((P.y - vRoot) / 2.5, 0., 1.)) * clamp(1. + gn * .17, .5, 1.4);
  gVis = mix(sv, 1., fine * .35) * clamp(1. + gr * 1.3 + gn * .30, .25, 1.7);
  N = normalize(N + V * max(0., .3 - dot(N, V)) * (1. - wood));
  float rough = mix(mix(.72, .50, fine), mix(.58, .36, fine), wet);
  rough = mix(rough, .9 - .35 * wet, wood);
  vec3 c = lit(a, N, P, rough, 0., mix(mix(.016, .045, max(fine * fine, wet)), .03, wood), ao);  // leaves in the distance: no sheen in one piece
  float back = max(dot(-N, uSun), 0.), fw = max(dot(-V, uSun), 0.);
  fw *= fw;
  float k = (back * .55 + fw * fw * .85) * mix(.25, 1., smoothstep(.35, .9, sv));  // on the sunny rim, not all through the crown
  if (k > .02 || wood > .9) {
    float open_ = shade1(P);
    // a trunk in the shade of other crowns sees little of the sky either: as light as in the open, it looked like a post set before the wood
    c *= mix(1., mix(.58, 1., open_), wood * (1. - fine));
    c += thr * uSunCol * gVis * open_ * cloudSh(P.xz) * k * (1. - wood);
  }
  // the sky behind a leaf shines through it too: a crown is brighter from below than its shade alone would have it
  c += thr * (uSkyCol + uSunCol * .10 * max(uSun.y, 0.)) * (1. - wood) * (.20 + .55 * clamp(.5 - .6 * N.y, 0., 1.)) * mix(ao, 1., .35);
  // inside and under a crown the light has bounced from leaf to leaf: green, and never quite dark
  c += (a + thr * .5 * (1. - wood)) * (uSunCol * max(uSun.y, 0.) + uSkyCol) * mix(vec3(.80, 1., .50) * .062, vec3(1., .94, .74) * mix(.10, .15, fine), wood) * (1.15 - ao);
  // street lamps: warm light from below, strongest around the lantern height and gone some six metres over it
  float y = P.y - vRoot;
  float lp = uNight * lamp * exp(-abs(y - 4.5) / (y > 4.5 ? 2.4 : 4.2)) * (.55 - .45 * N.y) * (.35 + .9 * n.r) * (.5 + .7 * t + .4 * wood);
  c += (a * mix(1., .5, petal) + thr * .5 * (1. - wood) * (1. - petal * .6)) * vec3(1.45, .86, .40) * lp * 1.5;
  // windows and the glow of the city reach every tree a little
  float up = .5 + .5 * N.y;
  c += (a * mix(1., .55, petal) + thr * .35 * (1. - wood) * (1. - petal)) * uNight * mix(vec3(1., .70, .52), vec3(.98, .80, .92), up) * (.052 + .066 * up) * (.55 + .45 * n.r) * (.35 + .65 * t) * mix(.35, 1., ao);
  gVis = 1.;
  return c;
}`;

// ---- geometry ----
export const NEAR_VS = `
attribute vec4 aN, aL, aK;  // aN.w: which twigs come and go first
attribute vec2 aU;
attribute vec4 iA, iB;
uniform vec3 uSize[33];
uniform vec3 uCam;
uniform float uSlot, uLod;  // uLod: 0 at arm's length, 1 near, 2 middling
${WIND}
${LEAN}
${FADE}
varying vec3 vP, vN, vC;  // vC: from the eye; far from the middle of the scene vP is too coarse for slopes
varying vec4 vL;
varying vec3 vK;
varying vec2 vU;
flat varying vec4 vI;
flat varying float vOpen, vRoot;
flat varying vec2 vStem;
void main() {
  vRoot = iB.w;
  vStem = iA.xy;
  float q = cos(iA.w), r = sin(iA.w), k = iA.z / uSize[int(uSlot)].y, w = iB.z, s = iB.x;
  vec3 o = vec3(iA.x, iB.w, iA.y);  // iB.w: height of the ground
  float d = length(o + vec3(0., iA.z * .5, 0.) - uEye), cr = uSize[int(uSlot)].x * k * w;
  // when the eye is inside a crown, the leaves around it give way so that one can see out
  vec3 e = (uEye - o - vec3(0., iA.z * .58, 0.)) / vec3(cr, iA.z * .5, cr);
  // (not the ferns on the limbs, js/tree/broadleaf.js: they hide nothing)
  vOpen = .35 + (aK.z > .02 && aK.z < .08 ? 0. : 1.6 * cr * smoothstep(1.05, .6, length(e)));
  mat3 R = mat3(q, 0., -r, 0., 1., 0., r, 0., q);
  // on a wall, a roof or a trunk made by hand (js/trees.js turns such a tree twenty times more) there is nothing for roots to run over
  float up = step(100., iA.w), stem = .03 * uSize[int(uSlot)].y, low = 1. - smoothstep(.9, 1.5, position.y), out0 = length(position.xz);
  vec3 at0 = position;
  if (up > .5 && aK.z > .08) at0.xz *= mix(1., min(1., stem / max(out0, 1e-3)), low * step(out0, stem * 4.));
  vec3 p = R * (at0 * vec3(k * w, k, k * w));
  // on a slope the ground falls away under the foot: what is below the soil goes down four times as far
  if (up < .5 && position.y < 0. && aK.z > .08) p.y *= 4.;
  vN = R * (aN.xyz * vec3(1. / w, 1., 1. / w));
  vL = vec4(R * (aL.xyz * 2. - 1.), aL.w);
  float A = clamp(.55 + .45 * (length(uWind.xy) - 1.2), .4, 2.4);
  p += sway(o, p.y, iA.z, s) + lean(uSlot, iB.y, s, p.y, iA.z);
  p += (sin(uTime * vec3(3.1, 2.3, 2.7) + p.yzx * 1.7 + s * 50.) + .6 * sin(uTime * vec3(6.3, 5.1, 7.1) + p.zxy * 3.1)) * .022 * A * aK.y;
  vP = p + o;
  vC = o - uCam + p;
  bool wood = aK.z > .08;
  vU = wood ? aU * vec2(16., 256.) : aU;
  vK = vec3(aK.x, aK.w, wood ? floor(aK.z * 255. / 20. + .5) - 1. : 0.);  // tone, dry, 0 leaf or 1 + sort of bark
  vI = vec4(s, iB.y, iA.z, up * k);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef SHADE
  float in_ = 1.;
#else
  float in_ = uLod < .5 ? 1. : comes(uLod < 1.5 ? uNear.x : uNear.y, d);
#endif
  float out_ = goes(uLod < .5 ? uNear.x : uLod < 1.5 ? uNear.y : uNear.z, d);
  if ((in_ < 1. && aN.w >= in_) || (out_ > 0. && aN.w < out_) || out_ >= 1.) gl_Position = vec4(2., 2., 2., 1.);
}
`;
export const NEAR_FS = `
precision highp sampler2DArray;
${LEAF}
uniform sampler2D tLeaf;
uniform sampler2DArray tBark;  // red, green: slope of the bark; blue: how light it is
uniform float uSlot, uLod;
uniform vec3 uSize[33];
varying vec3 vP, vN, vC;
varying vec4 vL;
varying vec3 vK;
varying vec2 vU;
flat varying vec4 vI;
flat varying float vOpen;
flat varying vec2 vStem;
// where the leaves give way to the eye, a limb that hangs down into the view would stay behind bare, with a blunt end
bool bareLimb(float far, float g) {
  float low = 1. - smoothstep(.2, 1.4, vP.y - uCam.y), off = smoothstep(1., 1.8, distance(vP.xz, vStem));
  return g < low * off * (1. - smoothstep(vOpen * .9, vOpen * 1.2, far));
}
void main() {
  bool leaf = vK.z < .5;
  float g = ign(), far = length(vC), gn = 0., code = .1, tone = .5, dry = 0.;
  if (veiled(vP) || !leaf && uWide > 0. && bareLimb(far, g)) discard;
  // the roots of a tree that stands high up, and what has fallen between them
  if (vI.w > 0. && vP.y - vRoot < vI.w * (leaf ? .3 : 1.2) && distance(vP.xz, vStem) > vI.w * uSize[int(uSlot)].y * (leaf ? 0. : .04)) discard;
  vec3 N = normalize(vN), V = -vC / far, px = dFdx(vC), py = dFdy(vC), a = vec3(1.);
  // no lookup inside a branch: the compiler of Windows would lay out both sides
  vec2 ux = dFdx(vU), uy = dFdy(vU);
  vec4 t = texture2D(tLeaf, vU, -1.), w = ns(vP.xz * .43 + vP.y * vec2(.31, .37));
  vec3 b = texture(tBark, vec3(vU, max(vK.z - 1., 0.))).rgb;
  // which way across and along the card or the limb lie in the world
  float dt = ux.x * uy.y - ux.y * uy.x;
  vec3 T = normalize((px * uy.y - py * ux.y) * sign(dt) + 1e-6), B = normalize((py * ux.x - px * uy.x) * sign(dt) + 1e-6);
  if (leaf) {
    float lod = max(0., .5 * log2(max(dot(ux, ux) * 4., dot(uy, uy)) * 2048. * 2048.)), sm = smoothstep(1., 4., lod);
    // leaves smaller than a pixel: bunches about two pixels wide take their place, or a spray would become one large leaf
    gn = grain(flank(vP, N), far) * smoothstep(1.5, 3.5, lod);
    if (t.a * (1. + lod * .10) < .42 + gn * .17 + (g - .5) * .25 * sm) discard;
    if (far < vOpen * (.7 + .3 * w.g)) discard;
    vec3 F = normalize(cross(px, py));
    float face = dot(F, V);
    if (face < 0.) F = -F;
    // a spray seen from its edge would be a streak
    if (abs(face) < .19 + .17 * w.r) discard;
    vec2 m = t.rg * 2. - 1.;
    // further off it is no flat piece of its own any more: it takes the light as the side of the crown it belongs to, where the sky is open
    if (uLod > .5) N = normalize(N * .45 + normalize(vL.xyz + vec3(0., .02, 0.)));
    // the spray as a whole faces the way its part of the crown does; single leaves tilt around that
    N = normalize(N + F * (uLod > .5 ? .16 : .3) + (T * m.x - B * m.y) * (uLod > .5 ? .65 : .9) / (1. + lod * .2) + (w.rgb - .5) * .8 * sm);
    code = t.b;
    tone = clamp(vK.x + (w.a - .5) * .5, 0., 1.);
    dry = vK.y;
  } else {
    if (dot(N, V) < 0.) N = -N;
    vec2 m = b.rg * 2. - 1.;
    float deep = 1. - smoothstep(12., 60., far) * .7;
    N = normalize(N + (T * m.x - B * m.y) * 1.25 * deep);
    a = vec3(b.b * 2.) * mix(vec3(1.), vec3(1.12, 1., .86), b.b);
    // green and dark where rain runs down and the ground keeps it damp
    float low = 1. - smoothstep(.2, 3.5, vP.y - vRoot + w.g * 2. - 1.), damp = smoothstep(.56, .8, w.b + .12 * low + (b.b - .45) * .5);
    a = mix(a, a * vec3(.70, .90, .52), damp * (.3 + .3 * low));
    a *= mix(1., .66, low * low);
    // splashed with the soil it stands in
    a = mix(a, vec3(1.25, .98, .70) * (.5 + w.r), .6 * smoothstep(.30, .02, vP.y - vRoot + (w.b - .5) * .25));
    // litter heaps up against the foot and keeps the light out: no hard line where bark meets the ground
    a *= mix(.42, 1., smoothstep(-.02, .24, vP.y - vRoot + (b.b - .5) * .35 + (w.g - .5) * .2));
  }
  float past = dot(vec3(vStem.x, vRoot + vI.z * .5, vStem.y) - vP, uSun);  // to its own card in the sun's picture, as in TREE_FS
  gShift = uLod < 1.5 ? uSun * .12 : uSun * (leaf ? uSize[int(uSlot)].x * vI.z / uSize[int(uSlot)].y * .8 : max(past + .6, .3));
  gl_FragColor = vec4(foliage(vP, N, vL, code, tone, dry, int(uSlot), vI.x, vI.y, leaf ? 0. : 1., 1. - .5 * uLod, gn) * a, 1.);
}
`;
export const NEAR_SH = `
uniform sampler2D tLeaf;
varying vec3 vK;
varying vec2 vU;
void main() {
  if (vK.z < .5 && texture2D(tLeaf, vU).a < .42) discard;
  gl_FragColor = vec4(1.);
}
`;

// ---- pictures of the models: eight sides at two heights, light and colour kept apart ----
export const SHOT_VS = `
in vec3 position;
in vec4 aN, aL, aK;
in vec2 aU;
uniform vec3 uX, uY, uZ;  // the picture's right, up and toward the eye
uniform vec4 uBox;        // half width, half height, middle height, depth
out vec2 vU;
out vec3 vN;
out vec4 vL;
out vec3 vK;
void main() {
  vec3 p = position - vec3(0., uBox.z, 0.);
  gl_Position = vec4(dot(p, uX) / uBox.x, dot(p, uY) / uBox.y, -dot(p, uZ) / uBox.w, 1.);
  vec3 l = aL.xyz * 2. - 1.;
  vN = vec3(dot(aN.xyz, uX), dot(aN.xyz, uY), dot(aN.xyz, uZ));
  vL = vec4(dot(l, uX), dot(l, uY), dot(l, uZ), aL.w);
  vU = aU;
  vK = vec3(aK.x, aK.w, aK.z * 255.);
}
`;
export const SHOT_FS = `precision highp float;
uniform sampler2D tLeaf;
in vec2 vU;
in vec3 vN;
in vec4 vL;
in vec3 vK;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;
void main() {
  vec3 N = normalize(vN);
  float code = .1;
  if (vK.z < 20.) {
    vec4 t = texture(tLeaf, vU);
    if (t.a < .36) discard;
    code = t.b;
    // the leaf's own shade of green, before a tree's own colour is known
    if (code > .24) {
      float base = code < .62 ? .25 : .65, w = code < .62 ? .33 : .34;
      code = base + clamp(code - base + (vK.x - .5) * .2 * w, 0., w);
      code = mix(code, .26, vK.y * .5);
    }
    N = normalize(N + vec3(t.rg * 2. - 1., 0.) * .55);
  }
  if (N.z < 0.) N.z = -N.z * .3;
  N = normalize(N);
  oA = vec4(N.xy * .5 + .5, code, 1.);
  oB = vec4(vL.xyz * .5 + .5, vL.w);
}
`;
// four samples into one, colours weighted by cover
export const SHRINK_FS = `precision highp float;
uniform sampler2D tA, tB;
uniform vec4 uAt;    // where this kind's pictures sit in the target, and where they come from, in target pixels
uniform float uK;    // source texels per target pixel
uniform float uWhich;
out vec4 o;
void main() {
  int k = int(uK);
  vec4 s = vec4(0.);
  float a = 0.;
  int e = uWhich > .5 ? 2 : 0;
  for (int y = -e; y < k + e; y++)
    for (int x = -e; x < k + e; x++) {
      ivec2 p = clamp(ivec2(floor(gl_FragCoord.xy - uAt.xy) + uAt.zw) * k + ivec2(x, y), ivec2(0), textureSize(tA, 0) - 1);
      vec4 A = texelFetch(tA, p, 0);
      s += (uWhich > .5 ? texelFetch(tB, p, 0) : A) * A.a;
      a += A.a;
    }
  if (uWhich > .5)
    o = a > 0. ? s / a : vec4(.5, .5, .5, .5);
  else
    o = vec4(s.rgb, a) / float(k * k);
}
`;
export const TREE_VS = `
attribute vec4 aT;
attribute float aY;  // height of the ground, 0 where a group has none
uniform vec3 uCell;
uniform float uFar, uCount;  // all trees stand out to uFar; beyond, only the larger ones, fewer and fewer
uniform vec3 uFace;
uniform vec2 uTreePx;
uniform vec3 uSize[33];  // of each model: crown radius, height, nothing
uniform float uPic[33];  // whose pictures each kind shows: its own, or those of one like it until they are taken; -1: none yet
uniform float uDig;  // 1: it goes down and up with the ground a road or a railway is cut into
${CUT_GLSL}
${WIND}
${LEAN}
${FADE}
varying vec2 vU, vC;     // place on the card: -1 to 1, and in metres
varying vec3 vP;
varying vec3 vX, vY, vZ;
flat varying vec4 vI;   // seed, lamplight, detail level of the picture, hidden share
flat varying vec4 vF;   // picture a and picture b: column and row on the sheet
flat varying vec4 vG;   // share of picture b, how a view from above is turned (cos, sin), crown radius
flat varying float vS;  // kind; behind the point how thick the stem is, in crown radii, where the roots are left away
flat varying float vRoot;
void main() {
  float th = mod(aT.z, 256.), sl = mod(floor(aT.z / 256.), 32.), lamp = floor(aT.z / 8192.) / 7.;
  if (sl == ${slotOf.oilpalm}. && abs(lamp - .1429) < .01) sl = 32.;  // a tree fern: pack() in js/species.js
  float wd = .6 + .1 * mod(aT.w, 8.), s = floor(aT.w / 8.) / 8192.;
  float pic = uPic[int(sl)];
  vec3 z3 = uSize[int(max(pic, 0.))];
  vec3 o = vec3(uCell.x + aT.x / 65535. * uCell.z, aY, uCell.y - aT.y / 65535. * uCell.z);
  float up = step(5e4, o.y);  // 100 km too high: plant() in trees.js says so that this one stands high up and has no roots
  o.y -= 1e5 * up;
  if (uDig > .5) {
    vec4 dug = cutAt(o.xz, 0.);
    o.y += dug.x;
    if (dug.y > .9 && dug.x < -1.5) th = 0.;  // it stood where the way itself runs now, or over the mouth of a tunnel
  }
  vRoot = o.y;
  float h = th > 224.5 ? th * .5 - 80. : th / 7., k = h / z3.y;  // heightOf() in js/species.js
  vec3 c = o + vec3(0., h * .5, 0.);
  float ds = length(c - uEye), sun = step(.5, length(uFace));
  // the buffer is sorted with the most visible trees first (stand() in trees.js), so the place in it says who goes
  float share = pow(uFar / max(ds, 1.), 2.2), rank = (float(gl_InstanceID) + .5) / uCount;
  float keep = (1. - smoothstep(share * .88, share, rank)) * smoothstep(uFar * 2.6, uFar * 2.1, ds) * mix(1.3, 1., min(share, 1.));
  vec3 f = mix(normalize(uEye - c), uFace, sun);
  float el = asin(clamp(f.y, -1., 1.)), az = (atan(f.x, f.z) - s * 62.8318) / 6.2831853 * 8. + 16.;
  float a0 = floor(az), row = el > 1.08 ? 2. : step(.42, el), ea = row > 1.5 ? 1.5708 : row > .5 ? .733 : .105;
  vec2 at = vec2(mod(pic, 2.) * 8., floor(pic * .5) * 2. + row), top = vec2(mod(pic, 16.), 32. + floor(pic / 16.));
  if (pic > 31.5) { at = vec2(0., 34. + row); top = vec2(8., 34.); }
  vF = row > 1.5 ? top.xyxy : vec4(at.x + mod(a0, 8.), at.y, at.x + mod(a0 + 1., 8.), at.y);
  vG = vec4(row > 1.5 ? 0. : smoothstep(.40, .60, az - a0), 1., 0., z3.x * k * wd);
  vS = sl + min(.034 * z3.y / (z3.x * wd), .4) * up;
  vec2 hs = vec2(z3.x * k * wd, z3.y * k * .5 * cos(ea) + z3.x * k * wd * sin(ea)) * 1.04 * keep;
  vec3 x = normalize(vec3(f.z, 0., -f.x) + vec3(1e-5, 0., 0.)), y = cross(f, x);
  if (row > 1.5) {
    float yaw = s * 62.8318;
    vec2 e = vec2(cos(yaw), -sin(yaw));
    vG.yz = vec2(dot(x.xz, e), dot(normalize(y.xz), e));
  }
  // Seen from below the picture stands upright: leaning back, the foot of a giant 25 m away lay ten metres behind it and three metres up in the air
  y = normalize(mix(y, vec3(0., 1., 0.), (1. - sun) * smoothstep(.35, .0, el)));
  vec3 p = c + x * position.x * hs.x + y * position.y * hs.y;
  p += (sway(o, max(p.y - vRoot, 0.), h, s) + lean(sl, lamp, s, max(p.y - vRoot, 0.), h)) * keep;
  vX = x;
  vY = y;
  vZ = f;
  vU = position.xy;
  vC = position.xy * hs;
  vP = p;
  float hid = sun > .5 ? 0. : 1. - comes(uNear.z, ds);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  // Every card faces the eye, so two that stand close cut through each other and leave a dead straight edge between their crowns. For the
  // question who stands before whom all of them are upright and parallel: the nearer tree hides the other with the outline of its leaves
  vec2 ahead = -vec2(viewMatrix[0][2], viewMatrix[2][2]);
  float to = dot(c.xz - uEye.xz, ahead), at_ = dot(p.xz - uEye.xz, ahead);
  if (sun < .5 && abs(el) < .8 && to > 2. && at_ > 1.) {
    vec4 q = projectionMatrix * viewMatrix * vec4(uEye + (p - uEye) * (to / at_), 1.);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }
  float px = uTreePx.x * projectionMatrix[1][1] * hs.y / max(gl_Position.w, .01);
  vI = vec4(s, lamp, clamp(log2(uTreePx.y / max(px, .5)) - .6, 0., 4.), hid);
  if (pic < 0. || th < .5 || hid > .999 || keep < .01 || (sun > .5 && ds < uNear.y)) gl_Position = vec4(2., 2., 2., 1.);
}
`;
const PICK = `
uniform sampler2D tShotA, tShotB;
varying vec2 vU;
flat varying vec4 vI, vF, vG;
vec2 turned(vec2 v) { return vec2(vG.y * v.x + vG.z * v.y, vG.y * v.y - vG.z * v.x); }
// g: 0 to 1, chooses between the two sides that are nearest
vec2 shotUv(float g) { return ((g < vG.x ? vF.zw : vF.xy) + turned(vU) * .5 * .985 + .5) / vec2(${SHEET[0]}., ${SHEET[1]}.); }`;
export const TREE_FS = `
${LEAF}
${PICK}
varying vec3 vP;
varying vec2 vC;
varying vec3 vX, vY, vZ;
flat varying float vS;
void main() {
  float far = length(uCam - vP);
  // lumps as large as a bough: they decide which side is shown where, and which part of the picture is there while a model gives way to it
  vec4 lump = textureLod(tNoise, vC * .11 + vI.x * 7.3, 1.);
  float g = clamp((lump.r - .5) * 2.6 + .5, .01, .99);
  if (vI.w > 0. && clamp((lump.g - .5) * 2.6 + .5, .01, .99) < vI.w) discard;
  vec2 u = shotUv(g);
  vec4 A = textureLod(tShotA, u, vI.z);
  float gn = grain(vC + vI.x * 97., far);
  if (fract(vS) > .01 && vP.y - vRoot < vG.w * fract(vS) * 3.4 && abs(vC.x) > vG.w * fract(vS)) discard;
  if (A.a < max(mix(.42, .24, vI.z * .25) - gn * .12, .12)) discard;
  vec4 B = textureLod(tShotB, u, max(0., vI.z - 1.));
  A.rgb /= A.a;
  vec2 n = A.xy * 2. - 1.;
  float nz = sqrt(max(0., 1. - dot(n, n)));
  vec3 l = B.xyz * 2. - 1.;
  // a view from above is turned with its tree; its light has to be turned back
  n = vec2(vG.y * n.x - vG.z * n.y, vG.z * n.x + vG.y * n.y);
  l.xy = vec2(vG.y * l.x - vG.z * l.y, vG.z * l.x + vG.y * l.y);
  vec3 N = normalize(vX * n.x + vY * n.y + vZ * nz);
  vec4 L = vec4(vX * l.x + vY * l.y + vZ * l.z, B.w);
  // wood looks for its shade just beyond its own card in the sun's picture, not beyond the neighbours' crowns: the end of a trunk would shine
  bool wood = A.b < .22;
  float past = -dot(vX * vC.x + vec3(0., vY.y * vC.y, 0.), uSun);
  gShift = uSun * (wood ? max(past + .6, .3) : vG.w * 1.25);
  // the crown is round, a trunk is upright: on the crown's curve or on a card that leans the streaks of its bark ran slanting, like a rope
  vec3 P = wood ? vP - vec3(vY.x, 0., vY.z) * vC.y : vP + vZ * vG.w * .55 * sqrt(max(0., 1. - dot(vU, vU)));
  P.y = max(P.y, vRoot + .05);
  gl_FragColor = vec4(foliage(P, N, L, A.b, .5, 0., int(vS), vI.x, vI.y, 0., 0., gn), 1.);
}
`;
export const TREE_SH = `
${PICK}
void main() {
  if (textureLod(tShotA, shotUv(.5), 0.).a < .45) discard;
  gl_FragColor = vec4(1.);
}
`;
