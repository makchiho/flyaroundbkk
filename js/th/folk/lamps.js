// The bulbs of street stalls after dark: they light whoever stands near, the things on the cart, and the ground round it.
//   lamps.begin();  lamps.at(x, y, z, height, strong);  lamps.end()     every frame; the nearest MOST count. height(x, z) -> the ground there;
//                             strong: 1.5 is a bulb, 0.5 a candle
//   LAMP_GLSL + uniforms U    vec3 stall(vec3 P, vec3 N): their light at a point, to be multiplied by the colour of what it falls on
import * as THREE from 'three';
import * as E from '../../engine.js';
import { moving, ashore } from '../../traffic/moving.js';

const MOST = 6, // as many as dance with candles (js/th/khantoke)
  R = 3.4, // metres of ground that are lit
  SIDE = 9; // corners along a side of that
const TARMAC = [0.16, 0.15, 0.14],
  BOARDS = [0.085, 0.036, 0.013]; // people dance by candlelight on wood
export const U = { uStall: { value: new Float32Array(MOST * 4) } };
export const LAMP_GLSL = `
uniform vec4 uStall[${MOST}];
vec3 stall(vec3 P, vec3 N) {
  if (uStall[0].w <= 0.) return vec3(0.); // the list is filled from the front: no lamp near, as nearly everywhere
  float s = 0.;
  for (int i = 0; i < ${MOST}; i++) {
    if (uStall[i].w <= 0.) continue;
    vec3 d = uStall[i].xyz - P;
    float r = dot(d, d);
    s += uStall[i].w * max(dot(N, d) / sqrt(r + 1e-4) * .8 + .2, 0.) / (.3 + r);
  }
  return s * uNight * vec3(1., .66, .36);
}
`;
const VS = `
uniform vec3 uCam;
varying vec3 vP;
varying float vA;
attribute float aEdge;
void main() {
  vP = position;
  vA = aEdge;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - uCam), 1.);
}`;
const FS = `
precision highp float;
uniform float uNight;
uniform vec3 uFloor;
varying vec3 vP;
varying float vA;
${LAMP_GLSL}
void main() {
  gl_FragColor = vec4(uFloor * stall(vP, vec3(0., 1., 0.)) * smoothstep(0., .7, vA), 0.);
}`;
class Lamps {
  constructor() {
    this.list = [];
    this.key = '';
    this.held = []; // lanterns in people's hands: [x, y, z, floor, strong], put here by js/th/lanna/yipeng.js
    this.floor = { value: new THREE.Vector3(...TARMAC) };
  }
  make() {
    const n = MOST * SIDE * SIDE,
      g = new THREE.BufferGeometry(),
      edge = new Float32Array(n),
      I = [];
    this.P = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    for (let k = 0; k < MOST; k++)
      for (let i = 0; i < SIDE; i++)
        for (let j = 0; j < SIDE; j++) {
          const at = (k * SIDE + i) * SIDE + j,
            q = Math.hypot(i / (SIDE - 1) - 0.5, j / (SIDE - 1) - 0.5) * 2;
          edge[at] = Math.max(0, 1 - q);
          if (i && j) I.push(at, at - 1, at - SIDE, at - 1, at - SIDE - 1, at - SIDE);
        }
    g.setAttribute('position', this.P);
    g.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
    g.setIndex(I);
    const m = E.mat(VS, FS, { ...U, uFloor: this.floor }, { side: THREE.DoubleSide });
    // light on top of what is there already
    Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); // prettier-ignore
    this.mesh = Object.assign(new THREE.Mesh(g, moving(m)), {
      frustumCulled: false,
      matrixAutoUpdate: false,
      name: 'folk lamps',
    });
    this.mesh.renderOrder = 3;
    E.scene.add(ashore(this.mesh));
  }
  begin() {
    this.list.length = 0;
  }
  at(x, y, z, height, strong = 1.5) {
    this.list.push({ x, y, z, height, strong });
  }
  end() {
    for (const [x, y, z, floor, strong] of this.held) this.at(x, y, z, () => floor, strong);
    const night = E.G.uNight?.value > 0.02,
      eye = E.camera.position,
      d = (q) => Math.hypot(q.x - eye.x, q.z - eye.z),
      L = night ? this.list.sort((a, b) => d(a) - d(b)).slice(0, MOST) : [];
    for (let i = 0; i < MOST; i++) U.uStall.value.set(L[i] ? [L[i].x, L[i].y, L[i].z, L[i].strong] : [0, 0, 0, 0], i * 4);
    if (!L.length) return void (this.mesh && (this.mesh.visible = false));
    this.floor.value.set(...(L[0].strong < 1 ? BOARDS : TARMAC));
    if (!this.mesh) this.make();
    this.mesh.visible = true;
    const key = L.map((q) => q.x.toFixed(1) + ' ' + q.z.toFixed(1)).join();
    if (key === this.key) return;
    this.key = key;
    // the light lies on the ground, kerb and all
    const A = this.P.array;
    for (let k = 0, o = 0; k < MOST; k++)
      for (let i = 0; i < SIDE; i++)
        for (let j = 0; j < SIDE; j++, o += 3) {
          const q = L[k];
          if (!q) {
            A[o] = A[o + 1] = A[o + 2] = 0;
            continue;
          }
          A[o] = q.x + (i / (SIDE - 1) - 0.5) * 2 * R;
          A[o + 2] = q.z + (j / (SIDE - 1) - 0.5) * 2 * R;
          A[o + 1] = q.height(A[o], A[o + 2]) + 0.015;
        }
    this.P.needsUpdate = true;
  }
}
export const lamps = new Lamps();
