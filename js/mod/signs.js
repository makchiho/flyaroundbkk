// The low city dressed up close: awnings, cages, air conditioners, balconies, washing, plants, water tanks, dishes, tin sheds, projecting
// signs. Everything is worked out from the building data around the camera, a small chunk of the map at a time, and drawn as instanced
// props. The painted part of each front (js/shade/low.js) uses the same layout sums, so the pieces land where the wall expects them.
import * as THREE from 'three';
import { G, GX, GY, S, Q, alt, renderer } from '../engine.js';
import { hooks, later, spent, unseen, from } from '../hooks.js';
import { O } from '../land/frame.js';
import { land } from '../land/index.js';
import { cutLand } from '../cut.js';
import { Props, model, PROP_VS } from '../props.js';
import { Pack } from '../pack.js';
import { inHero } from '../extras/ground.js';
import { OPENING, TURN } from '../shade/opening.js';
import { CLOSED } from '../traffic/closed.js';
import { lay, unitKey, rnd, isShop, isFront, upperStyle, owner, inTown, onYaowarat, YAOWARAT, away } from '../shade/low.js';
import { read, readPoly, form, seedOf, shops, REAR, DINE, S0, S1, S2, S5 } from '../th/houses/rules.js';
import { fonts, signJobs, roomJobs } from './shopart.js';
import { NINE, ACROSS, DOWN, LOW, WIDTH, WIDES } from './boardgrid.js';
import { TOWN } from '../th/roadside/catalog.js';
import * as solid from '../play/solid.js';

// ---- the two painted sheets every facade reads; they start as one plain pixel ----
const sheet = (w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }),
    t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.size_ = [w, h];
  return t;
};
const signTex = sheet(2048, 2560),
  roomTex = sheet(2048, 1024);
G.tBoard = { value: signTex };
G.tShop = { value: roomTex };
function paint(t, jobs, after) {
  const c = document.createElement('canvas');
  [c.width, c.height] = t.size_;
  const x = c.getContext('2d');
  x.scale(c.width / 2048, c.width / 2048); // the artwork is drawn for a sheet 2048 wide
  for (const j of jobs(x)) later(j);
  later(() => {
    t.dispose();
    t.image = c;
    spent(t);
    const k = t.image.width / 2048; // before the canvas is emptied
    renderer.initTexture(t); // to the card at once, or the canvas stays until the first shop comes near
    after?.(k);
  });
}
// The first picture waits for three designs of each kind of shop; until then the other six of the nine are copies of those. They are painted on
// a sheet of their own: a canvas that is copied onto itself is doubled whole for every single copy.
const few = (c) => {
  const one = document.createElement('canvas').getContext('2d'),
    k = signTex.size_[0] / 2048,
    jobs = signJobs(one),
    at = (i) => [(i % ACROSS) * WIDTH, Math.floor(i / ACROSS) * HIGH],
    firsts = [...Array(WIDES).keys()].filter((i) => i % NINE < 3),
    spot = (i) => at(Math.floor(i / NINE) * 3 + (i % 3)); // where the design that stands for sign i is painted
  [one.canvas.width, one.canvas.height] = [2048 * k, Math.ceil((firsts.length / ACROSS) * HIGH * k)];
  return [
    ...firsts.map((i) => () => {
      const [x, y] = spot(i),
        [x0, y0] = at(i);
      one.setTransform(k, 0, 0, k, (x - x0) * k, (y - y0) * k);
      jobs[i]();
    }),
    () => {
      for (let i = 0; i < WIDES; i++)
        c.drawImage(one.canvas, ...[...spot(i), WIDTH, HIGH].map((q) => q * k), ...at(i), WIDTH, HIGH);
      one.canvas.width = one.canvas.height = 0;
    },
    ...signJobs(c).slice(WIDES),
  ];
};
// ... and then all of them come in strips of three rows, which are whole pixels on every sheet; k: its size against the one they are drawn for
const HIGH = WIDTH / 4,
  ROWS = 3;
function rest(k) {
  const h = HIGH * ROWS,
    big = Math.max(1, k); // a small sheet is painted large and brought down, as the first one is: finer letters
  for (let y = 0; y < WIDES / ACROSS; y += ROWS) {
    const c = document.createElement('canvas').getContext('2d'),
      jobs = signJobs(c).slice(y * ACROSS, (y + ROWS) * ACROSS);
    unseen(() => {
      [c.canvas.width, c.canvas.height] = [2048 * big, Math.round(h * big)];
      c.setTransform(big, 0, 0, big, 0, -y * HIGH * big);
    });
    for (const j of jobs) unseen(j);
    unseen(() => {
      let from = c.canvas;
      if (k < big) {
        from = Object.assign(document.createElement('canvas'), { width: 2048 * k, height: Math.round(h * k) });
        const g = from.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(c.canvas, 0, 0, from.width, from.height);
      }
      const t = new THREE.CanvasTexture(from);
      renderer.copyTextureToTexture(t, signTex, null, new THREE.Vector2(0, Math.round(y * HIGH * k)));
      t.dispose();
      c.canvas.width = c.canvas.height = from.width = from.height = 0;
    });
  }
}

// ---- one shader for all the small things; the material number is aM ----
const KIT = {
  plain: 0,
  canvas: 1,
  fan: 2,
  bars: 3,
  cloth: 4,
  leaf: 5,
  steel: 6,
  sign: 7,
  goods: 8,
  tin: 9,
  lamp: 10,
  mesh: 11,
  crate: 12,
  fruit: 13,
};
export const KIT_FS = `
uniform sampler2D tBoard;
uniform vec4 uShops;  // js/shade/opening.js
flat varying float vTag;  // 1 for things that stand in the light of an open shop
varying vec3 vP, vN, vC;
varying vec2 vW;
flat varying float vM;
flat varying vec2 vK;
void main() {
  vec3 N = normalize(vN), a = vC, e = vec3(0.);
  float d = length(uCam - vP);
  bool back = dot(N, uCam - vP) < 0.;
  if (back) N = -N;
  int m = int(vM + .5);
  vec2 fw = fwidth(vW) + 1e-4;
  if (veiled(vP)) discard;
  float ro = .75, me = 0., f0 = .04, ao = 1.;
  vec4 g = ns(vec2(vP.x + vP.z, vP.y) * .37), st = ns(vec2((vP.x + vP.z) * 1.3, vP.y * .09));
  if (m == 0) {
    a *= (.80 + .3 * g.r) * (1. - .35 * smoothstep(.52, .75, st.g));
  } else if (m == 1) {  // canvas: stripes or plain, a scalloped edge, sun glowing through
    if (vW.y < 0. && vW.y < -.75 + .25 * abs(sin(vW.x * 3.14159 * 1.))) discard;
    float two = step(.35, vK.y);
    float sp = pulse(vW.x * .5, 0., .5, fw.x * .5);
    a = mix(a, mix(a, vec3(.72, .70, .64), .9), sp * two);
    a *= (.72 + .4 * g.r) * (1. - .45 * smoothstep(.45, .72, st.r));
    float th = max(-dot(N, uSun), 0.);
    e = a * uSunCol * th * .22 * step(0., uSun.y);
    if (back || N.y < 0.) e += a * vec3(1., .86, .66) * uNight * .55;
    ro = .9;
  } else if (m == 2) {  // condenser: fan behind a ring grille
    vec2 q = (vW - vec2(.60, .5)) * vec2(1.38, 1.);
    float r = length(q), w = max(fw.x, fw.y) * 1.4;
    float in_ = clamp((.42 - r) / w + .5, 0., 1.);
    float an = atan(q.y, q.x) + uTime * (9. + 6. * vK.y) * step(.35, vK.y);
    float blade = smoothstep(-.2, .5, sin(an * 3.));
    vec3 k = mix(vec3(.02), vec3(.10), blade) + .30 * pulse(r / .055, 0., .22, w / .055) * (1. - smoothstep(60., 110., d));
    k = mix(k, vec3(.32), step(r, .08));
    a = mix(a, k, in_);
    float lv = pulse(vW.y / .09, 0., .4, fw.y / .09) * step(vW.x, .24);
    a *= (1. - .5 * lv) * (.72 + .36 * g.r) * (1. - .4 * smoothstep(.5, .7, st.g));
    a = mix(a, vec3(.24, .11, .05), smoothstep(.62, .74, g.g + .25 * (1. - vW.y)) * .8);
    ro = .5;
  } else if (m == 3 || m == 11) {  // steel bars or dish mesh
    vec2 c = m == 3 ? vW / vec2(.12, .46) : vW / .09;
    vec2 t = m == 3 ? vec2(.14, .05) : vec2(.24);
    float b = max(pulse(c.x, 0., t.x, fw.x / (m == 3 ? .12 : .09)), pulse(c.y, 0., t.y, fw.y / (m == 3 ? .46 : .09)));
    if (b < ign() * .9 + .05) discard;
    a *= .6 + .5 * g.r;
    a = mix(a, vec3(.25, .11, .05), smoothstep(.52, .66, g.g) * .8);
    ro = .55;
    f0 = .1;
  } else if (m == 4) {  // clothes on hangers: each piece its own colour and cut
    float id = floor(vW.x), r = h11(id * 7.3 + vK.y * 91.), r2 = h11(id * 3.1 + vK.y * 37.);
    vec2 q = vec2(fract(vW.x), vW.y);
    float wd = mix(.44, .30, step(q.y, .72)), len = mix(.55, .95, r2);
    if (abs(q.x - .5) > wd || q.y < 1. - len || (r2 > .6 && q.y < .5 && abs(q.x - .5) < .05)) discard;
    a = r < .22 ? vec3(.62, .62, .60) : r < .36 ? vec3(.05, .07, .16) : r < .48 ? vec3(.50, .06, .06) : r < .6 ? vec3(.62, .40, .08)
      : r < .7 ? vec3(.06, .22, .30) : r < .82 ? vec3(.60, .28, .36) : r < .9 ? vec3(.04, .20, .09) : vec3(.03);
    a *= .8 + .3 * sin(q.x * 21. + r * 9.);
    e = a * uSunCol * max(-dot(N, uSun), 0.) * .2;
    ro = .95;
  } else if (m == 5) {  // leaves
    vec2 c = vW * vec2(5., 5.), i = floor(c), f = fract(c) - .5;
    vec2 o = h22(i + vK.y * 77.) - .5;
    f -= o * .5;
    float an = o.x * 6.3;
    f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
    float lf = length(f * vec2(1., 2.4));
    float edge = length(vW - vec2(.5, .45)) * 1.9;
    if (lf > .46 || edge > 1. - .3 * h21(i)) discard;
    a *= (.55 + .9 * h21(i + 3.)) * (.7 + .6 * vW.y);
    N = normalize(N + vec3(o.x, .9, o.y));
    e = a * uSunCol * .10 * step(0., uSun.y);
    ro = .6;
  } else if (m == 6) {
    a *= .85 + .2 * g.r;
    ro = .26;
    me = .85;
    a *= 1. - .25 * pulse(vP.y / .22, 0., .1, fwidth(vP.y) / .22);
  } else if (m == 7) {  // upright lightbox
    vec2 q = clamp(vec2(vW.x, 1. - vW.y), .004, .996);
    vec3 t = pow(textureGrad(tBoard, vec2((mod(vK.x, 16.) + q.x) / 16., ${LOW} + q.y * ${1 - LOW}), dFdx(vW) * vec2(.0625, ${1 - LOW}), dFdy(vW) * vec2(.0625, ${1 - LOW})).rgb, vec3(2.2));
    a = t * .8 * (.8 + .3 * g.r);
    float bad = step(.93, vK.y) * step(.5, h11(floor(uTime * 11.) + vK.y * 91.));  // a tube on its way out
    e = t * (1.55 / (.75 + dot(t, vec3(.4, .5, .3)))) * uNight * (1. - .8 * bad) * step(.12, vK.y) * (.85 + .3 * sin(vW.y * 9.));
    float mine = floor(vK.x / 16.);  // the turn its shop shuts with
    e *= mix(1., step(vK.y * .9, mine < .5 ? uShops.x : mine < 1.5 ? uShops.y : uShops.z), uShops.w);
    ro = .3;
  } else if (m == 9) {  // corrugated roofing, sheet by sheet
    float x = vW.x / .16, sh = floor(vW.x / .9), keep = 1. - smoothstep(.15, .5, fw.x / .16);
    float r = h11(sh * 5.1 + vK.y * 53.);
    a *= .75 + .4 * r;
    a = mix(a, vec3(.27, .12, .06) * (.6 + g.b), smoothstep(.45, .68, g.g * .7 + r * .3 + .1 * st.r) * .85);
    a *= 1. - .3 * keep * pulse(x, 0., .4, fw.x / .16);
    ro = .5;
    f0 = .08;
  } else if (m == 10) {
    e = a * uNight * 3.;
  } else if (m == 12) {
    a *= .6 + .5 * pulse(vW.y / .07, 0., .55, fw.y / .07);
  } else if (m == 8) {  // packets, tins and bottles standing in rows, one to a unit of vW
    vec2 i = floor(vW), f = fract(vW) - .5;
    float r = h21(i * vec2(.37, 1.) + vK.y * 91. + vK.x), r2 = h21(floor(i / vec2(2., 1.)) + vK.y * 37.);
    vec3 k = r2 < .16 ? vec3(.52, .05, .03) : r2 < .30 ? vec3(.62, .40, .05) : r2 < .42 ? vec3(.05, .13, .38) : r2 < .54 ? vec3(.06, .24, .09)
      : r2 < .66 ? vec3(.16, .06, .025) : r2 < .78 ? vec3(.60, .20, .04) : r2 < .88 ? vec3(.24, .42, .50) : vec3(.50, .16, .24);
    k = mix(k, vec3(.58, .56, .50), step(.72, r));
    k = mix(k, vec3(.60, .56, .46), smoothstep(.13 + fw.y, .13 - fw.y, abs(f.y + .08)) * step(r, .8) * .75);
    float in_ = smoothstep(fw.x, -fw.x, abs(f.x) - .43) * smoothstep(fw.y, -fw.y, f.y - .42 + .22 * r);
    a = mix(k * .7, mix(vec3(.02), k * (1.1 - .9 * abs(f.x)), in_), 1. - smoothstep(.4, 1.1, max(fw.x, fw.y)));
    ro = .45;
  } else if (m == 13) {  // fruit and vegetables heaped in crates, one crate to a unit of vW
    vec2 q = abs(fract(vW) - .5), c = vW * vec2(6., 5.);
    float id = h21(floor(vW) + vK.y * 91.), rim = smoothstep(.44 - fw.x, .44 + fw.x, max(q.x, q.y));
    c.x += .5 * mod(floor(c.y), 2.);
    vec2 f = fract(c) - .5;
    float r = length(f), keep = 1. - smoothstep(.12, .4, fw.x * 2.);
    a = id < .2 ? vec3(.70, .27, .02) : id < .34 ? vec3(.30, .40, .05) : id < .48 ? vec3(.46, .04, .02) : id < .6 ? vec3(.09, .03, .06)
      : id < .78 ? vec3(.07, .20, .03) : vec3(.66, .46, .06);
    a *= mix(.62, (.75 + .4 * h21(floor(c))) * smoothstep(.62, .12, r), keep);
    a = mix(a, vec3(.05, .16, .22), rim);
    N = normalize(N + vec3(f.x, 0., f.y) * 1.2 * keep * (1. - rim));
    ro = .4;
  }
  e += a * vec3(1., .84, .60) * vTag * uNight * (.16 + .40 * max(N.y, 0.));
  ao *= mix(.7, 1., smoothstep(0., 2.5, vP.y));
  gl_FragColor = vec4(lit(a, N, vP, ro, me, f0, ao) + e, 1.);
}
`;

