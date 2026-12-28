// Draws the crowd's painted figures (model.js): one draw for each figure and level of detail, the corners moved by the card. Who is far off
// takes a row of the baked table; whoever is awake (mind.js) has bones of their own, posed this very frame, and goes over from the one into
// the other. Close by they are lit and get their eyes as the player does (js/play/hero/shade-whole.js).
//
//   const D = new Drawn();   D.has(a, i): is this one of the crowd (24 numbers from a[i]) to be drawn here? Loads what is needed for it
//   D.begin(eye); D.crowd(a, i, spot, d) for the crowd, D.person(p, t) for those awake; D.end()
import * as THREE from 'three';
import * as E from '../../engine.js';
import { patient } from '../../data.js';
import { calm, later, given } from '../../hooks.js';
import { ashore, moving } from '../../traffic/moving.js';
import * as H from '../humans/index.js';
import { COMMON } from '../humans/shade.js';
import { light, tones, DRESS_GLSL, UNPACK_GLSL } from '../humans/looks.js';
import { KEY, KEY_GLSL } from '../../play/hero/key.js';
import { LAMPS } from '../../play/hero/shade.js';
import { ALIVE, MUD, PAINTED, SAYS } from '../../play/hero/shade-whole.js';
import { painting } from '../../play/hero/draw.js';
import { chinned, elbows, smoothed, wrists } from '../../play/hero/mend.js';
import { BONE } from '../../play/hero/rig.js';
import { LAMP_GLSL, U as STALL } from './lamps.js';
import { Bones, CLIPS, MODELS, Table, calmed, colours, barefoot, doing, extras, frontOf, modelOf, shape } from './model.js';
import { along } from './things.js';
import { Extras, HEADS, PRESS } from './extras.js';

const { abs, floor, max, min, sin, hypot, PI } = Math,
  W = 24, // numbers a person of the crowd
  SIDE = 22, // numbers a person drawn
  // a phone has little memory: fewer places, no fine file and pictures of 512 dots (see also THRIFT)
  few = (
    (once) => () =>
      (once ??= E.Q.near < 2000)
  )(), // asked once: later the page lowers this on a slow computer too, and nobody may change figure in mid-street
  live = () => (few() ? 20 : 40), // rows for those awake, a figure
  most = (l) => (few() ? [0, 40, 130, 320] : [8, 64, 300, 700])[l], // of one figure and level
  THRIFT = { blossom: 'shirt', office: 'shirt', athlete: 'blouse' }, // on a phone these stand for those
  DOUBLES = ['shirt', 'blouse'], // the man and the woman who stand for all from the third level on
  WANT = [5, 40, 170, 700], // in all; more: the radius of that level shrinks
  SEWN = 32500, // of these at most for the sewn ones: the `budget` of close.js, once it is there
  NEAR_BY = 45000, // triangles on a phone for all within FAR[1] together, with the sewn bodies of close.js
  FAR = [7, 24, 90, 330],
  HATS = 46, // as far as hats and bags are worn; beyond, the hair has the colour of the hat
  SOFT = 0.1, // over the last tenth of a level two are drawn, each with the dots the other lacks
  TALL = 1.72;

// what a face does, in one number: lids, mouth, smile, brows, thirty-two steps each, and whether the left eye winks
const TOLD = `
vec4 told(float c) { return vec4(mod(c, 32.) / 31., mod(floor(c / 32.), 32.) / 31., mod(floor(c / 1024.), 32.) / 15. - 1., mod(floor(c / 32768.), 32.) / 15. - 1.); }
float lids(float c, float side) { return max(told(c).x, step(1048576., c) * step(0., side)); }
`,
  step32 = (x) => floor(min(1, max(0, x)) * 31 + 0.5),
  sided = (x) => floor(min(1, max(-1, x)) * 15 + 15.5);
export const tell = (shut = 0, open = 0, smile = 0, brows = 0, wink = 0) =>
  (wink > 0.5 ? 1048576 : 0) + step32(shut) + 32 * step32(open) + 1024 * sided(smile) + 32768 * sided(brows);
