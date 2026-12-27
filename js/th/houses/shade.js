// How near houses are drawn: one program for walls, wood, tin, tiles, glass, goods and leaves (the materials M of mason.js). Colours, rain
// stains and the rooms behind the windows are those of the painted walls further away (js/shade/low.js), so that one can take over from the
// other without a jump.
import { COMMON, WIN } from '../../shade/common.js';
import { LOW_BASE } from '../../shade/low.js';
import { WIND_GLSL } from '../../shade/wind.js';
import { M } from './mason.js';

// What moves: cloth with aD.w (how loose a corner hangs), leaves, and the blades of ceiling fans, plain with aD.z and aD.w: where the hub is
export const NEAR_VS = `
uniform float uTime;
${WIND_GLSL}
attribute vec4 aQ, aC, aD;
attribute vec2 aU;
varying vec3 vP, vN, vC;
varying vec2 vU;
varying float vSky;
flat varying float vM;
flat varying vec4 vD;
void main() {
  vP = (modelMatrix * vec4(position, 1.)).xyz;  // squares are moved, never turned
  vN = aQ.xyz;
  vSky = aQ.w / 127.;
  vU = aU / 256.;
  vC = pow(aC.rgb / 255., vec3(2.2));
  vM = aC.a;
  vD = aD;
  if (abs(aC.a - ${M.cloth}.) < .5 && aD.w > 0.) {
    vec2 w = windAt(vP.xz);
    float k = aD.w / 255. * min(length(w), 6.), t = uTime * 2.1 + dot(vP.xz, vec2(1.9, 1.3));
    vP.xz += (w / max(length(w), .1)) * k * (.030 + .028 * sin(t) + .012 * sin(t * 2.7 + 1.));
    vP.y += k * .006 * sin(t);
  } else if (abs(aC.a - ${M.leaf}.) < .5) {
    float t = uTime * 1.7 + dot(vP.xz, vec2(2.3, 1.7));
    vP.xz += windAt(vP.xz) * vU.y * .006 * (1. + sin(t) + .5 * sin(t * 2.3));
  } else if (abs(aC.a - ${M.plain}.) < .5 && aD.z > 0.) {
    vec2 o = (aD.zw - 128.) * .01;
    float a = -uTime * 5.5, c = cos(a), n = sin(a);
    vP.xz += vec2(c * o.x - n * o.y, n * o.x + c * o.y) - o;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
// uFade 0..1: how much of it is there; -1..0: how much is still there of something on its way out. Both use the same grain, so that what
// comes and what goes add up to a whole
const FADE = `
uniform float uFade;
#ifdef FADING
#define FADE_ { float q_ = ign(); if (uFade >= 0. ? q_ >= uFade : q_ < 1. + uFade) discard; }
#else
#define FADE_
#endif
`;
// what is shared with the painted walls reads its noise with the derivatives of the card; here that happens inside branches, which Direct3D
// answers by working out all of them. So the level is told, for grain of two to three metres to a tile
const LEVEL = `
float gPx = 0.;  // metres to a pixel
#define ns(p) textureLod(tNoise, p, WLOD(gPx, .4))
`;
// sun shadows: only what has holes needs a second look
export const NEAR_SHADOW = `
precision highp float;
varying vec2 vU;
flat varying float vM;
flat varying vec4 vD;
void main() {
  int m = int(vM + .5);
  if (m == ${M.bars} || m == ${M.mesh}) {
    if (m == ${M.mesh}) discard;
    vec2 c = vU / vec2(max(vD.y, 4.), max(vD.z, 8.)) * 100.;
    if (fract(c.x) > .22 && fract(c.y) > .1) discard;
  }
  if (m == ${M.leaf} && length(vU - .5) > .42) discard;
  if (m == ${M.pane}) discard;
  gl_FragColor = vec4(1.);
}
`;
const HEAD = `
uniform sampler2D tGoods;  // goods, posters and plates: js/th/houses/sheet.js
varying vec3 vP, vN, vC;
varying vec2 vU;
varying float vSky;
flat varying float vM;
flat varying vec4 vD;
const vec2 GOODS = vec2(8., 12.);
vec3 goodsAt(vec2 cell, vec2 q, vec2 gx, vec2 gy) {
  q = clamp(vec2(q.x, 1. - q.y), .008, .992);
  return pow(textureGrad(tGoods, (cell + q) / GOODS, gx / GOODS, gy / GOODS).rgb, vec3(2.2));
}
// boards: colour of one, its grain along u, the gap between two. w metres to a board
vec3 boards(vec3 c, vec2 q, float w, float old, float s, vec2 fw, out float gap) {
  float b = q.y / w, i = floor(b), f = fract(b), r = h11(i * 1.7 + s * 91.), k = 1. - smoothstep(.25, 1., fw.y / w);
  vec2 g = vec2(q.x * .21 + r * 7., q.y * 2.3 + r * 3.);
  float n = textureLod(tNoise, g, WLOD(max(fw.x * .21, fw.y * 2.3) / 1.6, 1.)).r, m = textureLod(tNoise, vec2(q.x * .055 + r, q.y * .7), 0.).g;
  c *= mix(1., .72 + .56 * r, k * .8) * (.70 + .60 * n);
  c = mix(c, vec3(dot(c, vec3(.4, .45, .15))) * vec3(1.05, 1., .95) + .035, old * (.45 + .75 * m));
  gap = pulse(b, .0, .07, fw.y / w);
  return c * (1. - .72 * gap * mix(.4, 1., k));
}
`;
// sixty rainy seasons at the foot of a wall and forty years of repairs: q along and up the wall, v how much of it shows. Gone where the painted
// houses take over
const WEAR = `
vec3 wear(vec3 a, vec2 q, float s, vec4 n1, vec4 n2, float v) {
  v *= min(aged(s), 1.);
  float up = smoothstep(1.05, 0., q.y + (n1.r - .5) * 1.1 + (n2.g - .5) * .6), low = smoothstep(.34, 0., q.y + (n1.g - .5) * .35);
  // squares painted over in what was left of another tin, or filled with cement and never painted
  vec2 c = vec2(q.x / 3.1 + s * 17., q.y / 2.1 + s * 5.), i = floor(c), f = fract(c), o = h22(i + s * 41.);
  float r = h21(i + s * 23.), g = n1.b * .05;
  vec2 z = vec2(.12, .10) + o * vec2(.10, .16);
  vec2 e = min(f - o * .55 - g, o * .55 + z * 1.9 - f + g);
  float in_ = smoothstep(0., .012, min(e.x, e.y)) * step(.62, r);
  a = mix(a, r > .86 ? vec3(.37, .355, .33) * (.8 + .4 * n1.r) : a * (r > .74 ? 1.22 : .80), in_ * .75 * v);
  a = mix(a, a * vec3(.52, .47, .40), up * .85 * v);
  a = mix(a, vec3(.085, .105, .045) * (.6 + .8 * n1.r), smoothstep(.40, .62, n1.g * .55 + n2.r * .45) * max(low, up * .55) * step(.3, h11(s * 13.)) * .8 * v);
  return a;
}
`;
const BODY = `
void main() {
  FADE_
  vec3 N = normalize(vN), P = vP, a = vC, e = vec3(0.), V = uCam - P;
  float d = length(V), sky = max(vSky, 0.), room = max(-vSky, 0.), px = d * .0011, eve = 0.;
  if (room > 0. && room < .16) {  // no room but an open roof with lamps under it: daylight by day, warm after dark
    eve = room * 6. * uNight;
    sky = .5;
    room = 0.;
  }
  V /= d;
  gPx = px;
  int m = int(vM + .5);
  vec2 q = vU, gx = dFdx(vU), gy = dFdy(vU), fw = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))) + 1e-4;
  vec3 dPx = dFdx(vP), dPy = dFdy(vP);  // out here: Direct3D wants no derivatives inside branches
  float s = vD.x / 255., ro = .86, me = 0., f0 = .04, gl = 0., wet = 1.;
  vec3 pane = vec3(0.), T = abs(N.y) > .9 ? vec3(1., 0., 0.) : normalize(vec3(N.z, 0., -N.x));
  vec2 pq = mod(abs(N.y) > .7 ? P.xz : vec2(dot(P, T), P.y), 100.);
  vec4 n1 = textureLod(tNoise, pq * .37, WLOD(px, .37)), n2 = textureLod(tNoise, vec2(pq.x * 1.3, pq.y * .09), WLOD(px, 1.3));
  bool rough_ = false;  // surfaces that get the grain of plaster at arm's length
  // one after the other, not "else if": twenty-four levels deep, Direct3D needs a fifth longer to compile them
  if (m == ${M.wall}) {
    float s16 = (vD.x * 256. + vD.y) / 65535., H = vD.z * .25, dirt = vD.w > 140. ? 1.15 : vD.w / 127.;
    if (vD.w > 140.) {  // the bare side of a row, as in shopWall()
      float gone = .60 + .17 * abs(sin(s16 * 40.)), br = smoothstep(gone, gone + .07, textureLod(tNoise, vec2(q.x * .035 + s16 * 5., q.y * .05), WLOD(px, .05)).b * .8 + textureLod(tNoise, vec2(q.x * .21, q.y * .23), WLOD(px, .23)).g * .2);
      float row = floor(q.y / .085), jt = max(pulse(q.y / .085, 0., .16, fw.y / .085), pulse(q.x / .23 + .5 * mod(row, 2.), 0., .07, fw.x / .23));
      vec3 brick = mix(vec3(.38, .17, .10), vec3(.46, .25, .15), h21(vec2(floor(q.x / .23 + .5 * mod(row, 2.)), row)));
      a = mix(a, mix(brick, vec3(.40, .37, .33), jt * .8), br * .85);
      a *= 1. - .35 * smoothstep(.0, .35, br) * smoothstep(.9, .5, br);
    }
    a = abs(N.y) > .5 ? a * (.78 + .3 * n1.r) * (1. - .4 * smoothstep(.45, .7, n1.g)) : wear(weather(a, q.x, q.y, H, s16, 0., dirt), q, s16, n1, n2, (1. - smoothstep(50., 100., d)) * (1. - .7 * room) * min(dirt * 2.5, 1.));
    rough_ = true;
  }
  if (m == ${M.plain}) {
    a *= .88 + .22 * n1.r;
    a *= 1. - .22 * smoothstep(.55, .78, n2.g) * (1. - room);
    ro = mix(.72, .22, vD.y / 255.);
    f0 = .045;
  }
  if (m == ${M.wood}) {
    float gap;
    a = boards(a, q, max(vD.y, 2.) * .01, vD.z / 255., s, fw, gap);
    if (vD.w > 127.) a = mix(vC * (.8 + .3 * n1.r), a, .25 + .5 * smoothstep(.55, .75, n2.r));  // paint coming off
    ro = mix(.62, .85, vD.z / 255.);
    N = normalize(N + vec3(0., (gap - .1) * .15, 0.));
  }
  if (m == ${M.tile}) {
    float t = max(vD.y, 2.) * .01, k = 1. - smoothstep(.15, .7, max(fw.x, fw.y) / t);
    vec2 c = q / t, i = floor(c);
    float j = max(pulse(c.x, 0., .055, fw.x / t), pulse(c.y, 0., .055, fw.y / t)), r = h21(i + s * 57.);
    a *= mix(1., 1. - vD.z / 255. * (r - .3), k);
    if (vD.w > 200.) a = mix(a, a * mix(.45, 1.5, step(.5, fract((i.x + i.y) * .5))), k);  // two colours in turn
    a = mix(a, vec3(.36, .34, .30) * (.6 + .3 * n1.r), j * .7);
    a *= 1. - .35 * smoothstep(.5, .75, n2.g);
    N = normalize(N + (T * (h11(r * 7.) - .5) + (abs(N.y) > .7 ? vec3(0., 0., h11(r * 13.) - .5) : vec3(0., h11(r * 13.) - .5, 0.))) * .03 * k);
    ro = mix(.16, .55, j) + .2 * smoothstep(.45, .75, n1.g);
    f0 = .05;
  }
  if (m == ${M.shutter}) {
    bool leaves = vD.z > .5 && vD.z < 1.5;
    float x = leaves ? q.x / .105 : q.y / .085, w = (leaves ? fw.x / .105 : fw.y / .085), f = fract(x), k = 1. - smoothstep(.2, .8, w);
    a *= .74 + .5 * textureLod(tNoise, vec2(q.x * .33, q.y * .5 + s), WLOD(px, .5)).r;
    a *= mix(.84, .56 + .52 * (leaves ? 1. - pow(abs(f - .5) * 2., 6.) : smoothstep(0., .8, f)), k);
    float ru = smoothstep(.52, .72, n1.g * .6 + n2.r * .3 + .28 * smoothstep(.9, 0., q.y)) * vD.y / 255.;
    a = mix(a, vec3(.23, .105, .05) * (.7 + .6 * n1.b), ru);
    N = normalize(N + (leaves ? T * (f - .5) * .9 : vec3(0., (.55 - f) * .8, 0.)) * k);
    if (leaves) a *= 1. - .5 * pulse(q.y / .52, 0., .03, fw.y / .52);
    ro = mix(.42, .85, ru);
    f0 = .10;
  }
  if (m == ${M.sheet}) {
    float c = max(vD.z, 4.) * .01, x = q.x / c, f = fract(x), k = 1. - smoothstep(.15, .6, fw.x / c), sh = floor(q.x / .76), r = h21(vec2(sh, floor(q.y / 2.4 + h11(sh + s) * .05)) + s * 57.);
    a *= .80 + .34 * r;
    // sheets that were replaced, each time with what the shop had
    float nw = h21(vec2(sh, floor(q.y / 2.4 + h11(sh + s) * .05)) * 1.7 + s * 31.), pt = step(nw, .20 * smoothstep(60., 200., vD.y)) * (1. - smoothstep(60., 105., d));
    a = mix(a, r < .4 ? vec3(.50, .51, .51) : r < .62 ? vec3(.12, .24, .37) : r < .8 ? vec3(.15, .29, .21) : vec3(.33, .12, .08), pt * .88);
    a = mix(a, vec3(.56, .57, .57), step(.96, r) * .7);
    float run = textureLod(tNoise, vec2(q.x * .33 + s, q.y * .045), 0.).g, ym = fract(q.y / 2.4 + h11(sh + s) * .05) * 2.4,
      // how old this sheet is: one in seven new, one in ten eaten through; rust begins at its lower edge and under the lap of the next
      ag = fract(r * 7.13 + nw * 3.7), old = ag < .14 ? -.30 : ag > .9 ? .24 : (ag - .5) * .30,
      rt = run * .5 + n1.g * .18 + n1.b * .16 + .10 + old + (.20 * exp(-ym / (.08 + .4 * run)) + .13 * exp(-(2.4 - ym) / (.05 + .5 * n1.b))) * step(.14, ag),
      ru = smoothstep(.50, .72, rt) * vD.y / 255. * (1. - .75 * pt);
    a *= mix(vec3(1.), vec3(.82, .68, .55), smoothstep(.34, .54, rt) * (1. - pt) * vD.y / 255.);  // the stain that goes ahead of it
    a = mix(a, mix(vec3(.31, .145, .06), vec3(.17, .070, .034), smoothstep(.60, .86, rt)) * (.55 + .9 * n1.b), ru);
    a *= 1. - .30 * smoothstep(.55, .75, textureLod(tNoise, pq * .043, 0.).g);
    a *= 1. - .30 * k * pulse(x, .1, .4, fw.x / c);
    a *= 1. - .45 * pulse(q.y / 2.4 + h11(sh + s) * .05, 0., .008, fw.y / 2.4) * (1. - smoothstep(.02, .08, fw.y));
    vec3 S = normalize(gx.x * gy.y == gy.x * gx.y ? T : dPx * gy.y - dPy * gx.y);
    N = normalize(N + S * sign(gx.x * gy.y - gy.x * gx.y) * cos(f * 6.2832) * .42 * k);
    ro = mix(.38, .85, ru);
    f0 = mix(.12, .04, ru);
  }
  if (m == ${M.rooftile}) {
    float kind = vD.z, tw = kind < .5 ? .30 : kind < 1.5 ? .20 : .11, th = kind < 1.5 ? .32 : .13;
    float row = floor(q.y / th), x = q.x / tw + (kind < .5 || kind > 1.5 ? .5 * mod(row, 2.) : 0.), f = fract(x), y = fract(q.y / th), kx = 1. - smoothstep(.2, .8, fw.x / tw), ky = 1. - smoothstep(.2, .8, fw.y / th);
    float r = h21(vec2(floor(x), row) + s * 31.);
    a *= mix(1., .74 + .46 * r, kx * ky);
    a *= mix(.92, .55 + .55 * smoothstep(0., .5, 1. - y), ky);  // each row lies in the shade of the one above
    a *= 1. - .30 * kx * ky * pulse(x, 0., .08, fw.x / tw);
    float moss = vD.y / 255., run = textureLod(tNoise, vec2(q.x * .31 + s, q.y * .04), 0.).g;
    a *= 1. - .50 * moss * smoothstep(.42, .70, run * .7 + n1.r * .3);
    a = mix(a, vec3(.055, .062, .04), moss * smoothstep(.58, .74, textureLod(tNoise, pq * .06 + s, 0.).b * .7 + n1.g * .3) * .75);
    vec3 S = dPx * gy.y - dPy * gx.y, R = dPy * gx.x - dPx * gy.x;
    float sg = sign(gx.x * gy.y - gy.x * gx.y);
    S = normalize(S * sg + 1e-6);
    R = normalize(R * sg + 1e-6);
    N = normalize(N + S * (kind > .5 && kind < 1.5 ? cos(f * 6.2832) * .55 : (r - .5) * .10) * kx * ky + R * (y - .35) * .22 * ky);
    ro = mix(.55, .8, moss);
    f0 = .045;
  }
  if (m == ${M.pane}) {
    float r = (vD.x * 256. + vD.y) / 65535.;
    vec3 dT = vec3(dot(-V, T), -V.y, dot(-V, -N));
    vec2 dd = dT.xy / max(dT.z, .09);
    float sun = max(dot(uSun, N), 0.);
    vec3 inn = upstairs(q, vec3(dd * (1. - smoothstep(60., 140., d)), 1.), r, sun);
    if (vD.w > .5 && vD.w < 1.5) inn = mix(inn, vec3(dot(inn, vec3(.33))) + .03 * uSkyCol, .7);
    if (vD.w > 1.5) {  // glass slats that tilt
      float f = fract(q.y * 11.);
      inn *= .55 + .6 * f;
      N = normalize(N + vec3(0., .25, 0.));
    }
    vec3 ti = vD.z < 1. ? vec3(1.) : vD.z < 90. ? vec3(.55, .75, .70) : vD.z < 170. ? vec3(.45, .52, .60) : vec3(.62, .48, .34);
    inn *= ti;
    vec2 jn = (h22(vec2(r * 91., 3.)) - .5) * .03;
    pane = mirror_(inn, normalize(N + T * jn.x + vec3(0., jn.y, 0.)), V, P, .08, 0.) * mix(1., .6 + .4 * sky, .8);
    if (room > 0.) pane = mix(pane, inn + a * .1, .5);
    gl = 1.;
  }
  if (m == ${M.bars}) {
    vec2 g = vec2(max(vD.y, 3.), max(vD.z, 6.)) * .01, c = q / g, w = fw / g;
    float b = max(pulse(c.x + .07, 0., .14, w.x), pulse(c.y + .02, 0., .045 * max(1., .4 / g.y), w.y));
    if (vD.w > .5 && vD.w < 1.5) b = max(b, max(pulse(c.x * .5 + c.y * .5, 0., .06, w.x), pulse(c.x * .5 - c.y * .5, 0., .06, w.x)));
    if (vD.w > 1.5) b = max(b, 1. - smoothstep(.02, .02 + w.x, abs(length(fract(vec2(c.x * .5, c.y)) - .5) - .3)));
    if (b < ign() * .92 + .04) discard;
    a *= .75 + .4 * n1.r;
    a = mix(a, vec3(.22, .095, .045), smoothstep(.5, .68, n1.g) * .7);
    ro = .5;
    f0 = .1;
  }
  if (m == ${M.sign}) {
    vec3 t = signCell(vD.x, q, gx, gy).rgb;
    float on = step(.5, vD.y);
    a = mix(t, vec3(dot(t, vec3(.33))) * 1.1 + .04, .18) * .84 * (.80 + .3 * n1.r);
    e = t * (1.9 / (.75 + dot(t, vec3(.4, .5, .3)))) * (.8 + .35 * (1. - abs(q.y - .5) * 1.6)) * on * uNight;
    ro = .32;
    f0 = .05;
  }
  if (m == ${M.lamp}) {
    e = a * vD.x / 40. * mix(vD.y > .5 ? .5 : 0., 1., uNight);
    a *= .8;
    ro = .4;
  }
  if (m == ${M.cloth}) {
    if (vD.y > .5) a = mix(a, vec3(.66, .64, .58), pulse(q.x / (vD.y * .02), 0., .5, fw.x / (vD.y * .02)));
    a *= (.75 + .35 * n1.r) * (1. - .35 * smoothstep(.45, .72, n2.r) * (1. - room));
    a *= .88 + .16 * sin(q.x * 31. + n1.r * 9. + s * 7.);
    float th = max(-dot(N, uSun), 0.) * step(0., uSun.y) * sky;
    e = a * uSunCol * th * .20;
    ro = .95;
  }
  if (m == ${M.leaf}) {
    float n = max(vD.y, 2.);
    vec2 o;
    if (vD.z > .5) {  // blades that come out of one root and bend outwards
      vec2 b = vec2(q.x - .5, q.y + .05);
      float l = length(b), t = atan(b.x, b.y), g, i, w;
      t -= sign(b.x) * l * l * .35;
      g = t * n * 1.35;
      i = floor(g);
      w = l / (.62 + .42 * h21(vec2(i, s * 77.)));
      if (w > 1. || abs(t) > .8 || abs(g - i - .5) * l > .055 * n * (1. - w * w)) discard;
      o = vec2(sin(t), .2);
      a *= (.5 + .7 * h21(vec2(i, s * 31.))) * (.55 + .7 * w);
    } else {
      vec2 c = q * n, i = floor(c), f = fract(c) - .5;
      o = h22(i + s * 77.) - .5;
      f -= o * .55;
      float an = o.x * 6.3;
      f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
      if (length(f * vec2(1., 2.3)) > .49 || length(q - vec2(.5, .48)) * 2. > 1. - .35 * h21(i)) discard;
      a *= (.45 + 1.05 * h21(i + 3.)) * (.6 + .7 * q.y);
    }
    N = normalize(N * .4 + vec3(o.x * 1.2, .9, o.y * 1.2) + V * .7);  // never turned away from the eye: at the edge of view leaves shone white
    e = a * vec3(1.1, 1.2, .4) * uSunCol * .07 * step(0., uSun.y) * sky;
    ro = .75;
  }
  if (m == ${M.goods}) {
    a = goodsAt(vD.xy, fract(q), gx, gy) * a;
    if (vD.z > .5) e = a * mix(.35, 1.1, uNight) * vD.z / 90.;  // a lit cabinet
    ro = mix(.55, .2, vD.w / 255.);
  }
  if (m == ${M.shop}) {
    a = shopCell(vec2(mod(vD.x, 8.), floor(vD.x / 8.)), q, gx, gy).rgb * a;
  }
  if (m == ${M.poster}) {
    a = goodsAt(vec2(mod(vD.x, 8.), floor(vD.x / 8.)), q, gx, gy) * (.85 + .2 * n1.r);
    e = a * vD.y / 60. * uNight;
    if (vD.z > .5) e = a * (.5 + 1.6 * uNight) * (.55 + .45 * h11(floor(uTime * .7 + s * 9.)) + .10 * sin(uTime * 23.));  // a television that is on: every cut another light
    ro = .5;
  }
  if (m == ${M.steel}) {
    a *= .85 + .2 * n1.r;
    ro = .24 + .25 * n2.r * n1.g;
    me = .85;
  }
  if (m == ${M.thatch}) {
    if (vD.y < .5) {
      float r = q.y / .22, f = fract(r), t = textureLod(tNoise, vec2(q.x * 3.1, q.y * .35 + floor(r) * .3), WLOD(px, 3.1)).r;
      a *= (.45 + .95 * t) * mix(1., .55 + .6 * f, 1. - smoothstep(.3, 1., fw.y / .22)) * (.75 + .5 * n1.g);
    } else {
      vec2 c = q / .12, i = floor(c), f = fract(c);
      float o = mod(i.x + i.y, 2.), k = 1. - smoothstep(.2, .8, max(fw.x, fw.y) / .12), t = o > .5 ? f.x : f.y;
      a *= (.7 + .4 * n1.r) * mix(.85, .6 + .5 * sin(t * 3.14159) + .12 * sin((o > .5 ? f.y : f.x) * 25.), k);
    }
    ro = .92;
  }
  if (m == ${M.brick}) {
    vec2 z = vD.y < .5 ? vec2(.215, .075) : vD.y < 1.5 ? vec2(.40, .20) : vec2(.20, .20);
    float row = floor(q.y / z.y);
    vec2 c = vec2(q.x / z.x + (vD.y < 1.5 ? .5 * mod(row, 2.) : 0.), q.y / z.y), f = abs(fract(c) - .5);
    float j = max(pulse(c.x, 0., .012 / z.x, fw.x / z.x), pulse(c.y, 0., .012 / z.y, fw.y / z.y)), r = h21(floor(c) + s * 13.);
    if (vD.y > 1.5) {
      float hole = s < .35 ? .36 - length(f) : s < .7 ? .40 - (f.x + f.y) : min(.36 - max(f.x, f.y), abs(f.x - f.y) - .045);
      a *= 1. - .85 * smoothstep(-.01, .02, hole) * (1. - smoothstep(.3, .9, fw.x / z.x) * .5);
    } else
      a *= .78 + .42 * r * (1. - smoothstep(.3, 1., fw.y / z.y));
    a = mix(a, vec3(.42, .39, .34) * (.7 + .4 * n1.r), j * .75);
    a *= 1. - .4 * smoothstep(.5, .75, n2.g * .7 + n1.r * .3);
    rough_ = true;
  }
  if (m == ${M.yard}) {
    float k = vD.x;
    vec4 b = textureLod(tNoise, mod(P.xz, 200.) * .043, 0.), g = textureLod(tNoise, mod(P.xz, 100.) * 1.9, WLOD(px, 1.9));
    if (k < .5) a *= (.72 + .34 * n1.r + .16 * (g.r - .5)) * (1. - .35 * smoothstep(.5, .66, b.g)) * (1. - .35 * max(pulse(q.x / 2.4, 0., .006, fw.x / 2.4), pulse(q.y / 2.4, 0., .006, fw.y / 2.4)));
    else if (k < 1.5) a *= (.62 + .5 * n1.r + .5 * (g.g - .35)) * (.8 + .4 * b.r);
    else if (k < 2.5) a *= .35 + 1.25 * textureLod(tNoise, mod(P.xz, 50.) * 5.3, WLOD(px, 5.3)).a;
    else if (k < 3.5) a = mix(a * (.45 + 1.1 * g.r * n1.g * 2.), vec3(.20, .15, .09), smoothstep(.55, .72, b.r));
    else if (k < 4.5) {
      vec2 c = q / .3;
      a *= (.75 + .4 * h21(floor(c))) * (1. - .5 * max(pulse(c.x, 0., .05, fw.x / .3), pulse(c.y, 0., .05, fw.y / .3))) * (.8 + .3 * n1.r);
    } else {
      a *= .8 + .3 * n1.r;
      ro = .3;
    }
    rough_ = k < .5;
  }
  if (m == ${M.water}) {
    ro = .06;
    f0 = .03;
    N = normalize(N + vec3(n1.r - .5, 0., n1.g - .5) * .06);
  }
  if (m == ${M.gilt}) {
    vec2 c = q / .045, i = floor(c);
    float r = h21(i + s * 9.);
    a = mix(a, vC * vec3(.5, 1.2, 1.1), step(.86, r) * (1. - smoothstep(.3, 1., fw.x / .045)));
    N = normalize(N + (T * (r - .5) + vec3(0., h11(r * 9.) - .5, 0.)) * .35 * (1. - smoothstep(.3, 1.2, fw.x / .045)));
    float web = vD.y > 1. ? tendrils(q, vD.y / 12., fw.x) : 1.;  // a carved gable
    a = mix(vD.z < 1. ? vec3(.24, .035, .025) : vec3(.03, .12, .07), a * (.8 + .4 * n1.r), web);
    ro = .30;
    me = .75 * web;
  }
  if (m == ${M.mesh}) {
    float g = max(vD.x, 1.) * .001;
    vec2 c = vec2(q.x + q.y, q.x - q.y) / g, w = (fw.xx + fw.yy) / g;
    float b = max(pulse(c.x, 0., .10, w.x), pulse(c.y, 0., .10, w.x));
    if (b < ign() * .92 + .04) discard;
    ro = .5;
    f0 = .1;
  }
  if (m == ${M.flame}) {
    e = a * 3. * (.8 + .3 * sin(uTime * 13. + P.x * 9.));
  }
  if (gl < .5) {
    if (rough_ && d < 40.) {
      Wall w = Wall(a, N, vec3(0.), vec3(0.), ro, me, f0, 1., 0., 0.);
      grain(w, P, N);
      a = w.alb;
      N = w.N;
    }
    if (room > 0.) {  // inside, by the light of the shop's own lamps
      bool cool = room > .5;
      float k = (cool ? room - .5 : room) * 2.;
      vec3 lc = cool ? vec3(.88, 1., .98) : vec3(1.10, .80, .46);
      gGlow = 0.;
      gLoc = 0.;
      gWet = 0.;
      e += a * lc * k * mix(.24, .95, uNight) * (.62 + .38 * N.y + .25 * max(1. - abs(N.y), 0.));
      sky = .16;
    }
    pane = lit(a, N, P, ro, me, f0, sky);
  }
  e += a * vec3(1.10, .74, .38) * eve * (.44 + .24 * max(N.y, 0.)) * (.45 + 1.2 * textureLod(tNoise, vP.xz * .05, 2.).r);  // pools under the lamps
  gl_FragColor = vec4(pane + e, 1.);
}
`;
export const nearFS = (fading) =>
  (fading ? '#define FADING 1\n' : '') + (WIN ? '#define HOUSE 1\n' : '') + COMMON + FADE + LEVEL + LOW_BASE + HEAD + WEAR + BODY;
export { WIN };
