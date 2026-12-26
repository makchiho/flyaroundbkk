// A jointed wooden doll for looking at poses on the stage (test.html), before any skin goes over them. Not part of the game.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { rest, MAN, WOMAN, BONE, SIDES } from '../../play/hero/rig.js';
import { Poser, gait, fresh, strideOf } from './pose.js';
import { ACTS } from './acts.js';

const VS =
  'varying vec3 vP,vN,vC;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*p;}';
const FS = 'varying vec3 vP,vN,vC;void main(){gl_FragColor=vec4(lit(vC,normalize(vN),vP,.6,0.,.04,1.),1.);}';
// from joint, to joint, thickness, colour
const L = [
  ['hips', 'spine2', 0.13, 1],
  ['spine2', 'neck', 0.15, 1],
  ['neck', 'head', 0.05, 0],
];
for (const s of SIDES) {
  L.push(['clav' + s, 'arm' + s, 0.05, 1], ['arm' + s, 'fore' + s, 0.043, s === 'L' ? 2 : 3], ['fore' + s, 'hand' + s, 0.034, 0]);
  L.push(['thigh' + s, 'shin' + s, 0.07, s === 'L' ? 2 : 3], ['shin' + s, 'foot' + s, 0.046, 0], ['foot' + s, 'toe' + s, 0.038, 1]);
  for (const f of ['thumb', 'index', 'middle', 'ring', 'little'])
    L.push(['hand' + s, f + '0' + s, 0.011, 0], [f + '0' + s, f + '1' + s, 0.009, 0], [f + '1' + s, f + '2' + s, 0.008, 0]);
} // prettier-ignore
const COL = [
  [0.55, 0.36, 0.24],
  [0.35, 0.37, 0.4],
  [0.5, 0.16, 0.12],
  [0.12, 0.22, 0.45],
].map((c) => new THREE.Color(...c));
let mat = null;
export class Doll {
  constructor(o = {}) {
    Object.assign(
      this,
      { x: 0, y: 0, z: 0, yaw: Math.PI, fem: 0, tall: 0, go: 0, run: 0, pace: 1.3, old: 0, seed: 0.37, act: null, t: 1.2, k: 1 },
      o,
    );
    const b = this.fem ? WOMAN : MAN;
    this.tall ||= b.tall;
    this.body = new Poser(rest(b), this.tall);
    mat ||= E.mat(VS, COMMON + FS, {}, {});
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat, L.length + 3);
    this.mesh.frustumCulled = false;
    E.scene.add(this.mesh);
    this.pose();
  }
  pose(dt = 0) {
    this.t += dt;
    const P = fresh(),
      stride = strideOf(this.pace, this.tall / 1.7, this.seed) / (this.tall / 1.7),
      w = {
        t: this.t,
        seed: this.seed,
        go: this.go,
        run: this.run,
        phase: (this.t * this.pace) / stride + this.seed,
        stride,
        fem: this.fem,
        old: this.old,
        aim: this.aim,
      };
    gait(P, w);
    for (const a of [].concat(this.act || [])) ACTS[a](P, this.k, this.t, w);
    this.body.set(P, this.x, this.y, this.z, this.yaw, this.lift);
    const at = (n) =>
        this.body.point(BONE[n], ...this.body.rest.subarray(BONE[n] * 3, BONE[n] * 3 + 3), new THREE.Vector3().toArray()),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      put = (i, a, b, r, c) => {
        const A = new THREE.Vector3(...a),
          d = new THREE.Vector3(...b).sub(A),
          l = d.length();
        q.setFromUnitVectors(up, d.clone().normalize());
        this.mesh.setMatrixAt(i, m.compose(A.addScaledVector(d, 0.5), q, new THREE.Vector3(r, l / 2 + r * 0.6, r)));
        this.mesh.setColorAt(i, COL[c]);
      };
    L.forEach(([a, b, r, c], i) => put(i, at(a), at(b), r, c));
    const H = (x, y, z) => this.body.point(BONE.head, x, y, z);
    put(L.length, H(0, 1.56, 0.01), H(0, 1.7, -0.005), 0.077, 0);
    put(L.length + 1, H(0, 1.6, 0.085), H(0, 1.585, 0.105), 0.012, 3); // the nose
    put(L.length + 2, H(-0.03, 1.55, 0.075), H(0.03, 1.55, 0.075), 0.006, 2);
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
}