const MOVE = (SHARES, FOOT = '') => `
attribute vec4 aB, aS, iA, iB, iC, iE, iF; attribute vec2 iD; ${FOOT}
uniform highp sampler2D tMoves, tLive; uniform vec3 uAway, uCam; uniform vec2 uHeadAt, uBand; uniform float uFlare;
flat varying vec4 vHair, vSkin, vTop, vLegs, vEye; flat varying vec4 vTrim; varying vec3 vB, vP, vE, vN; varying vec2 vUv; varying float vD; flat varying float vBare; flat varying float vRides;
${UNPACK_GLSL}
${PRESS}
${FOOT && SAYS + TOLD}
void bones(float at, float much, inout vec4 x, inout vec4 y, inout vec4 z) {
  bool live = at < 0.;
  int r = live ? int(.5 - at) - 1 : int(at); float f = live ? 0. : fract(at);
  for (int i = 0; i < ${SHARES}; i++) {
    float s = aS[i] * much; if (s <= 0.) continue;
    int k = int(aB[i] + .5) * 3;
    if (live) { x += s * texelFetch(tLive, ivec2(k, r), 0); y += s * texelFetch(tLive, ivec2(k + 1, r), 0); z += s * texelFetch(tLive, ivec2(k + 2, r), 0); }
    else {
      x += s * mix(texelFetch(tMoves, ivec2(k, r), 0), texelFetch(tMoves, ivec2(k, r + 1), 0), f);
      y += s * mix(texelFetch(tMoves, ivec2(k + 1, r), 0), texelFetch(tMoves, ivec2(k + 1, r + 1), 0), f);
      z += s * mix(texelFetch(tMoves, ivec2(k + 2, r), 0), texelFetch(tMoves, ivec2(k + 2, r + 1), 0), f);
    }
  }
}
// nobody is quite like the next: stout or thin round the middle, a wide or a narrow face, more or less jaw
vec3 shaped(vec3 p) {
  float head = smoothstep(uHeadAt.x - .03, uHeadAt.x + .02, p.y), y = p.y - uHeadAt.x;
  p.x *= 1. + head * (.055 * iF.y + .07 * iF.z * (1. - smoothstep(.0, .11, y)));
  p.y -= head * y * .035 * iF.y;
  float trunk = smoothstep(.78, .98, p.y) * (1. - smoothstep(1.16, 1.36, p.y)) * (1. - smoothstep(.22, .32, abs(p.x)));
  p.x *= 1. + .10 * iF.x * trunk;
  p.z += (p.z + .02) * trunk * (iF.x > 0. ? .30 : .10) * iF.x;
  return p;
}
// wide trousers fall in round the leg of whoever squats or kneels: stiff as they stand they would be boxes
vec3 gathered(vec3 p, float fold) {
  float x = sign(p.x) * (.13 + (.55 - p.y) * .1), k = smoothstep(.11, .19, p.y) * (1. - smoothstep(.5, .8, p.y)) * (1. - smoothstep(.29, .32, abs(p.x)));
  p.xz = mix(p.xz, vec2(x, 0.), uFlare * fold * k);
  return p;
}
void folk(vec3 n, vec3 t) {
  vec4 x = vec4(0.), y = x, z = x;
  float all = ${SHARES > 3 ? '1.' : 'max(aS.x + aS.y, .01)'};
  if (iB.z < 1.) bones(iB.x, (1. - iB.z) / all, x, y, z);
  if (iB.z > 0.) bones(iB.y, iB.z / all, x, y, z);
  float c = cos(iA.w), s = sin(iA.w);
  mat3 T = mat3(c, 0., -s, 0., 1., 0., s, 0., c), B = mat3(x.xyz, y.xyz, z.xyz);
  vec3 face = ${FOOT ? 'says(position, told(iE.z).yzw)' : 'position'};
  vec4 p = vec4(shaped(mod(iF.w, 64.) > 31.5 ? pressed(face, uBand) : face), 1.); // hair under a hat lies flat
  if (iF.w > 127.5) p.xyz = gathered(p.xyz, floor(iF.w / 128.) / 15.);
  vE = T * vec3(dot(x, p), dot(y, p), dot(z, p)) * abs(iB.w) + iA.xyz + uAway;
  vP = vE + uCam;
  vN = T * (n * B);
  vB = position; vUv = uv; vD = iD.x; vEye = iE;
  vHair = unpacked(iC.x); vSkin = unpacked(iC.y); vTop = unpacked(iC.z); vLegs = unpacked(iC.w);
  vTrim = vec4(unpacked(iD.y).rgb, mod(iF.w, 32.));
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vE, 1.);
  ${SHARES > 3 ? 'vT = vec4(T * (t * B), aT.w);' : ''}
  vBare = step(63.5, mod(iF.w, 128.)); vRides = step(iB.w, 0.);
  ${FOOT && 'if (aFoot * (vBare - .5) < 0.) gl_Position = vec4(0., 0., -9., 1.); // either the shoes or the feet'}
}`;
const VARY = `flat varying float vBare; flat varying float vRides; flat varying vec4 vHair, vSkin, vTop, vLegs, vEye; flat varying vec4 vTrim; varying vec2 vUv; varying float vD;
#define uHair vHair
#define uSkin vSkin
#define uTop topped()
#define uLegs vLegs
`,
  // stripes round the body and the sleeves, checks, small flowers: as the wardrobe has them
  CLOTH = `
vec4 topped() {
  float kind = mod(vTrim.w, 8.);
  if (kind < .5) return vTop;
  float arm = step(.2, abs(vB.x)), a = mix(vB.y, abs(vB.x), arm), b = mix(atan(vB.x, vB.z + .01) * .13, vB.z, arm), on;
  if (kind < 1.5) { float e = fwidth(a) * 28. + .02; on = smoothstep(.5 - e, .5 + e, abs(fract(a * 28.) - .5) * 2.); on = mix(on, .5, clamp(e * 1.6 - .5, 0., 1.)); }
  else if (kind < 2.5) { vec2 q = abs(fract(vec2(a, b) * 24.) - .5) * 2.; float e = max(fwidth(a), fwidth(b)) * 24.; on = .5 * dot(mix(step(.55, q), vec2(.45), clamp(e * 1.5 - .4, 0., 1.)), vec2(1.)); }
  else { vec2 q = vec2(a, b) * 21., i = floor(q); float h = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453), e = max(fwidth(a), fwidth(b)) * 21.; vec2 d = fract(q) - .5 - (vec2(h, fract(h * 57.)) - .5) * .4;
    on = mix(1. - smoothstep(.16, .24 + e, length(d) * (1. + .25 * sin(atan(d.y, d.x) * 5.))), .15, clamp(e * 1.4 - .4, 0., 1.)); }
  return vec4(mix(vTop.rgb, vTrim.rgb, on * .85), vTop.a);
}
`,
  drop = (src, names) =>
    src.replace(/uniform\s+(\w+)\s+([^;]+);/g, (all, type, list) => {
      const own = list.split(',').map((q) => q.trim()),
        left = own.filter((q) => !names.includes(q));
      return left.length === own.length ? all : left.length ? `uniform ${type} ${left.join(', ')};` : '';
    });
