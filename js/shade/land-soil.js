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
vec4 sward(float k, float stage, float clump, vec3 tint) {
  vec3 g = vec3(.125, .172, .030), straw = vec3(.36, .28, .105);
  float w = clamp(.45 + clump, 0., 1.), own = k == 25. ? .05 : .35 * vivid(tint);
  if (k == 2.) g = mix(g, straw, .45);
  else if (k == 3.) g = mix(g, straw, clamp(clump * 1.6 - .35, 0., .7) * parched(tint));
  else if (k == 5.) {
    if (stage < .46) return vec4(0.);
    g = stage < .72 ? vec3(.10, .185, .030) : stage < .88 ? vec3(.40, .29, .075) : straw;
    w = stage < .88 ? 1. : .6;
  }
  else if (k == 6.) w = clamp(clump * 1.3 + .12, 0., .9);
  else if (k == 7.) { g = mix(g, straw, .6); w = clump * .4; }
  else if (k == 1.) { g = vec3(.050, .082, .018); w = .12 + clump * .8; own = .1; }  // ferns and seedlings
  else if (k == 10.) g = vec3(.13, .16, .05);
  else if (k == 12.) w = .3 + clump * .6;
  else if (k == 16.) w = clump * .8;
  else if (k != 0. && k != 25.) return vec4(0.);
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
Soil soilOf(float k, float stage, vec3 tint) {
  // on its own: grass with bare spots
  Soil s = Soil(GRASS, DIRT, .32, .55, vec3(.13, .125, .045), uEarth);
  if (k == 1.) s = Soil(LEAVES, FOREST, .42, .1, vec3(.17, .095, .045), uEarth * .3);
  else if (k == 2.) s = Soil(SPROUTS, STRAW, .4, .4, mix(uEarth, vec3(.12, .11, .04), .6), vec3(.30, .23, .12));
  else if (k == 3.) s = Soil(GRASS, STRAW, .35, .55, vec3(.13, .13, .045), mix(vec3(.11, .105, .040), vec3(.30, .23, .12), parched(tint)));
  else if (k == 4.) s = Soil(TILLED, DIRT, .3, .25, uEarth * .85, uEarth * 1.1);
  else if (k == 5.) {
    s = Soil(MUD, TILLED, .3, .2, vec3(.095, .075, .05), vec3(.12, .085, .05));
    if (stage > .7) s = Soil(STRAW, CRACKED, .4, .4, vec3(.34, .25, .12), vec3(.20, .155, .10));
    else if (stage > .45) s = Soil(GRASS, MUD, .4, .5, vec3(.09, .12, .03), vec3(.09, .075, .045));
  }
  else if (k == 6.) s = Soil(GRASS, DIRT, .40, .2, vec3(.115, .130, .042), mix(uEarth, vec3(.23, .20, .165), .6));  // between houses: rough grass, worn bare in places
  else if (k == 7.) s = Soil(LATERITE, DIRT, .5, .45, uEarth * .9, uEarth * 1.25);
  else if (k == 8.) s = Soil(SAND, SHELLS, .22, .35, uSand, uSand * vec3(1.05, 1.08, 1.15));
  else if (k == 9.) s = Soil(MUD, SAND, .2, .1, vec3(.13, .105, .07), vec3(.22, .18, .12));
  else if (k == 10.) s = Soil(GRASS, MUD, .45, .45, vec3(.10, .13, .035), vec3(.075, .062, .04));
  else if (k == 11.) s = Soil(MUD, LEAVES, .3, .1, vec3(.085, .072, .052), vec3(.11, .07, .038));
  else if (k == 12.) s = Soil(GRASS, LEAVES, .45, .3, vec3(.12, .13, .04), vec3(.17, .10, .05));
  else if (k == 13.) s = Soil(STONE, KARST, .5, .3, vec3(.26, .25, .22), vec3(.23, .22, .20));
  else if (k == 14.) s = Soil(LEAVES, GRASS, .42, .1, vec3(.27, .155, .070), vec3(.12, .15, .035));
  else if (k == 17.) s = Soil(STONE, KARST, .4, .3, mix(vec3(.27, .245, .21), tint, .6), mix(vec3(.24, .22, .19), tint, .5));
  else if (k == 15.) s = Soil(GRASS, LEAVES, .4, .2, vec3(.10, .115, .035), vec3(.13, .085, .045));
  else if (k == 16.) s = Soil(SAND, GRASS, .5, .3, vec3(.42, .34, .23), vec3(.13, .14, .045));
  else if (k == 25.) s.sat = .05;
  if (k < 3.5 || k == 10. || (k > 11.5 && k < 16.5 && k != 13.)) s.sat *= vivid(tint);
  else if (k == 8.) s.sat *= smoothstep(.98, 1.2, tint.r / max(tint.g, .004));  // where the picture has still the green of the sea, sand is sand
  // the picture's colour, as bright as the ground's own, so that what is dark from above only because trees stand there stays light below
  float l = dot(tint, vec3(.3, .55, .15)) + .004;
  s.ca = mix(s.ca, tint * mix(1., dot(s.ca, vec3(.3, .55, .15)) / l, .5), s.sat);
  s.cb = mix(s.cb, tint * mix(1., dot(s.cb, vec3(.3, .55, .15)) / l, .7), s.sat * .6);
  return s;
}
`;
