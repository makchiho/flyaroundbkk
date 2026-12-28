// Shared by every surface: sky lookup, sun shadows, the light model, antialiased patterns.
// Nothing in the functions here may use texture2D() or a derivative inside a branch or a loop: it makes the compiler of Windows
// (Direct3D) lay out all branches at once, which can take it minutes. textureLod() says the same without that.
// Windows: there the browser hands every shader to Microsoft's compiler, which needs seconds to minutes for programs the others take in
// their stride, and a graphics process that hangs that long is shut down. Shaders have a slim version for it, under #ifdef WIN.
// Phones and tablets get it too, for their compilers are slow and their memory is short, and so does a machine where the full city has
// failed before (LIGHT). ?win=1 and ?win=0 choose by hand.
// city-up is there while the page is looked at and goes when somebody leaves. Is it still there at the start, then the system has closed the
// page for want of memory and opened it again: the count goes up here, before anything is made, so that this start is the lighter one already.
// Ten minutes later that is forgotten: a tab may stay open for days, and one bad moment must not leave it with the lighter city for good.
export const LIGHT = (() => {
  try {
    let n = +sessionStorage.getItem('city-light') || 0; // how often it has failed of late
    if (typeof document === 'undefined') return n;
    if (n && !(Date.now() - sessionStorage.getItem('city-when') < 600000)) sessionStorage.setItem('city-light', (n = 0));
    if (sessionStorage.getItem('city-up') === '1') {
      sessionStorage.setItem('city-light', ++n);
      sessionStorage.setItem('city-when', Date.now());
      sessionStorage.removeItem('city-up');
    }
    return n;
  } catch {
    return 0;
  }
})();
export const WIN = (() => {
  if (globalThis.FORCE_WIN !== undefined) return globalThis.FORCE_WIN;
  if (typeof document === 'undefined') return false;
  const q = new URLSearchParams(location.search).get('win');
  if (q) return q !== '0';
  if (LIGHT || matchMedia('(pointer:coarse)').matches) return true;
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      x = g.getExtension('WEBGL_debug_renderer_info'),
      name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /direct3d|d3d11|d3d9/i.test(name) || (/windows/i.test(navigator.userAgent) && !/opengl|vulkan/i.test(name));
  } catch {
    return /windows/i.test(navigator.userAgent);
  }
})();
// Phones and tablets: a dot of the picture is small there and dear, so shaders look less often (#ifdef PHONE). ?phone=1 and ?phone=0 choose by hand
export const PHONE = (() => {
  if (globalThis.FORCE_PHONE !== undefined) return globalThis.FORCE_PHONE;
  if (typeof document === 'undefined') return false;
  const q = new URLSearchParams(location.search).get('phone');
  return q ? q !== '0' : matchMedia('(pointer:coarse)').matches;
})();
export const SKYUV = `
#define PI 3.14159265
vec2 skyUv(vec3 d){return vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(clamp(d.y,0.,1.)));}`;

