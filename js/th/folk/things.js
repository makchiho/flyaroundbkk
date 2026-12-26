// Draws the things of shapes.js: all kinds in one buffer and one draw call, each single thing with its own place and colour, told anew every
// frame by whoever holds it or set it down.
//   const T = new Things(most);  T.begin();  T.put('stool', matrix, [r, g, b]);  T.hold('phone', poser, 'R', colour);  T.end();
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../shade/common.js';
import { moving, ashore } from '../../traffic/moving.js';
import { BONE } from '../../play/hero/rig.js';
import { SHAPES, names } from './shapes.js';

const VS = `
attribute vec4 aCol;
uniform vec3 uCam;
varying vec3 vP, vN, vC;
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
  vN = mat3(batchingMatrix) * normal;
  vC = aCol.a > .5 ? tint : aCol.rgb;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
}`;
const FS = `
${COMMON}
varying vec3 vP, vN, vC;
void main() {
  vec3 N = normalize(vN);
  if (dot(N, vP - uCam) > 0. && !gl_FrontFacing) N = -N;
  gl_FragColor = vec4(lit(vC, N, vP, .62, 0., .04, 1.), 1.);
}`;
const M = new THREE.Matrix4(),
  C = new THREE.Color(),
  X = [0, 0, 0],
  Y = [0, 0, 0],
  Z = [0, 0, 0];
export class Things {
  constructor(most = 160) {
    const parts = names.map((k) => {
        const s = SHAPES[k](),
          g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.nrm), 3));
        g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.col), 4, true));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.index), 1));
        return g;
      }),
      sum = (f) => parts.reduce((n, g) => n + f(g), 0);
    this.most = most;
    this.mesh = new THREE.BatchedMesh(most, sum((g) => g.attributes.position.count), sum((g) => g.index.count), moving(E.mat(VS, FS, {}, { side: THREE.DoubleSide }))); // prettier-ignore
    Object.assign(this.mesh, { frustumCulled: false, perObjectFrustumCulled: false, sortObjects: false, matrixAutoUpdate: false, name: 'folk things' }); // prettier-ignore
    this.kind = new Map(names.map((k, i) => [k, this.mesh.addGeometry(parts[i])]));
    const first = this.kind.get(names[0]);
    this.ids = Array.from({ length: most }, () => this.mesh.addInstance(first));
    for (const id of this.ids) {
      this.mesh.setColorAt(id, C.setRGB(1, 1, 1));
      this.mesh.setVisibleAt(id, false);
    }
    this.n = this.was = 0;
    E.scene.add(ashore(this.mesh));
  }
  begin() {
    this.n = 0;
  }
  /** m: a matrix of the scene */
  put(name, m, colour = null) {
    const kind = this.kind.get(name);
    if (kind === undefined || this.n >= this.most) return;
    const id = this.ids[this.n++],
      eye = E.camera.position,
      e = M.copy(m).elements;
    e[12] -= eye.x;
    e[13] -= eye.y;
    e[14] -= eye.z;
    this.mesh.setGeometryIdAt(id, kind);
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
  /** in somebody's hand ('L' or 'R'), or on the head */
  hold(name, poser, where, colour = null) {
    if (where === 'belly') {
      // hung from the neck in front of the body, slanting: a guitar, a long drum
      const o = poser.chestPoint(0, 0, 0) && name === 'guitar' ? [-0.02, 1.08, 0.17] : [0.05, 1.08, 0.2],
        a = name === 'guitar' ? -1.15 : -0.95,
        at = poser.point(BONE.spine2, ...o),
        axes = name === 'guitar' ? [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]] : [[1, 0, 0], [0, 0.5, 0.866], [0, -0.866, 0.5]]; // prettier-ignore
      return this.frame(name, poser, BONE.spine2, o, axes, at, colour);
    }
    const S = poser.side[where === 'L' ? 0 : 1],
      b = where === 'head' ? BONE.head : BONE['hand' + where],
      r = poser.rest,
      o = where === 'head' ? [0, 1.742, -0.012] : [0, 1, 2].map((i) => r[b * 3 + i] + S.ha[i] * 0.083 + S.hc[i] * 0.026),
      [x, y, z] = where === 'head' ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [S.ha, S.hb, S.hc], // prettier-ignore
      at = poser.point(b, ...o);
    this.frame(name, poser, b, o, [x, y, z], at, colour);
  }
  // three axes given for the resting body, fixed to bone b
  frame(name, poser, b, o, [x, y, z], at, colour) {
    for (const [v, d] of [[X, x], [Y, y], [Z, z]]) {
      poser.point(b, o[0] + d[0], o[1] + d[1], o[2] + d[2], v);
      for (let i = 0; i < 3; i++) v[i] -= at[i];
    } // prettier-ignore
    this.put(name, H.set(X[0], Y[0], Z[0], at[0], X[1], Y[1], Z[1], at[1], X[2], Y[2], Z[2], at[2], 0, 0, 0, 1), colour);
  }
  end() {
    for (let i = this.n; i < this.was; i++) this.mesh.setVisibleAt(this.ids[i], false);
    this.was = this.n;
    this.mesh.visible = this.n > 0;
  }
}
const H = new THREE.Matrix4();