// goods are carried in when the shop shuts: the row's seed is the number that opens the shop in shopWall(), and the turn of its trade
const HOUSE_VS = PROP_VS.replace('uniform vec3 uEye;', `uniform vec3 uEye;\nuniform float uLitP;${OPENING}`)
  .replace('iB.w, iC.w', 'iB.w, vTag > .5 ? fract(iC.w) : iC.w')
  .replace(
    'vec3 p = position * iB.xyz * g',
    `if (vTag > .5) g *= step(.98, ((iC.w < 1. ? uShops.x : iC.w < 2. ? uShops.y : uShops.z) - fract(iC.w)) * 9.);
  vec3 p = position * iB.xyz * g`,
  );

// ---- light falling out of open shops on to the pavement, and the shop itself mirrored in it when the ground is wet ----
const STAIN_FS = `
varying vec3 vP;
varying vec2 vW;
flat varying vec2 vK;
void main() {
  float x = (vW.x - .5) * 2., n = textureLod(tNoise, vec2(vW.x * .31 + vK.y * 7., vP.y * .021 + vK.y), 0.).r, m = textureLod(tNoise, vec2(vW.x * .9 + vK.y * 3., vP.y * .05), 0.).g;
  float k = smoothstep(1., .25, abs(x) + (n - .5) * 1.3) * smoothstep(0., .5, vW.y + (m - .5) * .5) * (.35 + 1.1 * m) * smoothstep(110., 60., length(uCam - vP));
  gl_FragColor = vec4(mix(vec3(1.), mix(vec3(.50, .40, .27), vec3(.30, .36, .22), smoothstep(.45, .6, n)), clamp(k, 0., .85)), 1.);
}
`;
const SPILL_VS = `
attribute vec4 iA, iB, iC;
uniform float uRange, uNight, uLitP;
${OPENING}
uniform vec3 uEye;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vS;
flat varying vec2 vT;
void main() {
  float opn = iB.w > 15.5 ? 1. : clamp((shopShare(iB.w) - iC.w) * 9., 0., 1.);  // as in shopWall()
  vec2 n = vec2(sin(iA.w), cos(iA.w)), t = vec2(n.y, -n.x);
  vQ = vec2(position.x * (iB.x + 1.6), position.z * iB.z);
  vP = iA.xyz + vec3(t.x * vQ.x + n.x * vQ.y, 0., t.y * vQ.x + n.y * vQ.y);
  float fade = 1. - smoothstep(uRange * .7, uRange, length(iA.xyz - uEye));
  vS = vec4(iB.w, opn * fade * iB.y, iB.x, iC.w);  // iB.y: how strong
  vT = n;
  gl_Position = opn * fade * uNight < .01 ? vec4(2.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
}
`;
const SPILL_FS = `
uniform sampler2D tShop, tBoard;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vS;
flat varying vec2 vT;
void main() {
  float ty = vS.x, hw = vS.z * .5;
  bool pool = ty > 15.5;  // 16: under lamps on a wire, soft on all sides, no doorway behind it
  vec3 c = ty == 2. ? vec3(1., .66, .22) : ty == 14. ? vec3(.62, .16, .46) : ty == 10. || ty == 7. || pool ? vec3(1., .62, .28) : vS.w < .3 ? vec3(.80, .95, .92) : vec3(1., .78, .46);
  float a = (pool ? smoothstep(0., 1.8, vQ.y) : exp(-vQ.y * .75)) * smoothstep(hw + .8, hw - .7, abs(vQ.x)) * smoothstep(4.5, pool ? 2.6 : 3., vQ.y);
  vec4 n = ns(vP.xz * .23), m = ns(vP.xz * .9);
  vec3 o = c * a * .11 * (.8 + .4 * n.r);
  if (uWet > .02 && !pool) {
    vec3 V = normalize(uCam - vP), R = vec3(-V.x, V.y, -V.z);
    R = normalize(R + vec3(n.r - .5, 0., n.g - .5) * .10 + vec3(m.r - .5, 0., m.g - .5) * .06);
    float rn = dot(R.xz, vT);
    if (rn < -.02) {
      float k = vQ.y / -rn, h = R.y * k, x = (vQ.x + dot(R.xz, vec2(vT.y, -vT.x)) * k) / vS.z + .5;
      float in_ = smoothstep(-.02, .08, x) * smoothstep(1.02, .92, x), F = .05 + .95 * pow(1. - clamp(V.y, 0., 1.), 4.);
      vec2 q = vec2(clamp(x, .03, .97), 1. - clamp(h / 2.95, .02, .98)), e = (vec2(mod(ty, 8.), floor(ty / 8.)) + q) / vec2(8., 4.);
      vec3 s = pow(textureLod(tShop, e, 3.).rgb, vec3(2.2)) * c * 1.1 * step(h, 2.95);
      float si = ty * ${NINE}.;
      s += pow(textureLod(tBoard, (vec2(mod(si, ${ACROSS}.), floor(si / ${ACROSS}. + .001)) + vec2(q.x, .5)) / vec2(${ACROSS}., ${DOWN}.), 4.5).rgb, vec3(2.2)) * 1.4 * step(2.95, h) * step(h, 4.);
      o += s * in_ * F * uWet * mix(.5, 1., smoothstep(.40, .58, n.b)) * smoothstep(4.5, 3.6, vQ.y);
    }
  }
  gl_FragColor = vec4(o * vS.y * uNight, 0.);
}
`;

// ---- the models: x runs along the wall, y up, z out from the wall; pure white takes the row's own colour ----
const W1 = [1, 1, 1];
const uvq = (b, a, c, d, e, U) => b.quad(...[a, c, d, e].map((p) => b.P(...p)), null, U);
const box5 = (b, x0, x1, y0, y1, z0, z1) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
const LEAF = 2.45, // how far a gate has been pushed open, and how far behind the fence it runs, metres
  LEAF_Z = -0.17;
