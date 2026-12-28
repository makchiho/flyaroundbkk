// The one shader of all places. What a surface is made of comes from the table in mats.js, its pattern from the reliefs, and what the
// weather has done to it from its age, its height above the ground and how open it lies to the rain. Patterns are measured in metres of the
// place itself, so nothing swims or crawls however far the country is from the middle of the scene.
import { karst } from '../../shade/karst-texture.js';
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON, WIN } from '../../glsl.js';
import { MIRROR_GLSL, mirror } from '../../shade/mirror.js';
import { sky } from '../../sky/index.js';
import { LAYERS, TABLE, KIND, EDGES, WIDE, M, rgb, table } from './mats.js';
import { CHUNKS } from './chunks.js';
import { WATER, only } from './apart.js';
export { CHUNKS };
const v = (value) => ({ value });
// ---- what all places share ----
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
  // flat and grey until all the reliefs are there. They come one after another from the worker and go to the card as they come: all in one go,
  // 35 MB, held a picture up for more than fifty milliseconds, and the page kept them as well
  const small = WIN || E.Q.slim,
    n = small ? 256 : 512,
    flat = new Uint8Array(4 * LAYERS.length);
  new Uint32Array(flat.buffer).fill(0x00808080);
  const grey = new THREE.DataArrayTexture(flat, 1, 1, LAYERS.length),
    r = new THREE.DataArrayTexture(null, n, n, LAYERS.length);
  grey.needsUpdate = true;
  r.wrapS = r.wrapT = THREE.RepeatWrapping;
  r.magFilter = THREE.LinearFilter;
  r.minFilter = THREE.LinearMipmapLinearFilter;
  r.generateMipmaps = true; // asks for room for them
  r.anisotropy = small ? 2 : 8;
  r.source.dataReady = false;
  r.needsUpdate = true;
  const tRelief = v(grey);
  shared = { tMat: v(t), tRelief, ready: false };
  shared.done = new Promise((ok) => {
    const W = new Worker(new URL('./reliefs-worker.js', import.meta.url), { type: 'module' });
    shared.end = () => (W.terminate(), grey.dispose(), r.dispose(), t.dispose(), ok(false));
    let left = LAYERS.length;
    W.onmessage = ({ data: { i, a } }) => {
      const { renderer: R } = E,
        gl = R.getContext();
      if (left === LAYERS.length) R.initTexture(r);
      R.state.activeTexture(gl.TEXTURE0);
      R.state.bindTexture(gl.TEXTURE_2D_ARRAY, R.properties.get(r).__webglTexture);
      // three.js sets these anew for every picture of its own
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, a);
      if (--left) return;
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      tRelief.value = r;
      grey.dispose();
      W.terminate();
      ok((shared.ready = true));
    };
    W.onerror = (e) => (console.error('reliefs', e.message), ok(false));
    W.postMessage({ names: LAYERS, n });
  });
  return shared;
}
export const patterns = () => common().done;
// Once no place has stood for a while they go too: 11 MB on the card of a phone, 46 on others. The next place has them made anew
let bye = 0;
const parting = () => {
  clearTimeout(bye);
  if (looks.size || !shared) return;
  bye = setTimeout(() => {
    if (looks.size) return;
    shared.end();
    shared = null;
  }, E.Q.slim ? 20e3 : 120e3); // prettier-ignore
  bye.unref?.(); // in Node: no test has to wait for it
};
export const LIST = 1024,
  COPY = 512; // how many go in a row of tList and of tCopy
