// The one shader of all places. What a surface is made of comes from the table in mats.js, its pattern from the reliefs, and what the
// weather has done to it from its age, its height above the ground and how open it lies to the rain. Patterns are measured in metres of the
// place itself, so nothing swims or crawls however far the country is from the middle of the scene.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON, WIN } from '../../glsl.js';
import { MIRROR_GLSL, mirror } from '../../shade/mirror.js';
import { sky } from '../../sky/index.js';
import { LAYERS, TABLE, KIND, EDGES, WIDE, M, rgb, table } from './mats.js';
export const CHUNKS = 128;
const v = (value) => ({ value });
// ---- what all places share ----
const small = WIN || matchMedia('(pointer:coarse)').matches;
let shared = null;
function common() {
  if (shared) return shared;
  // the materials, and under them the colours of borders
  const { a, w, h } = table(),
    b = new Float32Array(w * (h + EDGES.length) * 4);
  b.set(a);
  EDGES.forEach(([x, y], i) => [x, y].forEach((c, j) => b.set([...rgb(c), 1], ((h + i) * w + j) * 4)));
  const t = new THREE.DataTexture(b, w, h + EDGES.length, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  // the reliefs start as a flat grey and arrive one after another from the worker
  const n = small ? 256 : 512,
    d = new Uint8Array(n * n * 4 * LAYERS.length);
  new Uint32Array(d.buffer).fill(0x00808080);
  const r = new THREE.DataArrayTexture(d, n, n, LAYERS.length);
  r.wrapS = r.wrapT = THREE.RepeatWrapping;
  r.magFilter = THREE.LinearFilter;
  r.minFilter = THREE.LinearMipmapLinearFilter;
  r.generateMipmaps = true;
  r.anisotropy = small ? 2 : 8;
  r.needsUpdate = true;
  shared = { tMat: v(t), tRelief: v(r), ready: false };
  shared.done = new Promise((ok) => {
    const W = new Worker(new URL('./reliefs-worker.js', import.meta.url), { type: 'module' });
    let left = LAYERS.length;
    W.onmessage = ({ data: { i, a } }) => {
      d.set(a, i * n * n * 4);
      if (--left % 11 === 0) r.needsUpdate = true; // sent to the card in three goes
      if (!left) ok((shared.ready = true));
    };
    W.onerror = (e) => (console.error('reliefs', e.message), ok(false));
    W.postMessage({ names: LAYERS, n });
  });
  return shared;
}
export const patterns = () => common().done;
const VS = `
precision highp float;
attribute vec4 aN, aC, aX, aE;
attribute vec2 aW, aG;
#ifdef INST
attribute vec4 iA, iB, iC;  // place and turn (radians); size and seed; colour, and age
uniform vec4 uReach;        // metres at which the near model starts and is complete, the same for the very near one
uniform float uEnd;         // and where the far one stops
#endif
uniform float uShow[${CHUNKS}];  // of each part: 0 far, 1 near, 2 very near
uniform float uDetail, uTime;
uniform vec3 uEyeL;         // the eye, in metres of the place
varying vec3 vP, vL, vN;
varying vec4 vE, vX;
varying vec2 vW, vF;
flat varying vec4 vC;
flat varying vec3 vG;       // height of the ground, age, seed
void main() {
  vec3 c = aC.rgb / 255., n = aN.xyz, p = position;
  float age = floor(aG.y / 256.) / 127., seed = fract(aG.y / 256.), foot = aG.x * .05;
  if (aC.a > ${M.cloth - 0.5} && aC.a < ${M.cloth + 0.5}) {
    float w = aX.x / 255., t = uTime * 2.3 + seed * 40.;
    p += n * w * (sin(t + p.x * 2.1 + p.y * 1.3) * .16 + sin(t * 2.7 + p.x * 5. - p.y * 3.1 + p.z * 4.) * .05);
  }
#ifdef INST
  float q = cos(iA.w), r = sin(iA.w);
  p *= iB.xyz;
  n /= iB.xyz;
  p = vec3(p.x * q + p.z * r, p.y, p.z * q - p.x * r) + iA.xyz;
  n = vec3(n.x * q + n.z * r, n.y, n.z * q - n.x * r);
  if (c.r > .99 && c.g < .01 && c.b > .99) c = iC.rgb;
  age = clamp(age + iC.a, 0., 1.);
  seed = fract(seed + iB.w);
  foot = foot * iB.y + iA.y;
  float d = distance(iA.xyz, uEyeL) / max(iB.x, max(iB.y, iB.z)), s = 2. - smoothstep(uReach.y, uReach.x, d) - smoothstep(uReach.w, uReach.z, d);
  s = 2. - s;
  s = clamp(s, 0., 2.);
  if (uDetail < .5) s = max(s, smoothstep(uEnd * .85, uEnd, d) * 1.001);
#else
  float s = uShow[int(aX.w + .5)];
#endif
  vF = uDetail < .5 ? vec2(s, 9.) : uDetail < 1.5 ? vec2(s - 1., s) : vec2(-1., s - 1.);
  vL = p;
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  vN = n;
  vC = vec4(c * c * (c * .3 + .7), aC.a);
  vX = vec4(aX.xyz / 255., aN.w);
  vW = aW;
  vE = aE / 500.;
  vG = vec3(foot, age, seed);
#ifdef SHADE
  bool on = vF.x <= .5 && vF.y > .5;
#else
  bool on = vF.x < 1. && vF.y > max(vF.x, 0.);
#endif
  gl_Position = on ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}
`;
const FS =
  COMMON +
  `
precision highp sampler2DArray;
uniform sampler2DArray tRelief;
uniform sampler2D tMat, tSign, tPool, tCap;
uniform mat4 modelMatrix;
uniform float uTurned;  // 1 in the picture that lies in water
uniform vec4 uFlood;   // colour of the floodlights of this place, and how high they reach in metres
uniform vec4 uCap;     // the map of what covers it (cover.js), laid out like the next
uniform vec4 uPool;    // the map of its lamps: west and north edge, 1 / width, 1 / depth, in metres of the place
varying vec3 vP, vL, vN;
varying vec4 vE, vX;
varying vec2 vW, vF;
flat varying vec4 vC;
flat varying vec3 vG;
${MIRROR_GLSL}
#define IS(k) (abs(kind - k) < .5)
// 1 within d of an edge that lies e away, smooth over a pixel
float band(float e, float d, float w) { return clamp((d - e) / w + .5, 0., 1.); }
void main() {
  float g0 = ign();
  if (g0 < vF.x || g0 >= vF.y) discard;
  int id = int(vC.a + .5);
  vec4 A = texelFetch(tMat, ivec2(0, id), 0), B = texelFetch(tMat, ivec2(1, id), 0), C = texelFetch(tMat, ivec2(2, id), 0),
       D = texelFetch(tMat, ivec2(3, id), 0), J = texelFetch(tMat, ivec2(4, id), 0);
  float kind = C.z, age = vG.y, seed = vG.z, h = vL.y - vG.x;
  vec3 N = normalize(vN);
  if (gl_FrontFacing == uTurned > .5) N = -N;
  float up = N.y, dist = distance(uCam, vP), px = max(length(fwidth(vL)) * .6, 1e-5);
  // ---- where on the pattern ----
  vec2 uv = vW;
  if (IS(${KIND.wood}.) && vX.y > .5) uv = uv.yx;
  uv *= A.yz;
  float hi = vE.z + vE.w, wide = vE.x + vE.y;
  if (C.y > .5 && C.y < 1.5) uv = vec2(vE.x / max(wide, 1e-3) * max(1., floor(wide / max(hi, .02) * .85 + .5)), vE.z / max(hi, 1e-3) * .985);
  if (C.y > 1.5) uv = vec2(abs(vW.x), vW.y) * A.yz / (1. + vX.x * 3.);
  vec4 R = texture(tRelief, vec3(uv, A.x));
  // the way along and up the pattern, from how it runs over the picture
  vec3 dx = dFdx(vL), dy = dFdy(vL), qx = cross(dy, N), qy = cross(N, dx);
  vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 T = qx * ux.x + qy * uy.x, K = qx * ux.y + qy * uy.y;
  float im = inversesqrt(max(max(dot(T, T), dot(K, K)), 1e-20));
  vec2 slope = (R.rg - .502) * 4. * A.w;
  float tone = (R.b * 2. - 1.) * B.w, m = R.a;
  // ---- chance: large patches, small ones, runs of rain ----
  vec2 q = vec2(vL.x + .71 * vL.z, vL.y + .37 * (vL.x - vL.z));
  vec4 n1 = ns(q * .043 + seed), n2 = ns(q.yx * .27 + seed * 3.);
  float wall = 1. - smoothstep(.25, .7, abs(up));
  vec4 n3 = ns(vec2(vW.x * .47 + (vL.x + vL.z) * .06, vL.y * .021 + n2.b * .05) + seed);
#ifndef WIN
  vec4 n4 = ns(q * 2.1);
#else
  vec4 n4 = n2;
#endif
  // ---- the stuff itself ----
  vec3 alb = vC.rgb, glow = vec3(0.), joint = J.rgb;
  float ro = B.x, me = B.y, f0 = B.z, ao = vX.w, dusk = max(smoothstep(0., .5, uNight), smoothstep(.12, 0., uSun.y) * step(.5, uLitP));
  const vec3 GOLD = vec3(1., .60, .17);
  vec3 gilt = mix(GOLD, vec3(.62, .33, .09), age * (.35 + .5 * n1.g));
  // under a roof: 1 deep inside, 0 under the open sky, with the eaves in between
  vec2 lid = textureLod(tCap, (vL.xz + N.xz * .45 - uCap.xy) * uCap.zw, 0.).rg;
  float under = smoothstep(.55, 1.7, lid.r - vL.y) * step(1e-6, uCap.z), deep = under * (1. - smoothstep(.0, .75, lid.g));
  ao = min(ao, mix(1., .42 + .58 * lid.g, under));
  if (IS(${KIND.gold}.)) {
    alb = vX.x > .5 && id != ${M.gold} ? alb : gilt * (vC.rgb * .3 + .7);
    float worn = smoothstep(.95 - age * .45, 1., n2.r * .7 + n1.b * .5) * D.x * 2.;
    alb = mix(alb, vec3(.16, .035, .02), worn);
    me *= vX.x > .5 && id != ${M.gold} ? .25 : 1. - worn;
    ro += worn * .3 + .16 * age + (n2.g - .5) * .14;
  }
  if (IS(${KIND.tile}.)) {
    // borders of other colours along the edges of a roof
    float e = min(min(vE.x, vE.y), vE.w), bw = vX.x * 1.2, w = fwidth(e) + 1e-4;
    int c = int(vX.y * 255. + .5);
    vec3 b1 = texelFetch(tMat, ivec2(0, ${Object.keys(TABLE).length} + c), 0).rgb, b2 = texelFetch(tMat, ivec2(1, ${Object.keys(TABLE).length} + c), 0).rgb;
    float on = step(.01, bw) * step(float(c), 7.5);
    alb = mix(alb, b2, on * band(e, bw + .14, w));
    alb = mix(alb, b1, on * band(e, bw, w));
    alb *= 1.35 * (1. + (n2.g - .5) * .5 * age); // the shade in the joints takes a third away again
  }
  if (IS(${KIND.china}.)) {
    // odd pieces of other colours among the shards
    float o = fract(floor(R.b * 21.) * .377 + seed);
    alb = mix(alb, o < .5 ? vec3(.05, .16, .30) : o < .75 ? vec3(.10, .30, .16) : vec3(.5, .22, .10), step(.80, fract(o * 7.3)) * .75 * (1. - smoothstep(.02, .12, px)));
  }
  if (IS(${KIND.grass}.)) {
    vec3 dry = vec3(.27, .22, .09);
    alb = mix(alb, dry, clamp(vX.x + (n1.g - .5) * .9 + (n2.r - .5) * .5, 0., 1.) * .85);
    alb *= .8 + .5 * n1.r;
  }
  if (IS(${KIND.leaf}.)) {
    alb *= .65 + .8 * n2.r;
    float fl = step(.02, vX.y) * smoothstep(.60, .70, n4.g + n2.b * .35 - .2 + vX.y * .15);
    alb = mix(alb, mix(vec3(.75, .10, .22), vec3(.9, .55, .08), step(.5, vX.y)), fl);
    ao *= .55 + .45 * smoothstep(.1, .6, R.b);
  }
  // what the relief itself darkens, and what lies in its gaps
  float gap = C.x > 1.5 && C.x < 2.5 ? m : 0.;
  alb *= max(.12, 1. + tone);
  alb = mix(alb, joint * (id == ${M.mosaic} || id == ${M.scales} ? vec3(1.) : .55 + vC.rgb), gap);
  if (id == ${M.mosaic} || id == ${M.scales}) { me = mix(me, .85, gap); ro = mix(ro, .32, gap); }
  if (C.x > .5 && C.x < 1.5) {
    alb = mix(vC.rgb * (IS(${KIND.mirror}.) ? .8 + tone * .2 : 1.), gilt * (.55 + R.b * .8), m);
    me = mix(me, .92, m);
    ro = mix(ro, .30, m);
  }
  float holes = 1.;
  if (C.x > 2.5 && C.x < 3.5) holes = clamp((m - .40) / max(fwidth(m), .03) + .5, 0., 1.);
  if (C.x > 3.5) {
    float bit = smoothstep(.30, .06, m) * step(.35, fract(R.b * 9.7 + floor(uv.x * 14.) * .37 + floor(uv.y * 14.) * .61));
    alb = mix(vC.rgb * (.86 + .28 * R.b), vec3(.78, .84, .90), bit);
    me = bit * .95;
    ro = mix(ro, .08, bit);
  }
#ifndef WIN
  if (IS(${KIND.mirror}.)) {
    // little mirrors, each set a trifle askew
    vec2 f = uv / A.yz / .045, c = floor(f);
    float near = 1. - smoothstep(.012, .05, px);
    slope += (h22(mod(c, 512.)) - .5) * .34 * near * (1. - m) * step(C.x, 1.5);
  }
#endif
  if (IS(${KIND.wood}.)) {
    float grey = age * smoothstep(-.2, .5, up + .55 + n1.r * .4) * (id == ${M.shingle} ? .45 : 1.) * (1. - deep);
    alb = mix(alb, vec3(dot(alb, vec3(.3, .5, .2))) * vec3(1.22, 1.16, 1.08) + .012, grey * .85);
    ro = mix(ro, .92, grey);
  }
  if (IS(${KIND.iron}.)) {
    if (id == ${M.iron} && vX.x > .5) me = 0.;
    float r = smoothstep(.98 - age * .85, 1.16 - age * .7, n1.g * .55 + n2.r * .45 + m * .22 * step(.5, float(id == ${M.iron})) + n3.g * wall * .25);
    alb = mix(alb, mix(vec3(.20, .065, .022), vec3(.10, .035, .018), n4.r), r);
    me *= 1. - r;
    ro = mix(ro + age * .2, .95, r);
  }
  if (IS(${KIND.ruin}.)) {
    // what is left of the plaster: whole at first, then islands, most of it low down and under ledges
    float t = n1.r * .62 + n2.g * .30 + (n4.r - .5) * .12 + .04, k = vX.x * 1.15 - .08, w = max(fwidth(t), .006);
    float pl = clamp((k - t) / w + .5, 0., 1.), rim = clamp((k + .02 - t) / w + .5, 0., 1.) - pl;
    vec3 old = mix(vec3(.56, .51, .42), vec3(.24, .22, .19), clamp((n2.r - .35) * 1.6 + n3.g * .5, 0., 1.));
    alb = mix(alb, old, pl);
    alb *= 1. - .5 * rim;
    slope = mix(slope, (n4.rg - .5) * .16, pl);
    ro = mix(ro, .88, pl);
    gap *= 1. - pl;
  }
  if (IS(${KIND.rock}.)) {
    float g = smoothstep(.45, .75, up * .55 + n1.g * .5 + vX.y * .5 - .12);
    alb = mix(alb, mix(vec3(.05, .085, .022), vec3(.10, .13, .035), n2.r) * (.6 + R.b), g * step(.01, vX.y));
  }
  // ---- what the years have done ----
  float open = smoothstep(.15, .8, ao), old = age * open;
  alb *= 1. + D.x * (.35 + age) * ((n1.r - .5) * 1.1 + (n2.r - .5) * .55) + (n4.b - .5) * .10 * D.x;
  float ledge = exp(-max(vE.w, 0.) * .8);
  float run = D.y * old * wall * smoothstep(.60 - .25 * age, .92 - .15 * age, n3.g * .85 + n1.g * .30 + ledge * .16) ;
  alb = mix(alb, vec3(.030, .029, .025) + alb * .16, clamp(run * 1.15, 0., .92));
  float low = D.z * (.25 + age) * smoothstep(1.5, .0, h + (n2.g - .5) * 1.8) * wall * step(-1., h);
  alb = mix(alb, alb * vec3(.40, .37, .28), clamp(low, 0., 1.));
  alb = mix(alb, vec3(.045, .058, .018), clamp(low * smoothstep(.5, .7, n2.b) * .8 * open, 0., 1.));
  float lies = smoothstep(.30, .85, up) * D.w * old, moss = smoothstep(.62 - .2 * age, .80, n2.b * .7 + n1.b * .4 + gap * .15);
  alb = mix(alb, vec3(.040, .038, .032) + alb * .18, clamp(lies * smoothstep(.30, .75, n1.g * .7 + n2.r * .4) * 1.1, 0., .9));
  alb = mix(alb, mix(vec3(.075, .095, .022), vec3(.12, .12, .035), n4.r), clamp(lies * moss, 0., 1.));
  if (IS(${KIND.ruin}.)) {
    // grass and small plants in the joints and wherever a ledge holds a little earth
    float g = vX.y * smoothstep(.66, .80, n2.b * .55 + n4.g * .35 + gap * .14 + max(up, 0.) * .34 + n1.b * .12);
    alb = mix(alb, mix(vec3(.05, .10, .018), vec3(.16, .17, .05), n4.r), g);
    ro = mix(ro, .95, g);
  }
  // ---- relief to light ----
  vec3 n = normalize(N - (T * slope.x + K * slope.y) * im);
  mat3 turn = mat3(modelMatrix);
  vec3 Nw = normalize(turn * n);
  ao *= 1. - .35 * gap;
  gWet = (IS(${KIND.leaf}.) || IS(${KIND.cloth}.) || id == ${M.thatch} ? .25 : 1.) * (1. - smoothstep(.25, .7, under * (1. - lid.g)));
  // ---- things that are not quite solid ----
  if (IS(${KIND.water}.)) {
    if (uRefl < -.5) discard; // not in its own mirror
    vec2 w = vL.xz;
    // p: how still it lies. A breath of wind ruffles it in patches and leaves the rest like glass
    float still = 1. - vX.x * (1. - .55 * smoothstep(.50, .66, ns(w * .013 + uTime * .0021).g));
    vec2 s = ((ns(w * .11 + uTime * .010).rg - .5) * .10 + (ns(w.yx * .43 - uTime * .021).rg - .5) * .10) * still;
    s += uRain > .001 ? ripple(w) * .12 * (1. - smoothstep(8., 30., dist)) : vec2(0.);
    Nw = normalize(vec3(s.x, 1., s.y));
    vec3 V = normalize(uCam - vP);
    float fr = .02 + .98 * pow(1. - max(dot(V, Nw), 0.), 5.);
    vec3 c = vC.rgb * (uSkyCol * .5 + uSunCol * max(uSun.y, 0.) * .32 * shadow(vP, vec3(0., 1., 0.))) + localLight(vP, vec3(0., 1., 0.)) * vC.rgb;
    vec4 round = mirrored(vP, Nw, dist); // what stands round it, from the engine's mirror
    vec3 seen = mix(envMap(reflect(-V, Nw), .02), round.rgb, round.a);
    c = mix(c, seen, fr);
    vec3 H = normalize(V + uSun);
    c += uSunCol * pow(max(dot(H, Nw), 0.), 900.) * 6. * fr;
    gl_FragColor = vec4(c, .98);
    return;
  }
  if (holes < 1. && holes <= g0) discard;
  if (IS(${KIND.sign}.)) {
    vec4 s = texture2D(tSign, vW);
    alb = s.rgb * s.rgb * (s.rgb * .3 + .7) * vC.rgb;
    glow = alb * vX.x * dusk * 1.6;
    ro = .45;
  }
  if (IS(${KIND.glass}.)) {
    float on = step(fract(seed * 7.31 + .13), uLitP * .9) * dusk * vX.x;
    // a lamp somewhere in the room, and a curtain drawn over part of it
    float cu = smoothstep(.45, .55, fract(seed * 13.7) + .25 * sin(vW.x * 38.) * step(.5, fract(seed * 5.3)));
    glow = vec3(1., .60, .26) * on * (.10 + .34 * exp(-2.2 * abs(vE.z / max(vE.z + vE.w, .1) - .62)) * (.6 + .8 * n1.g)) * mix(1., .55, cu);
    alb *= .35;
  }
  if (IS(${KIND.lamp}.)) { glow = vC.rgb * (vX.x > .5 ? 3.4 : 4.2 * dusk + .12); alb *= .7; }
  if (IS(${KIND.neon}.)) {
    float b = vX.y < .02 ? 1. : step(.25, fract(uTime * (.4 + vX.y) + seed + vW.x * .2));
    glow = vC.rgb * (.25 + 3.2 * dusk) * b;
  }
  if (IS(${KIND.room}.)) {
    // a dim room: darker above, a little lamplight low down when evening comes
    ao *= .25;
    glow = vec3(1., .62, .30) * vC.rgb * dusk * .5 * smoothstep(3.5, .3, vE.z) * step(fract(seed * 5.7), uLitP);
  }
  // ---- light ----
  // inside it is not the sky that lights things and shows in them, but walls and floors that hand its light on, warmer and dimmer
  vec3 c = lit(alb, Nw, vP, clamp(ro, .05, 1.), clamp(me, 0., 1.), f0, ao * (1. - .8 * deep));
  vec3 bounce = vec3(1.10, 1., .86) * dot(uSkyCol + uGndCol, vec3(.17, .25, .08)) * (.85 + .3 * n.y);
  c += deep * ao * bounce * mix(alb * .8, alb * (.5 + .9 * smoothstep(-.5, .8, reflect(normalize(vP - uCam), Nw).y + (n2.g - .5) * .3)), me);
  if (IS(${KIND.cloth}.)) {
    // the sun shines through
    float back = max(dot(-Nw, uSun), 0.);
    c += back > 0. ? alb * uSunCol * back * .45 * shadow(vP, -Nw) : vec3(0.);
  }
  // metal answers the lamps with glints, where it mirrors what lies before and below it
  vec3 F = mix(alb * .9, alb * (.45 + 1.9 * pow(max(dot(reflect(normalize(vP - uCam), Nw), normalize(vec3(turn * N) * vec3(1., 0., 1.) + vec3(0., -.35, 0.))), 0.), 3.)), me);
  if (dusk > .001) {
    // floodlights stand on the ground a little way off and point up
    float hh = max(h, 0.), fall = 1. / (1. + pow(hh / uFlood.w, 1.5) * 1.6), spill = .72 + .55 * n1.b * smoothstep(9., 2., hh);
    c += F * uFlood.rgb * dusk * vX.z * fall * spill * (.50 + .50 * clamp(1. - n.y * 1.15, 0., 1.6)) * mix(1., ao, .6);
    // the lamps of the place, each a pool of light on what lies round it
    vec4 pool = textureLod(tPool, (vL.xz + n.xz * .6 - uPool.xy) * uPool.zw, 0.);
    float y = vL.y - pool.a, reach = exp(-max(y - 1., 0.) * .45) * exp(-max(-y - 5., 0.) * .16);
    c += F * pool.rgb * dusk * reach * (.75 + .25 * n.y) * 1.6;
  }
  gl_FragColor = vec4(c + glow, 1.);
}
`;
const SHADOW = `
precision highp float;
void main() { gl_FragColor = vec4(1.); }
`;
const white = () => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
const black = () => {
  const t = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
};
let blank = null;
// Our shader with something of a place's own in it. At hand there: alb, ro, me, ao, slope (to be changed), N, vL (metres of the place), vG, vX,
// vE, px, dist, kind, id, h, up, n1 .. n4. after: code that runs when everything is lit, water too, and may still change gl_FragColor
const skinned = ({ glsl, main, after }) =>
  FS.replace('void main() {', () => `${glsl}\nvoid ${after ? 'plain' : 'main'}() {`).replace(
    '  // ---- relief to light ----',
    () => `  {\n${main}\n  }\n  // ---- relief to light ----`,
  ) + (after ? `void main() {\n  plain();\n${after}\n}\n` : '');
/** The uniforms of one place, and its materials: mat(level, copies) and its shadow */
export function materials() {
  const { tMat, tRelief } = common();
  blank ??= { sign: white(), pool: black() };
  const u = {
    tMat,
    tRelief,
    uShow: v(new Float32Array(CHUNKS)),
    uEyeL: v(new THREE.Vector3(0, 1e6, 0)),
    uFlood: v(new THREE.Vector4(1.0, 0.72, 0.4, 14)),
    tSign: v(blank.sign),
    tPool: v(blank.pool),
    tCap: v(blank.pool),
    uCap: v(new THREE.Vector4(0, 0, 0, 0)),
    uPool: v(new THREE.Vector4(0, 0, 0, 0)),
    ...mirror,
    uDay: sky.uSun, // where the sun really is: uSun is the moon after dark. For the looks of single places, which declare it themselves
  };
  let skin = null;
  const have = new Map(),
    get = (level, inst, shade, own = {}, key = '') => {
      const k = [level, inst, shade, key].join();
      if (!have.has(k)) {
        const defines = { ...(inst && { INST: 1 }), ...(shade && { SHADE: 1 }) },
          m = E.mat(
            VS,
            shade ? SHADOW : skin ? skinned(skin) : FS,
            { ...u, ...own, ...(!shade && skin?.u), uDetail: v(level) },
            { side: 2 },
          );
        m.defines = defines;
        have.set(k, m);
      }
      return have.get(k);
    };
  return {
    u,
    mat: get,
    /** see Place.skin() */
    skin({ glsl = '', main = '', after = '', uniforms = {} }) {
      skin = { glsl, main, after, u: typeof uniforms === 'function' ? uniforms() : uniforms };
    },
    dispose() {
      for (const m of have.values()) m.dispose();
      for (const [k, d] of [['tSign', 'sign'], ['tPool', 'pool'], ['tCap', 'pool']]) if (u[k].value !== blank[d]) u[k].value.dispose(); // prettier-ignore
    },
  };
}
