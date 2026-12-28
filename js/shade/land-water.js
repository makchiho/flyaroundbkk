// The sea, the lakes and the rivers of the country: a skin on the same squares as the ground (js/land/quadtree.js), clear where it is shallow.
// The ground below it colours itself as seen through water (bedLight), the skin adds what the water throws back, the sky, hills and foam.
import { LAND_GLSL } from '../land/index.js';
import { COVER_GLSL } from '../land/cover.js';
import { MIRROR_GLSL } from './mirror.js';
import { LOTUS_GLSL } from './lotus.js';
// uMurk: how fast red, green and blue get lost, per metre; uBody: colour of deep water. [0] the Gulf, [1] rivers and lakes, [2] Andaman Sea
export const DEPTH_GLSL = `
uniform vec3 uMurk[3], uBody[3];
uniform vec4 uReef, uBeds, uPatch;
uniform vec3 uPlot;
uniform float uRich;
uniform vec4 uRidge;  // a point of the line between the two seas, and the way west from it
float andaman(vec2 xz) { return smoothstep(-25000., 25000., dot(xz - uRidge.xy, uRidge.zw)); }
float fresh(float level) { return smoothstep(.25, .8, abs(level)); }
// silt of the great rivers in front of Bangkok, whose own water goes on from here: how much of it, up a river (still 1) or out at sea (0)
const vec3 SILT = vec3(.106, .087, .048);
float silted(vec2 xz, float still) {
  float off = length(max(max(uOld.xy - xz, xz - uOld.zw), 0.)), s = 1. - smoothstep(2000., 45000., off);
  return mix(s * s, 1. - smoothstep(300., 9000., off), still);  // up the rivers it ends sooner
}
// Pak Nam Pho, where the green Ping and the red Nan become the Chao Phraya: for a while they run side by side in one bed. uTwin: the tip of the
// land between them. The line goes from there upstream over that land and down the middle of the river; it frays, and after a kilometre is gone
uniform vec2 uTwin;
const vec2 SEAM[10] = vec2[10](vec2(775., -2010.), vec2(875., -1210.), vec2(625., -510.), vec2(75., -40.), vec2(-175., 90.), vec2(-375., 290.), vec2(-550., 490.), vec2(-750., 690.), vec2(-975., 890.), vec2(-1300., 1140.));
vec3 twins(vec2 xz, vec3 body) {
  vec2 p = xz - uTwin;
  float r = length(p);
  if (r > 3400.) return body;
  float run = max(-p.x + p.y, 0.) * .7071, fray = smoothstep(20., 900., run);
  p += (vec2(textureLod(tNoise, p * .011, 0.).r, textureLod(tNoise, p * .011 + .37, 0.).g) - .5) * mix(6., 60., fray) + (vec2(textureLod(tNoise, p * .06, 0.).g, textureLod(tNoise, p * .06 + .61, 0.).r) - .5) * mix(3., 14., fray);
  float near_ = 1e9, side = 1.;
  for (int i = 0; i < 9; i++) {
    vec2 a = SEAM[i], b = SEAM[i + 1] - a, q = p - a;
    float d = length(q - b * clamp(dot(q, b) / dot(b, b), 0., 1.));
    if (d < near_) near_ = d, side = sign(b.y * q.x - b.x * q.y);
  }
  float nan_ = smoothstep(-1., 1., side * near_ / mix(2.5, 45., fray));
  vec3 c = mix(vec3(.024, .064, .038), vec3(.150, .071, .032), nan_);
  return mix(body, c, (1. - smoothstep(700., 1700., run)) * (1. - smoothstep(2400., 3400., r)));
}
// what is left of the light that goes down to the bed and comes back, besides what the skin itself takes away
vec3 bedLight(vec2 xz, float depth, float level) {
  vec3 k = mix(mix(uMurk[0], uMurk[2], andaman(xz)), uMurk[1], fresh(level));
  return exp(-(k - min(k.r, min(k.g, k.b))) * depth * 2.1);
}
`;
// Hills in the mirror: along the ray R from P, in steps that grow, until the ground stands higher. r: what the sky shows there, sg: how rough.
// 16 steps of one read each. Six of four reads went over ridges a few hundred metres deep: a lake showed the trees on the rim of a wall, not the wall
export const HILLS_GLSL = `
// pit: 1 where the water stands in a hole of the rock (Sam Phan Bok), whose wall begins within a metre or two
vec3 hillsIn(vec3 P, vec3 R, vec3 r, float sg, float pit) {
  vec3 q = normalize(vec3(R.x, max(R.y, .012), R.z));
  float a = mix(4., .5, pit) * (1. + .55 * ign()), least = mix(.8, .15, pit), hit = 0., past = 0.;
  for (int i = 0; i < 16; i++) {
    vec3 p = P + q * a;
    float gr = landQ(p.xz);
    if (hit <= 0. && gr + min(8., max(gr - P.y, 0.)) > p.y && gr > P.y + least) hit = a;
    if (hit <= 0.) past = a;
    a *= 1.55;
  }
  if (hit <= 0.) return r;
#ifdef WALLS
  // (only for lakes and sea: the ground's own program, with its flooded fields, is big enough for the compiler)
  // where between the last two steps it stands, and how steep: a wall has the colour of rock, not that of the trees above it
  for (int i = 0; i < 3; i++) {
    float m = (past + hit) * .5, gr = landQ(P.xz + q.xz * m);
    if (gr + min(8., max(gr - P.y, 0.)) > P.y + q.y * m && gr > P.y + least) hit = m;
    else past = m;
  }
  float run = max(30., hit * .03), rise = landQ(P.xz + q.xz * (hit + run)) - landQ(P.xz + q.xz * (hit - run));
  float wall_ = smoothstep(.7, 1.3, rise / (2. * run)) * step(60., hit);
  // (a wall looks this way: often the sun is behind it)
  vec3 c = mix(groundTint(P.xz + q.xz * hit, 24.), vec3(.165, .15, .12), wall_);
  c *= uSunCol * mix(max(uSun.y, .05), max(-dot(normalize(q.xz), uSun.xz), 0.), wall_) * .55 + uSkyCol * mix(.8, .36, wall_);
#else
  vec3 c = groundTint(P.xz + q.xz * hit, 24.) * (uSunCol * max(uSun.y, .05) * .55 + uSkyCol * .8);
#endif
  float far = exp(-hit * .00006);  // (hardly any haze: the trees of mirrored() beside it have none)
  return mix(r, c * far + envMap(normalize(vec3(q.x, .02, q.z)), .5) * (1. - far), 1. - smoothstep(.10, .5, sg) * .6);
}
`;
const INLAND = `
// the same where the tide goes up a river or a canal, whose level says sea: there the table of what lies on the ground knows (24), 0 to 1 over
// some 25 m, so that a mouth has no edge
float inland(vec2 xz) {
  float a = 0., n = 0.;
  for (int i = 0; i < 5; i++) {
    vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(12., 5.) : i == 2 ? vec2(-5., 12.) : i == 3 ? vec2(-12., -5.) : vec2(5., -12.);
    float k = groundKind(xz + o);
    a += float(k == 24.);
    n += float(k == 24. || k == 9.);
  }
  return a / max(n, 1.);
}
`;
const SWELL = `
uniform float uSwell;  // js/land/sea.js
// metres from the shore, as the depth over a sandy bed tells it
float offshore(float depth) { return depth < 1.08 ? depth / .09 : 12. + (depth - 1.08) / .035; }
// where the swell runs high, how far its crests wander, and (r) when it runs up the sand, as in ebbed() of land.js: one look serves neighbours too
vec4 groups(vec2 q) { return textureLod(tNoise, q / 240., 2.); }
// height of the sea: x swell, y the breaker's place in its run (0 just passed), z how much it breaks; w: groups()
vec3 surge(vec2 q, float depth, vec4 w) {
  float t = uTime, n = w.r, s = offshore(depth), run = s / 13. + t / 5.2 + n * 2.6, f = fract(run);
  float open = smoothstep(.4, 5., depth), k = smoothstep(.0, .3, depth) * (1. - smoothstep(1.2, 3.4, depth)) * (.35 + 1.1 * textureLod(tNoise, q / 96. + floor(run) * .37, 2.).g);
  k *= uSwell;
  // it comes in groups, and its crests wander: three even waves crossed in a lattice, seen from a boat as rows of patches
  vec3 a = .35 + 1.3 * smoothstep(.3, .7, w.rgb), ph = (w.gba - .5) * 7.;
  float h = uSwell * open * (.16 * a.x * sin(dot(q, vec2(.150, .062)) + t * 1.26 + ph.x) + .10 * a.y * sin(dot(q, vec2(.21, -.17)) + t * 1.63 + ph.y) + .06 * a.z * sin(dot(q, vec2(-.12, .41)) - t * 2.05 + ph.z));
  h += .46 * k * pow(.5 + .5 * cos((f - .08) * 6.2831853), 3.);
  // the last of it runs up the sand and back
  h += .15 * sin(t * .92 + n * 16.) * (1. - smoothstep(.0, .7, depth));
  return vec3(h, f, k);
}
`;
export const SEA_VS = `
precision highp float;
precision highp int;
${LAND_GLSL}
${COVER_GLSL}
${INLAND}
attribute vec4 iP;
uniform vec4 uLook;
uniform vec2 uCorner;
uniform float uTime;
uniform sampler2D tNoise;
varying float vDry, vCalm;  // vCalm: inland()
varying vec3 vP, vW;  // vW: slope of the swell east and south, height of the swell
varying vec2 vQ;
${SWELL}
void main() {
  // a quarter of a square of ground: iP.w says which, 0 to 3, and 4 more with every other corner only (js/land/show.js); 8: a whole one
  float cell = iP.z / 32., four_ = iP.w > 7.5 ? 0. : mod(iP.w, 4.), few = iP.w > 3.5 && iP.w < 7.5 ? 1. : 0.;
  vec2 g = position.xy + 16. * vec2(mod(four_, 2.), floor(four_ * .5)), p = iP.xy + vec2(g.x, -g.y) * cell;
  float d = length(vec3(p - uLook.xy, uLook.z)), m = clamp((d / iP.z - uLook.w - 1.45) / (uLook.w - 1.55), 0., 1.);
  vec2 odd = mod(g, 2.) * m;
  p -= vec2(odd.x, -odd.y) * cell;
  vQ = (iP.xy - uCorner) + (vec2(g.x, -g.y) - vec2(odd.x, -odd.y)) * cell;
  vec2 h = landW(p);
  // A corner on dry land keeps the level of the water one mesh away. Laid under its own ground instead, the sheet would climb every cliff and
  // come out of the rock; a corner with no water round it (vDry) takes its triangles with it
  float y = h.y;
  vDry = 0.;
  if (h.y < -400.) {
    float s = cell * (m + few > 0. ? 2. : 1.);
    y = max(max(max(landW(p + vec2(s, 0.)).y, landW(p - vec2(s, 0.)).y), max(landW(p + vec2(0., s)).y, landW(p - vec2(0., s)).y)), max(landW(p + vec2(s, -s)).y, landW(p + vec2(-s, s)).y));
    if (y < -400.) {
      y = h.x - 2.;
      vDry = 1.;
    }
  }
  vCalm = d < 4000. && abs(h.y) < .8 ? inland(p) : 0.;
  vW = vec3(0.);
  if (d < 420. && abs(h.y) < .3) {
    vec4 w = groups(vQ);
    float k = (1. - smoothstep(260., 420., d)) * (1. - vCalm), e = .7, a = surge(vQ, h.y - h.x, w).x, ex = landH(p + vec2(e, 0.)), ez = landH(p + vec2(0., e));
    // no breaker rises where the bed drops away at once, at the foot of a cliff
    k *= 1. - .75 * smoothstep(.16, .5, length(vec2(ex, ez) - h.x) / e);
    vW = vec3(surge(vQ + vec2(e, 0.), h.y - ex, w).x - a, surge(vQ + vec2(0., e), h.y - ez, w).x - a, a * e) * k / e;
    y += a * k;
  }
  vP = vec3(p.x, y, p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
export const SEA_FS = `
${LAND_GLSL}
${COVER_GLSL}
${DEPTH_GLSL}
${MIRROR_GLSL}
#define WALLS
${HILLS_GLSL}
uniform sampler2D tWave;  // the same of Bangkok's river (js/river.js), 48 m and 7.3 m
uniform sampler2D tSea;  // slopes of small waves: 61 m across in red and green, 9.6 m in blue and alpha
uniform vec4 uRock;      // see js/shade/land.js
uniform vec4 uLotus;     // the pier of the lake of the red water lilies in the scene (js/shade/lotus.js), w: 1 when it is near
uniform float uHills;    // steps in the search for hills that stand in the mirror, 0: none
varying float vDry, vCalm;
varying vec3 vP, vW;
varying vec2 vQ;
${SWELL}
${LOTUS_GLSL}
void main() {
  // it ends a good way inside Bangkok, over the city's own water: seen at a slant the bed beyond the border shows before the border is reached
  vec2 rim = min(vP.xz - uOld.xy, uOld.zw - vP.xz);
  float in_ = 1. - smoothstep(120., 380., min(rim.x, rim.y));
  if (in_ <= 0. || vDry > 0.) discard;
  vec3 lie_ = cross(dFdx(vP), dFdy(vP));
  vec3 Vd = uCam - vP;
  float d = length(Vd), foot = max(length(dFdx(vQ)), length(dFdy(vQ))), t = uTime;
  vec3 V = Vd / d;
  vec2 p = vQ, w = landW(vP.xz);
  float depth = vP.y - w.x, still = fresh(w.y);
  if (depth < 0.) discard;
  // between two pools of different height the sheet hangs aslant and would show over the rock (not the sea: its swell slants on every beach)
  if (uRock.w > 0. && still > .5 && depth < .7 && abs(lie_.y) < .9992 * length(lie_)) discard;
  // rivers and lakes have a skin only as far as the third table reaches; it fades into the river painted on the land below it
  vec2 off_ = abs(vP.xz - uLandC);
  // (the Gulf just outside Bangkok has the level of the city's river and is none: from above its bare bed lay there as a green and blue stripe)
  float gulf = smoothstep(9.5, 12., depth) * (1. - smoothstep(2000., 3000., length(max(max(uOld.xy - vP.xz, vP.xz - uOld.zw), 0.))));
  in_ *= 1. - still * (1. - gulf) * smoothstep(.55, .93, max(off_.x, off_.y) / max(uLand[2].w, 1.));
  still = max(still, vCalm);  // (after the line above: only what stands higher is painted on the land from afar)
  // gusts, and lee under the shore
  // (three sizes, each turned another way: one alone showed from high above that it repeats every 320 m; the smallest goes first)
  // whole numbers over 9600: there uCorner jumps, and the gusts must not
  vec2 pg = mat2(4., 8., -8., 4.) * p / 9600., ph = mat2(2., 1., -1., 2.) * p / 9600.;
  float fine = .5 * (1. - smoothstep(1500., 5000., d)), gust = smoothstep(.34, .70, mix(ns(pg + t * vec2(.0005, -.0004)).r * .5 + ns(ph + t * .00015).g * .5, ns(p / 320. + t * vec2(.0011, .0007)).b, fine));
  float open = mix(1., .30, still) * smoothstep(-.1, 2.5, depth);
  float sA = .062 * open * (.45 + .8 * gust) * (1. + uRain), sB = .095 * mix(.35, 1., open) * (1. - .55 * still * (1. - smoothstep(1.2, 3.5, depth))) * (.35 + 1.05 * gust) * (1. + .5 * uRain);
  // where a river comes to Bangkok it has the waves, the silt and the light of the city's (js/shade/water.js), and no line is seen across it
  vec2 c_ = vP.xz;
  float home = still * (1. - smoothstep(100., 1600., length(max(max(uOld.xy - c_, c_ - uOld.zw), 0.)))), air = mix(1., .58, uNight * (1. - uRain));
  if (home > 0.) {
    float gu = smoothstep(.36, .70, ns(c_ * .0031 + t * vec2(.0011, .0007)).b * .7 + ns(c_ * .011 - t * .002).r * .3), o = smoothstep(.1, 2.5, depth);
    sA = mix(sA, .060 * o * (.62 + .75 * gu) * (1. + uRain) * air, home);
    sB = mix(sB, .092 * mix(.35, 1., o) * (.40 + 1.05 * gu) * (1. + .5 * uRain) * air, home);
  }
  const mat2 M1 = mat2(.8192, .5736, -.5736, .8192), M2 = mat2(.2588, -.9659, .9659, .2588);
  vec2 s = texture2D(tSea, p / 60.).rg + texture2D(tSea, M1 * p / 37.3 + .37).rg * M1, u = texture2D(tSea, p / 9.6).ba + texture2D(tSea, M2 * p / 5.3 + .11).ba * M2;
  if (home > 0.) {
    vec2 gx_ = dFdx(p), gy_ = dFdy(p);
#define SHEET(q, m, k) textureGrad(tWave, q, m * gx_ * k, m * gy_ * k)
    const mat2 I_ = mat2(1.);
    s = mix(s, SHEET(c_ / 48., I_, (1. / 48.)).rg + SHEET(M1 * c_ / 31.3 + .37, M1, (1. / 31.3)).rg * M1, home);
    u = mix(u, SHEET(c_ / 7.3, I_, (1. / 7.3)).ba + SHEET(M2 * c_ / 4.1 + .11, M2, (1. / 4.1)).ba * M2, home);
  }
  vec2 g = (s * sA + u * sB) * .7071 + vW.xy;
  vec3 wash = uLotus.w > 0. && still > .5 && d < 400. ? lotusWake(vP.xz - uLotus.xy, foot) : vec3(0.);
  g += wash.xy;
  float kA = clamp(log(mix(20., 16., home) / (2.2 * foot)) / 2.6, 0., 1.), kB = clamp(log(mix(2.4, 1.8, home) / (2.2 * foot)) / 2.7, 0., 1.);
  float lost = sA * sA * (1. - kA) + sB * sB * (1. - kB) + .0002 + uRain * .004;
  vec3 N = normalize(vec3(-g.x, 1., -g.y));
  float st = sqrt(sA * sA + sB * sB + lost), sg = sqrt(lost), ny = max(V.y, .001), nv = max(dot(N, V), .015);
  float F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * st)) / (1. + 22.7 * pow(st, 1.5));
  vec2 vh = normalize(-V.xz + 1e-5);
  vec3 Nl = normalize(vec3(N.xz - vh * sg * .8 * (1. - ny), N.y).xzy), R = reflect(-V, Nl);
  R.y = abs(R.y);
  vec3 r = envMap(normalize(R), clamp(sg * 2.2, .03, .5));
  // Far ripples bend the picture of the hills as little as that of the trees on them (mirrored()): with the full tilt every ray went over
  // walls two kilometres away, and only the wood on their rim lay in the lake
  vec3 Rh = reflect(-V, normalize(N * vec2(.12 + .88 * 40. / (40. + d), 1.).xyx));
  Rh.y = abs(Rh.y);
  if (uHills > .5 && F > .04 && d < 12000.) r = hillsIn(vP, Rh, r, sg, uRock.w > 0. && still > .5 && d < 150. ? 1. : 0.);
  vec4 near_ = mirrored(vP, N, d);
  r = mix(r, dot(r, vec3(.3, .5, .2)) * vec3(1.08, .98, .92), .55 * uNight * home);
  r = mix(r, near_.rgb, near_.a);
  r *= 1. + 1.3 * uNight;
  // its own colour; the picture from space knows where rivers bring mud and where the bay is green
  float west = andaman(vP.xz);
  vec3 murk = mix(mix(uMurk[0], uMurk[2], west), uMurk[1], still), body = mix(mix(uBody[0], uBody[2], west), uBody[1], still), seen = groundTint(vP.xz, max(foot, 80.));
  float lum = dot(body, vec3(.3, .5, .2)) / (dot(seen, vec3(.3, .5, .2)) + .004);
  body = mix(body, seen * clamp(lum, .3, 3.), .38) * (.82 + .36 * ns(p / 480. + t * .0004).r);
  if (still > .5) body = twins(vP.xz, body);
  float silt = silted(vP.xz, still);
  murk = mix(murk, vec3(1.1, .9, 1.2), silt);
  body = mix(body, SILT * mix(1., .60 + .32 * ns(c_ * .0019 + t * .0004).r + .34 * ns(c_ * .013 + g * .4).g, home), silt);
  float path = depth * (1. + .5 / (.45 + ny)), Tr = exp(-min(murk.r, min(murk.g, murk.b)) * path) * (1. - smoothstep(14., 25., depth));
  float sh = shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz);
  vec2 sd = uSun.xz / max(length(uSun.xz), .1);
  body *= clamp(1. - dot(g, sd) * 3. * (1.12 - uSun.y) - dot(g, vh) * 1.1, .4, 1.9);
  // light coming through a steep wave towards the eye
  body += vec3(.01, .07, .055) * (1. - still) * smoothstep(.12, .5, vW.z) * smoothstep(.10, .28, length(vW.xy)) * smoothstep(.2, 1., dot(vh, sd) + .4);
  // foam: on the breakers, what they leave behind, a lace along the water's edge, and round rocks
  float foam = 0., froth = 1., thick = depth;
  if (d < 2600. && still < .5) {
    vec2 e = vec2(max(1.5, foot), 0.);
    float steep = length(vec2(landH(vP.xz + e.xy) - landH(vP.xz - e.xy), landH(vP.xz + e.yx) - landH(vP.xz - e.yx))) / (2. * e.x);
    vec3 b = surge(p, depth, groups(p));
    float lf = log2(max(foot, 1e-4) * 512.), n2 = textureLod(tNoise, p / 15., max(lf - 3.9, 0.)).b;
    // the web that bubbles draw: thin threads between round holes, in two sizes, carried along by the water
    vec2 fq = p + g * .5 + vec2(sin(t * .31 + p.y * .2), cos(t * .27 + p.x * .2)) * .12;
    vec4 w1 = textureLod(tNoise, fq / 7.5, max(lf - 2.9, 0.)), w2 = textureLod(tNoise, fq.yx / 2.6 + .4, max(lf - 1.4, 0.));
    float web = min(min(abs(w1.r - .5), abs(w1.g - .5)) * 1.1, min(abs(w2.r - .5), abs(w2.b - .5)) * .8 + .012);
    // the front runs up in lobes: left to the mesh it would end in straight lines, like cut paper
    if (d < 160.) thick -= (.032 * smoothstep(.30, .70, w1.g) + .010 * w2.r) * smoothstep(.30, .08, depth) * smoothstep(1.2, .3, steep);
    // the front of the water as it runs up the sand, the breakers, what they leave behind, and rocks
    float edge = 1. - smoothstep(.0, .022 + .035 * n2, thick), rock = smoothstep(.35, 1., steep) * (1. - smoothstep(.0, 3.2, depth)) * (.6 + .4 * sin(t * 1.21 + n2 * 20.));
    float crest = b.z * smoothstep(.74, .97, b.y) * smoothstep(1.7, .6, depth), wake = b.z * exp(-b.y * 2.6) * smoothstep(1.7, .5, depth) + .32 * smoothstep(.75, .1, depth) * n2;
    froth = .74 + .30 * w2.g + .34 * w1.g * w2.a + .10 * n2;
    float a = max(max(crest * 1.25, edge * .8 * smoothstep(1.2, .3, steep)), rock);
    float full = smoothstep(.30, .95, a + (w2.g - .5) * .9 + (w1.b - .5) * .5), thin = smoothstep(.012 + .075 * wake, .0, web - .035 * wake) * smoothstep(.04, .5, wake);
    foam = mix(max(full, thin * .8), clamp(a * .55 + wake * .3, 0., 1.), smoothstep(.25, 1.6, foot)) * step(.01, max(a, wake));
    foam = max(foam, smoothstep(.17, .3, length(g)) * smoothstep(.6, .95, gust) * w2.a * (.15 + uRain) * open);
    foam *= smoothstep(-.001, .007, thick);
  }
  vec3 E = uSunCol * max(uSun.y, 0.) * mix(.25, 1., sh) + uSkyCol;
  // after dark the lamps of the town along the beach, as on the sand (lit() in common.js)
  if (uNight > .02 && d < 2600.) E += localLight(vP, vec3(0., 1., 0.)) + gGlow * uHere.x * uNight * vec3(1., .68, .40) * .12;
  E += uNight * vec3(.95, .74, .58) * .022 * home; // Bangkok's river by night, near its border
  vec3 c = body * E * (1. - Tr) * (1. - F) + r * F;
  vec3 H = normalize(V + uSun);
  vec2 ds = H.xz / max(H.y, .02) - N.xz / N.y;
  float v2 = lost * .5 + .00012, D = exp(-min(dot(ds, ds) / (2. * v2), 40.)) / (6.2832 * v2), hv = max(dot(H, V), 0.);
  c += uSunCol * min(D * (.02 + .98 * pow(1. - hv, 5.)) / (4. * max(ny, st * .6) * pow(max(H.y, .2), 4.)), 26.) * sh * smoothstep(-.01, .07, uSun.y) * (1. - foam);
  // the very edge is a film without colour
  float film = smoothstep(.0, .05, thick), cover = (1. - Tr * (1. - F)) * film;
  c = mix(c * film, vec3(.90, .92, .92) * E * .80 * froth, foam);
  if (uLotus.w > 0. && still > .5) {
    vec4 lily = lotus(vP.xz - uLotus.xy, V, foot, depth);
    c = mix(c, lily.rgb * E * .8, lily.a);
    cover = mix(cover, 1., lily.a);
  }
  gl_FragColor = vec4(c, mix(cover, 1., foam)) * in_;
}
`;
