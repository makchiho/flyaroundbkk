// The white one flies through between two cities, and the sea of clouds above which one comes out (journey.js says when). In the cloud the haze of the picture
// itself is made so thick that the wing begins to fade in it; the sea is one sheet that follows the eye, heaped up by the tiling noise.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { hooks } from '../../hooks.js';
import { COMMON } from '../../shade/common.js';
import { sky } from '../../sky/index.js';
import { O } from '../../land/frame.js';
const RELIEF = `
precision highp sampler3D;
uniform sampler3D tVol;
uniform float uTop;
// how high the clouds stand there, metres from the deepest gap to the highest heap; w: metres that one step may leave out
float ball(float w) { return sqrt(max(w * (2. - w), 0.)); }
float heaps(vec2 p, float w) {
  p = mod(p, 72000.);
  float l = log2(max(w, 1.)), k = log2(float(textureSize(tVol, 0).x));
  vec4 a = textureLod(tNoise, p / 24000., max(l - 5.55, 0.));
  float big = smoothstep(.32, .70, a.r);
  // round heads of three sizes, the smaller ones on the backs of the larger; nothing is quite in line, for the noise bends the rows
  vec2 q = p + (a.gb - .5) * 900.;
  float g = textureLod(tVol, vec3(q / 3600., .37 + big * .1), max(l + k - 11.8, 0.)).g, m = textureLod(tVol, vec3(q / 1200., .11 + g * .2), max(l + k - 10.2, 0.)).b,
        f = textureLod(tVol, vec3(q / 400., .73 + m * .2), max(l + k - 8.6, 0.)).b;
  return 110. * big + (95. + 150. * big) * ball(g) * g + 75. * ball(m) * m * (.35 + .65 * g) + 22. * ball(f) * (.3 + .7 * m);
}
`;
const VS = `
uniform sampler2D tNoise;
uniform highp vec2 uO;
varying vec3 vP;
${RELIEF}
void main() {
  vec3 p = (modelMatrix * vec4(position, 1.)).xyz;
  float w = length(position.xz) * .075;
  p.y = uTop - 330. + heaps(p.xz + uO, w);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FS = `
