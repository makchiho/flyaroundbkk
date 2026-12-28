// How the small things along the road look: one vertex shader that reads packed models (form.js) out of a texture, and one skin with a
// material for each kind of stuff, made to hold at arm's length. No derivative and no plain texture2D() inside a branch (Windows).
import { BLOCK_GLSL, pick } from './blocks.js';
import { FREE, LOOSE } from './form.js';
import { WIND_GLSL } from '../../shade/wind.js';
export const WIDE = 2048; // corners in a row of the vertex texture
export const PILE_VS =
  WIND_GLSL +
  `
precision highp usampler2D;
uniform float uTime;
uniform usampler2D tVerts;
uniform vec3 uCam;
attribute vec4 iA, iB, iC, iD;  // x y z yaw ; size x y z, kind ; colour, seed ; slope along and across, or lean ; first corner ; shrink
varying vec3 vP, vN, vC;
varying vec2 vW;
varying vec2 vS;        // open sky, own lamps
flat varying vec3 vM;   // material, kind, seed
int s16(uint v) { return int(v << 16) >> 16; }
float s8(uint v) { return clamp(float(int(v << 24) >> 24) / 127., -1., 1.); }
void main() {
  int at = int(iD.z) + int(position.x);
  uvec4 t = texelFetch(tVerts, ivec2(at & ${WIDE - 1}, at / ${WIDE}), 0);
  vec3 p = vec3(float(s16(t.x)), float(int(t.x) >> 16), float(s16(t.y))) * .001;
  uint ink = t.y >> 16;
  vec2 o = vec2(s8(t.z & 255u), s8((t.z >> 8) & 255u));
  vec3 n = vec3(o.x, 1. - abs(o.x) - abs(o.y), o.y);
  if (n.y < 0.) n.xz = (1. - abs(n.zx)) * vec2(n.x < 0. ? -1. : 1., n.z < 0. ? -1. : 1.);
  float m = float((t.z >> 16) & 63u);
  uint so = (t.z >> 22) & 31u;
  vS = vec2(float(so) / 31., float(t.z >> 27) / 31.);
  float loose = 0.;
  if (m > ${FREE - 0.5} && m < ${FREE + LOOSE.length - 0.5}) {
    loose = float(so & 3u) / 3.;
    vS.x = float(so >> 2) / 7.;
    int i = int(m) - ${FREE};
    m = ${LOOSE.map((k, i) => (i < LOOSE.length - 1 ? `i == ${i} ? ${k}. : ` : k + '.')).join('')};
  }
  vS.y *= vS.y * 4.;
  if (iB.w > 99.) {  // a slab beside a lit street: metres from its near edge to the lamps, + 100
    float far = (iB.w - 100. + (2. - p.z) * iB.z) / 8.;
    vS.y = .27 / (1. + far * far);
  }
  vW = m > 31.5 && m < 43.5 ? vec2(float(t.w & 65535u), float(t.w >> 16)) / 65535. : vec2(float(s16(t.w)), float(int(t.w) >> 16)) * .001;
  vC = ink == 65535u ? iC.rgb : pow(vec3(float(ink >> 11) / 31., float((ink >> 5) & 63u) / 63., float(ink & 31u) / 31.), vec3(2.2));
  vM = vec3(m, iB.w, iC.w);
  vec3 z = abs(iB.xyz) * iD.w;
  p *= z;
  n = normalize(n / max(z, vec3(1e-4)));
  if (iB.x < 0.) p.x = -p.x, n.x = -n.x;     // the other way round, as in a mirror
  float q = cos(iA.w), r = sin(iA.w);
  bool thrown = iD.x > 150.;
  if (thrown) {
    // knocked over by a car (loose.js): turned every way, about the axis iA.w, iD.x - 200, iD.y
    vec3 a = vec3(iA.w, iD.x - 200., iD.y);
    float w = sqrt(max(0., 1. - dot(a, a)));
    p += 2. * cross(a, cross(a, p) + w * p);
    n += 2. * cross(a, cross(a, n) + w * n);
    q = 1.; r = 0.;
  } else if (iD.x > 50.) {
    // afloat: it rides on the swell, rolls (x is its length) and swings at its anchor
    float t = uTime * .9 + iC.w * 40.;
    p.y += .055 * sin(t) + .03 * sin(t * 1.9 + 1.) + p.z * .045 * sin(t * 1.27 + 2.) + p.x * .008 * sin(t * .83);
    float yaw = .05 * sin(t * .31) + .03 * sin(t * .17 + 1.);
    q = cos(iA.w + yaw); r = sin(iA.w + yaw);
  } else if (iB.y < 0.) p.xz += p.y * iD.xy;        // what stands leans
  else p.y += p.x * iD.x + p.z * iD.y;       // what lies follows the ground, posts stay upright
  vP = vec3(p.x * q + p.z * r, p.y, -p.x * r + p.z * q) + iA.xyz;
  vN = vec3(n.x * q + n.z * r, n.y, -n.x * r + n.z * q);
  if (loose > 0.) {
    // a wave runs out to the loose end; what blows hard also streams away downwind
    vec2 w = windAt(vP.xz);
    float s = length(w), k = min(s / 11., 1.);
    vec2 to = w / max(s, .01);
    float f = uTime * (2.1 + .32 * s) + dot(vP.xz, vec2(1.9, 1.4)) + iC.w * 40. - loose * 2.2;
    float a = (m == 6. ? .012 + .07 * k : .02 + .17 * k) * loose * loose;
    vP.xz += to * a * (.45 + .55 * sin(f)) + vec2(-to.y, to.x) * a * .5 * sin(f * 1.63 + 1.3);
    vP.y += a * .3 * sin(f * 1.31 + .6);
    vN = normalize(vN + vec3(to.x, 0., to.y) * .5 * k * loose * cos(f));
  }
  vec4 v = viewMatrix * vec4(vP, 1.);
  // what lies on the road is drawn a little nearer, as the road itself is; what stands on it as well, but as a whole and by a hand's breadth
  // at most: with its feet alone its faces would tip forward and swallow what is printed on them
  v.xyz *= 1. - (p.y < .08 && n.y > .9 ? .007 : min(.007, .04 / max(-v.z, .1)));
  gl_Position = projectionMatrix * v;
}
`;
export const PILE_SHADOW = 'void main(){gl_FragColor=vec4(1.);}';
export const PILE_FS =
  BLOCK_GLSL +
  `
uniform sampler2D tInk, tNames;
uniform vec2 uSig[48];
varying vec3 vP, vN, vC;
varying vec2 vW, vS;
flat varying vec3 vM;
#define NX(p, s) textureLod(tNoise, (p) * (s), WLOD(px, s))
float seg(vec2 p, float n) {  // a seven segment figure in 0..1
  int d = int(n + .5);
  int m = d == 0 ? 119 : d == 1 ? 36 : d == 2 ? 93 : d == 3 ? 109 : d == 4 ? 46 : d == 5 ? 107 : d == 6 ? 123 : d == 7 ? 37 : d == 8 ? 127 : 111;
  vec2 q = p - .5;
  float w = .075, s = 0.;
#define HB(b_, v_) if ((m & b_) != 0) s = max(s, step(abs(q.y - (v_)), w) * step(abs(q.x), .25));
#define VB(b_, u_, v_) if ((m & b_) != 0) s = max(s, step(abs(q.x - (u_)), w) * step(abs(q.y - (v_)), .18));
  HB(1, .40) VB(2, -.30, .21) VB(4, .30, .21) HB(8, .0) VB(16, -.30, -.21) VB(32, .30, -.21) HB(64, -.40)
  return s;
}
void main() {
  vec3 P = vP, V = uCam - P, a = vC, e = vec3(0.);
  float d = length(V), px = d * .0009;
  V /= d;
  int m = int(vM.x + .5);
  // the surface's own axes, from how its measure runs across the screen
  vec3 dx = dFdx(P), dy = dFdy(P);
  vec2 ux = dFdx(vW), uy = dFdy(vW);
  vec3 F = normalize(cross(dx, dy) + 1e-9), N = normalize(vN);
  bool back = dot(N, F) * dot(F, V) < 0.;
  if (dot(F, V) < 0.) F = -F;
  if (dot(N, F) < 0.) N = -N;
  vec3 T = dx * uy.y - dy * ux.y, B = dy * ux.x - dx * uy.x;
  float det = ux.x * uy.y - ux.y * uy.x, tl = length(T), bl = length(B);
  T = tl > 1e-9 ? T / tl * sign(det) : vec3(1., 0., 0.);
  B = bl > 1e-9 ? B / bl * sign(det) : vec3(0., 0., 1.);
  // print
  float block = vM.x - 33.;
  vec3 at = m > 32 && m < 44 ? blockUv(int(block + .5), vM.y, clamp(vW, 0., 1.)) : vec3(m == 32 ? vW : vec2(.5 / 2048.), 0.);
  vec3 ink = texture2D(tInk, at.xy).rgb, named = texture2D(tNames, at.xy).rgb;
  vec2 w0 = vW;
  if (m == ${pick('stone')} && vC.r > .3) {
    // the words on a kilometre stone are painted on its concrete and weather with it, in the measure of the stone below
    w0 = vW.y > .499 ? vec2((vW.x - .5) * .56, vW.y * 1.12 - .14) : vec2((vW.x - .5) * .34, .29 + vW.y * .84);
    a *= min(pow(named, vec3(2.2)) * 1.12, 1.);
    m = 2;
  }
  vec2 u = w0 + vec2(vM.z * 7.3, vM.z * 3.1);
  if (veiled(P)) discard;
  float ro = .6, me = 0., f0 = .04, sky = mix(.18, 1., vS.x), own = vS.y, near = 1. - smoothstep(9., 34., d), bump = 0., high = P.y;
  vec4 n = NX(u, .23), g = NX(u, 1.3), k = NX(u, 5.1);
  float dirt = smoothstep(.35, .75, n.g * .55 + g.r * .45), grime = 1. - vS.x;  // dirt gathers where the rag never comes
  vec2 G = vec2(0.);
  // four short chains, not one long one: the parser in front of Direct3D gives up on forty links
  if (m < 10) {
  if (m == 0) {
    // paint on metal: dull patches, chips down to rust, runs below them
    a *= .82 + .30 * n.r;
    float chip = smoothstep(.73, .78, g.g * .62 + n.b * .30 + grime * .10) * smoothstep(.50, .62, n.g);  // in clusters
    float run = smoothstep(.62, .8, NX(vec2(u.x, u.y * .06), 2.1).g) * smoothstep(.5, .75, n.b);
    a = mix(a, vec3(.13, .055, .025) * (.6 + .9 * k.r), max(chip, run * .35));
    a *= 1. - .35 * grime * dirt;
    ro = mix(.40, .85, chip) + .12 * dirt;
    G = (g.rg - .5) * .10 + (k.rg - .5) * chip * .5;
  } else if (m == 1) {
    // galvanised steel: spangle, white bloom, a little rust
    float s = h21(floor(u * 60. + g.rg * 3.));
    a *= .74 + .34 * n.r + (s - .5) * .14 * near;
    float r = smoothstep(.70, .82, g.g * .6 + n.b * .32 + grime * .18);
    a = mix(a, vec3(.17, .08, .04) * (.6 + .8 * k.g), r * .75);
    me = .8 * (1. - r);
    ro = .40 + .18 * n.g + .3 * r;
    G = (g.rg - .5) * .08;
  } else if (m == 2) {
    // concrete: cloudy, pitted, streaked by rain
    float pit = smoothstep(.70, .80, k.g) * near, run = NX(vec2(u.x, u.y * .05), 1.7).g * step(abs(N.y), .6);  // it runs down walls, not over floors
    a *= (.66 + .40 * n.r + .22 * (g.r - .5)) * (1. - .20 * pit) * (1. - .42 * smoothstep(.5, .8, run));
    a = mix(a, a * vec3(.62, .70, .52), smoothstep(.55, .85, n.g + grime * .3) * .5);  // green film
    a *= .86 + .28 * k.a;
    ro = .92;
    G = (g.rg - .5) * .22 + (k.rg - .5) * .22 * near;
  } else if (m == 3) {
    // moulded plastic, bleached and scuffed
    a = mix(a, vec3(dot(a, vec3(.35, .5, .15))) * 1.15, .10 + .16 * n.g);
    a *= (.90 + .18 * n.r) * (1. - .30 * grime * dirt);
    a += .025 * smoothstep(.72, .8, k.g) * near;
    ro = .34 + .22 * g.r;
    f0 = .045;
    G = (n.rg - .5) * .05;
  } else if (m == 4) {
    // wood: long grain with knots
    vec2 q = vec2(u.x * .34, u.y * 5.5 + n.r * .55);
    float gr = textureLod(tNoise, q, WLOD(px, 5.5)).g, fine = textureLod(tNoise, vec2(u.x * 1.7, u.y * 23.), WLOD(px, 23.)).r;
    a *= .55 + .72 * gr + .30 * (fine - .5);
    a = mix(a, a * vec3(.80, .82, .86) + .02, .45 * n.g);
    a *= 1. - .30 * grime * dirt;
    ro = .74;
    G = vec2((fine - .5) * .06, (fine - .5) * .45 + (gr - .5) * .4);
  } else if (m == 5) {
    // cloth: folds and weave; the light behind it shines through
    float w = near * smoothstep(1.6, .6, d) * .5; // finer than the picture from further off
    a *= .84 + .26 * n.r;
    a *= 1. - w * .5 * step(.5, fract((u.x + u.y) * 210.));
    a = mix(a, a * .72, dirt * .35);
    float th = max(dot(-N, uSun), 0.);
    e = a * uSunCol * th * .15 * (d < 220. ? 1. : .6) + a * vec3(1., .74, .42) * uNight * own * .55;
    ro = .92;
    G = (n.rg - .5) * .5 + (g.rg - .5) * .14;
  } else if (m == 6) {
    // leaves: a rib down the middle, darker inside the bush
    float rib = abs(vW.x - .5);
    a *= (.62 + .62 * n.r) * mix(.38, 1.12, vS.x) * (1. + .5 * smoothstep(.06, .0, rib) * near);
    a *= .84 + .32 * g.g;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .22;
    ro = .50;
    gWet = .4;
    N = normalize(N + vec3(0., .35, 0.));
  } else if (m == 7) {
    // glass: what is behind it is only hinted at
    a = a * .22 + vec3(.010, .012, .013);
    ro = .05 + .10 * smoothstep(.55, .8, n.g);
    f0 = .08;
    e = vC * vec3(1., .86, .64) * uNight * .8 * step(.02, own);
  } else if (m == 8) {
    a = mix(vec3(.98, .60, .16), vec3(.62, .34, .08), smoothstep(.35, .8, g.g * .5 + grime * .6)) * (.75 + .4 * n.r);
    me = .92;
    ro = .26 + .30 * n.g + .2 * grime;
    G = (g.rg - .5) * .22;
  } else if (m == 9) {
    a *= .75 + .5 * n.r;
    a = mix(a, vec3(.17, .145, .115), .30 * dirt);
    ro = .84;
    G = (k.rg - .5) * .25;
  }
  } else if (m < 21) {
  if (m == 10) {
    // fruit: a soft shine, specks and blushes
    a *= .80 + .40 * g.r;
    a = mix(a, a * vec3(.55, .60, .35), smoothstep(.66, .82, k.g) * .55 * near);
    a = mix(a, a * vec3(1.15, .75, .45), smoothstep(.45, .75, n.b) * .5);
    ro = .36;
    f0 = .05;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .05;
    G = (k.rg - .5) * .28;
  } else if (m == 11) {
    // grilled: glazed, blistered, charred at the edges
    float c = smoothstep(.50, .74, k.g * .5 + g.r * .5);
    a *= .60 + .85 * k.r;
    a = mix(a, vec3(.022, .012, .007), c * .75);
    ro = .30 + .35 * c;
    f0 = .06;
    G = (k.rg - .5) * 1.1 + (g.rg - .5) * .6;
  } else if (m == 12) {
    // woven strips, over and under
    vec2 q = u * 55., c = floor(q);
    float o = mod(c.x + c.y, 2.), f = smoothstep(.05, .012, px);
    vec2 r = fract(q) - .5;
    float h = o > .5 ? 1. - r.x * r.x * 3.6 : 1. - r.y * r.y * 3.6;
    a *= mix(.70, .42 + .72 * h, f) * (.75 + .4 * n.r + .22 * (h21(c) - .5) * f);
    ro = .66;
    G = (o > .5 ? vec2(r.x, 0.) : vec2(0., r.y)) * f * 1.3;
  } else if (m == 13 || m == 14) {
    vec3 c = m == 13 && min(a.r, a.b) > .6 ? mix(vec3(1., .72, .40), vec3(.86, 1., .94), step(.62, vM.z)) : a;
    e = c * (m == 13 ? uNight * 8. : mix(1.1, 7.5, uNight));
    a = m == 13 ? vec3(.72, .72, .70) : a * .5;
    ro = .3;
  } else if (m == 15) {
    float t = textureLod(tNoise, u * 1.7 + uTime * .02, 2.).g, c = smoothstep(.42, .66, NX(u, 7.).r);
    e = vec3(1., .16, .02) * mix(1.1, 4.2, uNight) * smoothstep(.36, .72, t) * (1. - c * .8);
    a = mix(vec3(.035, .032, .03), vec3(.30, .29, .28), smoothstep(.5, .8, g.b) * c);
    ro = .95;
  } else if (m == 16) {
    float c = NX(u, 9.).g;
    a = mix(a, vec3(.78, .86, .90), .7) * (.62 + .6 * c);
    ro = .10 + .2 * c;
    f0 = .05;
    G = (NX(u, 9.).rg - .5) * 1.6;
    e = a * uSunCol * .03;
  } else if (m == 17) {
    a *= (.86 + .2 * n.r) * (1. - .28 * dirt * grime);
    ro = .88;
    G = (n.rg - .5) * .12;
  } else if (m == 18) {
    // rows of roof tiles running up v
    vec2 q = vec2(u.x / .21, u.y / .29), c = vec2(floor(q.x), floor(q.y));
    float f = smoothstep(.22, .05, px), s = sin(fract(q.x) * 3.1416), l = fract(q.y);
    a *= mix(.86, (.55 + .55 * s) * mix(.55, 1.1, smoothstep(.0, .16, l)), f) * (.80 + .36 * mix(.5, h21(c + 5.), f));
    a = mix(a, a * vec3(.42, .46, .38), smoothstep(.45, .8, n.g) * .55);
    ro = .62;
    G = vec2(-cos(fract(q.x) * 3.1416) * .55, l < .14 ? -.8 : .05) * f;
  } else if (m == 19) {
    a *= .60 + .52 * n.r + .40 * (k.r - .5);
    ro = .97;
    G = (g.rg - .5) * .5 + (k.rg - .5) * .8;
  } else if (m == 20) {
    // loose grains
    vec2 q = u * 170., c = floor(q);
    float f = smoothstep(.006, .0015, px), v = h21(c);
    a *= (.72 + .36 * n.r + .2 * (g.g - .5)) * mix(1., .62 + .7 * v, f);
    ro = .8;
    G = (h22(c) - .5) * 1.3 * f + (g.rg - .5) * .35;
  }
  } else if (m < 30) {
  if (m == 21) {
    // blossoms threaded close together
    vec2 q = u * 62., c = floor(q), r = fract(q) - .5;
    float f = smoothstep(.03, .006, px), v = h21(c);
    a *= mix(.85, (.45 + .85 * smoothstep(.55, .1, length(r))) * (.72 + .5 * v), f);
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .10;
    ro = .85;
    G = r * f * 1.4;
  } else if (m == 22) {
    a *= .85 + .2 * n.r;
    me = 1.;
    ro = .10 + .18 * smoothstep(.45, .8, g.g) + .2 * grime;
    G = (n.rg - .5) * .05;
  } else if (m == 23) {
    // road paint: worn through where wheels run
    float w = smoothstep(.34, .60, g.r * .55 + k.g * .3 + n.b * .25);
    if (w < fract(ign() * .7 + .15) * .9) discard;
    a *= .78 + .3 * n.r;
    ro = .7;
    sky = 1.;
    G = (k.rg - .5) * .3;
  } else if (m == 24) {
    // throws the light of lamps back to whoever holds them
    vec2 c = fract(u * 190.) - .5;
    e = a * uNight * 3.2 * smoothstep(90., 12., d) + a * uNight * .3;
    a *= .75 + .4 * smoothstep(.5, .1, length(c)) * near;
    ro = .16;
    f0 = .07;
  } else if (m == 25) {
    vec2 s = uSig[int(mod(vM.y, 48.))];
    float on = step(abs(vW.x - (s.x > 1.5 ? 2. : s.x > .5 ? 1. : 0.)), .1);
    vec3 c = vW.x < .5 ? vec3(1., .035, .02) : vW.x < 1.5 ? vec3(1., .42, .02) : vec3(.03, .95, .35);
    vec2 q = fract(P.xy * 62.) - .5;
    float led = mix(1., .25 + 1.5 * smoothstep(.42, .2, length(vec2(fract((P.x + P.z) * 62.) - .5, q.y))), smoothstep(.02, .006, px));
    a = c * .09;
    e = c * on * led * mix(5.5, 3.6, uNight);
    ro = .22;
  } else if (m == 26) {
    vec2 s = uSig[int(mod(vM.y, 48.))];
    float t = min(ceil(s.y), 99.), l = floor(t / 10.), q = vW.x < 1. ? l : t - l * 10.;
    float on = (vW.x < 1. && l < .5) || s.y < 0. ? 0. : seg(vec2((fract(vW.x) - .5) * 1.25 + .5, (vW.y - .5) * 1.2 + .5), q);
    vec3 c = s.x < .5 ? vec3(1., .05, .02) : s.x < 1.5 ? vec3(1., .42, .02) : vec3(.05, 1., .35);
    a = vec3(.012);
    e = c * on * mix(4., 2.8, uNight);
  } else if (m == 27) {
    a *= .5 + .3 * n.r;
    ro = .06;
    f0 = .06;
    e = vC * uSunCol * (.05 + .10 * pow(max(dot(-V, uSun), 0.), 3.)) + vC * uNight * (.10 + own * .5);
  } else if (m == 28) {
    float r = NX(vec2(u.x, u.y * .22), 2.3).g, c = NX(vec2(u.x, u.y * .3), 6.).r;
    a *= .38 + .9 * r + .35 * (c - .5);
    a = mix(a, vec3(.20, .22, .17), smoothstep(.55, .75, n.g) * .5);
    ro = .93;
    G = (vec2(r, n.r) - .5) * 1.4 + (vec2(c, k.r) - .5) * .9;
  } else if (m == 29) {
    e = a * mix(1.3, 5., uNight);
    a *= .2;
    ro = .2;
  }
  } else {
  if (m == 30) {
    a *= .90 + .14 * n.r;
    a = mix(a, vec3(.20, .17, .13), .22 * dirt * smoothstep(1., .2, abs(high)) + .10 * grime);
    ro = .20 + .16 * dirt;
    f0 = .055;
    G = (n.rg - .5) * .03;
  } else if (m == 44) {
    // grease, slops, soot: thickest in the middle, eaten away at the rim
    float r = length(vW), t = smoothstep(1., .25, r + (n.g - .5) * .9 + (g.g - .5) * .35);
float c = NX(u, 16.).g * .6 + NX(u, 5.).r * .4;  // spatters and dried rims, not a screen of dots
    if (t * smoothstep(70., 30., d) < c * 1.35 + .02 + (ign() - .5) * .2) discard;
    a *= .6 + .7 * g.r;
    ro = mix(.85, .38, smoothstep(.55, .8, n.b + t * .2));
    sky = 1.;
  } else if (m == 46 || m == 47) {
    // three layers of leaves, each turned its own way, the lower ones in the dark
    float top = 0., tone = .5, size = m == 47 ? 5.2 : 11.;
    for (int i = 0; i < 3; i++) {
      float s = size * (1. - float(i) * .18);
      vec2 q = u * s + float(i) * 3.7, c = floor(q), f = fract(q) - .5;
      float r = h21(c + float(i) * 17.) * 6.28;
      f = mat2(cos(r), sin(r), -sin(r), cos(r)) * f;
      float l = 1. - abs(f.x) * 3.1 - f.y * f.y * 3.6, h = smoothstep(0., .25, l) * (1. - .28 * float(i));
      if (h > top) {
        top = h;
        tone = h21(c + 5.);
        G = vec2(f.x * 1.6, (tone - .5) * .9) + (g.rg - .5) * .5;
      }
    }
    float far = smoothstep(.05, .16, px * size);  // too small to be told apart
    top = mix(top, .62, far);
    if (top + (n.r - .5) * .4 < (m == 47 ? .86 : .62) * smoothstep(.75, .1, abs(dot(N, V)))) discard;
    a *= (.10 + 1.15 * top * top) * (.62 + .76 * mix(tone, .5, far)) * (.75 + .5 * n.g);
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .10;
    ro = .62;
    gWet = .4;
  } else if (m == 56) {
    // a net: threads crossing askew, in the distance a haze of them; where folds lie on one another it is closer
    vec2 g = abs(fract(vec2(w0.x + w0.y, w0.x - w0.y) * 17.) - .5);
    float s = clamp(px * 22., .02, 1.), thread = .055 + .05 * smoothstep(.55, .8, n.b),
      c = clamp((thread + .5 * s - .5 + max(g.x, g.y)) / s, 0., 1.);
    c = mix(c, .30, smoothstep(.35, .9, s)) + .45 * smoothstep(.55, .8, n.g);
    if (c < ign() * .98 + .01) discard;
    a *= .75 + .5 * n.r;
    e = a * uSunCol * max(dot(-N, uSun), 0.) * .16;
    ro = .5;
  } else if (m == 45) {
    float r = length(vW), t = smoothstep(1., .86, r + (n.g - .5) * .8);
    if (t < ign() * .98 + .01) discard;
    a *= .5;
    ro = .05;
    f0 = .03;
    sky = 1.;
  } else if (m == 31) {
    a *= .5;
    ro = .95;
    sky *= .5;
  } else {
    // printed: vinyl, reflecting foil, paper behind plastic
    a = pow(at.z > .5 ? named : ink, vec3(2.2));
    int b = m - 33;
    if (back && b != 4) a = vec3(.30, .31, .32) * (.8 + .3 * n.r);
    else e = a * uNight * (b == 0 || b > 5 ? .55 * smoothstep(160., 30., d) + .10 : b == 3 ? 1.5 : .03 + own * .6);
    a *= .92 + .12 * n.r;
    a = mix(a, a * vec3(.72, .68, .60), smoothstep(.55, .85, n.g) * .45);
    ro = .42 + .2 * n.g;
    G = (n.rg - .5) * .07;
  }
  }
  N = normalize(N + (T * G.x + B * G.y) * mix(.0, 1., smoothstep(26., 4., d)));
  gGlow = mix(.9, .5, smoothstep(0., .6, own));
  vec3 lamp = mix(vec3(1., .72, .40), vec3(.80, .98, .92), step(.62, vM.z)) * own * uNight;
  vec3 c = lit(a, N, P, ro, me, f0, sky) + a * (1. - me * .6) * lamp * 1.15;
  gl_FragColor = vec4(c + e, 1.);
}
`;
