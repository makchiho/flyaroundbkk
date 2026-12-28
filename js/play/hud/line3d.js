// The way, drawn on the road itself: a soft band that begins a little ahead of you and fades out forty metres on, in the lane one
// drives in; and a thin light with a ring at its foot where somebody waits or where you are going. Both only while there is a goal.
import * as THREE from 'three';
import { O } from '../../land/frame.js';
import { hooks } from '../../hooks.js';
import { ground, ready } from '../solid.js';
import { land } from '../../land/index.js';
import { ONEWAY } from '../route.js';
import { clear } from './clear.js';
import { kept } from './save.js';
import { play } from '../index.js';
const { abs, hypot, min, max, floor, ceil, exp } = Math,
  STEP = 1.5, // metres between two points of the band
  MOST = 48, // points
  FIXED = { fixed: true }, // the road, not the roof of whoever drives there just now
  REACH = 7, // so many on either side round off a corner
  LANE = [3.6, 3.4, 3.2, 1.8, 1.7, 1.3, 1, 0, 0]; // how far left of the middle, by the class of the road, where traffic goes both ways
// as bright on the screen by day as at night: the exposure is divided out
const OUT = `gl_FragColor=vec4(c/max(uEx,1e-3),a);`,
  BAND_VS = `attribute vec2 aS;varying vec3 vS;void main(){vec4 p=viewMatrix*vec4(position,1.);vS=vec3(aS,-p.z);gl_Position=projectionMatrix*p;}`,
  BAND_FS = `precision highp float;varying vec3 vS;uniform float uEx,uTime,uFrom,uIn,uFade,uEnd,uMove;
void main(){float s=vS.y,d=abs(vS.x),
 // arrow heads that travel along it
 q=fract((s-uTime*7.*uMove-(1.-d)*1.6)/16.),h=smoothstep(.0,.03,q)*smoothstep(.2,.17,q),
 w=fwidth(d),edge=1.-smoothstep(1.-max(w*1.5,.22),1.,d),
 // close by one looks through it, further on it has to be found
 a=edge*mix(.22,.4,smoothstep(5.,24.,vS.z))*(1.+.35*h)*smoothstep(uFrom,uFrom+uIn,s)*(1.-smoothstep(uFade*.45,uFade,s-uFrom))*(1.-smoothstep(uEnd-5.,uEnd,s));
 vec3 c=mix(vec3(1.,.09,.33),vec3(1.,.62,.78),h*.6)*.8;${OUT}}`,
  POST_VS = `uniform vec3 uAt;uniform float uR;varying vec3 vP;void main(){vec3 p=position;vP=p;vec4 q;
 if(p.z>.5){q=viewMatrix*vec4(uAt+vec3(p.x*uR,.12,p.y*uR),1.);}
 else{vec4 b=viewMatrix*vec4(uAt+vec3(0.,p.y*46.,0.),1.);b.x+=p.x*max(.16,-b.z*.0016);q=b;}
 gl_Position=projectionMatrix*q;}`,
  POST_FS = `precision highp float;varying vec3 vP;uniform float uEx,uTime,uMove,uA;
void main(){vec3 c=vec3(1.,.2,.45);float a;
 if(vP.z>.5){float r=length(vP.xy),w=fract(uTime*.45*uMove);a=(1.-smoothstep(.0,.035,abs(r-.93)))*.95+(1.-smoothstep(.0,.05,abs(r-w*.93)))*.5*(1.-w)*uMove+.1*step(r,.93);}
 else{a=(1.-abs(vP.x))*exp(-vP.y*2.6)*.85*smoothstep(0.,.01,vP.y);c=mix(c,vec3(1.),.35);}
 a*=uA;${OUT}}`;
