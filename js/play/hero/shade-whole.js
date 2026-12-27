// The programs for whole figures out of files (figures.js): no folds and no cloth of their own, one painted picture and one relief for all.
import { OWN, WAS } from './shade.js';
import { COMMON, STYLED } from '../../th/humans/shade.js';
import { BONE } from './rig.js';
import { HELMET } from './goods.js';

// hair goes into the helmet: what lies outside its room and above its edge is pulled in, further down it hangs out
const HELM = `
uniform vec4 uHelm;
vec3 pressed(vec3 p, float head) {
  vec3 d = p - uHelm.xyz;
  float l = length(d / vec3(${HELMET.room.map((q) => q.toFixed(4)).join()}));
  return mix(p, uHelm.xyz + d / max(l, 1.), uHelm.w * step(.3, head) * smoothstep(-.12, -.075, d.y));
}
float headed() {
  float h = 0.;
  for (int i = 0; i < 4; i++) h += abs(aBones[i] - ${BONE.head}.) < .5 ? aShares[i] : 0.;
  return h;
}
`;
/**
 * painted eyes shut under a lid that comes down over them, painted shoes come off: both only change the colour under the light.
 * vB: the place in the pose of the corners. The skin of the lid is the one painted beside the eye, as a mean.
 */
const OVER = `
uniform vec4 uEyes, uSocks;
uniform vec3 uShoe;
uniform vec4 uLid;
uniform float uShut;
varying vec3 vB;
varying vec2 vSuit;           // metres inside the shirt; how much of an arm; see swimwear()
uniform vec4 uSuit;           // swimming clothes (swim.js): on (2: with short hair), height of the waist, of the hem of the shorts, up to where shoes stay on
uniform vec3 uRash, uShorts;
float gLeg = 0.;              // skin where the picture has trousers
/** the picture's colours under them; plain: how much of its folds is gone */
vec3 suited(vec3 a, vec3 mask, inout float plain) {
  float e = .0015 + fwidth(vB.y), hair = step(.4, mask.r - min(mask.r, mask.b)) * (1. - mask.g) * step(uSuit.y, vB.y);
  // short hair ends above the collar: whatever is dark there belongs to the old shirt; in front the chin is near
  float nape = step(1.5, uSuit.x) * step(mix(-.045, -.012, step(.02, vB.z)), vSuit.x) * step(vSuit.y, .5);
  hair *= 1. - nape;
  float cloth = max(mask.b * (1. - mask.r), step(-.05, vSuit.x) * (1. - max(mask.r, mask.b))) * (1. - mask.g);  // what is left of a collar or a cuff beyond its edge
  cloth = max(cloth, nape * step(mask.g, .6));
  // beyond a sleeve the old cuff is painted over with skin, which goes over into the hand's
  float wrist = step(.45, vSuit.y) * step(vSuit.y, 1.5) * (1. - smoothstep(-.001, .001, vSuit.x));
  cloth = mix(cloth, smoothstep(-.065, -.04, vSuit.x), wrist);
  float shirt = max(smoothstep(-.001, .002, vSuit.x), cloth) * (1. - hair) * min(uSuit.x, 1.);
  float body = 1. - smoothstep(.45, .55, vSuit.y), low = (1. - smoothstep(uSuit.y - e, uSuit.y + e, vB.y)) * body;
  float leg = 1. - smoothstep(uSuit.z - e, uSuit.z + e, vB.y), boot = 1. - smoothstep(uSuit.w - e, uSuit.w + e, vB.y);
  // a seam along every edge
  float seam = max(1. - smoothstep(.0, .0015 + e, abs(vB.y - uSuit.z - .016)), 1. - smoothstep(.0, .003, abs(vSuit.x - .014)));
  vec3 c = mix(uRash, uShorts, low) * (1. - .3 * seam);
  gLeg = leg * shirt * (1. - boot);
  gLeg = max(gLeg, wrist * shirt);
  c = mix(mix(c, uSkin.rgb, max(leg, wrist)), vec3(.012, .013, .015), boot);
  // the feet are painted already, and go over into the legs
  float foot = smoothstep(1.5, 2.5, vSuit.y) * smoothstep(0., .09, vSuit.x);
  shirt *= 1. - foot;
  plain = max(plain, shirt);
  return mix(a, c, shirt);
}
vec3 over(vec3 a, vec3 mask, float far, out float plain) {
  float hem = uShoe.x + uShoe.y * vB.z;
  plain = uSocks.a * (1. - smoothstep(hem - .004, hem, vB.y));
  a = mix(a, uSocks.rgb, plain);
  a = suited(a, mask, plain);
  vec2 q = vec2(abs(vB.x) - uEyes.x, vB.y - uEyes.y);
  q = vec2(q.x, q.y - q.x * uShoe.z) / uEyes.zw;
  float r = length(q), w = sqrt(max(1. - q.x * q.x, 0.)), px = fwidth(q.y), low = mix(w, -1.3, uShut);
  float on = step(.001, uShut) * step(.03, vB.z) * step(vB.z, uLid.w) * step(far, 8.) * (1. - smoothstep(.98, 1.22, r));
  float lid = on * smoothstep(low - .05 - px, low + .05 + px, q.y);
  vec3 skin = dressed(uLid.rgb, vec3(0., 1., 0.), uHair, uSkin, uTop, uLegs);
  a = mix(a, skin * (.93 - .1 * smoothstep(.2, 1., q.y)), lid);
  // the lashes on its edge; shut, they lie along the lower lid
  float thick = .0011 / uEyes.w, line = abs(q.y - max(low, -.62 * w));
  return mix(a, skin * .1, on * step(abs(q.x), .97) * (1. - smoothstep(thick, thick + .06 + px, line)));
}
`;
const PLAIN = 'vec2 g = R.rg * 2. - 1.;';
const DAMP = 'alb *= mix(1., .6, uSoaked); rough = mix(rough, .3, uSoaked * .7);';
/** rain begins in spots, on shoulders and hair first; cloth goes dark and dull-glossy, skin keeps its colour and shines, hair does both. It stays opaque */
const WET = `
  vec3 mk = texture2D(tMask, uv).rgb;
  float up = N.y * .5 + .5, spots = textureLod(tNoise, vB.xy * 2.3 + vB.z * 1.7, 0.).r * .7 + textureLod(tNoise, vB.xy * 9. - vB.z * 7., 0.).r * .3;
  float wet = uSoaked * smoothstep(0., .3, uSoaked * 1.5 + .25 * up - spots * .75), skinny = max(mk.g * (1. - plain), gLeg), hairy = clamp(mk.r - min(mk.r, mk.b), 0., 1.) * (1. - mk.g);
  alb *= mix(1., mix(.46, .86, skinny), wet);
  rough = mix(rough, mix(mix(.36, .24, hairy), .27, skinny), wet * .85);
`;
/** Close to strong orange lamps skin turned into flat orange paint. An eye gets used to such light: at night a part of its tint goes, more on
 *  skin than on cloth, and what is very bright is held back a little, so that a hand keeps its form. By day nothing changes */
