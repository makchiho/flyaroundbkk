// The way through the air, as something that could hang there: paper lanterns. A gate is a ring of them, a string of small lights leads from
// one gate to the next, and where one is to come down they stand in a circle and rise. Flown through, a ring lets go and drifts away.
// One draw call, a few hundred billboards; everything in country metres, put into the scene each frame.
import * as THREE from 'three';
import { toScene } from '../../land/frame.js';
const MOST = 220,
  RING = 26, // lanterns to a gate
  { sin, cos, min, max, hypot, atan2, PI, exp } = Math,
  VS = `attribute vec4 aAt;attribute vec4 aLook;varying vec2 vP;varying vec4 vL;uniform float uTall;
void main(){vec4 q=viewMatrix*vec4(aAt.xyz,1.);float s=max(aAt.w,-q.z*uTall*aLook.w);
 float c=cos(aLook.y),n=sin(aLook.y);vec2 p=position.xy;vP=p;vL=aLook;
 q.xy+=mat2(c,n,-n,c)*(p*vec2(2.1,2.1))*s;gl_Position=projectionMatrix*q;}`,
  FS = `precision highp float;varying vec2 vP;varying vec4 vL;uniform float uEx,uTime;
void main(){vec2 p=vP*2.1;float f=.86+.14*sin(uTime*(5.+3.*vL.x)+vL.x*40.);
 // a tall paper bag, narrower below, with the flame at its foot
 float w=mix(.36,.56,smoothstep(-.8,.55,p.y)),top=smoothstep(.98,.72,p.y+p.x*p.x*.9),e=fwidth(p.x)*1.2+.02,
  bag=smoothstep(w+e,w-e,abs(p.x))*top*smoothstep(-.8-e,-.8+e,p.y),
  up=clamp((p.y+.8)/1.7,0.,1.),rib=1.-.16*smoothstep(.8,1.,abs(cos(p.x/w*4.7)));
 vec3 paper=mix(vec3(1.,.5,.12),vec3(.86,.10,.015),pow(up,.6))*rib,flame=vec3(1.,.93,.7)*exp(-dot(p-vec2(0.,-.62),p-vec2(0.,-.62))*9.);
 float halo=exp(-dot(p,p)*1.15)*.34*(1.-smoothstep(1.6,2.1,length(p)));
 vec3 c=mix(vec3(1.,.5,.16),paper+flame*.8,bag)*f*1.15;float a=max(bag*.96,halo)*vL.z;
 if(a<.004)discard;gl_FragColor=vec4(c/max(uEx,1e-3),a);}`;