const MODELS = {
  // condenser 0.85 x 0.6 x 0.32 m on two brackets, with its insulated pipe going up and in
  // what a condenser has dripped down the wall in ten years
  stain: (b) =>
    uvq(b.ink(0xffffff, KIT.plain), [-0.36, -1, 0], [0.36, -1, 0], [0.36, 0, 0], [-0.36, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]), // prettier-ignore
  ac: (b) => {
    b.ink(0xd8d6cc, KIT.plain).box(0, 0, 0.2, 0.84, 0.58, 0.3);
    uvq(
      b.ink(0xe2e0d6, KIT.fan),
      [-0.42, 0, 0.352],
      [0.42, 0, 0.352],
      [0.42, 0.58, 0.352],
      [-0.42, 0.58, 0.352],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
    b.ink(0x3a3a3a, KIT.plain);
    box5(b, -0.3, -0.26, -0.05, 0, 0, 0.42);
    box5(b, 0.26, 0.3, -0.05, 0, 0, 0.42);
    b.ink(0xb8b4a6, KIT.plain).rod([0.46, 0.2, 0.12], [0.52, 1.3, 0.03], 0.03, 0.03, 4);
    b.rod([-0.38, 0, 0.1], [-0.4, -1.1, 0.02], 0.012, 0.012, 3);
  },
  // unit awning: 1 m wide, 1 m out, scaled per shop; slopes 0.42 m, then a short valance
  awning: (b) => {
    b.ink(W1, KIT.canvas);
    const n = 6;
    for (let i = 0; i < 1; i++) {
      uvq(
        b,
        [-0.5, 0, 1],
        [0.5, 0, 1],
        [0.5, 0.5, 0],
        [-0.5, 0.5, 0],
        [
          [0, 0],
          [n * 2, 0],
          [n * 2, 1],
          [0, 1],
        ],
      );
      uvq(
        b,
        [-0.5, -0.26, 1.005],
        [0.5, -0.26, 1.005],
        [0.5, 0, 1],
        [-0.5, 0, 1],
        [
          [0, -1],
          [n * 2, -1],
          [n * 2, 0],
          [0, 0],
        ],
      );
    }
    b.ink(0x5a5c5e, KIT.plain);
    for (const s of [-0.48, 0.48]) b.rod([s, -0.02, 0.98], [s, -0.3, 0], 0.012, 0.012, 3);
  },
  // tin lean-to over a shop front
  leanto: (b) => {
    const U = [
      [0, 0],
      [3.9, 0],
      [3.9, 1.8],
      [0, 1.8],
    ];
    uvq(b.ink(W1, KIT.tin), [-0.5, 0, 1], [0.5, 0, 1], [0.5, 0.42, 0], [-0.5, 0.42, 0], U);
    uvq(b, [-0.5, -0.03, 1], [-0.5, 0.39, 0], [0.5, 0.39, 0], [0.5, -0.03, 1], U);
    b.ink(0x55585a, KIT.plain);
    for (const s of [-0.47, 0.47]) b.rod([s, 0, 0.95], [s, -0.55, 0], 0.013, 0.013, 3);
  },
  // steel cage standing half a metre proud of a window
  cage: (b) => {
    b.ink(W1, KIT.bars);
    const w = 2.9,
      h = 1.75,
      z = 0.5,
      f = (a, c, d, e, l, m) =>
        uvq(b, a, c, d, e, [
          [0, 0],
          [l, 0],
          [l, m],
          [0, m],
        ]);
    f([-w / 2, 0, z], [w / 2, 0, z], [w / 2, h, z], [-w / 2, h, z], w, h);
    f([-w / 2, 0, 0], [-w / 2, 0, z], [-w / 2, h, z], [-w / 2, h, 0], z, h);
    f([w / 2, 0, z], [w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, z], z, h);
    b.ink(0x6a6e70, KIT.tin);
    uvq(
      b,
      [-w / 2 - 0.1, h - 0.03, z + 0.22],
      [w / 2 + 0.1, h - 0.03, z + 0.22],
      [w / 2 + 0.1, h + 0.16, 0],
      [-w / 2 - 0.1, h + 0.16, 0],
      [
        [0, 0],
        [w, 0],
        [w, 1],
        [0, 1],
      ],
    );
    b.ink(0x4c4a44, KIT.plain).box(0, -0.03, z / 2, w, 0.04, z);
  },
  // projecting balcony, 1 m deep: slab, solid front, returns
  balcony: (b) => {
    b.ink(W1, KIT.plain).box(0, -0.14, 0.5, 1, 0.14, 1);
    b.box(0, 0, 0.955, 1, 0.92, 0.09);
    for (const s of [-0.487, 0.487]) b.box(s, 0, 0.46, 0.026, 0.92, 0.9);
    b.ink(0x8a8780, KIT.plain).box(0, 0.92, 0.955, 1.01, 0.05, 0.14);
  },
  // the same with a steel railing
  railing: (b) => {
    b.ink(W1, KIT.plain).box(0, -0.14, 0.5, 1, 0.14, 1);
    b.ink(0x33383a, KIT.bars);
    const U = [
      [0, 0],
      [3.8, 0],
      [3.8, 0.9],
      [0, 0.9],
    ];
    uvq(b, [-0.5, 0, 0.97], [0.5, 0, 0.97], [0.5, 0.9, 0.97], [-0.5, 0.9, 0.97], U);
    uvq(
      b,
      [-0.5, 0, 0],
      [-0.5, 0, 0.97],
      [-0.5, 0.9, 0.97],
      [-0.5, 0.9, 0],
      [
        [0, 0],
        [1, 0],
        [1, 0.9],
        [0, 0.9],
      ],
    );
    uvq(
      b,
      [0.5, 0, 0.97],
      [0.5, 0, 0],
      [0.5, 0.9, 0],
      [0.5, 0.9, 0.97],
      [
        [0, 0],
        [1, 0],
        [1, 0.9],
        [0, 0.9],
      ],
    );
    b.ink(0x33383a, KIT.plain).box(0, 0.9, 0.97, 1, 0.045, 0.05);
  },
  // concrete ledge that runs along a row over the shops
  ledge: (b) => b.ink(W1, KIT.plain).box(0, 0, 0.5, 1, 1, 1),
  // steel water tank on a frame, about 1.1 x 2.4 m
  tank: (b) => {
    b.ink(0x6a6458, KIT.plain);
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.box(x, 0, z, 0.07, 0.8, 0.07);
    b.box(0, 0.76, 0, 1.05, 0.06, 1.05);
    b.ink(W1, KIT.steel).loft(
      [
        [0.55, 0.82],
        [0.55, 2.2],
        [0.16, 2.42],
        [0.14, 2.5],
      ],
      10,
    );
    b.tri(b.P(0.14, 2.5, 0), b.P(0, 2.5, -0.14), b.P(-0.14, 2.5, 0));
    b.tri(b.P(-0.14, 2.5, 0), b.P(0, 2.5, 0.14), b.P(0.14, 2.5, 0));
    b.ink(0x3c6fae, KIT.plain).rod([0.5, 0.95, 0.2], [0.62, 0, 0.3], 0.035, 0.035, 4);
  },
  // glazed or plastic tank sitting on the slab
  drum: (b) =>
    b.ink(W1, KIT.plain).loft(
      [
        [0.6, 0],
        [0.62, 1.2],
        [0.5, 1.42],
        [0.2, 1.5],
        [0.02, 1.52],
      ],
      12,
    ),
  // satellite dish, 1.5 m
  dish: (b) => {
    b.ink(0x4a4c4e, KIT.plain).rod([0, 0, 0], [0, 0.9, 0], 0.04, 0.04, 5);
    b.push().move(0, 0.95, 0.05).tilt(-0.72);
    b.ink(W1, KIT.mesh);
    const n = 12,
      P = (i, r, z) => b.P(Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r, z);
    for (let i = 0; i < n; i++) {
      const U = (p) => [p.x, p.y],
        a = P(i, 0.4, 0.07),
        c = P(i + 1, 0.4, 0.07),
        d = P(i + 1, 0.76, 0.26),
        e = P(i, 0.76, 0.26),
        o = b.P(0, 0, 0);
      b.tri(o, a, c, null, [U(o), U(a), U(c)]);
      b.quad(a, e, d, c, null, [U(a), U(e), U(d), U(c)]);
    }
    b.ink(0x8a8c8e, KIT.plain);
    for (const i of [0, 4, 8]) {
      const p = P(i, 0.74, 0.25);
      b.rod([p.x, p.y, p.z], [0, 0, 0.72], 0.012, 0.012, 3);
    }
    b.box(0, -0.05, 0.72, 0.1, 0.1, 0.12);
    b.pop();
  },
  aerial: (b) => {
    b.ink(0x9a9c9e, KIT.plain).rod([0, 0, 0], [0, 3.4, 0], 0.022, 0.018, 4);
    b.rod([-0.75, 3.2, 0], [0.75, 3.2, 0], 0.014, 0.014, 3);
    for (let i = 0; i < 6; i++)
      b.rod([-0.7 + i * 0.27, 3.2, -0.46 + i * 0.04], [-0.7 + i * 0.27, 3.2, 0.46 - i * 0.04], 0.009, 0.009, 3);
  },
  // tin-roofed shed built on a flat roof; unit footprint, 2.6 m high
  shed: (b) => {
    b.ink(W1, KIT.tin);
    const U = [
      [0, 0],
      [5, 0],
      [5, 4],
      [0, 4],
    ];
    uvq(b, [-0.54, 0.84, 0.54], [0.54, 0.84, 0.54], [0.54, 1, -0.54], [-0.54, 1, -0.54], U);
    uvq(b, [-0.54, 0.83, 0.54], [-0.54, 0.99, -0.54], [0.54, 0.99, -0.54], [0.54, 0.83, 0.54], U);
    b.ink(0x8f8b80, KIT.plain);
    uvq(b, [-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0.846, 0.5], [-0.5, 0.846, 0.5]);
    uvq(b, [0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 0.994, -0.5], [0.5, 0.994, -0.5]);
    uvq(b, [0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 0.994, -0.5], [0.5, 0.846, 0.5]);
    uvq(b, [-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 0.846, 0.5], [-0.5, 0.994, -0.5]);
    b.ink(0x23211e, KIT.plain);
    uvq(b, [-0.3, 0, 0.503], [0.05, 0, 0.503], [0.05, 0.7, 0.503], [-0.3, 0.7, 0.503]);
    uvq(b, [0.503, 0.35, 0.3], [0.503, 0.35, -0.3], [0.503, 0.7, -0.3], [0.503, 0.7, 0.3]);
  },
  // open roof deck: posts and a tin sheet, washing below
  deck: (b) => {
    const U = [
      [0, 0],
      [5, 0],
      [5, 4],
      [0, 4],
    ];
    uvq(b.ink(W1, KIT.tin), [-0.55, 0.86, 0.55], [0.55, 0.86, 0.55], [0.55, 1, -0.55], [-0.55, 1, -0.55], U);
    uvq(b, [-0.55, 0.85, 0.55], [-0.55, 0.99, -0.55], [0.55, 0.99, -0.55], [0.55, 0.85, 0.55], U);
    b.ink(0x6b6a66, KIT.plain);
    for (const x of [-0.47, 0.47]) for (const z of [-0.47, 0.47]) b.box(x, 0, z, 0.02, 0.92, 0.02);
  },
  // a rail of washing, 2.4 m
  washing: (b) => {
    b.ink(0x8a8c8e, KIT.plain).rod([-1.2, 0, 0], [1.2, 0, 0], 0.013, 0.013, 3);
    uvq(
      b.ink(0x808080, KIT.cloth),
      [-1.15, -0.95, 0],
      [1.15, -0.95, 0],
      [1.15, 0, 0],
      [-1.15, 0, 0],
      [
        [0, 0],
        [6, 0],
        [6, 1],
        [0, 1],
      ],
    );
  },
  // pot with a bush: two crossed sheets of leaves and a flatter one on top
  plant: (b) => {
    b.ink(W1, KIT.plain).loft(
      [
        [0.15, 0],
        [0.21, 0.32],
        [0.17, 0.32],
      ],
      7,
    );
    b.ink([0.045, 0.13, 0.03], KIT.leaf);
    for (const a of [0.3, 1.35, 2.4]) {
      const c = Math.cos(a) * 0.48,
        s = Math.sin(a) * 0.48;
      uvq(
        b,
        [-c, 0.2, -s],
        [c, 0.2, s],
        [c, 1.25, s],
        [-c, 1.25, -s],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
    }
  },
  // ---- goods set out in front of open shops; z = 0 is the shop front ----
  // greengrocer: a sloping stand of crates, two more on the ground
  fruit: (b) => {
    b.ink(0x5a3c22, KIT.crate);
    for (const x of [-0.8, 0.8]) for (const z of [0.12, 0.74]) box5(b, x - 0.025, x + 0.025, 0, 0.62, z - 0.025, z + 0.025);
    const U = (x, y) => [
      [0, 0],
      [x, 0],
      [x, y],
      [0, y],
    ];
    uvq(b.ink(0x808080, KIT.fruit), [-0.86, 0.62, 0.82], [0.86, 0.62, 0.82], [0.86, 0.95, 0.06], [-0.86, 0.95, 0.06], U(3, 2));
    uvq(b.ink(W1, KIT.crate), [-0.87, 0.2, 0.83], [0.87, 0.2, 0.83], [0.87, 0.68, 0.83], [-0.87, 0.68, 0.83], U(1.7, 0.5));
    for (const s of [-0.87, 0.87]) uvq(b, [s, 0.45, 0.83], [s, 0.8, 0.05], [s, 1, 0.05], [s, 0.68, 0.83], U(0.8, 0.3));
    for (const [x, c] of [
      [-0.48, 0x2c5a86],
      [0.12, 0x8a2f22],
    ]) {
      b.ink(c, KIT.crate).box(x, 0, 1.1, 0.5, 0.24, 0.36);
      uvq(b.ink(0x808080, KIT.fruit), ...[[-1, 1.27], [1, 1.27], [1, 0.93], [-1, 0.93]].map(([i, z]) => [x + i * 0.24, 0.27, z]), U(0.98, 0.98)); // prettier-ignore
    }
  },
  // steel shelving with rows of packets
  shelf: (b) => {
    b.ink(0x8d9092, KIT.plain);
    for (const x of [-0.62, 0.62]) for (const z of [0.05, 0.38]) box5(b, x - 0.018, x + 0.018, 0, 1.8, z - 0.018, z + 0.018);
    for (const [y, n, h] of [
      [0.12, 7, 0.38],
      [0.55, 11, 0.32],
      [0.96, 9, 0.34],
      [1.36, 13, 0.3],
    ]) {
      b.ink(0x8d9092, KIT.plain).box(0, y - 0.03, 0.215, 1.26, 0.03, 0.37);
      const U = (k) => [
          [y * 20, 0],
          [y * 20 + k, 0],
          [y * 20 + k, 1],
          [y * 20, 1],
        ],
        t = y + h;
      uvq(b.ink(0x808080, KIT.goods), [-0.6, y, 0.37], [0.6, y, 0.37], [0.6, t, 0.37], [-0.6, t, 0.37], U(n));
      for (const s of [-0.6, 0.6]) uvq(b, [s, y, 0.07], [s, y, 0.37], [s, t, 0.37], [s, t, 0.07], U(3));
    }
  },
  // cartons, shrink-wrapped bottles and rice sacks in a heap
  cartons: (b) => {
    const U = (x, y) => [
      [0, 0],
      [x, 0],
      [x, y],
      [0, y],
    ];
    b.ink(0xa67c4e, KIT.plain).box(-0.42, 0, 0.3, 0.55, 0.42, 0.45);
    b.ink(0x94693d, KIT.plain).box(-0.38, 0.42, 0.28, 0.5, 0.36, 0.4);
    b.ink(0xb58a5a, KIT.plain).box(-0.44, 0.78, 0.29, 0.4, 0.27, 0.36);
    b.ink(W1, KIT.plain)
      .box(0.2, 0, 0.32, 0.56, 0.2, 0.42)
      .box(0.22, 0.2, 0.3, 0.52, 0.18, 0.4)
      .box(0.19, 0.38, 0.33, 0.54, 0.18, 0.4);
    b.ink(0xb9d3df, KIT.plain).box(0.66, 0, 0.36, 0.34, 0.3, 0.4).box(0.66, 0.3, 0.36, 0.34, 0.3, 0.4);
    b.ink(0x808080, KIT.goods);
    for (const y of [0.02, 0.32])
      uvq(b, [0.5, y, 0.565], [0.82, y, 0.565], [0.82, y + 0.26, 0.565], [0.5, y + 0.26, 0.565], U(4, 1));
  },
  // drinks cabinet, lit after dark
  fridge: (b) => {
    const f = (x0, x1, y0, y1, z, U) => uvq(b, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], U);
    b.ink(0xe6e9ea, KIT.plain).box(0, 0.1, 0.32, 0.72, 1.88, 0.6);
    b.ink(0x1c1e20, KIT.plain).box(0, 0, 0.32, 0.66, 0.1, 0.54);
    // at the sides a print: one colour that swings up into another, and drops
    for (const s of [-1, 1]) {
      const p = (z, y, o = 0) => [s * (0.364 + o), y, z],
        side = (...q) => uvq(b, ...(s > 0 ? q : q.reverse()));
      b.ink(0x1f6f8f, KIT.plain);
      side(p(0.6, 0.14), p(0.04, 0.14), p(0.04, 1.94), p(0.6, 1.94));
      b.ink(0xe8c35a, KIT.plain);
      side(p(0.6, 0.14, 0.003), p(0.04, 0.14, 0.003), p(0.04, 0.5, 0.003), p(0.6, 1.05, 0.003));
      b.ink(0xf4f6f6, KIT.plain);
      side(p(0.6, 1.05, 0.004), p(0.04, 0.5, 0.004), p(0.04, 0.58, 0.004), p(0.6, 1.2, 0.004));
      for (const [z, y, q] of [
        [0.44, 1.5, 0.05],
        [0.28, 1.32, 0.035],
        [0.2, 1.62, 0.06],
      ])
        side(p(z + q, y, 0.004), p(z, y - q, 0.004), p(z - q, y, 0.004), p(z, y + q * 1.7, 0.004));
    }
    // at the back the coil, the motor behind slots, the cable
    b.ink(0x4a4e50, KIT.plain).box(0, 0.75, 0.012, 0.6, 1.05, 0.012);
    b.ink(0x1c1e20, KIT.plain).box(0, 0.12, 0.01, 0.62, 0.52, 0.016);
    b.ink(0x8b9092, KIT.plain);
    for (let i = 0; i < 5; i++) b.box(0, 0.18 + i * 0.09, 0, 0.56, 0.03, 0.012);
    b.ink(0x141516, KIT.plain).rod([0.24, 0.3, 0], [0.3, 0.02, -0.02], 0.012, 0.012, 3);
    // the motor behind its grille, below the door
    b.ink(0x3a3d40, KIT.plain);
    for (let i = 0; i < 4; i++) b.box(0, 0.13 + i * 0.03, 0.625, 0.62, 0.014, 0.012);
    b.ink(0x17191b, KIT.plain);
    f(-0.33, 0.33, 0.26, 1.66, 0.624);
    b.ink(0x808080, KIT.goods);
    f(-0.29, 0.29, 0.3, 1.62, 0.628, [
      [0, 0],
      [7, 0],
      [7, 5],
      [0, 5],
    ]);
    // boards of the shelves, frame of the door, its handle
    b.ink(0xc9cdd0, KIT.plain);
    for (let i = 1; i < 5; i++) b.box(0, 0.294 + i * 0.264, 0.632, 0.58, 0.014, 0.008);
    b.ink(0x2a2d30, KIT.plain);
    for (const x of [-0.31, 0.31]) b.box(x, 0.26, 0.632, 0.04, 1.4, 0.024);
    for (const y of [0.26, 1.62]) b.box(0, y, 0.632, 0.66, 0.04, 0.024);
    b.ink(0xd5d8da, KIT.plain).box(0.3, 0.78, 0.665, 0.022, 0.42, 0.03);
    // the lit head: a glass, a wave and drops
    b.ink(W1, KIT.lamp);
    f(-0.345, 0.345, 1.7, 1.95, 0.63);
    b.ink(0xf4f6f6, KIT.plain);
    for (let i = 0; i < 9; i++) {
      const y = (k) => 1.765 + 0.022 * Math.sin(k * 1.4),
        x = (k) => -0.345 + k * 0.0767;
      uvq(b, [x(i), 1.7, 0.634], [x(i + 1), 1.7, 0.634], [x(i + 1), y(i + 1), 0.634], [x(i), y(i), 0.634]);
    }
    uvq(b, [-0.04, 1.8, 0.636], [0.04, 1.8, 0.636], [0.062, 1.925, 0.636], [-0.062, 1.925, 0.636]);
    for (const [x, y, q] of [[-0.2, 1.86, 0.028], [-0.13, 1.82, 0.018], [0.2, 1.85, 0.028], [0.14, 1.89, 0.018]]) uvq(b, [x, y - q, 0.636], [x + q * 0.8, y, 0.636], [x, y + q * 1.6, 0.636], [x - q * 0.8, y, 0.636]); // prettier-ignore
  },
  // folding table with four plastic stools and a caddy of sauces
  table: (b) => {
    b.ink(0xb9bdbf, KIT.plain).box(0, 0.7, 0.75, 0.9, 0.03, 0.7);
    b.ink(0x7b7f82, KIT.plain);
    for (const x of [-0.4, 0.4]) for (const z of [0.45, 1.05]) b.rod([x, 0, z], [x * 0.9, 0.7, z], 0.014, 0.014, 3);
    b.ink(W1, KIT.plain);
    for (const [x, z] of [[-0.78, 0.6], [0.78, 0.95], [-0.2, 1.42], [0.62, 0.35]]) b.loft([[0.17, 0], [0.13, 0.4], [0.15, 0.43], [0.001, 0.43]], 7, x, 0, z); // prettier-ignore
    b.ink(0x9c1d14, KIT.plain).box(-0.1, 0.73, 0.65, 0.07, 0.17, 0.07);
    b.ink(0xd8d2c0, KIT.plain).box(0.03, 0.73, 0.66, 0.12, 0.09, 0.09);
    b.ink(0x2c6b34, KIT.plain).box(0.2, 0.73, 0.85, 0.08, 0.13, 0.08);
  },
  // tyres in two piles and a pair of gas cylinders
  tyres: (b) => {
    b.ink(0x1a1a1b, KIT.plain);
    for (const [x, z, n] of [[-0.45, 0.36, 5], [0.2, 0.4, 3]]) // prettier-ignore
      for (let i = 0; i < n; i++) b.loft([[0.19, i * 0.19], [0.31, i * 0.19 + 0.03], [0.31, i * 0.19 + 0.15], [0.19, i * 0.19 + 0.18]], 9, x + (i % 2) * 0.03, 0, z); // prettier-ignore
    b.ink(W1, KIT.plain);
    for (const x of [0.68, 0.98]) b.loft([[0.14, 0], [0.145, 0.6], [0.1, 0.72], [0.04, 0.76], [0.08, 0.78], [0.08, 0.88]], 8, x, 0, 0.3); // prettier-ignore
  },
  // clothes hung in two rows on a steel grid
  rack: (b) => {
    const U = (n, o) => [
      [o, 0],
      [o + n, 0],
      [o + n, 1],
      [o, 1],
    ];
    b.ink(0xa2a5a8, KIT.plain);
    for (const x of [-0.8, 0.8]) {
      b.rod([x, 0, 0.3], [x, 2.02, 0.3], 0.016, 0.016, 4);
      b.rod([x, 0.03, 0.05], [x, 0.03, 0.6], 0.016, 0.016, 3);
    }
    for (const y of [2, 1.06]) b.rod([-0.8, y, 0.3], [0.8, y, 0.3], 0.014, 0.014, 3);
    b.ink(0x808080, KIT.cloth);
    for (const [y, z, o] of [
      [1.08, 0.33, 0],
      [1.08, 0.24, 9],
      [0.12, 0.35, 20],
      [0.12, 0.26, 31],
    ])
      // prettier-ignore
      uvq(b, [-0.76, y, z], [0.76, y, z], [0.76, y + 0.92, z], [-0.76, y + 0.92, z], U(4, o));
  },
  // two dress forms in the doorway
  dummies: (b) => {
    for (const [x, z] of [
      [-0.38, 0.32],
      [0.36, 0.42],
    ]) {
      // prettier-ignore
      b.ink(0x3a3c3e, KIT.plain).rod([x, 0, z], [x, 0.6, z], 0.018, 0.018, 4).box(x, 0, z, 0.3, 0.03, 0.3);
      b.ink(W1, KIT.plain).loft([[0.25, 0.42], [0.18, 0.82], [0.125, 1.04], [0.165, 1.26], [0.17, 1.38], [0.05, 1.48]], 9, x, 0, z); // prettier-ignore
      b.ink(0xc8a68a, KIT.plain).loft([[0.045, 1.46], [0.05, 1.54], [0.09, 1.64], [0.08, 1.74], [0.01, 1.79]], 7, x, 0, z); // prettier-ignore
    }
  },
  // kitchen flue climbing a party wall: one metre of pipe, stretched to length, and its cowl
  duct: (b) => b.ink(0xb4b8ba, KIT.steel).loft([[0.19, 0], [0.19, 1]], 10, 0, 0, 0.3), // prettier-ignore
  cowl: (b) => {
    b.ink(0xb4b8ba, KIT.steel).loft([[0.19, 0], [0.23, 0.02], [0.23, 0.1], [0.19, 0.12], [0.19, 0.3]], 10, 0, 0, 0.3); // prettier-ignore
    b.loft([[0.14, 0.3], [0.14, 0.42], [0.36, 0.42], [0.02, 0.6]], 10, 0, 0, 0.3); // prettier-ignore
  },
  // front fence of a house: 2.4 m of low wall with bars on it and a pillar at one end
  fence: (b) => {
    b.ink(W1, KIT.plain).box(0, 0, 0, 2.4, 0.72, 0.12).box(0, 0.72, 0, 2.42, 0.05, 0.18);
    b.box(-1.2, 0, 0, 0.24, 1.72, 0.24).box(-1.2, 1.72, 0, 0.32, 0.06, 0.32);
    uvq(b.ink(0x2b2f31, KIT.bars), [-1.08, 0.77, 0], [1.2, 0.77, 0], [1.2, 1.58, 0], [-1.08, 1.58, 0], [[0, 0], [2.28, 0], [2.28, 0.81], [0, 0.81]]); // prettier-ignore
    b.ink(0x2b2f31, KIT.plain).box(0.06, 1.56, 0, 2.28, 0.04, 0.04);
  },
  // sliding steel gate, 3.4 m, sheeted to waist height; it has been pushed open, along the inside of the fence
  gate: (b) => {
    b.ink(0x8f8b82, KIT.plain);
    for (const x of [-1.76, 1.76]) b.box(x, 0, 0, 0.27, 1.8, 0.27).box(x, 1.8, 0, 0.35, 0.06, 0.35);
    b.ink(0x4a4a48, KIT.steel).box(LEAF / 2, 0, LEAF_Z, 3.4 + LEAF, 0.05, 0.05); // the rail it runs on
    b.ink(W1, KIT.plain).box(LEAF, 0.08, LEAF_Z, 3.4, 0.72, 0.04);
    for (const y of [0.05, 0.8, 1.66]) b.box(LEAF, y, LEAF_Z, 3.4, 0.05, 0.06);
    for (const x of [-1.68, 0, 1.68]) b.box(LEAF + x, 0.05, LEAF_Z, 0.05, 1.64, 0.06);
    uvq(b.ink(W1, KIT.bars), [LEAF - 1.7, 0.85, LEAF_Z], [LEAF + 1.7, 0.85, LEAF_Z], [LEAF + 1.7, 1.66, LEAF_Z], [LEAF - 1.7, 1.66, LEAF_Z], [[0, 0], [3.4, 0], [3.4, 0.81], [0, 0.81]]); // prettier-ignore
  },
  // wind-driven roof ventilator
  vent: (b) => {
    b.ink(0x9ea2a5, KIT.steel).loft([[0.2, -0.3], [0.2, 0.16], [0.32, 0.3], [0.34, 0.44], [0.2, 0.6], [0.01, 0.63]], 9); // prettier-ignore
  },
  // upright lightbox on a bracket: 1 x 4 units, letters on both faces
  sign: (b) => {
    const h = 4,
      z0 = 0.35,
      z1 = 1.35,
      t = 0.09,
      f = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
    uvq(b.ink(0x808080, KIT.sign), [t, 0, z1], [t, 0, z0], [t, h, z0], [t, h, z1], f);
    uvq(b, [-t, 0, z0], [-t, 0, z1], [-t, h, z1], [-t, h, z0], f);
    b.ink(0x4a4c4e, KIT.plain);
    uvq(b, [-t, 0, z1], [t, 0, z1], [t, h, z1], [-t, h, z1]);
    uvq(b, [t, 0, z0], [-t, 0, z0], [-t, h, z0], [t, h, z0]);
    uvq(b, [-t, h, z1], [t, h, z1], [t, h, z0], [-t, h, z0]);
    uvq(b, [-t, 0, z0], [t, 0, z0], [t, 0, z1], [-t, 0, z1]);
    for (const y of [0.3, h - 0.3]) b.box(0, y, 0.18, 0.06, 0.06, 0.36);
  },
};
const COLORS = {
  canvas: [
    [0.42, 0.04, 0.03],
    [0.03, 0.16, 0.09],
    [0.03, 0.09, 0.3],
    [0.5, 0.2, 0.02],
    [0.45, 0.33, 0.06],
    [0.3, 0.05, 0.12],
    [0.02, 0.22, 0.26],
    [0.32, 0.3, 0.26],
  ],
  tin: [
    [0.42, 0.43, 0.42],
    [0.36, 0.36, 0.34],
    [0.1, 0.22, 0.34],
    [0.12, 0.27, 0.19],
    [0.4, 0.16, 0.09],
    [0.48, 0.47, 0.42],
    [0.3, 0.2, 0.14],
  ],
  concrete: [
    [0.42, 0.4, 0.36],
    [0.34, 0.33, 0.3],
    [0.5, 0.48, 0.43],
    [0.38, 0.38, 0.36],
  ],
  pots: [
    [0.32, 0.13, 0.07],
    [0.5, 0.5, 0.48],
    [0.06, 0.12, 0.3],
    [0.14, 0.13, 0.12],
  ],
  tanks: [
    [0.62, 0.64, 0.66],
    [0.66, 0.67, 0.68],
    [0.55, 0.57, 0.6],
  ],
  drums: [
    [0.05, 0.16, 0.36],
    [0.45, 0.42, 0.34],
    [0.06, 0.24, 0.14],
    [0.5, 0.5, 0.48],
  ],
  dishes: [
    [0.5, 0.06, 0.03],
    [0.5, 0.33, 0.03],
    [0.3, 0.31, 0.32],
    [0.12, 0.12, 0.13],
    [0.5, 0.19, 0.03],
  ],
  stools: [
    [0.55, 0.03, 0.02],
    [0.02, 0.1, 0.42],
    [0.03, 0.26, 0.12],
    [0.5, 0.5, 0.48],
  ],
  dress: [
    [0.5, 0.04, 0.1],
    [0.04, 0.16, 0.34],
    [0.55, 0.36, 0.06],
    [0.5, 0.48, 0.44],
    [0.22, 0.04, 0.2],
    [0.02, 0.02, 0.025],
  ],
  heads: [
    [0.9, 0.05, 0.04],
    [0.04, 0.22, 0.9],
    [0.05, 0.6, 0.25],
    [0.95, 0.45, 0.05],
  ],
  bars: [
    [0.45, 0.45, 0.43],
    [0.08, 0.08, 0.08],
    [0.1, 0.2, 0.15],
    [0.36, 0.34, 0.3],
  ],
};
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
const PAINT = [
  [0.74, 0.69, 0.56],
  [0.72, 0.58, 0.38],
  [0.64, 0.64, 0.61],
  [0.8, 0.64, 0.36],
  [0.5, 0.7, 0.55],
  [0.78, 0.54, 0.47],
  [0.44, 0.63, 0.74],
  [0.79, 0.78, 0.73],
  [0.74, 0.7, 0.46],
  [0.48, 0.47, 0.45],
  [0.68, 0.44, 0.28],
  [0.71, 0.62, 0.55],
  [0.33, 0.58, 0.55],
]; // house_paint() in low.js

// range in metres, room for copies, whether it throws a shadow
const SPEC = {
  stain: [110, 1500, false],
  ac: [150, 4000, false],
  awning: [420, 2600, true],
  leanto: [420, 1600, true],
  cage: [190, 1800, false],
  balcony: [420, 2600, true],
  railing: [300, 1600, true],
  ledge: [520, 2600, true],
  tank: [340, 1200, true],
  drum: [260, 1000, true],
  dish: [230, 1400, false],
  aerial: [240, 1600, false],
  shed: [850, 4200, true],
  deck: [700, 2400, true],
  washing: [170, 1200, false],
  plant: [150, 3000, false],
  sign: [520, 1700, true],
  duct: [320, 700, true],
  cowl: [160, 700, false],
  vent: [250, 1500, false],
  fence: [210, 2600, true],
  gate: [210, 700, false],
  // goods outside the shops
  fruit: [130, 160, true],
  shelf: [120, 220, false],
  cartons: [130, 300, true],
  fridge: [130, 260, false],
  table: [120, 220, true],
  tyres: [120, 140, false],
  rack: [120, 200, false],
  dummies: [120, 120, false],
};
const WARES = new Set(['fruit', 'shelf', 'cartons', 'fridge', 'table', 'tyres', 'rack', 'dummies']);
// what each kind of shop puts out, in the order of ROOMS in shopart.js: noodles, pharmacy, gold, tailor, hardware, phones, grocery, massage,
// home, garage, cafe, store, herbs, clothes, karaoke, clinic
const OUTSIDE = [
  ['table', 'table', 'fridge'],
  [],
  [],
  ['dummies', 'dummies', 'rack'],
  ['shelf', 'cartons', 'tyres'],
  ['fridge'],
  ['fruit', 'fridge', 'cartons', 'shelf'],
  [],
  ['cartons'],
  ['tyres'],
  ['table', 'fridge'],
  ['cartons', 'shelf'],
  ['fruit', 'shelf', 'cartons'],
  ['rack', 'rack', 'dummies'],
  [],
  [],
];
const TINT = { fruit: 'pots', cartons: 'dress', fridge: 'heads', table: 'stools', tyres: 'stools', dummies: 'dress' };
const prop = {},
  near = 480;
let far = near;

// ---- what stands where ----
// The streets of bars and rooms to let (Khao San Road; Bangla Road is built by hand): every house along them has its upright signs, lit until late
const BARS = CLOSED.filter((c) => c.id === 'khaosan').map((c) => c.line);
const inBars = (x, z) => {
  const E = x + O.x,
    N = -(z + O.z);
  return BARS.some((L) => {
    if (Math.hypot(L[0] - E, L[1] - N) > 700) return false;
    for (let i = 2; i < L.length; i += 2) {
      const ex = L[i] - L[i - 2],
        ey = L[i + 1] - L[i - 1],
        t = Math.max(0, Math.min(1, ((E - L[i - 2]) * ex + (N - L[i - 1]) * ey) / (ex * ex + ey * ey)));
      if (Math.hypot(L[i - 2] + ex * t - E, L[i - 1] + ey * t - N) < 17) return true;
    }
    return false;
  });
};
const NIGHTS = [15, 8, 0, 15, 3, 10, 9, 15, 11, 4, 0, 8]; // bar, rooms, massage, hotel, seafood, coffee, tailor, karaoke in TALL of shopart.js
const nearYaowarat = (x, z) => YAOWARAT.some(([a, b]) => Math.hypot(a - x, b + z) < 75);
// Every low building of a cell: { x, z, L, W, c, n } or its walls; H: height of the wall, hr: rise of the roof, k, st: kind and style
// (js/th/houses/rules.js), y: height of its floor, front(face): does this wall look on to the street?
function* buildings(cell, D) {
  const x0 = GX + cell.cx * S,
    z0 = -(GY + cell.cy * S),
    yaoCell = YAOWARAT.some(([a, b]) => a > x0 - 75 && a < x0 + S + 75 && -b < z0 + 75 && -b > z0 - S - 75);
  if (D.a)
    for (let i = 0; i < D.a.length; i += 4) {
      const { k, st, typed, fronts } = read(D.b[i + 3]),
        ax = D.a[i],
        ay = D.a[i + 1];
      if (k > 2.5 && k !== 5 && !(k < 7 && yaoCell && nearYaowarat(x0 + (ax / 65535) * S, z0 - (ay / 65535) * S))) continue;
      const ab = D.b[i],
        s = seedOf(ax, ay, ab),
        L = D.a[i + 2] / 50,
        W = D.a[i + 3] / 50,
        an = (ab / 65535) * 3.14159265,
        f = form(k, st, s, L, W, D.b[i + 1] / 20);
      yield { x: x0 + (ax / 65535) * S, z: z0 - (ay / 65535) * S, y: D.ag ? D.ag[i / 2] : 0, L, W, H: f.wt, foot: f.foot, k, st, typed, s, hr: f.hr, c: Math.cos(an), n: Math.sin(an), front: (face) => (typed ? (fronts >> face) & 1 : isFront(true, face, L, W)) }; // prettier-ignore
    }
  if (D.poly) {
    const { p, n, a, ag } = D.poly,
      mx = x0 + S / 2,
      mz = z0 - S / 2,
      N = a.length / 5;
    let v = 0;
    while (v < N) {
      const walls = [],
        y = ag ? ag[v * 2] : 0,
        { k, st, typed, s } = readPoly(a[v * 5 + 3]);
      let H = 0,
        sx = 0,
        sz = 0;
      while (v < N && n[v * 3 + 1] < 0.5) {
        const A = [p[v * 3] + mx, p[v * 3 + 2] + mz],
          B = [p[v * 3 + 6] + mx, p[v * 3 + 8] + mz];
        H = a[v * 5 + 4];
        walls.push({ A, B, nx: n[v * 3], nz: n[v * 3 + 2], l: a[v * 5 + 1], front: !typed || readPoly(a[v * 5 + 3]).front });
        walls.at(-1).rear = !walls.at(-1).front && a[v * 5 + 1] > REAR;
        sx += (A[0] + B[0]) / 2;
        sz += (A[1] + B[1]) / 2;
        v += 4;
      }
      while (v < N && n[v * 3 + 1] > 0.5) v++;
      if (walls.length && (k < 3 || k === 5 || (k < 7 && yaoCell && walls.some((w) => nearYaowarat(...w.A)))))
        yield { x: sx / walls.length, z: sz / walls.length, y, walls, H, k, st, typed, s, hr: 0, poly: true };
    }
  }
}
// the four walls of a box in the order the shader numbers them
const boxWalls = (b) =>
  [
    [b.c, -b.n, b.L, b.W],
    [-b.c, b.n, b.L, b.W],
    [b.n, b.c, b.W, b.L],
    [-b.n, -b.c, b.W, b.L],
  ].map(([nx, nz, d, l], face) => ({
    x: b.x + (nx * d) / 2,
    z: b.z + (nz * d) / 2,
    nx,
    nz,
    l,
    face,
    front: b.front(face),
    rear: !b.front(face) && (b.front(face ^ 1) || l > REAR),
  }));
const inside = (b, x, z) => {
  if (b.poly) {
    let c = false;
    for (const { A, B } of b.walls) if (A[1] > z !== B[1] > z && x < ((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]) c = !c;
    return c;
  }
  const dx = x - b.x,
    dz = z - b.z;
  return Math.abs(dx * b.c - dz * b.n) < b.L / 2 && Math.abs(dx * b.n + dz * b.c) < b.W / 2;
};
class Grid {
  constructor(k) {
    this.k = k;
    this.m = new Map();
  }
  put(x0, z0, x1, z1, o) {
    const k = this.k;
    for (let i = Math.floor(x0 / k); i <= Math.floor(x1 / k); i++)
      for (let j = Math.floor(z0 / k); j <= Math.floor(z1 / k); j++) {
        const q = i * 100003 + j;
        (this.m.get(q) || this.m.set(q, []).get(q)).push(o);
      }
  }
  at(x, z) {
    return this.m.get(Math.floor(x / this.k) * 100003 + Math.floor(z / this.k)) || [];
  }
}
const NCH = 5,
  CH = S / NCH; // a cell is dressed in 25 chunks of 250 m
const known = new Map(); // cell key -> { cell, D, chunks, grid, roads, done }
const chunkOf = (cell, x, z) => {
  const at = (v) => Math.min(NCH - 1, Math.max(0, Math.floor(v / CH)));
  return at(-(GY + cell.cy * S) - z) * NCH + at(x - GX - cell.cx * S);
};
function survey(r) {
  const { cell, D } = r,
    x0 = GX + cell.cx * S,
    z1 = -(GY + cell.cy * S);
  r.chunks = Array.from({ length: NCH * NCH }, () => []);
  r.grid = new Grid(20);
  for (const b of buildings(cell, D)) {
    r.chunks[chunkOf(cell, b.x, b.z)].push(b);
    if (b.poly) {
      const X = b.walls.flatMap((w) => [w.A[0], w.B[0]]),
        Z = b.walls.flatMap((w) => [w.A[1], w.B[1]]);
      b.box = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
      r.grid.put(...b.box, b);
    } else {
      const ex = (Math.abs(b.c) * b.L + Math.abs(b.n) * b.W) / 2,
        ez = (Math.abs(b.n) * b.L + Math.abs(b.c) * b.W) / 2;
      r.grid.put(b.x - ex, b.z - ez, b.x + ex, b.z + ez, b);
    }
  }
  r.roads = new Grid(30);
  const cx = x0 + S / 2,
    cz = z1 - S / 2;
  for (const o of [...(D.cars || []), ...(D.lanes || [])])
    if (o.c < 7 && !o.h)
      for (let i = 1; i < o.x.length; i++) {
        const a = [o.x[i - 1] + cx, cz - o.y[i - 1], o.x[i] + cx, cz - o.y[i], o.w / 2, o.c];
        r.roads.put(
          Math.min(a[0], a[2]) - 16,
          Math.min(a[1], a[3]) - 16,
          Math.max(a[0], a[2]) + 16,
          Math.max(a[1], a[3]) + 16,
          a,
        );
      }
}
// distance from a point on a wall to the kerb of a street it looks on to, or 99
export function street(r, x, z, nx, nz) {
  let best = 99,
    cls = 9;
  for (const [ax, az, bx, bz, hw, c] of r.roads.at(x, z)) {
    const ex = bx - ax,
      ez = bz - az,
      l2 = ex * ex + ez * ez || 1,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)),
      dx = ax + ex * t - x,
      dz = az + ez * t - z,
      d = Math.hypot(dx, dz);
    if (d > 0.5 && (dx * nx + dz * nz) / d < 0.55) continue;
    if (d - hw < best) ((best = d - hw), (cls = c));
  }
  return [best, cls];
}
export const hit = (r, x, z) => r.grid.at(x, z).find((b) => inside(b, x, z)); // the building standing on a point, if any
export const wallsOf = (b) =>
  b.poly
    ? b.walls.map((w) => ({
        x: (w.A[0] + w.B[0]) / 2,
        z: (w.A[1] + w.B[1]) / 2,
        nx: w.nx,
        nz: w.nz,
        l: w.l,
        face: 0,
        front: w.front,
      }))
    : boxWalls(b);