const TINT = `
vec3 settled(vec3 c, vec3 a, float skinny) {
  const vec3 EYE = vec3(.2126, .7152, .0722);
  float y = dot(c, EYE);
  c = mix(c, a * y / max(dot(a, EYE), .004), uNight * mix(.3, .62, skinny));
  return c / (1. + uNight * skinny * .5 * max(y - .22, 0.));
}
`;
const LAST = 'return c + key(alb, M, V);';
/** the light of the crowd's figures with that in between */
export const PAINTED = STYLED.replace('vec3 styledLight(', OVER + TINT + 'vec3 styledLight(').replace(LAST, 'return settled(c + key(alb, M, V), alb, skinny);').replace(DAMP, WET).replace(PLAIN, `float plain; alb = over(alb, texture2D(tMask, uv).rgb, length(E), plain); R = mix(R, vec3(.5, .5, .08), plain);\n  ${PLAIN}`); // prettier-ignore

const BONES = `
attribute vec4 aBones, aShares;
uniform highp sampler2D tBones;
uniform float uRow;
mat4 bones(highp sampler2D t) {
  mat4 m = mat4(0.);
  int r = int(uRow + .5);
  for (int i = 0; i < 4; i++) {
    int k = int(aBones[i] + .5) * 3;
    m += aShares[i] * mat4(texelFetch(t, ivec2(k, r), 0), texelFetch(t, ivec2(k + 1, r), 0), texelFetch(t, ivec2(k + 2, r), 0), vec4(0., 0., 0., 1.));
  }
  return m;  // rows, so that a point is multiplied from the left
}
`;
export const WHOLE_VS = `
precision highp float;
${BONES}
${HELM}
${WAS}
attribute vec4 aN, aT;
attribute vec2 aSuit;
varying vec2 vSuit;
uniform highp sampler2D tWas;
uniform mat4 uRoot;
uniform vec3 uCam, uNeck;
uniform float uGo, uBare;  // uBare 1: without the head, for the view through its eyes
varying vec3 vP, vE, vN, vB;
varying vec4 vT;
varying vec2 vUv;
varying float vGone;
void main() {
  float head = headed();
  vec3 q = pressed(position, head);
  // without its head the neck is drawn together at its root: a lid on the clothes, or one would look down into them
  bool closes = uBare > .5 && position.y > uNeck.y;
  if (closes) q = uNeck;
  vB = position;
  vSuit = aSuit;
  mat4 m = bones(tBones);
  mat3 R = mat3(uRoot);
  vec3 b = (vec4(q, 1.) * m).xyz, p = (uRoot * vec4(b, 1.)).xyz;
  came(p, uGo < .5 ? b : (vec4(q, 1.) * bones(tWas)).xyz);
  vP = p + uCam;
  vE = p;
  vN = R * (aN.xyz * mat3(m));
  vT = vec4(R * (aT.xyz * mat3(m)), aT.w);
  vUv = uv;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
  vGone = uBare;
}
`;
export const WHOLE_FS = `
${COMMON}
${OWN}
${PAINTED}
varying vec3 vP, vE, vN;
varying vec4 vT;
varying vec2 vUv;
varying float vGone;
void main() {
  vec3 mk = texture2D(tMask, vUv).rgb;
  float hair = mk.r - min(mk.r, mk.b); // both: trousers, see dressed() in js/th/humans/looks.js
  if (vGone > .5 && (hair > .4 || length(vE) < .16)) discard; // hair on the shoulders goes with the head, and nothing hangs right before the eyes
  // of swimming clothes both sides point outwards: layers that lay on each other are one now
  vec3 N = normalize(gl_FrontFacing || uSuit.x * vSuit.x > 0. ? vN : -vN);
  gl_FragColor = vec4(styledLight(vP, vE, N, vT, vUv, own(vE, N, .0055)), 1.);
}
`;
export const WHOLE_CAST_VS = `
precision highp float;
${BONES}
${HELM}
uniform mat4 uFrom;
void main() { gl_Position = uFrom * vec4((vec4(pressed(position, headed()), 1.) * bones(tBones)).xyz, 1.); }
`;
export const WHOLE_CAST_FS = `
precision highp float;
void main() { gl_FragColor = vec4(1.); }
`;