const VS = (l) =>
  l
    ? `attribute vec4 aN; ${l > 2 ? 'attribute vec3 aC, aM; varying vec3 vK, vM;' : ''}\n${MOVE(l > 1 ? 2 : 4, l < 2 ? 'attribute float aFoot;' : '').replace('vT = vec4(T * (t * B), aT.w);', '')}
void main() { folk(aN.xyz, vec3(0.)); ${l > 2 ? 'vK = aC; vM = aM;' : ''} }`
    : `attribute vec4 aN, aT; varying vec4 vT;\n${MOVE(4, 'attribute float aFoot;')}\nvoid main() { folk(aN.xyz, aT.xyz); }`;
// what one level leaves out the other draws; other dots in every picture, so that the antialiasing makes a soft change of it
const FADE = `
bool away(float much) { return much != 1. && (much > 0. ? ign() >= much : ign() < -much); }`;
// the grey of a collar counts as hair on some: below the head nothing does
const MASK = `
uniform float uMend; // 1: the old lady, 2: the older man, whose hair is short: what counts as hair below the neck is his shirt
vec3 masked(vec2 uv) {
  vec3 m = texture2D(tMask, uv).rgb;
  if (vB.y < uHeadAt.y) { if (uMend > 1.5 && vB.y > .8) m.b = max(m.b, m.r * (1. - m.g)), m.r = 0.; else m.r = min(m.r, m.b); }
  return m;
}
// what is worn under an open shirt is painted white: it takes a colour, and with that of the shirt the two become one
vec3 under(vec3 a, vec3 m) {
  if (uMend > .5 && uMend < 1.5) {
    // the mask of this one has holes along the seams of the trousers and the edge of the cardigan, where the paint of before looked through
    float legs = smoothstep(.13, .15, vB.y) * (1. - smoothstep(.84, .86, vB.y)) * (1. - smoothstep(.28, .3, abs(vB.x))),
      hole = smoothstep(.9, .92, vB.y) * (1. - smoothstep(1.38, 1.4, vB.y)) * (1. - smoothstep(.3, .6, max(m.r, max(m.g, m.b)))) * smoothstep(2.2, 3., a.r / max(a.b, .004));
    a = mix(a, uLegs.rgb * .8, legs * (1. - smoothstep(.4, .8, min(m.r, m.b))) * uLegs.a);
    a = mix(a, topped().rgb * .8, hole * topped().a);
  }
  if (vTrim.w < 7.5) return a;
  float in_ = smoothstep(.9, .915, vB.y) * (1. - smoothstep(1.44, 1.46, vB.y)) * (1. - smoothstep(.19, .21, abs(vB.x))) * (1. - smoothstep(.05, .3, max(m.r, max(m.g, m.b))));
  in_ *= smoothstep(.12, .3, a.b) * (1. - smoothstep(1.25, 1.6, a.r / max(a.b, .01)));
  return mix(a, a * (vTrim.w < 15.5 ? topped().rgb : vTrim.rgb) * 1.15, in_);
}
`;
const NEAR = `${COMMON}
${VARY.replace('varying vec2 vUv;', 'varying vec2 vUv; varying vec3 vP, vE, vN; varying vec4 vT;')}
${TOLD}
#define uLook vec3(vEye.xy, lids(vEye.z, side))
#define uSay told(vEye.z).yzw
#define uSoaked mod(vEye.w, 2.)
#define uMud (floor(vEye.w * .5) * .1)
vec4 topped();
uniform vec2 uHeadAt; varying vec3 vB; uniform sampler2D tMask;
${MASK}
${drop(PAINTED, ['uHair', 'uSkin', 'uTop', 'uLegs', 'uLook', 'uSay', 'uSoaked', 'uMud', 'tMask'])
  .replace('varying vec2 vSuit;', 'const vec2 vSuit = vec2(-9., 0.);')
  .replace('varying vec3 vB;', '')
  .replaceAll('texture2D(tMask, uv).rgb', 'masked(uv)')
  // a collar is of the cloth, whatever colour that has here
  .replaceAll('uCollar.rgb', 'dressed(uCollar.rgb, vec3(0., 0., 1.), uHair, uSkin, uTop, uLegs)')
  .replace(/(vec3 alb = dressed\([^;]*;)/, '$1 alb = under(alb, masked(uv));')}
${CLOTH}${LAMP_GLSL}${FADE}
void main() {
  if (away(vD)) discard;
  vec3 N = normalize(gl_FrontFacing ? vN : -vN);
  vec3 c = styledLight(vP, vE, N, vT, vUv, 1.), s = texture2D(tColour, vUv).rgb;
  c += dressed(s * s, masked(vUv), uHair, uSkin, uTop, uLegs) * stall(vP, N);
  gl_FragColor = vec4(c, 1.);
}`;
// the same light without relief, so that nothing changes when the one takes over from the other. The first of these is the finest there is on a
// phone, and in a scene its face fills the picture: it has living eyes and a mouth too, as far off as one sees them
const REST = (l) => `${COMMON} ${LAMPS} ${KEY_GLSL}
${VARY} vec4 topped();
 varying vec3 vP, vE, vN, vB; ${l > 2 ? 'varying vec3 vK, vM;' : ''}
uniform sampler2D tColour, tMask; uniform vec2 uHeadAt;
${MASK}
${DRESS_GLSL}${CLOTH}${LAMP_GLSL}${FADE}
${
  l > 1
    ? ''
    : `${TOLD}
