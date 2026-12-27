// The other players beyond those built in full, each in their own clothes: the coarser file of the very figure they are (js/th/humans/), many in
// one draw. Files, tables and programs come only when somebody of that figure is about; until then the caller draws a passer-by.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { later, given } from '../../hooks.js';
import * as H from '../../th/humans/index.js';
import { COMMON } from '../../th/humans/shade.js';
import { light, tones, DRESS_GLSL } from '../../th/humans/looks.js';
import { bake, row, pace, Crowd, CROWD_GLSL, FADE_GLSL, SPOT_VERT, SPOT_FRAG, STRIDE } from '../../th/humans/crowd.js';
import { KEY, KEY_GLSL } from '../hero/key.js';
import { LAMPS } from '../hero/shade.js';
import { FIGURES } from '../hero/figures.js';
const MOST = 64, // of one figure; whoever is too many is a passer-by
  ALL = 400, // metres up to which people are drawn
  SPOTS = 60, // and their soft shade on the ground
  CLIPS = ['stand', 'stroll', 'walk', 'run', 'sprint', 'sit', 'wave', 'phone', 'photo'];
/** which movement: act: the gesture; what this figure has no recording of is the nearest it has */
const ACT = { wave: 'wave', cheer: 'wave', point: 'wave', phone: 'phone', photo: 'photo' };
export const clipOf = (speed, act, sits) =>
  sits || act === 'sitfloor'
    ? 'sit'
    : speed > 4.6
      ? 'sprint'
      : speed > 2.2
        ? 'run'
        : speed > 1.1
          ? 'walk'
          : speed > 0.25
            ? 'stroll'
            : (ACT[act] ?? 'stand');
const DOWN = 0.42; // whoever sits on the ground: this much lower than on a chair, with the shins out of sight

const uAway = { value: new THREE.Vector3() }, // the middle the places are told from, in the scene
  people = new Map(); // figure -> { crowd, table, levels } once it is ready, else { }, or null: there is no such file
