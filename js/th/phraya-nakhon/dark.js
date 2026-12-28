// The half-dark of two chambers whose roofs have fallen in. The city's light knows shadows but no caves: under rock everything would be as light as
// under a tree. One pass over the finished picture, before the haze is laid on, asks for every point down there how much of the sky it sees through
// the holes, whether the sun stands on it (the shadow maps know), and how far it is from where the sun strikes the floor, for that lights the walls.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { dampAt } from '../../sky/damp.js';
const v = (value) => ({ value }),
  V3 = THREE.Vector3,
  V4 = THREE.Vector4,
  own = { P: null };
export const DARK_FS = `
uniform sampler2D tC, tD;
uniform highp sampler2DShadow tS0, tS1, tS2;
uniform mat4 uSM0, uSM1, uSM2;
uniform vec3 uR, uU, uF, uCam, uSun, uAt, uLamp;  // uAt: the zero of the place in the scene
uniform vec2 uNF;
uniform vec4 uHole, uMouth;  // x, height, z, square metres of each opening
uniform vec4 uSpot;          // where the sun strikes, how much
uniform vec3 uHow;           // night, the visitor's lamp, is the eye itself down there
float sunAt(vec3 P) {
  vec3 q = (uSM0 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return textureLod(tS0, q - vec3(0., 0., .0004), 0.);
  q = (uSM1 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return textureLod(tS1, q - vec3(0., 0., .0006), 0.);
  q = (uSM2 * vec4(P, 1.)).xyz;
  if (max(abs(q.x - .5), abs(q.y - .5)) < .49 && q.z < 1.) return textureLod(tS2, q - vec3(0., 0., .0008), 0.);
  return 0.;
}
float off(vec2 p, vec2 a, vec2 b) {
  b -= a;
  p -= a;
  return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.));
}
// the share of the sky that comes through an opening
float sees(vec3 p, vec4 h) {
  vec3 d = h.xyz - p;
  float r = dot(d, d);
  return h.w * max(d.y, 0.) / sqrt(r) / (3.14 * r + h.w);
}
void main() {
  vec3 ray = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float z = textureLod(tD, vUv, 0.).r;
  vec4 s = textureLod(tC, vUv, 0.);
  vec3 P = uCam + ray * (uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x))), p = P - uAt;
  // how far inside: the second chamber, and the first with the passage between them
  float two = smoothstep(37., 32., off(p.xz, vec2(18., 40.), vec2(28., 62.))) * smoothstep(147., 134., p.y),
    one = smoothstep(17., 12., off(p.xz, vec2(-3., -25.), vec2(24., 12.))) * smoothstep(133., 121., p.y), in_ = max(one, two);
  if (in_ <= 0. || p.y < 90.) {
    // From down there one sees the day through the openings only. Between coarse and fine tiles of rock there are cracks as thin as a hair
    vec2 a = uCam.xz - uAt.xz, k = ray.xz / max(ray.y, 1e-3);
    float over = 137. - uCam.y + uAt.y, under = 125. - uCam.y + uAt.y,
      free = ray.y <= 0. ? 0. : max(smoothstep(18., 15., off(a + k * over, vec2(37.5, 27.), vec2(41., 67.))),
        smoothstep(20., 16., off(a + k * max(under, 0.), vec2(-7., -44.), vec2(3., -15.))));
    gl_FragColor = vec4(s.rgb * mix(1., .02, uHow.z * (1. - free)), s.a);
    return;
  }
  float deep = exp(-max(12. - p.z, 0.) / 8.), out_ = exp(-max(p.z - 3., 0.) / 8.);
  float sky = 2.6 * sees(p, uHole) * deep + 2.6 * sees(p, uMouth) * out_;
  vec3 gets = .06 * vec3(.8, .95, 1.1) + sky * vec3(.93, 1.02, 1.0);
  float r = length(p - uSpot.xyz);
  gets += uSpot.w * vec3(1., .84, .6) * deep / (1. + r * r * .012);
  r = length(P - uLamp);
  gets += vec3(1., .84, .62) * uHow.y * (1. + 7. * uHow.x) / (1. + .07 * r * r) * exp(-r * .05);
  // the lanterns of the night: under the roof of the pavilion, on the landing and at the stair
  gets += uHow.x * (.12 + 1.3 * exp(-length(p - vec3(16., 103.5, 40.)) / 11.) + 1.1 * exp(-length(p - vec3(26.5, 106., 14.)) / 7.) + 1.1 * exp(-length(p - vec3(-3., 118.5, -18.)) / 7.));
  // what the sun itself strikes keeps all its light
  float sun = uSun.y > .02 ? sunAt(P + uSun * .12) * (1. - uHow.x) : 0.;
  gl_FragColor = vec4(s.rgb * mix(vec3(1.), min(max(gets, vec3(sun)), vec3(1.)), in_), s.a);
}`;
let m = null,
  out = null;
