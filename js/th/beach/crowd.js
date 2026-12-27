// The guests of the beaches as one sees them from the road, a boat or the air: from where js/th/folk takes its people away (some forty metres) to
// three hundred. Two triangles for a person and two for the shadow, turned to the eye, the shape cut out in the shader; every beach in one draw call.
//   show(list)   list: [{ q: a guest of lay.js, off: somebody of flesh and blood stands there now }], whenever one of them has changed
import * as THREE from 'three';
import { mat, scene } from '../../engine.js';
import { COMMON } from '../../glsl.js';
import { O } from '../../land/frame.js';
import { cutLand } from '../../cut.js';
import { hash } from '../../land/noise.js';
const MOST = 1400,
  POSE = { stand: 0, talk: 0, wade: 0, ball: 1, perch: 2, sun: 3, lounge: 4, swim: 5 },
  { sin, cos, round, PI } = Math;
const u = { uClock: { value: 0 }, uRound: { value: 0 } };
// iA  x y z of the feet (or of the water, for whoever swims), heading    iB  pose, seed, height of the water over the feet, place in a round
// iC  slope of the sand along x and z
const VS = `
attribute vec4 iA, iB;
attribute vec2 iC;
uniform vec3 uEye, uSunAt;
uniform float uClock, uRound;
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vK;  // pose, seed, height of the water, how much there is of them
flat varying float vS;
void main() {
  float k = iB.x, s = iB.y;
  vec3 P = iA.xyz, d = vec3(sin(iA.w), 0., -cos(iA.w));
  if (k > .5 && k < 1.5) {
    float t = uClock;
    P.xz += vec2(sin(t * .71 + s * 40.) + .5 * sin(t * 1.63 + s * 91.), cos(t * .57 + s * 63.) + .5 * cos(t * 1.41 + s * 17.)) * vec2(1.5);
  }
  if (k > 4.5) P.xz += 9. * vec2(sin(iB.w + uRound), -cos(iB.w + uRound));
  vec3 V = uEye - P;
  float far = length(V);
  V /= far;
  vec3 R = normalize(vec3(V.z, 0., -V.x) + 1e-5), U = normalize(vec3(0., 1., 0.) + .8 * V.y * cross(V, R));
  vec2 q = position.xy;
  bool flat_ = k > 2.5 && k < 4.5;
  vS = position.z;
  if (position.z > .5) {
    // the shadow on the sand
    vec2 a = -uSunAt.xz / max(uSunAt.y, .05);
    float l = length(a), h = flat_ ? .25 : k > 1.5 ? .8 : 1.65;
    a = l > .01 ? a / l : vec2(1., 0.);
    l = min(l * h, 3.4);
    vec2 g = flat_ ? d.xz * q.x * .95 + (vec2(-d.z, d.x) * .5 + a * l * .3) * (q.y * 2. - 1.) : a * (q.y * (l + .3) - .15) + vec2(-a.y, a.x) * q.x * .34;
    P += vec3(g.x, .035 + dot(g, iC), g.y);
    vQ = vec2(q.x, q.y * 2. - 1.);
  } else if (flat_) {
    // lying: along the towel, with a little of the width when seen from the feet
    vec3 A = k > 3.5 ? normalize(vec3(d.x, -.34, d.z)) : d, T = cross(A, V);
    T = normalize(T.y < 0. ? -T : T + 1e-5);
    P += A * q.x * .95 + R * q.x * .2 * abs(dot(d, V)) + T * (q.y - .35) * .42 + vec3(0., k > 3.5 ? .62 : .14, 0.);
    vQ = vec2(q.x * .95, q.y * .42);
  } else {
    vec2 m = k > 4.5 ? vec2(.42, .5) : k > 1.5 ? vec2(.5, .98) : vec2(.5, 1.75);
    m *= k > 4.5 ? 1. : .92 + .14 * fract(s * 7.3);
    P += (R * q.x * m.x + U * q.y * m.y) + (k > 4.5 ? vec3(0., -.12, 0.) : vec3(0.));
    vQ = q * (k > 4.5 ? vec2(.42, .5) : k > 1.5 ? vec2(.5, .98) : vec2(.5, 1.75));
  }
  // (who swims, sits or lies has no other figure until the finer body is there: life.js, LOW)
  float on = smoothstep(330., 285., far) * (k > 1.5 ? 1. : step(22., far));
  if (vS > .5 && (k > 4.5 || iB.z > 0.)) on = 0.;
  vK = vec4(k, s, iB.z, on);
  vP = P;
  gl_Position = on > 0. ? projectionMatrix * viewMatrix * vec4(P, 1.) : vec4(2., 2., 2., 1.);
}`;
const FS = `
varying vec3 vP;
varying vec2 vQ;
flat varying vec4 vK;
flat varying float vS;
uniform float uClock;
float rnd(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float box(vec2 q, vec2 c, vec2 h, float r) { vec2 d = abs(q - c) - h + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float rod(vec2 q, vec2 a, vec2 b, float r) { vec2 d = b - a, e = q - a; return length(e - d * clamp(dot(e, d) / dot(d, d), 0., 1.)) - r; }
vec3 cloth(float h) {
  return h < .16 ? vec3(.72, .70, .66) : h < .28 ? vec3(.04, .16, .36) : h < .4 ? vec3(.55, .07, .06) : h < .5 ? vec3(.62, .36, .04) : h < .6 ? vec3(.05, .30, .30) : h < .7 ? vec3(.55, .20, .28) : h < .82 ? vec3(.05, .05, .06) : h < .92 ? vec3(.12, .30, .12) : vec3(.36, .42, .52);
}
void main() {
  float k = vK.x, s = vK.y * 971., a = 0., w = max(fwidth(vQ.x), fwidth(vQ.y)) * .8 + .004;
  vec3 c = vec3(0.);
  if (vS > .5) {
    float g = uSunCol.g * max(uSun.y, 0.);
    if (g > .002) a = smoothstep(1., .45, length(vQ)) * .9 * g * shadow(vP, vec3(0., 1., 0.)) * cloudSh(vP.xz) / (g + uSkyCol.g);
    if (a < .01) discard;
    gl_FragColor = vec4(0., 0., 0., a * vK.w);
    return;
  }
  vec3 skin = mix(vec3(.50, .31, .20), vec3(.24, .13, .075), rnd(s + 1.)), top = cloth(rnd(s + 2.)), low = cloth(rnd(s + 5.)) * .8, hair = rnd(s + 3.) < .22 ? vec3(.30, .20, .09) : vec3(.022, .018, .016);
  vec2 q = vQ;
  float head = 9., body = 9., hips = 9., limb = 9., cap = 9.;
  if (k < 1.5) {
    if (vK.z > 0. && q.y < vK.z) discard;  // below the water
    float t = uClock * (k > .5 ? 7. : .8) + s, m = k > .5 ? .22 : .03, f = sin(t) * m;
    q.x += .02 * sin(uClock * .7 + s);
    head = length(q - vec2(0., 1.55)) - .115;
    cap = max(head - .012, 1.56 - q.y);
    body = box(q, vec2(0., 1.14), vec2(.19, .28), .08);
    hips = box(q, vec2(0., .78), vec2(.17, .16), .05);
    limb = min(rod(q, vec2(-.09, .7), vec2(-.1 - f, .05), .065), rod(q, vec2(.09, .7), vec2(.1 + f, .05), .065));
    limb = min(limb, min(rod(q, vec2(-.21, 1.33), vec2(-.29 - f * .6, .86), .045), rod(q, vec2(.21, 1.33), vec2(.29 - f * .6, .86), .045)));
  } else if (k < 2.5) {
    head = length(q - vec2(0., .80)) - .115;
    cap = max(head - .012, .81 - q.y);
    body = box(q, vec2(0., .42), vec2(.19, .27), .1);
    hips = box(q, vec2(0., .1), vec2(.23, .1), .06);
    limb = min(rod(q, vec2(-.2, .08), vec2(-.1, .42), .07), rod(q, vec2(.2, .08), vec2(.1, .42), .07));
  } else if (k < 4.5) {
    // the head at the end away from the sea
    head = length(q - vec2(-.78, .17)) - .11;
    cap = max(head - .01, q.x + .80);
    body = box(q, vec2(-.38, .15), vec2(.29, .115), .07);
    hips = box(q, vec2(.02, .14), vec2(.17, .10), .05);
    limb = rod(q, vec2(.1, .12), vec2(.84, .07), .062);
    if (rnd(s + 7.) < .45) limb = min(limb, min(rod(q, vec2(.1, .12), vec2(.42, .33), .06), rod(q, vec2(.42, .33), vec2(.6, .06), .055)));
  } else {
    head = length(q - vec2(0., .2 + .02 * sin(uClock * 3.4 + s))) - .12;
    cap = max(head - .012, .2 - q.y);
    float r = .5 + .5 * sin(uClock * 3.4 + s);
    limb = box(q, vec2(0., .1), vec2(.2 + .16 * r, .035), .03);
    if (q.y < .09) discard;
  }
  float all = min(min(min(head, cap), min(body, hips)), limb);
  a = smoothstep(w, -w, all) * vK.w;
  if (a < .25) discard;
  c = skin;
  c = mix(c, low, smoothstep(w, -w, hips));
  c = mix(c, top, smoothstep(w, -w, body));
  c = mix(c, skin, smoothstep(w, -w, head));
  c = mix(c, hair, smoothstep(w, -w, cap));
  vec3 V = normalize(uCam - vP), N = normalize(V + vec3(0., .35, 0.) + normalize(vec3(V.z, 0., -V.x) + 1e-5) * clamp(vQ.x * 2.4, -.8, .8));
  c = lit(c, N, vP, .85, 0., .03, 1.);
  gl_FragColor = vec4(c, 1.) * a;
}`;
let mesh = null,
  a = null,
  b = null,
  c = null;
