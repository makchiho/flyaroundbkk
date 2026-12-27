// Surfaces of the market: corrugated roofs patched and rusted sheet by sheet, canvas, shutters and stalls full of goods, asphalt, plastered
// walls. One shader for all of it; the vertex layout is that of the old town's kit (oldtown/mk.js). Patterns are filtered and fade with distance.
import * as THREE from 'three';
import { mat } from '../../engine.js';
import { COMMON } from '../../glsl.js';
export const S = {
  paint: 0, // plaster or concrete under paint; panel.x: 0 weathered .. 1 kept clean
  sheet: 1, // corrugated roofing, texture x along the ridge, y up the slope; panel: length of the slope, seed; second colour: what it is patched with
  cement: 2, // the same in heavy fibre cement, older and mossier
  canvas: 3, // tarpaulin and umbrellas, the sun shines through; second colour: stripes, panel.x: their width (0 none)
  stall: 4, // front of a row of stalls; panel: width of one, height; colour: frame
  box: 5, // cooling unit with its fan on the front
  steel: 6,
  ground: 7, // panel.x: 0 asphalt, 1 concrete slabs, 2 floor under a roof, 3 pavers
  sign: 8, // a line of the sign sheet; texture 0..1; panel: line, 1 = glows after dark
  shutter: 9,
  lamp: 10, // burns after dark; panel.x: 1 = by day as well
  leaf: 11,
  cloth: 12, // clothes on hangers, stirring a little
  goods: 13, // heaps and rows of small things; panel: size of one, seed
  clock: 14,
  glass: 15,
  solar: 16,
  board: 18, // what is above the stalls: panels, stacked goods, cloth, each stall its own; panel as for stall
  clean: 20, // sheet roofing of a building that is looked after
  deck: 19, // bare concrete roof: every column leaves its stain
  slot: 21, // the slot under a vent: dark by day, the light of the stalls shines out after dark
  hall: 17, // wall of a shed or a low house: panels, a strip of windows; panel: width of a bay, height
}; // prettier-ignore
const v = (x) => ({ value: x });
export const uni = {
  tSign: v(null),
  uOpen: v(1),
  uLate: v(0),
  uRing: v(Array.from({ length: 8 }, () => new THREE.Vector4(1e6, 0, 1e6, 1))),
};
const VS = `
attribute vec4 aN, aC, aD, aW;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn; size and lean; tint and seed
#endif
#ifdef WALK
uniform float uOpen;
#endif
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;  // panel, surface, seed
void main() {
  vec3 p = position, n = normalize(aN.xyz);
  vC = vec4(aC.rgb * aC.rgb, aC.a);
  vD = vec4(aD.rgb * aD.rgb, aD.a);
  vW = aW.xy;
  vE = vec4(aW.zw, aN.w, 0.);
#ifdef INST
  vE.w = iC.w;
  if (min(aC.r, min(aC.g, aC.b)) > .998) vC.rgb = iC.rgb;
  else if (max(aC.r, max(aC.g, aC.b)) < .002) {  // a second tint, made from the seed
    vec3 k = abs(fract(iC.w * 7.31 + vec3(0., .67, .33)) * 6. - 3.) - 1.;
    vC.rgb = mix(vec3(fract(iC.w * 13.7)), clamp(k, 0., 1.), .55 * fract(iC.w * 3.7)) * (.1 + .6 * fract(iC.w * 29.3));
  }
  if (aN.w > 11.5 && aN.w < 12.5) {
    float w = uTime * 1.3 + iC.w * 40. + p.x * 2.;
    p.z += sin(w) * .035 * clamp(1.9 - p.y, 0., 1.);
  }
  float q = cos(iA.w), r = sin(iA.w);
  p *= iB.xyz;
  n = normalize(n / max(abs(iB.xyz), vec3(1e-4)));
  float qc = cos(iB.w), qs = sin(iB.w);
  p = vec3(p.x, p.y * qc - p.z * qs, p.y * qs + p.z * qc);
  n = vec3(n.x, n.y * qc - n.z * qs, n.y * qs + n.z * qc);
  p = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  n = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
#endif
#ifdef WALK
  // the crowd from afar: to and fro along the way it faces
  float s = uTime * (.6 + .5 * fract(iC.w * 17.)) + iC.w * 97., L = 9.;
  s = abs(mod(s, 2. * L) - L) - L * .5;
  p.xz += vec2(q, -r) * s;
  if (fract(iC.w * 53.) > uOpen) p = vec3(0., -9., 0.);  // gone home
#endif
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;
const FS = `
uniform sampler2D tSign;
uniform vec4 uBand;  // near models are solid up to x and gone at y; stand-ins appear between z and w
uniform float uOpen, uLate;  // share of the stalls that are open; how far into the evening
uniform vec4 uRing[8];  // the lit lane: stretches from xy to zw (world x, z)
varying vec3 vP, vN;
varying vec4 vC, vD;
varying vec2 vW;
flat varying vec4 vE;
vec3 bump(vec3 N, float h) {  // tilts N by the slope of a height h (metres) that varies over the picture
  vec3 x = dFdx(vP), y = dFdy(vP), a = cross(y, N), b = cross(N, x);
  float d = dot(x, a);
  vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(d) * N - g);
}
// what things in a market are coloured (a table: as a chain of choices it cost the compiler of Windows seconds, wherever a colour is asked for)
const vec3 DYE[16] = vec3[16](vec3(.55, .05, .05), vec3(.62, .30, .04), vec3(.70, .52, .10), vec3(.10, .28, .12), vec3(.04, .22, .28), vec3(.05, .10, .30), vec3(.24, .07, .24), vec3(.60, .18, .26),
  vec3(.62, .60, .55), vec3(.62, .60, .55), vec3(.035, .035, .04), vec3(.035, .035, .04), vec3(.42, .33, .22), vec3(.16, .17, .19), vec3(.22, .11, .05), vec3(.36, .44, .50));