function init() {
  const G = E.G;
  m = E.post('precision highp float;precision highp int;precision highp sampler2D;varying vec2 vUv;' + DARK_FS, {
    tC: v(null), tD: v(null), uR: v(new V3()), uU: v(new V3()), uF: v(new V3()), uCam: v(new V3()), uAt: v(new V3()), uLamp: v(new V3()), uNF: v(new THREE.Vector2()),
    uHole: v(new V4()), uMouth: v(new V4()), uSpot: v(new V4()), uHow: v(new V3()),
    tS0: G.tS0, tS1: G.tS1, tS2: G.tS2, uSM0: G.uSM0, uSM1: G.uSM1, uSM2: G.uSM2, uSun: G.uSun,
  }); // prettier-ignore
  hooks.resize.push(() => (out?.dispose(), (out = null)));
  // before the haze: the beam hangs in the air between the eye and the walls, and is not to go dark with them
  hooks.pass.lit.unshift({
    on: () => own.P?.state === 'on',
    run(c, src) {
      const u = m.uniforms, k = c.camera, e = k.matrixWorld.elements; // prettier-ignore
      out ??= E.rt(c.T.w, c.T.h);
      u.tC.value = src.texture;
      u.tD.value = c.D;
      u.uNF.value.copy(c.nf);
      u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * k.aspect);
      u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
      u.uF.value.set(-e[8], -e[9], -e[10]);
      u.uCam.value.copy(k.position);
      u.uLamp.value.copy(u.uF.value).multiplyScalar(2).add(k.position);
      c.pass(m, out);
      return out;
    },
  });
}
/** once a frame. holes: the opening of the second chamber and that of the first, { x, y, z, a, b: half its width and length } in metres of the place */
export function look(P, eye, [hole, mouth], floor = 101) {
  if (!E.post) return; // a test without a picture
  if (Math.hypot(eye.x - hole.x, eye.z - hole.z) > 420) return void (own.P = own.k = null);
  if (!m) init();
  const u = m.uniforms,
    sun = E.G.uSun.value,
    night = E.G.uNight.value,
    [X, Z] = P.toScene(0, 0);
  u.uAt.value.set(X, P.y0, Z);
  for (const [k, h] of [['uHole', hole], ['uMouth', mouth]]) u[k].value.set(h.x, h.y, h.z, 3.14 * h.a * h.b); // prettier-ignore
  // where the middle of the beam meets the floor, or the wall before it
  const t = Math.min((hole.y - floor) / Math.max(sun.y, 0.05), 62);
  u.uSpot.value.set(
    hole.x - sun.x * t,
    hole.y - sun.y * t,
    hole.z - sun.z * t,
    (1 - night) * 0.6 * Math.max(0, Math.min(1, (sun.y - 0.25) / 0.4)),
  );
  const { x, y, z } = eye;
  u.uHow.value.set(night, 0.05, y < 122 && x > -22 && x < 60 && z > -36 && z < 92 ? 1 : 0);
  own.P = P;
  // the air shows the sun; without it the same air would be a grey veil before the walls
  const spot = u.uSpot.value,
    ease = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
    beam = ease(0.4, 0.6, sun.y) * ease(62, 40, Math.hypot(spot.x - 22, spot.z - 50)),
    k = Math.round((0.06 + 0.2 * beam) * 100) / 100;
  if (own.k !== k || own.X !== X || own.Z !== Z) {
    Object.assign(own, { k, X, Z });
    const [q] = P.damps,
      [x, z] = P.toScene(q.x, q.z);
    dampAt(P.id + ':0', { ...q, k, x, z, y: q.y + P.y0 });
  }
}