function make(sun) {
  const g = new THREE.InstancedBufferGeometry(),
    at = (n) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1, -1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); // prettier-ignore
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  g.setAttribute('iA', (a = at(4)));
  g.setAttribute('iB', (b = at(4)));
  g.setAttribute('iC', (c = at(2)));
  mesh = new THREE.Mesh(
    g,
    mat(VS, COMMON + FS, { ...u, uSunAt: sun }, {
      side: 2,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  ); // prettier-ignore
  mesh.name = 'beach crowd';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 0.46;
  scene.add(mesh);
}
export function show(list, sun) {
  if (!mesh) {
    if (!list.length) return;
    make(sun);
  }
  let n = 0;
  const row = (q, x, z, y, yaw, pose, seed, wet, at) => {
    if (n >= MOST) return;
    a.array.set([x, y, z, yaw], n * 4);
    b.array.set([pose, seed, wet, at], n * 4);
    // the slope once and for all: it costs four looks at the ground
    q.lie ??= [cutLand(x + 1, z) - cutLand(x - 1, z), cutLand(x, z + 1) - cutLand(x, z - 1)].map((d) => d / 2);
    c.array.set(q.lie, n++ * 2);
  };
  for (const { q, off } of list) {
    if (off) continue;
    const pose = POSE[q.as],
      seed = hash(round(q.E * 4), round(q.N * 4), 881),
      side = q.as === 'lounge' ? 0.62 * q.side : 0,
      x = q.E + cos(q.a) * side - O.x,
      z = -(q.N - sin(q.a) * side) - O.z;
    if (pose === 5) row(q, x, z, q.y, 0, pose, seed, 0, (q.E * 7) % (2 * PI));
    else if (pose === 1) {
      for (let i = 0; i < 6; i++) {
        const e = 3 * sin(i * 2.4),
          s = 5 * cos(i * 2.1),
          X = x + e * cos(q.a) + s * sin(q.a),
          Z = z + e * sin(q.a) - s * cos(q.a);
        row(q, X, Z, cutLand(X, Z), 0, pose, (seed + i * 0.171) % 1, 0, 0);
      }
    } else row(q, x, z, q.as === 'wade' ? q.y : (q.ground ??= cutLand(x, z)), q.a, pose, seed, q.deep ?? 0, 0);
  }
  mesh.geometry.instanceCount = n;
  mesh.visible = n > 0;
  a.needsUpdate = b.needsUpdate = c.needsUpdate = true;
}
/** time: seconds of the shared clock; round: how far those who swim have come */
export function tick(time, round) {
  u.uClock.value = time % 3600;
  u.uRound.value = round % (2 * PI);
}
export const stats = () => ({ people: mesh?.geometry.instanceCount ?? 0 });
