// The white trail of a rocket, from the ramp up into the sky, and the cloud it leaves on the ground. In the page only; one draw call.
//   const t = trail(P, base);  t.set(seconds since the fire, does it rise) before every picture; below 0: nothing to see
import * as THREE from 'three';
import * as E from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { BURN, DIR, DRAG, PUSH } from './times.js';
const f = (x) => x.toFixed(4),
  END = 11.5, // seconds until the last powder smoulders out
  N = 150, PUFFS = 26, GONE = 95; // prettier-ignore
const VS = `
precision highp float;
attribute vec3 aK;   // place along the trail 0..1 or number of the puff, side or seed, 0 trail | 1 puff
uniform float uS, uUp;
uniform vec3 uEyeL, uBase;
varying vec2 vU;
varying vec4 vK;     // how thick, age, metres along, kind
varying vec3 vP;
float climb(float t) { return t < ${f(BURN)} ? ${f(PUSH / 2)} * t * t : ${f((PUSH / 2) * BURN * BURN)} + ${f((PUSH * BURN) / DRAG)} * (1. - exp(-${f(DRAG)} * (t - ${f(BURN)}))); }
// where the smoke is now that left the rocket at second e: the higher, the farther the wind has taken it, and every height has a wind of its own
vec3 where(float e, float k) {
  float h = climb(e), old = max(0., uS - e);
  vec3 w = vec3(.55 + .0030 * h + .5 * sin(h * .011), 0., .25 + .4 * sin(h * .017 + 1.3)) * old;
  float curl = min(old * .10, 2.4) * k;
  return uBase + vec3(${DIR.map(f).join(', ')}) * h + w + curl * vec3(sin(h * .043 + 1.7 * sin(h * .013)), 0., cos(h * .037 + 2. * sin(h * .011)));
}
void main() {
  vec3 p; float a, r;
  if (aK.z < .5) {
    float e = pow(aK.x, .62) * ${f(END)}, x = min(e, uS), old = uS - x;
    // the band turns with the line of the wind alone: with every curl in it, it would fold over itself
    vec3 c = where(x, 1.), q = where(x + .4, 0.) - where(max(x - .4, 0.), 0.);
    vec3 f = normalize(uEyeL - c), side = normalize(cross(q + vec3(0., 1e-4, 0.), f));
    r = .5 + 1.5 * (1. - exp(-old * .55)) + .115 * old;
    a = uUp * step(e, uS + .15) * smoothstep(${f(END)}, ${f(END * 0.72)}, e) * exp(-old * .028) * (1. - smoothstep(${f(GONE - 25)}, ${f(GONE)}, uS));
    p = c + side * aK.y * r;
    vU = vec2(aK.y, 0.);
    vK = vec4(a, old, climb(x), 0.);
  } else {
    // a cloud rolls out from under the ramp, low and wide; of the one that stays only half
    float k = aK.x, s = aK.y, born = k * mix(5., 1.6, uUp), old = uS - born, an = s * 6.283 + k * 40.;
    float out_ = (1. - exp(-max(old, 0.) * .5)) * (3. + 9. * s) * mix(.45, 1., uUp);
    r = (.8 + 3.6 * (1. - exp(-max(old, 0.) * .3)) + .05 * old) * (.7 + .6 * s) * mix(.6, 1., uUp);
    vec3 c = uBase + vec3(cos(an) * out_, -uBase.y + r * .55 + (1. - uUp) * 4. * s + .22 * max(old, 0.) * s, sin(an) * out_) + vec3(.6, 0., .3) * max(old, 0.) * .8;
    vec3 f = normalize(uEyeL - c), side = normalize(vec3(f.z, 0., -f.x)), top = cross(f, side);
    a = step(0., old) * smoothstep(0., .8, old) * exp(-old * mix(.10, .055, uUp)) * .85;
    p = c + side * position.x * r + top * position.y * r;
    vU = position.xy;
    vK = vec4(a, old, s * 90., 1.);
  }
  vP = (modelMatrix * vec4(p, 1.)).xyz;
  gl_Position = vK.x > .004 && uS >= 0. ? projectionMatrix * modelViewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS =
  COMMON +
  `
precision highp float;
varying vec2 vU;
varying vec4 vK;
varying vec3 vP;
void main() {
  float r = vK.w < .5 ? abs(vU.x) : length(vU);
  if (r > 1.) discard;
  float grow = .5 + 1.5 * (1. - exp(-vK.y * .55)) + .115 * vK.y;
  vec2 u = vK.w < .5 ? vec2(vU.x * .13, vK.z / grow * .13) : vU * .17 + vK.z;
  float a = ns(u * .55 + vec2(vK.y * .004, 0.)).r, b = ns(u * 1.7 - vec2(0., vK.y * .006)).g;
  float torn = smoothstep(0., 26., vK.y);
  float q = r + (a - .5) * mix(.5, 1.5, torn) + (b - .5) * mix(.2, .8, torn);
  float d = (1. - smoothstep(.12, .95, q)) * (1. - smoothstep(.55, 1., r)) * mix(1., smoothstep(.2, .7, a * .55 + b * .45 + .12), torn) * vK.x;
  if (d < .004) discard;
  vec3 V = normalize(vP - uCam);
  float mu = dot(V, uSun), ph = .5 + 1.5 * pow(max(mu, 0.), 5.) + .35 * max(mu, 0.);
  // the side towards the sun is brighter: the profile stands for a round body
  float lit = .78 + .32 * (b - r * .35);
  vec3 L = vec3(.95, .95, .94) * (uSkyCol * .62 + uGndCol * .26 + uSunCol * max(uSun.y + .12, 0.) * ph * lit * (vK.w < .5 ? 1. : shadow(vP, uSun)));
  // the first instant glows
  L += vec3(1.6, .75, .25) * exp(-vK.y * 5.) * vK.x;
  gl_FragColor = vec4(L * d, d);
}`;
export function trail(P, base) {
  const K = [], O = [], I = []; // prettier-ignore
  for (let i = 0; i <= N; i++) for (const s of [-1, 1]) (K.push(i / N, s, 0), O.push(0, 0, 0)); // prettier-ignore
  for (let i = 0; i < N; i++) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  for (let i = 0; i < PUFFS; i++) {
    const n = K.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) (K.push(i / PUFFS, (i * 0.618) % 1, 1), O.push(x, y, 0)); // prettier-ignore
    I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(O), 3));
  g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 3));
  g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { uS: { value: -1 }, uUp: { value: 1 }, uBase: { value: new THREE.Vector3(...base) }, uEyeL: P.look.u.uEyeL };
  const m = new THREE.Mesh(g, E.mat(VS, FS, u, { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); // prettier-ignore
  m.name = P.id;
  m.renderOrder = 6;
  m.visible = false;
  E.scene.add(m);
  P.pose(m);
  return {
    mesh: m,
    set(since, up) {
      m.visible = since >= 0 && since < GONE;
      u.uS.value = since;
      u.uUp.value = up ? 1 : 0;
    },
  };
}
