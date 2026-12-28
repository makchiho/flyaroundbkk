// What a vehicle leaves behind: dust, spray, smoke of tyres and exhaust, sparks, water flying; tracks of rubber on the street and foam on
// the water; and the light of its own headlamps on walls, posts and cars (the pools on the road are those of js/traffic/lights.js).
import * as THREE from 'three';
import * as E from '../engine.js';
import { hooks } from '../hooks.js';
import { home } from '../land/frame.js';
import { COMMON } from '../shade/common.js';
import { MODELS } from '../traffic/models.js';
import { SURFACE } from './wheels.js';
import { modelFor } from './vehicles.js';
import * as solid from './solid.js';
const { abs, hypot, min, max, sin, cos, random, sqrt } = Math,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  over = { transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // prettier-ignore

// ---- puffs: squares that face the eye, moved on the graphics card from where and how fast they began ----
const PUFFS = 560,
  GLOW = 4, // kinds: 0 dust, 1 spray, 2 smoke, 3 drops, 4 sparks
  PUFF_VS = `
attribute vec4 iA, iB, iC, iD;  // place and time of birth; speed and life; size at first and last, kind, density; colour, seed
uniform float uNow;
varying vec2 vQ;
varying vec3 vP;
flat varying vec4 vC;
flat varying vec3 vK;
varying float vH;   // height over the place where it came from
void main() {
  float t = uNow - iA.w, k = t / iB.w;
  if (t < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float drag = iC.z > 2.5 ? .6 : 2.4, s = (1. - exp(-drag * t)) / drag;
  vec3 p = iA.xyz + iB.xyz * s;
  p.y += iC.z > 2.5 ? -4.9 * t * t : iC.z > 1.5 ? .5 * t : iC.z > .5 ? -1.9 * t * t : .12 * t;
  float r = mix(iC.x, iC.y, sqrt(k)) * .5;
  vec2 q = position.xy;
  vec3 c = p - cameraPosition;
  vec4 v = viewMatrix * vec4(p, 1.);
  if (iC.z > 2.5) {
    // drops and sparks are drawn out along their way
    vec3 w = (viewMatrix * vec4(iB.xyz * exp(-drag * t) + vec3(0., -9.8 * t, 0.), 0.)).xyz;
    vec2 d = normalize(w.xy + 1e-4);
    v.xy += (d * q.y * (1. + length(w.xy) * (iC.z > 3.5 ? .5 : .22)) + vec2(-d.y, d.x) * q.x) * r;
  } else {
    float a = iD.w * 6.28 + t * (iD.w - .5) * 1.4;
    v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q * r;
  }
  // which way is up on the picture gives the height of each corner
  vec2 up = v.xy - (viewMatrix * vec4(p, 1.)).xy;
  vH = p.y - iA.y + viewMatrix[1][0] * up.x + viewMatrix[1][1] * up.y;
  vQ = q;
  vP = p;
  vC = vec4(iD.rgb, iC.w * smoothstep(0., .08, k) * (iC.z > .5 && iC.z < 1.5 ? 1. - k * k : 1. - k) * smoothstep(.25, .9, length(c)));
  vK = vec3(iC.z, iD.w, k);
  gl_Position = projectionMatrix * v;
}`,
  PUFF_FS = `
varying vec2 vQ;
varying vec3 vP;
flat varying vec4 vC;
flat varying vec3 vK;
varying float vH;
void main() {
  float d = dot(vQ, vQ), a = 1. - smoothstep(vK.x > 2.5 ? .2 : 0., 1., d);
  if (vK.x > .5 && vK.x < 1.5) {
    // water in the air: a ragged veil, and flecks in it that fly apart
    float veil = smoothstep(.38, .74, ns(vQ * .13 + vK.y * 7. + vK.z * .03).r * .75 + .42 * a), px = fwidth(vQ.x);
    vec2 q = vQ * (3.6 - 1.2 * vK.z) + vK.y * 31., i = floor(q), h = h22(i);
    float fleck = smoothstep(.30, .12, length(fract(q) - .3 - .4 * h)) * step(.45, h11(h.x * 57.)) * smoothstep(.16, .04, px);
    // the veil is torn into fine strands, so that light falls through it
    veil *= mix(.75, smoothstep(.30, .70, ns(vQ * vec2(.9, .35) + vK.y * 13. - vK.z * .12).g), smoothstep(.12, .03, px));
    a = max(veil * a * .85, fleck * sqrt(a));
  } else if (vK.x < 2.5) a *= smoothstep(.12, .75, ns(vQ * .11 + vK.y * 7. + vK.z * .02).r + .35 * a);
  if (vK.x < 2.5) a *= smoothstep(-.18, vK.x > .5 && vK.x < 1.5 ? .05 : .45, vH);   // thins out towards the ground, instead of being cut by it
  a *= vC.a;
  if (vK.x < 2.5) a *= smoothstep(1.5, 6., distance(vP, uCam));   // nothing hangs before the lens
  if (a < .003) discard;
  vec3 c = vC.rgb;
  if (vK.x > 3.5) c *= 6. * (1. - vK.z);
  else if (vK.x > .5 && vK.x < 1.5 || vK.x > 2.5)   // water is white all through, and lights up against the sun
    c *= uSkyCol * 1.05 + uGndCol * .25 + uSunCol * (.10 + .30 * max(uSun.y, 0.) + .62 * pow(max(dot(normalize(vP - uCam), uSun), 0.), 5.)) * step(0., uSun.y) * cloudSh(vP.xz) + localLight(vP, vec3(0., 1., 0.)) * .7 + uNight * .014;
  else c *= uSkyCol * .5 + uGndCol * .3 + uSunCol * (max(uSun.y, .2) * .32 + .16 * pow(max(dot(normalize(vP - uCam), uSun), 0.), 5.)) * cloudSh(vP.xz) + localLight(vP, vec3(0., 1., 0.)) * .55 + uNight * .012;
  if (vK.x < .5) c *= 1.6;   // dust hangs in the light and passes it on from grain to grain: brighter than the ground it was
  gl_FragColor = vec4(c * a, vK.x > 3.5 ? 0. : a);
}`;
let puffs = null,
  pn = 0,
  now = 0;
const pu = { uNow: { value: 0 } };
function initPuffs() {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(PUFFS * 16).fill(-1e3), 16).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  ['iA', 'iB', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
  g.instanceCount = PUFFS;
  puffs = new THREE.Mesh(g, E.mat(PUFF_VS, COMMON + PUFF_FS, pu, over));
  Object.assign(puffs, {
    frustumCulled: false,
    matrixAutoUpdate: false,
    renderOrder: 45,
    visible: false,
    name: 'dust and spray',
  });
  puffs.b = b;
  E.scene.add(puffs);
}
let busy = 0; // until when any of them is to be seen
function puff(x, y, z, vx, vy, vz, life, s0, s1, kind, dense, col) {
  if (!puffs) return;
  const i = pn++ % PUFFS;
  puffs.b.array.set([x, y, z, now, vx, vy, vz, life, s0, s1, kind, dense, col[0], col[1], col[2], random()], i * 16);
  puffs.b.needsUpdate = true;
  busy = max(busy, now + life);
}

// ---- tracks: strips that lie on the ground or on the water and fade ----
const QUADS = 900,
  TRACK_VS = `
attribute vec4 aT;   // when it was laid, how strong, what it is (0 rubber, 1 earth, 2 foam), where across -1..1
attribute vec2 aW;   // which way and how fast it spreads, m/s
uniform float uNow;
varying vec4 vT;
varying vec3 vP;
void main() {
  float age = uNow - aT.x;
  vec3 p = position;
  p.xz += aW * min(age, 14.);
  vT = vec4(age, aT.yzw);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`,
  TRACK_FS = `
varying vec4 vT;
varying vec3 vP;
void main() {
  float e = abs(vT.w), a = vT.y;
  if (vT.z < 1.5) {
    float w = fwidth(vT.w) + .12;
    a *= (1. - smoothstep(1. - w, 1., e)) * (1. - smoothstep(35., 70., vT.x));
    a *= vT.z < .5 ? .75 + .25 * ns(vP.xz * 1.7).r : .6 + .5 * ns(vP.xz * 2.3).g;
    if (a < .004) discard;
    // it only takes light away: what lies under it keeps its own shading
    gl_FragColor = vec4(vec3(0.), a);
    return;
  }
  // foam: boiling white at first, then lace that tears, wider and thinner until the sea has closed over it
  float t = vT.x / 13., r = ns(vP.xz * .55 + 7.).g;
  vec2 q = vP.xz + (vec2(r, ns(vP.zx * .5).r) - .5) * 1.4;
  float lace = 1. - abs(ns(q * .45).r * 2. - 1.), fine = 1. - abs(ns(q * 1.9 + 3.).g * 2. - 1.), edge = e + (r - .5) * .9;
  float n = lace * .55 + fine * .45, thick = (1. - smoothstep(0., .07, t)) * (1. - smoothstep(0., .8, edge));
  a *= smoothstep(.02, .3, vT.x + (fine - .5) * .25) * (1. - smoothstep(.2, 1., t)) * (1. - smoothstep(.45, 1., edge));
  a *= max(thick * (.12 + .88 * smoothstep(.3, .8, n)), smoothstep(.56 + .3 * t, .84 + .16 * t, n + .12 * (1. - e)));
  if (a < .004) discard;
  vec3 c = vec3(.84, .92, .98) * (uSkyCol * .66 + uSunCol * max(uSun.y, .1) * .5 * cloudSh(vP.xz) + localLight(vP, vec3(0., 1., 0.)) * .5 + uNight * .01);
  gl_FragColor = vec4(c * a, a);
}`;
let tracks = null,
  tn = 0;
const strips = new Map(); // what is being laid just now: key -> where it ended last
function initTracks() {
  const g = new THREE.BufferGeometry(),
    at = (n) => new THREE.BufferAttribute(new Float32Array(QUADS * 4 * n), n).setUsage(THREE.DynamicDrawUsage),
    I = new Uint16Array(QUADS * 6);
  for (let i = 0; i < QUADS; i++) I.set([0, 1, 2, 2, 1, 3].map((k) => k + i * 4), i * 6); // prettier-ignore
  g.setAttribute('position', at(3));
  g.setAttribute('aT', at(4));
  g.setAttribute('aW', at(2));
  g.attributes.aT.array.fill(-1e3);
  g.setIndex(new THREE.BufferAttribute(I, 1));
  tracks = new THREE.Mesh(g, E.mat(TRACK_VS, COMMON + TRACK_FS, pu, { ...over, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); // prettier-ignore
  Object.assign(tracks, { frustumCulled: false, matrixAutoUpdate: false, renderOrder: 5, visible: false, name: 'tracks' });
  E.scene.add(tracks);
}
// goes on with the strip `key` at x, y, z, w to each side along the unit vector ax, az; it drifts along that vector with `spread` m/s and
// grows by `wider` m/s on each side
function lay(key, x, y, z, ax, az, w, strong, kind, spread = 0, wider = 0, step = 0.35) {
  if (!tracks) return;
  const was = strips.get(key),
    far = was ? hypot(was.x - x, was.z - z) : 1e9;
  if (far < step) return;
  const next = { x, z, l: [x - ax * w, y, z - az * w], r: [x + ax * w, y, z + az * w], strong, t: now, ax, az, spread, wider };
  strips.set(key, next);
  if (!was || far > 6 || now - was.t > 0.8) return;
  const i = tn++ % QUADS,
    { position: P, aT: T, aW: W } = tracks.geometry.attributes;
  let k = i * 4;
  for (const o of [was, next])
    for (const side of [-1, 1]) {
      const v = o.spread + side * o.wider;
      P.array.set(side < 0 ? o.l : o.r, k * 3);
      T.array.set([o.t, o.strong, kind, side], k * 4);
      W.array.set([o.ax * v, o.az * v], k++ * 2);
    }
  for (const a of [P, T, W]) a.needsUpdate = true;
  tracks.until = now + 70;
}
const lift = (key) => strips.delete(key);

// ---- the headlamps on what stands in front of them, worked out from the depth of the picture ----
const LAMP_FS = `
uniform sampler2D tD, tC;
uniform vec3 uR, uU, uF, uAt, uLampA, uLampC;
uniform mat3 uInv;
uniform vec2 uNF;
varying vec2 vUv;
vec3 stood(vec2 u) {
  float z = textureLod(tD, u, 0.).r;
  z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
  return (uF + (u.x * 2. - 1.) * uR + (u.y * 2. - 1.) * uU) * z;
}
float cone(vec3 L, vec3 M, vec3 at) {
  vec3 b = L - at;
  float d = length(b);
  vec3 u = b / max(d, .01);
  if (u.x < .3) return 0.;
  // dipped: dark above a line that climbs to the left, where the pavement is
  float line = .012 + .16 * clamp(-u.z - .02, 0., .35), low = 1. - smoothstep(line - .035, line, u.y);
  float a = u.z / u.x, h = u.y + .035;
  float I = 1.5 * exp(-a * a * 14. - h * h * 160.) + .55 * exp(-a * a * 3.2 - h * h * 30.);
  // on what stands up; and on the road only further off, close by it has its pools already
  float wall = max(dot(M, -u), 0.) / (d * d * .02 + 1.), road = .15 * smoothstep(6., 20., d) * min(1., 24. / d);
  return I * (.06 + .94 * low) * mix(wall, road, smoothstep(.75, .95, M.y)) * (1. - smoothstep(38., 78., d));
}
void main() {
  if (textureLod(tD, vUv, 0.).r >= 1.) discard;
  vec3 q = stood(vUv) - uAt;
  if (dot(q, q) > 6400.) discard;
  vec2 h = 1. / vec2(textureSize(tD, 0)), u = (floor(vUv / h) + .5) * h;
  vec3 a = stood(u), N = cross(stood(u + vec2(h.x, 0.)) - a, stood(u + vec2(0., h.y)) - a);
  N /= max(length(N), 1e-7);
  if (dot(N, uAt + q) > 0.) N = -N;
  vec3 L = uInv * q, M = uInv * N;
  if (L.x < uLampA.x + .05) discard;
  float k = cone(L, M, uLampA) + (uLampA.z > .1 ? cone(L, M, vec3(uLampA.xy, -uLampA.z)) : 0.);
  vec3 s = textureLod(tC, vUv, 0.).rgb;
  float al = .13 + .5 * min(dot(s, vec3(.3, .6, .1)), .5);
  vec3 c = uLampC * (k * al);
  if (c.r + c.g + c.b < 4e-4) discard;
  gl_FragColor = vec4(c, 0.);
}`;
let lamp = null;
const own = { on: false, matrix: new THREE.Matrix4(), S: null },
  inv = new THREE.Matrix4(),
  a3 = new THREE.Vector3();
function initLamp() {
  const v = (value) => ({ value }),
    V = () => v(new THREE.Vector3());
  lamp = E.post('precision highp float;precision highp int;precision highp sampler2D;' + LAMP_FS, { tD: v(null), tC: v(null), uR: V(), uU: V(), uF: V(), uAt: V(), uLampA: V(), uLampC: V(), uInv: v(new THREE.Matrix3()), uNF: v(new THREE.Vector2()) }); // prettier-ignore
  Object.assign(lamp, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // prettier-ignore
  // how light a surface is, is read from the picture before the haze, so that the light can go straight on to the one with it
  hooks.pass.fogged.unshift({
    on: () => own.on && E.G.uNight.value > 0.12,
    run(c, src) {
      const u = lamp.uniforms,
        k = c.camera,
        e = k.matrixWorld.elements,
        [x, y, z] = MODELS[modelFor(own.S.id)].lamps;
      u.tC.value = c.T.main.texture;
      u.tD.value = c.D;
      u.uNF.value.copy(c.nf);
      u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(c.ty * k.aspect);
      u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(c.ty);
      u.uF.value.set(-e[8], -e[9], -e[10]);
      u.uAt.value.setFromMatrixPosition(own.matrix).sub(a3.setFromMatrixPosition(k.matrixWorld));
      u.uInv.value.setFromMatrix4(inv.copy(own.matrix).invert());
      u.uLampA.value.set(x, y, z);
      u.uLampC.value.set(1, 0.86, 0.66).multiplyScalar(E.G.uNight.value * (own.S.two ? 1.5 : 1.15));
      c.pass(lamp, src);
      return src;
    },
  });
}

// ---- every frame ----
const EARTH = { earth: [0.42, 0.25, 0.135], sand: [0.52, 0.44, 0.32], gravel: [0.36, 0.33, 0.29], rock: [0.34, 0.32, 0.3], grass: [0.36, 0.28, 0.16] }, // prettier-ignore
  WHITE = [0.75, 0.78, 0.8],
  DUST = [0.3, 0.28, 0.25],
  RUBBER = [0.62, 0.62, 0.63],
  owed = {}; // parts of a puff not yet given out
const due = (key, rate, dt) => {
  const n = (owed[key] || 0) + rate * dt,
    k = min(4, Math.floor(n));
  owed[key] = n - Math.floor(n);
  return k;
};
const wide = (w) => (random() - 0.5) * w;
const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; // prettier-ignore
export function update(dt, rig, S, ride, world) {
  if (!puffs) return;
  now += dt;
  pu.uNow.value = now;
  own.S = S;
  own.on = !!ride.lit && !S.water && !!MODELS[modelFor(S.id)]?.lamps;
  own.matrix.copy(ride.matrix);
  if (dt > 0) (S.water ? boat : wheels)(dt, rig, S, own.matrix.elements, world);
  puffs.visible = now < busy;
  tracks.visible = now < (tracks.until || 0);
}
function wheels(dt, rig, S, m, world) {
  const v = rig.body.v,
    fast = hypot(v[0], v[2]),
    few = E.Q.near < 2000 ? 0.5 : 1,
    big = min(2.2, 0.7 + S.size[2] * 0.4);
  rig.wheels.forEach((w, i) => {
    const key = 'w' + i;
    if (!w.on) return void lift(key);
    const p = at(m, w.x, w.up || 0, w.z),
      soft = SURFACE[w.kind]?.dust || 0,
      hard = w.kind === 'asphalt' || w.kind === 'concrete' || w.kind === 'paving' || w.kind === 'metal',
      slid = w.slide ? cl((w.slip - 0.8) / 5) : 0;
    // rubber where it slides, a trace in soft ground wherever it goes
    if (hard && slid > 0.05 && world.wet < 0.4) lay(key, p[0], p[1] + 0.012, p[2], m[8], m[10], w.w * 0.48, 0.35 + 0.6 * slid, 0);
    else if (soft > 0.1 && fast > 0.5)
      lay(key, p[0], p[1] + 0.015, p[2], m[8], m[10], w.w * 0.5, 0.22 + 0.2 * slid, 1, 0, 0, 0.6);
    else lift(key);
    // dust, or the water that the tyres throw up
    if (soft > 0.05 && world.wet < 0.3) {
      // the faster, the higher and the longer it hangs: behind a pick-up on a dry track one sees nothing for fifty metres
      const wild = min(fast, 22) / 22,
        dense = min(0.95, (0.4 + 0.8 * wild + 0.3 * slid) * Math.sqrt(soft)) * (few < 1 ? 1.2 : 1);
      for (let k = due(key + 'd', Math.sqrt(soft) * few * (min(fast, 25) * 0.85 + slid * 16), dt); k-- > 0;)
        puff(p[0], p[1] + 0.15, p[2], v[0] * 0.3 + wide(1.8), 0.4 + random() * (0.7 + 1.5 * wild), v[2] * 0.3 + wide(1.8), 1.8 + random() * (1.8 + 3.4 * wild), 0.7, (2 + 1.6 * wild) * big + 1.8 * random(), 0, dense, EARTH[w.kind] || EARTH.earth); // prettier-ignore
    } else if (world.wet > 0.35 && fast > 5 && (hard || w.kind === 'water')) {
      for (let k = due(key + 's', world.wet * few * (fast - 4) * 0.75, dt); k-- > 0;)
        puff(p[0] - m[0] * w.r, p[1] + 0.12, p[2] - m[2] * w.r, v[0] * 0.45 + wide(1.2), 0.5 + random() * fast * 0.045, v[2] * 0.45 + wide(1.2), 0.5 + random() * 0.6, 0.3, 0.9 * big + fast * 0.04, 1, 0.34, WHITE); // prettier-ignore
    }
    if (hard && slid > 0.2 && world.wet < 0.4)
      for (let k = due(key + 'r', slid * few * 34, dt); k-- > 0;)
        puff(p[0], p[1] + 0.1, p[2], v[0] * 0.3 + wide(1), 0.4 + random() * 0.5, v[2] * 0.3 + wide(1), 1.2 + random() * 1.6, 0.35, 2.2 + 1.4 * random(), 2, 0.2 + 0.3 * slid, RUBBER); // prettier-ignore
  });
  if (rig.wading > 0.12 && fast > 1.2)
    for (let k = due('wade', fast * 3 * few, dt); k-- > 0;) {
      const p = at(m, S.size[0] * 0.42, rig.wading * 0.5, wide(S.size[1]));
      puff(p[0], p[1], p[2], v[0] * 0.6 + wide(3), 1.5 + random() * 2, v[2] * 0.6 + wide(3), 0.7, 0.4, 1.4, 1, 0.8, WHITE);
    }
  if (rig.scraping > 0.2 && fast > 4)
    for (let k = due('spark', 26 * rig.scraping * few, dt); k-- > 0;) {
      const p = at(m, wide(S.size[0] * 0.8), 0.12, (random() < 0.5 ? -0.5 : 0.5) * S.size[1]);
      puff(p[0], p[1], p[2], v[0] * 0.7 + wide(3), random() * 2.4, v[2] * 0.7 + wide(3), 0.25 + random() * 0.35, 0.03, 0.02, GLOW, 1, [1, 0.55, 0.18]); // prettier-ignore
    }
  exhaust(dt, rig, S, m, v, few);
}
// a wisp at idle, a breath when it pulls: blue from the two-stroke, dark from old diesels
const PIPE = {
  tuktuk: [[-1.4, 0.3, 0.35], [0.5, 0.53, 0.6], 0.5],
  frog: [[-1.45, 0.28, 0.35], [0.5, 0.53, 0.6], 0.5],
  scooter: [[-0.85, 0.36, 0.17], RUBBER, 0.12],
  moped: [[-0.86, 0.33, 0.17], RUBBER, 0.14],
  motorbike: [[-0.9, 0.45, 0.17], RUBBER, 0.1],
  bus: [[-5.9, 0.4, 0.8], [0.09, 0.085, 0.08], 0.7],
  lorry: [[-1.2, 0.5, 1.1], [0.07, 0.066, 0.06], 0.8],
  pickup: [[-2.5, 0.35, 0.6], [0.16, 0.155, 0.15], 0.3],
  songthaew: [[-2.5, 0.35, 0.6], [0.1, 0.095, 0.09], 0.55],
}; // prettier-ignore
function exhaust(dt, rig, S, m, v, few) {
  const q = PIPE[S.id];
  if (!q || rig.down) return;
  const [from, col, strong] = q,
    pull = max(0, rig.load || 0) * abs(rig.gas || 0);
  for (let k = due('pipe', few * (1.6 + 9 * pull), dt); k-- > 0;) {
    const p = at(m, ...from);
    puff(p[0], p[1], p[2], v[0] * 0.6 - m[0] * 1.6, 0.25 + random() * 0.3, v[2] * 0.6 - m[2] * 1.6, 0.8 + random(), 0.1, 0.55 + pull * 0.7, 2, strong * (0.07 + 0.22 * pull), col); // prettier-ignore
  }
}
const ARMS = [['bow', 1], ['boe', -1]]; // prettier-ignore
function boat(dt, rig, S, m) {
  const v = rig.body.v,
    fast = hypot(v[0], v[2]),
    [L, W] = S.size,
    few = E.Q.near < 2000 ? 0.5 : 1;
  wake.on = false;
  if (rig.afloat < 0.15 || fast < 1.2) return void ['bow', 'boe', 'mid'].forEach(lift);
  const flat = 1 / (hypot(m[8], m[10]) || 1),
    ax = m[8] * flat,
    az = m[10] * flat,
    on = (x, z) => {
      const p = at(m, x, 0, z);
      return [p[0], (solid.wet(p[0], p[2]) ?? p[1]) + 0.03, p[2]];
    },
    much = cl((fast - 1) / 7);
  wake.on = true;
  wake.v.set(m[12], m[14], rig.body.heading, fast);
  // the churned water behind the stern; the two arms from the bow are waves of the river itself where it is Bangkok's (js/shade/water.js)
  const c = on(-L * 0.52, 0);
  lay('mid', c[0], c[1], c[2], ax, az, W * 0.42, 0.3 + 0.7 * much * min(1, abs(rig.gas) + 0.4), 2, 0, 0.26, 0.8);
  if (home()) ARMS.forEach(([key]) => lift(key));
  else
    for (const [key, side] of ARMS) {
      const p = on(-L * 0.1, side * W * 0.5);
      lay(key, p[0], p[1], p[2], ax * side, az * side, 0.2, 0.8 * much, 2, min(3.4, fast * 0.3), 0.3, 0.8);
    }
  // sheets of spray to both sides where the hull meets the water: mist, and drops flying out of it
  const first = 0.05 - 0.25 * (rig.plane || 0);
  for (let k = due('bow', few * much * (8 + fast * 4), dt); k-- > 0;) {
    const side = random() < 0.5 ? -1 : 1,
      drop = random() < 0.4,
      out = side * (1.2 + random() * fast * 0.2),
      up = 0.5 + random() * fast * (drop ? 0.17 : 0.1),
      p = on(L * (first + 0.22 * random()), side * W * 0.45);
    puff(p[0], p[1], p[2], v[0] * 0.72 + ax * out, up, v[2] * 0.72 + az * out, 0.5 + random() * 0.5, drop ? 0.06 : 0.35, drop ? 0.05 : 1.7, drop ? 3 : 1, drop ? 0.9 : 0.8, WHITE); // prettier-ignore
  }
  if (abs(rig.gas) > 0.15) {
    // the long shaft swings with the tiller, the screw at its end just under the water: it throws up a plume behind
    const a = S.shaft ? rig.steer * 0.45 : 0,
      x = S.shaft ? -4.7 - 4.2 * cos(a) : -L * 0.54,
      z = S.shaft ? 4.2 * sin(a) : 0,
      g = sqrt(abs(rig.gas)) * (0.45 + 0.55 * much);
    for (let k = due('screw', few * abs(rig.gas) * (S.shaft ? 80 : 50), dt); k-- > 0;) {
      const p = on(x + wide(0.4), z + wide(0.3)),
        drop = random() < 0.45,
        u = (S.shaft ? 2.8 + random() * 3.8 : 1.2 + random() * 1.8) * g * (drop ? 1.15 : 0.85),
        go = 1.5 + random() * 3; // thrown backwards, while the boat runs away from it
      puff(p[0], p[1], p[2], v[0] * 0.45 - m[0] * go + ax * wide(1.6), u, v[2] * 0.45 - m[2] * go + az * wide(1.6), 0.7 + random() * 0.5, drop ? 0.07 : 0.4, drop ? 0.06 : 2.3, drop ? 3 : 1, drop ? 0.9 : 0.9, WHITE); // prettier-ignore
    }
  }
}
// The river draws the waves of eight boats (E.G.uWake): this one takes the place of the furthest, after the traffic has written its own
const wake = { on: false, v: new THREE.Vector4() };
hooks.draw.push(() => {
  const all = E.G.uWake?.value;
  if (!wake.on || !all) return;
  const eye = E.camera.position,
    far = (q) => (q.w ? hypot(q.x - eye.x, q.y - eye.z) : 1e9);
  let worst = all[0];
  for (const q of all) {
    if (q.w && hypot(q.x - wake.v.x, q.y - wake.v.y) < 2) return void q.copy(wake.v); // written before, and nobody has cleared it since
    if (far(q) > far(worst)) worst = q;
  }
  worst.copy(wake.v);
});
export function splash(p, power) {
  for (let k = min(26, 5 + power * 5); k-- > 0;) {
    const a = random() * 6.283,
      u = random() * (1 + power * 0.7);
    puff(p[0] + cos(a) * 0.8, p[1] - 0.2, p[2] + sin(a) * 0.8, cos(a) * u, 1 + random() * (1.4 + power), sin(a) * u, 0.6 + random() * 0.5, 0.3, 1.5, 1, 0.8, WHITE); // prettier-ignore
  }
}
export function glint(p, power) {
  for (let k = min(14, power * 2); k-- > 0;)
    puff(p[0], p[1], p[2], wide(6), random() * 3, wide(6), 0.25 + random() * 0.3, 0.03, 0.02, GLOW, 0.9, [1, 0.6, 0.22]);
}
// two bodies of steel, or one and a wall: a breath of dust, splinters of glass and paint that fly on, from hard knocks a few sparks
export function crash(x, y, z, vx, vz, power) {
  if (power < 2.5) return;
  const much = min(1, power / 14) * (E.Q.near < 2000 ? 0.5 : 1);
  burst(0, x, y, z, vx * 0.35, 0.6, vz * 0.35, 1.6, 3 + ((9 * much) | 0), DUST, 1.1 + much);
  burst(3, x, y + 0.2, z, vx * 0.7, 1.4 + 2.2 * much, vz * 0.7, 3 + 4 * much, 5 + ((22 * much) | 0), WHITE, 0.8);
  if (power > 5) for (let n = 14 * much; n-- > 0;) puff(x, y, z, vx * 0.6 + wide(4), random() * 3, vz * 0.6 + wide(4), 0.25 + random() * 0.35, 0.03, 0.02, GLOW, 1, [1, 0.55, 0.18]); // prettier-ignore
}
/** n puffs of a kind (0 dust, 1 spray, 2 smoke, 3 drops or splinters, 4 sparks) from about x, y, z with the speed vx, vy, vz, each a little off by
 *  `spread`; for what is knocked over beside the road (js/th/roadside/loose.js) */
export function burst(kind, x, y, z, vx, vy, vz, spread, n, colour, size = 1) {
  const drop = kind > 2.5;
  for (; n-- > 0;)
    puff(x + wide(0.5 * size), y + random() * 0.4 * size, z + wide(0.5 * size), vx + wide(spread), vy + random() * spread * 0.5, vz + wide(spread), (drop ? 0.45 : 0.8) + random() * 0.6, (drop ? 0.045 : 0.35) * size, (drop ? 0.03 : 1.5) * size, kind, drop ? 0.95 : 0.42, colour); // prettier-ignore
}
export function stop() {
  own.on = wake.on = false;
  strips.clear();
}
export function shift(dx, dz) {
  if (!puffs) return;
  const P = puffs.b.array,
    Q = tracks.geometry.attributes.position;
  for (let i = 0; i < P.length; i += 16) ((P[i] += dx), (P[i + 2] += dz));
  for (let i = 0; i < Q.array.length; i += 3) ((Q.array[i] += dx), (Q.array[i + 2] += dz));
  puffs.b.needsUpdate = Q.needsUpdate = true;
  strips.clear();
}
export function init() {
  initPuffs();
  initTracks();
  initLamp();
}
