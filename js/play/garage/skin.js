// The paint of the vehicle you drive. The body is shaded by the same code as the street traffic (js/traffic/shade.js), so that a car does
// not change its looks when it becomes yours; but it stands under a full matrix, its parts move, it can be dented and gets dirty, and its
// glass is real glass over a real interior, with rain on it.
import { mat, riding } from '../../engine.js';
import { COMMON, WIN } from '../../glsl.js';
import { HEAD, MAIN, CAR_HEAD, vehFS } from '../../traffic/shade.js';
import { CAR, INSIDE, LAMPS } from '../../traffic/shade-car.js';
import { BIG, BIG_HEAD } from '../../traffic/shade-big.js';
import { BIKE } from '../../traffic/shade-bike.js';
import { sheet } from '../../traffic/ink.js';
import * as THREE from 'three';
const VS = `
attribute vec3 aC;
attribute float aM, aG;
attribute vec2 aW;
uniform mat4 uG[16];     // from each part to the vehicle
uniform vec3 uE[16];     // the eye, in the axes of each part
uniform mat4 uMe;        // from the vehicle to the scene, measured from the eye: exact however far from the origin
uniform vec4 uPaint, uState;  // paint, variant + 8 * tone ; wheel angle of the front and rear axle, flags + seed, -
uniform vec4 uDent[4];   // where, and how deep
uniform vec3 uDentTo[4]; // which way it was pushed
uniform vec3 uCam;
#ifdef BIGS
uniform vec4 uB[36], uT[16];
#endif
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS, vK, vB;
flat varying vec3 vC, vE;
flat varying vec2 vF;
const vec3 TONE[8] = vec3[8](vec3(1.), vec3(.78, .44, .02), vec3(.72, .72, .70), vec3(.70, .60, .40), vec3(.02, .07, .30), vec3(.50, .02, .02),
                             vec3(.02, .22, .10), vec3(.03, .03, .035));
void main() {
  float part = floor(aM / 32. + .001), var = mod(uPaint.w, 8.), tone = floor(uPaint.w / 8. + .001), sd = fract(uState.z), fl = floor(uState.z);
  int g = int(aG + .5);
  vec3 p = position, n = normal;
#ifdef BIGS
  if (var < .5) var = 4.;
  vec4 Z = uB[(min(int(var + .5), 4) - 1) * 9 + 8];
  float up_ = max(p.y - 1., 0.);
  p.x -= Z.y * pow(up_ / 2.1, 1.4) * smoothstep(uT[1].x - 1.4, uT[1].x - .2, p.x);
  p.y += up_ * (Z.x - 1.);
#endif
  vL = p;
  vO = n;
  if (g == 0 || g > 6 && g < 9)
    for (int i = 0; i < 4; i++) {
      vec4 D = uDent[i];
      if (D.w > .001) {
        vec3 q = p - D.xyz;
        float k = exp(-dot(q, q) * 7.) * D.w, wave = sin(q.x * 23. + q.y * 31.) * sin(q.z * 27. - q.y * 17.);
        p += uDentTo[i] * k * (1. + .35 * wave);
        n = normalize(n + q * k * 9. * abs(dot(n, uDentTo[i])) + vec3(wave, -wave, wave) * k * .8);
      }
    }
  vec3 w = (uG[g] * vec4(p, 1.)).xyz, m = mat3(uG[g]) * n;
  vec3 r = (uMe * vec4(w, 1.)).xyz;
  vN = mat3(uMe) * m;
  vP = r + uCam;
  vE = uE[g];
  vF = normalize(vec2(uMe[0].x, -uMe[0].z) + vec2(1e-6, 0.));
  vS = vec4(var, tone, fl, sd);
  vK = vec4(tone < .5 ? uPaint.rgb : TONE[int(tone)], aM - part * 32.);
  vB = vec4(uPaint.rgb, position.x > 0. ? uState.x : uState.y);
  vC = aC;
  vW = aW;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.);
}
`;
const defs = (o) =>
  (o.boats ? '#define BOATS\n' : '') +
  (o.cars ? '#define CARS\n' : '') +
  (o.bigs ? '#define BIGS\n' : '') +
  (o.bikes ? '#define BIKES\n' : '');