// Rain on every surface. The same functions are used by lit() below and by the reflection pass (rain.js), so the two always
// agree on where the water lies. Other shaders built on COMMON can call puddle() and wetGround() to match them.
//   puddle(p, px)     0 dry .. 1 open water at world point p = P.xz; px = metres covered by one pixel there (0 for the finest)
//   ripple(p)         slope of the rings that falling drops leave on water
//   wetGround(...)    the whole water skin on level ground: returns how wet (0..1), and the puddle mask, normal and roughness
//   leafy(a)          0..1, how much a colour looks like grass or leaves, which soak rain up instead of mirroring
//   earthy(a)         the same for bare soil and sand
// What hangs overhead near the eye: a small map of the city seen straight down, kept by rain.js. It keeps rain, splashes and
// puddles out from under viaducts, bridges and roofs.
export const COVER = `
precision highp sampler2DShadow;
uniform sampler2DShadow tCover;
uniform vec4 uCover;  // centre x, z, 1 / width in metres, strength
uniform float uCoverY;  // height of the ground there
// a vertex shader has to define this as texture(tCover, q): Direct3D knows no other way there
#ifndef COVERED
#define COVERED(q) textureLod(tCover, q, 0.)
#endif
// 1 under the open sky, 0 well under something more than \`up\` metres above P; r softens the edge, in metres
float openSky(vec3 P, float up, float r) {
#if defined(HOUSE) && HOUSE > 1
  return 1.;
#else
  if (uCover.w < .01) return 1.;
  vec2 u = vec2(P.x - uCover.x, uCover.y - P.z) * uCover.z + .5;
  float m = max(abs(u.x - .5), abs(u.y - .5)), z = min((420. + uCoverY - P.y - up) / 430., .999);
  if (m > .49) return 1.;
  r *= uCover.z;
  float s = COVERED(vec3(u, z));
#if !defined(HOUSE) && !defined(PHONE)
  if (r > 0.)
    s = s * .2 + .2 * (COVERED(vec3(u + vec2(r, r * .4), z)) + COVERED(vec3(u + vec2(-r * .4, r), z)) +
                       COVERED(vec3(u - vec2(r, r * .4), z)) + COVERED(vec3(u - vec2(-r * .4, r), z)));
#endif
  return mix(1., s, uCover.w * smoothstep(.49, .40, m));
#endif
}
`;
export const WET = `
${COVER}
#define WLOD(px, f) max(log2(max(px, 1e-4) * (f) * 512.), 0.)
float puddle(vec2 p, float px) {
  p = mod(p, 1000.);  // whole tiles of noise: keeps the fine detail exact far from the origin
  // coarse mips only: water pulls its edges into smooth curves
  float h = textureLod(tNoise, p * .029, max(WLOD(px, .029), 2.4)).r * .57 + textureLod(tNoise, p * .113 + .37, max(WLOD(px, .113), 3.6)).g * .33 +
            textureLod(tNoise, p * .004, 0.).b * .13;
  float far = smoothstep(.25, 2.5, px), fill = uWet * uWet;
  float w = .06 + .15 * far, l = mix(.78, .565, uWet);
  return mix(smoothstep(l - w * .4, l + w, h), .19 * fill, smoothstep(2., 9., px)) * smoothstep(.02, .3, uWet);
}
vec2 ripple(vec2 p) {
  vec2 g = vec2(0.);
  for (int i = 0; i < 3; i++) {
    float f = 2.3 + 1.25 * float(i);
    vec2 q = p * f + float(i) * 17.3, c = mod(floor(q), 512.);
    float t = uTime * (1.5 + .35 * float(i)) + h21(c) * 9., k = mod(floor(t), 64.);
    t = fract(t);
    vec2 e = fract(q) - mix(vec2(.32), vec2(.68), h22(c + k * 3.7));
    float r = length(e), w = (r - t * .34) * 24.;
    g += step(h21(c + k * 1.3 + 5.), uRain * 1.2) * e / (r + .02) * sin(w) * exp(-w * w * .22) * (1. - t) * (1. - t);
  }
  return g;
}
float leafy(vec3 a) {
  float m = max(a.g, max(a.r, a.b)) + 1e-4;
  return smoothstep(.03, .16, (a.g - max(a.r * mix(1., .86, uNight), a.b * 1.08)) / m);
}
float earthy(vec3 a) {
  float m = max(a.r, 1e-4);
  return smoothstep(.34, .52, (a.r - a.b) / m) * smoothstep(.62, .45, (a.r - a.g) / m) * smoothstep(.55, .35, m);
}
float wetGround(vec3 P, vec3 V, float d, out float pud, out vec3 n, out float ro) {
  float px = d * .0009 / max(sqrt(max(V.y, 0.)), .16);
  vec2 q = mod(P.xz, 1000.);
  float patch_ = textureLod(tNoise, q * .061 + .7, WLOD(px, .061)).b;
  float film = smoothstep(.0, .30, uWet * 1.25 - (1. - uRain) * smoothstep(.35, .62, patch_) * .42);
  float open = openSky(P + vec3(patch_ - .5, 0., .5 - patch_) * 1.6, 1.3, .6);  // an awning over a table is a roof too
  film *= mix(.2, 1., open);  // under cover only what tyres and feet carry in
  pud = puddle(P.xz, px) * film * open;
  vec4 g = textureLod(tNoise, q * .83, WLOD(px, .83));
  vec2 s = ((g.rg - .5) * .075 + (textureLod(tNoise, q.yx * 3.7, WLOD(px, 3.7)).rg - .5) * .09) * (1. - pud);
  float near = 1. - smoothstep(5., 24., d);
// (phones: rings only in what is mirrored, js/shade/rain.js, not a second time in the light on the ground)
#if !defined(FAR) && (!defined(PHONE) || defined(RINGS))
  if (uRain > .001 && near > 0.) s += ripple(P.xz) * near * open * mix(.04, .20, pud);
#endif
  n = normalize(vec3(s.x, 1., s.y));
  ro = mix(.27 + .22 * (g.b - .5) + .10 * (patch_ - .5), .03 + .12 * uRain * (1. - near), pud) + .10 * (1. - open);
  return film;
}
// water on a surface about to be lit: darker, more saturated, smoother. M becomes the normal that mirrors.
void soak(inout vec3 alb, inout vec3 M, vec3 P, vec3 V, float d, inout float rough, inout float metal, inout float f0) {
  if (M.y > .7) {
    float pud, ro;
    vec3 n;
    float w = wetGround(P, V, d, pud, n, ro) * smoothstep(.7, .9, M.y), g = max(leafy(alb), .7 * earthy(alb));
    pud *= 1. - g;
    alb = mix(alb, alb * alb * 1.6 + alb * .28, w * (1. - metal) * mix(.8, .95, pud));
    w *= 1. - .85 * g;
    M = normalize(mix(M, n, w));
    rough = mix(rough, min(rough, ro), w);
    f0 = mix(f0, .03, w);
    metal *= 1. - w * pud;
  } else if (M.y > -.3) {
    // walls: runs of water creeping down a film, only the sides that rain can reach
    vec2 u = vec2(dot(P.xz, vec2(-M.z, M.x)), P.y);
    float r = textureLod(tNoise, vec2(u.x * .31, u.y * .017 + uTime * .035 * step(.001, uRain)), WLOD(d * .0009, .31)).g;
    float w = uWet * smoothstep(-.3, .0, M.y) * (1. - .8 * leafy(alb)), run = smoothstep(.47, .66, r) * smoothstep(.0, .4, uWet);
    alb *= 1. - w * (1. - metal) * (.20 + .26 * run) * smoothstep(.25, .6, rough);
    rough = mix(rough, min(rough, mix(.46, .22, run)), w);
    f0 = max(f0, .035 * w);
  }
}
`;