const blocked = (r, self, x, z) => r.grid.at(x, z).some((b) => b !== self && inside(b, x, z));

function dressWall(r, b, w, out) {
  const { x, z, nx, nz, l, face } = w,
    H = b.H,
    town = inTown(x, z),
    sells = !b.typed || shops(b.k, b.st);
  if (l < 2.6 || H < 3) return;
  const yaw = Math.atan2(nx, nz),
    tx = nz,
    tz = -nx;
  const put = (name, u, y, o, sx, sy, sz, kind, c, seed, turn = 0) =>
    out[name].push(x + tx * u + nx * o, y, z + tz * u + nz * o, yaw + turn, sx, sy, sz, kind, c[0], c[1], c[2], seed);
  if (!w.front && !(H < 34 && onYaowarat(x, z, nx, nz))) {
    // a party wall gets a condenser or two and nothing else
    if (H > 5 && !blocked(r, b, x + nx * 1.2, z + nz * 1.2)) {
      const key = unitKey(b.s, l, face, 77);
      if (w.rear) {
        // one below the bathroom window of whoever has one, side() in js/th/houses/shops.js
        const { n, bw, g, fh } = lay(l, H);
        for (let i = 0; i < n; i++)
          for (let j = 0; g + j * fh < H - 2 && fh > 2.2; j++) {
            const q = i * 7 + j;
            if (rnd(key, q + 60) > 0.4) continue;
            put('ac', -l / 2 + (i + 1) * bw - 0.85, g + j * fh + 0.95, 0, 1, 1, 1, 0, W1, rnd(key, q + 61));
            put(
              'stain',
              -l / 2 + (i + 1) * bw - 0.85,
              g + j * fh + 0.95,
              0.012,
              1,
              1.4 + 2.4 * rnd(key, q + 62),
              1,
              0,
              W1,
              rnd(key, q + 63),
            );
          }
      } else
        for (let i = 0; i < 2; i++)
          if (rnd(key, i) < 0.45) {
            const at = (rnd(key, i + 5) - 0.5) * l * 0.8,
              k = Math.round((at + l / 2) / 3.7) * 3.7, // in the country between two windows, side() in js/th/houses/shops.js
              u = away.value && l > 5 ? Math.min(Math.max(k, 0.6), l - 0.6) - l / 2 : at,
              y = 2.6 + Math.floor(rnd(key, i + 9) * (H - 3));
            put('ac', u, y, 0, 1, 1, 1, 0, W1, rnd(key, i + 3));
            put('stain', u, y, 0.012, 1, Math.min(y, 1.6 + 2.2 * rnd(key, i + 7)), 1, 0, W1, rnd(key, i + 3));
          }
      if (H > 7 && rnd(key, 40) < 0.2) {
        const u = (rnd(key, 41) - 0.5) * l * 0.7,
          y = 2.7 + rnd(key, 42) * 2;
        put('duct', u, y, 0, 1, H + 0.9 - y, 1, 0, W1, rnd(key, 43));
        put('cowl', u, H + 0.9, 0, 1, 1, 1, 0, W1, rnd(key, 43));
      }
    }
    return;
  }
  const { n, bw, g, m, fh } = lay(l, H),
    same = rnd(unitKey(b.s, l, face, 0), 30) < 0.5,
    [kerb, cls] = street(r, x, z, nx, nz),
    street_ = kerb < 13;
  const K0 = unitKey(b.s, l, face, 0);
  if (street_ && H > 5.5 && l > 3.2 && rnd(K0, 31) < 0.42)
    put('ledge', 0, g + 0.13, 0, l, 0.13, 0.55 + rnd(K0, 32) * 0.7, 0, pick(COLORS.concrete, rnd(K0, 33)), 0);
  const bars = street_ && H > 3.9 && inBars(x, z);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * bw - l / 2,
      key = unitKey(b.s, l, face, i),
      R = (q) => rnd(key, q),
      first = sells ? owner(b.s, l, face, i, n, H) : -1, // two bays with one shop and one board
      own = first < 0 ? R : (q) => rnd(unitKey(b.s, l, face, first), q);
    if (blocked(r, b, x + tx * u + nx * 1.1, z + tz * u + nz * 1.1)) continue;
    const style = upperStyle(R(3), town, H, b.st),
      paint = PAINT[Math.floor(R(1) * 13)].map((c) => c * (0.82 + 0.2 * R(2)));
    const top = Math.min(2.95, g - 0.45),
      free = kerb > 0.4;
    if (bars)
      for (let q = 0, y = Math.max(2.9, Math.min(g, 3.6)) + R(110) * 0.5; q < 3 && y + 1.6 < H + 1.2; q++) {
        const h = Math.min(H + 1.2 - y, 2 + R(111 + q) * 2.2);
        if (q < 1 || R(114 + q) < 0.6)
          put('sign', u - bw / 2 + 0.2 + (q & 1) * 0.5, y, 0, 1.2, h / 4, Math.max(0.62, h / 4), NIGHTS[Math.floor(R(117 + q) * 12)] + 32, W1, 0.13 + 0.8 * R(120 + q)); // prettier-ignore
        y += h + 0.25;
      }
    // over the shop door
    if (street_ && g > 3.4 && sells) {
      let ty = Math.floor(own(22) * 16);
      if (town && ty === 11) ty = own(23) < 0.5 ? 2 : 12;
      put('spill', u, 0.2, 0, bw - 0.34, 1, 4.5, ty, W1, own(21));
      const deep = Math.min(1.1 + R(40) * 1.1, Math.max(0.8, kerb + 0.5));
      if (R(41) < 0.36) put('awning', u, top - 0.42, 0.02, bw - 0.12, 1, deep, 0, pick(COLORS.canvas, R(42)), R(43));
      else if (R(41) < 0.5) put('leanto', u, top - 0.36, 0.02, bw - 0.02, 1, deep, 0, pick(COLORS.tin, R(42)), R(43));
      if (!bars && first < 0 && R(44) < (cls < 4 ? 0.4 : 0.22) && H > 7.5) {
        // upright sign at the party wall, its kind matched to the shop below
        const h = Math.min(H - g - 0.6, 2.2 + R(45) * 2.4),
          sh = Math.floor(R(22) * 16),
          kind = [10, 1, 2, 11, 14, 13, 12, 0, 8, 9, 9, 3, 12, 6, 4, 7][sh];
        put(
          'sign',
          u - bw / 2 + 0.2,
          g + 0.5 + R(46) * Math.max(0, H - g - 0.8 - h),
          0,
          h / 4 > 0.75 ? 1.1 : 1,
          h / 4,
          h / 4,
          kind + 16 * TURN[sh],
          W1,
          R(47),
        );
      }
      const wares = OUTSIDE[ty];
      let taken = 0;
      if (kerb > 1 && wares.length && R(90) < 0.85) {
        // one or two things, clear of the middle of the doorway
        const two = R(91) < 0.45 && bw > 3.7;
        for (let q = 0; q < (two ? 2 : 1); q++) {
          const what = wares[(Math.floor(rnd(K0, 90) * 6) + i + q + (R(92) < 0.3 ? 1 : 0)) % wares.length],
            at_ = R(94) < 0.5 === (q === 0) ? -1 : 1;
          put(
            what,
            u + at_ * (bw / 2 - (what === 'fridge' ? 0.42 : 1.02)),
            0,
            0.12,
            1,
            1,
            1,
            R(95 + q),
            pick(COLORS[TINT[what]] || [W1], R(97 + q)),
            own(21) + TURN[ty], // the whole number: with which trades it shuts
          );
          taken |= at_ < 0 ? 1 : 2;
        }
      }
      if (free && !taken && R(48) < 0.5) {
        const k = 1 + Math.floor(R(49) * 3);
        for (let q = 0; q < k; q++) {
          const s = 0.7 + R(50 + q) * 0.7;
          put(
            'plant',
            u + (q % 2 ? -1 : 1) * (bw / 2 - 0.35 - 0.4 * (q >> 1)),
            0,
            0.35 + R(55 + q) * 0.2,
            s,
            s,
            s,
            0,
            pick(COLORS.pots, R(60 + q)),
            R(65 + q),
            R(70 + q) * 6,
          );
        }
      }
    }
    for (let j = 1; j <= m; j++) {
      const y = g + (j - 1) * fh,
        q = 100 + j * 30;
      if (fh < 2.4) break;
      // balconies pushed out over the street
      let out_ = 0;
      const board = first >= 0 && j === 1; // the big board hangs before the foot of this floor
      if (style === 1 && !town && R(80) < 0.6 && !board) {
        out_ = 0.7 + R(81) * 0.4;
        put(R(82) < 0.6 ? 'balcony' : 'railing', u, y + 0.02, 0, bw - 0.24, 1, out_, 0, paint, R(83));
      }
      if (style === 1) {
        if (R(q) < 0.45)
          put(
            'washing',
            u + (R(q + 1) - 0.5) * 0.5,
            y + 2.15,
            out_ ? out_ - 0.25 : -0.3,
            Math.min(1, (bw - 0.5) / 2.5),
            1,
            1,
            0,
            W1,
            R(q + 2),
          );
        if (R(q + 3) < 0.4) {
          const s = 0.5 + R(q + 4) * 0.35;
          put(
            'plant',
            u + (R(q + 5) - 0.5) * (bw - 1),
            y + (out_ ? 0.98 : 0.92),
            out_ ? out_ - 0.05 : -0.02,
            s,
            s,
            s,
            0,
            pick(COLORS.pots, R(q + 6)),
            R(q + 7),
          );
        }
        if (R(q + 8) < 0.45)
          put(
            'ac',
            u + (R(q + 9) < 0.5 ? -1 : 1) * (bw / 2 - 0.75),
            y + (out_ ? 0.1 : 1.9),
            out_ ? out_ + 0.02 : -1.1,
            1,
            1,
            1,
            0,
            W1,
            R(q + 10),
          );
        continue;
      }
      if (style === 5) continue;
      const cage = (style === 0 || style === 4) && R(84) < 0.34 && bw > 3.3;
      if (cage && (same || R(q + 11) < 0.7)) {
        put(
          'cage',
          u,
          y + 0.86,
          0,
          (bw - 0.5) / 2.9,
          Math.min(1, (fh - 1.2) / 1.75),
          0.8 + R(85) * 0.4,
          0,
          pick(COLORS.bars, R(86)),
          R(87),
        );
        if (R(q + 12) < 0.5) {
          const s = 0.45 + R(q + 13) * 0.25;
          put('plant', u + (R(q + 14) - 0.5) * 1.6, y + 0.88, 0.26, s, s, s, 0, pick(COLORS.pots, R(q + 15)), R(q + 16));
        }
      }
      if (R(q + 17) < (style === 4 ? 0.3 : 0.62) && !board) {
        const side = R(18) < 0.5 ? -1 : 1;
        put(
          'ac',
          u + side * (bw / 2 - 0.68 - R(q + 18) * 0.5),
          y + (style === 2 || style === 6 ? 0.1 : 0.22),
          cage ? 0.02 : -0.16,
          1,
          1,
          1,
          0,
          W1,
          R(q + 19),
        );
      }
    }
  }
}
function dressRoof(r, b, out) {
  if (b.H < 5 && b.k !== 5) return;
  const key = unitKey(b.s, b.poly ? b.walls[0].l : b.L, 9, 1),
    R = (q) => rnd(key, q);
  if (b.hr > 0) {
    // sheeted gables: ventilators either side of the ridge, an aerial or two
    if (b.poly || b.L < 7 || b.W < 5) return;
    const n = Math.min(12, Math.floor(b.L / (b.k === 5 ? 6 : 5))),
      many = b.k === 5 ? 0.75 : 0.3;
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * b.L,
        w = (R(i + 60) < 0.5 ? -1 : 1) * Math.min(1.2, b.W * 0.12),
        y = b.H + b.hr * (1 - Math.abs(w) / (b.W / 2)),
        x = b.x + b.c * u + b.n * w,
        z = b.z - b.n * u + b.c * w,
        s = 0.9 + R(i + 80) * 0.5;
      if (R(40) < many && R(i + 100) < 0.8) out.vent.push(x, y, z, R(i + 120) * 6, s, s, s, 0, 1, 1, 1, R(i + 140));
      else if (b.k !== 5 && R(i + 160) < 0.16) out.aerial.push(x, y - 0.2, z, R(i + 180) * 6, 0.9, 0.7, 0.9, 0, 1, 1, 1, 0.5);
    }
    return;
  }
  if (b.k === 5) return;
  const put = (name, x, z, yaw, sx, sy, sz, c, seed) => out[name].push(x, b.H, z, yaw, sx, sy, sz, 0, c[0], c[1], c[2], seed);
  const thing = (x, z, yaw, q) => {
    const k = R(q);
    if (k < 0.34) put('tank', x, z, yaw, 1, 0.9 + R(q + 1) * 0.3, 1, pick(COLORS.tanks, R(q + 2)), R(q + 3));
    else if (k < 0.46) put('drum', x, z, yaw, 1, 1, 1, pick(COLORS.drums, R(q + 2)), R(q + 3));
    else if (k < 0.68) put('dish', x, z, 2.9 + R(q + 1) * 0.5, 1, 1, 1, pick(COLORS.dishes, R(q + 2)), R(q + 3));
    else if (k < 0.86) put('aerial', x, z, R(q + 1) * 6, 1, 0.8 + R(q + 2) * 0.5, 1, W1, R(q + 3));
  };
  if (!b.poly) {
    const yaw = Math.atan2(b.n, b.c), // local x along the length axis
      P = (u, w) => [b.x + b.c * u + b.n * w, b.z - b.n * u + b.c * w];
    const n = Math.max(1, Math.round((b.W > 7 ? b.L : b.L * 0.5) / 7)),
      st = b.L / n;
    for (let i = 0; i < n; i++) {
      const u = -b.L / 2 + (i + 0.5) * st,
        q = 200 + i * 20,
        k = R(q);
      if (st > 3 && b.W > 3.2 && k < 0.5) {
        const w = Math.min(st * (0.55 + 0.4 * R(q + 1)), 7),
          d = Math.min(b.W * (0.5 + 0.45 * R(q + 2)), 8),
          s = R(q + 3) < 0.5 ? 1 : -1;
        put(
          k < 0.33 ? 'shed' : 'deck',
          ...P(u, (s * (b.W - d)) / 2.3),
          yaw + (s > 0 ? Math.PI : 0),
          w,
          2.3 + R(q + 4) * 0.7,
          d,
          pick(COLORS.tin, R(q + 5)),
          R(q + 6),
        );
      }
      if (R(q + 7) < 0.7) thing(...P(u + (R(q + 8) - 0.5) * st * 0.7, (R(q + 9) - 0.5) * (b.W - 1.6)), yaw, q + 10);
    }
    return;
  }
  b.walls.forEach((w, i) => {
    if (w.l < 6) return;
    const q = 200 + i * 20,
      t = 0.25 + 0.5 * R(q),
      d = 1.8 + R(q + 1) * 3,
      x = w.A[0] + (w.B[0] - w.A[0]) * t - w.nx * d,
      z = w.A[1] + (w.B[1] - w.A[1]) * t - w.nz * d,
      yaw = Math.atan2(w.nx, w.nz);
    if (!inside(b, x, z)) return;
    if (R(q + 2) < 0.35 && inside(b, x - w.nx * 2.5, z - w.nz * 2.5))
      put(
        R(q + 3) < 0.7 ? 'shed' : 'deck',
        x - w.nx,
        z - w.nz,
        yaw,
        Math.min(w.l * 0.5, 6),
        2.3 + R(q + 4) * 0.7,
        Math.min(2 * d - 0.6, 5),
        pick(COLORS.tin, R(q + 5)),
        R(q + 6),
      );
    else thing(x, z, yaw, q + 10);
  });
}
// a wall with a gate along the edge of the plot, wherever a house looks on to a street and there is room for one
function fence(r, b, w, out, R, gate) {
  if (r.cell.wild && (r.D.b?.length || 0) / 4 < TOWN) return false; // villages have their own: js/th/roadside/country.js
  const [kerb] = street(r, w.x, w.z, w.nx, w.nz);
  if (kerb < 2.4 || kerb > 11) return false;
  const off = Math.min(kerb - 1.1, 3.5 + R(1) * 2),
    len = w.l + 1.5,
    yaw = Math.atan2(w.nx, w.nz),
    P = (u) => [w.x + w.nx * off + w.nz * u, w.z + w.nz * off - w.nx * u];
  // clear of the neighbours and of every road
  for (const t of [-0.5, -0.17, 0.17, 0.5]) {
    const [x, z] = P(t * len);
    if (blocked(r, b, x, z)) return false;
    for (const [ax, az, bx, bz, hw] of r.roads.at(x, z)) {
      const ex = bx - ax,
        ez = bz - az,
        q = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
      if (Math.hypot(ax + ex * q - x, az + ez * q - z) < hw + 0.4) return false;
    }
  }
  const paint = pick(R(2) < 0.5 ? COLORS.concrete : PAINT.map((c) => c.map((v) => v * 0.8)), R(3)),
    room = gate && len > 6 ? 3.5 : 0,
    n = Math.max(1, Math.round((len - room) / 2.4)),
    st = (len - room) / n;
  const put = (name, u, sx, c, turn = 0) => {
    const [x, z] = P(u);
    out[name].push(x, 0, z, yaw + turn, sx, 0.92 + R(4) * 0.2, 1, 0, c[0], c[1], c[2], R(5));
  };
  const left = R(6) < 0.5; // which end the gate is at
  for (let i = 0; i < n; i++) put('fence', -len / 2 + (left ? room : 0) + (i + 0.5) * st, st / 2.4, paint);
  if (room) put('gate', left ? -len / 2 + room / 2 : len / 2 - room / 2, 1, pick(COLORS.bars, R(7)), left ? 0 : Math.PI); // it slides towards the fence
  return true;
}
function dressHouse(r, b, out) {
  // detached houses: a condenser on a side wall, sometimes a tank in the yard, a dish at the eaves
  if (b.poly) return;
  const key = unitKey(b.s, b.L, 5, 3),
    R = (q) => rnd(key, q);
  const beach = b.k === 1 && b.st >= S1.HUT; // no wall round a hut on the sand, no machine on it
  let gate = R(60) < 0.9,
    lamp = b.st === S1.BAR || R(70) < 0.72; // by the door, or under the floor of a house on posts: as in js/th/houses/homes.js
  boxWalls(b).forEach((w, i) => {
    !beach && fence(r, b, w, out, (q) => R(100 + i * 20 + q), gate) && (gate = false);
    const bays = Math.max(1, Math.floor(w.l / 3.5 + 0.5));
    if (w.front && lamp && w.l / bays > 1.5) {
      const q = ((Math.floor(bays / 2) + 0.5) / bays - 0.5) * w.l,
        on = b.foot > 1.2 ? -1 : 1; // 10: warm, as before a café
      lamp = false;
      out.spill.push(
        w.x + w.nz * q,
        0.2,
        w.z - w.nx * q,
        Math.atan2(w.nx * on, w.nz * on),
        on < 0 || (beach && b.st === S1.BAR) ? 4 : 1.8,
        1,
        4.5,
        10,
        1,
        1,
        1,
        0.1,
      );
    }
    if (beach || R(i) > 0.34 || blocked(r, b, w.x + w.nx * 1.2, w.z + w.nz * 1.2)) return;
    // on the piece of wall between two windows, each in the middle of its bay
    const u =
        bays > 1 ? ((1 + Math.floor(R(i + 5) * (bays - 1))) / bays - 0.5) * w.l : (R(i + 5) < 0.5 ? -1 : 1) * (w.l / 2 - 0.6),
      yaw = Math.atan2(w.nx, w.nz),
      x = w.x + w.nz * u,
      z = w.z - w.nx * u;
    const foot = b.foot > 1.2 ? b.foot : 0, // a house on posts has no wall below
      up = b.H - foot > 5 && R(i + 9) < 0.6;
    if (w.front && !up) return; // there are the door and the porch
    out.ac.push(x, foot + (up ? 3.3 : 0.3), z, yaw, 1, 1, 1, 0, 1, 1, 1, R(i + 13));
    if (up)
      out.stain.push(
        x + Math.sin(yaw) * 0.012,
        foot + 3.3,
        z + Math.cos(yaw) * 0.012,
        yaw,
        1,
        1.6 + 1.5 * R(i + 15),
        1,
        0,
        1,
        1,
        1,
        R(i + 13),
      );
    if (w.front || foot) return;
    if (R(i + 17) < 0.5) {
      const s = 0.9 + R(i + 21);
      out.plant.push(
        x + w.nx * 0.7 + w.nz * 1.6,
        0,
        z + w.nz * 0.7 - w.nx * 1.6,
        R(i + 25) * 6,
        s,
        s,
        s,
        0,
        ...pick(COLORS.pots, R(i + 29)),
        R(i + 33),
      );
    }
    if (R(i + 37) < 0.22)
      out.tank.push(
        x + w.nx * 0.9 - w.nz * 1.8,
        0,
        z + w.nz * 0.9 + w.nx * 1.8,
        yaw,
        0.9,
        0.85,
        0.9,
        0,
        ...pick(COLORS.tanks, R(i + 41)),
        0.5,
      );
  });
  if (R(50) < 0.3)
    out.dish.push(
      b.x + b.c * b.L * 0.4 + b.n * b.W * 0.5,
      b.H,
      b.z - b.n * b.L * 0.4 + b.c * b.W * 0.5,
      3,
      0.7,
      0.7,
      0.7,
      0,
      ...pick(COLORS.dishes, R(51)),
      0.5,
    );
}
// What was put up for a house in the country goes up there with it, and what stands on the ground goes down to where that lies: the pieces of a fence
// climb the slope in steps. Nobody keeps goods further below the door than one reaches, nor has an awning that a hillside grows into
const STANDS = { fence: [1.2, 1.1, 2.5], gate: [1.75, 0.7, 1.5], tank: [0.4, 0.5, 2], drum: [0.3, 0.5, 2], plant: [0, 1, 1.5] }, // half its length, the most the ground may differ along it, and from the floor of the house
  GOODS = [0.35, 0.3, 0.8],
  OUT = { awning: 1.2, leanto: 1.2, balcony: 0.8, sign: 0.5 }; // how far from the wall