#define uLook vec3(vEye.xy, lids(vEye.z, side))
${ALIVE}`
}
void main() {
  if (away(vD)) discard;${l > 1 ? '' : '\n  float px = fwidth(vB.y);'}
  vec3 s = ${l > 2 ? 'vK' : 'texture2D(tColour, vUv).rgb'}, V = -normalize(vE), N = normalize(${l > 1 ? 'vN' : 'gl_FrontFacing ? vN : -vN'}), m = ${l > 2 ? 'vM' : 'masked(vUv)'};
  vec3 alb = dressed(s * s * (s * .305306 + .682171) + s * .012523, m, uHair, uSkin, uTop, uLegs);
  alb = under(alb, m);
  ${l > 1 ? '' : 'if (vB.y > uHeadAt.x && vB.z > .03 && px < .004) alb = mix(alive(alb, dressed(uLid, vec3(0., 1., 0.), uHair, uSkin, uTop, uLegs), told(vEye.z).y, px), alb, smoothstep(.002, .004, px));'}
  ${l > 1 ? 'if (vBare > .5 && vB.y < .085) alb = vSkin.rgb;' : ''}
  alb *= mix(1., mix(.55, .86, m.g), mod(vEye.w, 2.));
#define uMud (floor(vEye.w * .5) * .1)
  if (uMud > .01 && vB.y < uHeadAt.y) {
${MUD}  }
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, N) * cloudSh(vP.xz) : 0.;
  gVis = 0.; gWet = 0.; gLoc = .16; gGlow = .25;
  vec3 c = lit(alb, N, vP, .85, 0., .02, 1.) + lamplight(alb, N, V, vP, .85, .028, 1., .3, .6), wrap = vec3(.22, .13, .10);
  c += alb * uSunCol * clamp((dot(N, uSun) + wrap) / (1. + wrap), 0., 1.) * sh + key(alb, N, V) + alb * stall(vP, N);
  gl_FragColor = vec4(c, 1.);
}`;

