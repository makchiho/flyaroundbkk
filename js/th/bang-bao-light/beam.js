// The lamp of the lighthouse and its two beams, which sweep over the sea after dark: long cones, seen by the damp of the air, more so in rain. Only
// for the page. light.js says whether it burns.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { O } from '../../land/frame.js';
import { shine } from '../lamplight.js';
import { ADD, LATE, late, uniforms } from '../late.js';
import { LAMP } from './place.js';
import { light } from './light.js';
const LONG = 1500, // metres
  ROUND = 16; // seconds for a whole turn: each of the two beams passes every eight
// a flat strip that turns its face to the eye, along the beam: x 0..1 out, y -1..1 across
const VS = `uniform vec2 uDir;uniform vec3 uFrom;varying vec2 vU;varying float vS,vN,vD;
void main(){float d=position.x*position.x*${LONG}.;vec3 dir=normalize(vec3(uDir.x,-.012,uDir.y))*position.z,at=uFrom+dir*d,see=normalize(at-cameraPosition),
 side=normalize(cross(dir,see));vU=vec2(position.x,position.y);float to=dot(dir,normalize(cameraPosition-uFrom));vS=mix(.22,3.2,pow(max(to,0.),24.))+.35*max(to,0.);
 vN=smoothstep(4.,90.,distance(at,cameraPosition))*.85+.15; // thin where one stands in it
 vec4 q=viewMatrix*vec4(at+side*position.y*(.42+d*.028),1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
  FS = `${LATE}varying vec2 vU;varying float vS,vN,vD;uniform float uK,uEx;
void main(){float d=vU.x*vU.x,a=1.-abs(vU.y),core=a*a*(3.-2.*a);
 float f=.5*core*exp(-d*3.4)*(1.-smoothstep(.75,1.,vU.x))/(.55+d*26.)*vN;gl_FragColor=vec4(vec3(1.,.93,.74)*f*vS*uK*ahead(vD)/max(uEx,1e-3),1.);}`,
  // the lamp itself, and the glare when a beam meets the eye
  VL = `uniform vec3 uFrom;uniform float uTall;varying vec2 vP;varying float vD;void main(){vec4 q=viewMatrix*vec4(uFrom,1.);vP=position.xy;float s=max(2.6,-q.z*uTall);q.xy+=position.xy*s;q.z+=1.4;vD=-q.z;gl_Position=projectionMatrix*q;}`,
  FL = `${LATE}varying vec2 vP;varying float vD;uniform float uK,uEx,uGlare;
void main(){float r=length(vP);if(r>1.)discard;float c=smoothstep(.2,.08,r)*3.+pow(1.-r,3.)*(.3+2.4*uGlare);gl_FragColor=vec4(vec3(1.,.93,.74)*c*uK*(.5+uGlare)*ahead(vD)/max(uEx,1e-3),1.);}`;
export function beam(P) {
  const u = uniforms({ uDir: { value: new THREE.Vector2(1, 0) }, uFrom: { value: new THREE.Vector3() }, uK: { value: 0 }, uEx: { value: 1 }, uGlare: { value: 0 }, uTall: { value: 0.012 } }), // prettier-ignore
    A = [],
    I = [],
    N = 40;
  for (const s of [1, -1]) {
    const o = A.length / 3;
    for (let i = 0; i <= N; i++) for (const y of [-1, 0, 1]) A.push(i / N, y, s);
    for (let i = 0; i < N; i++) for (const k of [0, 1]) { const a = o + i * 3 + k; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } // prettier-ignore
  }
  const own = (V, F, a, i) => {
    const g = new THREE.BufferGeometry(),
      m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: u, side: THREE.DoubleSide, ...ADD })); // prettier-ignore
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)).setIndex(i);
    m.frustumCulled = m.matrixAutoUpdate = m.visible = false;
    m.name = P.id;
    m.off = late(m);
    return m;
  };
  const all = [own(VS, FS, A, I), own(VL, FL, [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], [0, 1, 2, 1, 3, 2])];
  let k = 0,
    shone = -1;
  return (dt, t) => {
    if (P.state === 'gone') {
      if (all[0].parent)
        (all.forEach((m) => (m.off(), m.geometry.dispose(), m.material.dispose())), shine('bang-bao light', null));
      return;
    }
    const night = Math.min(1, (E.G.uNight?.value ?? 0) * 1.4),
      want = light.out ? 0 : night;
    // a big bulb warms up, and goes out more quickly than that
    k += (want - k) * (1 - Math.exp(-dt * (want > k ? 1.1 : 5)));
    const on = k > 0.01;
    for (const m of all) m.visible = on;
    if (on) {
      const a = ((t % ROUND) / ROUND) * 2 * Math.PI,
        [x, y, z] = [P.at[0] + LAMP[0], P.y0 + LAMP[1], P.at[1] + LAMP[2]],
        c = E.camera.position,
        l = Math.hypot(c.x - x, c.z - z) || 1;
      u.uDir.value.set(Math.cos(a), Math.sin(a));
      u.uFrom.value.set(x, y, z);
      u.uK.value = k * (1 + 0.9 * (E.G.uRain?.value ?? 0));
      u.uEx.value = E.sky?.uEx.value ?? 1;
      u.uGlare.value = Math.abs((Math.cos(a) * (c.x - x) + Math.sin(a) * (c.z - z)) / l) ** 160;
    }
    const step = Math.round(k * 4) / 4;
    if (step !== shone) {
      shone = step;
      const [x, z] = P.at;
      shine(
        'bang-bao light',
        step ? [{ E: x + O.x + LAMP[0] + 3, N: -(z + O.z) - LAMP[2], y: P.y0, r: 17, s: 0.55 * step, c: [1, 0.9, 0.7] }] : null,
      );
    }
  };
}
