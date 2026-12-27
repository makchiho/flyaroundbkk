// The Star Parade of Tha Rae: star lanterns of paper on bamboo along the whole way, people before their houses, four cars with a star each behind
// whoever leads, and at the end stars on small rafts out on the lake. A step asks for it with parade: { from, to, water: [E, N], end: [E, N] }.
// Two draw calls for the stars and their poles; positions in country metres, put into the scene each frame since that moves.
import * as THREE from 'three';
import { toScene } from '../../land/frame.js';
import * as people from '../../mod/people.js';
import { Path } from './mover.js';
const { sin, cos, PI, max, min, hypot, floor } = Math,
  MOST = 300,
  EACH = 15, // metres from pole to pole
  WIDE = 3.7, // of the middle of the lane
  CARS = 4,
  GAP = 15, // metres from car to car
  INK = [0xffc860, 0xff7a3a, 0xff4a56, 0xffe6b0, 0x5ac8f0, 0x9ae070].map((c) => new THREE.Color(c)),
  one = (i, k = 1) => (((sin(i * 127.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1,
  VS = `attribute vec3 aInk;attribute vec4 aHow;varying vec3 vP,vInk;varying float vT;uniform float uTime;
void main(){vP=position;vInk=aInk;vT=aHow.x;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;}`,
  // paper lit from within: brightest at the heart, the ribs of bamboo dark at the edges, each flame with a flicker of its own
  FS = `precision highp float;varying vec3 vP,vInk;varying float vT;uniform float uEx,uTime;
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float r=length(vP.xy),a=atan(vP.x,vP.y),k=abs(fract(a*5./6.2831853+.5)-.5)*2.,
 rib=smoothstep(.0,.07,k)*smoothstep(0.,.05,1.-k),f=.9+.1*sin(uTime*(4.+3.*vT)+vT*40.),heart=exp(-r*r*3.2);
 vec3 c=mix(vInk*vInk*1.15,vInk*1.4+vec3(.5,.36,.16),heart)*mix(.35,1.,rib)*(.78+.22*n.x);gl_FragColor=vec4(c*f*1.25/max(uEx,1e-3),1.);}`;
function star() {
  const P = [],
    rim = (k) => ((r, a) => [r * sin(a), r * cos(a), 0])(k % 2 ? 0.4 : 1, (k * PI) / 5);
  for (const s of [1, -1])
    for (let k = 0; k < 10; k++) {
      const t = [[0, 0, 0.26 * s], rim(k), rim(k + 1)];
      P.push(...(s > 0 ? [t[0], t[2], t[1]] : t).flat());
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  return g;
}
export class Parade {
  constructor(E, W, spec, line) {
    Object.assign(this, { E, W, spec, path: new Path(line), t: 0, k: 0, s: 0, cars: [], best: 0 });
    const g = star();
    this.ink = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    g.setAttribute('aInk', this.ink);
    g.setAttribute('aHow', this.how);
    this.u = { uEx: { value: 1 }, uTime: { value: 0 } };
    this.stars = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: THREE.DoubleSide }), MOST); // prettier-ignore
    this.poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 5, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x0d0a06 }), MOST); // prettier-ignore
    for (const m of [this.stars, this.poles]) {
      m.frustumCulled = false;
      m.count = 0;
      E.scene.add(m);
    }
    // where a pole stands: [E, N, height of the ground, turn, seed]
    this.at = [];
    for (let s = 8, i = 0; s < this.path.long - 10; s += EACH, i++)
      for (const side of [1, -1]) {
        const [e, n, yaw] = this.path.pose(s + (side > 0 ? 0 : EACH / 2)),
          off = side * (WIDE + 0.5 * one(i, side));
        this.at.push({ E: e + cos(yaw) * off, N: n - sin(yaw) * off, yaw, side, y: null, i: this.at.length });
      }
    // whoever has come out to see it
    this.folk = this.at
      .filter((p) => one(p.i, 5) < 0.62)
      .map((p) => {
        const d = 0.9 + one(p.i, 6), a = p.yaw + (1.6 * one(p.i, 7) - 0.8), seed = 0.001 + 0.998 * one(p.i, 8); // prettier-ignore
        return { E: p.E + cos(p.yaw) * p.side * d * 0.7 + sin(p.yaw) * (1.5 + d), N: p.N - sin(p.yaw) * p.side * d * 0.7 + cos(p.yaw) * (1.5 + d), y: null, face: a, side: p.side, yaw: p.yaw, seed, who: people.outfitOf(seed, 'stand') }; // prettier-ignore
      });
  }
  put(e, n, y, size, yaw, seed, ink, lean = 0) {
    if (this.k >= MOST) return;
    const [x, z] = toScene(e, n);
    M.compose(V.set(x, y, z), Q.setFromEuler(R.set(0, PI - yaw, lean, 'YXZ')), S.setScalar(size));
    this.stars.setMatrixAt(this.k, M);
    INK[ink % INK.length].toArray(this.ink.array, this.k * 3);
    this.how.array[this.k * 4] = seed;
    this.k++;
  }
  pole(e, n, y, h) {
    if (this.b >= MOST) return;
    const [x, z] = toScene(e, n);
    this.poles.setMatrixAt(this.b++, M.compose(V.set(x, y, z), Q.identity(), S.set(1, h, 1)));
  }
  /** own: where the first car stands once its driver has got out */
  draw(me, dt, high, own = null) {
    this.t += dt;
    this.k = this.b = 0;
    // the poles near by get their ground a few at a time
    let ask = 12;
    const near = (p, r) => abs(p.E - me.E) < r && abs(p.N - me.N) < r;
    for (const p of this.at) {
      if (!near(p, 420)) continue;
      if (p.y === null || (ask > 0 && near(p, 160) && !p.sure)) {
        if (ask-- <= 0) continue;
        p.y = high(p.E, p.N);
        p.sure = near(p, 160);
      }
      const h = 2.7 + 0.7 * one(p.i, 2),
        sway = 0.05 * sin(this.t * 1.1 + p.i);
      this.pole(p.E, p.N, p.y, h);
      this.put(p.E, p.N, p.y + h + 0.3, 0.42 + 0.16 * one(p.i, 3), p.yaw, one(p.i, 4), p.i * 5 + (p.i >> 2), sway);
    }
    for (const p of this.folk) {
      if (!near(p, 90)) continue;
      p.y ??= high(p.E, p.N);
      const [x, z] = toScene(p.E, p.N),
        to = near(p, 30) ? Math.atan2(me.E - p.E, me.N - p.N) : p.yaw - (p.side * PI) / 2;
      people.lead(x, p.y, z, Math.atan2(-cos(to), sin(to)), 0, 0, 0.4, 0, p.seed, p.who, 0);
    }
    // the cars behind: as far along the way as the first has ever been, each at its distance
    const q = this.path.along(me.E, me.N, this.s);
    if (q.off < 40) this.s = max(this.s, q.s);
    for (let i = 0; i < CARS; i++) {
      const key = 'parade' + i,
        c = (this.cars[i] ??= { s: null, v: 0 }),
        want = this.s - GAP * (i + 1);
      if (want < 4) continue; // it waits round the corner until there is room
      if (c.s === null) ((c.s = want), this.W.mover(key, { kind: 'pickup', who: null }));
      const v = min(11, max(0, (want - c.s) * 0.9));
      c.v += (v - c.v) * min(1, dt * 2);
      c.s += c.v * dt;
      const [e, n, yaw] = this.path.pose(c.s),
        E = e - cos(yaw) * 1.5,
        N = n + sin(yaw) * 1.5;
      this.W.pose(key, E, N, yaw, c.v);
      c.y = high(E, N);
      const [be, bn] = [E - sin(yaw) * 1.7, N - cos(yaw) * 1.7];
      this.pole(be, bn, c.y + 0.6, 1.6);
      this.put(be, bn, c.y + 2.75, 0.95, yaw, one(i, 9), i + 1, 0.03 * sin(this.t * 1.7 + i));
    }
    if (own) {
      const [e, n, yaw] = [own.E - sin(own.yaw ?? 0) * 1.75, own.N - cos(own.yaw ?? 0) * 1.75, own.yaw ?? 0],
        y = high(own.E, own.N);
      this.pole(e, n, y + 0.6, 1.6);
      this.put(e, n, y + 2.5, 0.85, yaw, 0.3, 0);
    }
    // out on the water, for whoever is still there
    const w = this.spec.water;
    if (w && hypot(w[0] - me.E, w[1] - me.N) < 500) {
      const [ue, un] = this.spec.out;
      for (let i = 0; i < 46; i++) {
        const d = 14 + 150 * one(i, 11) ** 1.4 + ((this.t * 0.12) % 6),
          a = (one(i, 12) - 0.5) * (1.7 - 0.004 * d),
          e = w[0] + d * (ue * cos(a) + un * sin(a)),
          n = w[1] + d * (un * cos(a) - ue * sin(a)),
          wet = this.W.wet?.(e, n);
        if (wet !== undefined && wet !== null)
          this.put(
            e,
            n,
            wet + 0.62 + 0.04 * sin(this.t * 1.3 + i),
            0.5,
            Math.atan2(ue, un) + 0.7 * (one(i, 13) - 0.5),
            one(i, 14),
            floor(6 * one(i, 15)),
            0.05 * sin(this.t + i),
          );
      }
    }
    this.stars.count = this.k;
    this.poles.count = this.b;
    this.stars.instanceMatrix.needsUpdate =
      this.poles.instanceMatrix.needsUpdate =
      this.ink.needsUpdate =
      this.how.needsUpdate =
        true;
    this.u.uEx.value = this.E.sky?.uEx.value ?? 1;
    this.u.uTime.value = this.t % 1000;
  }
  clear() {
    for (let i = 0; i < CARS; i++) this.W.mover('parade' + i, null);
    for (const m of [this.stars, this.poles]) {
      this.E.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }
  }
}
const M = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  R = new THREE.Euler(),
  S = new THREE.Vector3(),
  { abs } = Math;
