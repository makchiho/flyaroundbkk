// The seven squid boats of the last bulb, out in the storm: dark but for the wheelhouse and a small lamp at the bow. Whoever has been alongside
// has told them where to go, and they hang out a white lamp. When the light of Bang Bao comes on again, one after the other they answer with all
// the green lamps they fish by. A mission asks for it with fleet: { boats: [[E, N], ...], lit: the step whose first words light them }.
// Or a calm one: { calm: true, boats, crew: { 2: 'khiao' }, blink: { boat, step, line } }: all burn from the start, light the sea and the sky's rim, have
// people on deck, and one of them blinks three times when that line is spoken.
// The boats share one model; all lamps are one draw call. Positions in country metres, put into the scene each frame since that moves.
import * as THREE from 'three';
import { toScene, toCountry } from '../../land/frame.js';
import { swell, height } from '../wheels-waves.js';
import * as solid from '../solid.js';
import { shine } from '../../th/lamplight.js';
import { ADD, LATE, late, uniforms } from '../../th/late.js';
import * as things from './things.js';
import { SQUID } from './loads.js';
import { body } from './bodies.js';
import { who as cast } from './cast.js';
import { play } from '../index.js';
import { aboard } from './world.js';
const { sin, cos, min, max, hypot, atan2, exp } = Math,
  BOW = 4.12, // the way the boats look, radians in (sin, cos) of east and north: into the waves
  NEAR = 75, // metres: alongside
  SEEN = 4200,
  WHITE = [1, 0.86, 0.62],
  GREEN = [0.16, 1, 0.5],
  EACH = SQUID.length + 13,
  // how far off the streak on the water glitters, metres from the boat towards the eye
  PATH = [7, 11, 16, 23, 32, 44, 60, 82, 110, 150],
  one = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1,
  // a lamp never becomes smaller than a dot or two of the picture; the glow round it is added to whatever is behind
  VS = `attribute vec4 aAt;attribute vec4 aInk;uniform float uThin;varying vec2 vP;varying vec4 vInk;varying float vK,vD;uniform float uTall;
void main(){vec4 q=viewMatrix*vec4(aAt.xyz,1.);float s=max(aAt.w,-q.z*uTall);vK=min(1.,aAt.w/s*1.6+.35)*exp(q.z*uThin);vP=position.xy;vInk=aInk;
 q.xy+=position.xy*s;q.z+=.4;vD=-q.z;gl_Position=projectionMatrix*q;}`,
  FS = `${LATE}varying vec2 vP;varying vec4 vInk;varying float vK,vD;uniform float uEx;
void main(){float r=length(vP);if(r>1.)discard;float heart=smoothstep(.16,.07,r),halo=pow(1.-r,3.)*.16;
 gl_FragColor=vec4((mix(vInk.rgb,vec3(1.),.55)*heart*2.6+vInk.rgb*halo)*vInk.a*vK*ahead(vD)/max(uEx,1e-3),1.);}`;