function settle(k, l, from, floor) {
  const [half, most, deep] = STANDS[k] || GOODS,
    stands = STANDS[k] || WARES.has(k);
  let to = from;
  for (let q = from; q < l.length; q += 12) {
    const x = l[q],
      z = l[q + 2],
      n = Math.sin(l[q + 3]),
      c = Math.cos(l[q + 3]);
    let y = l[q + 1] + floor;
    if (k === 'spill') y = Math.min(y, cutLand(x + n * 1.5, z + c * 1.5) + 0.2);
    else if (stands && l[q + 1] < 0.2) {
      const a = cutLand(x + c * half, z - n * half),
        b = cutLand(x - c * half, z + n * half);
      y = Math.min(a, b);
      if (Math.abs(a - b) > most || Math.abs(y - floor) > deep) continue;
    } else if (OUT[k] && cutLand(x + n * OUT[k], z + c * OUT[k]) > y - 1.8) continue;
    for (let j = 0; j < 12; j++) l[to + j] = l[q + j];
    l[to + 1] = y;
    to += 12;
  }
  l.length = to;
}
function dress(r, i) {
  const key = r.cell.key + '_' + i,
    out = {};
  for (const k in prop) out[k] = [];
  const thin = far < near ? 0.55 : 1;
  if (!r.chunks) survey(r);
  for (const b of r.chunks[i]) {
    if (inHero(b.x, -b.z) || (thin < 1 && b.s > thin)) continue;
    const was = {};
    for (const k in prop) was[k] = out[k].length;
    dressOne(r, b, out);
    if (r.cell.wild) for (const k in prop) settle(k, out[k], was[k], b.y);
  }
  // the light of the lamps over the tables a guest house sets on the sand: dine() in js/th/houses/rules.js, dinner() in beach.js there
  const { dine = [] } = r.D;
  for (let q = 0; q < dine.length; q += DINE) {
    const [, , u, v, nx, nz, l] = dine.subarray(q, q + DINE),
      w = Math.min(l, 15) - 1;
    if (chunkOf(r.cell, r.cell.mid.x + u, r.cell.mid.z + v) !== i) continue;
    // in small pieces, each on the ground where it lies
    for (const d of [-0.6, 1.8, 4.2])
      for (const e of [-w / 3, 0, w / 3]) {
        const x = r.cell.mid.x + u + nx * d + nz * e,
          z = r.cell.mid.z + v + nz * d - nx * e;
        out.spill.push(x, land.at(x + nx * 2.2, z + nz * 2.2) + 0.14, z, Math.atan2(nx, nz), w / 3, 0.3, 4.5, 16, 1, 1, 1, 0.1);
      }
  }
  // the frame in so many words: props.js takes a key of this form for something made by hand in Bangkok's metres, and in the country nothing was drawn
  for (const k in prop) if (out[k].length) prop[k].set(key, new Float32Array(out[k]), [O.x, O.z]);
  (r.rails ??= [])[i] = rails(r.cell.mid, out);
  // where goods stand on the pavement, x and z of their middles from the middle of the cell
  const goods = ((r.goods ??= [])[i] = []);
  for (const k of WARES)
    for (let q = 0, l = out[k]; q < l.length; q += 12)
      goods.push(l[q] + Math.sin(l[q + 3]) * 0.6 - r.cell.mid.x, l[q + 2] + Math.cos(l[q + 3]) * 0.6 - r.cell.mid.z);
}
// do goods stand within d metres of a place? Nobody stops at them, but no animal should lie in a heap of cartons
export function wares(x, z, d) {
  for (const { cell, goods } of known.values()) {
    const X = x - cell.mid?.x,
      Z = z - cell.mid?.z;
    if (!goods || !(Math.abs(X) < S / 2 + 2 && Math.abs(Z) < S / 2 + 2)) continue;
    const i = Math.min(NCH - 1, Math.max(0, Math.floor((X + S / 2) / CH))),
      j = Math.min(NCH - 1, Math.max(0, Math.floor((S / 2 - Z) / CH))),
      l = goods[j * NCH + i];
    for (let q = 0; q < l?.length; q += 2) if (Math.hypot(l[q] - X, l[q + 1] - Z) < d) return true;
  }
  return false;
}
// The body of the goods as they are drawn above: middle along the house and away from it, half length, half width, height
const BODY = {
  fruit: [0, 0.45, 0.87, 0.39, 0.92],
  shelf: [0, 0.215, 0.64, 0.19, 1.8],
  cartons: [0.06, 0.31, 0.76, 0.24, 0.8],
  fridge: [0, 0.33, 0.36, 0.32, 1.98],
  table: [0, 0.75, 0.45, 0.35, 0.73],
  tyres: [0.18, 0.37, 0.94, 0.31, 0.75],
  rack: [0, 0.3, 0.8, 0.12, 2.02],
  dummies: [0, 0.37, 0.58, 0.2, 1.75],
  tank: [0, 0, 0.53, 0.53, 2.45],
  plant: [0, 0, 0.2, 0.2, 0.7],
  sign: [0, 0.85, 0.09, 0.5, 4],
};
// what stops one of a fence and of goods on the pavement: rows as in js/play/solid.js, from the middle of the cell
function rails(mid, all) {
  const { fence, gate } = all,
    o = [],
    bar = (list, q, u, w, hl, hw, h, deep = 1) => {
      const [x, y, z, yaw, sx, sy] = list.slice(q, q + 6),
        c = Math.cos(yaw),
        n = Math.sin(yaw);
      o.push(0, x + c * u * sx + n * w - mid.x, z - n * u * sx + c * w - mid.z, hl * sx, hw, yaw, y - deep, y + h * sy);
    };
  for (let q = 0; q < fence.length; q += 12) bar(fence, q, 0, 0, 1.2, 0.07, 1.6);
  for (let q = 0; q < gate.length; q += 12) {
    bar(gate, q, LEAF, LEAF_Z, 1.7, 0.04, 1.7);
    for (const e of [-1.76, 1.76]) bar(gate, q, e, 0, 0.14, 0.14, 1.8);
  }
  for (const k in BODY)
    for (let q = 0; q < all[k].length; q += 12) {
      const [u, w, hl, hw, h] = BODY[k],
        deep = all[k][q + 6];
      bar(all[k], q, u, w * deep, hl, hw * deep, h, k === 'sign' ? 0 : 1);
    }
  return o.length ? Float32Array.from(o) : null;
}
// only round the player: chunk i of a cell, d metres away
function firm(r, i, d) {
  const here = d < 60 || (d < 110 && !!r.firm?.has(i));
  if (here === !!r.firm?.has(i) || !r.rails?.[i]) return;
  if (here) (r.firm ??= new Set()).add(i);
  else r.firm.delete(i);
  solid.homes?.(r.cell, 'fences ' + i, here ? { solids: r.rails[i] } : null);
}
function dressOne(r, b, out) {
  {
    // rows of dwellings and back houses have the upper floors of a shophouse
    if (!(b.typed ? shops(b.k, b.st) || b.k === 0 : isShop(b.k, b.s, b.H, b.x, b.z))) {
      if (b.H < 34) for (const w of wallsOf(b)) if (onYaowarat(w.x, w.z, w.nx, w.nz)) dressWall(r, b, w, out);
      if (b.k > 2.5 && b.k !== 5) return;
      if (b.k === 1 || (b.k === 2 && b.st === S2.HOUSE)) dressHouse(r, b, out);
      else dressRoof(r, b, out);
      return;
    }
    for (const w of wallsOf(b)) dressWall(r, b, w, out);
    dressRoof(r, b, out);
  }
}
// the scene is measured from another point: what was worked out in its coordinates is worked out anew
hooks.shift.push(() => {
  G.uAfar.value = away.value = O.x || O.z ? 1 : 0;
  for (const r of known.values()) if (!r.busy) r.chunks = r.grid = r.roads = null;
});
const strip = (r) => {
  for (let i = 0; i < NCH * NCH; i++) if (r.done?.[i]) for (const k in prop) prop[k].drop(r.cell.key + '_' + i);
  for (const i of r.firm || []) solid.homes?.(r.cell, 'fences ' + i, null);
  r.done = r.rails = r.firm = r.goods = null;
};
// how much of each thing is drawn just now, and its triangles
export const tally = () =>
  Object.fromEntries(
    Object.entries(prop).map(([k, p]) => [
      k,
      [p.g.instanceCount, (p.g.instanceCount * (p.g.index || p.g.attributes.position).count) / 3],
    ]),
  );
