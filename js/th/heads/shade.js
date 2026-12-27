// How a head takes the light of the page: skin with eyes and teeth in one program, brows and lashes in another. lit() and the lamps are the game's.
import { COMMON as PLAIN } from '../../shade/common.js';
import { LAMPS } from '../../play/hero/shade.js';
import { KEY_GLSL } from '../../play/hero/key.js';
// the sky as a rough and rounded thing mirrors it: without this the horizon draws a hard line across cheeks
export const COMMON = PLAIN.replace('float g = smoothstep(.02, -.10, d.y);', 'float w = r * .85, g = smoothstep(.02 + w, -.10 - w, d.y);').replace(
  'r * 7.)',
  'min(r * 7. + 2. * smoothstep(.1, .4, r), 7.))',
);
export const HEAD_FS = `
uniform sampler2D tSkin;
uniform vec3 uTone;    // the colour of the skin
uniform vec4 uBall;    // centre and radius of the left eye
uniform vec4 uLidU, uLidD, uLidX;  // the upper and the lower lid as angles over the angle to the side; between which angles the eye is open
uniform vec4 uGaze;    // left eye: to the left, up; right eye
uniform vec3 uShut;    // how far the lids of the left and the right eye are closed; how far the mouth is open
uniform vec3 uIris;
uniform float uBeard;  // stubble, 0..1
float grain(vec2 p, float px) { return textureLod(tNoise, p, max(log2(max(px, 1e-6) * 512.), 0.)).r - .5; }
float bump(vec2 p) {
  p *= 8.;
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y) - .5;
}
vec3 press(vec3 N, vec3 E, float h) {
  vec3 a = dFdx(E), b = dFdy(E), r = cross(b, N), s = cross(N, a);
  float d = dot(a, r);
  vec3 g = (dFdx(h) * r + dFdy(h) * s) / max(abs(d), .1 * length(a) * length(b) + 1e-14);
  float l = length(g);
  return normalize(N - sign(d) * g * min(1., .9 / max(l, 1e-6)));
}
// q: the point in the resting head, nb: its normal there; v: the way to the camera there
vec3 headLight(vec3 P, vec3 E, vec3 N, vec3 V, vec3 q, vec3 nb, vec3 v, vec2 uv, float open_, vec2 kind, float self) {
  float d = length(E), px = d * .0008, rough = .5, ao = open_, thin = 0., lid = 1., wet = 0., iris = 0., relief = 0.;
  vec3 h = q - vec3(0., uBall.y, uBall.z), S = texture2D(tSkin, uv).rgb;
  bool eye = kind.x > .5 && kind.x < 1.5, tooth = kind.x > 1.5;
  vec3 alb = S * S * (S * .305306 + .682171) + S * .012523;  // sRGB
  alb *= 2. * uTone;
  vec3 C = N;
  // ---- skin ----
  float X = abs(h.x);
  vec3 w = abs(nb);
  vec2 f = w.z > max(w.x, w.y) ? q.xy : w.x > w.y ? q.zy : q.xz;
  float most = max(w.x, max(w.y, w.z)), sure = smoothstep(0., .16, most - (w.x + w.y + w.z - most - min(w.x, min(w.y, w.z))));
  float fine = smoothstep(.0012, .0003, px) * sure;
  float lips = smoothstep(.034, .026, X) * smoothstep(.020, .013, abs(h.y + .072)) * smoothstep(.02, .03, h.z);
  relief = (bump(f * 95.) * .00011 + bump(mat2(.8, .6, -.6, .8) * f * 210. + .7) * .00006) * fine * (1. - lips * .7);
  alb *= 1. + (grain(f * 2.3, px * 2.3) * vec3(.14, .22, .26) + grain(f * 11., px * 11.) * vec3(.10, .17, .19)) * sure;
  // warmer where the blood is close: cheeks, nose, ears; a shine on the forehead, the nose and the chin
  float pink = .5 * exp(-pow((X - .038) / .018, 2.) - pow((h.y + .030) / .016, 2.)) * step(.0, h.z) + .5 * exp(-pow(X / .013, 2.) - pow((h.y + .036) / .013, 2.)) * step(.02, h.z);
  float ear = smoothstep(.069, .076, X) * smoothstep(.045, .03, abs(h.y + .012)) * smoothstep(-.12, -.10, h.z);
  pink = max(pink, ear * .6);
  alb = mix(alb, alb * vec3(1.10, .82, .78), pink * .8);
  float oil = smoothstep(.030, .0, X) * smoothstep(-.055, -.02, h.y) * step(.0, h.z);
  rough = mix(.54, .43, oil);
  rough = mix(rough, .38, lips * .7);
  rough += grain(f * 13., px * 13.) * .2;
  thin = max(ear * .55, .16 * smoothstep(.018, .008, X) * smoothstep(.02, .03, h.z) * smoothstep(.02, .0, abs(h.y + .044)));
  if (uBeard > 0.) {
    float where_ = smoothstep(-.050, -.066, h.y - .25 * max(0., .03 - h.z)) * smoothstep(-.075, -.03, h.z) * (1. - lips) * smoothstep(-.145, -.115, h.y);
    where_ = max(where_, .7 * smoothstep(.030, .014, X) * smoothstep(-.050, -.056, h.y) * (1. - lips) * step(.0, h.z) * smoothstep(-.075, -.062, h.y));
    float dots = smoothstep(.05, .3, grain(f * 38., px * 38.) + .8 * grain(mat2(.8, .6, -.6, .8) * f * 53. + .37, px * 53.));
    alb *= 1. - uBeard * where_ * mix(.30, .16 + .5 * dots, fine) * vec3(.85, .95, 1.);
  }
  // ---- the eye ----
  vec3 white, col;
  {
    float side = kind.y < 0. ? -1. : 1.;
    vec3 c = vec3(uBall.x * side, uBall.y, uBall.z), a = (q - c) / uBall.w;
    a.x *= side;
    v.x *= side;
    vec2 g = kind.y < 0. ? uGaze.zw * vec2(-1., 1.) : uGaze.xy;
    vec3 fw = normalize(vec3(sin(g.x) * cos(g.y), sin(g.y), cos(g.x) * cos(g.y))), rt = normalize(cross(vec3(0., 1., 0.), fw)), up = cross(fw, rt);
    vec3 e = vec3(dot(a, rt), dot(a, up), dot(a, fw)), ve = vec3(dot(v, rt), dot(v, up), dot(v, fw));
    float R = ${(0.0061 / 0.0146).toFixed(4)}, r0 = length(e.xy) / R;
    vec2 k = e.xy / R - ve.xy / max(ve.z, .4) * .34 * smoothstep(1.02, .3, r0);  // the iris lies deeper than the clear part over it
    float r = length(k), t = atan(k.y, k.x), p = px / .0061;
    float ring = smoothstep(1. + .05 + p, .93 - p, r), pupil = smoothstep(.36 + p, .30 - p, r);
    float ray = textureLod(tNoise, vec2(t * 1.1, r * .05), 1.).r - .5 + .6 * (textureLod(tNoise, vec2(t * 2.7 + .4, r * .11), 1.).r - .5);
    col = uIris * (1. + 1.7 * ray) * mix(1.5, .75, smoothstep(.35, .8, r));
    col = mix(col, uIris * .22, smoothstep(.76, .99, r));
    col = mix(col, vec3(.004), pupil);
    white = vec3(.70, .665, .63) * (1. - .12 * smoothstep(1., 2., r0));
    float corner = abs(a.x + .06);
    white = mix(white, vec3(.52, .27, .22), .45 * smoothstep(.50, .85, corner) + .10 * smoothstep(.06, .2, textureLod(tNoise, e.xy * vec2(.35, 1.1) + side * .2, 1.).r - .5) * smoothstep(.45, .8, corner));
    col = mix(white, col, ring);
    // the lids: how far above and below this point they stand, as angles
    float az = clamp(atan(a.x, a.z), uLidX.x - .1, uLidX.y + .1), el = asin(clamp(a.y, -1., 1.)), z2 = az * az;
    float U = dot(uLidU, vec4(z2 * az, z2, az, 1.)), D = dot(uLidD, vec4(z2 * az, z2, az, 1.)), shut = kind.y < 0. ? uShut.y : uShut.x;
    U = mix(U, D, shut);
    float top = U - el, low = el - D;
    lid = mix(.18, 1., smoothstep(-.02, .30, top)) * mix(.55, 1., smoothstep(-.02, .14, low)) * mix(.45, 1., smoothstep(-.02, .22, min(az - uLidX.x, uLidX.y - az)));
    wet = smoothstep(.055, .012, low) * smoothstep(-.05, .0, low);
    if (eye) {
      iris = ring; alb = col; ao = lid; rough = .28; relief = 0.;
      N = C = normalize(mix(N, N, 1.));
    }
  }
  if (tooth) {
    alb = vec3(.60, .54, .44); ao = .5 * smoothstep(.0, .7, uShut.z + .2); rough = .3; relief = 0.;
  }
  vec3 M = press(N, E, relief);
  // ---- light ----
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(P, N) * cloudSh(P.xz) : 0.;
  gVis = 0.; gWet = 0.; gLoc = .16; gGlow = .25;
  // light that has been under the skin comes out red, and most where the surface turns away
  vec3 a3 = eye || tooth ? vec3(ao) : pow(vec3(ao), vec3(.70, .95, 1.05));
  vec3 c = lit(alb, M, P, rough, 0., eye ? .012 : .017, 1.) * a3;
  c += lamplight(alb, M, V, P, eye ? .25 : rough, .028, ao, eye ? .6 : .4, .8);
  float n0 = dot(N, uSun), n1 = dot(M, uSun);
  vec3 wrap = eye ? vec3(.15) : vec3(.34, .15, .10), dif = clamp((mix(vec3(n1), vec3(n0), vec3(.8, .4, .2)) + wrap) / (1. + wrap), 0., 1.);
  dif *= mix(dif, vec3(1.), .45);
  vec3 vis = eye ? vec3(self * lid) : pow(vec3(self), vec3(.72, .95, 1.));
  c += alb * uSunCol * dif * vis * sh * mix(vec3(1.), a3, .5);
  if (!eye && !tooth) {
    vec3 am = mix(uGndCol, uSkyCol, N.y * .5 + .5);
    c += .55 * alb * a3 * (vec3(1.15, .66, .46) * dot(am, vec3(.3, .55, .15)) - am * .3);
  }
  c += sqrt(alb) * vec3(1., .16, .07) * uSunCol * sh * thin * .24 * clamp(-n0 * .8 + .25, 0., 1.) * mix(.4, 1., self) * step(kind.x, .5);
  float F = .028 + .97 * pow(1. - max(dot(normalize(V + uSun), V), 0.), 5.);
  if (!eye) F *= smoothstep(-.02, .16, n0);
  c += uSunCol * sh * self * F * (eye ? ggx(N, V, uSun, .12) * lid : .7 * ggx(M, V, uSun, rough) + .3 * ggx(M, V, uSun, rough * .66)) * mix(.4, 1., ao);
  if (eye) {
    vec3 R = reflect(-V, N);
    float fr = .028 + .6 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 grey = mix(vec3(dot(uSkyCol, vec3(.33))), uSkyCol, .4);
    c += envMap(R, .12) * fr * lid * lid * .8;
    // the sky as a small soft window high on the clear part, and a wet edge along the lower lid
    vec3 aside = normalize(vec3(V.z, 0., -V.x) + 1e-5), at = normalize(V + aside * .45 + vec3(0., .55, 0.));
    c += (.75 * grey + .30 * dot(uSunCol, vec3(.33)) * sh + .30 * uNight) * smoothstep(.972, .992, dot(R, at)) * smoothstep(.0, .06, uShut.x < .9 ? lid : 0.);
    c += (grey * .35 + .10 * uSunCol * sh * self + .06 * uNight) * wet * .8;
  }
  c += key(alb, M, V) * ao;
  return c;
}
`;
export const HEAD_GLSL = LAMPS + KEY_GLSL + HEAD_FS;
/** brows and lashes: q the point in the resting head, a the coverage out of the picture */
export const CARD_GLSL = `
uniform sampler2D tBrows;
uniform vec3 uHair;
float cardAlpha(vec2 uv, bool lash) { float a = texture2D(tBrows, uv).r; return lash ? smoothstep(.10, .75, a) : a * .92; }
`;
