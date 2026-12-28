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
 * The painted eyes are some fifteen dots wide and look at nothing. Close by they are drawn anew in the same place and the same colours, the
 * iris wherever the glance goes (gaze.js), under lids that come down. All plain numbers in metres beside the middle of the eye, x away from
 * the nose, so that other figures can have it too: eyed(colour below, x and y, half a dot of the screen, skin of the lids, sun side).
 */
export const EYES = `
uniform vec4 uOpen, uRim, uIris;  // the corners: inner x, y, outer x, y; how high and how deep it opens between them, how thick the lashes are, how far forward the face goes there; the iris: x, y, radius
uniform vec3 uTone;               // of the iris
uniform vec3 uLook;               // where it goes from there, metres: to the left of the figure, up; how far the eye is shut
vec3 eyed(vec3 a, vec2 q, float side, float px, vec3 skin) {
  float wide = uOpen.z - uOpen.x, t = (q.x - uOpen.x) / wide, in_ = clamp(4. * t * (1. - t), 0., 1.), base = mix(uOpen.y, uOpen.w, clamp(t, 0., 1.));
  // highest nearer the nose, deepest nearer the temple
  float s = clamp(t, 0., 1.), up = base + uRim.x * pow(in_, .62) * (1.12 - .24 * s), low = base - uRim.y * pow(in_, .8) * (.9 + .2 * s);
  float edge = mix(up, low + .0004, uLook.z), m = max(px, .0002);
  float open = smoothstep(-m, m, edge - q.y) * smoothstep(-m, m, q.y - low) * step(0., t) * step(t, 1.);
  // the white, in the shade of the upper lid and round towards the corners
  vec2 c = uIris.xy + vec2(uLook.x * side, uLook.y), d = q - c;
  float r = length(d) / uIris.z, e = m / uIris.z + .04, shade = 1. - .55 * smoothstep(uRim.x * .55, 0., edge - q.y);
  vec3 white = vec3(.60, .53, .50) * (.45 + .55 * smoothstep(0., .5, in_));
  white = mix(white, vec3(.45, .16, .12), .55 * smoothstep(.1, .02, t));
  // in a dark face, or in the shade of one, bright white stares
  white *= .72 + .28 * smoothstep(.05, .45, dot(skin, vec3(.2126, .7152, .0722)));
  // the iris: dark at its edge, lighter below, where the light falls through it
  float a_ = atan(d.y, d.x), rays = .5 + .5 * sin(a_ * 23. + 3. * sin(a_ * 5.));
  vec3 iris = uTone * (.55 + .75 * smoothstep(.55, -.75, d.y / uIris.z)) * (.86 + .28 * rays * smoothstep(1., .45, r));
  iris *= 1. - .72 * smoothstep(.72, .97, r);
  iris = mix(iris, vec3(.004), smoothstep(.44 + e, .44 - e, r));
  vec3 ball = mix(white, iris, smoothstep(1. + e, 1. - e, r)) * shade;
  // the sky in it: it stays nearly where it is while the eye turns
  vec2 h = q - uIris.xy - vec2(uLook.x * side, uLook.y) * .55 - uIris.z * vec2(.26 * side, .36);
  ball = mix(ball, vec3(.78), .85 * smoothstep(.19 + e, .19 - e, length(h * vec2(1., .85)) / uIris.z));
  // round it: skin over whatever of the old eye looks out, the crease of the lid, the lashes along its edge, hardly any below
  float over_ = q.y - edge, under = low - q.y, gone = max(max(q.y - up, under), max(uOpen.x - q.x, q.x - uOpen.z));
  // shut, the line that was painted above the open eye goes as well
  float ring = smoothstep(.0032 + .005 * uLook.z, .0006 + .003 * uLook.z, gone), lash = uRim.z * (.4 + .95 * s * s + .25 * in_);
  vec3 lid = skin * mix(.62, 1., smoothstep(0., .005, over_ > 0. ? over_ : under * 1.6)) * (1. - .12 * uLook.z);
  lid *= 1. - .3 * smoothstep(.0009 + m, 0., abs(q.y - up - uRim.x * .42 - .0008)) * smoothstep(.05, .3, in_) * (1. - uLook.z) * step(0., over_);
  // what was painted as shade above the lid and beyond the outer corner, up to the brow
  float smudge = smoothstep(-.022, -.014, q.x) * smoothstep(.0285, .0265, q.x - .006 * smoothstep(.012, .008, q.y)) * smoothstep(-.006, -.002, q.y) * smoothstep(.0185, .016, q.y) * step(.0, uRim.x - .008);
  // beside the corner the cheek's red begins: there all of it goes, whatever is left of a painted lash is grey in the red
  float beside = smoothstep(.014, .022, q.x);
  vec3 near_ = skin * mix(vec3(.96), vec3(.95, .82, .83), beside);
  a = mix(a, near_, smudge * max(beside, 1. - smoothstep(.55, .85, dot(a, vec3(.2126, .7152, .0722)) / dot(skin, vec3(.2126, .7152, .0722)))));
  a = mix(a, lid, ring);
  a = mix(a, ball, open);
  float line = smoothstep(lash + m, lash * .35, abs(over_ - lash * .4)) * smoothstep(-.06, .03, t) * smoothstep(1.1, .98, t);
  a = mix(a, skin * .07, line);
  return mix(a, skin * .5, .45 * smoothstep(.0006 + m, 0., abs(under)) * smoothstep(0., .25, in_));
}
`;
/**
 * A face that says something. Told by three numbers: how far the mouth is open (0..1), a smile more or less than the painted one (-1..1), the
 * brows down or up (-1..1). The jaw, the corners of the mouth and the brows move with their corners, by a few millimetres; what one sees between
 * the lips is drawn. uMouth, uEyes: see FACE and OVER; uEyes.z: how high over the eye the brow is
 */
