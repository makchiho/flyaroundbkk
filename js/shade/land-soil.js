// The ground at one's feet: sixteen photographed grounds (th/soil.webp, made by tools/soil.py), mixed by what covers the place.
// Every photograph has the same mean, so a ground is a pattern times a colour, and the colour can be that of the satellite's picture.
//
//   Soil soilOf(vec4 info, float red)    which two grounds lie there and how they share the place
//   vec4 soilTex(layer, q, s, gx, gy)    one of them: pattern (mean 1) and height; q metres, s 1 / size of the picture in metres
// Shared by the ground and what grows on it, so that both see the same borders. q: metres from uCorner (js/shade/land.js)
export const PLACE_GLSL = `
// how far the satellite's picture may colour what grows: not where it shows tar, roofs or haze, for there is no grey grass
#ifndef VIVID
#define VIVID
// beside a lake the satellite's dots are half water: no bank is teal. off: metres above the water. And what is quite blue is the lake itself,
// where the two maps do not agree about its shore: up to some 50 m no hill has that colour
vec3 ashore(vec3 t, float off) {
  float l = dot(t, vec3(.3, .55, .15)), blue = (t.b - t.r) / (t.b + .004);
  return mix(t, max(l, .05) * vec3(1.12, 1.06, .52), max(smoothstep(-.05, .22, blue) * smoothstep(9., 5., off), smoothstep(.3, .5, blue) * smoothstep(80., 45., off)));
}
float vivid(vec3 t) { float a = max(t.r, max(t.g, t.b)); return smoothstep(.22, .5, (a - min(t.r, min(t.g, t.b))) / (a + .002)); }
// where grass has dried to straw: the picture is yellow there, on a green mountain it is not
float parched(vec3 t) { return vivid(t) * smoothstep(.86, 1.12, t.r / (t.g + .002)); }
#endif
bool wooded(float k) { return k == 1. || k == 11. || k == 12. || (k > 13.5 && k < 16.5); }
// borders between woods, fields and sand fray by a hand's breadth to a step
vec2 fray(vec4 n1, vec4 n2) { return (n2.rg - .5) * 2.2 + (n1.gb - .5) * 1.5; }
// how thick the grass stands, 0 to 1: in wide patches with smaller ones in them
float clumps(vec4 n1, vec4 n2) { return clamp(n1.r * 1.5 + n2.g * .6 - .55, 0., 1.); }
// what a sward looks like from so far that blades run together: colour, and in w how much of the ground it hides
// (tables, not a chain of else-if: Microsoft's compiler took a second for the two in this file. For each kind two rows: colour and the share of
// the satellite's, -1 for .35 where its picture is vivid; how thick it is, how much more by the clump, at most. 26 to 28: paddy, by its stage)
const vec3 STRAW_ = vec3(.36, .28, .105), BLADE = vec3(.125, .172, .030);
const vec4 NO_ = vec4(0.), ANY = vec4(.45, 1., 1., 0.), TURF_ = vec4(BLADE, -1.);
const vec4 SWARD[58] = vec4[58](
  TURF_, ANY,                                                   // 0
  vec4(.050, .082, .018, .1), vec4(.12, .8, 1., 0.),            // 1 ferns and seedlings
  vec4(mix(BLADE, STRAW_, .45), -1.), ANY,                      // 2
  TURF_, ANY,                                                   // 3 (straw where it is parched: below)
  NO_, NO_, NO_, NO_,                                           // 4, 5
  TURF_, vec4(.12, 1.3, .9, 0.),                                // 6
  vec4(mix(BLADE, STRAW_, .6), -1.), vec4(0., .4, 1., 0.),      // 7
  NO_, NO_, NO_, NO_,                                           // 8, 9
  vec4(.13, .16, .05, -1.), ANY,                                // 10
  NO_, NO_,                                                     // 11
  TURF_, vec4(.3, .6, 1., 0.),                                  // 12
  NO_, NO_, NO_, NO_, NO_, NO_,                                 // 13 to 15
  TURF_, vec4(0., .8, 1., 0.),                                  // 16
  NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_, NO_,  // 17 to 24
  vec4(BLADE, .05), ANY,                                        // 25
  vec4(.10, .185, .030, -1.), vec4(1., 0., 1., 0.),
  vec4(.40, .29, .075, -1.), vec4(1., 0., 1., 0.),
  vec4(STRAW_, -1.), vec4(.6, 0., 1., 0.));
vec4 sward(float k, float stage, float clump, vec3 tint) {
  int i = k == 5. ? (stage < .46 ? 4 : stage < .72 ? 26 : stage < .88 ? 27 : 28) : k < 0. || k > 25.5 ? 4 : int(k + .5);
  vec4 A = SWARD[i * 2], B = SWARD[i * 2 + 1];
  vec3 g = k == 3. ? mix(A.rgb, STRAW_, clamp(clump * 1.6 - .35, 0., .7) * parched(tint)) : A.rgb;
  float w = clamp(B.x + B.y * clump, 0., B.z), own = A.a < 0. ? .35 * vivid(tint) : A.a;
  float lum = dot(tint, vec3(.3, .55, .15)) + .003, mine = dot(g, vec3(.3, .55, .15));
  return vec4(mix(g, tint * mix(1.2, mine / lum, .6), own), w);
}
`;
export const SOIL_GLSL = `
// how far the satellite's picture may colour what grows: not where it shows tar, roofs or haze, for there is no grey grass
#ifndef VIVID
#define VIVID
// beside a lake the satellite's dots are half water: no bank is teal. off: metres above the water. And what is quite blue is the lake itself,
// where the two maps do not agree about its shore: up to some 50 m no hill has that colour
vec3 ashore(vec3 t, float off) {
  float l = dot(t, vec3(.3, .55, .15)), blue = (t.b - t.r) / (t.b + .004);
  return mix(t, max(l, .05) * vec3(1.12, 1.06, .52), max(smoothstep(-.05, .22, blue) * smoothstep(9., 5., off), smoothstep(.3, .5, blue) * smoothstep(80., 45., off)));
}
float vivid(vec3 t) { float a = max(t.r, max(t.g, t.b)); return smoothstep(.22, .5, (a - min(t.r, min(t.g, t.b))) / (a + .002)); }
// where grass has dried to straw: the picture is yellow there, on a green mountain it is not
float parched(vec3 t) { return vivid(t) * smoothstep(.86, 1.12, t.r / (t.g + .002)); }
#endif
precision highp sampler2DArray;
uniform sampler2DArray tSoil;
uniform vec3 uEarth;  // colour of the bare earth in this part of the country: red laterite, grey clay, pale sand
uniform vec3 uSand;  // of its beaches: white coral in the south, yellow at the head of the Gulf
#define GRASS 0.
#define STRAW 1.
#define LEAVES 2.
#define FOREST 3.
#define DIRT 4.
#define LATERITE 5.
#define TILLED 6.
#define CRACKED 7.
#define MUD 8.
#define SAND 9.
#define SHELLS 10.
#define CLIFF 11.
#define KARST 12.
#define STONE 13.
#define SPROUTS 14.
#define GRAVEL 15.
// Where a dot of a picture is larger than one on the screen: between two of them the height is a straight line, so its slope, and with it
// the light, would jump at every one of them. x: place in dots of the picture, w: how much of this is wanted
vec2 rounded(vec2 x, float w) {
  vec2 f = fract(x - .5);
  return x - f + mix(f, f * f * (3. - 2. * f), w);
}
vec4 soilTex(float l, vec2 q, float s, vec2 gx, vec2 gy) {
  float n = float(textureSize(tSoil, 0).x);
  // (only those of small dots: in a coarse one, laid over for its colour, it would draw squares)
  vec2 uv = rounded(q * s * n, step(.3, s) * (1. - smoothstep(.35, .9, max(length(gx), length(gy)) * s * n))) / n;
  vec4 t = textureGrad(tSoil, vec3(uv, l), gx * s, gy * s);
  vec3 c = pow(t.rgb, vec3(2.2)) * 5.;
  if (l == STONE || l == KARST) {
    // lichen, burnt out in the photograph: glaring white with yellow and green rims. As pale grey-green spots
    float y = dot(c, vec3(.3, .55, .15)), hot = smoothstep(1.3, 2.4, max(c.r, max(c.g, c.b)));
    c = mix(c, vec3(1.42, 1.46, 1.30) * (.85 + .15 * min(y / 3., 1.)), hot);
  }
  return vec4(c, t.a);
}
// a, b: the two grounds; ca, cb: their colours; m: share of b; sat: how much of the colour comes from the satellite; rough: their shine
struct Soil { float a, b, m, sat; vec3 ca, cb; };
// for each kind: the two grounds, the share of the second, the share of the satellite's colour; their two colours, and in w how much of the earth of
// this part of the country is in each. 18: kind 25, 19 and 20: paddy when it is green and when it is ripe
const vec4 SOILS[63] = vec4[63](
  vec4(GRASS, DIRT, .32, .55), vec4(vec3(.13, .125, .045), 0.), vec4(vec3(0.), 1.),  // 0
  vec4(LEAVES, FOREST, .42, .1), vec4(vec3(.17, .095, .045), 0.), vec4(vec3(0.), .3),  // 1
  vec4(SPROUTS, STRAW, .4, .4), vec4(vec3(.12, .11, .04) * .6, .4), vec4(vec3(.30, .23, .12), 0.),  // 2
  vec4(GRASS, STRAW, .35, .55), vec4(vec3(.13, .13, .045), 0.), vec4(vec3(.11, .105, .040), 0.),  // 3
  vec4(TILLED, DIRT, .3, .25), vec4(vec3(0.), .85), vec4(vec3(0.), 1.1),  // 4
  vec4(MUD, TILLED, .3, .2), vec4(vec3(.095, .075, .05), 0.), vec4(vec3(.12, .085, .05), 0.),  // 5
  vec4(GRASS, DIRT, .40, .2), vec4(vec3(.115, .130, .042), 0.), vec4(vec3(.23, .20, .165) * .6, .4),  // 6
  vec4(LATERITE, DIRT, .5, .45), vec4(vec3(0.), .9), vec4(vec3(0.), 1.25),  // 7
  vec4(SAND, SHELLS, .22, .35), vec4(vec3(0.), 0.), vec4(vec3(0.), 0.),  // 8
  vec4(MUD, SAND, .2, .1), vec4(vec3(.13, .105, .07), 0.), vec4(vec3(.22, .18, .12), 0.),  // 9
  vec4(GRASS, MUD, .45, .45), vec4(vec3(.10, .13, .035), 0.), vec4(vec3(.075, .062, .04), 0.),  // 10
  vec4(MUD, LEAVES, .3, .1), vec4(vec3(.085, .072, .052), 0.), vec4(vec3(.11, .07, .038), 0.),  // 11
  vec4(GRASS, LEAVES, .45, .3), vec4(vec3(.12, .13, .04), 0.), vec4(vec3(.17, .10, .05), 0.),  // 12
  vec4(STONE, KARST, .5, .3), vec4(vec3(.26, .25, .22), 0.), vec4(vec3(.23, .22, .20), 0.),  // 13
  vec4(LEAVES, GRASS, .42, .1), vec4(vec3(.27, .155, .070), 0.), vec4(vec3(.12, .15, .035), 0.),  // 14
  vec4(GRASS, LEAVES, .4, .2), vec4(vec3(.10, .115, .035), 0.), vec4(vec3(.13, .085, .045), 0.),  // 15
  vec4(SAND, GRASS, .5, .3), vec4(vec3(.42, .34, .23), 0.), vec4(vec3(.13, .14, .045), 0.),  // 16
  vec4(STONE, KARST, .4, .3), vec4(vec3(.27, .245, .21) * .4, 0.), vec4(vec3(.24, .22, .19) * .5, 0.),  // 17
  vec4(GRASS, DIRT, .32, .05), vec4(vec3(.13, .125, .045), 0.), vec4(vec3(0.), 1.),  // 18
  vec4(GRASS, MUD, .4, .5), vec4(vec3(.09, .12, .03), 0.), vec4(vec3(.09, .075, .045), 0.),  // 19
  vec4(STRAW, CRACKED, .4, .4), vec4(vec3(.34, .25, .12), 0.), vec4(vec3(.20, .155, .10), 0.));  // 20
Soil soilOf(float k, float stage, vec3 tint) {
  int i = k == 5. ? (stage > .7 ? 20 : stage > .45 ? 19 : 5) : k == 25. ? 18 : k < 0. || k > 17.5 ? 0 : int(k + .5);
  vec4 A = SOILS[i * 3], B = SOILS[i * 3 + 1], C = SOILS[i * 3 + 2];
  Soil s = Soil(A.x, A.y, A.z, A.w, B.rgb + uEarth * B.a, C.rgb + uEarth * C.a);
  if (k == 3.) s.cb = mix(s.cb, vec3(.30, .23, .12), parched(tint));
  if (k == 8.) { s.ca = uSand; s.cb = uSand * vec3(1.05, 1.08, 1.15); }
  if (k == 17.) { s.ca += tint * .6; s.cb += tint * .5; }
  if (k < 3.5 || k == 10. || (k > 11.5 && k < 16.5 && k != 13.)) s.sat *= vivid(tint);
  else if (k == 8.) s.sat *= smoothstep(.98, 1.2, tint.r / max(tint.g, .004));  // where the picture has still the green of the sea, sand is sand
  // the picture's colour, as bright as the ground's own, so that what is dark from above only because trees stand there stays light below
  float l = dot(tint, vec3(.3, .55, .15)) + .004;
  s.ca = mix(s.ca, tint * mix(1., dot(s.ca, vec3(.3, .55, .15)) / l, .5), s.sat);
  s.cb = mix(s.cb, tint * mix(1., dot(s.cb, vec3(.3, .55, .15)) / l, .7), s.sat * .6);
  return s;
}
`;