export class Lanterns {
  constructor(E) {
    this.E = E;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    this.at = new Float32Array(MOST * 4); // x, y, z, size
    this.look = new Float32Array(MOST * 4); // seed, lean, how much of it there is, whether it keeps a size on the screen
    for (const [k, a] of [['aAt', this.at], ['aLook', this.look]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)); // prettier-ignore
    this.u = { uEx: { value: 1 }, uTime: { value: 0 }, uTall: { value: 0.0048 } };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      }), // prettier-ignore
    );
    this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = this.mesh.visible = false;
    this.mesh.renderOrder = 4;
    E.scene.add(this.mesh);
    this.g = g;
    this.t = 0;
    this.rings = new Map(); // name of the place -> { E, N, y, yaw, on 0..1, gone: seconds since it was flown through }
  }
  /** marks: those of the interface; me: where the player is; high(E, N) -> height of what stands there */
  draw(marks, me, dt, high) {
    this.t += dt;
    const want = marks.filter((m) => m.kind === 'gate' || m.kind === 'go');
    let from = me;
    want.forEach((m, i) => {
      const key = Math.round(m.E) + ',' + Math.round(m.N);
      let r = this.rings.get(key);
      if (!r) {
        const far = hypot(m.E - from.E, m.N - from.N);
        this.rings.set(key, (r = { E: m.E, N: m.N, yaw: far > 1 ? atan2(m.E - from.E, m.N - from.N) : 0, on: 0, gone: 0 }));
      }
      r.gate = m.kind === 'gate';
      r.next = i === 0;
      r.seen = this.t;
      r.y = r.gate ? m.y : high(m.E, m.N);
      r.after = from === me ? null : from;
      from = r;
    });
    let n = 0;
    const put = (E, N, y, size, seed, lean, a, hold = 1) => {
      if (n >= MOST || a < 0.01) return;
      const [x, z] = toScene(E, N);
      this.at.set([x, y, z, size], n * 4);
      this.look.set([seed, lean, a, hold], n * 4);
      n++;
    };
    for (const [key, r] of this.rings) {
      const here = r.seen === this.t;
      if (here) ((r.on += (1 - r.on) * (1 - exp(-dt * 1.6))), (r.gone = 0));
      else if ((r.gone += dt) > 4) {
        this.rings.delete(key);
        continue;
      }
      const near = 1 - exp(-hypot(r.E - me.E, r.N - me.N) / 60),
        a = r.on * (here ? 1 : max(0, 1 - r.gone / 4)),
        k = r.gone,
        c = cos(r.yaw),
        s = sin(r.yaw),
        R = r.gate ? 15 : 9;
      if (r.gate)
        for (let i = 0; i < RING; i++) {
          const q = (i / RING) * 2 * PI,
            seed = (i * 0.618) % 1,
            sway = 0.5 * sin(this.t * 0.8 + seed * 9),
            u = cos(q) * (R + k * 3 * seed) + sway,
            v = sin(q) * (R + k * 2) + 0.4 * sin(this.t * 1.1 + seed * 20) + k * k * (0.8 + seed) + 1.2 * k;
          put(r.E + c * u, r.N - s * u, r.y + v, r.next ? 2.1 : 1.8, seed, 0.12 * sin(this.t + seed * 7), a * (r.next ? 1 : 0.75), 1); // prettier-ignore
        }
      else
        for (let i = 0; i < 40; i++) {
          // a circle on the roof, and a few that go up from it
          const seed = (i * 0.618) % 1,
            up = i > 15 ? (this.t * 0.05 + seed) % 1 : 0,
            q = (i / 16) * 2 * PI + (i > 15 ? up * 2 : 0);
          put(r.E + cos(q) * R * (1 - up * 0.5), r.N + sin(q) * R * (1 - up * 0.5), r.y + 1.1 + up * 60 + k * 3, i > 15 ? 1.2 : 1.5, seed, 0.1 * sin(this.t + i), a * (up ? min(1, (1 - up) * 2, up * 12) : 1), i > 15 ? 0.6 : 0.8); // prettier-ignore
        }
      // the string of lights that leads here: from the ring before it, or from ahead of whoever flies
      if (!here) continue;
      const o = r.after ?? { E: me.E, N: me.N, y: me.y },
        dE = r.E - o.E,
        dN = r.N - o.N,
        far = hypot(dE, dN),
        step = max(34, far / 16);
      for (let d = r.after ? step : (Math.floor(70 / step) + 1) * step; d < far - 18; d += step) {
        // counted from the goal, so that they hang still while one flies along them
        const f = d / far,
          b = r.after ? f : 1 - (Math.floor((far - d) / step) * step) / far;
        if (b < 0.02) continue;
        const sag = 7 * sin(b * PI);
        put(o.E + dE * b, o.N + dN * b, o.y + (r.y - o.y) * b - sag, 0.8, (d * 0.37) % 1, 0, a * near * (r.next ? 0.85 : 0.5), 0.62); // prettier-ignore
      }
    }
    this.mesh.visible = n > 0;
    if (!n) return;
    this.g.instanceCount = n;
    this.g.attributes.aAt.needsUpdate = this.g.attributes.aLook.needsUpdate = true;
    this.u.uEx.value = this.E.sky?.uEx.value ?? 1;
    this.u.uTime.value = this.t % 1000;
  }
  clear() {
    this.rings.clear();
    this.mesh.visible = false;
  }
}
