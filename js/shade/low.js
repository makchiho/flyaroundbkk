// Walls of the low city: shophouse rows, houses, warehouses, temple halls. Each string is the body of one branch of building() in facade.js.
// The layout sums (lay, unit keys, styles) are written twice, here in GLSL and below in JavaScript, so that js/mod/signs.js can hang
// awnings, cages and air conditioners exactly where the painted wall expects them.

import { TEMPLE_ROOF } from '../th/kit/roofs.js';
import { CITY } from '../city.js';
import { NINE, ACROSS, DOWN, WIDES } from '../mod/boardgrid.js';
import { SHEETS, THATCH, TILE_INK, SHEET_INK, FIRMS, SHOWN } from '../th/houses/rules.js';
import { OPENING } from './opening.js';
import { ROOF_FORM } from './box.js';
import { HIGH } from '../th/houses/bays.js';

// The street of neon signs, east and north in metres (Yaowarat Road in Bangkok, where js/lm/yaowarat hangs its signs along it); empty if
// the city has none.
export const YAOWARAT = CITY.neon || [];
// The old town: here nearly every mid-sized footprint is a row of shophouses.
export const TOWN = CITY.oldTown || [0, 0, 0];

// ---- the same layout for JavaScript ----
export { rnd, unitKey, owner, HIGH, lay } from '../th/houses/bays.js';
// 1 while the scene is measured from another point than the middle of Bangkok (js/land/frame.js): then nothing here is in its old town
export const away = { value: 0 };
export const inTown = (x, z) => !away.value && Math.hypot(x - TOWN[0], z + TOWN[1]) < TOWN[2];
export const isShop = (k, s, H, x, z) =>
  k === 0 ||
  (k === 2 && (s < 0.5 || H < 19 || inTown(x, z))) ||
  (k === 1 && inTown(x, z)) ||
  (k === 5 && H > 6 && (inTown(x, z) || s < 0.5));
// which walls of a box face the street: the short ends of a single deep unit, the long sides of a row
export const isFront = (box, face, L, W) => !box || (L < 23 && W < 9 && L > W * 1.35 ? face < 2 : face > 1 || W > 12);
// how far the neon street reaches: west, east, north, south in the scene
const BOX = [
  Math.min(...YAOWARAT.map((p) => p[0])) - 35,
  Math.max(...YAOWARAT.map((p) => p[0])) + 35,
  Math.min(...YAOWARAT.map((p) => -p[1])) - 35,
  Math.max(...YAOWARAT.map((p) => -p[1])) + 35,
];
// Along the neon street every wall that looks on to the street is a shop front, whatever the building behind it.
// x, z is the middle of the wall, nx, nz the way it faces.
export function onYaowarat(x, z, nx, nz) {
  if (away.value || x < BOX[0] || x > BOX[1] || z < BOX[2] || z > BOX[3]) return false;
  let best = 99,
    f = 0;
  for (let i = 1; i < YAOWARAT.length; i++) {
    const [ax, ay] = YAOWARAT[i - 1],
      [bx, by] = YAOWARAT[i],
      ex = bx - ax,
      ez = ay - by,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (z + ay) * ez) / (ex * ex + ez * ez))),
      dx = ax + ex * t - x,
      dz = ez * t - ay - z,
      d = Math.hypot(dx, dz);
    if (d < best) ((best = d), (f = (dx * nx + dz * nz) / (d || 1)));
  }
  return best < 19 && f > 0.6;
}
// st: the style of the house, see js/th/houses/rules.js
export const upperStyle = (r, town, H, st = 0) =>
  st === 1 || st === 2
    ? 4
    : st === 5
      ? r < 0.6
        ? 6
        : 5
      : town && H < 11.5
        ? r < 0.5
          ? 4
          : r < 0.66
            ? 0
            : r < 0.8
              ? 1
              : r < 0.92
                ? 2
                : 3
        : r < 0.24
          ? 0
          : r < 0.44
            ? 1
            : r < 0.66
              ? 2
              : r < 0.76
                ? 3
                : r < 0.81
                  ? 4
                  : r < 0.89
                    ? 5
                    : 6;

