// The lights of the Naga, on the night the rains retreat ends: balls of light, pink and red, come up out of the Mekong one after the other, without a
// sound and without smoke, rise faster and faster and go out high up. Under each a streak of its light lies on the water. One draw call.
// A mission asks for them with lights: { at, step, line, sinks }: over which water, from which line of which step on;
// sinks: [thing, line, [right, ahead]] what is lowered into the water before that.
import * as THREE from 'three';
import { toScene } from '../../land/frame.js';
import * as things from './things.js';
const { sin, cos, PI, min, max } = Math,
  MOST = 48,
  LIFE = 11,
  // the first come as they are counted: one, two, seven, ten, eleven, twelve
  FIRST = [0.3, 1.5, 2.7, 3, 3.3, 3.7, 4, 4.7, 5, 5.4, 6.6, 7.4],
  one = (i, k = 1) => (((sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1,
  ss = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x));
/** when ball i leaves the river, seconds after the first */
export const born = (i) => FIRST[i] ?? FIRST.at(-1) + (i - FIRST.length + 1) * 0.8 + 0.5 * one(i, 4);
/** where it is after t seconds: [right, ahead, up, how bright 0..1] from the middle of the water */
export function ball(i, t) {
  // most of them where everybody looks, some all round
  const a = i < FIRST.length || one(i, 1) < 0.75 ? (one(i, 2) - 0.5) * 0.85 : (one(i, 2) - 0.5) * 2 * PI,
    d = 26 + 70 * one(i, 3),
    drift = 0.35 * t * (one(i, 5) - 0.5);
  return [sin(a) * d + drift, cos(a) * d, -0.4 + 0.9 * t + 0.26 * t * t, ss(t / 0.8) * ss((LIFE - t) / 2.6)];
}
const VS = `
precision highp float;
attribute vec4 aAt;   // where it is, how bright
attribute vec4 aHow;  // height of the water, seed, 1: the streak on the water
uniform vec3 uCam;
varying vec2 vU;
varying vec2 vK;
void main() {
  vU = position.xy;
  vK = vec2(aAt.w, aHow.z);
  vec3 p = aAt.xyz;
  if (aHow.z < .5) {
    vec4 q = viewMatrix * vec4(p, 1.);
    q.xy += position.xy * max(1.5, -q.z * .028);
    gl_Position = aAt.w > .003 ? projectionMatrix * q : vec4(2., 2., 2., 1.);
    return;
  }
  // where a mirror shows it: on the way from the eye to it, nearer the lower the eye is
  float up = max(p.y - aHow.x, .05), eye = max(uCam.y - aHow.x, .3);
  vec2 to = p.xz - uCam.xz, dir = normalize(to);
  float d = length(to) * eye / (eye + up);
  vec2 at = uCam.xz + dir * d + dir * position.y * (.8 + d * .22) + vec2(-dir.y, dir.x) * position.x * (.35 + d * .012);
  vK.x *= .55 / (1. + up * .05);
  gl_Position = aAt.w > .003 ? projectionMatrix * viewMatrix * vec4(at.x, aHow.x + .1, at.y, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS = `
precision highp float;
uniform float uTime;
varying vec2 vU;
varying vec2 vK;
void main() {
  float r = length(vU);
  if (r > 1.) discard;
  vec3 c;
  if (vK.y < .5) {
    float core = smoothstep(.24, .13, r), halo = pow(1. - r, 2.6);
    c = vec3(1., .72, .66) * core * 3.2 + vec3(1., .16, .24) * halo * 1.15;
  } else {
    // broken by small waves
    float w = .62 + .38 * sin(vU.y * 19. + uTime * 2.1 + sin(vU.x * 3. + vU.y * 7. - uTime * 1.3) * 2.4) * sin(vU.y * 11. - uTime * 1.6 + vU.x * 2.);
    c = vec3(1., .22, .28) * pow(1. - r, 1.6) * w * w;
  }
  gl_FragColor = vec4(c * vK.x, 0.);
}`;
export class Fireballs {
  constructor(E, W, spec) {
    Object.assign(this, { E, W, spec, t: -1, sunk: 0 });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', this.at).setAttribute('aHow', this.how);
    this.mesh = new THREE.Mesh(g, E.mat(VS, FS, {}, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); // prettier-ignore
    this.mesh.frustumCulled = this.mesh.visible = false;
    this.mesh.renderOrder = 7;
    E.scene.add(this.mesh);
    if (spec.sinks) things.wear(spec.sinks[0], null, true);
  }
  /** step, line: how far the story is; wet: height of the water at a point */
  draw(dt, step, line, wet) {
    const { spec, W } = this,
      p = W.at(spec.at),
      on = step === spec.step && line >= spec.line,
      put = (r, a) => toScene(p.E + sin(p.yaw) * a + cos(p.yaw) * r, p.N + cos(p.yaw) * a - sin(p.yaw) * r);
    if (step === spec.step) this.y ??= wet(p.E, p.N) ?? undefined;
    if (spec.sinks) {
      const [id, n, [r, a]] = spec.sinks,
        [x, z] = put(r, a);
      if (step === spec.step && line === n && this.y !== undefined) {
        const t = (this.sunk += dt);
        things.wear(id, { x, y: this.y + 0.2 - 0.6 * ss(t / 6), z, turn: [-1.05 + 0.12 * sin(t * 1.3), 0.5 + 0.12 * t, 0.1 * sin(t * 0.9)], size: 1.25 }); // prettier-ignore
      } else things.wear(id, null);
    }
    if (!on || this.y === undefined) return void (this.mesh.visible = false);
    this.t = this.t < 0 ? 0 : this.t + dt;
    const A = this.at.array,
      H = this.how.array;
    let k = 0;
    for (let i = 0; k < MOST - 1 && born(i) < this.t; i++) {
      const t = this.t - born(i);
      if (t > LIFE) continue;
      const [r, a, up, glow] = ball(i, t),
        [x, z] = put(r, a);
      for (const flat of [1, 0]) {
        A.set([x, this.y + up, z, glow], k * 4);
        H.set([this.y, one(i, 7), flat, 0], k * 4);
        k++;
      }
    }
    this.mesh.visible = k > 0;
    this.mesh.geometry.instanceCount = k;
    this.at.needsUpdate = this.how.needsUpdate = true;
  }
  clear() {
    if (this.spec.sinks) things.wear(this.spec.sinks[0], null);
    this.E.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