const V3 = THREE.Vector3,
  V4 = THREE.Vector4,
  v = (value) => ({ value }),
  FLAT = (() => {
    const t = new THREE.DataTexture(new Uint8Array([128, 128, 20, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  })();
const uAway = v(new V3());
/** the numbers of a face: see FIGURES in js/play/hero/figures.js; without them the painted eyes stay */
function face(m) {
  const O = [0, 0, 0, 0],
    e = m.eyes ?? [0, 9, 1, 1, 0, -1],
    i = m.iris ?? { open: [0, 0, 1, 0], rim: O, at: [0, 0, 1], tone: 0, ball: 0 },
    q = m.face ?? {},
    lid = light(m.lid ?? 0xe0a080),
    four = (a, w) => v(new V4(...(a ?? O).slice(0, w === undefined ? 4 : 3), ...(w === undefined ? [] : [w])));
  return {
    uEyes: v(new V4(e[0], e[1], m.brows ?? 0.02, 0)), uLid: v(new V3(...lid)), uShoe: v(new V3(...(m.shoe ?? [0, 0]), 0)), uSocks: four(O),
    uOpen: four(i.open), uRim: four(i.rim, e[5]), uIris: four(i.at, 0), uTone: v(new V3(...light(i.tone))),
    uFore: v(new V3(...(q.fore ? light(q.fore) : lid))), uFleck: four(q.fleck), uBrow: four(q.brow, q.fleck ? 1 : 0),
    uMouth: four(q.mouth), uChin: four(q.chin, q.bare ? 1 : 0), uCollar: four(q.collar ? light(q.collar) : O, q.collar && !q.lapel ? 1 : 0),
    uLapel: four(q.lapel), uSpeck: four(q.speck), uRuff: four(O), uSuit: four(O), uRash: v(new V3()), uShorts: v(new V3()),
  }; // prettier-ignore
}
/** a picture for a figure; `come`: when it is there. Drawn before that it would be black */
const sheet = (name) => {
  const t = new THREE.Texture();
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.come = patient(() => new THREE.ImageLoader().loadAsync(H.HERE + name + '.webp')).then((image) => {
    t.image = image;
    t.needsUpdate = true;
    // once the card has it the picture itself may go; its size is all that is left
    t.onUpdate = () => {
      t.onUpdate = null;
      t.image = { width: t.image.width, height: t.image.height };
    };
  });
  return t;
};
// what only the card reads goes from the page as soon as the card has it
function gone() {
  this.array = null;
}
/** the corners a level uses, and no others: [list, index] */
function compact(list, index) {
  const own = new Map(),
    out = new Uint16Array(index.length);
  index.forEach((i, k) => {
    if (!own.has(i)) own.set(i, own.size);
    out[k] = own.get(i);
  });
  const less = {};
  for (const [k, [a, size, ...rest]] of Object.entries(list)) {
    const b = new a.constructor(own.size * size);
    for (const [i, j] of own) for (let e = 0; e < size; e++) b[j * size + e] = a[i * size + e];
    less[k] = [b, size, ...rest];
  }
  return [less, out];
}
const halves = (data, w, h) => {
  const a = new Uint16Array(data.length);
  for (let i = 0; i < a.length; i++) a[i] = THREE.DataUtils.toHalfFloat(data[i]);
  return new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
};
const floats = (data, w, h) => {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
};

/** shoes and feet both, each with corners of their own, told apart by aFoot: -1 a shoe, 1 a foot, 0 everything else */
function unshod(h, list, index) {
  const feet = h.get('foot'),
    shoe = h.shoe?.[0] ?? 0,
    n = list.position[0].length / 3;
  if (!feet || !shoe) return { index, list: { ...list, aFoot: [new Float32Array(n), 1] } };
  const legs = index.length - shoe,
    out = new Uint32Array(index.length + feet.length),
    from = []; // the corner each new one is a copy of
  out.set(index.subarray(0, legs));
  let o = legs,
    split = 0;
  for (const part of [index.subarray(legs), feet]) {
    const own = new Map();
    for (const i of part) {
      if (!own.has(i)) own.set(i, n + from.push(i) - 1);
      out[o++] = own.get(i);
    }
    split ||= from.length;
  }
  const more = {};
  for (const [k, [a, size, ...rest]] of Object.entries(list)) {
    const b = new a.constructor((n + from.length) * size);
    b.set(a);
    from.forEach((i, j) => {
      for (let e = 0; e < size; e++) b[(n + j) * size + e] = a[i * size + e];
    });
    more[k] = [b, size, ...rest];
  }
  more.aFoot = [Float32Array.from({ length: n + from.length }, (_, i) => (i < n ? 0 : i < n + split ? -1 : 1)), 1];
  return { index: out, list: more };
}

class Figure {
  constructor(m, index) {
    this.m = m;
    this.index = index;
    this.levels = [];
    this.live = 0;
    this.ready = false;
    this.fine = false; // the finest file: only when somebody comes near
  }
  async load() {
    // not through H.file(): that keeps the whole file for good
    const h = await patient(() => bodyOf(this.m.file + '-far')),
      B = (this.bones = new Bones(h)),
      T = (this.table = new Table(B, this.m.fem));
    await new Promise((done, fail) => {
      let n = CLIPS.length;
      for (const c of CLIPS)
        later(() => {
          try {
            T.fill(c);
          } catch (e) {
            return fail(e);
          }
          if (!--n) done();
        });
    });
    this.rows = new Float32Array(T.width * 4 * live());
    this.uni = {
      ...KEY, ...STALL, uAway, tMoves: v(given(halves(T.data, T.width, T.height))), tLive: v(floats(this.rows, T.width, live())),
      uHeadAt: v(new THREE.Vector2(B.bind[h.bones.indexOf('head')][1], this.m.nape ?? 0)),
    }; // prettier-ignore
    this.uni.uFlare = v({ blouse: 0.6, granny: 0.45 }[this.m.name] ?? 0);
    this.uni.uMend = v({ granny: 1, uncle: 2 }[this.m.name] ?? 0);
    this.uni.uBand = v(new THREE.Vector2(...HEADS[this.m.name]));
    // of the table the page keeps what hats and bags follow: twelve numbers of the head and twelve of the chest
    this.hangs = [h.bones.indexOf('head') * 12, h.bones.indexOf('chest') * 12];
    this.follows = new Float32Array(T.height * 24);
    for (let r = 0; r < T.height; r++)
      this.hangs.forEach((o, k) =>
        this.follows.set(T.data.subarray(r * T.width * 4 + o, r * T.width * 4 + o + 12), r * 24 + k * 12),
      );
    T.data = null;
    const c = H.corners(h),
      A = this.corners(h, c).list,
      come = [];
    h.levels.forEach(([[, start, count]], l) => {
      if (l && !DOUBLES.includes(this.m.name)) return;
      const end = ['-512', '-256'][l],
        uv = { uv: [c.uv, 2] },
        q = l ? null : unshod(h, { ...A, ...uv }, c.index),
        [list, index] = q
          ? [q.list, q.index]
          : compact(
              l < 2 ? { ...A, ...uv } : { ...A, ...uv, aC: [c.colour, 3, true], aM: [h.get('mask'), 3, true] },
              h.get('index' + l).subarray(start, start + count),
            ),
        g = this.shell(list, index);
      count = index.length;
      const own = end ? { tColour: v(sheet(this.m.file + end)), tMask: v(sheet(this.m.file + (l ? '-m-256' : '-m-512'))) } : {};
      for (const t of Object.values(own)) come.push(t.value.come);
      this.mesh(l + 1, g, { ...this.uni, ...this.tones(h), ...(l ? {} : face(this.m)), ...own }, count);
    });
    HUNG.extras.fit(this.m, this.index, c, B, h.bones);
    await Promise.all(come); // until then the simple figures stand in
    this.ready = true;
  }
  tones(h) {
    return { uTones: v(tones(h).map((t) => new V3(...t))) };
  }
  /** corners told in a body of 1.72 m; whole: mended as the player's are (body() in js/play/hero/figures.js), with all that the first level needs */
  corners(h, c, whole = false) {
    const k = h.tall / TALL,
      slot = h.bones.map((n) => BONE[n]),
      { face, wrist, iris } = this.m,
      shoes = c.index.length - (h.shoe?.[0] ?? 0), // they stay the last of the triangles, unshod() counts on it
      A = { pos: c.position.map((q) => q / k), index: c.index, bind: [], bones: c.bones.map((b) => slot[b]), shares: c.shares.slice(), uv: c.uv, whole: { normal: c.normal.slice(), tangent: c.tangent } }; // prettier-ignore
    calmed(A.pos, this.m);
    if (whole && iris && !this.m.raw) {
      A.index = c.index.slice(0, shoes);
      slot.forEach((s, i) => (A.bind[s] = this.bones.bind[i]));
      if (wrist) elbows(A);
      wrists(A, wrist);
      if (face?.chin) chinned(A, face.chin[0] - 0.011);
      if (face?.jaw) smoothed(A.pos, A.whole.normal, A.index);
      const index = new Uint32Array(A.index.length + c.index.length - shoes);
      index.set(A.index);
      index.set(c.index.subarray(shoes), A.index.length);
      A.index = index;
    }
    const list = { position: [A.pos, 3], aN: [A.whole.normal, 4], aB: [A.bones.map((s) => max(0, slot.indexOf(s))), 4], aS: [A.shares, 4, true] }; // prettier-ignore
    if (whole) Object.assign(list, { uv: [A.uv, 2], aT: [A.whole.tangent, 4] });
    return { list, index: A.index };
  }
  shell(list, index) {
    const g = new THREE.InstancedBufferGeometry();
    g.boundingSphere = new THREE.Sphere(new V3(), 1e4); // three.js would ask corners for it that have gone
    for (const k in list) g.setAttribute(k, new THREE.BufferAttribute(...list[k]));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    for (const a of [g.index, ...Object.values(g.attributes)]) ((a.bytes = a.array.byteLength), (a.onUploadCallback = gone));
    return g;
  }
  mesh(l, g, uni, count) {
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(most(l) * SIDE), SIDE).setUsage(THREE.DynamicDrawUsage),
      put = (n, size, at) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, size, at));
    ['iA', 'iB', 'iC', 'iE', 'iF'].forEach((n, i) => put(n, 4, i * 4));
    put('iD', 2, 20);
    g.instanceCount = 0;
    const o = new THREE.Mesh(g, along(moving(E.mat(VS(l), l ? REST(l) : NEAR, uni, { side: THREE.DoubleSide }))));
    Object.assign(o, { name: `folk ${this.m.name} ${l}`, frustumCulled: false, matrixAutoUpdate: false, visible: false });
    E.scene.add(ashore(o));
    this.levels[l] = { o, g, b, n: 0, tris: count / 3 };
  }
  /** the finest file did not come: asked for again after a while */
  later() {
    console.warn('folk: not all of', this.m.name, 'has come');
    setTimeout(() => (this.fine = false), 10000);
  }
  async near(anyhow = false) {
    if (this.fine || (few() && !anyhow)) return;
    this.fine = 'asked';
    const h = await bodyOf(this.m.file),
      c = H.corners(h),
      at = (q) => painting(H.HERE + this.m.file + q + '.webp');
    await Promise.all([at('').ready, at('-m').ready]);
    later(() => {
      const whole = this.corners(h, c, true),
        q = unshod(h, whole.list, whole.index),
        g = this.shell(q.list, q.index),
        relief = v(FLAT);
      at('-n').ready.then(() => (relief.value = at('-n')));
      this.mesh(0, g, { ...this.uni, ...this.tones(h), ...face(this.m), tColour: v(at('')), tMask: v(at('-m')), tRelief: relief }, q.index.length); // prettier-ignore
      this.fine = 'here';
    });
  }
}