const VS = (l) => `
attribute vec4 aN; ${l > 1 ? 'attribute vec3 aC, aM; varying vec3 vK, vM;' : ''} attribute float iD;
varying vec3 vP, vN; varying vec2 vUv; varying float vD;
${CROWD_GLSL(l > 1 ? 2 : 4)}
void main() {
  Folk f = folk(position, aN.xyz);
  vP = fromCamera(f); vN = f.n; vUv = uv; vD = iD;
  ${l > 1 ? 'vK = aC; vM = aM;' : ''}
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
// the light of the body in full (styledLight() in js/th/humans/shade.js) without its relief, so that nothing changes when the one takes over
const FS = (l) => `
${COMMON} ${LAMPS} ${KEY_GLSL} ${DRESS_GLSL} ${FADE_GLSL}
uniform sampler2D tColour, tMask; uniform vec4 uHair, uSkin;
varying vec3 vP, vN; varying vec2 vUv; varying float vD; ${l > 1 ? 'varying vec3 vK, vM;' : ''}
void main() {
  if (away(vD)) discard;
  vec3 s = ${l > 1 ? 'vK' : 'texture2D(tColour, vUv).rgb'}, V = normalize(uCam - vP), N = normalize(${l ? 'vN' : 'gl_FrontFacing ? vN : -vN'});
  vec3 alb = dressed(s * s * (s * .305306 + .682171) + s * .012523, ${l > 1 ? 'vM' : 'texture2D(tMask, vUv).rgb'}, uHair, uSkin, vec4(0.), vec4(0.));
  float sh = uSunCol.r + uSunCol.b > 1e-4 ? shadow(vP, N) * cloudSh(vP.xz) : 0.;
  gVis = 0.; gWet = 0.; gLoc = .16; gGlow = .25;
  vec3 c = lit(alb, N, vP, .85, 0., .02, 1.) + lamplight(alb, N, V, vP, .85, .028, 1., .3, .6), wrap = vec3(.22, .13, .10);
  c += alb * uSunCol * clamp((dot(N, uSun) + wrap) / (1. + wrap), 0., 1.) * sh + key(alb, N, V);
  gl_FragColor = vec4(c, .98); // they move by themselves: the antialiasing forgets them quickly
}`;
const picture = (name) => {
  const t = new THREE.TextureLoader().load(H.HERE + name + '.webp');
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const rows = (list) => {
  const b = new THREE.InstancedInterleavedBuffer(list, STRIDE);
  b.setUsage(THREE.DynamicDrawUsage);
  return (g) => {
    ['iA', 'iB', 'iC'].forEach((k, e) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, e * 4)));
    g.setAttribute('iD', new THREE.InterleavedBufferAttribute(b, 1, 12));
    g.instanceCount = 0;
    return b;
  };
};
const mesh = (g, m, name) => {
  const o = new THREE.Mesh(g, m);
  o.name = name;
  o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
  E.scene.add(o);
  return o;
};
// one movement in each job, and the numbers of all of them behind one another
const table = (h, moves) =>
  new Promise((done, fail) => {
    const parts = [];
    for (const c of CLIPS)
      later(() => {
        try {
          parts.push(bake(h, moves, [c]));
          if (parts.length < CLIPS.length) return;
          const T = { width: parts[0].width, height: 0, clips: {} },
            data = new Float32Array(parts.reduce((s, p) => s + p.data.length, 0));
          for (const p of parts) {
            for (const [k, q] of Object.entries(p.clips)) T.clips[k] = [q[0] + T.height, ...q.slice(1)];
            data.set(p.data, T.height * T.width * 4);
            T.height += p.height;
          }
          const t = new THREE.DataTexture(data, T.width, T.height, THREE.RGBAFormat, THREE.FloatType);
          t.needsUpdate = true;
          given(t);
          done([T, t]);
        } catch (e) {
          fail(e);
        }
      });
  });
async function get(name) {
  const F = FIGURES[name],
    [h, moves] = await Promise.all([H.file(F.file + '-far'), H.file('moves-all-' + (F.fem ? 'f' : 'm'))]),
    [T, tMoves] = await table(h, moves),
    c = H.corners(h),
    crowd = new Crowd(MOST),
    base = new THREE.BufferGeometry(),
    put = (k, a, n, u) => base.setAttribute(k, new THREE.BufferAttribute(a, n, u));
  put('position', c.position, 3);
  put('aN', c.normal, 4);
  put('uv', c.uv, 2);
  put('aB', c.bones, 4);
  put('aS', c.shares, 4, true);
  put('aC', c.colour, 3, true);
  put('aM', h.get('mask'), 3, true);
  const four = (q) => ({ value: new THREE.Vector4(...light(q), 1) }),
    same = { ...KEY, tMoves: { value: tMoves }, uAway, uHair: four(F.hair), uSkin: four(F.skin), uTones: { value: tones(h).map((t) => new THREE.Vector3(...t)) } }; // prettier-ignore
  const levels = h.levels.map(([[, start, count]], l) => {
    const g = new THREE.InstancedBufferGeometry(),
      end = ['-512', '-256'][l],
      own = end ? { tColour: { value: picture(F.file + end) }, tMask: { value: picture(F.file + (l ? '-m-256' : '-m')) } } : {};
    Object.assign(g.attributes, base.attributes);
    if (l < 2) (delete g.attributes.aC, delete g.attributes.aM);
    g.setIndex(new THREE.BufferAttribute(l ? h.get('index' + l) : c.index, 1));
    g.setDrawRange(start, count);
    const b = rows(crowd.levels[l].data)(g),
      m = mesh(g, E.mat(VS(l), FS(l), { ...same, ...own }), 'players afar ' + l);
    m.material.side = THREE.DoubleSide;
    return { m, b };
  });
  return { crowd, T, levels };
}
/** the figure is wanted soon */
export function call(name) {
  if (people.has(name)) return;
  people.set(name, {});
  get(name).then(
    (p) => people.set(name, p),
    (e) => (people.set(name, null), console.warn('online', name, e.message)),
  );
}

let spots = null;
/** before the others are gone through */
export function begin() {
  for (const p of people.values()) if (p?.crowd) p.crowd.n = 0;
  if (spots) spots.n = 0;
}
/** one of them: name of the figure, v: what is kept for that person, x, y, z: the soles, yaw as the game has it; false: a passer-by has to do */
export function show(name, v, x, y, z, yaw, dt, speed, act, sits) {
  call(name);
  const p = people.get(name);
  if (!p?.crowd || p.crowd.n >= MOST || v.d > ALL) return false;
  const { T, crowd } = p,
    clip = clipOf(speed, act, sits),
    a = (v.afar ??= { clip, was: clip, w: 1, t: v.seed ?? 0, t0: 0 });
  if (a.clip !== clip) Object.assign(a, { was: a.clip, t0: a.t, clip, w: 0, t: ACT[act] === clip ? 0 : a.t });
  a.w = Math.min(1, a.w + dt / 0.3);
  a.t += dt * pace(T, clip, speed);
  a.t0 += dt * pace(T, a.was, speed);
  const e = E.camera.position,
    o = crowd.origin;
  if (!crowd.n) ((o[0] = e.x), (o[1] = e.y), (o[2] = e.z), uAway.value.copy(e));
  if (act === 'sitfloor' && !sits) y -= DOWN;
  const w = 1 - a.w;
  crowd.set(crowd.n, x, y, z, Math.PI - yaw, row(T, clip, a.t), w ? row(T, a.was, a.t0) : 0, w * w * (3 - 2 * w));
  if (!sits && v.d < SPOTS) spot(x, act === 'sitfloor' ? y + DOWN : y, z);
  return true;
}
function spot(x, y, z) {
  if (!spots) {
    const list = new Float32Array(MOST * STRIDE),
      g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)),
      b = rows(list)(g),
      m = mesh(g, E.mat(SPOT_VERT, SPOT_FRAG, { uAway: { value: new THREE.Vector3() }, uReach: { value: new THREE.Vector2(0, SPOTS) }, uDark: { value: 0.5 } }), 'players afar shade'); // prettier-ignore
    Object.assign(m.material, { transparent: true, depthWrite: false });
    spots = { n: 0, list, b, m };
  }
  if (spots.n >= MOST) return;
  const e = E.camera.position;
  spots.list.set([x - e.x, y - e.y, z - e.z, 0, 0, 0, 0, 1], spots.n++ * STRIDE);
}
const send = ({ m, b }, n) => {
  m.visible = n > 0;
  m.geometry.instanceCount = n;
  if (!n) return;
  b.clearUpdateRanges();
  b.addUpdateRange(0, n * STRIDE);
  b.needsUpdate = true;
};
/** after them. steps: metres up to which each of the three levels is drawn. -> how many */
export function end(steps) {
  if (![...people.values()].some((p) => p?.crowd)) return 0;
  const e = E.camera.position;
  let n = 0;
  for (const p of people.values()) {
    if (!p?.crowd) continue;
    n += p.crowd.n;
    p.crowd.sort([e.x, e.y, e.z], null, steps);
    p.crowd.levels.forEach((l, i) => send(p.levels[i], l.n));
  }
  if (spots) send(spots, spots.n);
  return n;
}
export const STEPS = { fine: [12, 40, ALL], plain: [7, 25, ALL] };
