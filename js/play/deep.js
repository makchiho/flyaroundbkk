// Under water: how far one sees, the light that comes down, the bed and the diver's breath. Drawn over the finished picture as long as the camera is below the surface.
import * as THREE from 'three';
import * as E from '../engine.js';
import { hooks } from '../hooks.js';
import { own as water, EATS } from '../th/animals/deep.js'; // the water itself, when the animals are there; else the plainer one below

const VS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const FS = `
precision highp float;
varying vec2 vUv;
uniform highp sampler2D tD;
uniform vec2 uNF;
uniform vec3 uR, uU, uF, uAt, uSun, uSunCol, uSkyCol, uTint;
uniform float uTop, uThick, uTime, uBed, uOnly, uMurk;
uniform vec4 uBub[14];  // bubbles: where, and how large; 0 is none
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
// silt in low ripples, darker hollows, stones and shells that lie about; the light of the waves runs over it
vec3 bed(vec2 p, float d) {
  float fine = exp(-d * .25), big = noise(p * .35) * .6 + noise(p * .9 + 5.) * .4;
  float wave = sin(dot(p, vec2(5.2, 2.1)) + noise(p * .8) * 5.);
  vec3 c = mix(vec3(.30, .235, .15), vec3(.47, .39, .27), big) * (1. + .16 * wave * fine);
  c *= .86 + .28 * noise(p * 9.) * fine;
  vec2 g = p * 1.15, i = floor(g), f = fract(g) - .5;
  float h = hash(i + 3.7), size = .1 + .24 * hash(i + 9.1);
  f -= (vec2(hash(i), hash(i + 1.9)) - .5) * .4;
  float away = length(f * vec2(1., .75 + h * .6)) + (noise(p * 7.) - .5) * .07;
  if (h > .6) {
    float stone = smoothstep(size, size - .05, away);
    c *= 1. - .45 * smoothstep(size + .13, size - .02, away);
    c = mix(c, mix(vec3(.24, .23, .2), vec3(.52, .47, .38), hash(i + 5.)) * (.7 + .5 * smoothstep(size, 0., away)), stone);
  }
  return c * (.65 + .9 * net(p * 1.1));
}
void main() {
  vec2 q = vUv * 2. - 1.;
  vec3 ray = uF + uR * q.x + uU * q.y;
  float l = length(ray), d = texture2D(tD, vUv).x, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), far = z * l;
  vec3 D = ray / l;
  // the bed: where nothing else has been drawn before it
  float down = D.y < -1e-3 ? (uAt.y - uBed) / -D.y : 1e6;
  bool low = down > 0. && down < far;
  if (low) far = down;
  ${EATS}
  float below = max(uTop - uAt.y, 0.), up = D.y > 1e-3 ? below / D.y : 1e6;
  vec3 light = uSunCol * max(uSun.y, 0.) * .5 + uSkyCol * .55;
  float a = 0.;
  vec3 c = vec3(0.), lit = vec3(0.);
  if (low) lit = bed(uAt.xz + D.xz * down, down) * light * .8;
  if (uOnly > .5) {
    // the water has been drawn already: only the bed, as far as it shows through
    if (low) { a = exp(-down * (dot(eats, vec3(.2)) + fills)); c = lit * exp(-down * eats - max(uTop - uBed, 0.) * eats * .6); }
  } else {
  // the surface from below: a bright round window overhead, and further off only the water mirrored
  bool top = up < far;
  float way = min(up, far);
  a = 1. - exp(-way * uThick);
  vec2 s = uAt.xz + D.xz * up;
  float sky = top ? smoothstep(.45, .8, D.y) : 0.;
  vec3 over = light * uTint * 2.2 + light * sky * (.35 + .8 * net(s * 1.6));
  // shafts of light, slanting with the sun
  vec3 S = normalize(vec3(uSun.x, max(uSun.y, .35), uSun.z));
  float beams = 0.;
  for (int i = 0; i < 6; i++) {
    // a pattern that evens out from one picture to the next
    float t = (float(i) + fract(52.9829 * fract(dot(gl_FragCoord.xy + uTime * 339., vec2(.06711, .00584))))) * .9 / (uThick * 6. + .2);
    if (t > way) break;
    vec3 P = uAt + D * t;
    beams += net((P.xz + S.xz / S.y * (uTop - P.y)) * .9) * exp(-t * uThick) / 6.;
  }
  float dark = exp(-below * uThick * .9);
  vec3 murk = uTint * light * dark * (.55 + 1.1 * smoothstep(-.7, .9, D.y)) + uTint * uSunCol * max(uSun.y, 0.) * beams * dark * 1.6;
  c = murk * a;
  if (top) { c += over * (1. - a); a = 1.; }
  if (low) { c += lit * (1. - a) * exp(-max(uTop - uBed, 0.) * uThick * .8); a = 1.; }
  }
  for (int i = 0; i < 14; i++) {
    vec4 b = uBub[i];
    if (b.w <= 0.) continue;
    vec3 o = b.xyz - uAt;
    float t = dot(o, D);
    if (t < .15 || t > far) continue;
    vec3 off = o - D * t;
    float r = length(off * vec3(1., 1.25, 1.)) / b.w;
    if (r > 1.) continue;
    // a silver skin, bright above, clear in the middle
    float rim = smoothstep(.45, .95, r) * smoothstep(1., .93, r), glint = smoothstep(.35, 0., length(off / b.w - vec3(-.25, -.45, 0.)));
    float k = (.14 + .6 * rim + .8 * glint) * exp(-t * uThick);
    c = c * (1. - k * .7) + light * vec3(.8, .9, .85) * k * .75;
    a = 1. - (1. - a) * (1. - k * .7);
  }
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
    uBed: { value: -99 },
    uOnly: { value: 0 },
    uMurk: water.murk,
    uBub: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) },
  };
let on = false,
  m = null,
  turn = 0,
  due = 0;
const rise = new Map(); // bubble -> { t: age, s: size, w: its own wobble }
/** the breath of who is under: mouth is [x, y, z] or null, top the height of the water; true when a string of bubbles begins */
export function breathe(dt, mouth, top) {
  const all = u.uBub.value;
  let begins = false;
  due -= dt;
  if (mouth && due < 0) {
    // two seconds of quiet, then a string of bubbles
    const n = turn % 8;
    due = n === 7 ? 2.1 : 0.09 + 0.05 * (n % 3);
    const b = all[turn++ % all.length],
      s = 0.022 + 0.034 * ((turn * 0.618) % 1);
    b.set(mouth[0], mouth[1], mouth[2], s * 0.4);
    rise.set(b, { t: 0, s, w: turn * 2.4 });
    begins = n === 0;
  }
  for (const [b, k] of rise) {
    k.t += dt;
    b.y += (0.35 + k.s * 9) * dt * Math.min(1, k.t * 4);
    b.x += Math.cos(k.t * 7 + k.w) * 0.09 * dt;
    b.z += Math.sin(k.t * 6 + k.w) * 0.09 * dt;
    b.w = k.s * Math.min(1, 0.4 + k.t * 3);
    if (b.y > top - 0.03 || k.t > 9) ((b.w = 0), rise.delete(b));
  }
  return begins;
}
/** level: height of the water over the camera, null when it is not under any; sea: clear and blue instead of a brown river; bed: height of the ground, for a river the map
    has no bed for; low down else */
export function under(level, sea = false, bed = -99) {
  on = level !== null;
  if (!on) return;
  u.uTop.value = level;
  const b = u.uBed; // the ground of the map goes in steps
  b.value = Math.abs(b.value - bed) > 4 ? bed : b.value + (bed - b.value) * 0.08;
  u.uThick.value = sea ? 0.075 : 0.26;
  sea ? u.uTint.value.set(0.05, 0.27, 0.31) : u.uTint.value.set(0.092, 0.08, 0.036);
}
hooks.pass.fogged.push({
  breath: true, // js/th/animals/deep.js puts itself before it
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
    u.uOnly.value = water.on ? 1 : 0;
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
