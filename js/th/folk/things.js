// Draws the things of shapes.js: all kinds in one buffer and one draw call, each single thing with its own place and colour, told anew every
// frame by whoever holds it or set it down.
//   const T = new Things(most);  T.begin();  T.put('stool', matrix, [r, g, b]);  T.hold('phone', poser, 'R', colour);  T.end();
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { moving, ashore } from '../../traffic/moving.js';
import { held } from './hold.js';
import { LAMP_GLSL, U as LAMPS } from './lamps.js';
import { SHAPES, names as all } from './shapes.js';
import { fresh } from './more.js';

const VS = `
attribute vec4 aCol;
uniform vec3 uCam;
varying vec3 vP, vN, vC;
varying float vShine;
flat varying float vRides;
#include <batching_pars_vertex>
void main() {
  #include <batching_vertex>
  vec3 tint = vec3(1.);
  #ifdef USE_BATCHING_COLOR
  tint = getBatchingColor(getIndirectIndex(gl_DrawID));
  #endif
  // the places are measured from the eye, so that nothing trembles far from the middle of the scene
  vec3 p = (batchingMatrix * vec4(position, 1.)).xyz;
  vP = p + uCam;
  vRides = batchingMatrix[0].w;
  vN = mat3(batchingMatrix) * normal;
  vC = aCol.a > .75 ? tint : aCol.rgb;
  vShine = aCol.a > .25 && aCol.a < .75 ? 1. : 0.;  // a bulb
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
}`;
const FS = `
${COMMON}
${LAMP_GLSL}
varying vec3 vP, vN, vC;
varying float vShine;
flat varying float vRides;
void main() {
  if (veiled(vP)) discard;
  vec3 N = normalize(vN);
  if (dot(N, vP - uCam) > 0. && !gl_FrontFacing) N = -N;
  gl_FragColor = vec4(lit(vC, N, vP, .62, 0., .04, 1.) + vC * (stall(vP, N) + vShine * uNight * 9.), 1.);
}`;
/** who sits in the player's own train is as still as its walls for the antialiasing and the shutter: riding() in js/engine.js, one by one */
export const along = (m) => {
  m.fragmentShader = m.fragmentShader.replace('gl_FragColor.a=.98;', 'gl_FragColor.a = vRides > .5 ? .96 : .98;');
  return m;
};
const M = new THREE.Matrix4(),
  C = new THREE.Color();
const buffer = (s) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.nrm), 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.col), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.index), 1));
  return g;
};
const PLAIN = { longdrum: [0.45, 0.05, 0.02] }; // what has no colour of its own is lacquered red
export class Things {
  /** own: shapes of somebody else's, by name, for a draw of their own; worn: hats and bags, which come and go with whoever wears them: left out
   *  by themselves before the player they would leave a flattened head */
  constructor(most = 160, own = null, called = 'folk things', worn = false) {
    const names = own ? Object.keys(own) : all,
      parts = names.map((k) => buffer((own ?? SHAPES)[k]())),
      sum = (f) => parts.reduce((n, g) => n + f(g), 0);
    this.most = most;
    this.own = !!own;
    this.mesh = new THREE.BatchedMesh(most, sum((g) => g.attributes.position.count), sum((g) => g.index.count), along(moving(E.mat(VS, worn ? FS.replace('if (veiled(vP)) discard;', '') : FS, LAMPS, { side: THREE.DoubleSide })))); // prettier-ignore
    Object.assign(this.mesh, { frustumCulled: false, perObjectFrustumCulled: false, sortObjects: false, matrixAutoUpdate: false, name: called }); // prettier-ignore
    this.kind = new Map(names.map((k, i) => [k, this.mesh.addGeometry(parts[i])]));
    const first = this.kind.get(names[0]);
    this.ids = Array.from({ length: most }, () => this.mesh.addInstance(first));
    for (const id of this.ids) {
      this.mesh.setColorAt(id, C.setRGB(1, 1, 1));
      this.mesh.setVisibleAt(id, false);
    }
    this.n = this.was = 0;
    this.rides = false; // what is laid next goes along with the player: see along()
    E.scene.add(ashore(this.mesh));
  }
  begin() {
    this.n = 0;
    while (!this.own && fresh.length) this.add(...fresh.shift());
  }
  /** what a place of its own has brought: more.js */
  add(made, done) {
    const parts = made.map(([k, s]) => [k, buffer(s)]),
      g = this.mesh.geometry;
    let [v, i] = [g.attributes.position.count, g.index.count];
    for (const [, p] of parts) ((v += p.attributes.position.count), (i += p.index.count));
    this.mesh.setGeometrySize(v, i);
    for (const [k, p] of parts) this.kind.set(k, this.mesh.addGeometry(p));
    done();
  }
  /** m: a matrix of the scene */
  put(name, m, colour = null) {
    const eye = E.camera.position,
      e = M.copy(m).elements;
    e[12] -= eye.x;
    e[13] -= eye.y;
    e[14] -= eye.z;
    this.lay(name, colour);
  }
  /** e: sixteen numbers, measured from the eye */
  set(name, e, colour) {
    M.fromArray(e);
    this.lay(name, colour);
  }
  lay(name, colour) {
    const kind = this.kind.get(name);
    if (kind === undefined || this.n >= this.most) return;
    const id = this.ids[this.n++];
    if (this.mesh.getGeometryIdAt(id) !== kind) {
      this.mesh.setGeometryIdAt(id, kind);
      this.mesh._visibilityChanged = true; // three.js forgets this one, and would go on drawing the old shape
    }
    M.elements[3] = this.rides ? 1 : 0; // the shader makes no other use of that row
    this.mesh.setMatrixAt(id, M);
    this.mesh.setColorAt(id, colour ? C.setRGB(...colour) : C.setRGB(0.6, 0.6, 0.6));
    if (this.n > this.was) this.mesh.setVisibleAt(id, true);
  }
  /** standing at a place of the scene, turned like a person (0 north, clockwise) */
  stand(name, x, y, z, yaw = 0, colour = null, size = 1) {
    const c = -Math.cos(yaw) * size,
      s = Math.sin(yaw) * size;
    this.put(name, H.set(c, 0, s, x, 0, size, 0, y, -s, 0, c, z, 0, 0, 0, 1), colour);
  }
  /** in somebody's hand, on the head or before the belly: see hold.js */
  hold(name, poser, where, colour = null) {
    const [x, y, z, at] = held(name, poser, where);
    this.put(
      name,
      H.set(x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1),
      colour ?? PLAIN[name] ?? null,
    );
  }
  end() {
    for (let i = this.n; i < this.was; i++) this.mesh.setVisibleAt(this.ids[i], false);
    this.was = this.n;
    this.mesh.visible = this.n > 0;
  }
}
const H = new THREE.Matrix4();
