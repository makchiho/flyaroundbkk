// What the person holds: phone, bowl and chopsticks, a bottle, an umbrella. The movements say what is in which hand (mover.held, mover.brolly),
// here it is put there and drawn, with the light and the shadows of the body. Shapes: numbers as in js/th/folk/shapes.js, metres,
// 0, 0, 0 in the grip; x the way the fingers point, y the way the thumb points along a handle, z out of the palm.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { SHAPES, Shape } from '../../th/folk/shapes.js';
import { COMMON } from '../../shade/common.js';
import { OWN, LAMPS, WAS } from './shade.js';
import { add, cross, mix, qmul, spin, ss, turn, unit, abs, sin, cos, PI, TAU } from './maths.js';
import { BONE, handFrame } from './rig.js';
import { fin, snorkel } from './snorkel.js';
import { TUBE } from './limbs.js';

const HAND = handFrame(),
  STEEL = [150, 152, 156],
  DARK = [9, 9, 10],
  TINT = [255, 255, 255, 255];

const RIBS = 8,
  ROWS = 5,
  ACROSS = 4,
  WIDE = 0.57,
  TOP = 0.84;
/** the cloth of an umbrella: u from the middle to the edge, t round about, between: 0 at a rib, 1 halfway to the next */
function dome(u, t, between) {
  const a = u * 1.3,
    r = ((WIDE * sin(a)) / sin(1.3)) * (1 - 0.075 * between * u), // the edge runs straight from rib to rib, or nearly
    y = TOP - (0.23 * (1 - cos(a))) / (1 - cos(1.3)) - 0.02 * between * sin(u * PI * 0.9) + 0.012 * between * u ** 6;
  return [sin(t) * r, y, cos(t) * r];
}
function umbrella() {
  const s = new Shape();
  s.tube([[0, -0.1, 0], [0, TOP + 0.005, 0]], 0.0052, 5, DARK).tube([[0, TOP - 0.004, 0, 0.012], [0, TOP + 0.012, 0, 0.008], [0, TOP + 0.05, 0, 0.004]], 0.006, 5, DARK); // prettier-ignore
  // a curved handle, which hangs over the arm when it is not wanted
  const hook = [
    [0, 0.06, 0],
    [0, -0.1, 0],
  ];
  for (let i = 1; i <= 8; i++) hook.push([0.03 - 0.03 * cos((i / 8) * PI), -0.1 - 0.036 * sin((i / 8) * PI), 0]);
  s.tube([[0, 0.072, 0, 0.007], ...hook], 0.0125, 10, [52, 25, 10]);
  for (let k = 0; k < RIBS; k++) {
    const g = [],
      at = (i, j) => dome(i / ROWS, (TAU * (k + j / ACROSS)) / RIBS, sin((PI * j) / ACROSS));
    for (let i = 0; i <= ROWS; i++)
      for (let j = 0; j <= ACROSS; j++) {
        const e = 0.02,
          a = at(i + e, j),
          b = at(i - e, j),
          c = at(i || 0.3, j + e),
          d = at(i || 0.3, j - e),
          n = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
        g.push(s.dot(at(i, j), n[1] < 0 ? [-n[0], -n[1], -n[2]] : n, TINT));
      }
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < ACROSS; j++) {
        const q = g[i * (ACROSS + 1) + j],
          w = g[(i + 1) * (ACROSS + 1) + j];
        s.index.push(q, w, w + 1);
        if (i) s.index.push(q, w + 1, q + 1); // in the middle they are triangles
      }
    // a rib under every seam, a stay from the slider to its middle, a small tip beyond the cloth
    const t = (TAU * k) / RIBS,
      rib = [];
    for (let i = 0; i <= 3; i++) {
      const p = dome((i / 3) * 1.015, t, 0);
      rib.push([p[0], p[1] - 0.004, p[2]]);
    }
    const mid = dome(0.5, t, 0);
    s.tube(rib, 0.0017, 3, STEEL).tube([[sin(t) * 0.009, TOP - 0.23, cos(t) * 0.009], [mid[0], mid[1] - 0.005, mid[2]]], 0.0015, 3, STEEL); // prettier-ignore
  }
  return s.lathe(
    [
      [0.006, TOP - 0.255],
      [0.011, TOP - 0.25],
      [0.011, TOP - 0.222],
      [0.006, TOP - 0.218],
    ],
    5,
    DARK,
  );
}
// drinking water in clear plastic, seen as what it mirrors: pale, with a label; the cap is off
const bottle = () =>
  new Shape()
    .lathe(
      [
        [0, -0.085],
        [0.026, -0.085],
        [0.03, -0.078],
        [0.0295, -0.06],
        [0.031, -0.04],
        [0.031, -0.04],
        [0.031, 0.035],
        [0.031, 0.035],
        [0.029, 0.05],
        [0.0305, 0.066],
        [0.024, 0.092],
        [0.0125, 0.108],
        [0.0125, 0.116],
      ].map(([r, y], i) => [r, y, i > 4 && i < 7 ? [40, 96, 170] : [150, 172, 180]]),
      18,
      STEEL,
    ) // prettier-ignore
    .lathe(
      [
        [0.0145, 0.1],
        [0.0145, 0.104],
        [0.0125, 0.105],
      ],
      14,
      [30, 70, 160],
    );