export class Fleet {
  constructor(E, spec) {
    Object.assign(this, { E, spec, t: 0, since: null });
    this.boats = spec.boats.map(([e, n], i) => ({
      E: e,
      N: n,
      i,
      yaw: BOW + 0.5 * (one(i) - 0.5),
      met: 0,
      green: 0,
      name: 'story: squid boat ' + i,
      up: false,
    }));
    this.hulls = things.several('squidboat', this.boats.length);
    const g = new THREE.InstancedBufferGeometry(),
      n = this.boats.length * EACH;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    this.at = new Float32Array(n * 4);
    this.ink = new Float32Array(n * 4);
    for (const [k, a] of [['aAt', this.at], ['aInk', this.ink]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)); // prettier-ignore
    this.u = uniforms({
      uEx: { value: 1 },
      uTall: { value: spec.calm ? 0.0075 : 0.012 },
      uThin: { value: spec.calm ? 1.6e-4 : 3.5e-4 },
    });
    this.lamps = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u, ...ADD }));
    this.lamps.frustumCulled = this.lamps.matrixAutoUpdate = false;
    this.g = g;
    this.off = late(this.lamps);
  }
  /** me: where the player is; lit: whether the lighthouse burns again */
  draw(me, dt, lit, step = 0, line = 0) {
    const { calm, blink: B } = this.spec;
    this.t += dt;
    if (calm) lit = true;
    if (B && (step > B.step || (step === B.step && line >= B.line))) this.wink = (this.wink ?? 0) + dt;
    if (lit) this.since ??= this.t;
    let n = 0;
    const pool = [];
    const put = (x, y, z, size, c, a) => {
      if (a < 0.01) return;
      this.at.set([x, y, z, size], n * 4);
      this.ink.set([...c, a], n * 4);
      n++;
    };
    for (const b of this.boats) {
      const far = hypot(b.E - me.E, b.N - me.N),
        seen = far < (calm ? 9000 : SEEN),
        close = far < (calm ? 1300 : SEEN);
      this.hulls.show(b.i, close);
      if (far < NEAR && me.ride) b.told = true;
      b.met += ((b.told || lit ? 1 : 0) - b.met) * (1 - exp(-dt * 1.5));
      const turn = this.since !== null && this.t - this.since > 1.2 + (b.i % 7) * 0.55;
      // the big lamps stutter before they burn
      b.green = calm ? 1 : turn ? min(1, b.green + dt * 0.8) : 0;
      if (B?.boat === b.i && this.wink > 0.5 && this.wink < 5.3 && ((this.wink - 0.5) / 1.6) % 1 < 0.5) b.green = 0;
      if (!seen) {
        this.still(b, false);
        continue;
      }
      const [x, z] = toScene(b.E, b.N),
        high = height(x, z),
        s = sin(b.yaw),
        c = cos(b.yaw),
        bow = swell(x + s * 5, z - c * 5, high),
        stern = swell(x - s * 5, z + c * 5, high),
        left = swell(x - c * 2, z - s * 2, high),
        right = swell(x + c * 2, z + s * 2, high),
        y = (solid.wet(x, z) ?? 0) + (bow + stern + left + right) / 4;
      EU.set(-atan2(bow - stern, 10), Math.PI - b.yaw, atan2(right - left, 4) * 0.7, 'YXZ');
      const m = this.hulls.at[b.i].makeRotationFromEuler(EU).setPosition(x, y, z);
      this.still(b, far < 160, x, y, z);
      if (calm) this.crew(b, m, far, me);
      const lamp = (p, size, ink, a) => (V.set(...p).applyMatrix4(m), put(V.x, V.y, V.z, size, ink, a)),
        fl = 0.85 + 0.15 * sin(this.t * 7 + b.i * 9);
      // the only thing to steer by in the storm: seen through the rain from a kilometre off, until the green lamps take over
      const hail = calm ? 0 : min(1, far / 300) * (1 - b.green);
      lamp([0, 7.5, -1.9], 3.2 + far * 0.03 * hail, WHITE, (1.5 + 1.6 * hail) * fl);
      lamp([0, 2.2, -1.2], 2.2, WHITE, 0.5);
      if (!calm) lamp([0, 3.5, 7.4], 3.2, WHITE, b.met * 1.8 * fl);
      const g = b.green;
      // from far away a boat is a green haze over the edge of the sea
      if (calm && g > 0 && far > 500)
        (lamp([0, 4, 0], 6 + far * 0.03, GREEN, 0.5 * min(1, (far - 500) / 900)),
          lamp([0, 3.6, 0], 3 + far * 0.004, GREEN, 1.6 * min(1, (far - 500) / 900)));
      if (g > 0)
        SQUID.forEach((p, i) => {
          if (!close && i % 5 !== 2) return;
          const on = g > one(i + b.i * 31) * 0.75 ? 1 : 0;
          lamp(
            [p[0], p[1] - 0.05, p[2]],
            close ? 2.1 : 4.2,
            GREEN,
            on * (0.75 + 0.25 * one(Math.floor(this.t * 14) + i) * (g < 1 ? 1 : 0) + (g < 1 ? 0 : 0.25)),
          );
        });
      // the streak each of them lays on the water towards whoever looks
      if (calm && g > 0) {
        const eye = this.E.camera.position, ux = eye.x - x, uz = eye.z - z, l = max(1, hypot(ux, uz)), long = min(1, l / 400), up = solid.wet(x, z) ?? 0; // prettier-ignore
        PATH.forEach((d, i) => {
          const s = d * (0.35 + 0.65 * long) * (1 + 0.5 * min(3, l / 1200));
          if (s > l * 0.8) return;
          const off = 0.9 * sin(this.t * (1.7 + 0.3 * i) + b.i * 5 + i * 2.4), on = 0.5 + 0.5 * sin(this.t * (2.3 + 0.41 * i) + b.i * 3 + i * 1.7); // prettier-ignore
          put(x + (ux * s - uz * off * 1.6) / l, up + 0.12, z + (uz * s + ux * off * 1.6) / l, 2.4 + 0.02 * s, GREEN, 0.75 * on * (1 - i / 12)); // prettier-ignore
        });
      }
      if (g > 0 && far < 400) pool.push({ E: b.E, N: b.N, y, r: 26, s: 1.3 * g, c: [0.14, 1, 0.45] });
    }
    this.g.instanceCount = n;
    this.lamps.visible = n > 0;
    this.g.attributes.aAt.needsUpdate = this.g.attributes.aInk.needsUpdate = true;
    this.u.uEx.value = this.E.sky?.uEx.value ?? 1;
    if (pool.length || this.pools) shine('story: squid boats', (this.pools = pool.length) ? pool : null);
  }
  /** two on each boat near by: one at the rail on the side of the visitor, one with the lines on the foredeck */
  crew(b, m, far, me) {
    const folk = play.folk;
    if (!folk?.put) return;
    if (far > 130) return void (b.men && (b.men.forEach((q) => q.api?.remove()), (b.men = null)));
    if (!b.men) {
      const who = this.spec.crew?.[b.i], C = who && cast(who); // prettier-ignore
      b.men = [0, 1].map((k) => {
        const q = k || !C ? body(`squid ${b.i} ${k}`, { body: 'man', age: 28 + ((b.i * 7 + k * 13) % 30) }) : body(who, C.look),
          name = k || !C ? undefined : { th: C.name[0], en: C.name[1] };
        q.api = folk.put({ id: `story squid ${b.i} ${k}`, E: b.E, N: b.N, y: 0.5, yaw: b.yaw, row: q.row, seed: q.seed, role: q.role, name, act: k ? 'mend' : 'listen', mute: true }); // prettier-ignore
        return q;
      });
    }
    const [px, pz] = toScene(me.E, me.N),
      side = (px - m.elements[12]) * m.elements[0] + (pz - m.elements[14]) * m.elements[2] > 0 ? 1 : -1;
    b.side = side * (b.side ?? side) < 0 && far < 40 ? b.side : side;
    b.men.forEach((q, k) => {
      V.set(...(k ? [-0.5 * b.side, 0.86, 3.5] : [1.25 * b.side, 0.53, 0.3])).applyMatrix4(m);
      const yaw = k ? b.yaw + 0.8 * b.side : atan2(px - V.x, V.z - pz),
        p = q.api.person,
        who = !k && this.spec.crew?.[b.i];
      if (who) { const [E, N] = toCountry(V.x, V.z); aboard.set(who, { E, N, y: V.y, yaw, tall: q.tall }); } // prettier-ignore
      q.api.goes?.(me.E, me.N, V.y, yaw); // the crowd only knows people near the one who plays
      if (p) Object.assign(p, { ridden: true, x: V.x, y: V.y, z: V.z, yaw, home: yaw, place: [V.x, V.y, V.z], act: null, base: k ? 'mend' : far < 70 ? 'wave' : 'listen', dry: true }); // prettier-ignore
    });
  }
  /** something to run into */
  still(b, yes, x, y, z) {
    if (!yes) return void (b.up && (solid.remove(b.name), (b.up = false)));
    if (b.up) return;
    b.up = true;
    const [e, n] = [sin(b.yaw), cos(b.yaw)];
    solid.add(b.name, { x, y: y - 1, z, boxes: [0, 0, atan2(n, e), 7.6, 1.9, 0, 3.4] });
  }
  clear() {
    for (const b of this.boats) (this.still(b, false), b.men?.forEach((q) => q.api?.remove()));
    aboard.clear();
    this.hulls.clear();
    shine('story: squid boats', null);
    this.off();
    this.lamps.geometry.dispose();
    this.lamps.material.dispose();
  }
}
const EU = new THREE.Euler(),
  V = new THREE.Vector3();
void max;