const f = (x) => Number(x).toFixed(1);
const NEON = YAOWARAT.length
  ? `const vec2 YAO[${YAOWARAT.length}] = vec2[${YAOWARAT.length}](${YAOWARAT.map((p) => `vec2(${f(p[0])}, ${f(-p[1])})`).join(', ')});
bool onYaowarat(vec2 p, vec2 n) {
  if (uAway > .5 || p.x < ${f(BOX[0])} || p.x > ${f(BOX[1])} || p.y < ${f(BOX[2])} || p.y > ${f(BOX[3])}) return false;
  float best = 99., f = 0.;
  for (int i = 0; i < ${YAOWARAT.length - 1}; i++) {
    vec2 e = YAO[i + 1] - YAO[i], q = p - YAO[i], g = e * clamp(dot(q, e) / dot(e, e), 0., 1.) - q;
    float d = length(g);
    if (d < best) {
      best = d;
      f = dot(g, n) / max(d, .01);
    }
  }
  return best < 19. && f > .6;
}
// neon light spilling from there on to the walls that face it
vec3 neonSpill(vec3 P, vec3 N) {
  if (uAway > .5 || uNight < .02 || P.x < ${f(BOX[0] - 50)} || P.x > ${f(BOX[1] + 50)} || P.z < ${f(BOX[2] - 50)} || P.z > ${f(BOX[3] + 50)}) return vec3(0.);
  float run = 0.;
  vec4 near = vec4(1., 0., 1e9, 0.);  // the way to the street, how far, how far along it
  for (int i = 0; i < ${YAOWARAT.length - 1}; i++) {
    vec2 e = YAO[i + 1] - YAO[i], q = P.xz - YAO[i];
    float l = length(e), t = clamp(dot(q, e) / (l * l), 0., 1.);
    vec2 g = e * t - q;
    float d = length(g);
    near = d < near.z ? vec4(g, d, run + t * l) : near;
    run += l;
  }
  float best = near.z, along = near.w;
  vec2 to = near.xy / max(best, .01);
  float n = ns(vec2(along * .013, .37)).r, m = ns(vec2(along * .031, .71 + P.y * .004)).g;
  vec3 c = mix(vec3(1., .10, .05), vec3(1., .56, .12), smoothstep(.38, .62, n));
  c = mix(c, vec3(.12, .95, .42), smoothstep(.60, .72, m) * .7);
  float face = .15 + .85 * max(dot(N.xz, to), 0.), patch_ = .35 + 1.3 * smoothstep(.40, .66, ns(vec2(along * .055, P.y * .02)).b);
  return c * face * patch_ * uNight * .22 * exp(-max(best - 9., 0.) / 5.) * (.35 + exp(-pow((P.y - 8.) / 6., 2.)));
}`
  : `bool onYaowarat(vec2 p, vec2 n) { return false; }
vec3 neonSpill(vec3 P, vec3 N) { return vec3(0.); }`;
export const TOWN_FN = `uniform float uAway;
bool inTown(vec2 p) { return uAway < .5 && length(p - vec2(${f(TOWN[0])}, ${f(-TOWN[1])})) < ${f(TOWN[2])}; }
`;
export const IN_TOWN = `${TOWN_FN}// the roof of a plain temple hall: glazed tiles that have seen many rains, a narrow border; e: metres to the edge. The same tones as tiers() in js/th/houses/halls.js
${TEMPLE_ROOF}
vec3 templeTiles(float s3, float e, vec2 q) {
  vec3 a = s3 < .45 ? vec3(.27, .11, .055) : s3 < .75 ? vec3(.22, .088, .05) : vec3(.18, .155, .11);
  a = mix(a, a * vec3(.66, .78, .85), smoothstep(.42, .62, ns(q * .09 + s3 * 7.).r));
  a = mix(a, vec3(.33, .22, .13), .45 * smoothstep(.50, .70, ns(vec2(q.x * .9, q.y * .12)).g));
  a = mix(a, s3 < .75 ? vec3(.085, .135, .075) : vec3(.28, .15, .06), smoothstep(.85, .6, e));
  return mix(a, vec3(.36, .26, .11), smoothstep(.22, .10, e));
}`;
// what the painted walls share with the real ones of js/th/houses: colours, weather, rooms, shops, signs
export const LOW_BASE = `
uniform sampler2D tShop, tBoard;  // shop interiors and shop signs, drawn on canvases by js/mod/signs.js
uint uh(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352dU;
  x ^= x >> 15;
  x *= 0x846ca68bU;
  x ^= x >> 16;
  return x;
}
float uf(uint key, uint n) { return float(uh(key + n * 0x9e3779b9U) >> 8) / 16777216.; }
uint unitKey(float seed, float l, float face, float i) {
  return (uint(floor(seed * 61.)) * 73856093U) ^ (uint(floor(l * 50. + .5)) * 19349663U) ^ (uint(face) * 83492791U) ^
         (uint(max(i, 0.)) * 0x9e3779b1U);
}
// units along the wall, their width, ground floor height, upper floor height
float owner(float seed, float l, float face, float i, float n, float H) {
  float a = floor(i * .5) * 2.;
  return H > 6.2 && a + 1.5 < n && uf(unitKey(seed, l, face, a), 50U) < (H > 9.5 ? .33 : .2) ? a : -1.;
}
vec4 lay(float l, float H) {
  float n = max(1., floor(l / 4.1 + .5)), g = H < 5.2 ? max(H - .5, 2.6) : 3.9, m = floor((H - g) / 3.25 + .5);
  return vec4(n, l / n, g, m < 1. ? max(H - g, .5) : (H - g) / m);
}
${IN_TOWN}
bool isShop(float k, float s, float H, vec2 p) {
  if (k < .5) return true;
  if (k < 1.5) return inTown(p);
  if (k < 2.5) return s < .5 || H < 19. || inTown(p);
  return k > 4.5 && k < 5.5 && H > 6. && (s < .5 || inTown(p));
}
bool isFront(bool box, float face, float L, float W) {
  return !box || (L < 23. && W < 9. && L > W * 1.35 ? face < 1.5 : face > 1.5 || W > 12.);
}
int upperStyle(float r, bool town, float H, float st) {
  if (st > .5 && st < 2.5) return 4;
  if (abs(st - 5.) < .5) return r < .6 ? 6 : 5;
  if (town && H < 11.5) return r < .5 ? 4 : r < .66 ? 0 : r < .8 ? 1 : r < .92 ? 2 : 3;
  return r < .24 ? 0 : r < .44 ? 1 : r < .66 ? 2 : r < .76 ? 3 : r < .81 ? 4 : r < .89 ? 5 : 6;
}
// antialiased interval and rectangle
float span(float x, float a, float b, float w) { return clamp(min(x - a, b - x) / w + .5, 0., 1.); }
float lines(float x, float half_, float w) { return pulse(x + half_, 0., 2. * half_, w); }  // lines centred on whole numbers
float rect(vec2 p, vec4 r, vec2 w) { return span(p.x, r.x, r.z, w.x) * span(p.y, r.y, r.w, w.y); }
// how much of a temple gable is gilded: tendrils mirrored about the middle and a pointed frame with its figure. p: metres from the middle and up, h: height
float tendrils(vec2 p, float h, float w) {
  vec2 c = vec2(abs(p.x), p.y) * 4.6;
  float aa = w * 6. + .05, web = mix(smoothstep(-aa, aa, sin(c.x + 1.9 * sin(c.y * .8)) * sin(c.y + 1.7 * sin(c.x * .9)) + .12), .56, smoothstep(.05, .22, w));
  float nic = abs(p.x) / .52 + abs(p.y - h * .34) / (h * .26 + .2);
  web = mix(web, 1., smoothstep(1.25 + w, 1.25, nic) * smoothstep(1., 1. + w, nic));
  return web * (1. - .8 * smoothstep(1. + w, 1., nic) * smoothstep(.5, .5 + w, nic));
}
vec3 house_paint(float r) {
  r *= 13.;
  return r < 1.    ? vec3(.74, .69, .56)
         : r < 2.  ? vec3(.72, .58, .38)
         : r < 3.  ? vec3(.64, .64, .61)
         : r < 4.  ? vec3(.80, .64, .36)
         : r < 5.  ? vec3(.50, .70, .55)
         : r < 6.  ? vec3(.78, .54, .47)
         : r < 7.  ? vec3(.44, .63, .74)
         : r < 8.  ? vec3(.79, .78, .73)
         : r < 9.  ? vec3(.74, .70, .46)
         : r < 10. ? vec3(.48, .47, .45)
         : r < 11. ? vec3(.68, .44, .28)
         : r < 12. ? vec3(.71, .62, .55)
                   : vec3(.33, .58, .55);
}
vec3 wood_paint(float r) {
  return r < .22   ? vec3(.10, .22, .16)
         : r < .40 ? vec3(.26, .13, .06)
         : r < .54 ? vec3(.12, .24, .32)
         : r < .68 ? vec3(.44, .32, .18)
         : r < .84 ? vec3(.38, .44, .38)
                   : vec3(.55, .50, .40);
}
// timber: teak and red wood under oil, paint or thirty rainy seasons
vec3 timber(float r) {
  return r < .30   ? vec3(.24, .13, .07)
         : r < .55 ? vec3(.32, .25, .185)
         : r < .72 ? vec3(.17, .10, .065)
         : r < .84 ? vec3(.36, .22, .12)
         : r < .92 ? vec3(.26, .34, .30)
                   : vec3(.42, .47, .50);
}
// colour of the light in an upstairs room: tungsten, fluorescent, and now and then pink, green or shrine red
vec3 roomLight(float r) {
  return r < .50   ? vec3(1., .70, .36)
         : r < .82 ? vec3(.80, .94, 1.)
         : r < .89 ? vec3(1., .30, .62)
         : r < .94 ? vec3(.42, 1., .62)
         : r < .97 ? vec3(1., .16, .08)
                   : vec3(.45, .55, 1.);
}
// what is seen through an upstairs window: curtains by day, a lamp and a bright ceiling after dark. q runs 0..1 over the window
vec3 upstairs(vec2 q, vec3 d, float r, float sunny) {
  float a = h11(r * 173. + .1), b = h11(r * 61. + .2), c = h11(r * 29. + .3), on = step(h11(r * 347. + .4), uLitP * .74) * uNight;
  vec2 h = q + d.xy * vec2(.35, .45);
  float cur = smoothstep(.46, .50, abs(h.x - .5) + a * .42) * step(.25, b);
  float fold = .8 + .2 * sin(h.x * 70. + a * 9.);
  vec3 cloth = mix(vec3(.62, .57, .47), c < .5 ? vec3(.36, .42, .48) : vec3(.56, .30, .26), step(.55, c)) * fold;
  vec3 wal = mix(vec3(.34, .33, .30), vec3(.24, .30, .30), c) * (1. - .5 * step(h.y, .12));
  vec3 o = mix(wal * .30, cloth, cur) * (uSkyCol * .30 + uSunCol * sunny * .16);
  // now and then somebody stands between the lamp and the curtain
  float who = h11(r * 733. + .5), px = .5 + (h11(r * 91.) - .5) * .5 + .05 * sin(uTime * .21 + r * 90.);
  vec2 b2 = vec2(q.x - px, q.y - .52) * vec2(1.5, 1.);
  float body = max(smoothstep(.095, .080, length(b2 * vec2(1., .82))), smoothstep(.17, .15, length(vec2(b2.x, max(b2.y + .30, 0.) + max(-.62 - b2.y, 0.)))));
  on *= 1. - .72 * body * step(who, .22);
  float lamp = .30 + .95 * smoothstep(.15, 1.1, h.y) + .9 * exp(-14. * dot(h - vec2(.5, .97), h - vec2(.5, .97)));
  vec3 lc = roomLight(b);
  return o + mix(vec3(.55), cloth * 1.1, cur) * lc * lamp * on * (.55 + .9 * a);
}
vec4 shopCell(vec2 c, vec2 q, vec2 gx, vec2 gy) {
  q = clamp(q, .006, .994);
  vec4 t = textureGrad(tShop, (c + vec2(q.x, 1. - q.y)) / vec2(8., 4.), gx / vec2(8., 4.), gy / vec2(8., 4.));
  return vec4(pow(t.rgb / max(t.a, .02), vec3(2.2)), t.a);
}
// a shop behind its opening: painted back wall, goods along both sides, a layer standing part-way in, tubes on the ceiling.
// p metres from the lower left corner, sz the room, d the slope of the view ray per metre of depth
vec3 shopIn(vec2 p, vec3 sz, vec2 d, float ty, float r, vec2 gx, vec2 gy) {
  vec2 e = vec2(abs(d.x) < 1e-4 ? 1e-4 : d.x, abs(d.y) < 1e-4 ? 1e-4 : d.y), t = (step(0., e) * sz.xy - p) / e;
  float z = min(sz.z, min(t.x, t.y));
  vec2 h = p + d * z, g = 1. / sz.xy, c = vec2(mod(ty, 8.), floor(ty / 8.));
  gx *= g;
  gy *= g;
  vec3 col;
  float tube = 0.;
  if (z >= sz.z - 1e-3)
    col = shopCell(c, h * g, gx, gy).rgb;
  else if (t.x < t.y)
    col = shopCell(c, vec2(fract(z / sz.z * 1.3 + .1), h.y * g.y), gx, gy).rgb * .72;
  else if (d.y < 0.) {
    vec2 q = vec2(h.x, z) / .4;
    float ch = mod(floor(q.x) + floor(q.y), 2.);
    col = mix(vec3(.30, .27, .23), r < .5 ? vec3(.42, .40, .36) : vec3(.20, .22, .20), ch * (1. - smoothstep(.1, .4, length(gx))));
    col += .25 * shopCell(c, vec2(h.x * g.x, .25), gx, gy).rgb;
  } else {
    col = vec3(.55, .55, .52);
    tube = span(h.x, sz.x * .5 - .055, sz.x * .5 + .055, .05) * step(.35, fract(z / 1.9 + .2));
  }
  float shade = .45 + .55 * exp(-z * .16);
  float zf = mix(.45, 1.5, r);
  if (zf < z) {
    vec4 m = shopCell(c + vec2(0., 2.), (p + d * zf) * g, gx, gy);
    col = mix(col, m.rgb * 1.05, m.a);
    tube *= 1. - m.a;
  }
  col *= shade;
  // the shop's own light by day and night, and daylight falling in from the street
  vec3 lc = ty == 2.   ? vec3(1.25, .92, .42)
            : ty == 14. ? vec3(1.0, .35, .85)
            : ty == 10. || ty == 7. ? vec3(1.15, .76, .42)
            : r < .62  ? vec3(.88, 1., .98)
                       : vec3(1.08, .86, .56);
  vec3 o = col * (uSkyCol * .40 * exp(-z * .26) + lc * mix(.21, .95, uNight));
  return o + lc * tube * mix(.8, 4., uNight);
}
vec4 signCell(float n, vec2 q, vec2 gx, vec2 gy) {  // the wide signs of js/mod/shopart.js
  vec2 c = vec2(mod(n, ${ACROSS}.), floor(n / ${ACROSS}. + .001)), k = vec2(${ACROSS}., ${DOWN}.);
  q = clamp(q, .004, .996);
  vec3 t = textureGrad(tBoard, (c + vec2(q.x, 1. - q.y)) / k, gx / k, gy / k).rgb;
  return vec4(pow(t, vec3(2.2)), 1.);
}
${NEON}
struct Wall {
  vec3 alb, N, emis, pane;  // pane replaces the lit surface where gl is 1
  float rough, metal, f0, ao, gl, dark;  // dark: 1 where a recess or ledge keeps the sun off
};
Wall bare(vec3 N) { return Wall(vec3(.5), N, vec3(0.), vec3(0.), .88, 0., .04, 1., 0., 0.); }
// what only shows from the pavement: grain of the plaster, hairline cracks, chips, and a surface that catches raking light
void grain(inout Wall w, vec3 P, vec3 N) {
  float d = length(uCam - P), near = 1. - smoothstep(16., 55., d);
  if (near <= 0.) return;
  vec3 T = vec3(N.z, 0., -N.x);
  vec2 q = mod(vec2(dot(P, T), P.y), 100.), px = vec2(d * .0011);
  vec4 a = textureLod(tNoise, q * .71, max(log2(px.x * .71 * 512.), 0.)), b = textureLod(tNoise, q * 2.9, max(log2(px.x * 2.9 * 512.), 0.));
  float g = (a.r - .5) * .55 + (b.g - .5) * .55;
  w.alb *= 1. + near * g * .55;
  float cr = abs(textureLod(tNoise, q * .09, 0.).b * .8 + a.g * .2 - .5), c = smoothstep(.0022 + px.x * .05, .0004, cr) * step(.47, textureLod(tNoise, q * .03, 0.).r);
  w.alb *= 1. - .55 * near * c * step(.6, w.rough);
  vec2 e = vec2(.004 + px.x, 0.);
  float l0 = max(log2(px.x * 1.3 * 512.), 0.), h = textureLod(tNoise, q * 1.3, l0).g;
  vec2 s = vec2(textureLod(tNoise, (q + e) * 1.3, l0).g - h, textureLod(tNoise, (q + e.yx) * 1.3, l0).g - h) / e.x;
  w.N = normalize(w.N - (T * s.x + vec3(0., s.y, 0.)) * .006 * near);
}
// Light falls on a surface in one place only, at the end of building() in facade.js. A compiler writes lit() out wherever it is called: from the
// fifteen places where a wall or a roof is finished that was two thirds of the largest program of the first picture. So whoever is done
// with a surface puts it down here and answers with what does not depend on the light.
Wall gWall;  // gl: the share of it that is not lit
vec3 gP, gSide;
float gLate = 0.;  // 1: a surface as it is, 2: a wall that gets its grain and the light of neon signs first
vec3 later(vec3 alb, vec3 N, vec3 P, float rough, float metal, float f0, float ao, float gl) {
  gWall = Wall(alb, N, vec3(0.), vec3(0.), rough, metal, f0, ao, gl, 0.);
  gP = P;
  gLate = 1.;
  return vec3(0.);
}
vec3 finish(Wall w, vec3 P, vec3 N) {
  gWall = w;
  gP = P;
  gSide = N;
  gLate = 2.;
  return w.emis;
}
// what became of it, lit
vec3 late() {
  vec3 c = gWall.pane * gWall.gl;
  if (gWall.gl >= .995) return gWall.pane;
  vec3 spill = vec3(0.);
  if (gLate > 1.5) {
    grain(gWall, gP, gSide);
    gShift = -gSide * 3. * step(.5, gWall.dark);  // looks up the shadow from inside the building, which is always shaded
    spill = gWall.alb * neonSpill(gP, gWall.N);
  }
  c += (lit(gWall.alb, gWall.N, gP, gWall.rough, gWall.metal, gWall.f0, gWall.ao) + spill) * (1. - gWall.gl);
  gShift = vec3(0.);
  return c;
}
vec3 mirror_(vec3 inner, vec3 n, vec3 V, vec3 P, float f0, float dark) {
  float F = mix(f0, 1., pow(1. - max(dot(n, V), .02), 4.));
  vec3 R = reflect(-V, n), rf = envMap(R, .05);
  float low = smoothstep(.50, .02, R.y);  // near the ground a window mirrors the houses opposite, not the sky
  rf = mix(rf, (uSkyCol * .16 + uSunCol * .02) * (.5 + ns(vec2(atan(R.x, R.z) * 2.5, R.y * 1.6)).r) + neonSpill(P, n) * .35, low * .85);
  return inner * (1. - F) + rf * F + uSunCol * pow(max(dot(n, normalize(V + uSun)), 0.), 600.) * 9. * F * (1. - dark);
}
// soot, black mould and rust. returns the wall colour after sixty monsoons
// one house was painted last year, the next one forty years ago: how much of the weather a wall shows, 1 on average
float aged(float s) { return .22 + 1.2 * abs(sin(s * 53.)); }
vec3 weather(vec3 a, float u, float v, float H, float s, float ledge, float amount) {
  amount *= aged(s);
  vec4 run = ns(vec2(u * .31 + s * 7., v * .018)), big = ns(vec2(u * .021 + s * 3., v * .031 + s)), g = ns(vec2(u * .37, v * .41 + s));
  float mould = smoothstep(.40, .74, run.r * .55 + big.g * .35 + .30 * smoothstep(H - 3.2, H + .4, v) + .14 * ledge);
  a *= 1. - .56 * amount * mould;
  a *= mix(vec3(1.), vec3(.86, .80, .70), smoothstep(.45, .75, big.r) * amount * .7);
  a *= .86 + .28 * g.b;
  a = mix(a, vec3(.36, .34, .31) * (.8 + .4 * g.r), smoothstep(.69, .74, g.g * .5 + big.b * .5) * .8 * amount);  // paint gone, render showing
  return a * mix(.62, 1., smoothstep(0., 1.1, v + g.r * .5));
}
`;
const glv = (a) => `vec3(${a.map((x) => Number(x).toFixed(3)).join(', ')})`;
export const LOW_FN = `${LOW_BASE}${ROOF_FORM}${OPENING}
const vec3 THATCH = ${glv(THATCH)};
const float SHEETS[14] = float[14](${SHEETS.map((x) => x.toFixed(2)).join(', ')});
const vec3 TILE_INK[5] = vec3[5](${TILE_INK.map(glv).join(', ')});
const int FIRMS[8] = int[8](${FIRMS.join(', ')});
const vec3 SHEET_INK[6] = vec3[6](${SHEET_INK.map(glv).join(', ')});
// sheets or tiles, and their colour: roofLook() in js/th/houses/rules.js
bool palm(float k, float st) { return abs(k - 1.) < .5 && st > 11.5; }  // huts and bars by the beach: thatch where no sheets are
bool roofLook(float k, float st, float s, float W, out vec3 ink) {  // W: nobody tiles a roof wider than 13 m over shops, but for merchants' houses
  float r = h11(s * 71.3 + .7), kd = h11(s * 33.7 + .3);
  bool sheet = (k > 4.5 && k < 5.5) || k > 7.5 ? true : abs(k - 1.) < .5 ? r < SHEETS[int(min(st, 13.))] : k < .5 ? (abs(st - 2.) < .5 ? W > 30. : r < .7 || W > 13.) : r < .5;
  ink = sheet ? SHEET_INK[kd < .46 ? 0 : kd < .64 ? 1 : kd < .74 ? 2 : kd < .84 ? 3 : kd < .93 ? 4 : 5]
              : TILE_INK[abs(k - 1.) < .5 && abs(st - 4.) < .5 ? 2 : kd < .42 ? 0 : kd < .62 ? 1 : kd < .76 ? 2 : kd < .88 ? 3 : 4];
  if (!sheet && palm(k, st)) ink = THATCH * (.75 + .5 * kd);
  return sheet;
}

// Under the eaves and at the end of a pitched roof. The same colours as gables() and roof() in js/th/houses/parts.js
vec3 soffit(vec2 q, float k, float st, float s, vec4 dim, float dist) {
  vec4 fa;
  vec3 fb, ink;
  roofForm(k, st, s, dim.x, dim.y, dim.z, fa, fb);
  bool sheets = roofLook(k, st, s, dim.y, ink);
  float e = min(dim.x * .5 + fa.z * (fa.y > .49 ? .6 : 1.) - abs(q.x), dim.y * .5 + fa.z - abs(q.y));
  float w = length(fwidth(q)) + 1e-4, raft = 1. - .45 * pulse((dim.x > dim.y ? q.x : q.y) / .6, 0., .12, w / .6);
  vec3 c = sheets ? mix(ink, vec3(.40, .38, .35), .5) * .55 : palm(k, st) ? ink * .6 : timber(h11(s * 5.1)) * .8;
  // the board along the edge gives the roof its thickness
  return mix(c * raft, sheets || palm(k, st) ? ink * .85 : vec3(.52, .47, .40), smoothstep(.13 + w * .5, .13 - w * .5, e));
}
// what forty years of sun leave of the colour of timber: boards() in js/th/houses/shade.js in the middle
vec3 greyed(vec3 a) { return mix(a, vec3(dot(a, vec3(.4, .45, .15))) * vec3(1.05, 1., .95) + .035, .30); }
// is the bare side of a row painted like the house: kept() of js/th/houses/parts.js
bool kept(float s) { return uAfar > .5 && h11(s * 29.3 + 2.1) < .6; }
vec3 gableEnd(vec3 N, float u, float v, float k, float st, float s, vec4 dim, vec3 rc, float dist) {
  vec2 w = vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))) + 1e-4;
  float hs = h11(s * 57.), y = v - dim.z, top = dim.w * (1. - abs(u) * 2. / dim.y) - y, fine = 1. - smoothstep(120., 320., dist);
  bool house = abs(k - 1.) < .5 || (abs(k - 2.) < .5 && st > 3.5), shack = house && abs(st - 6.) < .5;
  bool plank = house && k < 1.5 && (abs(st - 3.5) < 1. || abs(st - 9.5) < 1. || abs(st - 8.) < .5 || abs(st - 2.) < .5 || st > 11.5) || (k < .5 && abs(st - 1.) < .5);
  vec3 a;
  if (plank) {
    float b = (k > .5 && h11(s * 77.) >= .3 ? v : u) / .19, id = floor(b);
    a = greyed(timber(h11(k < .5 ? s * 23. : s * 5.1)) * (.72 + .5 * h11(id + s * 17.))) * (.8 + .4 * ns(vec2(u * .3, v * .4)).r);
    a *= 1. - .5 * pulse(b, 0., .12, max(w.x, w.y) / .19) * mix(.3, 1., fine);
  } else if (shack || (k > 4.5 && k < 5.5) || k > 7.5) {
    vec3 col = shack || k > 7.5 ? vec3(.40, .38, .35) : hs < .30 ? vec3(.56, .57, .56) : hs < .52 ? vec3(.66, .61, .48) : hs < .72 ? vec3(.40, .53, .42) : hs < .90 ? vec3(.24, .37, .50) : vec3(.50, .27, .19);
    a = mix(col, rc, .18) * mix(.96, .80 + .36 * abs(fract(u / .2) - .5) * 2., 1. - smoothstep(.04, .13, w.x)) * (.86 + .22 * h11(floor(u / .8) + s * 9.));
    a = mix(a, vec3(.27, .12, .06), smoothstep(.52, .8, ns(vec2(u * .19 + s, v * .07)).g) * .8);
  } else if (k > 6.5) {  // temple halls: red lacquer behind a gilded web that grows out of the middle
    vec3 ground = h11(s * 6.3) < .7 ? vec3(.24, .035, .025) : vec3(.03, .12, .07);
    a = mix(ground, vec3(.62, .40, .11), tendrils(vec2(u, y), dim.w, w.x));
    a = mix(a, ground * .45, smoothstep(.55 + w.x, .55, top));  // the darker edge, and the gilded board along the slope
    a = mix(a, vec3(.60, .39, .11), smoothstep(.22 + w.x, .22, top));
  } else {
    a = house ? mix(house_paint(hs), vec3(.72, .70, .65), .35) : k < .5 ? mix(house_paint(h11(s * 47. + 1.)), vec3(.47, .45, .42), kept(s) ? .18 : .55) : mix(vec3(.78, .77, .74), house_paint(hs), .35);
    a = weather(a, u, v, dim.z + dim.w, s, 0., .7);
  }
  if (k < 5.5 && dim.y > 4.) {  // slats let the hot air out
    float yy = y - dim.w * .42, hole = span(abs(u), -1., .32, w.x) * span(yy, 0., .4, w.y);
    a = mix(a, vec3(.2, .19, .17) * (.5 + .7 * fract(yy / .1)), hole * (k > 4.5 ? 0. : 1.));
  }
  return a * mix(.55, 1., smoothstep(0., .9, top));  // the overhang keeps the sky off
}

vec3 shopWall(vec3 P, vec3 N, vec3 V, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float dist, float s, float k, float st,
              bool front, float face, bool rear) {
  Wall o = bare(N);
  vec2 gx = dFdx(vec2(u, v)), gy = dFdy(vec2(u, v));
  w = max(w, vec2(1e-3));
  bool town = inTown(P.xz);
  vec4 L = lay(wl, H);
  float bw = L.y, cx = (u / wl + .5) * L.x, i = clamp(floor(cx), 0., L.x - 1.), X = (cx - i) * bw;
  float g0 = L.z, fh = L.w;
  bool up = v > g0;
  float j = up ? 1. + floor((v - g0) / fh) : 0., Y = up ? fract((v - g0) / fh) * fh : v, hh = up ? fh : g0;
  uint key = unitKey(s, wl, face, i);
  float fine = 1. - smoothstep(140., 380., dist);
  vec2 d = dT.xy / max(dT.z, .09) * fine;                                                   // sideways travel of the view ray per metre in
  vec3 S = vec3(dot(uSun, T), uSun.y, dot(uSun, N));
  vec2 sd = S.z > .02 ? S.xy / S.z : vec2(0., 40.);                                         // the same for the sun, going out
  float sunny = max(S.z, 0.);

  // paint: some rows were done in one go, in others every owner chose
  bool same = h11(s * 19.3 + 4.) < .45;
  float pr = same ? h11(s * 31.7 + 2.) : uf(key, 1U);
  vec3 paint = house_paint(pr) * (.88 + .2 * uf(key, 2U));

  if (!front || H < 2.8) {
    // ---- blank party wall: render, brick showing through, drain pipes, the odd window, a faded painted advert ----
    // Behind a row (rear) every owner has a kitchen and a bathroom window on each floor and paint of his own. As in side(), js/th/houses/shops.js
    vec3 a = mix(house_paint(rear ? pr : h11(s * 47. + 1.)), vec3(.47, .45, .42), rear ? .22 : kept(s) ? .18 : .55);
    if (!rear && kept(s) && h11(s * 61.7) < .4) a *= mix(1., .5, clamp((.95 - v) / w.y + .5, 0., 1.));
    float gone = .60 + .17 * abs(sin(s * 40.)), br = smoothstep(gone, gone + .07, ns(vec2(u * .035 + s * 5., v * .05)).b * .8 + ns(vec2(u * .21, v * .23)).g * .2);
    float row = floor(v / .085), jt = max(pulse(v / .085, 0., .16, w.y / .085), pulse(u / .23 + .5 * mod(row, 2.), 0., .07, w.x / .23));
    vec3 brick = mix(vec3(.38, .17, .10), vec3(.46, .25, .15), h21(vec2(floor(u / .23 + .5 * mod(row, 2.)), row)));
    brick = mix(brick, vec3(.40, .37, .33), jt * .8);
    if (rear) br *= .45;
    else if (kept(s)) br = 0.;
    a = mix(a, mix(vec3(.36, .20, .14), brick, fine), br * .85);
    if (rear) a *= 1. - .3 * pulse(cx + .5, .47, .53, w.x / bw);
    a *= 1. - .35 * smoothstep(.0, .35, br) * smoothstep(.9, .5, br);  // the broken edge of the render
    a *= 1. - .16 * pulse((v - g0) / fh, 0., .035, w.y / fh);
    float wide = (wl - 2.) * .25, told = wl > 8. && (uAfar < .5 ? s > .86 && H > 7. : s > .6 && !rear && H - 1.4 - wide > 2.2) ? H - 1.2 - wide : 99.;
    if (told < 99.) {
      vec4 r = vec4(-wl * .5 + 1., told, wl * .5 - 1., H - 1.2);
      vec2 q = (vec2(u, v) - r.xy) / (r.zw - r.xy);
      if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.)
        a = mix(a, signCell(floor(h11(s * 7.) * ${WIDES}.), q, gx / (r.zw - r.xy), gy / (r.zw - r.xy)).rgb * .8, .72 * smoothstep(.62, .42, ns(vec2(u, v) * .12).r));
    }
    if (k < .5 && abs(st - 1.) < .5) {  // behind a front of timber the ends and the back are of boards as well
      float bd = v / .17, id = floor(bd);
      a = greyed(timber(rear && h11(s * 19.3 + 4.) >= .45 ? uf(key, 16U) : h11(s * 23.))) * (.72 + .5 * h11(id + s * 17.)) * (.8 + .4 * ns(vec2(u * .12 + id * .37, v * 1.9)).r);
      a *= 1. - .5 * pulse(bd, 0., .10, w.y / .17) * mix(.35, 1., fine);
    }
    a = weather(a, u, v, H, s, 0., !rear && kept(s) ? .85 : 1.15);
    bool each = rear || uAfar > .5;  // windows on every floor
    float fl = each && fh <= 2.2 ? g0 : fh, y0 = rear ? g0 - fl : each ? max(g0 - fl, 0.) : 1.;  // from floor to floor: of one storey lay() gives a strip of wall for the upper one
    vec2 cw = vec2(rear ? bw : 3.7, fl), c = vec2((u + wl * .5) / cw.x, (v - y0) / fl), ci = floor(c), cf = fract(c) * cw;
    float cr = h21(ci + s * 37.);
    vec4 r = rear ? vec4(.5, 1., bw * .56, 2.1) : each ? vec4(1.25, 1., 2.45, 2.1) : vec4(1.4, .5, 2.25, 1.5);
    if (rear && v < H - .8) {  // the louvre of the bathroom
      float lv = rect(cf, vec4(bw - 1.15, 1.75, bw - .55, 2.25), w);
      a = mix(a, vec3(.10, .11, .11) * (.7 + .6 * pulse(cf.y / .1, 0., .5, w.y / .1)), lv);
      a *= 1. - .35 * span(cf.x, bw - 1.2, bw - .5, .12) * step(cf.y, 1.75) * smoothstep(.1, 1.75, cf.y);
    }
    if (cr > (rear ? .12 : each ? .36 : .72) && (rear || !each || y0 + ci.y * fl + 2.2 < told) && (each || fh > 1.7 || mod(ci.y, 2.) < .5) && v < H - (each ? .8 : 1.2) && ci.y > -.5) {
      float win = rect(cf, r, w), fr = win - rect(cf, r + vec4(.06, .06, -.06, -.06), w);
      vec3 inn = upstairs((cf - r.xy) / (r.zw - r.xy), vec3(d, 1.), cr, sunny) * (.72 + .28 * pulse(cf.y / .1, 0., .7, w.y / .1));
      o.gl = win - fr;
      o.pane = mirror_(inn, N, V, P, .07, 0.);
      a = mix(a, vec3(.42, .42, .40), fr);
      if (each && !rear && abs(st - 1.) > .5 && h11(s * 83.1) < .6) {  // the slab over it, and its shade
        a *= 1. - .35 * rect(cf, vec4(r.x - .12, r.w - .35, r.z + .12, r.w + .06), w) * (1. - win);
        a = mix(a, vec3(.40, .385, .355), rect(cf, vec4(r.x - .12, r.w + .06, r.z + .12, r.w + .14), w));
      }
      a *= 1. - .5 * span(cf.x, r.x, r.z, .1) * smoothstep(1.4, 0., r.y - cf.y) * step(cf.y, r.y) * ns(vec2(u * 1.3, v * .1)).r;
    }
    if (rear && v < H - .8 && ci.y > .5) {  // below a window up there hangs the machine of the air conditioner, or the washing
      float hv = h21(ci * 1.3 + s * 71.), sq = (cf.x - .5) / .32;
      a = mix(a, vec3(.62, .62, .59) * mix(1., .35, smoothstep(.17, .15, length(cf - vec2(1.05, .68)))), rect(cf, vec4(.7, .45, 1.45, .92), w) * step(hv, .34));
      a = mix(a, house_paint(h21(vec2(floor(sq), ci.x) + s)) * 1.1, rect(cf, vec4(.5, .42, bw * .62, .98), w) * step(.7, hv) * pulse(sq, .06, .86, w.x / .32) * step(.25, h11(floor(sq) * 3.3 + ci.y + s)));
    }
    for (int q = 0; q < 2; q++) {
      float px = (h11(s * 71. + float(q) * 3.7) - .5) * wl * .9, pw = q == 0 ? .055 : .035, x = (u - px) / pw;
      float in_ = clamp((1. - abs(x)) * pw / w.x + .5, 0., 1.) * step(v, H - .5);
      a = mix(a, q == 0 ? vec3(.36, .47, .58) : vec3(.60, .59, .55), in_ * .9);
      a *= 1. - .45 * in_ * smoothstep(-.1, 1., x * sign(S.x + .001));
      a *= 1. - .30 * span(x, 1., 2.6, .4) * step(S.x, 0.);
    }
    o.alb = a;
    o.ao = mix(.55, 1., smoothstep(0., 3., v));
    return finish(o, P, N);
  }

  // ---- street front ----
  int style = upperStyle(uf(key, 3U), town, H, st);
  if (same && uf(key, 4U) < .7) style = upperStyle(uf(unitKey(s, wl, face, 0.), 3U), town, H, st);
  bool home = abs(st - 3.) < .5 || st > 5.5;  // nothing is sold here
  float first = home ? -1. : owner(s, wl, face, i, L.x, H);
  vec2 p = vec2(X, Y);
  vec3 wall = paint;
  float tr = uf(key, 5U);
  if (abs(st - 1.) < .5) {  // rows of timber: boards lying above, upright below
    float b = (up ? v : u) / .17, id = floor(b);
    wall = timber(same ? h11(s * 23.) : uf(key, 16U)) * (.72 + .5 * h11(id + s * 17.)) * (.78 + .45 * ns(up ? vec2(u * .12 + id * .37, v * 1.9) : vec2(u * 1.9, v * .12 + id * .37)).r);
    wall *= 1. - .55 * pulse(b, 0., .10, (up ? w.y : w.x) / .17) * mix(.35, 1., fine);
    tr = 1.;
  } else if (abs(st - 2.) < .5) {  // lime wash in light colours, white mouldings
    wall = mix(house_paint(uf(key, 1U)), vec3(.80, .78, .70), .25) * (.9 + .15 * uf(key, 2U));
    tr = 1.;
  }
  if (tr < .22) {  // small glazed tiles
    float tl = tr < .11 ? .10 : .2;
    vec2 c = vec2(u, v) / tl;
    vec3 tc = tr < .06 ? vec3(.30, .42, .34) : tr < .11 ? vec3(.56, .52, .44) : tr < .16 ? vec3(.42, .24, .18) : vec3(.54, .58, .58);
    wall = tc * mix(1., .82 + .36 * h21(floor(c)), fine) * (1. - .30 * max(pulse(c.x, 0., .09, w.x / tl), pulse(c.y, 0., .09, w.y / tl)));
    o.rough = .38;
    o.f0 = .05;
  }
  float ledge = up ? smoothstep(fh * .62, fh * .95, Y) + smoothstep(1.2, .7, Y) * .6 : 0.;
  wall = weather(wall, u, v, H, s, ledge, uf(key, 6U) * .75 + .35);
  o.alb = wall;
  o.ao = mix(.62, 1., smoothstep(0., 5., v));

  if (v > H || (up && fh < 2.2)) {  // parapet
    o.alb = wall * (v > H + .55 ? 1.12 : .92);
    float bl = pulse(X / .42, .25, .75, w.x / .42) * span(v - H, .18, .52, w.y) * step(.5, uf(key, 7U));
    o.alb *= 1. - .6 * bl;
    return finish(o, P, N);
  }

  float fin = .11, slab = up ? .16 : .0;
  vec4 B = vec4(fin, 0., bw - fin, hh - slab);
  float inB = rect(p, B, w);
  float r1 = h11(uf(key, 8U + uint(j)) + .013);
  if (up) {
    // each bay sits 0.22 m behind the fins and slab edges
    const float D1 = .22;
    vec2 q = p + d * D1;
    vec2 e = q + sd * D1;
    vec3 a = wall, n = N;
    float dark = 0., gl = 0., ao = o.ao;
    vec3 pane = vec3(0.), emis = vec3(0.);
    bool side = q.x < B.x || q.x > B.z || q.y > B.w || q.y < 0.;
    if (side) {
      n = q.x < B.x ? T : q.x > B.z ? -T : q.y > B.w ? vec3(0., -1., 0.) : vec3(0., 1., 0.);
      dark = q.y > B.w ? 1. : 0.;
      ao *= .75;
    } else {
      ao *= .62 + .38 * smoothstep(0., .5, min(min(q.x - B.x, B.z - q.x), B.w - q.y));
      dark = 1. - rect(e, vec4(B.xyz, 99.) + vec4(0., 0., 0., 0.), vec2(.03)) * step(e.y, B.w + .02);
      vec3 trim = uf(key, 20U) < .6 ? vec3(.52, .53, .53) : uf(key, 20U) < .8 ? vec3(.10, .09, .08) : vec3(.42, .33, .20);  // window frames
      vec2 bz = vec2(B.z - B.x, B.w);
      if (style == 0 || style == 6) {
        // a band of sliding windows, or one long ribbon of glass
        vec4 O = style == 0 ? vec4(.42, 1.02, bw - .42, B.w - .42) : vec4(B.x, .92, B.z, B.w - .12);
        float dp = style == 0 ? .13 : .05, in_ = rect(q, O, w);
        vec2 z = q + d * dp, wz = (O.zw - O.xy);
        bool rv = z.x < O.x || z.x > O.z || z.y < O.y || z.y > O.w;
        vec2 c = (z - O.xy) / wz;
        float m = max(lines(c.x * 4., .045, w.x * 4. / wz.x), max(1. - rect(z, O + vec4(.045, .045, -.045, -.045), w), span(c.y, .70, .725, w.y / wz.y)));
        float half_ = floor(c.x * 2.);
        vec3 inn = upstairs(vec2(fract(c.x * 2.), c.y), vec3(d, 1.), r1 + half_ * .013 * step(.6, r1), sunny * (1. - dark));
        vec2 jn = (h22(vec2(floor(c.x * 4.), j) + r1 * 9.) - .5) * .05;
        vec3 gp = mirror_(inn, normalize(N + T * jn.x + vec3(0., jn.y, 0.)), V, P, .09, dark);
        gl = in_ * (rv ? 0. : 1. - m);
        pane = gp;
        a = mix(a, rv ? wall * .75 : trim, in_);
        if (rv) ao *= mix(1., .6, in_);
        dark = max(dark, in_ * step(O.w, z.y + sd.y * dp));
        // sill, and the streak of dirt under it
        float sl = span(q.y, O.y - .09, O.y, w.y) * span(q.x, O.x - .08, O.z + .08, w.x);
        a = mix(a, paint * 1.05, sl * (1. - in_));
        a *= 1. - .38 * step(q.y, O.y - .09) * span(q.x, O.x, O.z, .15) * ns(vec2(u * 1.7, v * .07)).g * 1.3;
        if (style == 6 && q.y < O.y - .09) a = mix(a, vec3(.40, .47, .52) * (.8 + .4 * r1), .55);
      } else if (style == 1) {
        // a real balcony: parapet or steel railing in front, a door and a window in the back wall
        float dp = 1.15;
        vec2 z = q + d * dp;
        bool rv = z.x < B.x || z.x > B.z || z.y > B.w || z.y < 0.;
        float solid_ = step(uf(key, 9U), .55);
        float par = solid_ > .5 ? span(q.y, -1., .92, w.y)
                                : max(max(span(q.y, .90, .97, w.y), span(q.y, .10, .15, w.y)), pulse(q.x / .125, .0, .16, w.x / .125) * span(q.y, .1, .95, w.y));
        vec3 bk = wall * 1.05;
        vec3 pn = vec3(0.);
        float pg = 0., ds = 1. - rect(z + sd * dp, vec4(B.x, solid_ * .92, B.z, B.w), vec2(.05));
        if (rv) {
          vec3 rc_ = z.y > B.w ? vec3(.56, .55, .52) : z.y < 0. ? vec3(.34, .24, .19) : wall * .85;
          bk = rc_;
          n = z.y > B.w ? vec3(0., -1., 0.) : z.y < 0. ? vec3(0., 1., 0.) : z.x < B.x ? T : -T;
          ds = z.y < 0. ? ds : 1.;
          ao *= .55;
        } else {
          float fl = step(.5, uf(key, 10U));
          float x = fl > .5 ? bw - z.x : z.x;
          vec4 D = vec4(.42, 0., 1.22, 2.05), W = vec4(1.55, .85, bw - .45, 2.05);
          float dr = rect(vec2(x, z.y), D, w), wn = rect(vec2(x, z.y), W, w);
          vec3 inn = upstairs(vec2((x - W.x) / (W.z - W.x), (z.y - W.y) / 1.2), vec3(d, 1.), r1, 0.);
          float fr = wn * (1. - rect(vec2(x, z.y), W + vec4(.05, .05, -.05, -.05), w) + lines((x - W.x) / (W.z - W.x) * 3., .03, w.x * 3.));
          bk = mix(bk, wood_paint(h11(r1 * 7.)), dr);
          bk = mix(bk, trim, clamp(fr, 0., 1.));
          pg = wn * (1. - clamp(fr, 0., 1.));
          pn = mirror_(inn, N, V, P, .06, 1.);
          ao *= .60 + .25 * smoothstep(0., .6, min(z.x - B.x, B.z - z.x));
          float on = step(h11(r1 * 347. + .4), uLitP * .74) * uNight;
          emis = bk * roomLight(h11(r1 * 61. + .2)) * on * (.25 + 1.3 * exp(-3. * length(z - vec2(bw * .5, 2.3))));
        }
        vec3 ra = solid_ > .5 ? wall : mix(vec3(.10, .10, .10), vec3(.50, .50, .48), step(.5, uf(key, 11U)));
        a = mix(bk, ra, par);
        if (par > .5) n = N;
        gl = pg * (1. - par);
        pane = pn;
        emis *= 1. - par;
        dark = mix(max(dark, step(.5, ds)), dark, step(.5, par));
      } else if (style == 2) {
        // balcony closed in with glass and aluminium, right at the front
        float rowb = .88, t1 = 2.05;
        vec2 c = vec2((q.x - B.x) / bz.x * 4., q.y);
        float m = max(lines(c.x, .03, w.x * 4. / bz.x), max(max(span(q.y, rowb - .03, rowb + .03, w.y), span(q.y, t1 - .025, t1 + .025, w.y)), max(span(q.y, -.1, .05, w.y), span(q.y, B.w - .05, 9., w.y))));
        vec3 tint = uf(key, 12U) < .4 ? vec3(.30, .44, .42) : uf(key, 12U) < .7 ? vec3(.34, .42, .52) : vec3(.46, .38, .28);
        float low = step(q.y, rowb), ro = h21(vec2(floor(c.x), j) + r1 * 31.);
        vec3 inn = upstairs(vec2((q.x - B.x) / bz.x, (q.y - rowb) / (B.w - rowb)), vec3(d, 1.), r1, sunny * .7 * (1. - dark));
        inn = mix(inn * mix(vec3(1.), tint * 1.8, .7), inn * .55, step(.86, ro));
        vec2 jn = (h22(vec2(floor(c.x), j + step(t1, q.y) * 7.) + r1 * 9.) - .5) * .06;
        pane = mirror_(inn, normalize(N + T * jn.x + vec3(0., jn.y, 0.)), V, P, ro > .86 ? .02 : .12, dark);
        vec3 pl = uf(key, 13U) < .5 ? mix(vec3(.55), tint, .4) * (1. - .2 * pulse(q.x / .1, 0., .3, w.x / .1)) : wall;
        gl = (1. - low) * (1. - m);
        a = mix(low > .5 ? pl : trim, trim, m);
        o.rough = .45;
      } else if (style == 3) {
        // concrete breeze blocks: a screen of holes with the room behind
        float cs = uf(key, 14U) < .5 ? .195 : .3;
        vec2 c = q / cs, f_ = fract(c) - .5;
        vec2 f2 = f_ + d * .09 / cs;
        float pt = uf(key, 15U);
        float h1 = pt < .3 ? .40 - length(f_) : pt < .55 ? .44 - (abs(f_.x) + abs(f_.y)) : pt < .8 ? min(.40 - max(abs(f_.x), abs(f_.y)), abs(abs(f_.x) - abs(f_.y)) - .05) : .40 - max(abs(f_.x), abs(f_.y)) - .08 * step(abs(f_.x), .1);
        float h2 = pt < .3 ? .40 - length(f2) : pt < .55 ? .44 - (abs(f2.x) + abs(f2.y)) : pt < .8 ? min(.40 - max(abs(f2.x), abs(f2.y)), abs(abs(f2.x) - abs(f2.y)) - .05) : .40 - max(abs(f2.x), abs(f2.y)) - .08 * step(abs(f2.x), .1);
        float ww = max(w.x, w.y) / cs, op = clamp(h1 / ww + .5, 0., 1.), thru = clamp(h2 / ww + .5, 0., 1.);
        float far = smoothstep(.25, .8, ww);
        op = mix(op, .45, far);
        thru = mix(thru, .8, far);
        vec3 inn = upstairs(vec2((q.x - B.x) / bz.x, q.y / B.w), vec3(d, 1.), r1, 0.) * .6;
        a = mix(wall * 1.08, wall * .55, op);
        gl = op * thru;
        pane = inn;
      } else if (style == 4) {
        // the old houses: tall louvred shutters under fanlights, some folded open
        float cw = bz.x / 2.;
        float ci = floor((q.x - B.x) / cw), x = (q.x - B.x) - (ci + .5) * cw;
        float ow = .56, y0 = .30, y1 = 2.18, r2 = h21(vec2(ci, j) + r1 * 17.);
        vec3 wd = wood_paint(same ? h11(s * 23.) : uf(key, 16U)) * (.75 + .5 * ns(vec2(u * .9, v * .06)).r);
        float arch = town && h11(s * 5.3) < .5 ? sqrt(max(ow * ow - x * x, 0.)) * .8 : .34;
        float in_ = span(x, -ow, ow, w.x) * span(q.y, y0, y1 + .05 + arch, w.y);
        float frm = span(x, -ow - .10, ow + .10, w.x) * span(q.y, y0 - .10, y1 + .15 + arch, w.y);
        float open_ = step(.62, r2), fanl = step(y1, q.y);
        vec3 inn = upstairs(vec2(x / ow * .5 + .5, (q.y - y0) / 2.3), vec3(d, 1.), r2, sunny * .4);
        float slat = q.y / .062, sl = mix(.5, abs(fract(slat) - .5) * 2., 1. - smoothstep(.02, .05, w.y));
        float stile = max(max(1. - span(abs(x) - ow * .5, -ow * .40, ow * .40, w.x), span(q.y, y0 + .9, y0 + 1.0, w.y)), max(span(q.y, -1., y0 + .08, w.y), span(q.y, y1 - .08, y1 + .06, w.y)));
        vec3 sh = wd * mix(.55 + .6 * sl, 1., stile);
        a = mix(a, wall * 1.18 + .05, frm * (1. - in_));
        a = mix(a, open_ > .5 && fanl < .5 ? wd : sh, in_);
        float gls = in_ * (fanl > .5 ? 1. - max(lines(x / ow * 1.5, .04, w.x * 3.), span(q.y, y1, y1 + .05, w.y)) : open_ * (1. - span(abs(x), ow - .06, 9., w.x)));
        gl = gls;
        pane = fanl > .5 ? mirror_(inn, N, V, P, .07, dark) : inn;
        if (open_ > .5) {  // leaves folded back against the wall
          float lf = span(abs(x), ow + .02, min(ow * 1.95, cw * .5 - .02), w.x) * span(q.y, y0, y1, w.y);
          a = mix(a, wd * (.5 + .6 * sl), lf);
        }
        a = mix(a, wall * .8 + .1, span(q.y, B.w - .22, B.w - .12, w.y));
      } else {
        // sheet cladding over the old front: ribbed steel or flat panels
        float rb = uf(key, 17U);
        vec3 cc = rb < .3 ? vec3(.62, .64, .66) : rb < .5 ? vec3(.12, .20, .42) : rb < .65 ? vec3(.52, .08, .06) : rb < .8 ? vec3(.10, .30, .20) : vec3(.72, .70, .64);
        if (rb < .55) {
          float x = q.x / .18, sl = abs(fract(x) - .5) * 2.;
          a = cc * (.92 + .16 * mix(.5, sl, 1. - smoothstep(.04, .12, w.x)));
          n = normalize(N + T * (fract(x) - .5) * .5 * (1. - smoothstep(.04, .12, w.x)));
        } else {
          vec2 c = vec2((q.x - B.x) / bz.x * 3., v / 1.1);
          a = cc * (.9 + .16 * h21(floor(c) + s)) * (1. - .55 * max(lines(c.x, .008, w.x * 3. / bz.x), lines(c.y, .008, w.y / 1.1)));
        }
        a = weather(a, u, v, H, s + .3, 0., .55);
        if (uf(key, 27U) < .7 && mod(j, 2.) > .5) {  // the shop's name again, large, on the sheeting
          vec4 R = vec4(.28, fh * .32, bw - .28, fh * .32 + (bw - .56) * .27);
          float m = rect(q, R, w), kd = floor(uf(key, 22U) * 16.);
          vec2 z = (q - R.xy) / (R.zw - R.xy);
          vec3 t = signCell(kd * ${NINE}. + floor(uf(key, 28U) * ${NINE}.), z, gx / (R.zw - R.xy), gy / (R.zw - R.xy)).rgb;
          a = mix(a, t * .85, m);
          emis = t * (1.4 / (.8 + dot(t, vec3(.4, .5, .3)))) * m * uNight * step(uf(key, 28U), .7);
        }
        o.rough = .34;
        o.f0 = .09;
      }
      // steel bars across the whole bay
      if (style != 5 && style != 3 && uf(key, 18U) < .34) {
        float y0 = style == 1 || style == 2 ? .85 : .8;
        float bar = max(pulse(p.x / .115, 0., .13, w.x / .115), pulse((p.y + .02) / .46, 0., .045, w.y / .46)) * span(q.y, y0, B.w, w.y);
        if (uf(key, 19U) < .4) bar = max(bar, pulse((p.x + p.y) / .32, 0., .05, (w.x + w.y) / .32) * span(q.y, y0, B.w, w.y));
        vec3 bc = uf(key, 19U) < .3 ? vec3(.55, .55, .53) : uf(key, 19U) < .6 ? vec3(.07, .07, .07) : vec3(.12, .22, .17);
        bc = mix(bc, vec3(.26, .12, .05), smoothstep(.5, .7, ns(vec2(u * .8, v * .6)).r) * .7);
        a = mix(a, bc, bar);
        gl *= 1. - bar;
        emis *= 1. - bar;
        if (bar > .5) n = N;
      }
    }
    // fins and slab edge, with drips down their faces
    vec3 fc = paint * (.86 + .3 * ns(vec2(u * .5, v * .03 + s)).r) * (1. - .45 * smoothstep(.45, .7, ns(vec2(u * 1.1, v * .05)).g));
    o.alb = mix(fc, a, inB);
    o.N = inB > .5 ? n : N;
    o.gl = gl * inB;
    o.pane = pane;
    o.emis = emis * inB;
    o.dark = dark * step(.5, inB);
    o.ao = mix(o.ao, ao, inB);
    if (j > .5) o.ao *= 1. - .25 * span(Y, -.1, .06, .04);
  } else {
    // ---- ground floor: shutter, shop or glass front ----
    uint own = first < 0. ? key : unitKey(s, wl, face, first);
    float hs = uf(own, 21U), ty = floor(uf(own, 22U) * 16.), jt = uf(own, 23U);
    if (town && ty > 10.5 && ty < 11.5) ty = jt < .5 ? 2. : 12.;
    float share = shopShare(ty);
    if (abs(ty - 14.) < .5) share = smoothstep(.3, .6, uNight) * (.3 + .65 * smoothstep(.25, .4, uLitP));  // karaoke: openAt() in js/th/houses/build.js
    // 1 open, 0 shut, a few caught half-way; the board says that it is to let: shut
    float opn = home || (abs(ty - 8.) < .5 && uf(own, 25U) < 1. / 3.) ? 0. : clamp((share - hs) * 9., 0., 1.);
    float top = min(2.95, g0 - .45);
    vec4 O = vec4(.17, 0., bw - .17, top);
    float in_ = rect(p, O, w);
    vec3 a = wall;
    if (p.y < 1.1 && jt > .5) a = mix(a, vec3(.36, .33, .30) * (.8 + .3 * jt), .7);
    vec2 q = p + d * .2;
    bool rv = q.x < O.x || q.x > O.z || q.y > O.w;
    float edge = mix(top + .1, .0, 1. - opn);
    edge = opn > .98 ? top - .26 : opn * (top - .26);
    float dark = 1. - rect(q + sd * .2, vec4(O.x, -9., O.z, O.w), vec2(.03));
    if (rv) {
      a = mix(a, wall * .7, in_);
      dark = max(dark, in_ * step(O.w, q.y));
    } else if (q.y > edge) {
      // roller shutter
      vec3 sc = hs < .34 || jt < .35 ? vec3(.40, .41, .42) : jt < .55 ? vec3(.14, .25, .40) : jt < .72 ? vec3(.15, .30, .24) : jt < .86 ? vec3(.52, .47, .38) : vec3(.44, .16, .12);
      // ribs across; dwellings and old rows have folding leaves or boards that stand upright
      bool upright = home || abs(st - 1.) < .5 || uf(key, 30U) < .25;
      float sl = upright ? q.x / .105 : q.y / .085, f_ = fract(sl), keep = 1. - smoothstep(.02, .07, upright ? w.x : w.y);
      sc *= mix(.86, .62 + .5 * smoothstep(0., .8, f_), keep);
      if (abs(st - 1.) < .5) sc = wall * mix(.8, .55 + .5 * smoothstep(0., .3, f_), keep) * .8;
      sc *= .72 + .5 * ns(vec2(u * .33, v * .5 + s)).r;
      sc = mix(sc, vec3(.24, .12, .06), smoothstep(.56, .74, ns(vec2(u * .13 + uf(key, 29U), v * .06 + s)).g * .75 + ns(vec2(u * .57, v * .31)).r * .2 + .22 * smoothstep(.8, 0., q.y)) * .7);
      sc *= 1. - .5 * span(q.y, edge - .05, edge + .05, w.y);
      a = mix(a, sc, in_);
      o.rough = mix(o.rough, .5, in_);
      o.f0 = mix(.04, .16, in_);
    } else {
      vec3 rm = vec3(O.z - O.x, top, mix(3.6, 7.5, h11(jt * 7.)));
      vec3 sp = shopIn(vec2(q.x - O.x, max(q.y, 0.)), rm, d, ty, h11(jt * 13. + .2), gx, gy);
      bool glass = ty == 1. || ty == 5. || ty == 10. || ty == 7. || ty == 15. || (ty == 2. && jt < .5);
      float fr = 0.;
      if (glass) {
        float gm = (q.x - O.x) / rm.x * 4.;
        fr = max(max(lines(gm, .03, w.x * 4. / rm.x), span(q.y, 2.12, 2.18, w.y)), span(q.y, -.1, .12, w.y));
        sp = mirror_(sp * .92, N, V, P, .08, dark);
      }
      // light falls on the floor outside through the lower gap of half-shut shutters too
      a = mix(a, vec3(.40, .41, .41), in_ * fr);
      o.gl = in_ * (1. - fr);
      o.pane = sp;
    }
    // the sign over the door runs up past the first floor slab
    o.alb = a;
    o.dark = dark * step(.5, in_);
    o.ao *= mix(1., .8, in_);
  }
  // telephone and power lines stapled along the first floor slab, sagging between their clips
  if (dist < 130. && H > 5. && !home) {
    float dv = v - g0, wire = 0.;
    for (int q = 0; q < 4; q++) {
      float fq = float(q), sp = 2.1 + fq * .73, x = fract(u / sp + s * 7. + fq * .31) - .5, y = .30 + .055 * fq - (.05 + .09 * h11(floor(u / sp + s * 7. + fq * .31) + fq)) * (1. - 4. * x * x);
      wire = max(wire, clamp((.011 - abs(dv - y)) / w.y + .5, 0., 1.) * min(1., .022 / w.y));
    }
    o.alb = mix(o.alb, vec3(.035), wire * .9);
    o.gl *= 1. - wire * .9;
    o.emis *= 1. - wire * .9;
  }
  // fascia sign, lit from inside when the shop is open
  {
    bool wide = first >= 0.;
    uint own = wide ? unitKey(s, wl, face, first) : key;
    float hs = uf(own, 21U), ty = floor(uf(own, 22U) * 16.), jt = uf(own, 23U), sr = uf(own, 24U) * (wide ? .8 : 1.);
    float bw2 = wide ? bw * 2. : bw, X2 = wide ? X + bw * (i - first) : X;
    if (town && ty > 10.5 && ty < 11.5) ty = jt < .5 ? 2. : 12.;
    float sh = min((bw2 - .16) * .235, wide ? ${HIGH.toFixed(2)} : .98), y0 = g0 < 3.8 ? g0 - .42 : 3.02;
    vec4 R = vec4(.08, y0, bw2 - .08, y0 + sh);
    float m = rect(vec2(X2, v), R, w);
    if (home) sr = 1.;
    if (sr < .82 && m > .001 && H > 3.4) {
      vec2 q = (vec2(X2, v) - R.xy) / (R.zw - R.xy);
      vec3 t = signCell(ty * ${NINE}. + floor(uf(own, 25U) * ${NINE}.), q, gx / (R.zw - R.xy), gy / (R.zw - R.xy)).rgb;
      float on = step(sr, .60) * step(hs, boardShare(ty));
      vec3 fade = mix(t, vec3(dot(t, vec3(.33))) * 1.1 + .04, .35 * uf(key, 26U)) * (.75 + .35 * ns(vec2(u * .4, v * .4)).r);
      float rim = 1. - rect(vec2(X2, v), R + vec4(.045, .045, -.045, -.045), w);
      o.alb = mix(o.alb, mix(fade * .82, vec3(.34), rim), m);
      o.N = mix(o.N, N, m);
      o.rough = mix(o.rough, .30, m);
      o.f0 = mix(o.f0, .05, m);
      o.gl *= 1. - m;
      o.dark *= 1. - m;
      o.ao = mix(o.ao, 1., m);
      vec3 e = t * (1.9 / (.75 + dot(t, vec3(.4, .5, .3)))) * (.8 + .35 * (1. - abs(q.y - .5) * 1.6)) * on;
      o.emis = mix(o.emis, e * (1. - rim) * uNight, m);
    } else if (uNight > .01 && sr < .60) {  // the sign's own light on the wall around it
      float dy = max(max(y0 - v, v - y0 - sh), 0.);
      o.emis += o.alb * (1. - o.gl) * vec3(1., .82, .62) * uNight * .55 * exp(-dy * 2.4) * step(hs, boardShare(ty));
    }
  }
  return finish(o, P, N);
}

// The space under a house on posts, seen from outside: packed earth, the underside of the floor, a second row of posts, daylight at the back.
// p: metres from the left post and from the ground, bw between posts, h: height of the floor, dp: depth of the house
vec3 below(vec2 p, vec2 d, float bw, float h, float dp, vec2 w, float s, out float post) {
  float down = max(-d.y, 1e-3), up = max(d.y, 1e-3), t = min(p.y / down, (h - p.y) / up);
  post = 1. - span(p.x, .09, bw - .09, w.x);
  vec2 g = p + d * min(t, dp);
  float n = ns(vec2(g.x * .31 + s * 7., min(t, dp) * .31)).r, open_ = exp(-min(t, dp) * .28) + exp(-max(dp - t, 0.) * .4);
  // in the shade but not in the dark: light comes in from all sides, the more the higher the roof
  float hall = smoothstep(2.4, 3.6, h);
  vec3 c = d.y < 0. ? mix(vec3(.30, .23, .16), vec3(.31, .295, .27), hall) * (.7 + .6 * n) * uSkyCol * mix(.20 + .60 * min(open_, 1.), .80 + .50 * min(open_, 1.), hall)
                    : mix(vec3(.12, .085, .06), vec3(.30, .30, .29), hall) * uSkyCol * (.12 + .30 * min(open_, 1.));
  // behind the house the sun is on the yard again, and what stands on it
  float far = p.y + d.y * dp, b = ns(vec2((p.x + d.x * (dp + 12.)) * .021 + s * 3., .37)).g;
  vec3 out_ = mix(mix(vec3(.23, .22, .14), vec3(.29, .275, .235), hall) * (.8 + .4 * b) * (uSkyCol * .7 + uSunCol * max(uSun.y, 0.) * .7), vec3(.55, .60, .55) * uSkyCol * .7, smoothstep(-.01, .10, d.y));
  out_ = mix(out_, mix(vec3(.10, .125, .065), vec3(.25, .235, .20), smoothstep(.44, .56, b)) * (uSkyCol * .6 + uSunCol * .12), smoothstep(.3, .6, far) * smoothstep(1.5 + 3.2 * b, 1. + 3. * b, far) * .8);  // hedges and walls across the yard
  c = t < dp ? c : out_;
  float x2 = p.x + d.x * dp, x1 = p.x + d.x * dp * .5;
  c = mix(c, vec3(.05, .04, .03) * uSkyCol, pulse(x2 / bw + .04, 0., .07, w.x * 2. / bw) * step(dp, t));
  c = mix(c, vec3(.07, .055, .04) * uSkyCol, pulse(x1 / bw + .04, 0., .06, w.x * 1.5 / bw) * step(dp * .5, t));
  // hammock, jars and firewood stand about as dark shapes
  float k = h11(s * 37. + floor(x1 / bw) * 3.1), ht = .9 * k;
  c *= 1. - .5 * step(.45, k) * span(fract(x1 / bw), .22, .78, .05) * step(p.y + d.y * dp * .5, ht) * step(dp * .5, t);
  return c + vec3(1., .66, .34) * uNight * .10 * step(h11(s * 91.), uLitP * .5) * (.4 + n);
}
// ---- detached houses: render, timber, or timber over render, by the style that js/th/houses/rules.js has given them ----
vec3 houseWall(vec3 P, vec3 N, vec3 V, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float dist, float s, float face, float st,
               float depth, bool front) {
  Wall o = bare(N);
  w = max(w, vec2(1e-3));
  float foot = HB[int(min(st, 13.))].y, y0 = foot > .6 ? foot : 0.;
  float v0 = v;
  float fine = 1. - smoothstep(120., 320., dist);
  bool bar = st > 12.5, open_ = front && !bar && st > 11.5;
  if (bar) y0 = H - .35;  // no walls at all, only the board under the eaves
  v -= y0;
  H -= y0;
  // the front of a hut stands back behind its veranda: ru, rv the place on the outer face, u and v where one looks through it to
  float ru = u, rv = v, back = 0.;
  if (open_ && v > 0.) {
    back = min(1.8, depth * .32);
    vec2 q = dT.xy / max(dT.z, .09) * fine * back;
    u = clamp(u + q.x, -wl * .5 + .02, wl * .5 - .02);
    v = clamp(v + q.y, .01, H - .02);
  }
  float n = max(1., floor(wl / 3.5 + .5)), bw = wl / n, m = max(1., floor(H / 3.05 + .35)), fh = H / m;
  float cx = (u / wl + .5) * n, i = clamp(floor(cx), 0., n - 1.), j = clamp(floor(v / fh), 0., m - 1.), X = (cx - i) * bw, Y = v - j * fh;
  uint key = unitKey(s, wl, face, i + 16. * j);
  float hs = h11(s * 57.);
  vec2 d = dT.xy / max(dT.z, .09) * fine;
  vec3 S = vec3(dot(uSun, T), uSun.y, dot(uSun, N));
  vec2 sd = S.z > .02 ? S.xy / S.z : vec2(0., 40.);
  if (v < 0.) {
    float post;
    vec3 un = below(vec2(X, max(v0, 0.)), dT.xy / max(dT.z, .09), bw, y0, depth, w, s, post);
    bool brick = abs(st - 5.) < .5;
    o.alb = (brick ? vec3(.46, .36, .28) : timber(h11(s * 5.1)) * .8) * (.7 + .5 * ns(vec2(u * .9, v0 * .3)).r);
    o.gl = 1. - post;
    if (v0 < 0.) {  // where the ground falls away: a plinth of concrete, stained by the earth
      o.alb = vec3(.44, .42, .38) * (.65 + .5 * ns(vec2(u * .4, v0 * .4)).r);
      o.gl = 0.;
    }
    o.pane = un;
    o.emis = vec3(0.);
    if (bar) {
      if (front && v0 > 0. && v0 < 1.1) {  // the counter, of split bamboo
        o.gl = 0.;
        o.alb = mix(vec3(.40, .29, .15) * (.6 + .6 * h11(floor(u / .06) + s * 7.)), timber(h11(s * 5.1)), step(1.02, v0));
      }
      // a string of lamps under the eaves; from afar they run together
      float q = fract(u / .7) * .7 - .35, r = max(.05, w.x * .6), warm = uNight * (.35 + .65 * exp(-abs(v0 - y0) * .6));
      vec3 lamps = vec3(1., .66, .30) * exp(-(q * q + (v + .6) * (v + .6)) / (r * r)) * min(1., .0025 / (r * r) + .12) * 5. * uNight;
      o.pane += vec3(1., .62, .30) * .12 * warm + lamps;
      o.emis = o.alb * vec3(1., .62, .30) * .4 * warm + lamps;
    }
    return finish(o, P, N);
  }
  bool cube = abs(st - 11.) < .5, timb = abs(st - 3.5) < 1. || abs(st - 9.5) < 1., half_ = abs(st - 2.) < .5, shack = abs(st - 6.) < .5, bung = abs(st - 8.) < .5;
  vec3 paint = mix(house_paint(hs), vec3(.72, .70, .65), cube ? .8 : .35);
  vec3 a = paint;
  bool wood = timb || shack || bung || st > 11.5 || (half_ && j > .5);
  if (wood) {  // boards, silvered by the weather; shacks are patched with sheets
    bool upright = shack || h11(s * 77.) < .3;
    float b = (upright ? u : v) / .19, id = floor(b);
    vec3 tm = timber(h11(s * 5.1));
    a = tm * (.72 + .5 * h11(id + s * 17.)) * (.76 + .48 * ns(upright ? vec2(u * 1.9, v * .12 + id * .37) : vec2(u * .12 + id * .37, v * 1.9)).r);
    a = greyed(a);
    a *= 1. - .5 * pulse(b, 0., .12, (upright ? w.x : w.y) / .19) * mix(.3, 1., fine);
    if (shack) {
      float sh = floor(u / .76), r2 = h21(vec2(sh, floor(v / 1.9) + s * 31.));
      vec3 tin = mix(vec3(.46, .47, .46), vec3(.30, .16, .09), smoothstep(.4, .7, ns(vec2(u * .5, v * .2)).g)) * (.8 + .3 * abs(fract(u / .08) - .5) * 2. * fine);
      a = mix(a, r2 > .8 ? vec3(.12, .22, .34) : tin, step(.5, r2));
    }
  } else if (hs > .55 && j < .5 && !cube) {
    a = mix(a, vec3(.42, .34, .27) * (.8 + .4 * h21(floor(vec2(u / .3 + .5 * mod(floor(v / .1), 2.), v / .1)))), step(v, 1.) * .8);
  }
  a = weather(a, u, v + (y0 > 0. ? 1.5 : 0.), H + (y0 > 0. ? 1.5 : 0.), s, smoothstep(fh * .75, fh, Y), cube ? .3 : .55);
  a = mix(a, vec3(.62, .60, .56), span(Y, -.02, .10, w.y) * step(.5, j) * .6 * (wood ? 0. : 1.));
  if (y0 > 0.) a = mix(a, timber(h11(s * 5.1)) * .55, span(v, 0., .16, w.y));  // the beam under the floor
  float kind = uf(key, 1U), r = uf(key, 2U);
  bool tallw = j < .5 && kind > .80;  // a sliding window down to the floor
  bool way = front && !bar && j < .5 && bw > 1.5 && abs(i - floor(n * .5)) < .5;  // the door, in the same place as in js/th/houses/homes.js
  vec4 O = tallw ? vec4(bw * .5 - .95, .05, bw * .5 + .95, 2.25) : vec4(bw * .5 - mix(.5, 1.05, r), .95, bw * .5 + mix(.5, 1.05, r), min(2.25, fh - .35));
  if (way) {
    vec2 p = vec2(X - bw * .5, Y), z = p + d * .10;
    float in_ = rect(p, vec4(-.5, .02, .5, 2.1), w), frm = rect(p, vec4(-.575, .02, .575, 2.175), w);
    vec3 leaf = (wood ? timber(h11(s * 5.1)) * .75 : wood_paint(h11(s * 7.7))) * (.85 + .25 * ns(vec2(u * 1.7, v * .3)).r);
    float pan = rect(z, vec4(-.34, .22, .34, .92), w) + rect(z, vec4(-.34, 1.08, .34, 1.88), w);
    leaf *= mix(.72, 1.08, pan * fine + .5 * (1. - fine));
    leaf *= abs(z.x) > .5 || z.y > 2.1 ? .45 : 1.;
    a = mix(a, wood ? vec3(.22, .12, .07) : vec3(.60, .60, .58), frm);
    a = mix(a, leaf, in_);
    o.dark = in_ * (1. - rect(z + sd * .10, vec4(-.5, .02, .5, 2.1), vec2(.03)));
    o.ao = mix(1., .7, in_);
  } else if (kind > .20 && fh > 2.2 && bw > 2.4) {
    vec2 p = vec2(X, Y), z = p + d * .12;
    float in_ = rect(p, O, w), frm = rect(p, O + vec4(-.08, -.08, .08, .08), w);
    vec2 wz = O.zw - O.xy, c = (z - O.xy) / wz;
    bool rv = c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.;
    float mull = max(lines(c.x * 2., .03, w.x * 2. / wz.x), max(1. - rect(z, O + vec4(.05, .05, -.05, -.05), w), step(1.5, wz.x) * lines(c.x * 4., .05, w.x * 4. / wz.x)));
    vec3 trim = wood ? vec3(.20, .11, .06) : r < .5 ? vec3(.60, .60, .58) : vec3(.12, .10, .09);
    float dark = 1. - rect(z + sd * .12, O, vec2(.03));
    a = mix(a, trim * 1.1, frm);
    if (wood && r > .4) {  // shutters, some shut
      float sl = mix(.5, abs(fract(Y / .07) - .5) * 2., 1. - smoothstep(.02, .06, w.y));
      vec3 sh = wood_paint(h11(s * 7.7)) * (.6 + .5 * sl);
      a = mix(a, sh, in_);
    } else {
      vec3 inn = upstairs(c, vec3(d, 1.), uf(key, 3U), max(S.z, 0.) * (1. - dark));
      o.gl = in_ * (rv ? 0. : 1. - mull);
      o.pane = mirror_(inn, N, V, P, .07, dark);
      float bar = step(uf(key, 4U), .45) * fine * max(pulse(X / .12, 0., .13, w.x / .12), pulse(Y / .4, 0., .05, w.y / .4)) * in_;
      a = mix(a, mix(vec3(.55), vec3(.08), step(.5, r)), bar);
      o.gl *= 1. - bar;
    }
    a *= 1. - .30 * span(X, O.x, O.z, .15) * smoothstep(1.2, 0., O.y - Y) * step(Y, O.y - .08) * ns(vec2(u * 1.5, v * .08)).g * 1.4;
    o.dark = in_ * max(dark, rv && z.y > O.w ? 1. : 0.);
    o.ao = mix(1., .75, in_);
  }
  if (j < .5 && !bar) {  // porch lamp and the pool it throws on the wall
    vec2 q = vec2(X - bw * .5, v - 2.55);
    float lampOn = step(uf(key, 5U), .32) * uNight;
    o.emis += (a * vec3(1., .72, .40) * 1.6 * exp(-1.6 * length(q)) + vec3(1., .82, .55) * 3. * step(length(q), .09)) * lampOn * (1. - o.gl);
  }
  if (back > 0.) {  // the floor and the ceiling of the veranda, its posts, its railing with the gap before the door
    vec3 tm = greyed(timber(h11(s * 5.1)));
    bool fl = v < .02, ce = v > H - .03;
    if (fl || ce) {
      a = tm * (fl ? 1.1 : .45);
      o.gl = 0.;
      o.dark = 0.;
    }
    o.dark = max(o.dark, step(H - .3, v + sd.y * back));
    float c0 = (ru / wl + .5) * n, X0 = fract(c0) * bw, gap = abs(floor(c0) - floor(n * .5)) < .5 ? 1. : 0.;
    float rail = max(span(rv, .84, .92, w.y), span(rv, .1, .9, w.y) * pulse(ru / .15, 0., .22, w.x / .15)) * (1. - gap * span(X0, bw * .5 - .6, bw * .5 + .6, w.x));
    float m = max(max(1. - span(X0, .06, bw - .06, w.x), rail), max(span(rv, H - .16, H + 1., w.y), span(rv, -1., .12, w.y)));
    a = mix(a, tm * .85, m);
    o.gl *= 1. - m;
    o.dark *= 1. - m;
    o.ao *= mix(.55, 1., m);
  }
  o.alb = a;
  o.ao *= mix(.62, 1., smoothstep(0., 2.6, v0)) * (1. - .45 * smoothstep(H - 1.2, H, v));  // the eaves keep the sky off
  return finish(o, P, N);
}
// ---- flats, offices and schools: long floors behind an open corridor, or bands of windows ----
// land: in the country, where flats have stairs behind lattices, shops below and doors in a colour of their own (js/th/houses/entry.js)
vec3 blockWall(vec3 P, vec3 N, vec3 V, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float dist, float s, float face, float st, bool front, bool land) {
  Wall o = bare(N);
  w = max(w, vec2(1e-3));
  bool school = abs(st - 3.) < .5 || st > 5.5, clinic = abs(st - 6.) < .5, seat = st > 6.5, hotel = abs(st - 5.) < .5, flats = st < 1.5 || hotel;  // school: isPublic() of js/th/houses/rules.js
  float fh = flats ? 2.95 : 3.5, m = max(1., floor(H / fh + .4)), n = max(1., floor(wl / (school ? 4. : 3.6) + .5)), bw = wl / n;
  fh = H / m;
  float cx = (u / wl + .5) * n, i = clamp(floor(cx), 0., n - 1.), j = min(floor(v / fh), m - 1.), X = (cx - i) * bw, Y = v - j * fh;
  uint key = unitKey(s, wl, face, i + 16. * j);
  float fine = 1. - smoothstep(140., 380., dist), hs = h11(s * 57.);
  vec2 d = dT.xy / max(dT.z, .09) * fine, p = vec2(X, Y);
  vec3 S = vec3(dot(uSun, T), uSun.y, dot(uSun, N));
  vec2 sd = S.z > .02 ? S.xy / S.z : vec2(0., 40.);
  vec3 paint = school ? mix(vec3(.80, .77, .68), house_paint(hs), .3) : flats ? mix(house_paint(hs), hotel ? vec3(.86, .83, .74) : vec3(.74, .73, .69), hotel ? .2 : .5) : mix(vec3(.78, .77, .74), house_paint(hs), .5);
  vec3 trim = school ? (hs < .4 ? vec3(.12, .26, .46) : hs < .7 ? vec3(.44, .20, .10) : vec3(.12, .36, .22)) : vec3(.46, .47, .47);
  if (clinic) {
    paint = mix(vec3(.80, .82, .79), house_paint(hs), .10);
    trim = hs < .5 ? vec3(.10, .36, .26) : vec3(.14, .34, .52);
  } else if (seat) {
    paint = mix(vec3(.82, .77, .64), house_paint(hs), .14);
    trim = hs < .4 ? vec3(.42, .14, .09) : hs < .7 ? vec3(.36, .24, .12) : vec3(.14, .30, .24);
  }
  float old = hotel ? .12 : clinic ? .10 : seat ? .15 : school && land ? .20 : .7;
  vec3 a = weather(paint, u, v, H, s, smoothstep(fh * .75, fh, Y), old);
  vec3 b = a;
  bool open_ = front && (school || flats);
  if (open_) {
    float dp = school ? 2.2 : 1.35, rail = 1.02;
    bool lived = land && !school && !hotel, two = h11(s * 7.7) < .5;
    vec3 leaf = !lived ? wood_paint(h11(s * 7.7)) : paint.b > paint.r ? (two ? vec3(.40, .13, .08) : vec3(.46, .30, .13)) : two ? vec3(.08, .25, .37) : vec3(.10, .28, .17);
    vec4 O = vec4(.13, 0., bw - .13, fh - .32);
    float in_ = rect(p, O, w), solid_ = j < .5 ? 0. : hs < .6 || school ? span(Y, -1., rail, w.y) : max(pulse(X / .13, 0., .16, w.x / .13) * step(Y, rail), span(Y, rail - .06, rail, w.y));
    vec2 z = p + d * dp;
    bool cl = z.y > O.w, fl = z.y < 0.;
    float ao = .55, lamp = step(uf(key, 6U), .7) * uNight, dark = 1. - rect(z + sd * dp, vec4(-99., (j < .5 ? 0. : solid_ > .5 ? rail : 0.), 99., O.w), vec2(.05));
    // behind the corridor rooms run on without a break: count them along the back wall
    float zx = (z.x + i * bw) / bw, zi = floor(zx), zX = (zx - zi) * bw;
    uint k2 = unitKey(s, wl, face, clamp(zi, 0., 90.) + 16. * j);
    vec3 bk = paint * 1.02;
    if (cl) bk = vec3(.62, .61, .57);
    else if (fl) bk = vec3(.40, .37, .33);
    else {
      float dr = rect(vec2(zX, z.y), vec4(.35, 0., 1.2, 2.05), w), wn = rect(vec2(zX, z.y), vec4(1.5, .95, bw - .35, 2.1), w), lit_ = step(uf(k2, 7U), uLitP * .55) * uNight;
      bk = mix(bk, trim * .6, span(z.y, -1., .9, w.y) * (school ? .55 : 0.));
      bk = mix(bk, leaf, dr);
      float lv = school ? .55 + .6 * abs(fract(z.y / .11) - .5) * 2. : 1.;
      vec3 inn = (uf(k2, 8U) < .5 ? vec3(.10, .12, .13) : vec3(.34, .31, .26)) * uSkyCol * .7 + vec3(1., .86, .62) * lit_ * .8;
      bk = mix(bk, vec3(.36), wn);
      o.emis += inn * wn * lv * in_ * (1. - solid_) * (1. - .8 * lines((zX - 1.5) / (bw - 1.85) * 4., .05, w.x * 3.));
      bk *= mix(1., .3, wn);
    }
    o.emis += bk * vec3(.88, .96, 1.) * lamp * (cl ? .9 : .42) * in_ * (1. - solid_);
    b = mix(bk, (land && school && h11(s * 17.3) < .6 ? mix(paint, trim, .5) : paint) * .94, solid_);
    if (land && school && j < .5) a = mix(a, trim, span(Y, .16, .95, w.y));
    a = mix(a, b, in_);
    o.dark = in_ * (1. - solid_) * step(.5, dark);
    o.ao = mix(1., mix(ao, 1., solid_), in_);
    if (school) a = mix(a, trim, span(Y, fh - .30, fh - .06, w.y) * .85);
    bool core = land && school && n > 6.5 && i > .5 && i < n - 1.5 && mod(abs(i - floor(n * .5)) + .5, 7.) < 1.;
    if (core || (lived && n > 3.5 && abs(mod(i, 5.) - 2.) < .5)) {
      float x = X - bw * .5, y0 = fh * .33, sl = core ? 1.1 : .55, hole = j < .5 ? rect(vec2(x, v), vec4(-.7, 0., .7, 2.3), w) : rect(vec2(x, Y), vec4(-sl, y0, sl, y0 + 1.25), w), fins = pulse((Y - y0) / .2, .5, .8, w.y / .2);
      a = weather(core ? mix(paint, trim, .6) : mix(paint, leaf, .42), u, v, H, s, smoothstep(fh * .75, fh, Y), core ? old * .8 : .75);
      a = mix(a, vec3(.60, .59, .56), span(v, 2.42, 2.56, w.y));
      a = mix(a, j < .5 ? vec3(.10, .10, .09) : mix(vec3(.10, .10, .09), a, fins), hole);
      o.emis = vec3(.88, .96, 1.) * hole * (j < .5 ? .30 : .16 * (1. - fins)) * uNight;
      o.dark = 0.;
      o.ao = mix(1., .8, hole);
    } else if (lived && j < .5 && n > 5.5 && h11(s * 23.) < .55 && i < (n > 8.5 ? 1.5 : .5)) {
      float ty = floor(h11(s * 31. + i * 3.7) * 3.99), sh = (bw - .3) * .235;
      ty = ty < .5 ? 0. : ty < 1.5 ? 6. : ty < 2.5 ? 7. : 10.;
      vec4 R = vec4(.15, 2.24, bw - .15, 2.24 + sh);
      float in2 = rect(p, vec4(.3, 0., bw - .3, 2.24), w), m2 = rect(p, R, w);
      vec2 q = (p - R.xy) / (R.zw - R.xy);
      vec3 t = signCell(ty * ${NINE}. + floor(h11(s * 13. + i) * 8.99), q, vec2(w.x, 0.) / (R.zw - R.xy), vec2(0., w.y) / (R.zw - R.xy)).rgb * .85;
      a = mix(mix(a, vec3(.20, .17, .13), in2), t, m2);
      o.emis = mix(vec3(1., .84, .60) * .5 * in2, t * 1.2, m2) * uNight;
      o.dark = in2 * step(.5, dark);
    }
  } else {
    bool band = !flats && !school;
    vec4 O = band ? vec4(.10, .95, bw - .10, fh - .55) : school ? vec4(.35, 1., bw - .35, 2.3) : vec4(bw * .5 - .8, .95, bw * .5 + .8, 2.1);
    bool some_ = band || school || uf(key, 1U) > .15;
    if (band && front && j < .5 && abs(i - floor(n * .5)) < .5) O = vec4(.2, 0., bw - .2, 2.6);  // the way in
    vec2 z = p + d * .16, wz = O.zw - O.xy, c = (z - O.xy) / wz;
    float in_ = some_ ? rect(p, O, w) : 0., mull = max(lines(c.x * (band ? 3. : 4.), .035, w.x * 4. / wz.x), max(1. - rect(z, O + vec4(.05, .05, -.05, -.05), w), span(c.y, .68, .71, w.y / wz.y)));
    bool rv = c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.;
    float dark = 1. - rect(z + sd * .16, O, vec2(.03));
    vec3 inn = upstairs(vec2(c.x, c.y), vec3(d, 1.), uf(key, 3U), max(S.z, 0.) * (1. - dark));
    o.gl = in_ * (rv ? 0. : 1. - mull);
    o.pane = mirror_(inn * (band ? vec3(.7, .85, .9) : vec3(1.)), N, V, P, band ? .12 : .07, dark);
    a = mix(a, rv ? a * .7 : trim, in_);
    if (band) a = mix(a, paint * 1.08, span(Y, O.w + .06, O.w + .20, w.y));  // sun shade over the band
    a *= 1. - .34 * span(Y, O.y - .5, O.y - .04, .1) * span(X, O.x, O.z, .1) * ns(vec2(u * 1.5, v * .08)).g;
    o.dark = in_ * dark;
    o.ao = mix(1., .8, in_);
  }
  o.alb = a;
  o.ao *= mix(.6, 1., smoothstep(0., 3., v));
  return finish(o, P, N);
}

// ---- low roofs from above: corrugated sheets, tiles and stained slabs, laid over the colour of the aerial photograph ----
// q metres from the middle, x along the building; dim = length, width, wall height, rise; face 4..7 as in box.js
void lowRoof(vec3 P, vec2 q, float k, float s, vec4 dim, float face, bool pitched, bool box, float dist, vec3 rc, inout vec3 alb,
             inout vec3 N, inout float rough, inout float f0) {
  float keep = 1. - smoothstep(1100., 1700., dist);
  if (keep <= 0.) return;
  vec2 wq = vec2(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))) + 1e-4;
  // the photograph is soft and full of its own shadows: near by, trust the building's average colour more than the picture
  vec3 c = k > 6.5 ? alb : mix(alb, rc, .8);
  float lum = min(dot(c, vec3(.3, .55, .15)), .75);
  c = mix(vec3(lum), c, .75);
  if (pitched) {
    bool hip = face > 5.5;
    vec4 fa;
    vec3 fb, ink;
    roofForm(k, vT.x, s, dim.x, dim.y, dim.z, fa, fb);
    bool sheets = roofLook(k, vT.x, s, dim.y, ink);
    float ov = fa.z, L2 = dim.x * .5, W2 = dim.y * .5;
    vec2 dn = N.xz / max(length(N.xz), 1e-3), w = hip ? wq.yx : wq;
    vec3 ac = vec3(-dn.y, 0., dn.x);
    float a = hip ? q.y : q.x, e = (hip ? L2 + ov - abs(q.x) : W2 + ov - abs(q.y)) / max(N.y, .4), r = h11(s * 71.3 + .7);
    w.y /= max(N.y, .4);
    float kd = h11(s * 33.7 + .3), streak = ns(vec2(a * .47 + s * 5., e * .021)).r, big = ns(q * .043 + s * 9.).g;
    vec4 g = ns(vec2(a, e) * .31 + s);
    if (k < 6.5 && sheets) {
      // sheets three quarters of a metre wide, lapped every two and a half, each with a history of its own
      vec3 m = ink;
      if (k > 4.5) m = mix(m, vec3(.50, .50, .48), .5);
      c = mix(c, m * (.60 + 1.15 * lum), .52);
      float id = floor(a / .76), lp = e / 2.5 + .35 * h11(id * .37 + s * 3.), row = floor(lp), t = h21(vec2(id + 41., row) + s * 57.);
      float ws = max(w.x / .76, w.y / 2.5), sheet = 1. - smoothstep(.35, 1.1, ws);
      c *= mix(1., .74 + .46 * t, sheet);
      c = mix(c, vec3(.60, .61, .61), step(.965, t) * sheet * .8);                                 // a new one
      c = mix(c, vec3(.44, .52, .47), step(t, .022) * sheet * .7);                                 // clear plastic, for light
      float lap = fract(lp) * 2.5, run = ns(vec2(a * .33 + s, e * .045)).g,
            rust = smoothstep(.50, .76, run * .52 + g.g * .14 + big * .16 + t * .22 * sheet + .14 * exp(-lap * 2.2) * sheet);
      c = mix(c, vec3(.27, .135, .075) * (.65 + .8 * g.b), rust * (kd < .46 ? .55 : kd < .64 ? .85 : .5));
      c *= 1. - .40 * smoothstep(.10, .0, lap - .02) * (1. - smoothstep(.10, .35, w.y));
      float fine = 1. - smoothstep(.05, .13, w.x), x = a / .19;
      c *= 1. - .34 * pulse(x, .05, .42, w.x / .19) * mix(.35, 1., fine);
      N = normalize(N + ac * (abs(fract(x) - .5) * 2. - .5) * .55 * fine * keep);
      rough = mix(rough, .52, .8);
      f0 = max(f0, .07);
    } else if (palm(k, vT.x)) {
      // palm leaf sewn on laths, a hand's breadth of every row to be seen, grey where the sun is on it and patched with fresh
      c = mix(c, ink * (.60 + 1.15 * lum), .85);
      float row = e / .22, t = ns(vec2(a * 2.3, floor(row) * .37 + s)).r, fy = 1. - smoothstep(.25, .9, w.y / .22);
      c *= (.50 + .85 * mix(.5, t, 1. - smoothstep(.1, .5, w.x))) * mix(.9, .62 + .55 * fract(row), fy);
      c = mix(c, vec3(dot(c, vec3(.4, .45, .15))) * vec3(1.05, 1., .92), .35 * g.g);
      N = normalize(N + vec3(dn.x, 0., dn.y) * (.5 - fract(row)) * .35 * fy * keep);
      rough = .95;
    } else {
      // rows of tiles
      if (k < 6.5) {
        vec3 m = ink;
        c = mix(c, m * (.60 + 1.15 * lum), .52);
      } else
        c = alb;
      float rw = e / .29, row = floor(rw), cl = a / .24 + .5 * mod(row, 2.), t = h21(vec2(floor(cl), row) + s * 31.);
      float fy = 1. - smoothstep(.08, .22, w.y), fx = 1. - smoothstep(.08, .22, w.x);
      c *= mix(1., .78 + .40 * t, fx * fy);
      c *= mix(.93, .62 + .50 * smoothstep(.0, .55, fract(rw)), fy);                               // each row shades the one below
      c *= 1. - .25 * pulse(cl, 0., .12, w.x / .24) * fx * fy;
      N = normalize(N + vec3(dn.x, 0., dn.y) * (.5 - fract(rw)) * .28 * fy * keep);
      vec2 pt = floor(vec2(a / 1.9, e / 1.3));
      c = mix(c, c * mix(vec3(1.35, 1.2, 1.1), vec3(.62), step(.5, h21(pt + s * 7.))), step(.93, h21(pt + s * 19.)) * .7 * step(k, 6.5));
    }
    c *= (1. - .42 * smoothstep(.46, .72, streak) * smoothstep(-.5, 2.5, e)) * (.80 + .4 * g.r);
    c = mix(c, vec3(.075, .085, .055), smoothstep(.56, .76, big * .6 + g.a * .3 + .18 * smoothstep(1.6, 0., e)) * (palm(k, vT.x) ? .25 : .55) * step(k, 6.5));  // moss
    // caps along ridge and hips, bedded in mortar
    float rl = fa.y;
    float h = rl < .49 ? abs(abs(q.y) - W2 * (1. - clamp((L2 - abs(q.x)) / (L2 - rl * dim.x), 0., 1.))) * .7 : 9.;
    h = abs(q.x) < rl * dim.x ? min(h, abs(q.y)) : h;
    float wh = max(w.x, w.y), cap = clamp((.17 - h) / wh + .5, 0., 1.) * min(1., .34 / wh);
    c = mix(c, (k > 6.5 ? c * 1.2 : c * .5 + .20 * vec3(1., .95, .88)) * (.8 + .4 * g.b), cap * (palm(k, vT.x) ? .3 : .75));
    c *= 1. - .45 * clamp((abs(h - .22) < .07 ? 1. : 0.), 0., 1.) * (1. - smoothstep(.06, .2, wh));
    c *= 1. - .30 * smoothstep(.22, .0, e) * (1. - smoothstep(.1, .3, w.y));
  } else {
    // slabs: every owner has sealed his own stretch in his own way, then left it to the rain
    float e = box ? min(dim.x * .5 - abs(q.x), dim.y * .5 - abs(q.y)) : 9., wm = max(wq.x, wq.y);
    vec4 L = lay(dim.x, 9.);
    float cu = box ? (q.x / dim.x + .5) * L.x : 0., un = floor(cu), r = h21(vec2(un * 1.7 + 3., s * 91.));
    if (!box || k > 2.5) {  // big halls and traced outlines: one surface, with a broad patch relaid
      r = fract(s * 7.3 + step(.56, ns(q * .011 + s * 3.).r) * .37);
    }
    vec4 a = ns(q * .041 + s * 7.), b = ns(q * .23 + s), d = ns(q * .97);
    vec3 m = r < .44   ? vec3(.40, .385, .355)
             : r < .60 ? vec3(.28, .27, .255)
             : r < .70 ? vec3(.20, .32, .25)
             : r < .82 ? vec3(.54, .53, .50)
             : r < .92 ? vec3(.38, .23, .17)
                       : vec3(.25, .33, .40);
    c = mix(c, m * (.60 + 1.1 * lum), .52);
    c *= .74 + .34 * b.r + .18 * d.g;
    if (r > .82 && r < .92 && box) c *= 1. - .30 * max(pulse(q.x / .3, 0., .08, wq.x / .3), pulse(q.y / .3, 0., .08, wq.y / .3));
    float pond = a.b * .75 + b.g * .25, tide = abs(pond - .56);
    c *= 1. - .24 * smoothstep(.55, .62, pond);                                                    // where water stands,
    c = mix(c, c * 1.22 + .015, smoothstep(.022, .004, tide) * .5 * min(1., .12 / wm));                                 // the tide mark round it
    c *= 1. - .46 * smoothstep(.46, .78, a.r * .55 + b.b * .30 + .22 * smoothstep(1.4, .1, e));    // black mould
    float tar = abs(ns(q * .017 + s * 11.).g - .5), tw = fwidth(tar) + 1e-5;
    c = mix(c, vec3(.06), smoothstep(tw * 1.5, tw * .3, tar - .0016) * .6 * min(1., .055 / wm) * smoothstep(.42, .56, b.a));  // cracks filled with tar
    if (box && L.x > 1.5 && k < 2.5) {  // knee-high walls between the plots
      float x = abs(fract(cu + .5) - .5) * L.y, wl = clamp((.09 - x) / wq.x + .5, 0., 1.) * min(1., .18 / wq.x);
      c *= 1. - .40 * smoothstep(.75, .08, x) * (1. - smoothstep(.3, .9, wq.x));
      c = mix(c, vec3(.46, .44, .40) * (.7 + .5 * b.r), wl * .8);
    }
    // what people leave up there: planks, pots, pipes, a sheet of plastic
    vec2 z = q / 1.15 + s * 23., zi = floor(z), zf = fract(z) - .5;
    float t = h21(zi + 3.7), an = h21(zi + 9.1) * 6.28, wz = wm / 1.15;
    zf = mat2(cos(an), -sin(an), sin(an), cos(an)) * (zf - (h22(zi) - .5) * .3);
    vec2 hz = vec2(.10 + .24 * h21(zi + 1.3), .06 + .12 * h21(zi + 5.9));
    if (t > (box && k < 2.5 ? .84 : .97) && e > .8) {
      float in_ = smoothstep(wz, -wz, max(abs(zf.x) - hz.x, abs(zf.y) - hz.y)), sh = smoothstep(.10, 0., max(abs(zf.x) - hz.x, abs(zf.y) - hz.y));
      float tt = fract(t * 37.);
      c *= 1. - .45 * sh * (1. - smoothstep(.3, .8, wz));
      c = mix(c, tt < .4 ? vec3(.30, .28, .25) : tt < .55 ? vec3(.10, .20, .38) : tt < .7 ? vec3(.46, .46, .44) : tt < .85 ? vec3(.30, .15, .09) : vec3(.12, .20, .10), in_ * .85 * min(1., .25 / wz));
    }
    if (box) c *= mix(.68, 1., smoothstep(0., 1.1, e));
    rough = .85;
  }
  alb = mix(alb, c, keep);
}

// ---- a roof on posts: one sees the shaded ground under it, the posts and the daylight behind ----
vec3 canopyWall(vec3 P, vec3 N, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float s, float dp, bool end) {
  Wall o = bare(N);
  w = max(w, vec2(1e-3));
  float n = end ? 1. : max(1., floor(wl / 5. + .5)), bw = wl / n, X = fract((u / wl + .5) * n) * bw, post = 0.;
  vec3 ink;
  roofLook(8., 0., s, 0., ink);
  o.alb = ink * .85;
  if (v < H - .3) {
    o.pane = below(vec2(X, max(v, 0.)), dT.xy / max(dT.z, .09), bw, H - .3, dp, w, s, post);
    o.alb = vec3(.40, .40, .39);
    o.gl = 1. - post;
  }
  return finish(o, P, N);
}

// ---- sheds and factories: ribbed steel over a block plinth, roller doors, a louvred clerestory ----
const vec3 SHOWN[5] = vec3[5](${SHOWN.map((c) => `vec3(${c.map((v) => v.toFixed(3))})`)});  // bands over the doors
vec3 shedWall(vec3 P, vec3 N, vec3 V, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float dist, float s, float face, vec3 roofc, float st, bool front) {
  Wall o = bare(N);
  w = max(w, vec2(1e-3));
  vec2 gx = dFdx(vec2(u, v)), gy = dFdy(vec2(u, v));
  float n = max(1., floor(wl / 5.5 + .5)), bw = wl / n, cx = (u / wl + .5) * n, i = clamp(floor(cx), 0., n - 1.), X = (cx - i) * bw;
  uint key = unitKey(s, wl, face, i);
  float fine = 1. - smoothstep(120., 320., dist), hs = h11(s * 57.);
  vec2 d = dT.xy / max(dT.z, .09) * fine;
  float low_ = abs(st - 4.) < .5 ? .85 : 0.;
  if ((abs(st - 2.5) < 1. || low_ > 0.) && v > low_ && v < H - .7) {  // markets, courts and barns: a roof on posts
    float post;
    o.pane = below(vec2(X, v), dT.xy / max(dT.z, .09), bw, H - .7, 13., w, s, post) * (low_ > 0. ? .8 : 1.15)
      + vec3(.8, .95, 1.) * uNight * .05 * step(low_, 0.) * step(h11(s * 13.), uLitP * .5) * step(.55, h11(i * 3.7 + s * 41.)) * smoothstep(0., H, v);  // a tube here and there where a market is still open; barns are dark
    float pc = h11(s * 29.) * 3.99;  // POST in js/th/houses/halls.js
    o.alb = pc < 1. ? vec3(.46, .45, .42) : pc < 2. ? vec3(.20, .32, .42) : pc < 3. ? vec3(.50, .48, .42) : vec3(.18, .32, .24);
    o.gl = 1. - post;
    return finish(o, P, N);
  }
  vec3 col = hs < .30 ? vec3(.56, .57, .56) : hs < .52 ? vec3(.66, .61, .48) : hs < .72 ? vec3(.40, .53, .42) : hs < .90 ? vec3(.24, .37, .50) : vec3(.50, .27, .19);
  col = mix(col, roofc, .18);
  float x = u / .2, keep = 1. - smoothstep(.04, .13, w.x), sh = floor(u / .8), row = floor(v / 2.4 + h11(sh) * .3);
  vec3 a = col * mix(.96, .80 + .36 * abs(fract(x) - .5) * 2., keep) * (.86 + .22 * h21(vec2(sh, row) + s * 9.));
  float rust = smoothstep(.50, .78, ns(vec2(u * .19 + s, v * .07)).g * .6 + h21(vec2(sh, row) + s) * .28 + .16 * smoothstep(1.6, 0., v - 1.1));
  a = mix(a, vec3(.27, .12, .06) * (.7 + .8 * ns(vec2(u, v) * .6).b), rust * .85);
  o.N = normalize(N + T * (fract(x) - .5) * .45 * keep);
  o.rough = .5;
  o.f0 = .09;
  if (v < 1.15) {
    vec2 c = vec2(u / .4 + .5 * mod(floor(v / .2), 2.), v / .2);
    a = vec3(.40, .39, .36) * (.85 + .25 * h21(floor(c))) * (1. - .3 * fine * max(pulse(c.x, 0., .05, w.x / .4), pulse(c.y, 0., .1, w.y / .2)));
    o.N = N;
    o.rough = .9;
    o.f0 = .04;
  }
  bool show = front && st > 6.5;  // workshops, dealers, builders' merchants: a rendered front, glass and offices between the doors, a band for the name
  if (show) {
    a = house_paint(h11(s * 31.7)) * (.86 + .22 * ns(vec2(u, v) * .23).r);
    o.N = N;
    o.rough = .85;
    o.f0 = .04;
  }
  a = weather(a, u, v, H, s, 0., .6);
  float dr = uf(key, 1U);
  if (show && dr >= .55) {
    vec4 O = dr < .8 ? vec4(bw * .5 - 2.1, .3, bw * .5 + 2.1, 3.) : vec4(bw * .5 - 1.3, 1., bw * .5 + 1.3, 2.3);
    float in_ = rect(vec2(X, v), O, w), wn = (X - O.x) / (O.z - O.x) * 3.;
    o.pane = upstairs(vec2((X - O.x) / (O.z - O.x), (v - O.y) / (O.w - O.y)), vec3(d, 0.), uf(key, 3U), 0.);
    o.gl = in_ * (1. - pulse(wn + .02, 0., .05, w.x)) * step(O.y + .06, v) * step(v, O.w - .06);
    a = mix(a, vec3(.46, .47, .47), in_);
  }
  if (dr < (show ? .55 : front ? abs(st - 5.) < .5 ? .9 : .55 : .12) && H > 4. || front && !show && i == floor(n * .5) && H > 4.) {
    vec4 O = vec4(bw * .5 - 1.9, 0., bw * .5 + 1.9, min(4.1, H - 1.));
    vec2 p = vec2(X, v), q = p + d * .25;
    float in_ = rect(p, O, w), opn = clamp((mix(.55, .30, uNight) - uf(key, 2U)) * 8., 0., 1.), edge = O.w - .3;
    edge = opn > .98 ? edge : edge * opn;
    if (q.y > edge || q.x < O.x || q.x > O.z) {
      vec3 sc = mix(vec3(.38, .39, .40), vec3(.16, .26, .40), step(.6, uf(key, 3U))) * (.75 + .4 * ns(vec2(u, v) * .3).r);
      sc *= mix(.9, .65 + .5 * fract(v / .1), 1. - smoothstep(.02, .08, w.y));
      a = mix(a, sc, in_);
    } else {
      o.gl = in_;
      o.pane = shopIn(vec2(q.x - O.x, max(q.y, 0.)), vec3(3.8, O.w, 9.), d, uf(key, 4U) < .6 ? 11. : 9., uf(key, 5U), gx, gy) * .8;
    }
    o.ao *= mix(1., .8, in_);
  }
  // louvres and clear sheets under the eaves, glowing when somebody is still at work
  float band = show ? 0. : span(v, H - 1.55, H - .55, w.y) * step(5., H), lv = band * pulse(u / 3.2, .08, .92, w.x / 3.2);
  a = mix(a, vec3(.13, .14, .14) * (1. - .4 * pulse(v / .12, 0., .5, w.y / .12) * fine), lv);
  o.emis += lv * vec3(.85, .95, 1.) * uNight * .14 * step(h11(s * 13.), uLitP * .3) * step(.6, h11(floor(u / 3.2) * 1.7 + s * 23.)) * (.6 + .5 * pulse(v / .12, 0., .5, w.y / .12));
  if (front && i == floor(n * .5)) {  // the lamp over the door
    vec2 q = vec2(X - bw * .5, v - min(4.45, H - .65));
    o.emis += (a * vec3(1., .74, .44) * 1.1 * exp(-1.5 * length(q)) + vec3(1., .84, .58) * 3. * step(length(q), .09)) * uNight * step(h11(s * 17.), .7);
  }
  if (show) a = mix(a, SHOWN[int(h11(s * 8.3) * 4.99)], span(v, H - 1.35, H - .1, w.y));
  if (show && wl > 6. || s > .5 && front && wl > 12. && H > 5.) {  // the firm's name along the front
    float sl = show ? min(wl * .7, 6.6) : min(wl * .5, 14.), y1 = show ? H - .2 : H - .6;
    vec4 R = vec4(-sl * .5, y1 - sl * .16, sl * .5, y1);
    float m = rect(vec2(u, v), R, w);
    vec2 q = (vec2(u, v) - R.xy) / (R.zw - R.xy);
    if (m > 0.) a = mix(a, signCell(float(FIRMS[int(h11(s * 3.1) * 7.99)]), q, gx / (R.zw - R.xy), gy / (R.zw - R.xy)).rgb * .75, m);
    if (show) o.emis += a * m * uNight * 1.3 * step(h11(s * 3.7), .6);
  }
  o.alb = a;
  o.ao *= mix(.6, 1., smoothstep(0., 3., v));
  return finish(o, P, N);
}

// ---- temple halls: a white gallery of square pillars, and behind it a wall of gilded windows ----
vec3 hallWall(vec3 P, vec3 N, vec3 V, vec3 T, vec3 dT, float u, float v, float wl, float H, vec2 w, float dist, float s, float face) {
  Wall o = bare(N);
  w = max(w, vec2(1e-3));
  float n = max(1., floor(wl / 3.4 + .5)), bw = wl / n, cx = (u / wl + .5) * n, i = clamp(floor(cx), 0., n - 1.), X = (cx - i) * bw;
  float fine = 1. - smoothstep(180., 420., dist), base = min(1.1, H * .2), cap = H - .55;
  vec2 d = dT.xy / max(dT.z, .09) * fine, p = vec2(X, v);
  vec3 S = vec3(dot(uSun, T), uSun.y, dot(uSun, N)), gold = vec3(.80, .52, .13), white = vec3(.82, .80, .74);
  vec2 sd = S.z > .02 ? S.xy / S.z : vec2(0., 40.);
  white = weather(white, u, v, H, s, 0., .35);
  vec4 O = vec4(.32, base, bw - .32, cap);
  float in_ = rect(p, O, w), dp = 1.5;
  vec3 a = white;
  float lotus = span(v, cap - .75, cap, w.y);
  a = mix(a, gold * (.7 + .5 * abs(fract(X / .16) - .5) * 2.), lotus * .85);  // lotus capitals and the gilded beam above them
  a = mix(a, gold, span(v, cap + .12, cap + .22, w.y) * .8);
  a *= 1. - .25 * (span(v, base - .06, base, w.y) + span(v, base * .5, base * .5 + .05, w.y));
  vec2 z = p + d * dp;
  bool rv = z.x < O.x || z.x > O.z || z.y < O.y || z.y > O.w;
  vec3 b = white * .92, n2 = N;
  float dark = 1. - rect(z + sd * dp, O, vec2(.08)), glow = 0.;
  if (rv) {
    b = z.y > O.w ? vec3(.42, .07, .04) : z.y < O.y ? vec3(.40, .36, .32) : white * .9;
    n2 = z.y > O.w ? vec3(0., -1., 0.) : z.y < O.y ? vec3(0., 1., 0.) : z.x < O.x ? T : -T;
    if (z.y > O.w) dark = 1.;
  } else {
    float x = abs(z.x - bw * .5), y = z.y - base, wh = min(H * .5, 2.6);
    bool door = i == floor(n * .5) || (face < 1.5 && mod(i, 2.) < .5);
    float y0 = door ? 0. : .7, frame = span(x, -1., .62, w.x) * span(y, y0 - .12, y0 + wh, w.y);
    float ped = step(x, .78 * (1. - clamp((y - y0 - wh) / 1.05, 0., 1.))) * span(y, y0 + wh, y0 + wh + 1.05, w.y);  // pointed gable over each window
    float leaf = span(x, -1., .44, w.x) * span(y, y0, y0 + wh - .1, w.y);
    vec3 lac = vec3(.33, .035, .02);
    float dia = pulse((z.x + z.y) / .22, 0., .2, (w.x + w.y) / .22) + pulse((z.x - z.y) / .22, 0., .2, (w.x + w.y) / .22);
    lac = mix(lac, gold, clamp(dia, 0., 1.) * .6 * mix(.5, 1., fine));
    b = mix(b, gold * (.75 + .5 * ns(z * 1.3).r), max(frame, ped));
    b = mix(b, lac, leaf);
    b = mix(b, vec3(.05), leaf * span(x, -1., .012, w.x));
    b = mix(b, vec3(.40, .09, .05), step(y, .5) * (1. - frame) * .8);
    glow = .5 + .8 * exp(-1.2 * length(vec2(x, y - wh * .5)));
  }
  float in2 = in_ * step(.02, fine);
  o.alb = mix(a, b, in2);
  o.N = in2 > .5 ? n2 : N;
  o.dark = dark * step(.5, in2);
  o.ao = mix(1., .62, in2) * mix(.65, 1., smoothstep(0., 2.5, v));
  o.emis = o.alb * vec3(1., .72, .38) * uNight * mix(.55 * exp(-max(v - .3, 0.) * .22), glow, in2);
  return finish(o, P, N);
}
`;

export const SHOPHOUSE = `
    return shopWall(P, N, V, T, dT, u, v, wl, H, fw, dist, s, k, k < 2.5 ? sty0 : 0., front || yao, vI.z, rear);
`;
export const HOUSE = `
    return houseWall(P, N, V, T, dT, u, v, wl, H, fw, dist, s, vI.z, k > 1.5 ? 7. : sty0, vI.z < 1.5 ? L : W, front);
`;
export const BLOCK = `
    return blockWall(P, N, V, T, dT, u, v, wl, H, fw, dist, s, vI.z, sty0, front, vT.w > .5);
`;
export const WAREHOUSE = `
    return shedWall(P, N, V, T, dT, u, v, wl, H, fw, dist, s, vI.z, rc, sty0, front);
`;
export const CANOPY = `
    return canopyWall(P, N, T, dT, u, v, wl, H, fw, s, vI.z < 1.5 ? L : W, vI.z < 1.5 && L != 14.);
`;
export const HALL = `
    return hallWall(P, N, V, T, dT, u, v, wl, H, fw, dist, s, vI.z);
`;
