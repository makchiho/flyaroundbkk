// The rocket of the rain festival. A tower of bamboo in an open field, the rocket hanging on its side with a tail three times its length; then
// it goes up on a column of white smoke, bends over and comes down behind the trees, where it sticks in the mud.
// A mission asks for it with rocket: { at, off: [right, ahead], step, line, land, side: [right, ahead], from }: where the tower stands, by which line of
// which step it is lit, and where it lies afterwards, to be seen from step `from` on; from step `back` on it lies at home: lies [right, ahead, turn]. The two models are in loads.js, the smoke is one draw call.
import * as THREE from 'three';
import { COMMON } from '../../glsl.js';
import { toScene } from '../../land/frame.js';
import * as things from './things.js';
const { sin, cos, PI, min, max, hypot, exp, floor } = Math,
  MOST = 220,
  FUSE = 1.1, // seconds from the match to the leap
  BURN = 6.5,
  HOLD = 6, // metres from the ground to its middle, as it hangs there
  one = (i, k = 1) => (((sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1;
const VS = `
precision highp float;
attribute vec4 aAt;   // where it is, and how wide
attribute vec4 aHow;  // how thick, seed, age 0..1, fire in it
varying vec2 vU;
varying vec4 vK;
varying vec3 vP;
void main() {
  vU = position.xy;
  vK = aHow;
  vec4 q = viewMatrix * vec4(aAt.xyz, 1.);
  // gone where the eye stands in it
  vK.x *= smoothstep(aAt.w * .4, aAt.w * 1.5, -q.z);
  q.xy += position.xy * aAt.w;
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vP = aAt.xyz + (right * position.x + up * position.y) * aAt.w;
  gl_Position = vK.x > .002 ? projectionMatrix * q : vec4(2., 2., 2., 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
uniform float uFoot;
varying vec2 vU;
varying vec4 vK;
varying vec3 vP;
void main() {
  float r = dot(vU, vU);
  if (r > 1.) discard;
  float a = vK.y * 6.28, c = cos(a), s = sin(a);
  vec2 u = mat2(c, s, -s, c) * vU;
  float a1 = ns(u * .16 + vK.y * 7. + vec2(0., -vK.z * .12)).r, a2 = ns(u * .43 + vK.y * 3. + vec2(vK.z * .08, 0.)).g;
  float q = sqrt(r) + (a1 - .5) * 1.1 + (a2 - .5) * .5;
  float d = (1. - smoothstep(.25, .95, q)) * (1. - smoothstep(.6, 1., r)) * vK.x * smoothstep(0., 1.8, vP.y - uFoot);
  if (d < .004) discard;
  // a ball of smoke: its own round side to the sun, darker below
  vec3 n = normalize(vec3(vU * .8 + (vec2(a1, a2) - .5) * .9, .7)),
    N = n.x * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) + n.y * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + n.z * vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]),
    V = normalize(vP - uCam);
  float mu = max(dot(V, uSun), 0.);
  vec3 L = vec3(.86, .85, .83) * (uSkyCol * (.55 + .25 * N.y) + uGndCol * (.3 - .2 * N.y) + uSunCol * step(0., uSun.y) * (.16 + .42 * max(dot(N, uSun) * .6 + .4, 0.) + .5 * pow(mu, 8.)));
  L += vec3(2.6, 1.15, .28) * vK.w * exp(-3.5 * r);
  gl_FragColor = vec4(L * d, d);
}`;
export class Rocket {
  constructor(E, W, spec) {
    Object.assign(this, { E, W, spec, t: -1, k: 0, born: 0, puffs: [], fallen: null, base: null, clock: 0 });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', this.at).setAttribute('aHow', this.how);
    this.mesh = new THREE.Mesh(g, E.mat(VS, FS, { uFoot: { value: 0 } }, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); // prettier-ignore
    this.mesh.frustumCulled = this.mesh.visible = false;
    this.mesh.renderOrder = 6;
    E.scene.add(this.mesh);
    for (const id of ['tower', 'bangfai']) things.wear(id, null, true);
  }
  /** where the tower stands, once there is ground under it */
  place(high) {
    const s = this.spec,
      p = this.W.at(s.at),
      yaw = p.yaw ?? 0,
      [r, a] = s.off,
      E = p.E + sin(yaw) * a + cos(yaw) * r,
      N = p.N + cos(yaw) * a - sin(yaw) * r;
    this.base = { E, N, y: high(E, N), yaw };
    // it goes over towards where it will be found
    const l = this.W.at(s.land),
      d = hypot(l.E - E, l.N - N);
    this.way = [(l.E - E) / d, (l.N - N) / d];
  }
  /** t seconds after it was lit: [along its way, up, how steep 1..-1] */
  path(t) {
    const u = max(0, t - FUSE),
      b = min(u, BURN),
      s = (0.5 * 26 * b * b) / (1 + 0.16 * b) + max(0, u - BURN) * 62,
      over = s * s * 0.00022;
    return [over, s - over * 0.35];
  }
  now() {
    const [a, h] = this.path(this.t),
      b = this.base;
    return { E: b.E + this.way[0] * a, N: b.N + this.way[1] * a, y: b.y + HOLD + h };
  }
  puff(E, N, y, size, life, fire, up = 0.8) {
    const i = this.born++;
    this.puffs.push({ E, N, y, size, life, fire, up, t: 0, seed: one(i), d: one(i, 2) * 2 * PI });
    if (this.puffs.length > MOST - 12) this.puffs.shift();
  }
  /** lit: the match is at it */
  draw(me, dt, high, lit, late, back) {
    this.clock += dt;
    if (!this.base) this.place(high);
    const b = this.base,
      near = hypot(me.E - b.E, me.N - b.N) < 900;
    if (near && this.t < 0) b.y = high(b.E, b.N);
    const [x, z] = toScene(b.E, b.N);
    things.wear('tower', near ? { x, y: b.y, z, turn: [0, PI - b.yaw, 0], size: 1 } : null);
    if (lit && this.t < 0) this.t = 0;
    if (this.t >= 0) this.fly(dt);
    const up = this.t < 0 ? { E: b.E, N: b.N, y: b.y + HOLD } : this.t < FUSE + BURN + 4 ? this.now() : null;
    this.up = up;
    let there = null;
    if (up && near) {
      const [X, Z] = toScene(up.E, up.N),
        q = this.t > FUSE ? this.path(this.t + 0.1)[0] - this.path(this.t)[0] : 0,
        lean = this.t > FUSE ? Math.atan2(q, max(0.01, this.path(this.t + 0.1)[1] - this.path(this.t)[1])) : 0,
        w = Math.atan2(this.way[0], this.way[1]);
      // it shivers before it lets go
      const j = this.t >= 0 && this.t < FUSE ? 0.02 * sin(this.t * 90) : 0;
      there = { x: X + j, y: up.y, z: Z, turn: [lean, PI - w, 0], size: 1 };
      if (this.t < FUSE) there.turn = [0, PI - b.yaw, 0];
    } else if (back) there = this.rest(high);
    else if (late) there = this.lie(me, high);
    things.wear('bangfai', there);
    this.smoke(dt);
  }
  fly(dt) {
    const was = this.t;
    this.t += dt;
    const b = this.base;
    if (this.t < FUSE + 0.9) {
      // out over the ground on all sides
      for (let k = floor(was * 22); k < floor(this.t * 22); k++) {
        const w = one(k, 3) * 2 * PI,
          r = 0.4 + 1.6 * one(k, 4);
        this.puff(b.E + sin(w) * r, b.N + cos(w) * r, b.y + 0.8 + 2 * one(k, 5), 1.5, 11, this.t > FUSE * 0.6 ? 0.8 : 0.25, 0.5);
      }
    }
    const from = max(was, FUSE);
    if (this.t > FUSE && this.t < FUSE + BURN) {
      const h0 = this.path(from)[1],
        h1 = this.path(this.t)[1],
        n = min(9, Math.ceil((h1 - h0) / 3.2));
      for (let k = 0; k < n; k++) {
        const [a, h] = this.path(from + ((this.t - from) * k) / n);
        this.puff(b.E + this.way[0] * a, b.N + this.way[1] * a, b.y + HOLD + 1 + h, 1.15, 26, h > h1 - 8 ? 1 : 0, 0.15);
      }
    }
  }
  // stuck in the mud at the end of the race, a thread of smoke over it
  lie(me, high) {
    const s = this.spec;
    if (!this.fallen) {
      const p = this.W.at(s.land),
        yaw = p.yaw ?? 0,
        [r, a] = s.side,
        E = p.E + sin(yaw) * a + cos(yaw) * r,
        N = p.N + cos(yaw) * a - sin(yaw) * r;
      if (hypot(me.E - E, me.N - N) > 350) return null;
      this.fallen = { E, N, y: high(E, N), yaw: yaw + 0.9, t: 0 };
    }
    const f = this.fallen,
      [x, z] = toScene(f.E, f.N);
    if (hypot(me.E - f.E, me.N - f.N) < 200) f.y = high(f.E, f.N);
    f.t += this.dt ?? 0.03;
    if (f.t > 0.35) ((f.t = 0), this.puff(f.E, f.N, f.y + 1, 0.35, 7, 0, 1.1));
    // nose down: the tail stands up in the air
    return { x, y: f.y + 4.3, z, turn: [PI - 0.5, PI - f.yaw, 0], size: 1 };
  }
  // carried home, flat in the grass
  rest(high) {
    const s = this.spec,
      p = this.W.at(s.home),
      yaw = p.yaw ?? 0,
      [r, a, turn] = s.lies,
      E = p.E + sin(yaw) * a + cos(yaw) * r,
      N = p.N + cos(yaw) * a - sin(yaw) * r,
      w = yaw + (turn * PI) / 180,
      // it is long: both ends on the ground
      nose = high(E + sin(w) * 4.5, N + cos(w) * 4.5),
      tail = high(E - sin(w) * 4.5, N - cos(w) * 4.5),
      [x, z] = toScene(E, N);
    return {
      x,
      y: max((nose + tail) / 2, high(E, N)) + 0.17,
      z,
      turn: [PI / 2 - Math.atan2(nose - tail, 9), PI - w, 0],
      size: 1,
    };
  }
  smoke(dt) {
    this.dt = dt;
    let k = 0;
    const A = this.at.array,
      H = this.how.array;
    this.puffs = this.puffs.filter((p) => (p.t += dt) < p.life);
    for (const p of this.puffs) {
      const a = p.t / p.life,
        r = p.size * (1 + 3.6 * (1 - exp(-p.t * 0.55))),
        go = p.size * 1.5 * (1 - exp(-p.t * 0.8)), // each its own way out
        [x, z] = toScene(p.E + sin(p.d) * go + p.t * 0.55, p.N + cos(p.d) * go + p.t * 0.25);
      A.set([x, p.y + p.up * 3 * (1 - exp(-p.t * 0.4)), z, r], k * 4);
      H.set([0.72 * min(1, p.t * 9) * (1 - a) ** 1.3, p.seed, a, p.fire * exp(-p.t * 5)], k * 4);
      k++;
    }
    this.mesh.visible = k > 0;
    this.mesh.material.uniforms.uFoot.value = (this.fallen ?? this.base).y;
    this.mesh.geometry.instanceCount = k;
    this.at.needsUpdate = this.how.needsUpdate = true;
  }
  clear() {
    for (const id of ['tower', 'bangfai']) things.wear(id, null);
    this.E.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