// noodle soup; near enough to the eye that it has to be round
const bowl = () =>
  new Shape()
    .to(0.03, 0, -0.012, [0, -PI / 2])
    .lathe(
      [[0.036, 0.004], [0.036, 0], [0.041, 0], [0.043, 0.008], [0.058, 0.016], [0.072, 0.031], [0.081, 0.05], [0.0865, 0.068], [0.0868, 0.0695], [0.0855, 0.0703], [0.0842, 0.069], [0.079, 0.052], [0.07, 0.036]], // prettier-ignore
      40,
      [212, 208, 198],
    )
    .lathe([[0.0805, 0.056], [0.055, 0.0575], [0, 0.058]], 40, [120, 62, 16]); // prettier-ignore

// tips at 0, 0, 0, the handles along x
const sticks = () =>
  new Shape()
    .tube([[0, 0.002, 0.002, 0.0013], [0.24, 0.007, 0.004, 0.0027]], 0.002, 5, [120, 62, 26])
    .tube([[0.002, -0.002, -0.001, 0.0013], [0.24, -0.007, -0.003, 0.0027]], 0.002, 5, [120, 62, 26]); // prettier-ignore
// what hangs over them, straight down
function noodles() {
  const s = new Shape();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.0022 * Math.sqrt(i),
      x = r * cos(a),
      z = r * sin(a),
      l = 0.034 + 0.02 * sin(i * 5.1) ** 2;
    s.tube(
      [
        [x * 0.5, 0.003, z * 0.5],
        [x, -l * 0.4, z],
        [x * 1.2 + 0.003 * sin(i), -l, z * 1.2],
      ],
      0.0013,
      4,
      [226, 178, 92],
    );
  }
  return s;
}