// Axes by the matrix instead of the heading alone; sunlight kept off by a roof of its own; dirt that comes with driving
const OWN = `
uniform mat3 uAx;
uniform vec4 uRoof;  // of an open vehicle: from x, to x, half width, height; height 0: none
uniform float uDirt;
float roofed(vec3 L, vec3 d) {
  if (uRoof.w < .1 || L.y > uRoof.w - .03 || d.y < .02) return 1.;
  vec2 q = L.xz + d.xz * (uRoof.w - L.y) / d.y;
  float e = max(max(uRoof.x - q.x, q.x - uRoof.y), abs(q.y) - uRoof.z);
  return smoothstep(-.05, .05, e);
}
`;
const own = (s) =>
  s
    .replace(/vec3 world\(vec3 d\)[^\n]*/, OWN + 'vec3 world(vec3 d) { return uAx * d; }')
    .replace(/vec3 local\(vec3 d\)[^\n]*/, 'vec3 local(vec3 d) { return d * uAx; }')
    .replace('float worn = .25 + .75 * fract(sd * 43.),', 'float worn = .15 + .35 * fract(sd * 43.) + uDirt * 2.4,')
    .replace('film = clamp(film * worn', 'film = clamp((film + uDirt * .22 * smoothstep(1.3, .5, y)) * worn');
// varnished planks, vW = metres along and share of the height (9: a floor, seen from above), and canvas in stripes
const WOOD = `
  } else if (m == 23) {
    bool floor_ = vW.y > 5.;
    vec4 g = ns(vec2(L.x * .23, floor_ ? L.z * 3.1 : L.y * 3.1) + L.z * .05), n_ = ns(vec2(L.x + L.z, L.y * 2.) * .21);
    float q = floor_ ? L.z / .14 : L.y / .15, i = floor(q), f_ = fract(q);
    s.a = vC * (.62 + .78 * g.r) * (.80 + .4 * h11(i * 3.7));
    s.a *= 1. - .7 * line((min(f_, 1. - f_)) * .15, .005, fwidth(q) * .15);
    float wear_ = smoothstep(.45, .75, n_.g);
    s.a = mix(s.a, s.a * 1.5 + .02, wear_ * (floor_ ? .7 : .35));
    float weed = smoothstep(.16 + .10 * n_.g, -.02, L.y) * (floor_ ? 0. : 1.);
    s.a = mix(s.a, vec3(.028, .034, .020), weed * .85);
    s.ro = mix(floor_ ? .62 : .36, .25, weed);
    s.coat = floor_ ? 0. : .55 * (1. - wear_ * .6);
    s.ao = 1.;
  } else if (m == 24) {
    vec4 n_ = ns(L.xz * .31 + L.y * .2);
    bool own_ = vC.r > .99 && vC.g > .99;
    vec3 c_ = own_ ? vB.rgb : vC;
    if (own_ && vW.y < 8.) c_ = mix(c_, vec3(.72, .71, .66), cov(abs(fract(L.x / .5) - .5) * .5 - .125, fd.x));
    s.a = c_ * (.82 + .3 * n_.r);
    s.ro = .8;
    s.f0 = .025;
    s.ao = 1.;
    N = normalize(N + (n_.gbr - .5) * .16);
    s.e = s.a * uSunCol * max(uSun.y, 0.) * .10 * step(dot(N, world(vec3(0., 1., 0.))), 0.);  // the sun shines through, seen from below
  `;
const BODY = (o) =>
  defs(o) +
  COMMON +
  own(HEAD) +
  (o.cars ? CAR_HEAD + INSIDE + LAMPS + own(CAR) : '') +
  (o.bigs ? BIG_HEAD + INSIDE + LAMPS + BIG : '') +
  (o.bikes ? INSIDE + BIKE : '') +
  MAIN.replace('else if (m == 1) pane(s, N, vl, d, fw, glass, shine);', '')
    .replace('} else if (m == 3) {', (o.boats ? WOOD : '') + '} else if (m == 3) {')
    .replace(
      'vec3 paint = vC.b',
      'gVis = roofed(L, uSun * uAx);\n  s.ao *= uRoof.w > .1 && L.y < uRoof.w - .03 ? mix(.55, 1., smoothstep(1.1, .3, L.y)) : 1.;\n  vec3 paint = vC.b',
    );