varying vec3 vP;
${RELIEF}
void main() {
  vec3 V = uCam - vP;
  float d = length(V), px = max(d * .0011, .6);
  V /= d;
  vec2 q = vP.xz + uO;
  float e = max(px * 1.5, 7.), h = heaps(q, px), hx = heaps(q + vec2(e, 0.), px), hz = heaps(q + vec2(0., e), px);
  vec3 N = normalize(vec3(h - hx, e * 1.15, h - hz));
  // light goes some way into a cloud: no edge between bright and dark, and the valleys lie in the shade of the heaps beside them
  vec2 s = normalize(uSun.xz + 1e-5);
  float low = clamp(uSun.y, .05, 1.), up = 0.;
  for (int i = 1; i < 5; i++) {
    float r = 30. * pow(2.1, float(i));
    up = max(up, (heaps(q + s * r, max(px, r * .2)) - h) / r - low / sqrt(1. - low * low + .02) * .8);
  }
  float open = exp(-max(up, 0.) * 5.5), y = clamp(h / 360., 0., 1.);
  float n = dot(N, uSun), w = clamp(n * .5 + .5, 0., 1.);
  float mu = max(dot(-V, uSun), 0.), rim = pow(1. - max(dot(N, V), 0.), 2.5);
  vec3 c = uSunCol * .38 * (w * mix(.16, 1., open) * smoothstep(-.06, .06, uSun.y + .02));
  c += uSunCol * open * (.10 * pow(mu, 3.) + .55 * rim * pow(mu, 9.));  // edges towards the sun shine
  c += uSkyCol * mix(.34, 1.0, y) * (.72 + .28 * N.y) + uGndCol * .12 * (1. - N.y);
  // towns below glow through the thin places at night
  c += vec3(1., .62, .30) * uNight * .035 * smoothstep(.45, .1, y);
  gl_FragColor = vec4(c, 1.);
}`;
// round the eye while the white closes in: hides sky and land behind it, in shreds at first
const VEIL_VS = `
varying vec3 vD;
void main() {
  vD = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 400., 1.);
}`;
const VEIL_FS = `
uniform float uShut;
varying vec3 vD;
void main() {
  vec3 d = normalize(vD);
  float n = textureLod(tNoise, vec2(atan(d.x, -d.z) * .32 + uTime * .11, d.y * .5), 1.).r * .7 + textureLod(tNoise, vec2(atan(d.x, -d.z) * .95 + uTime * .23, d.y * 1.4), 1.).g * .3;
  if (smoothstep(.75 - uShut * 1.1, 1.05 - uShut * 1.1, n) * step(.001, uShut) < ign() + .004) discard;
  gl_FragColor = vec4(uSkyCol * .9 + uSunCol * .12 * max(uSun.y, 0.), .98);
}`;
const u = { uTop: { value: 0 }, uShut: { value: 0 } };
let sea = null,
  veil = null;
function make() {
  const P = [],
    I = [],
    RAYS = 144;
  let r = 14,
    rings = 0;
  for (; r < 62000; r *= 1.062, rings++)
    for (let i = 0; i < RAYS; i++) {
      const a = ((i + (rings & 1) * 0.5) / RAYS) * 2 * Math.PI;
      P.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  for (let k = 0; k + 1 < rings; k++)
    for (let i = 0; i < RAYS; i++) {
      const j = (i + 1) % RAYS,
        a = k * RAYS + i,
        b = k * RAYS + j,
        c = (k + 1) * RAYS + i,
        d = (k + 1) * RAYS + j;
      if (k & 1) I.push(a, b, d, a, d, c);
      else I.push(a, b, c, b, d, c);
    }
  for (let i = 1; i + 1 < RAYS; i++) I.push(0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setIndex(I);
  const put = (g, m, name) => {
    const o = new THREE.Mesh(g, m);
    o.name = name;
    o.frustumCulled = false;
    o.visible = false;
    E.scene.add(o);
    return o;
  };
  u.tVol = sky.tVol;
  sea = put(g, E.mat(VS, COMMON + FS, u, { side: 2 }), 'transit clouds');
  veil = put(new THREE.IcosahedronGeometry(1, 3), E.mat(VEIL_VS, COMMON + VEIL_FS, u, { side: 2 }), 'transit veil');
}
const now = { white: 0, above: false, top: 0 };
/** what is to be seen in this frame: how white it is (0 .. 1), whether the sea of clouds lies below, and how high its tops are above the sea */
export function show(white, above, top) {
  if (!sea) {
    if (!white && !above) return;
    make();
  }
  Object.assign(now, { white, above, top });
}
let wrote = null;
hooks.draw.push(() => {
  if (!sea) return;
  const { white, above, top } = now,
    c = E.camera.position,
    { uHaz } = E.AIR,
    { uCloud } = E.G;
  // what the sky set is kept, and ours laid on: it does not set it anew in every frame
  if (wrote && uHaz.value.x === wrote[1]) uHaz.value.x = wrote[0];
  if (wrote && uCloud.value.w === wrote[3]) uCloud.value.w = wrote[2];
  wrote = null;
  sea.visible = above;
  veil.visible = white > 0.02;
  if (above) (sea.position.set(c.x, 0, c.z), (sea.matrixWorldNeedsUpdate = true));
  u.uTop.value = top;
  u.uShut.value = Math.max(0, Math.min(1, white * 1.7 - 0.25));
  if (!white && !above) return;
  const t = E.G.uTime.value,
    // shreds go past
    thick = 0.75 + 0.35 * Math.sin(t * 2.3) * Math.sin(t * 1.37 + 1),
    x = uHaz.value.x + 0.055 * white ** 2.6 * (white > 0.98 ? 1 : thick),
    w = above ? 0 : uCloud.value.w * (1 - white);
  wrote = [uHaz.value.x, x, uCloud.value.w, w];
  uHaz.value.x = x;
  uCloud.value.w = w;
});
export const cloudy = () => ({ ...now, O: [O.x, O.z] });