/** name -> { shape, hand, at(state) } the shape may lie in the hand otherwise than the hand is turned, see place() */
const KINDS = {
  phone: { shape: SHAPES.phone, hand: 'L', gloss: 0.18, out: 0.014 }, // out: nearer to the fingertips
  photo: { shape: SHAPES.phone, hand: 'L', gloss: 0.18 }, // held up in both hands
  bowl: { shape: bowl, hand: 'L', gloss: 0.3, level: true },
  sticks: { shape: sticks, hand: 'R', gloss: 0.5 },
  noodles: { shape: noodles, hand: 'R', gloss: 0.3 },
  bottle: { shape: bottle, hand: 'R', gloss: 0.12 },
  umbrella: { shape: umbrella, hand: 'R', gloss: 0.42 },
};
const sided = (s, v) => (s === 'L' ? v : [-v[0], v[1], v[2]]);
/** the grip of a hand in the body's space: { p, x, y, z } */
function palm(m, s) {
  const { r, p } = m.c.of(m.pose, 'hand' + s),
    way = (v) => turn(r, sided(s, v)),
    [x, y, z] = [way(HAND.a), way(HAND.b), way(HAND.c)];
  return { p: add(p, [0, 1, 2].map((i) => x[i] * 0.083 + z[i] * 0.026)), x, y, z }; // prettier-ignore
}
/** where a thing is, as three axes and a place in the body's space */
function place(kind, m) {
  if (kind === 'helmet' || KINDS[kind].own) {
    const { r, p } = m.c.of(m.pose, kind.startsWith('fin') ? 'foot' + kind[3] : 'head');
    return { p, x: turn(r, [1, 0, 0]), y: turn(r, [0, 1, 0]), z: turn(r, [0, 0, 1]) };
  }
  const k = KINDS[kind],
    h = palm(m, k.hand);
  if (kind === 'photo') {
    // across, between both hands, the picture towards the face
    const o = palm(m, 'R'),
      y = unit(add(h.p, o.p.map((q) => -q))),
      z = unit(cross(cross([0, 0, -1], y).map((q) => -q), y)); // prettier-ignore
    const back = z[2] > 0 ? z.map((q) => -q) : z;
    return { p: h.p.map((q, i) => (q + o.p[i]) / 2 - y[i] * 0.03 + back[i] * 0.014), x: cross(y, back), y, z: back };
  }
  if (k.level) {
    // what is full stays level, however the wrist is turned: its top is at -z
    const x = unit([h.x[0], 0, h.x[2]]),
      z = [0, -1, 0];
    return { p: h.p, x, y: cross(z, x), z };
  }
  if (kind === 'sticks' || kind === 'noodles') {
    const { up, lips } = m.held.sticks,
      b = palm(m, 'L').p,
      tip = [b[0], b[1] + 0.068, b[2]].map((q, i) => mix(q, lips[i], up)),
      fingers = add(
        h.p,
        h.x.map((q, i) => q * 0.045 + h.y[i] * 0.03),
      ), // between thumb and first finger
      x = unit(fingers.map((q, i) => q - tip[i])),
      z = unit(cross(x, [0, 1, 0]));
    return kind === 'sticks' ? { p: tip, x, y: cross(z, x), z } : { p: tip, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  }
  if (k.out) h.p = add(h.p, h.x.map((q) => q * k.out)); // prettier-ignore
  if (kind === 'umbrella') {
    // held upright: the wrist gives way; it leans back over the shoulder, beside the ear and not before the face, and into the wind
    const lean = m.brolly.lean,
      y = unit([mix(h.y[0], 0, 0.85) - 0.11 + lean[0], 1, mix(h.y[2], 0, 0.85) - 0.13 + lean[1]]),
      z = unit(cross(h.x, y)); // prettier-ignore
    const { p } = m.c.of(m.pose, 'handR');
    return { p: add(p, h.x.map((q, i) => q * TUBE[0] + h.z[i] * TUBE[1])), x: cross(y, z), y, z }; // prettier-ignore
  }
  return h;
}

const VS = `
precision highp float;
attribute vec4 aCol;
${WAS}
uniform mat4 uThing, uThingWas, uRoot;  // thing to body, body to the scene as seen from the eye
uniform vec3 uCam, uTint;
uniform float uOpen;
varying vec3 vP, vN, vC, vQ;
varying float vCloth;
void main() {
  vec3 q = position;
  // shut, the cloth and its ribs lie along the stick
  float out_ = length(q.xz) * step(.3, q.y) * step(.0125, length(q.xz)), shut = 1. - uOpen;
  if (out_ > 0.) { q.xz *= mix(1., .11, shut); q.y -= shut * out_ * .75; }
  vCloth = aCol.a;
  vQ = position;
  vec3 p = (uRoot * (uThing * vec4(q, 1.))).xyz;
  came(p, (uThingWas * vec4(q, 1.)).xyz);
  vP = p + uCam;
  vN = mat3(uRoot) * mat3(uThing) * normal;
  vC = aCol.a > .5 ? uTint : aCol.rgb;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
}`,
  FS = `
${COMMON}
varying vec3 vP, vN, vC, vQ;
varying float vCloth;
uniform float uGloss, uWetness;
${OWN}
${LAMPS}
void main() {
  vec3 N = normalize(vN), V = uCam - vP, alb = vC;
  float d = length(V), rough = uGloss, thin = 0.;
  V /= d;
  float r = length(vQ.xz), px = d * .0008 + fwidth(r);  // out here: Windows wants no derivatives in branches
  if (vCloth > .5) {
    // seams over the ribs, a hem at the edge, and rain that has pearled
    float a = abs(fract(atan(vQ.x, vQ.z) / 6.2832 * ${RIBS}. + .5) - .5) / ${RIBS}. * 6.2832 * r;
    alb *= 1. - .35 * smoothstep(.003 + px, .001, a);
    alb *= 1. - .25 * smoothstep(.006 + px, .0, abs(r - ${(WIDE - 0.022).toFixed(3)}));
    alb *= .92 + .16 * textureLod(tNoise, vQ.xz * 3., 0.).r;
    rough = mix(rough, .16, uWetness);
    alb *= 1. - .3 * uWetness;
    thin = .38;
  }
  bool under = dot(N, V) < 0.;
  if (under) N = -N;
  gVis = own(vP - uCam, N, .006);
  gWet = 0.;
  vec3 c = lit(alb, N, vP, rough, 0., .04, under && vCloth > .5 ? .55 : 1.);
  c += lamplight(alb, N, V, vP, rough, .04, under ? .6 : 1., .25, .8);
  // the day comes through the cloth
  float n0 = dot(N, uSun);
  if (thin > 0. && n0 < 0. && uSunCol.r > 1e-4) c += alb * uSunCol * -n0 * thin * shadow(vP + uSun * .05, uSun) * cloudSh(vP.xz);
  if (under) c += alb * uSkyCol * thin * .5;
  gl_FragColor = vec4(c, 1.);
}`,
  CAST = `
precision highp float;
uniform mat4 uThing, uFrom;
uniform float uOpen;
void main() {
  vec3 q = position;
  float out_ = length(q.xz) * step(.3, q.y) * step(.0125, length(q.xz)), shut = 1. - uOpen;
  if (out_ > 0.) { q.xz *= mix(1., .11, shut); q.y -= shut * out_ * .75; }
  gl_Position = uFrom * (uThing * vec4(q, 1.));
}`;

export const shapeOf = (kind) => KINDS[kind].shape();
const common = new Map(), // the shapes that are the same for all
  cut = new WeakMap(); // and those made for one body
/**
 * the helmet of whole figures: open in front, a smooth shell with a dark edge and lining. up, back: its middle from the joint of the head;
 * room: half as wide, high and deep as what is inside it, which the hair is pressed into (shade-whole.js)
 */
export const HELMET = { up: 0.05, back: -0.014, room: [0.096, 0.118, 0.12] };
function helmet() {
  const s = new Shape(),
    { up, back, room } = HELMET,
    N = 48,
    M = 14,
    PAINT = [196, 190, 176],
    // how far down it comes, as a height from its middle: above the brows in front, over the ears at the sides
    edge = (a) => mix(0.036, -0.092, ss(0.72, 1.25, abs(a))),
    shell = (thick, colour, inwards) => {
      const g = [],
        r = room.map((q) => q + thick);
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * TAU - PI,
            low = Math.acos(edge(a) / r[1]),
            b = low * (j / M),
            n = [sin(b) * sin(a), cos(b), sin(b) * cos(a)],
            p = [n[0] * r[0], n[1] * r[1] + up, n[2] * r[2] + back],
            out = unit([n[0] / r[0], n[1] / r[1], n[2] / r[2]]);
          g.push(s.dot(p, inwards ? out.map((q) => -q) : out, [...(inwards || j > M - 1 ? DARK : colour), 0]));
        }
      const w = N + 1;
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) {
          const q = [j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1];
          if (inwards) q.reverse();
          s.index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
    };
  shell(0.02, PAINT, false);
  shell(0.004, DARK, true);
  // the edge between the two, rounded
  const rim = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU - PI,
      r = room.map((q) => q + 0.012),
      b = Math.acos(edge(a) / r[1]);
    rim.push([sin(b) * sin(a) * r[0], cos(b) * r[1] + up, sin(b) * cos(a) * r[2] + back]);
  }
  return s.tube(rim, 0.0095, 6, DARK);
}
KINDS.helmet = { shape: helmet, gloss: 0.2 };
for (const s of ['L', 'R']) KINDS['fin' + s] = { shape: (A) => fin(A, s), gloss: 0.35, own: true };
KINDS.mask = { shape: (A) => snorkel(A, A.bind[BONE.head]), gloss: 0.3, own: true }; // own: another one for every body
/** A: the body it is for */
function geometry(kind, A) {
  if (KINDS[kind].own && !cut.has(A)) cut.set(A, new Map());
  const made = KINDS[kind].own ? cut.get(A) : common;
  if (!made.has(kind)) {
    const s = KINDS[kind].shape(A),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.nrm), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.col), 4, true));
    g.setIndex(s.index);
    made.set(kind, g);
  }
  return made.get(kind);
}
const CLOTHS = [[0.016, 0.03, 0.085], [0.24, 0.018, 0.02], [0.02, 0.1, 0.075], [0.13, 0.03, 0.1], [0.42, 0.24, 0.03], [0.05, 0.05, 0.055]]; // prettier-ignore

