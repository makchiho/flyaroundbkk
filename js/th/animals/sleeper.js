// Bats asleep: fur, ears, a face, wings folded round the body with their fingers laid together, toes hooked into the rock. The nearest two of a cave
// have all of it, the others the same shape with few corners (cave.js); those awake are of swarm.js. Nothing is made before somebody comes that near.
//   begin(camera); put(x, y, z, yaw, size, seed, t, near) y: the rock it hangs from; end()
import * as THREE from 'three';
import { mat, scene } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { moving } from '../../traffic/moving.js';
const { sin, cos, hypot, PI, max, min, sqrt, abs } = Math;
const MOST = [2, 40]; // near, far
// Matter: 0 fur, 1 bare skin of wings and ears, 2 eye and claw. Millimetres, head down, the belly towards +x
export function shape(far = false) {
  const P = [], N = [], M = [], I = []; // prettier-ignore
  const grid = (nu, nv, f, m) => {
    if (far) ((nu = max(3, Math.round(nu * 0.42))), (nv = max(2, Math.round(nv * 0.42))));
    const at = P.length / 3,
      e = 1e-3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = f(u, v),
          // the slope from the inside of the patch, or a pole has none
          U = min(max(u, e), 1 - e),
          V = min(max(v, 0.02), 0.98), // prettier-ignore
          a = f(U + e, V),
          b = f(U - e, V),
          c = f(U, V + e),
          d = f(U, V - e), // prettier-ignore
          x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
          y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]],
          n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
          l = hypot(...n) || 1;
        P.push(...p);
        N.push(n[0] / l, n[1] / l, n[2] / l);
        M.push(m, v);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = at + j * (nu + 1) + i,
          b = a + nu + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
  };
  const ball = ([x, y, z], [a, b, c], m, nu = 10, nv = 6) =>
    grid(nu, nv, (u, v) => { const t = -u * 2 * PI, s = v * PI; return [x + a * sin(s) * cos(t), y - b * cos(s), z + c * sin(s) * sin(t)]; }, m); // prettier-ignore
  const rod = (L, m, nu = 5) => {
    const n = L.length - 1;
    grid(nu, n, (u, v) => {
      const k = min(n - 1, Math.floor(v * n)),
        f = v * n - k,
        q = [0, 1, 2, 3].map((i) => L[k][i] + (L[k + 1][i] - L[k][i]) * f),
        t = -u * 2 * PI;
      return [q[0] + q[3] * cos(t), q[1], q[2] + q[3] * sin(t)];
    }, m); // prettier-ignore
  };
  ball([-1, -46, 0], [12.5, 29, 14], 0, 14, 10);
  ball([1, -70, 0], [9.5, 9, 10.5], 0, 10, 6); // the nape
  ball([4, -81, 0], [9.5, 9, 9], 0, 12, 8);
  ball([12, -84.5, 0], [5.5, 4, 5], 0, 8, 6);
  ball([16.6, -84, 0], [1.6, 1.6, 2.6], 1, 7, 4); // the nose
  for (const s of [1, -1]) {
    ball([10.6, -79.5, s * 5.2], [1.3, 1.3, 1.2], 2, 6, 4);
    // an ear: a cup with its mouth to the front
    grid(6, 6, (u, v) => {
      const a = (u - 0.5) * 2 * 1.25,
        w = 5.6 * sqrt(max(0, sin(PI * (0.16 + 0.84 * v)))) * (1 - 0.35 * v);
      return [3.2 - 3.4 * cos(a) * (1 - v * 0.6), -86 - 14.5 * v, s * (5.4 + 3.6 * v) + s * w * sin(a)];
    }, 1); // prettier-ignore
    // the folded wing: skin from the breast round the side to the back, in the pleats of four fingers, narrower towards the feet
    grid(16, 8, (u, v) => {
      // the edge in front swings away in the middle; towards the feet it closes, under the chin the skin tucks in
      const a = 0.13 + 0.16 * sin(v * PI) + u * 2.6,
        k = (1 - 0.62 * v ** 2.6) * (1 - 0.34 * (1 - v) ** 4),
        fold = 1 + 0.085 * abs(sin(u * 4 * PI)) * sin(PI * min(1, v * 1.15)) - 0.05 * u * v,
        y = -75 + (64 - 9 * (2 * u - 1) ** 2) * v + 7 * sin(u * PI) * (1 - v);
      return [-1 + 15.4 * cos(a) * k * fold, y, s * 17.4 * sin(a) * k * fold];
    }, 1); // prettier-ignore
    // forearm from the wrist up to the elbow, the thumb with its claw, the longest finger along the edge
    rod([[9, -74, s * 11, 1.5], [7, -60, s * 15.4, 1.6], [2, -40, s * 17.8, 1.5], [-3, -24, s * 15.6, 1.9], [-3, -21, s * 15, 0.3]], 1); // prettier-ignore
    rod([[9, -75, s * 10.6, 1.1], [11.4, -78.5, s * 10.6, 0.8], [12.4, -80.5, s * 10, 0.15]], 2, 4); // prettier-ignore
    rod([[9.6, -74, s * 10, 1.1], [12, -58, s * 7.6, 0.8], [10.4, -34, s * 6.4, 0.7], [6.6, -15, s * 5.4, 0.25]], 1, 4); // prettier-ignore
    // leg and toes
    rod([[-3, -24, s * 6, 2.6], [-2.4, -12, s * 6.6, 1.5], [-1, -3.4, s * 6.6, 1.3], [0, -1.6, s * 6.6, 0.8]], 1); // prettier-ignore
    for (const o of [-1.6, 0, 1.6]) rod([[-0.8, -3, s * 6.6 + o * 0.6, 0.6], [1.8, -0.8, s * 6.6 + o, 0.55], [2.6, 1.4, s * 6.6 + o * 1.1, 0.2]], 2, 3); // prettier-ignore
  }
  // the skin between the legs
  grid(4, 3, (u, v) => [-3 - 2.4 * sin(u * PI) * (1 - v * 0.4), -26 + 17 * v - 3 * sin(u * PI) * v, (u - 0.5) * 12.4], 1);
  return { P: P.map((q) => q / 1000), N, M, I };
}
const uAt = { value: new THREE.Vector3() };
const VS = `
attribute vec2 aM;
attribute vec4 iA, iB; // iA: the rock over it from uAt, size; iB: yaw, seed, seconds
uniform vec3 uAt;
varying vec3 vP, vN, vO;
varying vec3 vM;
void main() {
  vec3 p = position, n = normal;
  float T = iB.z, own = iB.y * 6.283;
  // it breathes, and now and then an ear turns
  p.xz *= 1. + .022 * sin(T * 1.7 + own) * smoothstep(-.012, -.04, p.y) * smoothstep(-.075, -.05, p.y);
  float ear = smoothstep(-.087, -.1, p.y) * smoothstep(.93, 1., sin(T * .37 + own)) * step(0., p.z * (iB.y - .5));
  p.x += .004 * ear * sin(T * 21.);
  // it hangs from its toes and sways a little
  float b = .05 * sin(T * .7 + own), cb = cos(b), sb = sin(b);
  p.xy = mat2(cb, sb, -sb, cb) * p.xy;
  float c = cos(iB.x), s = sin(iB.x);
  mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vP = uAt + iA.xyz + R * p * iA.w;
  vN = R * n;
  vO = position;
  vM = vec3(aM, iB.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const FS = `
