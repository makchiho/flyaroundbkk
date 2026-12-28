// What hangs in the air before a fall: spray that is thrown out from its foot, and the damp of the forest in which the light of the sun stands, cut
// into shafts by the shadows of the leaves. Large soft clouds that lie over one another, one draw call for all steps. Only for the page.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
const PUFFS = 7;
const VS = `
precision highp float;
attribute vec4 iS;    // the source, and its strength; more than 2: damp of the forest, less 2
attribute vec4 iQ;    // number of the puff 0..1, seed, the way out from the fall (x, z)
uniform float uTime;
uniform vec3 uEyeL;
uniform vec2 uPuff;   // how much larger than at Erawan, and how many metres away the last is seen
varying vec2 vU;
varying vec4 vK;      // how thick, seed, age 0..1, damp or spray
varying vec4 vP;      // place in the world, height over the water
void main() {
  float damp = step(2., iS.w), s0 = iS.w - 2. * damp, life = mix(3.4, 17., damp), t = uTime / life + iQ.x + iQ.y, age = fract(t), sec = age * life;
  float s = fract(sin(floor(t) * 12.9898 + iQ.y * 78.233 + iQ.x * 37.7) * 43758.5453), s2 = fract(s * 57.31);
  // thrown out and up by the wind that the water brings down, then it only drifts and sinks
  float out_ = damp > .5 ? .12 * sec : (1. + 1.7 * s) * s0 * (1. - exp(-sec * 1.1)), up = damp > .5 ? .5 + 3.4 * s : (.35 + 1.5 * s2 * s0) * (1. - exp(-sec * 1.6)) - .05 * sec;
  vec3 c = iS.xyz + uPuff.x * vec3(iQ.z * out_ - iQ.w * (s2 - .5) * 1.8, up, iQ.w * out_ + iQ.z * (s2 - .5) * 1.8);
  float r = damp > .5 ? (2.4 + 1.6 * s) * uPuff.x : (.45 + 1.25 * age) * (.6 + .5 * s) * (.55 + .45 * s0) * uPuff.x;
  vec3 f = normalize(uEyeL - c), side = normalize(vec3(f.z, 0., -f.x)), top = cross(f, side);
  vU = position.xy;
  float d = distance(uEyeL, c);
  vK = vec4(s0 * smoothstep(0., .18, age) * smoothstep(1., .35, age) * smoothstep(damp > .5 ? 2.5 : .8, damp > .5 ? 6. : 2.6, d) * (1. - smoothstep(uPuff.y * .64, uPuff.y, d)), s, age, damp);
  vec3 p = c + side * position.x * r + top * position.y * r * .85;
  vP = vec4((modelMatrix * vec4(p, 1.)).xyz, p.y - iS.y);
  gl_Position = vK.x > .002 ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying vec2 vU;
varying vec4 vK, vP;
uniform vec2 uPuff;
void main() {
  float r = dot(vU, vU);
  if (r > 1. || vP.w < 0.) discard;
  float a = vK.y * 6.28, c = cos(a), s = sin(a);
  vec2 u = mat2(c, s, -s, c) * vU;
  float n = ns(u * .13 + vK.y * 7. + vec2(0., -vK.z * .06)).r * .65 + ns(u * .34 + vK.y * 3.).g * .35;
  // soft at its rim, and where it lies on the water
  float d = pow(1. - r, 1.5) * smoothstep(.26, .72, n) * vK.x * smoothstep(0., .5, vP.w), sun = shadow(vP.xyz, uSun) * smoothstep(0., .1, uSun.y);
  float mu = max(dot(normalize(vP.xyz - uCam), uSun), 0.);
  vec3 L;
  if (vK.w > .5) {
    // damp air is seen only where the sun stands in it
    d *= .15 * sun * (.35 + .65 * smoothstep(.85, .3, uSun.y));
    L = uSunCol * (.30 + 1.1 * mu * mu * mu) + uSkyCol * .2;
  } else {
    d *= .5;
    L = vec3(.93, .97, .96) * mix(1., 1.6, step(2., uPuff.x)) * (uSkyCol * .72 + uSunCol * (sun * (.20 + .9 * pow(mu, 5.)) + max(uSun.y, 0.) * .10));
  }
  if (d < .003) discard;
  gl_FragColor = vec4(L * d, d);
}`;
/** spray: [x, y, z, strength 0..1, out x, out z] at the feet of the falls, out: the way it is thrown; damp: [x, y, z, strength] */
export function mist(P, spray, damp, size = 1, far = 70) {
  const rows = [...spray, ...damp.map(([x, y, z, s]) => [x, y, z, 2 + s, 0.8, 0.6])], n = rows.length * PUFFS; // prettier-ignore
  const g = new THREE.InstancedBufferGeometry(), S = new Float32Array(n * 4), Q = new Float32Array(n * 4); // prettier-ignore
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  rows.forEach(([x, y, z, s, u, w], i) => {
    for (let k = 0; k < PUFFS; k++) (S.set([x, y, z, s], (i * PUFFS + k) * 4), Q.set([k / PUFFS, (i * 0.6180339) % 1, u, w], (i * PUFFS + k) * 4)); // prettier-ignore
  });
  g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)).setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const m = new THREE.Mesh(g, E.mat(VS, FS, { uEyeL: P.look.u.uEyeL, uPuff: { value: new THREE.Vector2(size, far) } }, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); // prettier-ignore
  m.name = P.id;
  m.renderOrder = 6;
  E.scene.add(m);
  P.pose(m);
  return m;
}