export const LAMPMAP = `// Light of signs, shops, screens and avenues, from maps of the town seen from above: colour, and in alpha how high above the sea it hangs.
// The finest map that covers a place answers (js/lightmap.js).
uniform sampler2D tLoc;
uniform vec4 uLocA[4], uLocB[4];  // a map's west and north edge, 1 / width, 1 / depth ; where it lies on the sheet, and its size there
int gMap = 0;  // 1: not the finest map, for a surface that knows the lamps in it itself (js/th/kit/shade.js)
vec4 lampMap(vec2 p) {
  for (int i = 0; i < 4; i++) {
    if (i < gMap) continue;
    vec2 u = (p - uLocA[i].xy) * uLocA[i].zw;
    if (min(u.x, u.y) > 0. && max(u.x, u.y) < 1.) return textureLod(tLoc, uLocB[i].xy + u * uLocB[i].zw, 0.);
  }
  return vec4(0.);
}
`;

export const COMMON = `
${WIN ? '#define WIN 1' : ''}
${PHONE ? '#define PHONE 1' : ''}
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uCam, uSun, uSunCol, uSkyCol, uGndCol;
uniform float uNight, uTime, uLitP, uFrame, uAfar;
uniform float uWet, uRain, uFlash;  // weather, all 0..1: standing water, falling rain, lightning
uniform vec3 uStrike;  // direction to the last lightning stroke
uniform sampler2D tSky, tNoise;
uniform sampler2DShadow tS0, tS1, tS2;
uniform mat4 uSM0, uSM1, uSM2;
uniform vec3 uTx, uBias, uPx3;
uniform vec4 uCloud, uHere;  // uHere, round the eye: how much of the night is lamplight, height of the ground, of the low ground, heat
uniform highp vec4 uOld;  // Bangkok's own ground in the scene: west, north, east, south
uniform highp float uStand;  // so many metres round the eye the country's ground is there
uniform highp vec2 uO;  // where the scene's own 0, 0 lies in the country, metres (js/land/frame.js): add it before a place decides what something looks like
uniform vec4 uCells[2];  // storms that stand before the sun: x, z, radius, how dark
uniform vec4 uVeil;  // seen from behind: the head of the player or the tail of what they drive, and how much of what stands before it is left out
uniform vec4 uTalk;  // in a conversation: the head of whoever is spoken to, and how much it is one; then only what covers a face gives way
uniform float uWide;  // how wide that is, 1 for somebody on foot; 0: nobody plays
uniform vec2 uGild;  // towards a low sun, as long as the hour is golden
uniform sampler2D tStreet;  // the wide sheet of js/shade/cut.js, blue: how much light the lamps of a street throw here
uniform vec4 uStreet;  // where it lies: west and north edge, 1 / width, 1 if it is there
float gStreet = 1.;  // 0 on the road, which draws its own lamps
float gGlow = 1.;  // share of the scattered street light in lit(); less where a surface knows its real lamps
${SKYUV}
float h11(float p) {
  p = fract(p * .1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
vec4 ns(vec2 p) { return texture2D(tNoise, p); }
float ign() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uFrame, 16.), vec2(.06711056, .00583715))));
}
// What stands loose between the eye and the player (trunks, limbs, tanks, posts, stalls, what people hold) is left out dot by dot, and so is what
// comes so near the eye that the near limit would cut it open: "if (veiled(P)) discard;". Not for walls and floors: the camera keeps off those
// what covers a head, and a hand's breadth round it, as seen from the eye: a cone, or a cloth close by would get a hole as wide as the picture
float facing(vec3 q, vec3 l) {
  float L = length(l) + 1e-4, t = dot(q, l) / L;
  return (1. - smoothstep(L - .32, L - .22, t)) * (1. - smoothstep(.17, .25, length(q - l * (t / L)) * L / max(t, .1)));
}
bool veiled(vec3 P) {
  if (uWide <= 0.) return false;
  vec3 l = uVeil.xyz - uCam, q = P - uCam;
  float d2 = dot(q, q), L2 = dot(l, l), k = 0.;
  if (uTalk.w > .01) k = max(facing(q, l), facing(q, uTalk.xyz - uCam)) * uTalk.w;
  else if (d2 > L2 + 1.) return false;
  float L = sqrt(L2) + 1e-4, t = dot(q, l) / L;
  if (uVeil.w > .01) {
    vec3 o = q - l * (t / L);
    float r = length(vec3(o.x, o.y * (o.y > 0. ? 1.9 : 1.), o.z));  // a roof overhead hides nobody and stays
    float R = mix(1., .6 * uWide, clamp(t / min(L, 3.), 0., 1.));
    k = max(k, (1. - smoothstep(max(L - .9, L * .5), max(L - .4, L * .6), t)) * (1. - smoothstep(R * .72, R, r)) * uVeil.w);
  }
  return ign() < max(k, 1. - smoothstep(.35, .8, sqrt(d2)));
}
// coverage of [a,b] inside a repeating unit cell, box-filtered over one pixel
float pulse(float x, float a, float b, float w) {
  w = max(w, 1e-4);
  float s = b - a;
#define PI_(q) (floor(q) * s + clamp(fract(q) - a, 0., s))
  return clamp((PI_(x + w * .5) - PI_(x - w * .5)) / w, 0., 1.);
}
// shade of the same cumulus that stand in the sky; uCloud: cover threshold, drift east and south (km), strength
float cloudSh(vec2 p) {
  // two towers at once; where the beam passes each, somewhere between its foot and its top
  vec2 s = uSun.xz / max(uSun.y, .07), a = uCells[0].xy - p, b = uCells[1].xy - p,
       t = clamp(vec2(dot(a, s), dot(b, s)) / max(dot(s, s), .01), 1100., 9000.), R = vec2(uCells[0].z, uCells[1].z);
  vec2 k = 1. - vec2(uCells[0].w, uCells[1].w) * smoothstep(R + 900., R - 900., vec2(length(a - s * t.x), length(b - s * t.y)));
  p = (p + uSun.xz / max(uSun.y, .14) * 1100.) * .001 + uCloud.yz;
  float n = textureLod(tNoise, p * .0165, 0.).g * .58 + textureLod(tNoise, p * .049 + .37, 0.).r * .42;
  return uCloud.w > 0. ? k.x * k.y * (1. - uCloud.w * smoothstep(uCloud.x + .04, uCloud.x + .15, n)) : 1.;
}
vec3 gShift = vec3(0.);  // moves the point where shadow() looks, to step out of a tree's own card
float gVis = 1.;          // extra share of sunlight that reaches the point, for lit()
float gWet = 1.;          // 0: something that rain runs off or soaks into without a shine, for lit()
float gSun = 1.;          // what lit() found of shadow() and cloudSh(), for who needs it again
// Five looks round a point on the finest of the three maps that has it, on a spiral turned from pixel to pixel. Laid out for Microsoft's compiler:
// one way through, the map chosen and the five places worked out before anything is read. With an early return for each map and a loop
// this alone took nearly twice as long, in every program that is lit
#ifdef PHONE
#define LOOKS(T) (textureLod(T, p0, 0.) + textureLod(T, p1, 0.) + textureLod(T, p2, 0.)) * .33333
#else
#define LOOKS(T) (textureLod(T, p0, 0.) + textureLod(T, p1, 0.) + textureLod(T, p2, 0.) + textureLod(T, p3, 0.) + textureLod(T, p4, 0.)) * .2
#endif
float shadow(vec3 P, vec3 N) {
  P += gShift;
  float o = 2.8 - 1.9 * max(dot(N, uSun), 0.), g = ign() * 6.2832, s = 1.;
  vec3 a = (uSM0 * vec4(P + N * uTx.x * o, 1.)).xyz, b = (uSM1 * vec4(P + N * uTx.y * o, 1.)).xyz, c = (uSM2 * vec4(P + N * uTx.z * o, 1.)).xyz;
  vec2 A = abs(a.xy - .5), B = abs(b.xy - .5), C = abs(c.xy - .5);
  float e = max(C.x, C.y);
  bool ia = max(A.x, A.y) < .485 && a.z < 1., ib = max(B.x, B.y) < .485 && b.z < 1., ic = e < .49 && c.z < 1.;
  vec3 q = ia ? a - vec3(0., 0., uBias.x) : ib ? b - vec3(0., 0., uBias.y) : c - vec3(0., 0., uBias.z);
  vec2 d = vec2(cos(g), sin(g)) * (ia ? uPx3.x : ib ? uPx3.y : uPx3.z), t = vec2(-d.y, d.x);
#ifdef PHONE  // three corners round the point; the antialiasing makes many of them out of the frames
  vec3 p0 = vec3(q.xy + .66 * d, q.z), p1 = vec3(q.xy - .33 * d + .5716 * t, q.z), p2 = vec3(q.xy - .33 * d - .5716 * t, q.z);
#else
  vec3 p0 = vec3(q.xy + .31623 * d, q.z), p1 = vec3(q.xy - .40389 * d + .36997 * t, q.z), p2 = vec3(q.xy + .06187 * d - .70439 * t, q.z),
       p3 = vec3(q.xy + .50898 * d + .66403 * t, q.z), p4 = vec3(q.xy - .93416 * d - .16538 * t, q.z);
#endif
  if (ia) s = LOOKS(tS0);
  else if (ib) s = LOOKS(tS1);
  else if (ic) s = mix(LOOKS(tS2), 1., smoothstep(.40, .49, e));
  return s;
}
vec3 envMap(vec3 d, float r) {
  vec3 u = d;
  float w = r * r * .55, g = 1. - smoothstep(-.10 - w, .02 + w, d.y);  // a rough surface sees no sharp horizon
#ifdef PHONE
  if (r > .78) return mix(uSkyCol, uGndCol * .75, g);  // nor much else of the sky: its mean colour does
#endif
  u.y = max(d.y, .012);
  vec3 s = textureLod(tSky, skyUv(normalize(u)), r * 7.).rgb;
  return mix(s, uGndCol * .75, g);
}
${WET}
const vec3 FLASH = vec3(.66, .76, 1.);
uniform vec4 uLoc;  // for a surface that reads tLoc by one corner and scale: right near the eye, where such detail shows
${LAMPMAP}float gLoc = 1.;  // share of it in lit() and shade(); less where a surface has a map of its own lamps
// for the natural ground and what grows on it: where a place has lamps of its own it takes as much of them as the floor the place has laid
// (js/th/kit/shade.js), and under the lights of a town its usual share
float byLamps(vec2 p) {
  vec2 u = (p - uLocA[0].xy) * uLocA[0].zw;
  return 1. + .5 * smoothstep(0., .1, min(min(u.x, u.y), 1. - max(u.x, u.y)));
}
vec3 localLight(vec3 P, vec3 N) {
  if (uNight < .02) return vec3(0.);
  vec4 t = lampMap(P.xz + N.xz * 4.);
  if (t.a <= 0.) return vec3(0.);
  float h = t.a * 32., y = P.y - h;
  float d = length(uCam - P), px = d * .0009;
  float v = textureLod(tNoise, vec2(P.x - P.z, P.y * 1.7) * .013, WLOD(px, .013)).g;  // signs and awnings in between leave it patchy
  float f = mix(.35 + 1.3 * v, .18 + .8 * textureLod(tNoise, P.xz * .031, WLOD(px, .031)).g, max(N.y, 0.));
  // from high above the eye is used to the dark, and the quarter shines
  f *= mix(1., 1.7 + .5 * uWet, smoothstep(90., 380., d) * (1. - .7 * smoothstep(1100., 1700., d)));
  // big screens hang high and reach far up; what the wet air throws back climbs the walls of the whole canyon
  // (h is measured from the sea, and what hangs high is so over the ground: else no lamp in the hills would fade upwards)
  float up = .84 * exp(-max(y, 0.) / (7. + .35 * clamp(h - uHere.y - 12., 0., 40.))) + .16 * exp(-max(y, 0.) / 34.);
  return t.rgb * uNight * gLoc * up * mix(.8, mix(.95, .3, smoothstep(-2., 3., y)), max(N.y, 0.)) * f;
}
// one light model for everything: sun, sky dome, bounce, and a street-lamp glow after dark
vec3 lit(vec3 alb, vec3 N, vec3 P, float rough, float metal, float f0, float ao) {
  vec3 V = uCam - P, M = N;
  float dist = length(V);
  V /= dist;
#ifndef UNSOAKED  // (a program that is only used as long as nothing is wet: js/land/show.js)
  if (uWet * gWet > .001) soak(alb, M, P, V, dist, rough, metal, f0);
#endif
  float nl = dot(N, uSun);
  float sh = nl > 0. && uSunCol.r + uSunCol.b > 1e-4 ? (gSun = shadow(P, N) * cloudSh(P.xz)) * gVis : 0.;
  nl = max(nl, 0.);
  vec3 amb = mix(uGndCol, uSkyCol, N.y * .5 + .5) * (1. + vec3(.42, .06, -.30) * dot(N.xz, uGild)) * ao;
  vec3 F0 = mix(vec3(f0), alb, metal);
  vec3 dif = alb * (1. - metal);
  vec3 c = dif * (uSunCol * nl * sh + amb);
  float up = max(P.y - uHere.y, 0.);
  float patchy = 1.;
  if (uNight > .001) patchy = .35 + 1.5 * smoothstep(.42, .72, textureLod(tNoise, P.xz * .0061, WLOD(dist * .0009, .0061)).g);
  c += gGlow * uHere.x * dif * uNight * vec3(1., .68, .40) * (.115 * exp(-up / 6.) + .018 * exp(-up / 60.)) *
       patchy * (.6 + .4 * N.y + .3 * (1. - abs(N.y)));
  // the lamps of a street out in the country light all that stands beside it, most of all what faces it
  if (uNight * gStreet * uStreet.w > .02) {
    vec2 u = (P.xz + N.xz * 4. - uStreet.xy) * uStreet.z, e = abs(u - .5);
    float far = max(e.x, e.y);
    if (far < .5)
      c += gGlow * gStreet * dif * uNight * vec3(1., .72, .45) * textureLod(tStreet, u, 0.).b * (1. - smoothstep(.44, .5, far)) *
           mix(.55, 1., uHere.x) * .36 * mix(patchy, 1., .5) * exp(-max(up - 2., 0.) / 7.) * (.65 + .35 * N.y);
  }
  c += dif * localLight(P, N);
  vec3 H = normalize(V + uSun);
  float nv = max(dot(M, V), 1e-3), nh = max(dot(M, H), 0.), a = max(rough * rough, .0025),
        d = nh * nh * (a * a - 1.) + 1.;
  float D = a * a / (PI * d * d);
  float k = (rough + 1.) * (rough + 1.) / 8.;
  float G = 1. / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4.);
  vec3 F = F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.);
  c += uSunCol * nl * sh * min(D * G, 60.) * F;
  vec3 Fe = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.);
  vec3 R = reflect(-V, M);
  float er = rough, g = 0.;
#ifndef HOUSE
  // over hot asphalt the far end of the road mirrors the sky. Looked at so flatly both mirrors show nearly the same place: one look is enough
  if (uHere.w > .01 && N.y > .9 && V.y < .02) {
    g = uHere.w * smoothstep(.020, .008, V.y) * smoothstep(.17, .08, max(alb.r, max(alb.g, alb.b))) * (1. - leafy(alb)) * (1. - uWet) *
        smoothstep(.36, .56, textureLod(tNoise, P.xz * .0063 + vec2(0., uTime * .004), 1.).r);
    float k = min(g * 4., 1.);  // eased in, or the road shows an edge where it begins
    R = mix(R, vec3(-V.x, .03, -V.z), k);
    er = mix(rough, .2, k);
  }
#endif
  vec3 E = envMap(R, er);
  c = mix(c + E * Fe * ao * (1. - rough * .5), E, g * .9);
  if (uFlash > .001)
    c += FLASH * uFlash * (dif * ao * (.20 + .14 * N.y + .60 * max(dot(N, uStrike), 0.)) + Fe * .30 * (1. - rough * .5));
  return c;
}
// Bangkok's own ground gives way to the country's over the last 400 m (BLEND of js/border.js), field by field: true where it is Bangkok's.
// Both grounds ask here, so that one begins exactly where the other ends
bool oldSide(vec2 p) {
  vec2 a = min(p - uOld.xy, uOld.zw - p);
  float e = min(a.x, a.y);
  if (e <= 0. || e >= 400.) return e > 0.;
  p += uO;
  float n = textureLod(tNoise, p * .0021, 0.).r * .6 + textureLod(tNoise, p * .013, 0.).g * .4;
  return e / 400. > .09 + .82 * smoothstep(.3, .7, n) + (ign() - .5) * .16;
}
// outside, where the country's ground must have the place to itself
bool besideOld(vec2 p) {
  vec2 a = min(p - uOld.xy, uOld.zw - p);
  float e = min(a.x, a.y);
  vec2 q = abs(p - uCam.xz);
  // The plate round the city lies at height 0 and would hide the bed of the sea as far as Pattaya; it stands in only for what has not arrived
  return e <= 0. && max(q.x, q.y) < uStand;
}
`;
