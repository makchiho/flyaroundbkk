// Under water: how far one sees, and the light that comes down. Drawn over the finished picture as long as the camera is below the surface.
import * as THREE from 'three';
import * as E from '../engine.js';
import { hooks } from '../hooks.js';

const VS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const FS = `
precision highp float;
varying vec2 vUv;
uniform highp sampler2D tD;
uniform vec2 uNF;
uniform vec3 uR, uU, uF, uAt, uSun, uSunCol, uSkyCol, uTint;
uniform float uTop, uThick, uTime;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// where the waves gather the light, 0 to about 1
float net(vec2 p) {
  float a = noise(p + uTime * vec2(.35, .2)), b = noise(p * 1.7 - uTime * vec2(.25, .4) + 7.);
  return pow(1. - abs(a + b - 1.), 6.);
}
void main() {
  vec2 q = vUv * 2. - 1.;
  vec3 ray = uF + uR * q.x + uU * q.y;
  float l = length(ray), d = texture2D(tD, vUv).x, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), far = z * l;
  vec3 D = ray / l;
  float below = max(uTop - uAt.y, 0.), up = D.y > 1e-3 ? below / D.y : 1e6;
  vec3 light = uSunCol * max(uSun.y, 0.) * .5 + uSkyCol * .55;
  // the surface from below: a bright round window overhead, and further off only the water mirrored
  bool top = up < far;
  float way = min(up, far), a = 1. - exp(-way * uThick);
  vec2 s = uAt.xz + D.xz * up;
  float sky = top ? smoothstep(.45, .8, D.y) : 0.;
  vec3 over = light * uTint * 2.2 + light * sky * (.35 + .8 * net(s * 1.6));
  // shafts of light, slanting with the sun
  vec3 S = normalize(vec3(uSun.x, max(uSun.y, .35), uSun.z));
  float beams = 0.;
  for (int i = 0; i < 6; i++) {
    float t = (float(i) + hash(gl_FragCoord.xy + float(i) + floor(fract(uTime * 7.) * 64.))) * .9 / (uThick * 6. + .2);
    if (t > way) break;
    vec3 P = uAt + D * t;
    beams += net((P.xz + S.xz / S.y * (uTop - P.y)) * .9) * exp(-t * uThick) / 6.;
  }
  float dark = exp(-below * uThick * .9);
  vec3 murk = uTint * light * dark * (.55 + 1.1 * smoothstep(-.7, .9, D.y)) + uTint * uSunCol * max(uSun.y, 0.) * beams * dark * 1.6;
  vec3 c = murk * a;
  if (top) { c += over * (1. - a); a = 1.; }
  gl_FragColor = vec4(c, a);
}`;
const { G } = E,
  own = Object.fromEntries(['uR', 'uU', 'uF', 'uAt'].map((k) => [k, { value: new THREE.Vector3() }])),
  u = {
    ...own,
    uSun: G.uSun,
    uSunCol: G.uSunCol,
    uSkyCol: G.uSkyCol,
    uTime: G.uTime,
    tD: { value: null },
    uNF: { value: new THREE.Vector2() },
    uTint: { value: new THREE.Vector3() },
    uTop: { value: 0 },
    uThick: { value: 0.3 },
  };
let on = false,
  m = null;
/** level: height of the water over the camera, null when it is not under any; sea: clear and blue instead of a brown river */
export function under(level, sea = false) {
  on = level !== null;
  if (!on) return;
  u.uTop.value = level;
  u.uThick.value = sea ? 0.075 : 0.26;
  sea ? u.uTint.value.set(0.05, 0.27, 0.31) : u.uTint.value.set(0.092, 0.08, 0.036);
}
hooks.pass.fogged.push({
  on: () => on,
  run(c, src) {
    m ??= new THREE.ShaderMaterial({
      name: 'under water',
      vertexShader: VS,
      fragmentShader: FS,
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending, // over what is there; how still a point is (alpha) stays as it was
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    const e = E.camera.matrixWorld.elements;
    u.tD.value = c.D;
    u.uNF.value.copy(c.nf);
    u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * E.camera.aspect);
    u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
    u.uF.value.set(-e[8], -e[9], -e[10]);
    u.uAt.value.set(e[12], e[13], e[14]);
    const { autoClear } = E.renderer;
    E.renderer.autoClear = false;
    E.pass(m, src);
    E.renderer.autoClear = autoClear;
    return src;
  },
});