export const SAYS = `
uniform vec4 uMouth, uEyes;
vec3 says(vec3 p, vec3 s) {
  if (p.z < .03) return p;
  float t = p.x / max(uMouth.y, .001), y = p.y - uMouth.x - uMouth.z * t * t, a = abs(t), e = p.y - uEyes.y - uEyes.z, front = smoothstep(.03, .06, p.z);
  p.y -= front * s.x * .0055 * (1. - smoothstep(-.02, .002, y)) * smoothstep(-.075, -.045, y);
  p.y += front * s.y * .0035 * smoothstep(.35, 1., a) * (1. - smoothstep(1.15, 1.9, a)) * (1. - smoothstep(0., .022, abs(y)));
  p.y += front * s.z * .0032 * smoothstep(-.012, -.004, e) * (1. - smoothstep(.006, .024, e)) * (1. - smoothstep(.06, .085, abs(p.x)));
  return p;
}
`;
const SPOKEN = `
vec3 spoken(vec3 a, float open, float px) {
  float u = vB.x / max(uMouth.y * (.8 - .16 * open), .001), t = vB.x / max(uMouth.y, .001), y = vB.y - uMouth.x - uMouth.z * t * t, bow = sqrt(max(1. - u * u, 0.));
  float on = step(.04, vB.z) * smoothstep(.02, .10, open), h = .0056 * open * bow, e = px + .0002;
  // the lower lip goes down with the jaw
  a = mix(a, a * vec3(.92, .68, .66), on * smoothstep(-h - .0050 * bow - .0008, -h - .0018 * bow, y) * step(y, 0.) * step(.01, bow));
  vec3 in_ = mix(vec3(.040, .011, .010), vec3(.17, .045, .04), smoothstep(-h * .35, -h, y) * .7);  // dark, the tongue below
  in_ = mix(in_, vec3(.40, .36, .32), smoothstep(.35, .7, open) * smoothstep(-.0017 - e, -.0017 + e, y) * (1. - smoothstep(.45, .8, abs(u))));  // a little of the upper teeth
  return mix(a, in_, on * smoothstep(-e, e, min(.0005 * bow - y, y + h)) * step(.01, bow));
}
`;
/** What the painting left on a face: hair on the forehead under a loose strand, a mouth without a line. vB: the place in the pose of the corners */
const FACE = `
uniform vec4 uFleck, uBrow;  // from x to x, from y to y; the forehead there, z = x + y * X * X + z * Y; w: 0 there is none
uniform vec4 uMouth, uChin;  // the line between the lips: its height, half as wide, how much higher its corners are, how strong; the chin: height, z, radius, 0: as it is
uniform vec4 uCollar;        // its colour; 1: a neck in an open collar, whose edge is painted ragged on both
uniform vec4 uLapel;         // where a jacket begins on a white shirt: height y0, there so far from the middle, x = that + z * dy + w * dy * dy; its colour: uCollar
uniform vec4 uSpeck;         // a spot of paint: its place, how large
vec3 faced(vec3 a, vec3 mask, vec3 skin, float px, inout float plain) {
  const vec3 EYE = vec3(.2126, .7152, .0722);
  // whatever is dark on the forehead itself; the strand hangs some millimetres before it, and the back of the head lies behind it too
  float in_ = smoothstep(-.002, .002, min(min(vB.x - uFleck.x, uFleck.y - vB.x), min(vB.y - uFleck.z, uFleck.w - vB.y)));
  float on = uBrow.w * in_ * step(.03, vB.z) * (1. - smoothstep(.004, .006, vB.z - uBrow.x - uBrow.y * vB.x * vB.x - uBrow.z * vB.y));
  a = mix(a, skin, on * (1. - smoothstep(.6, .88, dot(a, EYE) / dot(skin, EYE))));
  // the strand at the other temple is painted with skin on its inside
  float strand = uBrow.w * smoothstep(-.0012, .0008, vB.x - .0665 + .25 * (vB.y - 1.602)) * smoothstep(.0795, .0775, vB.z) * step(.05, vB.z) * smoothstep(1.592, 1.598, vB.y);
  a = mix(a, min(a, vec3(.022, .012, .008)), strand);
  // lips: a line, a darker upper lip, a fuller lower one
  float t = vB.x / max(uMouth.y, .001), wide = 1. - smoothstep(.8, 1.05, abs(t)), y = vB.y - uMouth.x - uMouth.z * t * t, bow = sqrt(max(1. - t * t, 0.));
  float front = uMouth.w * step(.04, vB.z), up = smoothstep(.0044 * bow + .0004, .0022 * bow, y) * step(0., y), low = smoothstep(-.0066 * bow - .0004, -.0036 * bow, y) * step(y, 0.);
  a *= mix(vec3(1.), vec3(.84, .60, .57), front * wide * (up + low * .85));
  a = mix(a, a * vec3(.40, .24, .22), front * wide * (1. - smoothstep(.0004, .0011 + px, abs(y))));
  // what stands further from the middle of the neck than it is thick is cloth, the rest is skin
  float ax = degrees(abs(atan(vB.x, vB.z + .01))), off = length(vec2(vB.x, vB.z + .01)) - .033 - .000267 * min(ax, 105.) - .0002 * max(ax - 105., 0.);
  float neck = uCollar.w * step(uSuit.x, .5) * smoothstep(48., 56., ax) * smoothstep(1.392, 1.402, vB.y) * (1. - smoothstep(1.474, 1.482, vB.y));
  float cloth = smoothstep(-.0008 - px, .0008 + px, off);
  a = mix(a, uCollar.rgb, neck * cloth * max(smoothstep(.15, .5, mask.g) * (1. - smoothstep(.012, .016, off)), 1. - smoothstep(.004, .008, off)));
  a = mix(a, skin * .95, neck * (1. - cloth) * (1. - smoothstep(.5, .85, mask.g)));
  // a jacket over a white shirt or, uChin.w, over skin: a finger's breadth of ragged paint between them becomes one line
  float dy = vB.y - uLapel.x, out_ = abs(vB.x) - uLapel.y - uLapel.z * dy - (dy < 0. ? uLapel.w : -7.5 * (1. - uChin.w)) * dy * dy, lum = dot(a, EYE);
  float hemmed = step(.001, uLapel.y) * step(uSuit.x, .5) * (1. - smoothstep(.011, .014, abs(out_))) * smoothstep(-.004, .004, vB.z + .036 * uChin.w) * smoothstep(-.13, -.11, dy - .062 * uChin.w) * (1. - smoothstep(.028, .034, dy - .024 * uChin.w));
  hemmed *= mix(1. - smoothstep(.3, .6, mask.g), 1. - smoothstep(.75, .95, mask.r - min(mask.r, mask.b)), uChin.w);
  float over_ = smoothstep(-px, px, out_);
  a = mix(a, uCollar.rgb, hemmed * over_ * mix(smoothstep(.05, .12, lum), (1. - smoothstep(.006, .009, out_)) * (1. - smoothstep(.7, .95, mask.b)), uChin.w));
  a = mix(a, vec3(.72, .74, .78), hemmed * (1. - over_) * (1. - smoothstep(.5, .7, lum)) * (1. - uChin.w));
  a = mix(a, skin * .93, hemmed * (1. - over_) * (1. - smoothstep(.7, .95, mask.g) * smoothstep(.6, .85, lum / dot(skin, EYE))) * uChin.w);
  a = mix(a, skin * .86, step(.001, uSpeck.w) * smoothstep(uSpeck.w, uSpeck.w * .7, distance(vB, uSpeck.xyz)));
  // the hair before the ears of who has no beard: cut straight in the picture, here it thins out into stubble
  float down = clamp((1.588 - vB.y) / .034, 0., 1.), temple = step(.001, uSpeck.w) * step(.045, abs(vB.x)) * smoothstep(-.004, -.001, vB.z) * step(vB.z, .03) * step(1.545, vB.y);
  float burn = (1. - down) * (1. - smoothstep(-.004, .004, vB.z - .0125 + .006 * down));
  // skin first, then as dark as the eye wants it: by shares of the light, or it would be gone after a third of the way
  vec3 stubble = mix(skin * .8, a, smoothstep(.6, .95, mask.g)) * pow(vec3(.05, .04, .04), vec3(burn));
  a = mix(a, stubble, temple * smoothstep(0., .1, down));
  // where a beard was taken off the skin stayed olive: as much green and blue as the cheeks have, but not on the lips
  float olive = step(.001, uSpeck.w) * smoothstep(.8, 1., mask.g) * step(1.4, vB.y) * step(-.01, vB.z) * max(smoothstep(1.516, 1.508, vB.y), smoothstep(.028, .036, abs(vB.x)) * smoothstep(1.56, 1.54, vB.y));
  a = mix(a, vec3(a.r, max(a.g, a.r * .505), max(a.b, a.r * .33)), olive);
  // cheeks have the slopes of smoothed() in mend.js, without the old relief
  plain = max(plain, step(.001, uChin.z) * smoothstep(mix(.024, .03, smoothstep(1.505, 1.515, vB.y)), mix(.03, .042, smoothstep(1.505, 1.515, vB.y)), abs(vB.x)) * smoothstep(.0, .015, vB.z) * smoothstep(1.575, 1.56, vB.y) * smoothstep(1.47, 1.48, vB.y));
  // the relief of a chin belongs to the slopes it had, see chinned() in mend.js
  plain = max(plain, step(.001, uChin.z) * smoothstep(1., .75, length(vec3(vB.x, vB.y - uChin.x, vB.z - uChin.y)) / max(uChin.z, .001)));
  return a;
}
`;
/** lids and eyes, shoes that come off, swimming clothes: all only change the colour under the light. vB: the place in the pose of the corners */
const OVER = `${EYES}
uniform vec4 uEyes, uSocks;
uniform vec3 uShoe, uLid, uFore;
varying vec3 vB;
varying vec2 vSuit;           // metres inside the shirt; how much of an arm; see swimwear()
uniform vec4 uSuit;           // swimming clothes (swim.js): on (2: with short hair), height of the waist, of the hem of the shorts, up to where shoes stay on
uniform vec3 uRash, uShorts;
uniform vec4 uRuff;           // where the swimming shirt ends round a neck that has an old collar on it: height, lower by y * z and, in front, z * z * z more; 0: at its edge
float gLeg = 0.;              // skin where the picture has trousers
uniform vec3 uSay;            // see SAYS
${FACE}${SPOKEN}
/** the picture's colours under them; plain: how much of its folds is gone */
vec3 suited(vec3 a, vec3 mask, inout float plain) {
  float e = .0015 + fwidth(vB.y), hair = step(.4, mask.r - min(mask.r, mask.b)) * (1. - mask.g) * step(uSuit.y, vB.y);
  // short hair ends above the collar: whatever is dark there belongs to the old shirt; in front the chin is near
  float nape = step(1.5, uSuit.x) * step(mix(-.045, -.012, smoothstep(-.02, .0, vB.z)), vSuit.x) * step(vSuit.y, .5);
  hair *= 1. - nape;
  // under a chin some of the beard is marked as cloth; that far in front of the throat there is none
  float beard = step(1.5, uSuit.x) * step(.055, vB.z) * step(vSuit.x, -.016) * (1. - mask.g) * step(abs(vB.x), .1);
  hair = max(hair, beard);
  float cloth = max(mask.b * (1. - mask.r), step(-.05, vSuit.x) * (1. - max(mask.r, mask.b))) * (1. - mask.g);  // what is left of a collar or a cuff beyond its edge
  cloth = max(cloth, nape * step(mask.g, .6));
  // beyond a sleeve the old cuff is painted over with skin, which goes over into the hand's
  float wrist = step(.2, abs(vB.x)) * step(.45, vSuit.y) * step(vSuit.y, 1.5) * (1. - smoothstep(-.001, .001, vSuit.x));
  cloth = mix(cloth, max(smoothstep(-.065, -.04, vSuit.x), smoothstep(-.11, -.1, vSuit.x) * (1. - smoothstep(.6, .95, mask.g))), wrist);
  float shirt = max(smoothstep(-.001, .002, vSuit.x), cloth) * (1. - hair) * min(uSuit.x, 1.);
  // a stand-up collar: below one clean line everything is the shirt, neck and old collar alike
  float rim = vB.y - uRuff.x + uRuff.y * vB.z + uRuff.z * max(vB.z, 0.) * max(vB.z, 0.), stands = step(.001, uRuff.x) * step(1.5, uSuit.x) * step(-.075, vSuit.x) * step(vSuit.y, .5) * (1. - beard);
  shirt = mix(shirt, 1. - smoothstep(-e * .5, e * .5, rim), stands * step(-.0015, vB.y - uRuff.x + .06));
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
  a = faced(a, mask, dressed(uFore, vec3(0., 1., 0.), uHair, uSkin, uTop, uLegs), fwidth(vB.y), plain);
  a = spoken(a, uSay.x, fwidth(vB.y) * .7);
  float side = vB.x < 0. ? -1. : 1.;
  vec2 q = vec2(vB.x * side - uEyes.x, vB.y - uEyes.y);
  float on = step(.03, vB.z) * step(vB.z, uRim.w) * smoothstep(8., 6., far);
  vec3 skin = dressed(uLid, vec3(0., 1., 0.), uHair, uSkin, uTop, uLegs), b = eyed(a, q, side, fwidth(vB.y) * .7, skin);
  return mix(a, b, on);
}
`;
/** eyes and mouth alone, for a figure from some metres away and on phones: alive(colour, how far the eyes are shut and where they look, how far the mouth is open) */
export const ALIVE = `${EYES.replace('uniform vec3 uLook;', '//')}
uniform vec4 uEyes, uMouth; uniform vec3 uLid;
${SPOKEN}
vec3 alive(vec3 a, vec3 skin, float open, float px) {
  float side = vB.x < 0. ? -1. : 1.;
  a = spoken(a, open, px * .7);
  return mix(a, eyed(a, vec2(vB.x * side - uEyes.x, vB.y - uEyes.y), side, px * .7, skin), step(.03, vB.z) * step(vB.z, uRim.w));
}
`;
const PLAIN = 'vec2 g = R.rg * 2. - 1.;';
const DAMP = 'alb *= mix(1., .6, uSoaked); rough = mix(rough, .3, uSoaked * .7);';
/** mud out of a wet field, most of it low down; it needs vB, alb and uMud */
export const MUD = `    vec2 mu = vec2(vB.x + vB.z * .7, vB.y - vB.z * .3);
    float mn = textureLod(tNoise, mu * 1.7, 0.).r * .55 + textureLod(tNoise, mu * 6.1 + .3, 0.).r * .3 + textureLod(tNoise, mu * 19., 0.).r * .15,
      on = mn - .74 + uMud * (.2 + .34 * (1. - smoothstep(.25, 1.75, vB.y))), md = smoothstep(-.01, .035, on);
    alb = mix(alb, mix(vec3(.21, .125, .07), vec3(.095, .052, .028), smoothstep(0., .13, on)) * (.8 + .5 * textureLod(tNoise, mu * 31., 0.).r), md * .95);
`;
/** rain begins in spots, on shoulders and hair first; cloth goes dark and dull-glossy, skin keeps its colour and shines, hair does both. It stays opaque */
const WET = `
  vec3 mk = texture2D(tMask, uv).rgb;
  float up = N.y * .5 + .5, spots = textureLod(tNoise, vB.xy * 2.3 + vB.z * 1.7, 0.).r * .7 + textureLod(tNoise, vB.xy * 9. - vB.z * 7., 0.).r * .3;
  float wet = uSoaked * smoothstep(0., .3, uSoaked * 1.5 + .25 * up - spots * .75), skinny = max(mk.g * (1. - plain), gLeg), hairy = clamp(mk.r - min(mk.r, mk.b), 0., 1.) * (1. - mk.g);
  alb *= mix(1., mix(.46, .86, skinny), wet);
  rough = mix(rough, mix(mix(.36, .24, hairy), .27, skinny), wet * .85);
  if (uMud > .01 && length(vec2(abs(vB.x) - uEyes.x, vB.y - uEyes.y)) > .035 - .03 * step(vB.z, .03)) {
${MUD}    rough = mix(rough, .4, md * smoothstep(.02, .15, on));
  }
`;
/** Close to strong orange lamps skin turned into flat orange paint. An eye gets used to such light: at night a part of its tint goes, more on
 *  skin than on cloth, and what is very bright is held back a little, so that a hand keeps its form. By day nothing changes */
const TINT = `
uniform float uMud;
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
${SAYS}
uniform vec3 uSay;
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
  vec3 q = pressed(says(position, uSay), head);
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