varying vec3 vP, vN, vO;
varying vec3 vM;
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), q = vO * 1000.;
  float fur = 1. - step(.5, vM.x), eye = step(1.5, vM.x);
  // hair lies along the body, in tufts with paler tips; the breast is lighter than the back
  float near = smoothstep(.5, .1, fwidth(q.z) + fwidth(q.x) + fwidth(q.y));
  vec2 side = abs(n.z) > abs(n.x) ? q.xy : q.zy;
  vec4 h0 = ns(side * vec2(.16, .021) + vM.z), h1 = ns(side * vec2(.045, .016) + .4);
  float h = ((h0.r - .5) * 1.5 + (h1.g - .5)) * 1.6;
  vec3 a = mix(vec3(.040, .025, .016), vec3(.105, .070, .044), smoothstep(-3., 12., q.x)) * (.8 + .4 * vM.z) * (1. + h * (.35 + .65 * near));
  // skin: thin and dark, finely creased across
  vec3 skin = vec3(.030, .021, .017) * (1. + 1.1 * (ns(vec2(q.y * .045, side.x * .012)).b - .5) * near) * (.85 + .5 * h1.a);
  a = mix(skin, a, fur);
  a = mix(a, vec3(.006), eye);
  n = normalize(n + near * (fur * 1.1 + .25) * (h0.gab - .5));
  // darker where it touches itself; and it hangs under rock, where little of the sky comes in, and what comes is brown
  float ao = .8 * mix(1., .55, fur * smoothstep(.012, .016, abs(vO.z)));
  gl_FragColor = vec4(lit(a, n, vP, mix(mix(.72, .9, fur), .25, eye), 0., .012, ao) * vec3(1.15, .95, .72), 1.);
}`;
const sets = [null, null];
export const stat = { tris: 0, calls: 0, at: null };
export function make(far) {
  const k = far ? 1 : 0;
  if (sets[k]) return sets[k];
  const { P, N, M, I } = shape(far),
    g = new THREE.InstancedBufferGeometry(),
    row = () => new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST[k]), 4).setUsage(THREE.DynamicDrawUsage),
    A = row(),
    B = row();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(M), 2));
  g.setIndex(I);
  g.setAttribute('iA', A);
  g.setAttribute('iB', B);
  const o = new THREE.Mesh(g, sets[1 - k]?.o.material ?? moving(mat(VS, COMMON + FS, { uAt }, { side: THREE.DoubleSide })));
  o.frustumCulled = false;
  scene.add(o);
  return (sets[k] = { o, g, A, B, n: 0 });
}
export function begin(camera) {
  for (const s of sets) if (s) s.n = 0;
  uAt.value.copy(camera.position);
}
export function put(x, y, z, yaw, size, seed, t, near) {
  const s = make(!near),
    e = uAt.value;
  if (s.n >= MOST[near ? 0 : 1]) return;
  if (near && !s.n) stat.at = [x, y, z, yaw]; // for tests and pictures
  s.A.array.set([x - e.x, y - e.y, z - e.z, size], s.n * 4);
  s.B.array.set([yaw, seed, t % 3600, 0], s.n++ * 4);
}
export function end() {
  stat.tris = stat.calls = 0;
  for (const s of sets) {
    if (!s) continue;
    s.o.visible = s.n > 0;
    s.g.instanceCount = s.n;
    if (!s.n) continue;
    stat.tris += (s.n * s.g.index.count) / 3;
    stat.calls++;
    s.A.needsUpdate = s.B.needsUpdate = true;
  }
}