/** the things of one person. figure: draw.js */
export class Goods {
  constructor(figure, stage, tint = 0) {
    Object.assign(this, { figure, stage, tint: CLOTHS[tint % CLOTHS.length], all: new Map() });
  }
  get(kind) {
    let t = this.all.get(kind);
    if (!t) {
      const u = {
          ...this.figure.u, // the same uniforms as the body: its place, its shadow
          uThing: { value: new THREE.Matrix4() },
          uThingWas: { value: new THREE.Matrix4() },
          uTint: { value: new THREE.Vector3(...this.tint) },
          uGloss: { value: KINDS[kind].gloss },
          uOpen: { value: 1 },
          uWetness: { value: 0 },
        },
        two = { side: THREE.DoubleSide },
        put = (m, to) => {
          const o = new THREE.Mesh(geometry(kind, this.figure.A), m);
          Object.assign(o, {
            onBeforeRender: this.figure.sized,
            frustumCulled: false,
            matrixAutoUpdate: false,
            visible: false,
            name: 'in the hand',
          });
          to.add(o);
          return o;
        };
      t = {
        u,
        past: null, // how it lay in the hand in the last picture
        mesh: put(this.figure.marked(E.mat(VS, FS, u, two)), E.scene),
        cast: put(new THREE.ShaderMaterial({ vertexShader: CAST, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', uniforms: u, ...two }), this.stage), // prettier-ignore
      };
      this.all.set(kind, t);
    }
    return t;
  }
  /** after the pose of a frame: m: the mover */
  step(m, wet = 0) {
    const want = new Set();
    for (const k in m.held) if (m.held[k]) want.add(k === 'phone' && m.held[k] === 'photo' ? 'photo' : k);
    if (m.brolly.up > 0.45) want.add('umbrella');
    if (this.helmet && this.figure.u.uBare.value < 0.5) want.add('helmet'); // not before the eyes of who looks out of it
    if (this.mask && this.figure.A?.whole && !want.has('helmet') && this.figure.u.uBare.value < 0.5) want.add('mask');
    if (this.mask && this.figure.A?.whole?.barefoot) (want.add('finL'), want.add('finR'));
    for (const [k, t] of this.all) if (!want.has(k) || !this.figure.shown) t.mesh.visible = false;
    if (!this.figure.shown) return;
    for (const k of want) {
      if (!KINDS[k]) continue;
      const t = this.get(k),
        { p, x, y, z } = place(k, m);
      if (KINDS[k].own) t.mesh.geometry = t.cast.geometry = geometry(k, this.figure.A);
      t.u.uThing.value.set(x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2], 0, 0, 0, 1);
      if (k === 'umbrella') ((t.u.uOpen.value = m.brolly.open), (t.u.uWetness.value = wet));
      t.mesh.visible = true;
    }
  }
  /** once a picture */
  came() {
    for (const t of this.all.values()) {
      const now = t.u.uThing.value;
      t.u.uThingWas.value.copy(t.past ?? now);
      if (t.mesh.visible) t.past = (t.past ?? new THREE.Matrix4()).copy(now);
      else t.past = null;
    }
  }
  /** those of the shadow pictures that belong to this person */
  shades() {
    return [...this.all.values()].filter((t) => t.mesh.visible).map((t) => t.cast);
  }
  free() {
    for (const t of this.all.values())
      for (const o of [t.mesh, t.cast]) {
        o.removeFromParent();
        o.material.dispose();
      }
    this.all.clear();
  }
}
