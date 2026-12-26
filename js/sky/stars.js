// The stars: every one that can be seen with the naked eye, in its real place, brightness and colour (js/sky/stars-data.js). They are laid on
// the picture after the haze: hidden by whatever stands before the sky, dimmed by cloud and mist, drowned by the light of towns.
import * as THREE from 'three';
import { hooks } from '../hooks.js';
import { G, Q, camera, renderer } from '../engine.js';
import { SKYUV } from '../shade/common.js';
import { COUNT, STARS } from './stars-data.js';
import { here } from './index.js';
const v = (x) => ({ value: x });
export const VS = `
precision highp float;
precision highp sampler2D;
attribute vec4 aS;  // direction on the globe of stars, magnitude
attribute float aB;  // colour, B-V
uniform mat3 uTurn;
uniform mat4 uVP;
uniform sampler2D tD, tSky, tSkyP, tMist;
uniform float uMix, uMisty, uLimit, uTime, uSize, uClear;
varying vec3 vC;
varying float vR;
${SKYUV}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  gl_PointSize = 1.;
  vC = vec3(0.);
  vR = 1.;
  vec3 d = uTurn * aS.xyz;
  if (d.y < .005) return;
  vec4 c = uVP * vec4(d, 0.);
  if (c.w <= 0. || max(abs(c.x), abs(c.y)) > c.w) return;
  vec2 u = c.xy / c.w;
  if (textureLod(tD, u * .5 + .5, 0.).r < .9999999) return;
  vec2 s = skyUv(d);
  float a = mix(textureLod(tSkyP, s, 0.).a, textureLod(tSky, s, 0.).a, uMix), low = .22 / max(d.y, .04);
  if (uMisty > .5) a *= textureLod(tMist, u * .5 + .5, 0.).a;
  // the eye sees by ratios: the scale is pressed together a little, or only a dozen stars would show
  float m = aS.w + low * .8, I = pow(10., -.28 * m) * smoothstep(uLimit + .4, uLimit - 1.2, m) * a * a * uClear;
  if (I < .0004) return;
  // the air makes them flicker, most of all low down
  float t = uTime * (5. + 3. * fract(aS.x * 91.7)) + aS.y * 700.;
  I *= 1. + min(.10 + low * .35, .55) * (sin(t) * .6 + sin(t * 1.7 + 2.) * .4);
  vec3 col = mix(vec3(.66, .80, 1.), mix(vec3(1., .96, .88), vec3(1., .72, .44), smoothstep(.5, 1.7, aB)), smoothstep(-.1, .55, aB));
  col *= exp(-low * vec3(.05, .22, .50));
  vR = uSize * (1. + .9 * smoothstep(2.2, -1.2, m));
  gl_PointSize = vR * 2.;
  vC = col * I * 2.1;
  gl_Position = vec4(u, 0., 1.);
}
`;
export const FS = `
precision highp float;
varying vec3 vC;
varying float vR;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(vC * exp(-r * r * 4.5) * (1. - smoothstep(.8, 1., r)), 0.);
}
`;
/** one star: { d: unit vector on the globe, m: magnitude, c: B-V } */
export function star(b, i) {
  const o = i * 6,
    ra = ((b[o] | (b[o + 1] << 8)) / 65536) * 2 * Math.PI,
    dec = ((((b[o + 2] | (b[o + 3] << 8)) << 16) >> 16) / 32767) * (Math.PI / 2),
    c = Math.cos(dec);
  return { d: [c * Math.cos(ra), c * Math.sin(ra), Math.sin(dec)], m: b[o + 4] / 30 - 2, c: b[o + 5] / 100 - 0.4 };
}
export function initStars(AIR, sky) {
  const u = {
    uTurn: v(new THREE.Matrix3()),
    uVP: v(new THREE.Matrix4()),
    tD: v(null),
    tSky: G.tSky,
    tSkyP: AIR.tSkyP,
    uMix: AIR.uMix,
    tMist: AIR.tMist,
    uMisty: AIR.uMisty,
    uLimit: v(3),
    uTime: G.uTime,
    uSize: v(1.5),
    uClear: v(0),
  };
  let scene = null;
  const make = () => {
    const raw = Uint8Array.from(atob(STARS), (c) => c.charCodeAt(0)),
      n = Q.near < 2000 ? Math.min(COUNT, 2200) : COUNT, // the brightest come first
      a = new Float32Array(n * 4),
      b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = star(raw, i);
      a.set([...s.d, s.m], i * 4);
      b[i] = s.c;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    g.setAttribute('aB', new THREE.BufferAttribute(b, 1));
    const m = new THREE.ShaderMaterial({
      name: 'stars',
      vertexShader: VS,
      fragmentShader: FS,
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    });
    scene = new THREE.Scene();
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.matrixAutoUpdate = false;
    scene.add(p);
  };
  hooks.pass.fogged.push({
    on: () => sky.uSun.value.y < -0.06 && AIR.uGlare.value.z > 0.02,
    run(c, src) {
      if (!scene) make();
      const M = here.turn;
      u.uTurn.value.set(...M[0], ...M[1], ...M[2]);
      u.uVP.value.copy(c.vp);
      u.tD.value = c.D;
      // how faint a star the eye finds: magnitude 2.6 in the middle of Bangkok, 6 in the hills; the moon takes two away
      u.uLimit.value = 6 - 3.4 * Math.min(1, here.town * 1.1) ** 0.6 - 1.7 * sky.uMoonlit.value * (1 - 0.6 * here.town);
      u.uClear.value = AIR.uGlare.value.z * Math.min(1, Math.max(0, (-0.06 - sky.uSun.value.y) / 0.16));
      u.uSize.value = Math.max(1.35, src.height / 760);
      renderer.setRenderTarget(src);
      renderer.render(scene, camera);
      return src;
    },
  });
}
