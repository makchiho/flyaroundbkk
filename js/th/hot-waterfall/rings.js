// The water answers: rings round whoever stands, wades or sits in it, and drops that fly when somebody steps in. Only for the page, inside P.here():
//   const water = rings(P);  water.ring(x, y, z, strength 0..1, how far it runs)   water.splash(x, y, z, strength)   water.step(dt) before every picture
//   touch(P, water, at)      the visitor's own body: at(x, y, z) -> null or { y: height of the water, room: metres to its edge }, all in metres of the place
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { play } from '../../play/index.js';
import { toCountry } from '../../land/frame.js';
import { body } from '../../play/walk.js';
const N = 96,
  LIFE = 2.6; // how many at once; seconds a ring lasts // prettier-ignore
const VS = `
precision highp float;
attribute vec4 iS;  // where, and when it began
attribute vec4 iA;  // strength, how far it runs (a ring) or its size (a drop), kind 0 ring | 1 drop, seed
attribute vec3 iV;  // speed of a drop
uniform float uNow;
uniform vec3 uEyeL;
varying vec2 vU;
varying vec4 vK;    // strength, seconds, how far, kind
varying vec3 vP;
void main() {
  float t = uNow - iS.w;
  vK = vec4(iA.x, t, iA.y, iA.z);
  vec3 p;
  if (iA.z < .5) {
    float r = min(iA.y, .2 + t * .62) + .12;
    vU = position.xy * r;
    p = iS.xyz + vec3(vU.x, .012, vU.y);
    if (t > ${LIFE.toFixed(1)}) vK.x = 0.;
  } else {
    vec3 c = iS.xyz + iV * t - vec3(0., 4.9 * t * t, 0.), f = normalize(uEyeL - c), side = normalize(vec3(f.z, 0., -f.x));
    vU = position.xy;
    // drawn out along its way
    p = c + side * position.x * iA.y + (cross(f, side) * position.y) * iA.y * (1. + .35 * abs(iV.y - 9.8 * t));
    if (c.y < iS.y - .02) vK.x = 0.;
  }
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  gl_Position = t >= 0. && vK.x > .004 ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying vec2 vU;
varying vec4 vK;
varying vec3 vP;
float hill(float x, float w) { x /= w; return exp(-x * x); }
void main() {
  vec3 L = uSkyCol * .75 + uSunCol * max(uSun.y, 0.) * .55 * shadow(vP, uSun) + localLight(vP, vec3(0., 1., 0.)) * .8;
  if (vK.w > .5) {
    float d = (1. - smoothstep(.3, 1., dot(vU, vU))) * .8 * vK.x;
    if (d < .01) discard;
    gl_FragColor = vec4(L * d, d);
    return;
  }
  float r = length(vU), t = vK.y, front = .08 + .62 * t, wide = .028 + .03 * t;
  // a crest, the hollow behind it, and two weaker ones that follow
  float up = hill(r - front, wide) + .6 * hill(r - front + wide * 4.2, wide) + .35 * hill(r - front + wide * 8.2, wide);
  float low = hill(r - front + wide * 2., wide) + .5 * hill(r - front + wide * 6.2, wide);
  float gone = pow(max(1. - t / ${LIFE.toFixed(1)}, 0.), 1.4) * smoothstep(0., .08, t) * (1. - smoothstep(vK.z * .75, vK.z, r)) * vK.x;
  // the side that is turned to the sky one looks into shines, the other is dark
  vec2 out_ = vU / max(r, .001);
  vec3 V = normalize(vP - uCam);
  float face = .55 + .45 * dot(out_, normalize(V.xz + 1e-4));
  float a = up * (.16 + .42 * face) * gone, b = low * .22 * gone;
  if (a + b < .004) discard;
  gl_FragColor = vec4(L * a, min(a * .7 + b, 1.));
}`;
export function rings(P) {
  const g = new THREE.InstancedBufferGeometry(), now = { value: 100 }; // prettier-ignore
  const buf = (n) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage);
  const S = buf(4), A = buf(4), V = buf(3); // prettier-ignore
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iS', S).setAttribute('iA', A).setAttribute('iV', V);
  g.instanceCount = N;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.Mesh(g, E.mat(VS, FS, { uEyeL: P.look.u.uEyeL, uNow: now }, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); // prettier-ignore
  m.name = P.id;
  m.renderOrder = 5;
  m.visible = false;
  E.scene.add(m);
  P.pose(m);
  let next = 0, last = -99; // prettier-ignore
  const put = (x, y, z, strength, far, kind, v = [0, 0, 0]) => {
    S.setXYZW(next, x, y, z, now.value);
    A.setXYZW(next, strength, far, kind, next);
    V.setXYZ(next, ...v);
    S.needsUpdate = A.needsUpdate = V.needsUpdate = true;
    next = (next + 1) % N;
    last = now.value;
  };
  return {
    mesh: m,
    ring: (x, y, z, s = 1, far = 1.2) => put(x, y, z, s, far, 0),
    splash(x, y, z, s = 1) {
      const r = Math.random; // every splash is one's own
      for (let i = 0; i < 10 + 14 * s; i++) { const a = r() * 6.283, v = (0.35 + 0.7 * r()) * (0.6 + 0.6 * s); put(x + 0.13 * Math.cos(a), y, z + 0.13 * Math.sin(a), 0.5 + 0.5 * r(), 0.009 + 0.013 * r(), 1, [v * Math.cos(a), (1 + 1.5 * r()) * (0.6 + 0.6 * s), v * Math.sin(a)]); } // prettier-ignore
    },
    step(dt) {
      now.value += dt;
      m.visible = now.value - last < LIFE;
    },
  };
}
export function touch(P, water, at) {
  let was = null, x0 = 0, z0 = 0, rest = 0; // prettier-ignore
  const sound = (s, p) => import('../../play/horn.js').then((m) => m.splash(s, p)).catch(() => {});
  return (dt) => {
    const { me } = play, on = play.mode === 'foot'; // prettier-ignore
    const [x, z] = P.site.toPlace(...toCountry(me.x, me.z)), y = me.y - P.y0, w = on ? at(x, y, z) : null; // prettier-ignore
    if (!w) return void (was = null);
    const far = Math.max(0.35, Math.min(1.5, w.room + 0.1));
    if (!was) {
      // stepped in: the harder, the higher one came from
      const s = Math.min(1, 0.45 + Math.abs(me.vy || 0) * 0.14);
      (water.splash(x, w.y, z, s), water.ring(x, w.y, z, 1, far), sound(0.6 + s, [me.x, P.y0 + w.y, me.z]));
      [x0, z0, rest] = [x, z, 0];
    }
    was = w;
    rest += dt;
    const way = Math.hypot(x - x0, z - z0);
    if (way > 0.42 || rest > (body.mode === 'sit' ? 3.4 : 2.4)) {
      water.ring(x, w.y, z, way > 0.42 ? 0.9 : 0.4, far);
      if (way > 0.42 && body.speed > 2) water.splash(x, w.y, z, 0.25);
      [x0, z0, rest] = [x, z, 0];
    }
  };
}
