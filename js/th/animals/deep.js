// The eye under water: how far one sees, the blue or green that swallows what is far, the bright round window overhead through which the
// whole sky is seen, the mirror around it, and the shafts that the waves cut out of the sunlight. One full-screen pass after the haze, and
// only while the eye is under the surface; it costs nothing otherwise.
// js/play/deep.js lays the bed of a river without one and the bubbles of the player over it, and has a plainer water of its own for when this one is off.
//   init()      look(eye, T, w)   once a frame: is the eye under water, how deep, and how clear is it there?
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { toCountry } from '../../land/frame.js';
const v = (x) => ({ value: x }),
  V = () => v(new THREE.Vector3());
export const own = { on: false, deep: 0, clear: 1, murk: v(0) };
// what a metre of water takes, in the clear sea and in a brown river: from what is seen through it, and how fast the water itself fills the view
export const EATS = `vec3 eats = mix(vec3(.16, .030, .022), vec3(.21, .23, .30), uMurk);\n  float fills = mix(.06, .13, uMurk);`;
export const DEEP_FS = `
uniform sampler2D tC, tD;
uniform vec3 uR, uU, uF, uCam, uSun, uSunCol, uSkyCol;
uniform vec2 uNF;
uniform float uDeep, uMurk, uT, uNight, uFrame;
#define STEPS ${E.Q.near < 2000 ? 5 : 9}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
// the net of light that the waves throw, 0..1; the same that lies on the corals
float net(vec2 p) {
  vec2 u = p * .55;
  float a = sin(u.x * 2.1 + uT * 1.1 + 2. * sin(u.y * 1.3 + uT * .7)), b = sin(u.y * 2.3 - uT * .9 + 2. * sin(u.x * 1.7 - uT * .8));
  return pow(max(0., 1. - abs(a + b) * .8), 3.);
}
// slope of the surface, small waves on larger ones
vec2 wave(vec2 p) {
  return .055 * vec2(sin(p.x * 1.3 + p.y * .6 + uT * 1.3) + .7 * sin(p.x * 2.9 - p.y * 2.1 - uT * 2.1), sin(p.y * 1.5 - p.x * .5 + uT * 1.1) + .7 * sin(p.y * 3.1 + p.x * 1.7 + uT * 1.9));
}
void main() {
  vec3 ray = uF + uR * (vUv.x * 2. - 1.) + uU * (vUv.y * 2. - 1.);
  float z = textureLod(tD, vUv, 0.).r, l = length(ray), far = z >= .9999999 ? 1e5 : uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)) * l;
  vec3 d = ray / l;
  float up = d.y > .001 ? uDeep / d.y : 1e6, way = min(far, up); // metres of water that lie between
  vec4 s = textureLod(tC, vUv, 0.);
  vec3 c = s.rgb, day = uSkyCol + uSunCol * max(uSun.y, 0.) * .4 + vec3(.002, .003, .004) * uNight;
  // red goes first, then green in the clear sea and blue in the murk of a klong
  ${EATS}
  vec3 sea = mix(vec3(.018, .15, .20), vec3(.100, .077, .040), uMurk) * day;
  // brighter upwards and towards the sun, darker with the depth
  float sun = max(dot(d, uSun), 0.);
  vec3 veil = sea * exp(-uDeep * eats * .8) * (.62 + .55 * d.y + .35 * d.y * d.y) * (1. + .9 * pow(sun, 5.) * step(0., uSun.y));
  if (far > up * .985 - .05) {
    // the surface from below
    vec2 at = uCam.xz + d.xz * up, n = wave(at) * exp(-up * .03);
    float cosine = d.y - dot(d.xz, n), open = smoothstep(.65, .675, cosine);
    vec2 bent = clamp(vUv + n * .22, .002, .998);
    vec3 sky = textureLod(tC, bent, 0.).rgb;
    // around the window the surface mirrors the water below it, with glints where a wave stands steeper
    vec3 mirror = veil * (1.05 + 1.6 * net(at + n * 4.) * exp(-up * .06));
    c = mix(mirror, min(sky, day * 6.) * .92, open);
    c += day * .35 * smoothstep(.022, 0., abs(cosine - .66)) * exp(-up * .08); // the bright rim
  }
  way += .8 * max(way - 13., 0.) * step(far, up); // what stands further off is paler and bluer, or a rock at thirty metres looks as near as one at ten
  c = c * exp(-way * eats) + veil * (1. - exp(-way * (eats * .6 + fills)));
  // shafts: the net of light on the surface, carried down along the sun
  if (uSun.y > .08) {
    float reach = min(way, 18.), t = 0., q = (ign(gl_FragCoord.xy) + fract(uFrame * .61803)) ;
    q = fract(q);
    vec2 lean = uSun.xz / max(uSun.y, .25);
    for (int i = 0; i < STEPS; i++) {
      float a = (float(i) + q) / float(STEPS) * reach;
      vec3 p = d * a;
      float down = uDeep - p.y;
      t += net((uCam.xz + p.xz + lean * down) * .8) * exp(-a * (.10 + uMurk * .16) - down * .10);
    }
    c += uSunCol * uSun.y * mix(vec3(.09, .24, .25), vec3(.09, .09, .03), uMurk) * t / float(STEPS) * (1. - exp(-reach * .22)) * (.35 + 1.5 * pow(sun, 3.));
  }
  gl_FragColor = vec4(c, s.a);
}`;
let m = null,
  out = null;
export function init() {
  if (m) return;
  const G = E.G;
  m = E.post('precision highp float;precision highp int;precision highp sampler2D;varying vec2 vUv;' + DEEP_FS, {
    tC: v(null), tD: v(null), uR: V(), uU: V(), uF: V(), uCam: V(), uNF: v(new THREE.Vector2()), uDeep: v(0), uMurk: own.murk, uT: v(0),
    uSun: G.uSun, uSunCol: G.uSunCol, uSkyCol: G.uSkyCol, uNight: G.uNight, uFrame: G.uFrame,
  }); // prettier-ignore
  hooks.resize.push(() => (out?.dispose(), (out = null)));
  // before the bed and the bubbles, whichever of the two files came first
  const list = hooks.pass.fogged,
    at = list.findIndex((p) => p.breath);
  list.splice(at < 0 ? list.length : at, 0, {
    on: () => own.on,
    run(c, src) {
      const u = m.uniforms,
        k = c.camera,
        e = k.matrixWorld.elements;
      out ??= E.rt(c.T.w, c.T.h);
      u.tC.value = src.texture;
      u.tD.value = c.D;
      u.uNF.value.copy(c.nf);
      u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * k.aspect);
      u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
      u.uF.value.set(-e[8], -e[9], -e[10]);
      u.uCam.value.copy(k.position);
      c.pass(m, out);
      return out;
    },
  });
}
export function look(eye, T, w) {
  const level = w.water(eye.x, eye.z);
  // a tunnel under a river is not in the river
  own.on = level !== null && eye.y < level - 0.02 && eye.y > w.ground(eye.x, eye.z) - 0.5;
  if (!own.on) return void (own.was = false);
  init();
  const u = m.uniforms;
  own.deep = level - eye.y;
  own.clear = w.sea(...toCountry(eye.x, eye.z)) ? 1 : 0;
  u.uDeep.value = own.deep;
  u.uMurk.value += (1 - own.clear - u.uMurk.value) * (own.was ? 0.05 : 1);
  own.was = true;
  u.uT.value = T % 4096;
}