const VS = `
precision highp float;
attribute vec4 aN, aC, aX, aE;
attribute vec2 aW, aG;
uniform highp sampler2D tHead;  // of each row of copies: metres at which the near model starts and is complete, the same for the very near one; where the far one stops, where its list begins, how many it has
uniform highp sampler2D tList;  // which of the copies are to be drawn at each level
uniform highp sampler2D tCopy;  // of each copy: place and turn (radians); size and seed; colour, and age
uniform float uShow[${CHUNKS}];  // of each part: 0 far, 1 near, 2 very near
uniform float uTime;
uniform vec3 uEyeL;         // the eye, in metres of the place
varying vec3 vP, vL, vN;
varying vec4 vE, vX;
varying vec2 vW, vF;
flat varying vec4 vC;
flat varying vec3 vG;       // height of the ground, age, seed
void main() {
  vec3 c = aC.rgb / 255., n = aN.xyz, p = position;
  float age = floor(aG.y / 256.) / 127., seed = fract(aG.y / 256.), foot = aG.x * .05, id = aC.a, level = 0., s;
  if (id > 127.5) { id -= 128.; level = 1.; }
  if (aG.y < 0.) { age = floor((aG.y + 32768.) / 256.) / 127.; level = 2.; }
  if (abs(id - ${M.cloth}.) < .5) {
    float w = aX.x / 255., t = uTime * 2.3 + seed * 40.;
    p += n * w * (sin(t + p.x * 2.1 + p.y * 1.3) * .16 + sin(t * 2.7 + p.x * 5. - p.y * 3.1 + p.z * 4.) * .05);
  }
  // the flame of a candle (p: .9) leans and flickers, each by the place it stands in; aW.y: how far up the flame
  if (abs(id - ${M.lamp}.) < .5 && abs(aX.x - 229.5) < 1.) {
    float a = p.x * 7. + p.z * 5.;
    p += aW.y * vec3(.20 * sin(uTime * 1.6 + a) + .05 * sin(uTime * 7.1 + a * 2.3), .10 * sin(uTime * 5.3 + a * 3.1), .16 * sin(uTime * 1.3 + a * 1.7));
  }
  if (aX.w > ${CHUNKS - 0.5}) {
    int row = int(aX.w + .5) - ${CHUNKS};
    vec4 reach = texelFetch(tHead, ivec2(0, row), 0), head = texelFetch(tHead, ivec2(1, row), 0);
    int at = int(head.y + level * head.z + .5) + gl_InstanceID, i = int(texelFetch(tList, ivec2(at & ${LIST - 1}, at / ${LIST}), 0).r + .5),
        u = (i & ${COPY - 1}) * 3, w = i / ${COPY};
    vec4 A = texelFetch(tCopy, ivec2(u, w), 0), B = texelFetch(tCopy, ivec2(u + 1, w), 0), C = texelFetch(tCopy, ivec2(u + 2, w), 0);
    float q = cos(A.w), r = sin(A.w);
    p *= B.xyz;
    n /= B.xyz;
    p = vec3(p.x * q + p.z * r, p.y, p.z * q - p.x * r) + A.xyz;
    n = vec3(n.x * q + n.z * r, n.y, n.z * q - n.x * r);
    if (c.r > .99 && c.g < .01 && c.b > .99) c = C.rgb;
    age = clamp(age + C.a, 0., 1.);
    seed = fract(seed + B.w);
    foot = foot < -1000. ? foot + 1400. : foot * B.y + A.y; // the first: see grounded() in smith.js
    float d = distance(A.xyz, uEyeL) / max(B.x, max(B.y, B.z));
    s = clamp(smoothstep(reach.y, reach.x, d) + smoothstep(reach.w, reach.z, d), 0., 2.);
    if (level < .5) s = max(s, smoothstep(head.x * .85, head.x, d) * 1.001);
#ifdef SHADE
    // one of them throws the shadow; a part (below) has been chosen by the page already
    if (level < .5 ? s > .5 : level < 1.5 ? s <= .5 || s > 1.5 : s <= 1.5) { gl_Position = vec4(2., 2., 2., 1.); return; }
#endif
  } else s = uShow[int(aX.w + .5)];
  vF = level < .5 ? vec2(s, 9.) : level < 1.5 ? vec2(s - 1., s) : vec2(-1., s - 1.);
  vL = p;
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  vN = n;
  vC = vec4(c * c * (c * .3 + .7), id);
  vX = vec4(aX.xyz / 255., aN.w);
  vW = aW;
  vE = aE / 500.;
  vC.a += .25 * mod(aE.x, 2.) + .125 * mod(aE.y, 2.);
  vG = vec3(foot, age, seed);
#ifdef SHADE
  const bool on = true;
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
uniform mat4 modelMatrix, uHome;  // uHome: from the scene to the metres of the place, for what moves is drawn round a zero of its own (vL). All 0: there is no place, vL it is
uniform vec4 uFlood;   // colour of the floodlights of this place, and how high they reach in metres
uniform vec3 uAloft;  // more of them on the roofs, for what rises above: from what height on, how strong; how much of the light gets in under a roof
uniform float uHall;    // how strongly the lamps deep in a hall burn by day: 0 not at all
uniform vec4 uCap;     // the map of what covers it (cover.js), laid out like the next
uniform float uDim;     // how much of their light the lamps give at the moment: Place.dim()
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
vec4 veil = vec4(0.);   // colour and thickness of the mist on water
void main() {
  float g0 = ign();
  if (g0 < vF.x || g0 >= vF.y) discard;
  int id = int(vC.a + .5);
  if (fract(vC.a * 4.) > .4 && id != ${M.water} && veiled(vP)) discard; // cloth and all that stops nobody (v() in mesh.js), but not the pool one swims in
  vec4 A = texelFetch(tMat, ivec2(0, id), 0), B = texelFetch(tMat, ivec2(1, id), 0), C = texelFetch(tMat, ivec2(2, id), 0),
       D = texelFetch(tMat, ivec2(3, id), 0), J = texelFetch(tMat, ivec2(4, id), 0);
  float kind = C.z, age = vG.y, seed = vG.z, h = vL.y - vG.x;
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  float up = N.y, dist = distance(uCam, vP), px = max(length(fwidth(vL)) * .6, 1e-5);
  // nothing made by hand ends in a line without width: the last millimetres of a box or beam bend over to its next side
  float rub = 0.;
  if (fract(vC.a) > .2 && px < .008) {
    vec3 ex = dFdx(vL), ey = dFdy(vL), rx = cross(ey, N), ry = cross(N, ex);
    vec3 S = rx * dFdx(vE.x) + ry * dFdy(vE.x), Z = rx * dFdx(vE.z) + ry * dFdy(vE.z);
    S *= inversesqrt(max(dot(S, S), 1e-20)); Z *= inversesqrt(max(dot(Z, Z), 1e-20));
    float b = min(.004 + .005 * texture2D(tNoise, vL.xy * .9 + vL.z).g, .12 * min(vE.x + vE.y, vE.z + vE.w));
    vec4 r = clamp(1. - vE / max(b, 1e-4), 0., 1.);
    r *= r * (1. - smoothstep(.002, .008, px));
    N = normalize(N + (r.y - r.x) * S + (r.w - r.z) * Z);
    rub = max(max(r.x, r.y), max(r.z, r.w));
  }
  // ---- where on the pattern ----
  vec2 uv = vW;
  if (IS(${KIND.wood}.) && vX.y > .5) uv = uv.yx;
  uv *= A.yz;
  float hi = vE.z + vE.w, wide = vE.x + vE.y;
  if (C.y > .5 && C.y < 1.5) uv = vec2(vE.x / max(wide, 1e-3) * max(1., floor(wide / max(hi, .02) * .85 + .5)), vE.z / max(hi, 1e-3) * .985);
  if (C.y > 1.5) uv = vec2(abs(vW.x), vW.y) * A.yz / (1. + vX.x * 3.);
  vec2 ux = dFdx(uv), uy = dFdy(uv), flip = vec2(1.), at = uv;
  // a long wall must not show one tile again and again. Each tile meets itself at its edges, so any of them may be turned over and still meets the
  // next: carvings and plaster both ways, friezes only along; courses of brick move by whole bricks, painted rows move and change places
  if (C.y < .5 || C.y > 1.5) {
    if (A.x == ${LAYERS.indexOf('mural')}.) {
      float r = floor(uv.y * 3.);
      vec2 k = h22(mod(vec2(r, r * 7. + 3.), 509.));
      at = vec2(uv.x + floor(k.x * 9.) / 9., (floor(k.y * 3.) + fract(uv.y * 3.)) / 3.);
      flip.x = step(.5, h21(mod(vec2(floor(at.x), r), 509.))) * 2. - 1.;
    } else if (A.x == ${LAYERS.indexOf('kanok')}. || A.x == ${LAYERS.indexOf('flowers')}. || A.x == ${LAYERS.indexOf('trowel')}. || A.x == ${LAYERS.indexOf('pitted')}.) flip = step(.5, h22(mod(floor(uv), 509.))) * 2. - 1.;
    else if (A.x == ${LAYERS.indexOf('brick')}.) at.x += floor(h21(mod(vec2(floor(uv.y * 16.), 5.), 509.)) * 4.) / 4.;
    else if (A.x == ${LAYERS.indexOf('khmer')}.) flip.x = step(.5, h21(mod(floor(uv), 509.))) * 2. - 1.;
    at *= flip;
  }
  vec4 R = textureGrad(tRelief, vec3(at, A.x), ux, uy);
  // the way along and up the pattern, from how it runs over the picture
  vec3 dx = dFdx(vL), dy = dFdy(vL), qx = cross(dy, N), qy = cross(N, dx);
  vec3 T = qx * ux.x + qy * uy.x, K = qx * ux.y + qy * uy.y;
  float im = inversesqrt(max(max(dot(T, T), dot(K, K)), 1e-20));
  vec2 slope = (R.rg - .502) * 4. * A.w * flip;
  float tone = (R.b * 2. - 1.) * B.w, m = R.a, crease = 0., pit = 0., leafy = 0.;  // leafy: gold leaf on lacquer
  vec2 foil = vec2(0.);  // how far a leaf of gold lies askew, which only a lamp brings out
  if (IS(${KIND.cloth}.) && vX.y > .01) {
    // a robe on a body: folds of different depth that begin and end (flesh.js says which way they run)
    vec4 a = ns(vW * vec2(.55, .35) + .3), b = ns(vW * vec2(1.3, .9) + .7);
    float w = vW.x * 34. + (a.r - .5) * 9. + sin(vW.y * 7. + vW.x * 5.) * .8, s = sin(w), much = vX.y * smoothstep(.36, .56, a.g * .6 + b.r * .4);
    crease = cos(w) * (.5 + .5 * s * s) * much * 1.05;
    pit = (.5 - .5 * s) * much;
    slope = vec2(0.);
    tone = 0.;
  }
  // ---- chance: large patches, small ones, runs of rain ----
  vec2 q = vec2(vL.x + .71 * vL.z, vL.y + .37 * (vL.x - vL.z));
  vec4 n1 = ns(q * .043 + seed), n2 = ns(q.yx * .27 + seed * 3.);
  float wall = 1. - smoothstep(.25, .7, abs(up));
  // water falls straight down, whichever way the pattern runs over a body: seen from the side it lies open to, and at a corner from either
  float flank = abs(N.x) / max(abs(N.x) + abs(N.z), 1e-3), k3 = smoothstep(.42, .58, flank + (n2.a - .5) * .3);
  vec2 down = vec2(0., vL.y * .021 + n2.b * .05) + seed;
  vec4 n3 = mix(ns(vec2(vL.x * .47 + vL.z * .06, 0.) + down), ns(vec2(vL.z * .47 + vL.x * .06 + .5, 0.) + down), k3);
#ifndef WIN
  vec4 n4 = ns(q * 2.1);
#else
  vec4 n4 = n2;
#endif
  down = vec2(n4.g * .010, vL.y * .045 + n2.b * .02) + seed * 5.;
  vec4 n5 = mix(ns(vec2(vL.x * .83, 0.) + down), ns(vec2(vL.z * .83 + .5, 0.) + down), k3);  // thin runs of water
  float grit = (ns(q * 7.3).a - .5) * (1. - smoothstep(.001, .006, px)); // grains, for whoever stands before it
  // a layer that lies on another, plaster on brick or flakes of lime: past its edge or not (in noise), and there how many metres it rises per unit.
  // The edge is often thinner than a pixel, so its slope comes from the smooth noise: the step itself, taken by dFdx, is a row of dots
  float layer = 0., steep = 0.;
  // ---- the stuff itself ----
  vec3 alb = vC.rgb, glow = vec3(0.), joint = J.rgb;
  float ro = B.x, me = B.y, f0 = B.z, ao = vX.w, dusk = max(smoothstep(0., .5, uNight), smoothstep(.12, 0., uSun.y) * step(.5, uLitP));
  const vec3 GOLD = vec3(1., .62, .165);
  vec3 gilt = mix(GOLD, vec3(.70, .38, .10), age * (.25 + .6 * n1.g));
  // under a roof: 1 deep inside, 0 under the open sky, with the eaves in between
  bool housed = uHome[3][3] > .5;
  mat3 home = housed ? mat3(uHome) : transpose(mat3(modelMatrix));
  vec3 spot = housed ? (uHome * vec4(vP, 1.)).xyz : vL;
  vec2 lid = textureLod(tCap, (spot.xz + (home * (mat3(modelMatrix) * N)).xz * .45 - uCap.xy) * uCap.zw, 0.).rg;
  float under = smoothstep(.55, 1.7, lid.r - spot.y) * step(1e-6, uCap.z), deep = under * (1. - smoothstep(.0, .75, lid.g));
  ao = min(ao, mix(1., .42 + .58 * lid.g, under));
  if (IS(${KIND.gold}.)) {
    bool own = vX.x > .5 && id != ${M.gold};
    // squares of leaf laid one over the other by hand, none quite level; where they have gone the red lacquer shows
    vec2 f = vW / .052 + (n4.rg - .5) * .5, k = h22(mod(floor(f), 512.)), e = abs(fract(f) - .5);
    float near = 1. - smoothstep(.004, .016, px), lap = smoothstep(.44, .5, max(e.x, e.y)) * near;
    slope += (k - .5) * (id == ${M.gold} ? .13 : .01) * near + (n4.gb - .5) * (id == ${M.gold} ? .10 : .05); // smooth work was burnished: its leaves hardly show
    alb = own ? alb : gilt * (vC.rgb * .3 + .7) * (1. - ((id == ${M.gold} ? .16 : .07) * k.x + .10 * lap) * near);
    foil = (k - .5) * (1. - smoothstep(.010, .040, px)) * (id == ${M.gold} ? 1. : .35) + (n4.gb - .5) * .35;
    float worn = smoothstep(1.02 - age * .42, 1.06 - age * .40, n2.r * .55 + n4.g * .30 + n1.b * .22 + lap * .05) * D.x * 2.5;
    alb = mix(alb, vec3(.17, .030, .016), worn);
    me *= own ? .25 : 1. - worn;
    ro += worn * .3 + .14 * age + (n2.g - .5) * .16 + (k.y - .5) * (id == ${M.gold} ? .10 : .012) * near;
  }
  if (IS(${KIND.tile}.)) {
    if (id == ${M.tile}) {
      // no two came out of the kiln alike, and none lies quite level: that is what makes a glazed roof glitter and not shine like a sheet
      float row = floor(uv.y * 8.), near = 1. - smoothstep(.02, .09, px);
      vec2 c = vec2(floor(uv.x * 8. + .5 * mod(row, 2.)), row), k = h22(mod(c, 509.)) - .5, k2 = h22(mod(c.yx, 503.) + 3.) - .5;
      slope += k * vec2(.10, .13) * near;
      alb *= 1. + near * (k2.x * vec3(.34, .42, .40) - step(.46, k2.y) * vec3(.34, .30, .24));
      ro += near * (k.y * .16 + step(.46, k2.y) * .22);
      // the glaze is crazed, which only shows from a step away
      float craze = abs(ns(q * 5.3 + k).r - .5) + abs(ns(q.yx * 3.1).g - .5) * .35;
      alb *= 1. - .22 * smoothstep(.030, .008, craze) * (1. - smoothstep(.0012, .004, px));
    }
    // borders of other colours along the edges of a roof
    float e = min(min(vE.x, vE.y), vE.w), bw = vX.x * 1.2, w = fwidth(e) + 1e-4;
    int c = int(vX.y * 255. + .5);
    vec3 b1 = texelFetch(tMat, ivec2(0, ${Object.keys(TABLE).length} + c), 0).rgb, b2 = texelFetch(tMat, ivec2(1, ${Object.keys(TABLE).length} + c), 0).rgb;
    float on = step(.01, bw) * step(float(c), 7.5);
    alb = mix(alb, b2, on * band(e, bw + .14, w));
    alb = mix(alb, b1, on * band(e, bw, w));
    alb *= 1.35 * (1. + (n2.g - .5) * .5 * age); // the shade in the joints takes a third away again
  }
  if (id == ${M.carpet}) {
    // from the edge inwards: a selvage, a line of gold thread, a band of diamonds, the line again, then small flowers far apart
    float e = min(min(vE.x, vE.y), min(vE.z, vE.w)) + (n4.r - .5) * .012, w = fwidth(e) + 1e-4, far = 1. - smoothstep(.012, .05, px);
    vec2 b = abs(fract(vW / .15) - .5), f = fract(vW / .5 + vec2(0., .5 * mod(floor(vW.x / .5), 2.))) - .5;
    float fw = px / .15 + .02, r = length(f), dia = smoothstep(.27 + fw, .27 - fw, b.x + b.y) - smoothstep(.12 + fw, .12 - fw, b.x + b.y),
          petal = smoothstep(.02 + px * 3., -.02 - px * 3., r - .10 - .05 * cos(6. * atan(f.y, f.x + 1e-5))) * smoothstep(.02, .05, r);
    float line = band(abs(e - .075), .011, w) + band(abs(e - .315), .011, w), rim = band(e, .315, w);
    vec3 dark = vC.rgb * vec3(.34, .30, .42), thread = vec3(.46, .27, .075);
    alb = mix(alb * (1. - .30 * petal * far), mix(dark, thread * .8, dia * mix(.35, .75, far)), rim * step(.075, e));
    alb = mix(alb, dark * .8, band(e, .064, w));
    alb = mix(alb, thread, clamp(line, 0., 1.));
    // trodden along its middle: the pile lies flat and dust greys it
    float mid = smoothstep(.15, .5, min(vE.x, vE.y) / max(vE.x + vE.y, .1)), worn = age * (.2 + .8 * mid) * (.35 + .65 * smoothstep(.25, .75, textureLod(tNoise, vW * .31 + seed, 1.).g));
    alb = mix(alb, vec3(dot(alb, vec3(.4, .4, .2))) * vec3(1.7, .95, .72) + .008, worn * .5) * (.9 + .2 * textureLod(tNoise, vW * .8 + seed, 1.).r);
  }
  if (IS(${KIND.china}.) && id != ${M.scales}) {
    // odd pieces of other colours among the shards; the scales of a naga are of one glaze
    float o = fract(floor(R.b * 21.) * .377 + seed);
    alb = mix(alb, o < .5 ? vec3(.05, .16, .30) : o < .75 ? vec3(.10, .30, .16) : vec3(.5, .22, .10), step(.80, fract(o * 7.3)) * .75 * (1. - smoothstep(.02, .12, px)));
  }
  if (IS(${KIND.grass}.)) {
    vec3 dry = vec3(.27, .22, .09);
    // dry in tufts, not in clouds: large pale patches look like felt
    alb = mix(alb, dry, clamp(vX.x + ((n1.g - .5) * .6 + (n2.r - .5) * .4 + (n4.g - .5) * .9) * (.35 + vX.x), 0., 1.) * .85);
    alb *= (.88 + .3 * n1.r) * mix(vec3(.86, .92, .80), vec3(1.16, 1.08, .92), smoothstep(.3, .7, n4.r * .6 + n2.g * .4));
    // the picture has too few dots for a blade seen from a few steps: two finer layers of blades then, lying across each other
    float near = 1. - smoothstep(.0030, .0090, px);
    if (near > .01) {
      const mat2 one = 2.3 * mat2(.8, .6, -.6, .8), two = 3.6 * mat2(.28, -.96, .96, .28);
      vec4 F = textureGrad(tRelief, vec3(one * uv, A.x), one * ux, one * uy), H = textureGrad(tRelief, vec3(two * uv + .37, A.x), two * ux, two * uy);
      float top = smoothstep(-.12, .12, F.b - H.b), t = max(F.b, H.b);
      vec2 lean = mix((H.rg - .502) * two / 3.6, (F.rg - .502) * one / 2.3, top) * 4. * A.w;
      slope = mix(slope, slope * .35 + lean * .55, near);
      tone = mix(tone, tone * .30 + (t * 2. - .95) * B.w * .75, near);
      alb *= mix(vec3(1.), mix(vec3(.80, .92, .75), vec3(1.22, 1.10, .85), smoothstep(.25, .70, t)), near); // pale tips over deep green
    }
  }
  if (IS(${KIND.leaf}.)) {
    alb *= .65 + .8 * n2.r;
    float fl = step(.02, vX.y) * smoothstep(.60, .70, n4.g + n2.b * .35 - .2 + vX.y * .15);
    alb = mix(alb, mix(vec3(.75, .10, .22), vec3(.9, .55, .08), step(.5, vX.y)), fl);
    ao *= .55 + .45 * smoothstep(.1, .6, R.b);
  }
  if (id == ${M.granite} && up > .8) {
    // a floor of granite is sawn slabs, 60 cm square, a joint of 4 mm between them; no two are quite of one grey
    vec2 f = vW / .6, e = (.5 - abs(fract(f) - .5)) * .6, k = h22(mod(floor(f), 509.));
    float fine = 1. - smoothstep(.02, .09, px), wide = max(.002, px * .5), line = (1. - smoothstep(wide, wide + max(px, .002), min(e.x, e.y))) * .002 / wide;
    alb *= mix(1., .90 + .18 * k.x, fine) * mix(vec3(1.), vec3(1.03, 1., .96), k.y);
    alb *= 1. - .62 * line;
    ro += line * .3 + (k.y - .5) * .10 * fine;
  }
  // what the relief itself darkens, and what lies in its gaps
  float gap = C.x > 1.5 && C.x < 2.5 ? m : 0.;
  alb *= max(.12, 1. + tone);
  alb = mix(alb, joint * (id == ${M.mosaic} || id == ${M.scales} ? vec3(1.) : .55 + vC.rgb), gap);
  if (id == ${M.mosaic} || id == ${M.scales}) { me = mix(me, .85, gap); ro = mix(ro, .32, gap); }
  if (C.x > .5 && C.x < 1.5) {
    if (C.y > 1.5) m *= 1. - vX.y; // q: how far the gold of a gable stands back behind what is carved on it
    // gold laid on by hand, leaf by leaf: none lies quite level with the next, so each finds a lamp of its own
    vec2 lf = vW / .045 + (n4.rg - .5) * .6, lk = h22(mod(floor(lf), 509.));
    float own = m * step(C.y, 1.5) * (1. - smoothstep(.012, .045, px)), thin = smoothstep(.60, .74, n4.b * .6 + n2.g * .4 + lk.y * .08) * (.3 + age);
    slope += (lk - .5) * .42 * own;
    alb = mix(vC.rgb * (IS(${KIND.mirror}.) ? .8 + tone * .2 : 1.), gilt * (.55 + R.b * .8) * (1. - .30 * lk.x * own), m * (1. - .7 * thin * step(C.y, 1.5)));
    me = mix(me, .92, m);
    ro = mix(ro, .30 + (lk.y - .5) * .12 * own, m);
    leafy = m * step(C.y, 1.5);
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
    // little mirrors, each set a trifle askew: the pieces of the pattern itself where it has any
    bool cut = id == ${M.mosaic};
    vec2 f = cut ? vec2(uv.x + uv.y, uv.x - uv.y) * 6. : uv / A.yz / .045, c = floor(f), k = h22(mod(c, 510.));
    float near = 1. - smoothstep(.012, .05, px);
    slope += (k - .5) * (cut ? .55 : .34) * near * (1. - m) * step(C.x, cut ? 2.5 : 1.5);
    if (cut) {
      // coloured foil behind glass: some pieces deep, some pale, a few clear
      float p = h21(mod(c, 510.) + 7.);
      alb = mix(alb, mix(alb * (.55 + .9 * k.x), vec3(.80, .86, .84), step(.90, p)), near * (1. - gap));
      me = mix(me, .72, 1. - gap);
    }
  }
#endif
  if (IS(${KIND.wood}.)) {
    // heartwood red, sapwood honey
    alb *= mix(vec3(.90, .84, .80), vec3(1.12, 1.13, 1.06), smoothstep(.3, .7, ns(vX.y > .5 ? vec2(vW.x * .11, vW.y * 1.3) : vec2(vW.x * 1.3, vW.y * .11)).b));
    float grey = age * smoothstep(-.2, .5, up + .55 + n1.r * .4) * (id == ${M.shingle} ? .45 : 1.) * (1. - deep);
    alb = mix(alb, vec3(dot(alb, vec3(.3, .5, .2))) * vec3(1.22, 1.16, 1.08) + .012, grey * .85);
    ro = mix(ro, .92, grey);
    // the grain opens as it ages, and dirt sits in it
    float fibre = ns(vX.y > .5 ? vec2(vW.x * .35, vW.y * 9.) : vec2(vW.x * 9., vW.y * .35)).r;
    alb *= 1. + (fibre - .5) * (.45 + .5 * age) * (1. - smoothstep(.002, .012, px));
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
    float t = n1.r * .62 + n2.g * .30 + (n4.r - .5) * .12 + .04, k = vX.x * 1.15 - .08, w = max(fwidth(t), .004);
    float pl = clamp((k - t) / w + .5, 0., 1.), rim = clamp((k + .02 - t) / w + .5, 0., 1.) - pl;
    vec3 old = mix(vec3(.56, .51, .42), vec3(.24, .22, .19), clamp((n2.r - .35) * 1.6 + n3.g * .5, 0., 1.));
    // no two bricks alike: some burnt nearly black, some pale and soft
    // (by its place in the wall: the tile holds four to a course, and their row again and again drew waves over a long wall)
    float row = floor(uv.y * 16.), one = mix(h21(mod(vec2(floor(at.x * 4. + .5 * mod(row, 2.)), row), 509.)), .5, smoothstep(.03, .10, px));
    alb *= mix(vec3(1.), mix(vec3(.62, .52, .56), vec3(1.16, 1.10, .92), smoothstep(.2, .8, one)), .8);
    alb = mix(alb, old * (1. + (n4.b - .5) * .3), pl);
    alb *= 1. - .35 * rim;
    layer = k - t;
    float e = max(.014, 2.5 * w), u = clamp((layer + .004) / e, 0., 1.);
    steep = .016 * 6. * u * (1. - u) / e;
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
  // black runs start under a ledge or a crack and thin out on their way down; the finest are a finger wide
  float drip = n3.g * .30 + n5.r * .62 + n1.g * .18 + ledge * .16 + (n5.a - .5) * .05;
  float run = D.y * old * wall * smoothstep(.70 - .20 * age, .80 - .18 * age, drip);
  alb = mix(alb, vec3(.034, .033, .028) + alb * .15, clamp(run * 1.05, 0., .88));
  // and a grey bloom round them, crisp where the lime ends
  alb *= 1. - .30 * D.y * old * smoothstep(.40, .62, n2.r * .5 + n4.r * .25 + n3.g * .3 + age * .08);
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
  if (id == ${M.wash} || id == ${M.paint} || id == ${M.concrete}) {
    // coats of lime laid on year after year come off in flakes; hair cracks run through what is left
    // (their outline from the noise without its finest grain, or they are crumbs of single dots)
    float t = textureLod(tNoise, q * 2.1, 2.5).r * .45 + n2.b * .55 + n1.r * .12, k = .30 + .28 * age, w = max(fwidth(t), .004), off = clamp((k - t) / w + .5, 0., 1.) * step(.2, age);
    alb = mix(alb, alb * vec3(.80, .74, .64) * (.85 + .3 * n4.b), off * .75);
    layer = k - t;
    float e = max(.012, 2.5 * w), u = clamp(layer / e + .5, 0., 1.);
    steep = -.004 * step(.2, age) * 6. * u * (1. - u) / e;
  }
  alb *= 1. + rub * .22; // and hands and feet keep it clean
  alb *= 1. + grit * .5 * step(me, .5) * step(.5, ro);
  // ---- relief to light ----
  // the edges of layers catch the light like the relief does
  vec2 dr = steep * vec2(dFdx(layer), dFdy(layer)) * (1. - smoothstep(.006, .03, px));
  vec3 edge = (qx * dr.x + qy * dr.y) / max(dot(dx, qx), 1e-12) * .7;
  edge *= inversesqrt(1. + 2. * dot(edge, edge)); // a chip is never steeper than this: upright its rim is a row of black dots
  vec3 n = normalize(N - T * inversesqrt(max(dot(T, T), 1e-20)) * crease - (T * slope.x + K * slope.y) * im - edge);
  mat3 turn = mat3(modelMatrix);
  vec3 Nw = normalize(turn * n);
  ao *= 1. - .35 * gap - .45 * pit * pit;
  gWet = (1. - .75 * gap) * (IS(${KIND.leaf}.) || IS(${KIND.cloth}.) || id == ${M.thatch} ? .25 : id == ${M.laterite} || id == ${M.brick} || id == ${M.bricks} ? .5 : 1.) * (1. - smoothstep(.25, .7, under * (1. - lid.g)));
  if (uWet * gWet > .001 && Nw.y > .5) gWet *= openSky(vP, 1.2, .35);  // a table under an awning stays dry
  // ---- things that are not quite solid ----
#ifdef WET
  {
#else
  if (IS(${KIND.water}.)) {
#endif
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
    c = mix(c, veil.rgb, veil.a); // mist that lies on it, if the place has a skin that says so
    gl_FragColor = vec4(c, vX.x > .5 ? 1. : .98); // what lies still may gather over many frames
#ifndef WET
    return;
#endif
  }
#ifndef WET
  if (holes < 1. && holes <= g0) discard;
  if (IS(${KIND.sign}.)) {
    vec4 s = texture2D(tSign, vec2(vW.x, 1. - (1. - vW.y) * 2048. / float(textureSize(tSign, 0).y))); // the sheet is only as tall as its boards need: lettering.js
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
  if (IS(${KIND.lamp}.)) {
    // brightest where one looks straight at the flame behind the shade, and redder towards its rim
    float face_ = abs(dot(Nw, normalize(uCam - vP))), core = face_ * face_;
    glow = pow(vC.rgb, vec3(1.7 - .6 * core)) * mix(vec3(1., .74, .48), vec3(1.), core) * (.3 + 1.05 * core) * (vX.x > .5 ? 2.2 : 2.5 * dusk + .1) * pow(uDim, 1.5);
    // a naked flame: next to white, and at night the brightest thing after the lamps
    if (abs(vX.x - .9) < .006) glow = vec3(1., .66, .27) * (3. + 11. * max(dusk, deep * .6)) * (.45 + .55 * core);
    // paper and frosted glass: no shine, and never quite of one thickness
    ro = .95;
    f0 = .012;
    alb *= .56 + .28 * n1.g;
  }
  if (IS(${KIND.neon}.)) {
    float b = vX.y < .02 ? 1. : step(.25, fract(uTime * (.4 + vX.y) + seed + vW.x * .2));
    glow = vC.rgb * (.25 + 3.2 * dusk) * b;
  }
  if (IS(${KIND.room}.)) {
    // a dim room: darker above, a little lamplight low down when evening comes
    ao *= .25;
    glow = vec3(1., .62, .30) * vC.rgb * dusk * .5 * smoothstep(3.5, .3, vE.z) * step(fract(seed * 5.7), uLitP);
  }
  // the engine's rain squares a colour to darken it, which would make pale stone brighter than when it was dry: marble shall lose a quarter
  if (uWet * gWet > .001 && Nw.y > .7) {
    vec3 t = min(alb * (1.6 * alb + .28), alb * .74);
    alb = mix(alb, (sqrt(.0784 + 6.4 * t) - .28) / 3.2, min(uWet * gWet * 2., 1.) * smoothstep(.7, .9, Nw.y));
  }
  // ---- light ----
  // inside it is not the sky that lights things and shows in them, but walls and floors that hand its light on, warmer and dimmer
  gMap = 1;  // the lamps of the place come below, from a map of its own
  vec3 c = lit(alb, Nw, vP, clamp(ro, .05, 1.), clamp(me, 0., 1.), f0, ao * (1. - .8 * deep));
  vec3 bounce = vec3(1.10, 1., .86) * dot(uSkyCol + uGndCol, vec3(.17, .25, .08)) * (.85 + .3 * n.y);
  c += deep * ao * bounce * mix(vec3(1.), vec3(1.9, 1.08, .25), me) * mix(alb * .8, alb * (.5 + .9 * smoothstep(-.5, .8, reflect(normalize(vP - uCam), Nw).y + (n2.g - .5) * .3)), me);
  if (IS(${KIND.cloth}.)) {
    // the sun shines through
    float back = max(dot(-Nw, uSun), 0.);
    c += back > 0. ? alb * uSunCol * back * .45 * shadow(vP, -Nw) : vec3(0.);
  }
  // paper: the side turned from the sun is lit from within. Its own far wall is not in the way: the shadow is asked for half a metre towards the sun
  if (IS(${KIND.lamp}.) && uSunCol.r > 1e-4) c += vC.rgb * vC.rgb * uSunCol * (.05 + .16 * max(dot(-Nw, uSun), 0.)) * shadow(vP + uSun * .5, uSun);
  vec3 V = normalize(uCam - vP), Rv = reflect(-V, Nw);
  if (me > .5) {
    // the engine's mirror of the sky ends in a hard line at the horizon, fit for glass and chrome. On leaf beaten by hand sky and land melt
    // into each other, and clouds are no more than a brighter side
    float blur = clamp(ro * 1.6, .2, 1.), dry = 1. - clamp(uWet * gWet * 1.5, 0., 1.);
    vec3 F0 = mix(vec3(f0), alb, me), Fe = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - max(dot(V, Nw), 1e-3), 5.), up = normalize(vec3(Rv.x, max(Rv.y, .06), Rv.z));
    vec3 soft = mix(textureLod(tSky, skyUv(up), 4.5 + 3. * blur).rgb, uGndCol * .75, smoothstep(.55 * blur, -.75 * blur, Rv.y));
    soft = mix(soft, vec3(dot(soft, vec3(.3, .5, .2))) * vec3(1.06, 1., .9), .75); // the eye forgives gold no blue
    c += (soft - envMap(Rv, clamp(ro, .05, 1.))) * Fe * ao * (1. - .8 * deep) * (1. - ro * .5) * dry;
  }
  // gold sees more gold: what it mirrors from below is itself and the bright terrace, not a dark lawn
  c += me * (1. - deep) * ao * alb * alb * (uSkyCol * .30 + uSunCol * max(uSun.y, 0.) * .13) * smoothstep(.30, -.45, Rv.y);
#ifndef WIN
  // panes too small to see still flash one by one when they turn the sun into the eye
  if (IS(${KIND.mirror}.) || IS(${KIND.gold}.)) {
    float s = exp2(ceil(log2(max(px * 2.2, .022))));
    vec2 k = h22(mod(floor(vW / s), 509.)) - .5;
    vec3 M = normalize(Nw + (k.x * normalize(cross(Nw, vec3(.01, 1., .02))) + k.y * vec3(0., 1., 0.)) * (IS(${KIND.gold}.) ? .5 : 1.1));
    c += uSunCol * smoothstep(.994, .9995, dot(M, normalize(V + uSun))) * max(dot(Nw, uSun), 0.) * alb * me * 9. * shadow(vP, Nw) * (id == ${M.gilt} ? smoothstep(.01, .04, px) : 1.); // near by, smooth gold has no panes
  }
#endif
  vec3 side = turn * N;
  float burn = dusk + (1. - dusk) * deep * uHall; // deep in a hall its lamps may burn by day as well
  if (burn > .001) {
    // floodlights stand on the ground three metres off, one every seven metres, and each wall is lit by the two nearest: a strong one from
    // one side, a weak one from the other. So ledges throw darkness upwards and every relief stands out
    float hh = max(h, 0.), fall = .05 + 1.45 * exp(-hh / (uFlood.w * .27)), aloft = uAloft.y * smoothstep(0., 2., h - uAloft.x); // bright at the foot, almost dark at the parasol
    vec3 flood = uFlood.rgb * (fall + aloft * 1.3 * exp(-max(h - uAloft.x, 0.) / (uFlood.w * .6)) * vec3(.84, 1., 1.3)); // a little cooler, so that the eye goes up
    hh = mix(hh, max(h - uAloft.x, 0.) * .6, min(aloft * 4., 1.));
    vec2 o = side.xz / max(length(side.xz), .02);
    vec3 a = vec3(-o.y, 0., o.x), L1 = normalize(vec3(o.x, 0., o.y) * 2.2 + a * 3. - vec3(0., hh * .7 + 1.2, 0.)), L2 = normalize(vec3(o.x, 0., o.y) * 2.6 - a * 3.2 - vec3(0., hh * .7 + .6, 0.));
    float beam = mix(.22 + .78 * (.5 + .5 * cos(vL.x * .9 + 1.) * cos(vL.z * .9 + .4)), .75, smoothstep(1., 13., hh)) * (.62 + .38 * dot(o, vec2(-.55, .83))), e = mix(70., 5., clamp(ro * 1.3, 0., 1.));
    vec3 aside = normalize(cross(Nw, vec3(.01, 1., .02))), Ra = normalize(Rv + (aside * foil.x + cross(aside, Nw) * foil.y) * .8 * me); // gold leaf, askew
    vec2 nl = max(vec2(dot(Nw, L1), dot(Nw, L2)), 0.), rl = max(vec2(dot(Ra, L1), dot(Ra, L2)), 0.);
    vec3 dif = alb * (1. - me * .82) * (nl.x * 1.05 + nl.y * .16 + .03 + .12 * max(Nw.y, 0.)), // what the air and the walls scatter falls on steps from above
         spe = mix(vec3(f0), alb, me) * (dot(pow(rl, vec2(e)), vec2(.016, .006)) * (e + 8.) + dot(pow(rl, vec2(4.)), vec2(.42, .14)) * me);
    c += (dif + spe) * flood * uDim * 1.35 * dusk * vX.z * beam * mix(1., uAloft.z, deep) * mix(1., ao, .7);
    // the lamps of the place, each a pool of light on what lies round it
    vec3 np = home * Nw;
    vec4 pool = textureLod(tPool, (spot.xz + np.xz * .6 - uPool.xy) * uPool.zw, 0.);
    float y = spot.y - pool.a, reach = exp(-max(y - 1., 0.) * .45) * exp(-max(-y - 5., 0.) * .16);
    // they hang where the map grows brighter, a little over head height: that gives them a side, and things a shaded one
    vec2 map = (spot.xz - uPool.xy) * uPool.zw;
    const vec3 LUM = vec3(.3, .5, .2);
    float p0 = dot(textureLod(tPool, map, 0.).rgb, LUM);
    vec2 g = vec2(dot(textureLod(tPool, map + vec2(1.2 * uPool.z, 0.), 0.).rgb, LUM), dot(textureLod(tPool, map + vec2(0., 1.2 * uPool.w), 0.).rgb, LUM)) - p0;
    vec3 L = normalize(vec3(g.x, .55 * length(g) + .10 * p0 + 1e-4, g.y)), Lw = L * home;  // the other way about: it only turns
    float most = dot(pool.rgb, LUM);
    // the eye gets used to a bright room, and to part of its colour; js/th/lamplight.js does the same for people
    vec3 lampy = mix(pool.rgb, vec3(most), .32) / (1. + most * 1.7) * 1.35 * burn * reach * uDim;
    float le = mix(60., 5., clamp(ro * 1.3, 0., 1.)), gl = max(dot(Rv, Lw), 0.);
    // bare gold gives a lamp back as many small glints, one leaf here and one there as the eye moves, and is dark between them
    vec3 across = normalize(cross(Nw, vec3(.01, 1., .02)));
    vec3 Rg = normalize(Rv + (across * foil.x + cross(across, Nw) * foil.y) * .75);
    float bare = step(1e-5, dot(foil, foil)) * me, hit = max(dot(Rg, Lw), 0.);
    lampy *= 1. - .42 * bare;
    c += lampy * alb * bare * (pow(hit, 9.) * 1.2 + pow(hit, 60.) * 3. + pow(clamp(Rg.y * .75 + .25, 0., 1.), 4.) * 1.9) * ao; // the last: all those overhead
    // old bronze is dark, but hands and cloths have rubbed its edges: brow, shoulder and knee keep a warm line
    float edge = id == ${M.bronze} ? pow(1. - max(dot(Nw, V), 0.), 2.2) * (.45 + .55 * abs(Nw.y)) : 0.;
    c += lampy * (mix(alb, vec3(.62, .40, .17), .45) * edge * 1.5 + (id == ${M.bronze} ? alb * .30 * (.4 + .6 * max(dot(np, L), 0.)) : vec3(0.))) * ao;
    c += lampy * (alb * (1. - me * .8) * (.30 + .95 * max(dot(np, L), 0.)) * mix(1., ao, .7) + mix(vec3(f0), alb, me) * (pow(gl, le) * (le + 8.) * .05 + me * (.14 - .07 * leafy + (1.5 + 1.1 * leafy) * pow(gl, 3. + 2. * leafy))) * ao);
  }
  gl_FragColor = vec4(c + glow, 1.);
#endif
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
const zero = () => {
  const t = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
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
/** for the bench of tools/dev/kit: the sources as they are, and the table and reliefs shared by all places */
export const sources = () => ({ VS, FS, common });
// ---- a skin that the card refuses ----
// Such a shader draws nothing at all, and the whole place would be gone. Then the place goes back to the kit's plain look, from the next picture on
const looks = new Map(), // the materials of a place -> its name
  refused = new Set(); // shaders with a skin that did not compile
let heard = null; // the renderer that tells us
function listen() {
  const r = E.renderer;
  if (!r?.debug || heard === r) return;
  heard = r;
  const was = r.debug.onShaderError;
  r.debug.onShaderError = (gl, program, vs, fs) => {
    const log = [vs, fs].map((o) => gl.getShaderInfoLog(o)).join('\n'),
      why = (/ERROR:.*/.exec(log) || [gl.getProgramInfoLog(program) || 'unknown'])[0].trim(),
      uses = (m) => [...(r.properties.get(m).programs?.values() || [])].some((p) => p.program === program);
    const text = [...looks.keys()].flatMap((have) => [...have.values()]).find((m) => m.whole && m.whole !== FS && uses(m))?.whole; // prettier-ignore
    if (!text) return was ? was(gl, program, vs, fs) : console.error('a shader does not compile:', why, '\n' + gl.getShaderSource(fs)?.slice(0, 300)); // prettier-ignore
    refused.add(text);
    const names = new Set();
    for (const [have, name] of looks)
      for (const m of have.values())
        if (m.whole === text) {
          m.whole = FS;
          m.fragmentShader = only(FS, m.sort);
          m.needsUpdate = true;
          names.add(name);
        }
    console.error(`place ${[...names].join(', ')}: its skin does not compile, so it is shown without: ${why}`);
  };
}
/** The uniforms of one place, and its materials: mat(shade, lone); name: of the place, for messages */
export function materials(name = '') {
  listen();
  const { tMat, tRelief } = common();
  blank ??= { sign: white(), pool: black(), head: zero() };
  const u = {
    tMat,
    tRelief,
    uShow: v(new Float32Array(CHUNKS)),
    tHead: v(blank.head),
    tList: v(blank.head),
    tCopy: v(blank.head),
    uEyeL: v(new THREE.Vector3(0, 1e6, 0)),
    uFlood: v(new THREE.Vector4(1.0, 0.72, 0.4, 14)),
    uHall: v(0),
    uAloft: v(new THREE.Vector3(0, 0, 0.08)),
    tSign: v(blank.sign),
    tPool: v(blank.pool),
    tCap: v(blank.pool),
    uCap: v(new THREE.Vector4(0, 0, 0, 0)),
    uPool: v(new THREE.Vector4(0, 0, 0, 0)),
    uDim: v(1),
    uHome: v(new THREE.Matrix4().multiplyScalar(0)),
    ...mirror,
    uDay: sky.uSun, // where the sun really is: uSun is the moon after dark. For the looks of single places, which declare it themselves
  };
  let skin = null;
  const dressed = () => {
      const text = skin ? skinned(skin) : FS;
      return refused.has(text) ? FS : text;
    },
    have = new Map(),
    // sort: for which of the materials, see apart.js; shade: throws shadows; lone: for a mesh by itself, with uniforms of its own (key says which), else for the pages of pool.js
    get = (shade, lone = false, own = {}, key = '', sort = 0) => {
      const k = [shade, lone, key, sort].join();
      if (!have.has(k)) {
        const whole = shade ? '' : dressed(),
          m = E.mat(VS, shade ? SHADOW : only(whole, sort), { ...u, ...own, ...(!shade && skin?.u) }, { side: 2 });
        m.defines = shade ? { SHADE: 1 } : sort === WATER ? { WET: 1 } : {};
        Object.assign(m, { whole, sort });
        have.set(k, m);
      }
      return have.get(k);
    };
  looks.set(have, name);
  return {
    u,
    mat: get,
    /** see Place.skin() */
    skin({ glsl = '', main = '', after = '', uniforms = {} }) {
      skin = { glsl, main, after, u: typeof uniforms === 'function' ? uniforms({ karst }) : uniforms };
    },
    dispose() {
      looks.delete(have);
      parting();
      for (const m of have.values()) m.dispose();
      for (const [k, d] of [['tSign', 'sign'], ['tPool', 'pool'], ['tCap', 'pool'], ['tHead', 'head'], ['tList', 'head'], ['tCopy', 'head']]) if (u[k].value !== blank[d]) u[k].value.dispose(); // prettier-ignore
    },
  };
}