const ORDER = 4;
export class Line {
  constructor(E) {
    this.E = E;
    const u = (this.u = {
        uEx: { value: 1 },
        uTime: { value: 0 },
        uFrom: { value: 0 },
        uIn: { value: 6 }, // metres in which it comes up
        uFade: { value: 40 }, // metres after which it is gone: far enough for the next decision, and the road stays a road
        uEnd: { value: 0 }, // where the route ends
        uMove: { value: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1 },
      }),
      look = (vs, fs, more) =>
        new THREE.ShaderMaterial({
          vertexShader: vs,
          fragmentShader: fs,
          uniforms: { ...u, ...more },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          // the opaque alpha of what is behind tells the antialiasing what moves: leave it alone
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        }),
      g = (this.g = new THREE.BufferGeometry()),
      index = [];
    this.p = new Float32Array(MOST * 6);
    this.s = new Float32Array(MOST * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aS', new THREE.BufferAttribute(this.s, 2).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < MOST - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(index);
    this.band = new THREE.Mesh(g, look(BAND_VS, BAND_FS));
    this.band.material.polygonOffset = true;
    this.band.material.polygonOffsetFactor = this.band.material.polygonOffsetUnits = -4;
    // the light and its ring in one shape: z 1 marks the ring
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, -1, 1, 1, -1, 1, -1, 1, 1, 1, 1, 1]), 3)); // prettier-ignore
    q.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
    this.at = { uAt: { value: new THREE.Vector3() }, uR: { value: 4 }, uA: { value: 0 } };
    this.post = new THREE.Mesh(q, look(POST_VS, POST_FS, this.at));
    for (const m of [this.band, this.post]) {
      m.frustumCulled = m.matrixAutoUpdate = m.visible = false;
      m.renderOrder = ORDER;
      E.scene.add(m);
    }
    this.route = null;
    this.first = -1; // number of the first point in the band
    this.goal = [NaN, NaN];
    hooks.shift.push(() => ((this.first = -1), (this.goal[0] = NaN)));
  }
  /** Points every STEP metres along the route, moved into the lane, made as they are needed */
  follow(route) {
    this.route = route;
    this.n = 0;
    this.i = 0;
    this.run = 0; // metres along the route at point i of its line
    this.pts = []; // E, N, height or null, one metre to the left where traffic goes both ways
    this.first = -1;
  }
  more(upTo) {
    const { line, parts, length } = this.route,
      n = line.length / 2;
    while (this.pts.length < upTo && this.n * STEP <= length) {
      const s = this.n * STEP;
      let l = 0;
      while (this.i < n - 1) {
        l = hypot(line[this.i * 2 + 2] - line[this.i * 2], line[this.i * 2 + 3] - line[this.i * 2 + 1]);
        if (this.run + l >= s) break;
        this.run += l;
        this.i++;
      }
      if (this.i >= n - 1) break;
      const f = l ? (s - this.run) / l : 0,
        i = this.i * 2,
        dx = (line[i + 2] - line[i]) / (l || 1),
        dy = (line[i + 3] - line[i + 1]) / (l || 1);
      let part = parts?.[0];
      for (const p of parts || []) if (p.at <= s) part = p;
      const lane = !part || part.f & ONEWAY ? 0 : LANE[part.c] || 0;
      this.pts.push([
        line[i] + dx * l * f - dy * lane,
        line[i + 1] + dy * l * f + dx * lane,
        null,
        lane ? -dy : 0,
        lane ? dx : 0,
      ]);
      this.n++;
    }
  }
  height(k, y) {
    const p = this.pts[k];
    if (p[2] !== null) return p[2];
    const x = p[0] - O.x,
      z = -p[1] - O.z,
      g = ground(x, z, y + 0.6, FIXED),
      h = g ? g.y : land.at(x, z);
    // for good once the streets there have arrived. To ask is dear, and they arrive from here outwards: after a no nobody asks further on
    if (this.asks > 0 && !ready(x, z)) this.asks = 0;
    if (this.asks > 0) {
      p[2] = h;
      this.asks--;
      if (p[3] || p[4]) {
        const d = clear((E, N) => ground(E - O.x, -N - O.z, h + 0.6, FIXED)?.kind, p[0], p[1], p[3], p[4]);
        p[0] += p[3] * d;
        p[1] += p[4] * d;
      }
    }
    return h;
  }
  /** now: way of way.js; me; ring: { E, N, r, floor: it is on a floor at the height y } to stand the light on instead of the goal, or null */
  draw(way, me, dt, ring, out) {
    const { band, post, u } = this,
      r = kept.set.line && out ? way.route : null;
    u.uEx.value = this.E.sky?.uEx.value ?? 1;
    u.uTime.value = (u.uTime.value + dt) % 1000;
    if (r !== this.route) r ? this.follow(r) : (this.route = null);
    way.drawn = r ? this.pts : null;
    band.visible = !!r;
    if (r) {
      const foot = me.by === 'foot',
        wide = foot ? 0.16 : /cycle|scooter/.test(me.by) ? 0.2 : 0.26, // half of it, metres
        s = r.length - (way.now?.left ?? r.length),
        first = max(0, floor(s / STEP) - 1);
      // again now and then, too, as long as the streets under some of it have not arrived
      if (first !== this.first || wide !== this.wide || (this.loose && this.again++ > 30)) {
        this.first = first;
        this.again = 0;
        this.wide = wide;
        this.asks = 3;
        this.more(first + MOST);
        const n = min(MOST, this.pts.length - first);
        let y = me.y;
        // corners of the drawn line are rounded, as one drives them: every point is the middle of its neighbours, the near ones counting more
        const L = this.pts.length - 1,
          soft = (this.soft ||= []);
        for (let k = -1; k <= n; k++) {
          const j = max(0, min(L, first + k)),
            R = min(REACH, j, L - j),
            o = (soft[k + 1] ||= [0, 0]);
          o[0] = o[1] = 0;
          for (let q = -R; q <= R; q++) for (const c of [0, 1]) o[c] += (this.pts[j + q][c] * (R + 1 - abs(q))) / (R + 1) ** 2;
        }
        for (let k = 0; k < n; k++) {
          const p = soft[k + 1],
            a = soft[k],
            b = soft[k + 2],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            l = hypot(dx, dy) || 1;
          y = this.height(first + k, y);
          for (const [q, side] of [
            [0, -1],
            [1, 1],
          ]) {
            const o = (k * 2 + q) * 3;
            this.p[o] = p[0] - O.x + (dy / l) * side * wide;
            this.p[o + 1] = y + 0.09;
            this.p[o + 2] = -p[1] - O.z + (dx / l) * side * wide;
            this.s[(k * 2 + q) * 2] = side;
            this.s[(k * 2 + q) * 2 + 1] = (first + k) * STEP;
          }
        }
        this.loose = this.pts.slice(first, first + n).some((p) => p[2] === null);
        this.g.setDrawRange(0, max(0, n - 1) * 6);
        this.g.attributes.position.needsUpdate = this.g.attributes.aS.needsUpdate = true;
      }
      // from the front bumper on, never under whoever drives; on foot from a step ahead
      u.uFrom.value = max(0, s + (foot ? 1 : (play.ride?.size?.[2] || 4) / 2 + 0.3));
      u.uEnd.value = r.length;
      u.uIn.value = foot ? 4 : 6;
    }
    const g = ring || way.goal;
    post.visible = !!g && out;
    if (!g) return;
    if (g.y !== this.goal[2] || g.E !== this.goal[0] || g.N !== this.goal[1] || this.turn++ > 60) {
      // again now and then: the ground there may only have arrived meanwhile
      this.goal = [g.E, g.N, g.y];
      this.turn = 0;
      const x = g.E - O.x,
        z = -g.N - O.z,
        d = hypot(g.E - me.E, g.N - me.N);
      this.at.uAt.value.set(
        x,
        d < 250 ? (ground(x, z, g.floor ? g.y + 1 : max(land.at(x, z), me.y) + 1, FIXED) ?? { y: land.at(x, z) }).y : land.at(x, z),
        z,
      );
      this.at.uR.value = g.r ? min(9, g.r * 0.5) : 4;
    }
    this.at.uA.value += (1 - this.at.uA.value) * (1 - exp(-dt * 3));
  }
}
export const points = (metres) => ceil(metres / STEP);