// on their knees in a hall nobody has shoes on
const kneels = (a, i) => a[i + 10] === 2 && a[i + 11] === 8;
const bodyOf = async (name) => {
  const r = await fetch(H.HERE + name + '.bin');
  if (!r.ok) throw new Error(name + ' ' + r.status);
  return H.read(await r.arrayBuffer());
};
const HUNG = { extras: null }; // the hats and bags of all figures
export class Drawn {
  constructor() {
    this.figures = MODELS.map((m, i) => new Figure(m, i));
    this.kinds = new WeakMap(); // numbers of a group -> which figure each of them is
    this.R = FAR.slice();
    this.count = [0, 0, 0, 0];
    this.nigh = 0; // people within FAR[1]
    this.sewn = 0; // triangles of the bodies of close.js, told by index.js
    this.eye = new V3();
    this.extras = HUNG.extras = new Extras(few() ? 90 : 260);
    this.doubles = DOUBLES.map((n) => MODELS.findIndex((m) => m.name === n));
    this.stats = { people: 0, tris: 0, draws: 0, ms: 0 };
  }
  /** loads the figure when it is asked for the first time; -> whether it can be drawn */
  call(k) {
    const f = this.figures[k];
    if (!f) return false;
    if (!f.asked) {
      f.asked = true;
      f.load().catch((e) => console.warn('folk: no figure', f.m.name, e.message));
    }
    return f.ready;
  }
  kind(a, i) {
    let k = this.kinds.get(a);
    if (!k || k.length !== a.length / W) this.kinds.set(a, (k = new Int8Array(a.length / W).fill(-2)));
    const j = i / W;
    if (k[j] === -2) k[j] = this.spare(modelOf(a, i + 12, a[i + 8], a.roles?.[j] ?? null, kneels(a, i)));
    return k[j];
  }
  has(a, i) {
    const k = this.kind(a, i);
    return k >= 0 && this.call(k) && this.call(this.doubles[0]) && this.call(this.doubles[1]);
  }
  /** which figure, on this machine */
  spare(k) {
    const n = k >= 0 && few() && THRIFT[MODELS[k].name];
    return n ? MODELS.findIndex((m) => m.name === n) : k;
  }
  /** megabytes of the painted crowd: [on the page's side, on the card], for tests */
  held() {
    let [page, card] = [0, 0];
    const seen = new Set(),
      add = (a, n = a?.byteLength ?? 0) => a && !seen.has(a) && (seen.add(a), (page += n)),
      sheet = (t) => {
        if (!t || seen.has(t)) return;
        seen.add(t);
        const { width: w, height: h } = t.image ?? {},
          size = t.type === THREE.FloatType ? 16 : t.type === THREE.HalfFloatType ? 8 : 4;
        if (w) card += w * h * size * (t.isDataTexture ? 1 : 4 / 3);
        add(t.image?.data);
      };
    const buffer = (g) => {
      for (const a of [g.index, ...Object.values(g.attributes)]) {
        const b = a?.isInterleavedBufferAttribute ? a.data : a;
        if (!b || seen.has(b)) continue;
        seen.add(b);
        card += b.bytes ?? b.array?.byteLength ?? 0;
        add(b.array);
      }
    };
    for (const f of this.figures) {
      add(f.table?.data);
      add(f.follows);
      add(f.rows);
      for (const L of f.levels)
        if (L)
          (buffer(L.g),
            ['tMoves', 'tLive', 'tColour', 'tMask', 'tRelief'].forEach((n) => sheet(L.o.material.uniforms[n]?.value)));
    }
    buffer(this.extras.things.mesh.geometry);
    return [page / 1e6, card / 1e6];
  }
  begin(eye) {
    this.t0 = performance.now();
    this.eye.copy(eye);
    uAway.value.set(0, 0, 0);
    this.count.fill(0);
    this.nigh = 0;
    this.wet = E.G.uRain?.value ?? 0;
    this.extras.begin();
    for (const f of this.figures) {
      f.live = 0;
      for (const l of f.levels) if (l) l.n = 0;
    }
  }
  /** one figure at a place; shown: 0..1. what: { row, live, w, scale, colours, shape, look } */
  put(f, x, y, z, turn, row, other, w, scale, looks, build, shown, eyes, wet, on, rides = false, fold = 0) {
    const e = this.eye,
      dx = x - e.x,
      dy = y - e.y,
      dz = z - e.z,
      d = hypot(dx, dy + 0.9 * scale, dz),
      R = this.R;
    // (while a scene is filmed only its own people get finer ones, see closer(): each is fifty milliseconds)
    if (d < R[0] * 1.6 && !calm.on) f.near().catch(() => f.later());
    let l = 0;
    while (l < 4 && d > R[l]) l++;
    if (l > 3 || !(shown > 0)) return;
    this.count[l]++;
    if (d < FAR[1]) this.nigh++;
    const at = R[l] * (1 - SOFT),
      over = shown === 1 && d > at ? min((d - at) / (R[l] - at), 0.999) : 0,
      write = (l, much) => {
        // far off one man and one woman stand for all, in everybody's own colours: that spares a draw for each figure
        const g = l > 1 ? this.double(f) : f,
          L = g.levels[l] ?? g.levels[l + 1],
          capped = on[0] !== null;
        if (!L || L.n >= L.b.array.length / SIDE) return;
        const A = L.b.array,
          o = L.n++ * SIDE;
        A[o] = dx;
        A[o + 1] = dy;
        A[o + 2] = dz;
        A[o + 3] = turn;
        A[o + 4] = row;
        A[o + 5] = other;
        A[o + 6] = w;
        A[o + 7] = rides ? -scale : scale;
        for (let k = 0; k < 4; k++) A[o + 8 + k] = looks[k];
        if (capped && d > HATS) A[o + 8] = on[1];
        A[o + 12] = eyes[0];
        A[o + 13] = eyes[1];
        A[o + 14] = eyes[2];
        A[o + 15] = wet;
        A[o + 16] = build[0];
        A[o + 17] = build[1];
        A[o + 18] = build[2];
        A[o + 19] = looks[5] + (capped ? 32 : 0) + fold;
        A[o + 20] = much;
        A[o + 21] = looks[4];
      };
    // while the finest is on its way the next one stands in, alone
    if (over && (l || f.levels[0])) (write(l, 1 - over), l < 3 && write(l + 1, over - 1));
    else write(l, shown);
    if (d < HATS && shown > 0.5 && (on[0] || on[2]))
      this.dress(f, dx, dy, dz, turn, w > 0.5 ? other : row, scale, build, on, rides);
  }
  double(f) {
    return this.figures[this.doubles[f.m.fem ? 1 : 0]];
  }
  dress(f, x, y, z, turn, row, scale, build, [hat, capped, bag, stuff], rides) {
    const live = row < 0,
      rows = live ? f.rows : f.follows,
      wide = live ? f.table.width * 4 : 24,
      [head, chest] = live ? f.hangs : [0, 12],
      r = live ? -row - 1 : Math.floor(row),
      at = r * wide,
      next = live ? at : min(r + 1, f.table.height - 1) * wide,
      much = live ? 0 : row - r;
    PLACE.splice(0, 5, x, y, z, turn, scale);
    this.extras.things.rides = rides;
    if (hat) this.extras.wear(f.index, hat, rows, at + head, next + head, much, PLACE, build, light(capped));
    if (bag) this.extras.wear(f.index, bag, rows, at + chest, next + chest, much, PLACE, build, light(stuff));
  }
  look(a, at, seed, k, role, bare) {
    const c = colours(a, at, k);
    if (bare || barefoot(a, at, role)) c[5] += 64;
    return [c, shape(a, at, seed), extras(a, at, role)];
  }
  /** one of the crowd. s: { x, y, z, turn, walk: 0..1, steps, pace }; t: seconds */
  crowd(a, i, s, t) {
    const k = this.kind(a, i),
      f = this.figures[k],
      T = f.table,
      all = (this.known ??= new WeakMap()),
      kept = all.get(a) ?? (all.set(a, []), all.get(a)),
      [c, b, on] = (kept[i / W] ??= this.look(a, i + 12, a[i + 8], k, a.roles?.[i / W], kneels(a, i))),
      own = a[i + 8] * 97,
      stands = s.walk < 1 ? T.still(doing(a, i), t + own) : 0,
      walks = s.walk > 0 ? T.walk(s.pace, s.steps) : 0,
      size = ((0.55 + (0.65 * (a[i + 23] % 256)) / 255) * 1.7) / TALL;
    const w = s.walk > 0 && s.walk < 1 ? s.walk : 0;
    this.put(f, s.x, s.y, s.z, s.turn, s.walk < 1 ? stands : walks, w ? walks : 0, w, size, c, b, 1, NONE, this.wet, on);
  }
  /** can somebody awake be drawn here? */
  takes(p) {
    if (p.model === undefined)
      p.model = p.who.close ? this.spare(modelOf(p.look, 0, p.seed, p.a?.roles?.[p.i / W] ?? p.who.role, p.unshod)) : -1;
    return p.model >= 0 && this.call(p.model);
  }
  /** They will be filmed from near by: their finest body and its pictures, one a call. -> is all of it on the card? */
  closer(p) {
    if (!this.takes(p)) return !(p.model >= 0);
    const f = this.figures[p.model];
    f.near().catch(() => f.later());
    if (!f.fine) return true; // this machine shows nobody finer
    if (f.fine !== 'here') return false;
    const sheets = Object.values(f.levels[0].o.material.uniforms).map((u) => u?.value).filter((t) => t?.isTexture && t.image && !E.renderer.properties.get(t).__webglTexture); // prettier-ignore
    if (sheets[0]) E.renderer.initTexture(sheets[0]);
    return !sheets.length;
  }
  /** their skeleton, for Stir */
  rest(p) {
    return this.figures[p.model].bones.rest;
  }
  /** how far hands before the body have to keep off it */
  front(p) {
    return frontOf(p.model, shape(p.look, 0, p.seed)[0]);
  }
  /** somebody awake. posed: their poser stands as it should this frame */
  person(p, t, dt, posed) {
    const f = this.figures[p.model],
      T = f.table,
      [c, b, on] = (p.paint ??= this.look(p.look, 0, p.seed, p.model, p.a?.roles?.[p.i / W] ?? p.who.role, p.unshod));
    const row =
      p.go > 0.4
        ? T.walk(max(p.speed, 0.4), p.steps)
        : T.still(T.clips[p.base] && p.base !== 'stand' ? p.base : p.seat ? 'sit' : 'stand', t + p.seed * 97);
    posed &&= f.live < f.uni.tLive.value.image.height;
    if (posed) f.bones.rows(p.body, f.rows, f.live * T.width * 4);
    p.live = p.alone ? 1 : min(1, max(0, (p.live ?? 0) + (posed ? 1 : -1) * (dt ? dt / 0.35 : 1)));
    const w = posed ? p.live * p.live * (3 - 2 * p.live) : 0,
      g = p.body?.gaze ?? NONE,
      ball = f.m.iris?.ball ?? 0,
      q = p.body;
    EYES[0] = ball * sin(g[0]);
    EYES[1] = ball * sin(g[1]);
    const [shut, open, smile, brows, wink] = p.stir?.face ?? AWAKE,
      [glad, high] = f.m.mien ?? NONE;
    EYES[2] = tell(shut, open, smile + glad, brows + high, wink);
    const [x, y, z, turn, scale] = q && posed ? [q.x, q.y, q.z, PI - q.yaw, q.scale] : [p.x, p.y, p.z, PI - p.yaw, (p.who.size * 1.7) / TALL]; // prettier-ignore
    this.put(
      f,
      x,
      y,
      z,
      turn,
      row,
      -(f.live + 1),
      w,
      scale,
      c,
      b,
      1 - (p.thin ?? 0),
      EYES,
      min(p.soaked ?? 0, 1) + 2 * Math.round((p.mud ?? 0) * 10),
      on,
      !!p.along,
      posed ? 128 * Math.round(15 * w * (p.stir?.fold ?? 0)) : 0,
    ); // wet and muddy in one number
    if (posed) f.live++;
    p.shown = p.leaving ? p.live : 1; // mind.js lets them go back to their round when nothing of it shows any more
  }
  end(dt = 0) {
    const s = this.stats;
    s.people = s.tris = s.draws = 0;
    this.extras.end();
    if (this.extras.things.n) s.draws++;
    // in a dense crowd the finer levels reach less far
    for (let l = 0; l < 3; l++) {
      // on a phone everybody near by gets the 700 of the third level, and what is left goes to the nearest: 3000 more for each, their other pair of feet too
      const most =
          l === 1 && few()
            ? max(3, floor((NEAR_BY * 0.92 - min(this.sewn, SEWN) - this.nigh * 700) / 3000))
            : l === 2 && few()
              ? 40
              : WANT[l],
        want = this.count[l] > most ? this.R[l] * 0.9 : this.count[l] < most * 0.85 ? this.R[l] * 1.03 : this.R[l];
      this.R[l] += (min(FAR[l], max(want, FAR[l] * (few() ? 0.15 : 0.3))) - this.R[l]) * (dt ? min(1, dt * 6) : 1);
    }
    for (const f of this.figures) {
      if (!f.ready) continue;
      f.uni.tLive.value.needsUpdate = f.live > 0;
      for (const L of f.levels) {
        if (!L) continue;
        L.o.visible = L.n > 0;
        L.g.instanceCount = L.n;
        if (!L.n) continue;
        L.b.clearUpdateRanges();
        L.b.addUpdateRange(0, L.n * SIDE);
        L.b.needsUpdate = true;
        s.people += L.n;
        s.tris += L.n * L.tris;
        s.draws++;
      }
    }
    s.ms += (performance.now() - this.t0 - s.ms) * 0.1;
  }
}
const PLACE = [0, 0, 0, 0, 1],
  AWAKE = [0, 0, 0, 0, 0],
  CALM = tell(),
  NONE = [0, 0, CALM],
  EYES = [0, 0, 0];