export { known, survey };

let still = false,
  since = 9;
export async function init(ctx) {
  still = ctx.still;
  const small = Q.slim; // phones and tablets
  if (small) far = near * 0.6;
  else ((roomTex.size_ = [3072, 1536]), (signTex.size_ = [3072, 3840])); // a sign has as many dots as ever
  const ready = fonts(still ? 9000 : 6000).then(() => {
    if (still) paint(signTex, signJobs);
    else paint(signTex, few, rest);
    paint(roomTex, roomJobs);
  });
  if (still) await ready;
  const pack = new Pack({ name: 'on houses', vs: HOUSE_VS, fs: KIT_FS, shadow: !small });
  for (const k in SPEC) {
    const [range, max, shadow] = SPEC[k],
      stain = k === 'stain';
    prop[k] = new Props({
      name: k,
      geo: model(MODELS[k]),
      range: small ? range * 0.55 : range,
      max: small ? max >> 1 : max,
      shadow: shadow && !small,
      stands: shadow && !small && !WARES.has(k),
      tag: +WARES.has(k),
      ...(!stain && { pack }),
      ...(stain && { fs: STAIN_FS, order: 2, material: { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 } }), // prettier-ignore
    });
  }
  prop.spill = new Props({
    name: 'spill',
    geo: new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 1, -0.5, 0, 1]), 3))
      .setIndex([0, 2, 1, 0, 3, 2]),
    range: small ? 120 : 260,
    max: 2400,
    shadow: false,
    vs: SPILL_VS,
    fs: SPILL_FS,
    order: 3,
    material: {
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4,
    },
  });
  hooks.cell.push((cell, D) => known.set(cell.key, { cell, D }));
  hooks.drop.push((cell) => {
    const r = known.get(cell.key);
    if (r) strip(r);
    known.delete(cell.key);
  });
}
// What is near takes turns with the streets instead of waiting behind all of them: on a slow phone the signs of Yaowarat came after 37 seconds
const soon = (off, f) => (off < 300 ? from('th:signs~', () => later(f)) : later(f));
// dress the chunks near the eye, undress the ones left behind
export function update(dt, eye) {
  since += dt;
  if (since < 0.25 && !still) return;
  since = 0;
  const reach = alt() > 900 ? 0 : Math.max(far, 950 * (far / near)),
    want = [];
  for (const r of known.values()) {
    const x0 = GX + r.cell.cx * S,
      z1 = -(GY + r.cell.cy * S),
      dx = Math.max(x0 - eye.x, 0, eye.x - x0 - S),
      dz = Math.max(z1 - S - eye.z, 0, eye.z - z1),
      d = Math.hypot(dx, dz);
    if (d > reach * 1.7) {
      if (r.done) strip(r);
      if (r.chunks && !r.cell.full) r.chunks = r.grid = r.roads = null;
      continue;
    }
    if (d > reach || r.busy) continue;
    if (!r.chunks) {
      if (!r.cell.full) continue;
      r.busy = true;
      const go = () => {
        survey(r);
        r.busy = false;
      };
      if (!still) {
        soon(d, go);
        continue;
      }
      go();
    }
    r.done ??= new Uint8Array(NCH * NCH);
    for (let i = 0; i < NCH * NCH; i++) {
      const cx = x0 + ((i % NCH) + 0.5) * CH,
        cz = z1 - (Math.floor(i / NCH) + 0.5) * CH,
        off = Math.max(Math.abs(cx - eye.x), Math.abs(cz - eye.z)) - CH / 2;
      if (r.done[i]) firm(r, i, off);
      if (r.done[i] || off > reach) continue;
      r.done[i] = 1;
      if (still) dress(r, i);
      else want.push([off, () => r.done && dress(r, i)]);
    }
  }
  want.sort((a, b) => a[0] - b[0]);
  for (const [off, f] of want) soon(off, f);
}
