// The line of lights on the Ping at Tak: coconut shells with a flame in each, one behind the other down the river to the bend. The others' lie on
// the water already and are kindled one after the other, away from the bank; whoever plays lets theirs go at the end of the line, one with each beat
// that is met, and where a beat is missed there is a gap. After the story they burn down one by one.
// A mission asks for it with floats: { step: the step in which they are let go, way: [[E, N], ...] from the bank down the river }.
// Two draw calls: the flames (laid over the picture, th/late.js) and the shells near by.
import * as THREE from 'three';
import { toScene } from '../../land/frame.js';
import * as solid from '../solid.js';
import { shine } from '../../th/lamplight.js';
import { ADD, LATE, late, uniforms } from '../../th/late.js';
const { sin, cos, min, max, hypot, atan2, floor } = Math,
  GAP = 0.9, // metres from one to the next
  FIRST = 0.2, // where the others' begin, along the way
  PACE = 0.42, // metres a second: so the river takes them
  BOWLS = 44, // so many shells are more than a flame
  FIRE = [1, 0.56, 0.2],
  one = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1,
  soft = (x) => ((x = min(1, max(0, x))), x * x * (3 - 2 * x)),
  VS = `attribute vec4 aAt;attribute float aOn;uniform float uTall;varying vec2 vP;varying float vK,vD;
void main(){vec4 q=viewMatrix*vec4(aAt.xyz,1.);float s=max(aAt.w,-q.z*uTall);vK=aOn*min(1.,aAt.w/s*1.3+.12);vP=position.xy;
 q.xy+=position.xy*s;q.z+=.15;vD=-q.z;gl_Position=projectionMatrix*q;}`,
  FS = `${LATE}varying vec2 vP;varying float vK,vD;uniform float uEx;uniform vec3 uInk;
void main(){float r=length(vP);if(r>1.)discard;float heart=smoothstep(.2,.05,length(vP*vec2(1.5,.8))),halo=pow(1.-r,3.)*.2;
 gl_FragColor=vec4((mix(uInk,vec3(1.,.9,.7),.6)*heart*2.4+uInk*halo)*vK*ahead(vD)/max(uEx,1e-3),1.);}`,
  // half a shell: bright within, dark without, a little light through the rim
  BV = `attribute vec4 aAt;attribute float aOn;varying float vH,vOn;
void main(){vH=position.y;vOn=aOn;gl_Position=projectionMatrix*viewMatrix*vec4(aAt.xyz+position,1.);}`,
  BF = `precision highp float;varying float vH,vOn;uniform float uEx;
void main(){vec3 c=gl_FrontFacing?vec3(.05,.022,.01)+vec3(.5,.16,.03)*vOn*smoothstep(-.03,.03,vH)*.35:vec3(.06,.03,.015)+vec3(1.,.5,.16)*vOn*.8;
 gl_FragColor=vec4(c/max(uEx,1e-3),1.);}`;