// ---- inside: seats, dashboard, doors from within ----
const TRIM_FS = `
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS, vK, vB;
flat varying vec3 vC, vE;
flat varying vec2 vF;
uniform mat3 uAx;
uniform vec4 uCabA, uCabB;  // front foot, front head, rear head, rear foot of the glass; half width at belt and roof, height of belt and roof
uniform float uLit, uBack;  // instruments lit; seen from the seat
uniform vec4 uRead;         // what the instruments say: km/h, gear, fuel, clock
uniform sampler2D tInk;
float cov(float d, float w) { return clamp(.5 - d / max(w, 1e-4), 0., 1.); }
float bx(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float digit(float n, vec2 p) {
  if (min(p.x, p.y) < 0. || max(p.x, p.y) > 1.) return 0.;
  return textureLod(tInk, vec2((n + p.x) / 16., 1. - (1. - p.y) / 16.), 0.).r;
}
// how much of the sun comes in through the glass to this place
float through(vec3 o, vec3 d) {
  float rise = max(uCabB.w - uCabB.z, .05), belt = uCabB.z, ks = (uCabB.x - uCabB.y) / rise, sg = d.z > 0. ? 1. : -1.;
  float up_ = max(o.y - belt, 0.), ts = (uCabB.x - ks * up_ - sg * o.z) / max(sg * d.z + ks * max(d.y, 0.), 1e-3);
  float kx = d.x > 0. ? (uCabA.x - uCabA.y) / rise : (uCabA.z - uCabA.w) / rise;
  float tx = d.x > 0. ? (uCabA.x - kx * up_ - o.x) / max(d.x + kx * max(d.y, 0.), 1e-3) : (o.x - uCabA.w - kx * up_) / max(-d.x + kx * max(d.y, 0.), 1e-3);
  float t = min(ts, tx), y = o.y + d.y * t;
  return smoothstep(belt - .01, belt + .03, y) * smoothstep(uCabB.w - .02, uCabB.w - .08, y);
}
void main() {
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(uCam - vP), L = vL, n = normalize(vO) * (gl_FrontFacing ? 1. : -1.);
  int m = int(vK.w + .5);
  float d = length(uCam - vP), near_ = smoothstep(5., 1.2, d), sd = vS.w;
  vec3 a = vC, e = vec3(0.);
  float ro = .6, f0 = .035, me = 0.;
  vec4 n1 = ns(L.xz * 9. + L.y * 7.);
  if (m == 0) {         // soft black plastic with a grain
    a *= 1. + .25 * (n1.b - .5) * near_;
    ro = .55;
  } else if (m == 1) {  // woven cloth, seams along the edges of the cushion
    float w = sin(L.x * 900.) * sin((L.z + L.y) * 900.) * smoothstep(1.4, .5, d);
    a *= .92 + .14 * w + .3 * (n1.g - .5);
    a *= 1. - .55 * cov(abs(abs(vW.x) - .62) - .012, fwidth(vW.x)) * near_;
    ro = .95;
    f0 = .02;
  } else if (m == 2) {  // headliner and pillars
    a *= .95 + .1 * n1.b * near_;
    ro = .9;
    f0 = .02;
  } else if (m == 3) {  // carpet and rubber mats
    a *= .7 + .6 * ns(L.xz * 23.).b;
    ro = 1.;
    f0 = .01;
  } else if (m == 4) {  // a dial: vC.x 0 speed, 1 revs; vW from the middle, 1 at the edge
    float r = length(vW), an = atan(vW.x, -vW.y), k = (an / 3.14159 * 180. + 180. - 45.) / 270.;  // 0 at the lower left, clockwise as the driver sees it
    float big = vC.x < .5 ? 9. : 8., q = k * big, w = fwidth(r);
    a = vec3(.012);
    float inn = step(0., k) * step(k, 1.);
    float major = cov(abs(fract(q + .5) - .5) / big * 4.7 * r - .012, fwidth(q) / big * 4.7 * r) * cov(abs(r - .86) - .07, w) * inn;
    float minor = cov(abs(fract(q * 5. + .5) - .5) / big / 5. * 4.7 * r - .005, fwidth(q) / big * 4.7 * r) * cov(abs(r - .90) - .03, w) * inn;
    float t = max(major, minor * .6);
    // figures at every second mark
    float i = floor(q + .5), ang = (i / big * 270. - 135.) * .0174533;
    vec2 c = vec2(sin(ang), cos(ang)) * .62, p = (vW - c) / vec2(vC.x < .5 ? .30 : .16, .2) + .5;
    float num = vC.x < .5 ? i * 20. : i;
    if (inn > .5 && (vC.x > .5 || true)) {
      float many = num > 99.5 ? 3. : num > 9.5 ? 2. : 1., x = p.x * (vC.x < .5 ? 3. : 1.) - (vC.x < .5 ? (3. - many) * .5 : 0.), j = floor(x);
      if (j >= 0. && j < many) t = max(t, digit(mod(floor(num / pow(10., many - 1. - j) + .01), 10.), vec2((x - j) * .8 + .1, p.y)));
    }
    vec3 ink_ = vC.x > .5 && k > .82 ? vec3(1., .10, .06) : vec3(.85, .90, 1.);
    e = ink_ * t * mix(.25 * (uSkyCol.g * .3 + .02), 1.1, uLit);
    e += vec3(.05, .10, .22) * uLit * .12 * smoothstep(1., .2, r);
    a = mix(a, vec3(.35), cov(abs(r - .985) - .02, w));
    ro = .25;
    // odometer, or the gear
    if (vC.x < .5) {
      vec2 g = (vW - vec2(-.24, -.52)) / vec2(.48, .14);
      float j = floor(g.x * 5.);
      if (j >= 0. && j < 5. && g.y > 0. && g.y < 1.) e += vec3(.8, .9, 1.) * uLit * .7 * digit(floor(mod(uRead.x * 0. + 12473. / pow(10., 4. - j), 10.)), vec2(fract(g.x * 5.) * .8 + .1, g.y));
    } else {
      vec2 g = (vW - vec2(-.13, -.70)) / vec2(.26, .34);
      if (min(g.x, g.y) > 0. && max(g.x, g.y) < 1.) e += vec3(1., .55, .2) * mix(.3, 1.1, uLit) * (uRead.y > .5 ? digit(uRead.y, vec2(g.x * .8 + .1, g.y)) : cov(abs(g.y - .5) - .06, fwidth(g.y)) * step(abs(g.x - .5), .3));
    }
  } else if (m == 5) {  // the screen in the middle: a little map in no hurry
    vec2 p = vW, q = p * vec2(5., 3.) + vec2(uTime * .02, uTime * .013), f = abs(fract(q + ns(floor(q) * .37).rg * .3) - .5);
    float road = max(cov(f.x - .05, fwidth(q.x)), cov(f.y - .05, fwidth(q.y)));
    vec3 s = mix(vec3(.05, .09, .10), vec3(.35, .40, .42), road);
    s = mix(s, vec3(.10, .45, 1.), cov(length((p - .5) * vec2(1.6, 1.)) - .045, fwidth(p.y)));
    s = mix(s, vec3(.02, .025, .03), step(p.y, .13));
    float in_ = step(.015, p.x) * step(p.x, .985) * step(.02, p.y) * step(p.y, .98);
    e = s * in_ * mix(.55, .32, uNight);
    a = vec3(.008);
    ro = .12;
  } else if (m == 6) {  // bright metal
    me = 1.;
    ro = .25;
  } else if (m == 7) {  // rows of buttons
    vec2 f = fract(vW * vec2(6., 3.)), g = abs(f - .5);
    float b = cov(max(g.x - .38, g.y - .34), .05);
    a = mix(vec3(.012), vec3(.045), b);
    e = vec3(.8, .9, 1.) * uLit * .25 * cov(length(f - .5) - .09, .04);
    ro = .4;
  } else if (m == 8) {  // leather, stitched
    a *= .85 + .3 * n1.g;
    a = mix(a, vec3(.45, .40, .33), cov(abs(abs(vW.x) - .62) - .006, fwidth(vW.x)) * step(.4, fract(L.x * 60. + L.y * 60.)) * near_ * .7);
    ro = .42;
    f0 = .045;
  } else if (m == 9) {  // mirror
    vec3 r = reflect(-V, N);
    e = envMap(r, .1) * .8;
    a = vec3(0.);
    ro = .1;
  } else if (m == 10) { // the red lamp that says the cab is free, seen from behind it is a box
    float t = textureLod(tInk, vec2(vW.x * 3. / 16., 1. - (3. + 1. - vW.y) / 16.), 0.).r;
    e = vec3(1., .05, .02) * t * 2.2 * vC.x;
    a = vec3(.012);
  } else if (m == 11) { // flowers of a garland
    a = mix(vec3(.75, .72, .62), vec3(.80, .38, .03), step(.6, fract(L.y * 28.)));
    ro = .9;
  } else if (m == 12) { // doors from within: card below, armrest and pocket as shadows
    float y = (L.y - uCabB.z) / .5;   // 0 at the belt, -1 half a metre lower
    float w = fwidth(y), x = L.x;
    a = mix(vC, vC * .55, cov(abs(y + .52) - .10, w));
    a *= 1. - .6 * cov(abs(y + .40) - .012, w) - .6 * cov(abs(y + .16) - .008, w);
    a = mix(a, vec3(.012), cov(y + 1.02, w) * .8);
    a *= 1. + .25 * (n1.b - .5) * near_;
    ro = .6;
  }
  // light: what the windows let in, less the deeper you look
  float belt = uCabB.z, deep = smoothstep(.30, belt + .25, L.y), side = abs(n.z) * .35 + abs(n.x) * .25;
  vec3 amb = (uSkyCol * .30 + uGndCol * .10 + uSunCol * max(uSun.y, 0.) * .028) * .8 + uNight * vec3(.020, .017, .014);
  if (uNight > .02) amb += localLight(vP, vec3(0., 1., 0.)) * .13;
  vec3 c = a * (1. - me) * amb * (.45 + .55 * n.y + side) * (.18 + .9 * deep);
  float nl = dot(N, uSun);
  if (nl > 0. && uSunCol.r + uSunCol.b > 1e-3) {
    float in_ = through(L + n * .02, uSun * uAx);
    if (in_ > .001) c += a * (1. - me) * uSunCol * nl * in_ * .62 * shadow(vP + uSun * .6, N) * cloudSh(vP.xz);
  }
  vec3 R = reflect(-V, N), F = mix(vec3(f0), a, me);
  F += (max(vec3(1. - ro), F) - F) * pow(1. - max(dot(N, V), 0.), 5.) * .5;
  c += envMap(vec3(R.x, abs(R.y) * .6 + .1, R.z), ro) * F * (.12 + .5 * deep) * .5;
  // the instruments light the hands and the wheel a little
  c += a * vec3(.25, .42, .75) * uLit * .05 * exp(-6. * length(L - vec3(uCabA.x - .55, belt, .37)));
  gl_FragColor = vec4(max(c + e, 0.), 1.);
}
`;
// ---- glass ----
const GLASS_FS = `
varying vec3 vP, vN, vL, vO;
varying vec2 vW;
flat varying vec4 vS, vK, vB;
flat varying vec3 vC, vE;
flat varying vec2 vF;
uniform vec4 uT[16];
uniform float uBack;    // 1 seen from the seat
uniform vec4 uWipe;     // place of the wipers in their turn 0..1 (below 0: at rest), length of a turn in seconds, speed of the car m/s, -
uniform vec3 uFilm;     // light the glass lets through: windscreen, sides, rear
STREET
// drops: tilt of the water's surface, and how much of the place is water. They grow, hang, and run off along \`flow\`
vec3 drops(vec2 p, vec2 flow, float much) {
  vec3 s = vec3(0.);
  for (int i = 0; i < 2; i++) {   // small ones that stand
    vec2 q = p * (i == 0 ? 55. : 110.) + float(i) * 7.7, c = floor(q), o = h22(c);
    float life = fract(uTime * (.10 + .15 * o.x) + o.y), r = (.15 + .28 * h21(c + 3.1)) * smoothstep(0., .15, life) * smoothstep(1., .8, life);
    vec2 e = fract(q) - mix(vec2(.35), vec2(.65), o);
    float l = length(e), on_ = step(h21(c + 9.7), much * .8) * smoothstep(r, r * .7, l);
    s += vec3(e / max(r, .02), 1.) * on_;
  }
  // big ones that run, each in its own lane, with a wake of beads
  vec2 ax = vec2(-flow.y, flow.x);
  float lane = dot(p, ax) * 17., i = floor(lane), h = h11(i * 1.31), v = dot(p, flow) * 3.2 - uTime * (.25 + .5 * h) * (.6 + length(flow));
  float j = floor(v + h * 9.), k = h21(vec2(i, j));
  float x = fract(lane) - .5 - .22 * sin(dot(p, flow) * 26. + h * 40.) * (.4 + .6 * h), y = fract(v + h * 9.) - .8;
  float on_ = step(k, much * .55), head = smoothstep(.20, .12, length(vec2(x, y * 5.2)));
  float wake = smoothstep(.10, .05, abs(x)) * step(y, 0.) * smoothstep(-.75, 0., y) * step(.35, fract(dot(p, flow) * 46. + k));
  s += vec3(vec2(ax * x * 5. + flow * y * 5.), 1.) * head * on_ + vec3(ax * x * 7., .6) * wake * on_ * .7;
  return vec3(s.xy, min(s.z, 1.));
}
void main() {
  bool back = !gl_FrontFacing;
  vec3 N = normalize(vN), V = normalize(uCam - vP);
  if (dot(N, V) < 0.) N = -N;
  float w = vC.x, hh = vC.y, d = length(uCam - vP), sd = vS.w;
  int id = int(vC.z + .5);
  bool screen = id == 0 || id == 3;
  float u = screen ? (1. - abs(vW.x)) * w * .5 : min(vW.x, 1. - vW.x) * w, v = vW.y * hh;
  // black band round the glass, rubber, painted metal over it: as on the cars of the traffic
  float rub = screen ? .035 : .014, headr = screen ? .97 : .935, fu = fwidth(u) + 1e-4, fv = fwidth(v) + 1e-4;
  float g = min(min(u, v - .012) - rub, headr * hh - v - rub), k = cov(-g, max(fu, fv) * .7 + fwidth(g) * .3);
  vec3 amb = uSkyCol * .30 + uGndCol * .12 + uSunCol * max(uSun.y, 0.) * .10 + uNight * vec3(.03, .025, .018);
  if (uNight > .02) amb += localLight(vP, N) * .3;
  vec3 frame_ = (vW.y > headr && uBack < .5 ? vK.rgb * .9 : vec3(.011)) * amb;
  float film = id == 0 ? uFilm.x : id == 3 || id == 4 ? uFilm.z : uFilm.y;
  film = mix(film, max(film, .90), uBack);
  float a = 1. - film;
  vec3 c = vec3(0.), M = N;
  // rain
  float wet = uWet * smoothstep(9., 2.5, d), hold = 0.;
  if (wet > .01) {
    vec2 p = screen ? vec2(vW.x * w * .5, v) : vec2(vW.x * w * (vL.z > 0. ? 1. : -1.), v);
    float clear_ = 0.;
    if (id == 0 && uWipe.x >= 0.) {
      // time since a blade last passed here, by the angle round the nearer pivot
      for (int i = 0; i < 2; i++) {
        vec2 q = vec2(vW.x, vW.y) * vec2(w * .5, hh) - vec2(i == 0 ? .62 : -.06, -.03) * vec2(w * .72, 1.);
        float r = length(q), an = clamp(atan(q.y, -q.x) / 2.0 , 0., 1.);
        float up_ = acos(1. - 2. * an) / 6.2832, t0 = fract(uWipe.x - up_), t1 = fract(uWipe.x - 1. + up_), since = min(t0, t1) * uWipe.y;
        float reach_ = smoothstep(w * .40, w * .385, r) * step(.05, q.y + .06) * step(atan(q.y, -q.x), 2.0);
        clear_ = max(clear_, reach_ * (1. - .55 * smoothstep(.05, 1.6, since)));
      }
    }
    float fast = clamp(uWipe.z / 22., 0., 1.);
    vec2 flow = id == 0 ? mix(vec2(0., -1.), vec2(.2 * vW.x, 1.), smoothstep(.35, .8, fast)) : id == 3 ? vec2(0., -1.) : mix(vec2(0., -1.), vec2(vL.z > 0. ? -1. : 1., -.15), smoothstep(.15, .7, fast));
    vec3 b = drops(p, normalize(flow), (.35 + .65 * uRain) * wet) * (1. - clear_);
    if (b.z > .01) {
      vec3 t1 = normalize(cross(N, vec3(vF.x, .01, -vF.y))), t2 = cross(t1, N);
      vec3 tilt = t1 * b.x + t2 * b.y;
      M = normalize(N + tilt * .4);
      // each drop is a small lens that shows the street upside down
      vec3 look = normalize(-V - tilt * .9);
      vec3 seen = street(uBack > .5 ? look : normalize(reflect(-V, M)), vP, max(vL.y, .1), .08);
      hold = b.z * .8;
      c += seen * hold * (uBack > .5 ? .85 : .55);
      a = mix(a, 1., hold * .7);
    }
    a = mix(a, max(a, .10), wet * (1. - clear_));       // the film of water itself
    c += amb * .035 * wet * (1. - clear_);
  }
  if (id == 0) {
    // dust where the wipers do not reach, the yearly sticker of the tax, a darker strip along the top
    float swept = min(length((vW - vec2(-.72, -.12)) * vec2(.95, 1.)), length((vW - vec2(.02, -.12)) * vec2(.95, 1.)));
    float dust = (.05 + .1 * uDirt) * smoothstep(.72, .86, swept) + .015 + .03 * uDirt;
    c += vec3(.10, .095, .085) * amb * 2. * dust;
    a = mix(a, 1., dust);
    float strip = .7 * smoothstep(.88, .96, vW.y);
    a = mix(a, 1., strip);
    float st = cov(bx(vec2((vW.x + .84) * w * .5, v - .09), vec2(0.), vec2(.033, .036), .006), fu);
    c = mix(c, vec3(.35, .40, .42) * amb, st);
    a = mix(a, 1., st);
  } else if (id == 3 && fract(sd * 31.) < .8) a = mix(a, 1., .35 * smoothstep(.45, .55, abs(fract(v / .028) - .5) * 2. - .1) * step(.8, abs(fract(v / .028) - .5) * 2.) * smoothstep(5., 2., d));
  float nv = max(dot(M, V), 1e-3), F = (.045 + .955 * pow(1. - nv, 5.)) * mix(1., .35, uBack);
  vec3 refl = uBack > .5 ? envMap(reflect(-V, M), .3) * .4 : street(reflect(-V, M), vP, max(vL.y, .1), .03);
  c = c * (1. - F) + refl * F;
  a = 1. - (1. - a) * (1. - F);
  vec3 H = normalize(V + uSun);
  float nl = max(dot(M, uSun), 0.);
  if (uBack < .5 && nl > 0. && uSunCol.r > 1e-3) c += uSunCol * nl * shadow(vP, N) * cloudSh(vP.xz) * ggx(M, V, H, nl, .003) * .05;
  c = mix(frame_, c, k);
  a = mix(1., a, k);
  gl_FragColor = vec4(max(c, 0.), a);
}
`;
const V4 = (list, n) => Array.from({ length: n }, (_, i) => new THREE.Vector4(...(list?.[i] || [0, 0, 0, 0])));
// The three materials of one vehicle share their uniforms. T: measurements (MODELS entry); cab: the two rows of the cabin
export function skins(T, cab) {
  const u = {
      uG: { value: Array.from({ length: 16 }, () => new THREE.Matrix4()) },
      uE: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) },
      uMe: { value: new THREE.Matrix4() },
      uAx: { value: new THREE.Matrix3() },
      uPaint: { value: new THREE.Vector4(0.6, 0.6, 0.6, 0) },
      uState: { value: new THREE.Vector4() },
      uDent: { value: V4(null, 4) },
      uDentTo: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
      uT: { value: V4(T.trim, 16) },
      uLod: { value: 2 },
      uLights: { value: 0 },
      tInk: { value: sheet() },
      uRoof: { value: new THREE.Vector4() },
      uDirt: { value: 0.1 },
      uCabA: { value: new THREE.Vector4(...(cab?.[0] || [0, 0, 0, 0])) },
      uCabB: { value: new THREE.Vector4(...(cab?.[1] || [0, 0, 0, 0])) },
      uLit: { value: 0 },
      uBack: { value: 0 },
      uRead: { value: new THREE.Vector4() },
      uWipe: { value: new THREE.Vector4(-1, 1.5, 0, 0) },
      uFilm: { value: new THREE.Vector3(0.8, 0.62, 0.55) },
    },
    d = defs(T.shader);
  if (T.styles) u.uB = { value: T.styles.map((q) => new THREE.Vector4(...q)) };
  // Windows gets the short version of the paint
  const body = riding(mat(d + VS, WIN ? own(vehFS({ ...T.shader, people: false })) : BODY(T.shader), u, { side: 2 })),
    o = { u, body };
  if (cab) {
    o.inside = riding(mat(VS, COMMON + TRIM_FS, u, { side: 2 }));
    // over whatever lies behind it; how the pixel travels stays as the thing behind has it
    o.glass = mat(
      VS,
      COMMON + GLASS_FS.replace('STREET', own(HEAD.slice(HEAD.indexOf('float bx('), HEAD.indexOf('// ---- wheels: spokes')))),
      u,
      {
        side: 2,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      },
    );
  }
  return o;
}
