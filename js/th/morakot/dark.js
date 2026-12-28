// The dark of a tunnel. The city's light knows shadows but no caves: under rock everything would lie as light as under a tree, and the water would show
// a sky that is not there. One pass over the finished picture takes away from every point inside the tunnel, whatever it belongs to, what does not get
// in there from the two ends. So the mouth stays as bright as it is, seen from the dark. It costs nothing where no tunnel is near.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
const v = (x) => ({ value: x }),
  N = 8, // points of the line
  own = { P: null };
export const DARK_FS = `
uniform sampler2D tC, tD;
uniform vec3 uR, uU, uF, uCam, uLamp;
uniform vec4 uAt[${N}];  // x, height of the middle, z, radius
uniform vec4 uHow;       // y of the water, length, brightness of the lamp, uNight
uniform vec2 uNF;
uniform vec3 uSkyCol, uSunCol;
void main() {
  vec3 ray = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float z = textureLod(tD, vUv, 0.).r;
  vec4 s = textureLod(tC, vUv, 0.);
  vec3 p = ray * (uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)));
  // water is there for the eye, but not in the depths: where the ray meets it first, that is the point
  float wet = 0., t = (uHow.x - uCam.y) / min(ray.y, -1e-4);
  if (ray.y < 0. && uCam.y > uHow.x && t < length(p) / length(ray)) { p = ray * t; wet = 1.; }
  p += uCam;
  float near = 1e5, along = 0., at = 0., roof = 0.;
  for (int i = 0; i < ${N - 1}; i++) {
    vec2 a = uAt[i].xz, b = uAt[i + 1].xz - a, c = p.xz - a;
    float l = length(b), k = clamp(dot(c, b) / (l * l), 0., 1.), d = length(c - b * k);
    float over = (k <= 0. && i == 0) || (k >= 1. && i == ${N - 2}) ? d * 1.6 : 0.;  // beyond the ends one is outside
    if (d + over < near) { near = d + over; along = at + l * k; roof = mix(uAt[i].y + uAt[i].w, uAt[i + 1].y + uAt[i + 1].w, k); }
    at += l;
  }
  float left = uHow.y - along;
  float in_ = smoothstep(8.5, 6., near) * smoothstep(-.1, 3., min(along, left)) * smoothstep(roof + 5., roof + 2., p.y);
  // from the sea the day comes in white, from the shaft green, off the water and the leaves
  float sea = exp(-along / 7.5), shaft = exp(-left / 8.5);
  vec3 gets = vec3(.0035, .0045, .0055) + sea * vec3(1., 1., 1.) + shaft * mix(vec3(1.), vec3(.42, 1., .74), smoothstep(1., 9., left));
  vec3 q = p - uLamp;
  float r = length(q);
  gets += vec3(1., .86, .66) * uHow.z * (1. + 5. * uHow.w) / (1. + .10 * r * r) * exp(-r * .10);
  vec3 c = s.rgb * mix(vec3(1.), min(gets, vec3(1.)), in_);
  // the day comes in under the water too, further than over it, and the water glows with it: green from the shaft, blue from the sea
  float flat_ = pow(1. - clamp(-ray.y / length(ray), 0., 1.), 5.);
  float wave = dot(s.rgb, vec3(.3, .5, .2)) / (dot(uSkyCol + uSunCol * .35, vec3(.3, .5, .2)) + 1e-4);
  c += wet * in_ * clamp(.45 + 3.5 * wave, .5, 1.7) * (1. - .85 * flat_) * (uSkyCol + uSunCol * .35) * (vec3(.008, .150, .092) * exp(-left / 15.) + vec3(.005, .07, .085) * exp(-along / 8.)) * smoothstep(-.1, 9., min(along, left));
  gl_FragColor = vec4(c, s.a);
}`;
let m = null,
  out = null;
function init() {
  const G = E.G;
  m = E.post('precision highp float;precision highp int;precision highp sampler2D;varying vec2 vUv;' + DARK_FS, {
    tC: v(null), tD: v(null), uR: v(new THREE.Vector3()), uU: v(new THREE.Vector3()), uF: v(new THREE.Vector3()), uCam: v(new THREE.Vector3()), uLamp: v(new THREE.Vector3()),
    uNF: v(new THREE.Vector2()), uHow: v(new THREE.Vector4()), uAt: v(Array.from({ length: N }, () => new THREE.Vector4())), uSkyCol: G.uSkyCol, uSunCol: G.uSunCol,
  }); // prettier-ignore
  hooks.resize.push(() => (out?.dispose(), (out = null)));
  hooks.pass.fogged.unshift({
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
      // the lamp on the forehead of whoever swims there, some way before the eye
      u.uLamp.value.copy(u.uF.value).multiplyScalar(3.5).add(k.position);
      c.pass(m, out);
      return out;
    },
  });
}
/** once a frame. line: [[x, y, z, r], ...] of the place P, eight of them; y0: height of its zero in the scene; lamp: how bright, 0..1 */
export function look(P, eye, line, lamp = 0.3) {
  if (!E.post) return; // a test without a picture
  if (line.every(([x, , z]) => Math.hypot(eye.x - x, eye.z - z) > 130)) return void (own.P = null);
  if (!m) init();
  const u = m.uniforms;
  let long = 0;
  line.forEach(([x, y, z, r], i) => {
    const [X, Z] = P.toScene(x, z);
    u.uAt.value[i].set(X, P.y0 + y, Z, r);
    if (i) long += Math.hypot(x - line[i - 1][0], z - line[i - 1][2]);
  });
  u.uHow.value.set(P.y0, long, lamp, E.G.uNight.value);
  own.P = P;
}