vec3 dye(float h) { return DYE[int(clamp(floor(h * 16.), 0., 15.))] * (.7 + .6 * fract(h * 16.)); }
// light of the lamps along the lane, after dark
float lane(vec3 P) {
  float m = 1e6, q = 0.;
  for (int i = 0; i < 8; i++) {
    vec2 a = uRing[i].xy, b = uRing[i].zw - a, p = P.xz - a;
    float t = clamp(dot(p, b) / dot(b, b), 0., 1.);
    float l = length(p - b * t);
    if (l < m) m = l, q = t * length(b);
  }
  // a pool of light under every pair of lamps
  float w = abs(fract(q / 9.2 + .07) - .5) * 9.2;
  return 1.25 * smoothstep(26., 4., m) * exp(-max(P.y - 3., 0.) * .5) * (.35 + .95 * exp(-(w * w + (m - 6.) * (m - 6.) * .5) * .11));
}
// The colours one stall sells: white, black, and three dyes of its own that go together.
vec3 pal(float h, float s) {
  float i = floor(h * 6.), f = fract(h * 6.);
  vec3 c = i < 1. ? vec3(.56, .54, .49) : i < 2. ? vec3(.035, .034, .038) : dye(fract(s * 5.3 + min(i, 4.) * .137));
  float l = dot(c, vec3(.35, .5, .15));
  return mix(c, vec3(l) + vec3(.035, .02, .0), .30) * (.75 + .5 * f);
}
float box2(vec2 p, vec2 b) { p = abs(p) - b; return max(p.x, p.y); }
// Goods on the walls of a stall; p in metres; w: how many metres one pixel covers; a: 1 where a thing is, 0 for the wall behind it.
// No derivatives in here, and called in one place only: the compiler of Windows writes a function out wherever it is called, and five of
// these took it the best part of a minute
vec4 nsAt(vec2 p, float lod) { return textureLod(tNoise, p, lod); }
vec4 wares(vec2 p, float k, float s, float w) {
  float far = smoothstep(.06, .30, w), al = 0.;
  vec3 c = vec3(.050, .046, .042) * (.6 + .8 * h11(s * 77.)), m = (pal(fract(s * 7.7), s) + pal(fract(s * 3.1 + .3), s) + pal(fract(s * 11.3 + .6), s)) * .24 + .015;
  vec2 pa = vec2(0.);  // colour asked for: c becomes mix(pal * mul + add, alt, by) * post
  float mul = 0., by = 0., post = 1.;
  vec3 add = vec3(0.), alt = vec3(0.);
  bool dyed = false;
  if (k < .26) {  // clothes on two rails, seen edge-on: a sleeve catches the light, the fold behind it is dark
    float r = step(p.y, 1.22), top = mix(2.24, 1.14, r), x = (p.x + .02 * sin(p.y * 7. + s * 40.)) / .082 + s * 9., i = floor(x), f = fract(x);
    float g = floor(i / (3. + floor(5. * h11(s * 5. + r)))), h = h21(vec2(g, r + s * 31.)), len = .60 + .16 * h21(vec2(g, r + 3.)) + .10 * h21(vec2(i, r + 5.));
    if (p.y < top - .06 * abs(f - .5) && p.y > top - len) {
      dyed = true, pa = vec2(h, s), mul = (.30 + .85 * smoothstep(.0, .35, f) * (1. - .55 * smoothstep(.55, 1., f))) * (.7 + .6 * h21(vec2(i, 9.))) * (.85 + .3 * nsAt(p * vec2(1.9, .5) + s, WLOD(w, 1.9)).r) * (.75 + .3 * smoothstep(top - len, top, p.y));
      al = 1.;
    }
    if (abs(p.y - top - .05) < .012) c = vec3(.4), al = 1., dyed = false;
  } else if (k < .44) {  // shirts spread out one above the other, printed
    vec2 z = vec2(.56, .70), q = p / z + vec2(s * 3., .08), i = floor(q), u = (fract(q) - vec2(.5, .52)) * z;
    float h = h21(i + s * 41.), ax = abs(u.x), d = min(box2(u + vec2(0., .02), vec2(.165 - .02 * smoothstep(.1, .3, u.y), .27)), max(abs((ax - .19) * .8 + (u.y - .185) * .6) - .075, max(ax - .275, .10 - u.y)));
    d = max(d, .055 - length(vec2(u.x, u.y - .27)));  // the neck
    if (d < 0.) {
      vec2 v = u + vec2(0., .0);
      float l = length(v * vec2(1., 1.2)), pr = h21(i + 5.), pt = pr < .3 ? step(l, .085) : pr < .55 ? step(box2(v, vec2(.09, .065)), 0.) * step(.35, fract(v.y * 26.)) : pr < .75 ? step(box2(v, vec2(.08, .10)), 0.) * step(.45, nsAt(v * 2.3 + h * 9., WLOD(w, 2.3)).r) : 0.;
      dyed = true, pa = pt > .5 ? vec2(fract(h * 7.3 + .4), fract(s * 3.7)) : vec2(h, s), mul = pt > .5 ? 1. : (.80 + .25 * nsAt(u * 1.3 + h * 7., WLOD(w, 1.3)).g) * (1. - .35 * smoothstep(.10, .165, ax));
      add = vec3(.04 * step(.5, pt));
      post = 1. - .35 * smoothstep(-.012, .0, d);
      al = 1.;
    }
  } else if (k < .68) {  // shelves, each with its own sort of thing: folded cloth, jars, bowls, boxes, shoes
    float H = .36, y = p.y / H, j = floor(y), fy = fract(y) * H, hj = h21(vec2(j, s * 19.)), t = floor(hj * 5.);
    float cw = t < 1. ? .29 : t < 2. ? .105 : t < 3. ? .19 : t < 4. ? .20 : .24, x = p.x / cw + j * 3.7 + s * 11., i = floor(x), u = (fract(x) - .5) * cw, ax = abs(u), h = h21(vec2(i, j + s * 17.));
    c = vec3(.085, .065, .048) * (.4 + .9 * fy / H);
    if (h > .06) {
      float up = .10 + .17 * h21(vec2(i, j + 5.));
      if (t < 1.) {
        float l = floor(fy / .042), f = fract(fy / .042);
        if (fy < up && ax < .125 + .008 * h11(l + i)) dyed = true, pa = vec2(h21(vec2(i * 3. + floor(l * .7), j + s * 7.)), s), mul = (.45 + .65 * sqrt(f)) * (1. - .3 * smoothstep(.09, .13, ax)), al = 1.;
      } else if (t < 2.) {
        float b = up * .72, r = fy < b ? .040 : mix(.040, .016, smoothstep(b, b + .03, fy));
        if (fy < up + .03 && ax < r) dyed = true, pa = vec2(h, s), mul = .45 + .9 * smoothstep(1., .2, abs(u / r + .35)), add = vec3(.10 * step(abs(u / r + .45), .12)), alt = fy >= up ? vec3(.30, .22, .08) : vec3(.5, .47, .38), by = max(step(abs(fy - b * .5), b * .2) * step(.3, hj), step(up, fy)), al = 1.;
      } else if (t < 3.) {
        float n = 1. + floor(h * 3.), l = fy / .058, f = fract(l);
        if (l < n && ax < mix(.035, .078, sqrt(f))) dyed = true, pa = vec2(floor(h * 4.) / 4. + .05, s), mul = 1., alt = vec3(.46, .50, .44), by = .45, post = (.55 + .6 * smoothstep(1., .1, abs(u / .078 + .3))) * (.7 + .5 * f), al = 1.;
      } else if (t < 4.) {
        if (fy < up + .03 && ax < .088) dyed = true, pa = vec2(h, s), mul = (fy > up * .72 ? 1.15 : .85) * (1. - .5 * step(.080, ax)), alt = vec3(.52, .50, .44), by = step(box2(vec2(u, fy - up * .38), vec2(.045, up * .16)), 0.), al = 1.;
      } else {
        float sx = abs(ax - .055), sh = fy - .012 - .055 * smoothstep(.052, .0, sx) - .02 * h;
        if (sh < 0. && sx < .048) dyed = true, pa = vec2(h, s), mul = (.6 + 5. * fy) * (1. - .4 * smoothstep(.03, .048, sx)), alt = vec3(.5), by = step(fy, .016), al = 1.;
      }
    }
    if (fy > H - .028) c = vec3(.27, .20, .13) * (.8 + .4 * h11(j + s * 9.)), al = 1., dyed = false;
    else {
      float sh = mix(.35, 1., smoothstep(H - .03, H * .45, fy));
      c *= sh;
      post *= sh;
    }  // the shelf above keeps the light off
  } else if (k < .80) {  // bags and hats on hooks
    vec2 q = p / vec2(.31, .43) + vec2(.5 * floor(p.y / .43), 0.), i = floor(q), f = fract(q) - vec2(.5, .40);
    float h = h21(i + s * 23.), d = length(max(abs(f + vec2(0., .02)) - vec2(.20, .13) - .05 * step(.5, h) * vec2(1., -.6), 0.)) - .12;
    pa = vec2(fract(h * 3.3), s), alt = h < .5 ? vec3(.23, .11, .045) : vec3(.36, .29, .19), by = step(fract(h * 5.), .45);
    if (d < 0.) dyed = true, mul = 1., post = (.50 + .65 * smoothstep(-.4, .3, f.y - f.x * .6)) * (1. - .45 * step(abs(f.y - .06), .012)) * (1. - .4 * smoothstep(-.05, .0, d)), al = 1.;
    else if (abs(length((f - vec2(0., .22)) * vec2(1., .72)) - .15) < .020 && f.y > .14) dyed = true, mul = 1., post = .55, al = 1.;
  } else if (k < .88) {  // three tiers of plants: pots in the shade of their leaves
    float H = .70, y = p.y / H, j = floor(y), fy = fract(y) * H, x = p.x / .27 + j * .5 + s * 7., i = floor(x), u = (fract(x) - .5) * .27, h = h21(vec2(i, j + s * 5.));
    vec4 n = nsAt(p * 1.1 + s, WLOD(w, 1.1));
    c = vec3(.012, .017, .008) * (.6 + 1.6 * n.r);
    if (fy < .17 && abs(u) < mix(.062, .088, fy / .17)) c = (h < .55 ? vec3(.30, .12, .055) : h < .8 ? vec3(.035) : vec3(.42, .40, .36)) * (.55 + .7 * smoothstep(.09, -.05, u)) * (fy > .145 ? 1.25 : 1.), al = 1.;
    // three layers of leaves, small or broad after the kind of plant; the ones in front catch the light
    float big = mix(.055, .13, step(.5, h11(j * 3.7 + s * 53.)));
    for (int l = 0; l < 3; l++) {
      vec2 g = p / big + vec2(.37, .61) * float(l), gi = floor(g), o = h22(gi + float(l) * 17. + s * 9.), v = (fract(g) - .5 - (o - .5) * .5) * big;
      float t = (o.x - .5) * 3.2 + 1.2, z = h21(gi + 3.1 + float(l) * 5.);
      v = vec2(v.x * cos(t) + v.y * sin(t), v.y * cos(t) - v.x * sin(t));
      if (fy < .11 || z > .86 - .9 * smoothstep(.40, .68, fy) || length(v / vec2(.60, .21 + .1 * h)) > big) continue;
      vec3 lc = z < .06 && h > .4 ? dye(fract(h * 9.)) : mix(vec3(.040, .105, .024), h < .7 ? vec3(.085, .20, .040) : vec3(.20, .23, .07), z);
      c = lc * (.30 + .32 * float(l) + .25 * o.y) * (v.y > 0. ? 1.12 : .84) * (1. - .3 * smoothstep(.0016, .0, abs(v.y)));
      al = 1.;
    }
    m = vec3(.045, .085, .026);
  } else {  // pictures and lamps
    vec2 z = vec2(.50, .58), q = p / z + s, i = floor(q), f = abs(fract(q) - .5) * z, u = (fract(q) - .5) * z;
    float h = h21(i), hw = .15 + .08 * h, hh = .17 + .09 * fract(h * 5.);
    if (box2(u, vec2(hw, hh)) < 0.) c = h < .4 ? vec3(.20, .12, .05) : h < .7 ? vec3(.03) : vec3(.5, .47, .40), al = 1.;
    if (box2(u, vec2(hw, hh) - .022) < 0.) c = vec3(.50, .47, .40);
    if (box2(u, vec2(hw, hh) - .055) < 0.) {
      vec4 n = nsAt(u * 1.9 + h * 9., WLOD(w, 1.9));
      float sky = smoothstep(-.02, .03, u.y + .08 * (n.r - .5));
      c = mix(mix(dye(h), vec3(.07, .11, .05), .4), mix(vec3(.50, .33, .16), vec3(.18, .30, .42), fract(h * 11.)), sky) * (.7 + .6 * n.g);
    }
  }
  if (dyed) c = mix(pal(pa.x, pa.y) * mul + add, alt, by) * post;
  return vec4(mix(c, m, far), mix(al, .75, far));
}
// The keeper of a stall; q: metres from the middle of the feet, w: size of a pixel there. False where there is nobody. Painted on one plane, but
// rounded by its shading: hair of four kinds, a face that looks about and blinks, a collar, sometimes an apron or a cap.
float noise1(float x) { float i = floor(x), f = x - i; f *= f * (3. - 2. * f); return mix(h11(i), h11(i + 1.), f); }
float oval(vec2 p, vec2 r) { return (length(p / r) - 1.) * min(r.x, r.y); }
bool keeper(vec2 q, float h, float w, out vec3 c) {
  float she = step(.42, fract(h * 5.3)), tick = uTime * .11 + h * 40., turn = (noise1(tick) - .5) * .05, H = mix(1.60, 1.49, she) + .10 * fract(h * 3.7);
  q.x -= .02 * (noise1(tick * .7 + 9.) - .5);  // from one foot to the other
  float ax = abs(q.x), y = q.y - H, slope = .20 + .30 * ax, t = clamp((y + .30) / .10, 0., 1.);
  float wide = y > -.30 ? mix(.215, .06, t * t) : mix(mix(.165, .145, she), .205, smoothstep(-.62, -.30, y)) + .035 * she * smoothstep(-.70, -.92, y);
  vec2 p = vec2(q.x - turn * .5, y + .112);
  float face = oval(p, vec2(.074 - .012 * smoothstep(.0, -.10, p.y), .106)), hairs = fract(h * 11.7);
  float cap = oval(p - vec2(-turn * .3, .014), vec2(.089, .108)), mane = 1.;
  if (she > .5 && hairs < .6) mane = max(abs(q.x) - .094 + .02 * smoothstep(-.12, -.36, y), max(y + .08, -y - mix(.24, .40, step(.3, hairs))));
  if (she > .5 && hairs >= .6) mane = oval(p - vec2(.02, .122), vec2(.04, .034));  // a bun
  float ear = oval(vec2(abs(p.x) - .077, p.y + .004), vec2(.012, .024)), neck = max(ax - .043, abs(y + .235) - .07);
  float tor = max(ax - wide, max(y + .205, -y - .98));
  vec2 a = vec2(ax - .205, y + .33), d = vec2(.035, -.27), a2 = a - d, d2 = vec2(-.10, -.17);
  float sleeve = length(a - d * clamp(dot(a, d) / dot(d, d), 0., 1.)) - .047, fore = length(a2 - d2 * clamp(dot(a2, d2) / dot(d2, d2), 0., 1.)) - .034;
  float all_ = min(min(min(face, cap), min(mane, ear)), min(min(neck, tor), min(sleeve, fore)));
  if (all_ > 0.) return false;
  vec3 sk = mix(vec3(.46, .27, .17), vec3(.25, .135, .08), fract(h * 7.)), sh = pal(fract(h * 13.), fract(h * 3.1)), dark = mix(vec3(.020, .015, .012), vec3(.20, .19, .18), step(.88, fract(h * 23.)));
  float fine = smoothstep(.010, .003, w), e = w * .7 + .0008;
  // what lies behind first
  c = dark * .6;
  if (neck < 0.) c = sk * (.55 + .2 * smoothstep(-.19, -.26, y));
  if (tor < 0. || sleeve < 0.) {
    float r = clamp(ax / max(wide, .05), 0., 1.), fold = sin(q.y * 34. + q.x * 21. + h * 50.) * sin(q.x * 47. + q.y * 9.);
    if (tor >= 0. || (sleeve < 0. && ax > .185)) { r = clamp(abs(sleeve + .047) / .047, 0., 1.); c = sh * (1.02 - .5 * r * r); if (y < -.50) c = sk * (1. - .45 * r * r); }
    else {
      c = sh * (1.06 - .55 * r * r * r) * (1. + .07 * fold * fine);
      float cut = y + .205 + .055 * sqrt(max(1. - ax * ax / .0036, 0.));  // the neckline, and buttons or a print below it
      if (ax < .06 && cut > 0.) c = sk * .85;
      else if (ax < .075 && cut > -.014) c = sh * .72;
      if (fract(h * 31.) < .4 && ax < .004 && y < -.27) c *= mix(1., .6, fine);
      if (y < -.36 && fract(h * 17.) > .55) { c = ax < .15 ? pal(fract(h * 29.), .3) * (.95 - .4 * r * r) : c; if (abs(y + .60) < .05 && ax < .09) c *= .85; }
      if (y > -.30) c *= .72 + .28 * smoothstep(.0, .09, length(vec2(q.x, y + .17)));  // below the chin
    }
  }
  if (fore < 0.) c = sk * (1.03 - .5 * pow(clamp((fore + .034) / .034, 0., 1.), 2.));
  if (mane < 0. && (face > 0. || hairs >= .6)) c = dark * (1. + .8 * smoothstep(.3, 1., sin(q.x * 160. + 2. * sin(y * 20.))) * fine);
  if (ear < 0. && !(she > .5 && hairs < .6)) c = sk * .75;
  if (cap < 0.) c = dark * (1. + 1.3 * pow(max(1. - abs(p.y - .075 - p.x * .3) / .03, 0.), 2.));
  if (face < 0.) {
    float line = .058 + .012 * sin(p.x * 40. + h * 30.) - 3.2 * p.x * p.x * (1. - she * .5);
    if (p.y < line) {
      vec2 f = vec2(p.x - turn, p.y);  // the features move over the face as the head turns
      float fx = abs(f.x), blink = step(.965, fract(uTime * .23 + h * 9.));
      c = sk * (1.10 - .50 * pow(abs(p.x) / .074, 2.4) - .16 * smoothstep(-.05, -.10, p.y));
      c += sk * .10 * smoothstep(.022, .0, length(vec2(fx - .036, f.y + .026)));
      vec3 mark = c;
      mark *= 1. - .22 * smoothstep(.014, .004, length(vec2(fx - .031, (f.y - .016) * 1.4)));
      float eye = oval(vec2(fx - .031, f.y - .004), vec2(.0145, mix(.0062, .0014, blink)));
      mark = mix(mark, vec3(.50, .47, .43), smoothstep(e, -e, eye) * (1. - blink));
      mark = mix(mark, vec3(.015), smoothstep(e, -e, length(vec2(fx - .031, f.y - .004)) - .0058) * step(eye, 0.) * (1. - blink));
      mark = mix(mark, vec3(.03, .02, .015), smoothstep(e * 1.2, -e, abs(f.y - .010 + 9. * (fx - .031) * (fx - .031)) - .0011) * step(abs(fx - .031), .016));
      mark = mix(mark, dark * 1.6 + sk * .08, .85 * smoothstep(e, -e, oval(vec2(fx - .031, f.y - .026 + 6. * (fx - .031) * (fx - .031)), vec2(.018, mix(.0036, .0022, she)))));
      mark *= 1. - .30 * smoothstep(.006, .001, abs(length(vec2(f.x, (f.y + .026) * 1.2)) - .011)) * step(f.y, -.026);
      mark *= 1. + .16 * smoothstep(.007, .0, fx) * step(-.026, f.y) * step(f.y, .012);
      float lips = oval(vec2(f.x, f.y + .056 - 2.4 * f.x * f.x), vec2(.024, mix(.0058, .0070, she)));
      mark = mix(mark, sk * mix(vec3(.86, .60, .56), vec3(1.05, .52, .50), she), .8 * smoothstep(e, -e, lips));
      mark *= 1. - .5 * smoothstep(e, -e, abs(f.y + .056 - 2.4 * f.x * f.x) - .0008) * step(fx, .022);
      c = mix(c, mark, max(fine, .55));
    }
  }
  if (she < .5 && hairs > .74 && p.y > .040 && cap < 0.) c = pal(fract(h * 41.), .6) * (1. - .4 * pow(abs(p.x) / .09, 2.)) * (p.y < .052 ? .6 : 1.);  // a cap
  c *= .96 + .10 * smoothstep(-.6, 0., y);
  return true;
}
void main() {
  float d = length(uCam - vP);
  if (uBand.y > 0. || uBand.w > 0.) {
    float g = ign();
    if (uBand.y > 0. && g < smoothstep(uBand.x, uBand.y, d)) discard;
    if (uBand.w > 0. && g >= smoothstep(uBand.z, uBand.w, d)) discard;
  }
  vec3 N = normalize(vN), V = (uCam - vP) / d;
  int m = int(vE.z + .5);
  bool back = dot(N, V) < 0.;
  if (back) N = -N;
  vec3 a = vC.rgb, e = vec3(0.);
  vec2 E = vE.xy, fw = vec2(length(vec2(dFdx(vW.x), dFdy(vW.x))), length(vec2(dFdx(vW.y), dFdy(vW.y)))) + 1e-5;
  vec3 dPx = dFdx(vP), dPy = dFdy(vP);
  float dWx = dFdx(vW.x), dWy = dFdy(vW.x);
  // one derivative within a branch and the compiler of Windows works out both sides of it, always: so they are all taken up here
  vec4 dPw = vec4(dFdx(vW) * vec2(.3, .07), dFdy(vW) * vec2(.3, .07));
  float lampA = ns(vP.xz * .035).g, lampB = ns(vP.xz * .045).g;
  float ro = .8, me = 0., f0 = .04, ao = 1., near = 1. - smoothstep(40., 160., d);
  vec2 side = abs(N.y) > .7 ? vP.xz : vec2(vP.x * -N.z + vP.z * N.x, vP.y);
  vec4 n = ns(side * .047 + vP.zx * .013), g = ns(side * .41);
  float under = 0.;  // light of the tubes below the roofs
  float worn = m == 20 ? .22 : 1.;
  if (m == 20) m = 1;
#ifdef STALL  // 4: a stall one looks into; 18: a row of them from afar, flat. By itself, for the compiler of Windows: see js/lm/split.js
  {
    bool row = m == 18;
    float bw = E.x, H = E.y, id = floor(vW.x / bw), x = vW.x - id * bw;
    float s = row ? fract(h11(id * 2.71 + vC.a * 255. * 3.3 + 11.) + E.y * .37) : fract(h11(id * 1.37 + vC.a * 255. * 7.1 + 3.) + vE.w);
    float w = max(fw.x, fw.y), late = max(uOpen, vD.a > .9 ? uLate * .8 : 0.), open = row ? 1. : step(h11(s * 91.7), late);
    vec3 U = normalize(vec3(-N.z, 0., N.x) + vec3(1e-5, 0., 0.)), r = vec3(dot(-V, U), -V.y, max(dot(V, N), .03));
    if (dot(dPx, U) * dWx + dot(dPy, U) * dWy < 0.) r.x = -r.x;
    // first what is to be seen where, then the goods themselves: hung: those at the very front, wall: those behind (x, y, kind, seed)
    vec4 hung = vec4(0.), wall = vec4(0.);
    vec3 c = vec3(0.), h = vec3(x, vW.y, 0.);
    float dim = 1., wide = w, dp = 1., front_ = 0., k18 = h11(s * 57.);
    bool goods = false, hangs = false, bulb = false;
    if (row) {
      wall = vec4(vW, k18 < .3 ? .5 : .1, s);
      goods = k18 < .5;
      dim = .55;
    } else if (open > .5) {
      dp = 1.5 + .7 * h11(s * 23.);
      float kind = h11(s * 17.3), tx = (r.x > 0. ? bw - x : x) / max(abs(r.x), 1e-3), tz = dp / r.z,
            ty = (r.y > 0. ? H - vW.y : vW.y) / max(abs(r.y), 1e-3), t = min(tx, min(ty, tz));
      vec3 h0 = vec3(x, vW.y, 0.);
      h = h0 + r * t;
      wide = w * 1.2;
      if (t == tz) wall = vec4(h.xy, kind, s), goods = true;
      else if (t == tx) wall = vec4(h.z + (r.x > 0. ? 5. : 9.), h.y, fract(kind + .37 * step(.5, h11(s * 31.))), fract(s * 3.3)), goods = true, dim = .9;
      else c = r.y > 0. ? vec3(.16) : vec3(.20, .19, .18) * (.8 + .4 * nsAt(h.xz * .4, WLOD(w, .4)).r);
      float fine = 1. - smoothstep(.06, .16, w);
      // the keeper, behind a counter with heaps on it
      float tb = .68 + .14 * h11(s * 3.), c0 = h11(s * 8.) < .5 ? .08 : bw * (.12 + .4 * h11(s * 5.)), c1 = min(bw - .08, c0 + bw * (.40 + .30 * h11(s * 6.))), tt;
      vec3 k3;
      tt = .95 / r.z;
      if (h11(s * 61.) < .42 && tt < t && w < .12) {
        vec2 q = h0.xy + r.xy * tt - vec2(mix(c0, c1, .3 + .4 * h11(s * 9.)), 0.);
        if (keeper(q, h11(s * 71.), w * 1.4, k3)) c = k3 * 1.1, h = h0 + r * tt, t = tt, goods = false;
      }
      tt = (vW.y - tb) / max(-r.y, 1e-3);
      vec2 ct = h0.xz + r.xz * tt;
      if (r.y < 0. && vW.y > tb && tt < t && ct.y < .62 && ct.x > c0 && ct.x < c1) {
        vec2 q = ct / vec2(.21, .155), i = floor(q), f = fract(q) - .5;
        float hq = h21(i + s * 47.), ln = length(f * vec2(1., .9));
        c = mix(vec3(.24, .20, .15), pal(fract(hq * 3.1), fract(s * 9.1)) * (1.15 - 1.4 * dot(f, f)) * (.75 + .5 * h21(floor(ct / .034) + hq)), mix(.7, step(ln, .44) * step(.08, hq), fine));
        goods = false;
        h = h0 + r * tt;
      } else if (vW.y < tb && x > c0 && x < c1) {  // its front: a skirt of cloth, or shelves
        front_ = 1.;
        dim = .55 + .45 * smoothstep(0., .3, vW.y);
        goods = h11(s * 12.) >= .55;
        wall = vec4(vW.x, vW.y + .02, .5, fract(s * 9.1));
        wide = w;
        c = pal(h11(s * 15.), s) * .8 * (.62 + .30 * sin(vW.x * 41. + 2. * n.r) * fine + .3 * vW.y / tb) * dim;
        h = vec3(x, vW.y, 0.);
      }
      // things hung at the very front, in the open part of the stall
      bool tee = kind < .44;
      float col = floor(vW.x / .56), hh = h21(vec2(col, 7. + s * 13.)), low = H - .24 - (tee ? .70 : hh < .35 ? .43 : .86), s5 = fract(s * 5.7);
      if (h11(s * 19.) < .7 && hh < .62 && vW.y > low && vW.y < H - .22) {
        hung = vec4(vW.x - (tee ? s5 * 1.68 : 0.), vW.y - H + .24 + (tee ? 2.044 : 2.15), tee ? .3 : .7, s5);
        hangs = true;
      }
      bulb = t == tz;
    }
    // (one after the other, not two calls)
    for (int i = hangs ? 0 : 1; i < 2; i++) {
      if (i == 1 && !goods) break;
      vec4 q = i == 0 ? hung : wall, g4 = wares(q.xy, q.z, q.w, i == 0 ? w : wide);
      if (i == 1) c = g4.rgb * dim;
      else if (g4.a > mix(.5, ign(), smoothstep(.05, .2, w))) { c = g4.rgb * .9; front_ = 1.; h = vec3(x, vW.y, 0.); break; }
    }
    if (row) {
      vec3 c1 = mix(dye(h11(s * 7.)), vC.rgb, .45);
      float edge = pulse(vW.x / bw, 0., .02, fw.x / bw);
      a = k18 < .5 ? c : k18 < .62 ? mix(c1, vec3(.55), pulse(vW.x / .3, 0., .5, fw.x / .3) * .6) : k18 < .8 ? c1 * .7 : vC.rgb * .6;
      a *= (.55 + .5 * n.r) * (1. - .5 * edge) * mix(1., .5, smoothstep(.9, 1.6, vW.y));
      ro = .8;
      ao = .3;
    } else if (open > .5) {
      float fine = 1. - smoothstep(.06, .16, w);
      // two bulbs below the ceiling, more light on what is near them, dusk in the corners
      vec3 l1 = h - vec3(bw * .28, H - .42, .75), l2 = h - vec3(bw * .74, H - .42, .75);
      float L = .30 + 1.35 / (1. + 2.6 * dot(l1, l1)) + 1.35 / (1. + 2.6 * dot(l2, l2)), deep = clamp(h.z / dp, 0., 1.);
      L *= mix(.55, 1., smoothstep(-.1, .9, h.y)) * (1. - .35 * smoothstep(.75, 1., deep) * smoothstep(.3, .0, min(h.x, bw - h.x)));
      vec3 warm = mix(vec3(1., .72, .42), vec3(.94, 1., .96), step(.58, h11(s * 7.7)));
      e = c * (uSkyCol * (.34 * (1. - .7 * deep) + .22 * front_) + warm * L * mix(1.45, 1.05, uNight));
      if (min(length(l1.xy), length(l2.xy)) < .05 && bulb) e += warm * 1.5;
      a = c * mix(.2, .8, front_);
      ao = mix(.10, .50, front_);
      // posts, and a strip of cloth or a board across the top
      float edge = min(x, bw - x), val = H - .22 - .025 * abs(sin(vW.x * 19.)) * step(.5, h11(s * 14.));
      if (edge < .055) { a = vC.rgb * (.55 + .5 * sin(edge / .055 * 3.1)); e *= .12; ao = .6; }
      else if (vW.y > val) {
        vec3 v1 = pal(h11(s * 16.), fract(s * 1.7)), v2 = vec3(.52, .50, .45);
        a = h11(s * 14.) > .5 ? mix(v1, v2, step(.5, fract(vW.x / .24)) * fine + .5 * (1. - fine)) : vC.rgb * .9;
        a *= .75 + .3 * n.r;
        e = a * warm * .22;
        ao = .5;
      } else if (vW.y > val - .10) e *= .35 + .65 * (val - vW.y) / .10;  // its shadow
    } else {  // roller shutter
      float y = vW.y / .10, k2 = 1. - smoothstep(.2, .7, fw.y / .10);
      a = mix(vec3(.30, .31, .32), h11(s * 5.) < .3 ? vec3(.10, .20, .30) : h11(s * 5.) < .5 ? vec3(.30, .28, .20) : vec3(.34), .6) * (.72 + .3 * textureGrad(tNoise, vec2(vW.x * .3, vW.y * .07) + s, dPw.xy, dPw.zw).r);
      a *= 1. - .35 * k2 * pulse(y, 0., .28, fw.y / .10);
      if (x < .08 || x > bw - .08) a *= .5;
      ro = .5;
      me = .3;
      ao = .6;
    }
    under = row ? .55 : open > .5 ? .25 : .7;
  }
#else
  if (m == 1 || m == 2) {
    if (back) {  // seen from the alley: purlins, sheets, a clear sheet here and there, tubes along the ridge
      float cell = floor(vW.x / 1.9), clear = step(.90, h11(cell + E.y * 57.)) * (m == 2 ? 1. : .4), pu = pulse(vW.y / 1.05, 0., .07, fw.y / 1.05);
      a = mix(vec3(.17, .155, .14), vC.rgb, .35) * (.7 + .5 * n.r) * (1. - .5 * pu);
      a *= 1. - .25 * pulse(vW.x / .18, 0., .4, fw.x / .18);
      e = clear * (1. - pu) * vec3(.80, .88, .80) * (uSkyCol * .30 + uSunCol * max(uSun.y, 0.) * .10);
      ao = .22;
      under = 1.;
      ro = .7;
    } else {
      float big = m == 2 ? 1. : 0., L = max(E.x, 1.);
      vec2 c = m == 2 ? vec2(1.02, 1.35) : vec2(.76, 2.4), q = vW / c, id = floor(q), f = fract(q);
      float k = 1. - smoothstep(.45, 1.5, max(fw.x / c.x, fw.y / c.y)), h = h21(id + floor(E.y * 991.)), h2 = h21(id.yx + 17.3 + floor(E.y * 613.));
      vec4 r = ns(vec2(vW.x * .33 + E.y * 11., vW.y * .045)), s = ns(vW * vec2(.055, .09) + E.y * 7.), t = ns(vP.xz * .012);
      float up = clamp(vW.y / L, 0., 1.);
      // each sheet has aged in its own way
      a *= mix(1., .80 + .40 * h, mix(.35, 1., k)) * (.80 + .40 * s.r) * (.86 + .28 * t.g);
      float rust = smoothstep(.50, .78, r.r * .55 + s.g * .45 + .10 * (1. - up)) * (1. - .75 * big) * worn;
      a = mix(a, vec3(.150, .072, .036) * (.7 + .6 * r.g), rust * .58);
      // sheets that have been replaced
      float odd = step(.95, h2) * mix(.35, 1., k) * worn;
      a = mix(a, h < .4 ? vec3(.36, .37, .37) : h < .6 ? vec3(.24, .10, .05) : h < .8 ? vD.rgb : vec3(.52, .50, .45), odd * .85);
      // black moss in the gutters, pale dust under the ridge
      float moss = smoothstep(.42, .70, s.b * .6 + g.r * .4 + .22 * (1. - up) + .10 * big);
      a = mix(a, vec3(.030, .032, .024), moss * (.30 + .28 * big) * worn);
      a = mix(a, a * 1.25 + .02, smoothstep(.55, 1., up) * n.g * .5);
      // corrugation, laps and screws
      float pi2 = m == 2 ? .177 : .076 * 2., wv = vW.x / pi2 * 6.2832, kw = 1. - smoothstep(.15, .5, fw.x / pi2);
      vec3 T = normalize(dFdx(vP) * dFdy(vW.y) - dFdy(vP) * dFdx(vW.y) + 1e-6);  // along the ridge
      N = normalize(N + T * cos(wv) * .42 * kw);
      a *= 1. - .16 * kw * (.5 - .5 * sin(wv));
      a *= 1. - .45 * k * pulse(q.y, 0., .022, fw.y / c.y) - .22 * k * pulse(q.x, 0., .02, fw.x / c.x);
      ro = mix(.52, .86, clamp(big + rust + moss, 0., 1.)) + .12 * h;
      me = .25 * (1. - big) * (1. - rust) * step(.0, .1);
      f0 = .045;
    }
  } else if (m == 3) {
    if (E.x > 0.) a = mix(a, vD.rgb, pulse(vW.x / E.x, 0., .5, fw.x / E.x));
    vec4 r = ns(vW * .23 + vE.w * 7.);
    float dirt = smoothstep(.45, .8, r.r * .6 + n.g * .4);
    a *= (.86 + .2 * r.g) * (1. - .30 * dirt);
    N = bump(N, (r.b - .5) * .035 * near);
    ro = .62;
    // sun through the cloth
    float thru = max(dot(-N, uSun), 0.);
    if (thru > 0. && uSunCol.g > .01) e += a * sqrt(a) * uSunCol * thru * .42 * shadow(vP - N * .3, -N);
    if (back) under = .8;
    e += a * uNight * uLate * vec3(1., .70, .42) * .62 * (back ? 1. : .8) * lane(vP);
  } else if (m == 19) {
    vec2 q = vW / 10.5, i = floor(q), f = fract(q) - .5 - (h22(i) - .5) * .3;
    float l = length(f * (1. + .5 * (ns(vP.xz * .11).rg - .5))) * 10.5, z = ns(vP.xz * .035).r, h = h21(i);
    a *= (.75 + .45 * n.r) * (.85 + .3 * g.g);
    a = mix(a, vec3(.23, .205, .17), .7 * smoothstep(.50, .92, z * .85 + .2 * g.r + .6 * h * smoothstep(5., .5, l) + .8 * (ns(vP.xz * .009).g - .5)));
    a *= 1. - .75 * smoothstep(1.3, .5, l);
    ro = .9;
  } else if (m == 5) {
    a *= .82 + .3 * n.r;
    vec2 q = (vW - vec2(.44, .32)) / .27;
    float l = length(q), k = 1. - smoothstep(.05, .2, fw.x);
    if (E.x > .5) a = mix(a, vec3(.035) + .10 * pulse(l * 5., 0., .25, fw.x * 18.) + .06 * step(.8, abs(sin(atan(q.y, q.x) * 1.5 + uTime * 9. * uOpen))), step(l, 1.) * k);
    a = mix(a, a * vec3(.55, .45, .36), .5 * smoothstep(.5, .8, g.r));
    ro = .55;
  } else if (m == 6) {
    a *= .8 + .35 * n.r;
    a = mix(a, vec3(.16, .07, .035), .5 * smoothstep(.62, .82, g.g * .6 + n.b * .4));
    ro = .45;
    me = .2;
    under = .5;
  } else if (m == 7) {
    vec2 p = vP.xz;
    vec4 r = ns(p * .11), q = ns(p * 1.7), z = ns(p * .021 + .4);
    a *= (.78 + .30 * r.r) * (.86 + .24 * z.g) * mix(1., .84 + .32 * q.a, near);
    a = mix(a, a * .52, smoothstep(.60, .78, r.g * .7 + z.b * .3) * .7);  // spills, tyre marks
    if (E.x > .5 && E.x < 1.5) {
      vec2 c = vW / 3., w = fw / 3.;
      a *= mix(1., .90 + .2 * h21(floor(c)), 1. - smoothstep(.3, 1., max(w.x, w.y)));
      a *= 1. - .45 * max(pulse(c.x, 0., .012, w.x), pulse(c.y, 0., .012, w.y));
    } else if (E.x > 2.5) {
      vec2 c = vW / vec2(.6, .3);
      c.x += .5 * mod(floor(c.y), 2.);
      vec2 w = fw / vec2(.6, .3);
      a *= mix(1., .82 + .34 * h21(floor(c)), 1. - smoothstep(.3, 1., max(w.x, w.y)));
      a *= 1. - .3 * max(pulse(c.x, 0., .04, w.x), pulse(c.y, 0., .06, w.y));
    }
    // litter, gum, patches
    vec2 lt = p * 6., li = floor(lt);
    float bit = step(.988, h21(li)) * step(length(fract(lt) - .3 - .4 * h22(li)), .10 + .16 * h21(li + 7.)) * near;
    a = mix(a, vec3(.4, .38, .33) * (.4 + h21(li + 3.)), bit * .8);
    if (E.x > 1.5 && E.x < 2.5) { under = 1.; ao = .30; }
    ro = .86;
  } else if (m == 8) {
    float row = floor(E.x + .5), col = floor(row / 32.);
    row -= col * 32.;
    vec2 uv = vec2((clamp(vW.x, .004, .996) + col) * .5, 1. - (row + 1. - clamp(vW.y, .02, .98)) / 32.);
    vec4 t = texture2D(tSign, back ? vec2((1. - clamp(vW.x, .004, .996) + col) * .5, uv.y) : uv);
    a = t.rgb * t.rgb * (.85 + .2 * n.r);
    e = a * E.y * (uNight * uLate * 2.2);
    ro = .5;
    under = .3;
  } else if (m == 9) {
    float k = 1. - smoothstep(.2, .7, fw.y / .1);
    a *= (.75 + .35 * n.r) * (1. - .35 * k * pulse(vW.y / .1, 0., .3, fw.y / .1));
    ro = .5;
    me = .25;
  } else if (m == 10) {
    e = a * (uNight * mix(uLate, 1., step(1.5, E.x)) * 3.2 + E.x * .5 * (1. - uNight));
    ro = .3;
  } else if (m == 11) {
    vec4 l = ns(side * 1.7 + vP.y * .4 + vE.w * 3.);
    if (abs(dot(N, V)) < .5 * ns(side * 3.1 + vP.yx * 1.3).b * near) discard;
    a *= .40 + 1.9 * l.r * l.g;
    N = normalize(N + (l.rgb - .5) * 1.4 * near);
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .16;
    ro = .7;
  } else if (m == 12) {
    vec4 r = ns(vec2(vW.x * 1.1, vW.y * .10) + vE.w * 13.);
    a *= .72 + .5 * r.r;
    if (h11(vE.w * 91. + floor(vW.x * 8.)) > .72) a = mix(a, a.gbr * .8 + .05, pulse(vW.y / .11, 0., .4, fw.y / .11));
    N = bump(N, (r.g - .5) * .05 * near);
    ro = .9;
    under = .7;
  } else if (m == 13) {
    float z = max(E.x, .04);
    vec2 q = vW / z, id = floor(q), f = fract(q) - .5;
    float k = 1. - smoothstep(.25, .9, max(fw.x, fw.y) / z), h = h21(id + floor(vE.w * 97. + E.y * 31.)), sd = floor(vE.w * 97. + E.y * 31.);
    if (vD.a > 0. && dot(vD.rgb, vec3(1.)) > .02) a = mix(mix(a, vD.rgb, .4) * .7, mix(a, vD.rgb, h) * (1.15 - 1.5 * dot(f, f) * 1.6), k);
    else {  // the same ware lies in patches, on a cloth that shows between the pieces
      float ln = h11(sd + .5) < .5 ? length(f) : max(abs(f.x) * 1.12, abs(f.y)), it = smoothstep(.47, .40, ln) * step(.09, h);
      vec3 c = pal(h21(floor(id / vec2(4., 3.)) + sd), fract(vE.w * 7.3 + E.y)) * (.75 + .45 * h);
      a = mix(mix(a, vec3(dot(a, vec3(.33))), .5) * .55, c * (1.2 - 2. * dot(f, f)), mix(.75, it, k));
    }
    N = normalize(N + vec3(f.x, 0., f.y) * .8 * k);
    ro = .55;
    under = .8;
  } else if (m == 14) {  // dial: numerals as strokes, two hands
    vec2 q = vW;
    float l = length(q), w = fw.x, t = uHour();
    vec3 ink = vec3(.02);
    a = mix(vec3(.72, .70, .64), a, smoothstep(.93 - w, .93 + w, l));
    float an = atan(q.x, q.y) / 6.2832, tick = pulse(an * 12. + .5, .5 - .045 / max(l, .2), .5 + .045 / max(l, .2), w / max(l, .1) * 1.9);
    float mask = tick * smoothstep(.66 - w, .66 + w, l) * smoothstep(.88 + w, .88 - w, l);
    vec2 h1 = vec2(sin(t * .5235988), cos(t * .5235988)), h2 = vec2(sin(fract(t) * 6.2832), cos(fract(t) * 6.2832));
    float a1 = dot(q, h1), b1 = abs(q.x * h1.y - q.y * h1.x), a2 = dot(q, h2), b2 = abs(q.x * h2.y - q.y * h2.x);
    mask = max(mask, smoothstep(.055 + w, .055 - w, b1) * step(-.10, a1) * step(a1, .50));
    mask = max(mask, smoothstep(.035 + w, .035 - w, b2) * step(-.14, a2) * step(a2, .78));
    a = mix(a, ink, mask);
    e = a * uNight * step(l, .93) * 1.3;
    ro = .3;
  } else if (m == 15) {
    a = mix(vec3(.02, .03, .035), vC.rgb, .3);
    vec2 q = fract(vW / 1.4);
    float fr = max(pulse(vW.x / 1.4, 0., .05, fw.x / 1.4), pulse(vW.y / 1.4, 0., .05, fw.y / 1.4));
    a = mix(a, vec3(.5), fr);
    vec2 rm = floor(vP.xz / 6.);
    e = vec3(1., .82, .58) * uNight * (.05 + .16 * h21(rm + 3.)) * (1. - fr) * step(h21(rm + floor(vP.y / 4.1)), uLitP * .45);
    ro = mix(.08, .5, fr);
    f0 = .10;
  } else if (m == 21) {
    // one length of alley after another, tubes and bulbs; most go out when the stalls close
    float s = floor(dot(vP.xz, vec2(.131, .097))), h = h21(vec2(s, floor(dot(vP.xz, vec2(-.121, .163)))));
    a *= .6 + .6 * n.r;
    e = mix(vec3(1., .66, .34), vec3(.80, .95, 1.), step(.62, h)) * uNight * (.10 + 1.1 * step(h, uOpen * .75 + uLate * .22)) * (.5 + .7 * g.r);
    ro = .9;
  } else if (m == 16) {
    vec2 q = vW / vec2(1., 1.65);
    a = vec3(.026, .030, .040) * (.8 + .4 * h21(floor(q)));
    a = mix(a, vec3(.42), .8 * max(pulse(q.x, 0., .04, fw.x), pulse(q.y, 0., .03, fw.y / 1.65)));
    ro = .18;
    f0 = .06;
  } else if (m == 17) {
    vec2 q = vec2(vW.x / E.x, vW.y / E.y), w = fw / E;
    vec2 f = vec2(fract(q.x), q.y);
    float win = clamp((f.x - .12) / w.x + .5, 0., 1.) * clamp((.88 - f.x) / w.x + .5, 0., 1.) * clamp((f.y - .58) / w.y + .5, 0., 1.) * clamp((.82 - f.y) / w.y + .5, 0., 1.);
    a *= (.80 + .28 * n.r) * (1. - .25 * pulse(q.x, 0., .025, w.x)) * (1. - .3 * smoothstep(.25, .0, q.y) * g.r);
    // four panes by two in steel frames, some with paper or blinds behind them; streaks below the sill
    vec2 p = vec2((f.x - .12) / .76 * 4., (f.y - .58) / .24 * 2.), pw = w * vec2(5.26, 8.33);
    float bars = max(pulse(p.x, 0., .07, pw.x), pulse(p.y, 0., .07, pw.y)), h = h21(floor(p) + floor(q.x) * 7. + floor(E.x * 13.));
    a *= 1. - .22 * step(q.y, .57) * smoothstep(.1, .55, q.y) * smoothstep(.45, .75, ns(vec2(vW.x * .7, vW.y * .05)).r) * step(.1, f.x) * step(f.x, .9);
    vec3 gl = mix(vec3(.022, .032, .036), h < .85 ? vec3(.26, .25, .21) : vec3(.10, .16, .17), step(.70, h) * .8);
    a = mix(a, mix(gl, vec3(.30, .31, .30), bars), win);
    e = win * (1. - bars) * uNight * mix(vec3(1., .78, .48), vec3(.82, .95, 1.), step(.6, h11(floor(q.x) + 3.))) * (.35 + .5 * h) * step(h11(floor(q.x) + 7.), uLitP * .5);
    N = normalize(N + (vec3(h, h21(floor(p) + 3.7), h) - .5) * .05 * win);
    ro = mix(.8, mix(.09, .5, bars), win);
    f0 = mix(.04, .08, win);
  } else {  // paint
    float run = smoothstep(.50, .80, ns(vec2(side.x * .37, side.y * .035)).r) * (1. - abs(N.y)) * (1. - E.x);
    a *= (.86 + .22 * n.r) * (1. - .08 * smoothstep(.5, .75, g.g));
    a = mix(a, a * vec3(.52, .49, .43), .60 * run);
    a = mix(a, vec3(.05, .05, .04), .35 * smoothstep(.62, .85, n.b * .6 + g.r * .4) * (1. - .7 * E.x));
    e = a * vC.a * uNight * mix(uLate, 1., .4) * vec3(1., .74, .44) * 1.35;  // floodlit
    ro = .82;
    under = .3;
  }
#endif
  vec3 c = lit(a, N, vP, ro, me, f0, ao) + e;
  // tubes under the roofs by day, lamps along the lane after dark
  if (under > 0.) {
    float day = (1. - uNight) * uOpen, nt = uNight * uLate, ln = nt > .001 ? lane(vP) : 0.;
    float sp = .55 + .9 * lampA, low = exp(-max(vP.y - 4., 0.) * .8);
    c += a * under * low * (day * vec3(1., .92, .78) * .85 * sp + nt * vec3(1., .72, .44) * 1.5 * ln * sp + uNight * vec3(.8, .95, 1.) * .05 * uOpen);
  } else if (m != 1 && m != 2 && uNight * uLate > .001) c += a * uNight * uLate * vec3(1., .72, .44) * 1.1 * lane(vP) * (.55 + .9 * lampB);
  gl_FragColor = vec4(c, 1.);
}
`;
const HOUR = 'uniform float uHr;\nfloat uHour() { return uHr; }\n';
export const uHr = v(10.5);
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
// band: [solid to, gone at, first seen at, solid from] in metres from the eye; zeros switch an end off
export function paint({ inst = false, walk = false, stall = false, band = [0, 0, 0, 0] } = {}) {
  const o = { side: 2, defines: { ...(inst && { INST: 1 }), ...(walk && { WALK: 1 }), ...(stall && { STALL: 1 }) } },
    u = { ...uni, uHr, uBand: v(new THREE.Vector4(...band)) };
  const pre = 'uniform float uTime;\n';
  return [mat(pre + VS, COMMON + HOUR + FS, u, o), mat(pre + VS, DEPTH, u, o)];
}
// how many stalls are open, and how late it is
const step = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
export function clock(h) {
  uHr.value = h;
  uni.uOpen.value = 0.12 + 0.84 * step(6, 9.5, h) * (1 - step(17.6, 19.6, h));
  uni.uLate.value = h > 12 ? step(16.8, 18.6, h) * (1 - 0.35 * step(22, 24, h)) : 0.65 * (1 - step(1, 6, h));
}