const instanced = (g, n) => {
  const o = new THREE.InstancedBufferGeometry(),
    at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage),
    on = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
  o.setIndex(g.index);
  o.setAttribute('position', g.attributes.position);
  o.setAttribute('aAt', at);
  o.setAttribute('aOn', on);
  return { o, at, on };
};
export class Floats {
  constructor(E, spec) {
    Object.assign(this, { E, spec, t: 0, since: null, mine: [], left: null });
    const line = new THREE.CatmullRomCurve3(
      spec.way.map(([e, n]) => new THREE.Vector3(e - spec.way[0][0], 0, n - spec.way[0][1])),
    );
    this.long = line.getLength();
    this.way = line.getSpacedPoints(floor(this.long / 2)).map((p) => [p.x + spec.way[0][0], p.z + spec.way[0][1]]);
    this.many = floor((this.long - FIRST) / GAP);
    const quad = new THREE.PlaneGeometry(2, 2),
      bowl = new THREE.SphereGeometry(0.075, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 0.045, 0);
    this.fire = instanced(quad, this.many + 90);
    this.bowl = instanced(bowl, BOWLS);
    this.uEx = { value: 1 };
    this.fires = new THREE.Mesh(this.fire.o, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: uniforms({ uEx: this.uEx, uTall: { value: 0.0036 }, uInk: { value: new THREE.Vector3(...FIRE) } }), ...ADD })); // prettier-ignore
    this.bowls = new THREE.Mesh(this.bowl.o, new THREE.ShaderMaterial({ vertexShader: BV, fragmentShader: BF, uniforms: { uEx: this.uEx }, side: THREE.DoubleSide })); // prettier-ignore
    for (const m of [this.fires, this.bowls]) m.frustumCulled = m.matrixAutoUpdate = m.visible = false;
    E.scene.add(this.bowls);
    this.off = late(this.fires);
  }
  /** the story is over: they burn down, each in its own time */
  leave() {
    this.left ??= this.t;
  }
  /** i: the step the story is at, m: what the step keeps (its beats). false: the last one has gone out */
  draw(dt, i, m) {
    this.t += dt;
    const { t, spec, left } = this;
    if (left === null && i === spec.step && m?.notes) {
      // once more from the beginning: theirs are taken back, the others' stay
      if (this.m !== m) ((this.m = m), (this.mine = []));
      this.since ??= t;
      m.notes.forEach((n, k) => n.hit > 0 && !this.mine.some((q) => q.k === k) && this.mine.push({ k, born: t }));
    }
    // taken up again after the last of them was let go
    if (left === null && this.since === null && i > spec.step) {
      this.since = t - 26;
      this.mine = Array.from({ length: 14 }, (_, k) => ({ k, born: t - 22 + k * 1.5 }));
    }
    if (this.since === null) return left === null;
    if (left !== null && t - left > 26) return false;
    const { fire, bowl, way } = this,
      run = t - this.since,
      eye = this.E.camera.position,
      near = [];
    let n = 0;
    const put = (s, seed, lit) => {
      const k = max(0, s / 2),
        j = min(way.length - 2, floor(k)),
        [a, b] = [way[j], way[j + 1]],
        f = min(1, k - j),
        // they do not swim as if on a string
        off = 0.22 * sin(seed * 2.4 + t * 0.3) * min(1, s / 4),
        yaw = atan2(b[0] - a[0], b[1] - a[1]),
        [x, z] = toScene(a[0] + (b[0] - a[0]) * f + cos(yaw) * off, a[1] + (b[1] - a[1]) * f - sin(yaw) * off);
      if (j % 8 === 0 || this.level === undefined) this.level = solid.wet(x, z) ?? this.level;
      if (this.level === undefined) return;
      const y = this.level + 0.012 * sin(t * 1.7 + seed * 1.3),
        far = hypot(x - eye.x, z - eye.z),
        on =
          lit *
          (0.84 + 0.16 * sin(t * (6 + 3 * one(seed)) + seed * 7)) *
          (left === null ? 1 : 1 - soft((t - left - 3 - 20 * one(seed + 5)) / 2));
      if (far < 26) near.push([x, y, z, on, far]);
      if (on < 0.01) return;
      fire.at.setXYZW(n, x, y + 0.1, z, 0.34);
      fire.on.setX(n++, on);
      // what it lays on the water, towards the eye
      if (far < 40 && n < this.many + 80) {
        const d = 0.3 + 0.12 * sin(t * 2.1 + seed);
        fire.at.setXYZW(n, x + ((eye.x - x) / far) * d, y + 0.03, z + ((eye.z - z) / far) * d, 0.22);
        fire.on.setX(n++, on * 0.16);
      }
    };
    for (let k = 0; k < this.many; k++) {
      const s = FIRST + k * GAP + run * PACE;
      if (s < this.long) put(s, k, soft((run * 55 - k * GAP) / 14) * soft((this.long - s) / 25));
    }
    for (const q of this.mine) put(0.2 + (t - q.born) * PACE, 900 + q.k, soft((t - q.born) / 0.5));
    near.sort((a, b) => a[4] - b[4]);
    const b = min(BOWLS, near.length);
    for (let k = 0; k < b; k++) (bowl.at.setXYZW(k, ...near[k]), bowl.on.setX(k, near[k][3]));
    fire.o.instanceCount = n;
    bowl.o.instanceCount = b;
    for (const q of [fire, bowl]) q.at.needsUpdate = q.on.needsUpdate = true;
    this.fires.visible = n > 0;
    this.bowls.visible = b > 0;
    this.uEx.value = this.E.sky?.uEx.value ?? 1;
    // a warm light on whoever kneels there
    const [E, N] = way[0],
      glow = soft(run / 3) * (left === null ? 1 : 1 - soft((t - left - 4) / 14));
    shine('story: line of lights', glow > 0.01 ? [{ E, N, y: (this.level ?? 0) + 0.35, r: 6, s: 0.8 * glow, c: FIRE }] : null);
    return true;
  }
  clear() {
    shine('story: line of lights', null);
    this.E.scene.remove(this.bowls);
    this.off();
    for (const m of [this.fires, this.bowls]) (m.geometry.dispose(), m.material.dispose());
  }
}
