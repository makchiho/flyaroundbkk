// The lost things in the picture: one at a time, made when a scene first asks for it, out of the clay in models.js with the materials of the
// kit for places. A scene shows it on whatever counter or table is under the hands, or held up between two people.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { toScene } from '../../land/frame.js';
import { Shape } from '../../th/kit/mesh.js';
import { Sheet } from '../../th/kit/signs.js';
import { materials, CHUNKS } from '../../th/kit/shade.js';
import { Lettering } from '../../th/kit/lettering.js';
import { geometry } from '../../th/kit/place.js';
import { SORTS, sorted } from '../../th/kit/apart.js';
import { MODELS, tag } from './models.js';
import { LOADS } from './loads.js';
import I from './items.js';
const RAD = Math.PI / 180,
  // glass over it: what it mirrors, more at the rim. It writes depth, or the sky would wipe it away
  VS = `varying vec3 vN,vV;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=q.xyz;gl_Position=projectionMatrix*q;}`,
  FS = `precision highp float;varying vec3 vN,vV;uniform float uEx,uDay;void main(){vec3 n=normalize(vN),v=normalize(-vV);if(dot(n,v)<0.)n=-n;
 float f=pow(1.-max(dot(n,v),0.),3.),s=smoothstep(.965,.99,dot(reflect(-v,n),normalize(vec3(-.45,.75,.5)))),w=smoothstep(.0,.9,reflect(-v,n).y);
 vec3 c=mix(vec3(.10,.16,.15),vec3(.75,.88,.95),w)*mix(.25,1.,uDay)+s*vec3(1.,.95,.85);gl_FragColor=vec4(c/max(uEx,1e-3),clamp(.07+.6*f+s*.8,0.,.95));}`;
let look = null,
  letters,
  sheet,
  told = 0,
  glassy;
// Whoever shows it holds a lamp to it after dark: the kit takes its lamps from a map of the place, and these things belong to no place.
// One soft light from in front, above and to the left
let pool;
function lampOf() {
  if (pool) return pool;
  const a = new Uint16Array(4 * 4 * 4),
    h = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) a.set([1.0, 0.72, 0.44, 0].map((v, k) => h(k < 3 ? v * (0.48 - 0.07 * i + 0.09 * j) : 3)), (j * 4 + i) * 4); // prettier-ignore
  pool = new THREE.DataTexture(a, 4, 4, THREE.RGBAFormat, THREE.HalfFloatType);
  pool.magFilter = pool.minFilter = THREE.LinearFilter;
  pool.needsUpdate = true;
  look.u.uPool.value.set(-20, -20, 1 / 40, 1 / 40);
  return pool;
}
const made = new Map(); // name -> { group, m }
const board = (...a) => sheet.board(...a);
// Phones and Windows have a shader for each sort of material (apart.js): what shines, glows or hangs would be dull clay under that for stone
function bodyOf(A, box, own) {
  const cut = sorted(A.index, 0, A.index.length, A.aC[0]),
    q = geometry(A, box),
    mat = (s) => look.mat(false, true, own, 'thing', s);
  if (SORTS.length < 2) return new THREE.Mesh(q, mat(0));
  let from = 0;
  const all = [];
  for (const s of SORTS) {
    if (!cut[s]) continue;
    q.addGroup(from, cut[s], all.length);
    all.push(mat(s));
    from += cut[s];
  }
  for (const c of q.groups) c.all = c.count;
  return new THREE.Mesh(q, all);
}
/** only so much of it, 0..1: of each sort alike */
function part(m, share) {
  const q = m.geometry,
    some = (n) => 3 * Math.round((n / 3) * share);
  m.all ??= q.index.count;
  if (q.groups.length) for (const c of q.groups) c.count = some(c.all);
  else q.setDrawRange(0, some(m.all));
}
function make(id, plain) {
  const m = MODELS[id] ?? { r: 26, mid: 5, draw: (g) => (g.size(10), LOADS[id](g)) };
  if (!look) {
    look = materials();
    look.u.uEyeL.value.set(0, 5, 10);
    sheet = new Sheet();
    letters = new Lettering();
    glassy = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: { uEx: { value: 1 }, uDay: { value: 1 } } }); // prettier-ignore
  }
  // drawn as fine as it goes, but its corners carry no level: to the kit it is a far model that nothing nearer takes over (uShow 0)
  const g = new Shape(2);
  g.push();
  m.draw(g, board);
  while (g.st.length) g.pop();
  if (m.item && !plain) {
    const no = Object.keys(I).indexOf(m.item) + 1;
    g.push()
      .move(m.r * 0.42, 0, m.r * 0.62)
      .size(0.55 + m.r * 0.38);
    tag(g, board, no, I[m.item][1][0]);
    g.pop();
  }
  const group = new THREE.Group(),
    own = { uShow: { value: new Float32Array(CHUNKS) }, tPool: { value: lampOf() } },
    body = bodyOf(g.arrays(), g.bounds(), own);
  body.frustumCulled = false;
  group.add(body);
  for (const [kind, at, a, tilt = 0, up = 0, turn = 0] of m.glass ?? []) {
    const q =
      kind === 'disc'
        ? new THREE.SphereGeometry(a * 3, 32, 6, 0, Math.PI * 2, 0, Math.asin(1 / 3)).rotateX(Math.PI / 2).translate(0, 0, up - a * 2.83 + 0.02) // prettier-ignore
        : new THREE.LatheGeometry(a.map((p) => new THREE.Vector2(...p)), 48).rotateZ(-Math.PI / 2).rotateY(tilt * RAD); // prettier-ignore
    if (kind === 'disc') q.rotateX(tilt * RAD).rotateY(turn * RAD);
    const s = new THREE.Mesh(q.translate(...at), glassy);
    s.renderOrder = 3;
    s.frustumCulled = false;
    group.add(s);
  }
  group.scale.setScalar(0.1);
  group.visible = false;
  group.name = 'lost thing';
  E.scene.add(group);
  const fresh = [...sheet.list.values()].slice(told);
  told = sheet.list.size;
  letters.paint(fresh, (t) => (look.u.tSign.value = t));
  return { group, m };
}
export const knows = (id) => id in MODELS;
/** metres: how far it reaches, and how high its middle is */
export const size = (id) => ({ r: MODELS[id].r / 10, mid: MODELS[id].mid / 10 });
let on = null;
/** shows one of them at E, N, y (what it stands on), turned to yaw; null: puts it away */
export function show(id, at) {
  const o = id && MODELS[id] ? (made.get(id) ?? made.set(id, make(id)).get(id)) : null;
  if (on && on !== o) on.group.visible = false;
  on = o;
  if (!o) return;
  const [x, z] = toScene(at.E, at.N);
  o.group.position.set(x, at.y, z);
  o.group.rotation.y = Math.PI - at.yaw;
  o.group.visible = true;
  glassy.uniforms.uEx.value = E.exposure;
  glassy.uniforms.uDay.value = Math.min(1, Math.max(0.12, E.sky.uSun.value.y * 4 + 0.4));
}
/** worn, or blown about: a second one of the thing, held at x, y, z of the scene. turn: [about x, y, z], or R, o: the turn of a bone; hold: the
 *  point of it that comes there, twist: degrees it is drawn askew. null: gone */
const worn = new Map(),
  T4 = new THREE.Matrix4(),
  T5 = new THREE.Matrix4(),
  V = new THREE.Vector3();
export function wear(id, p, soon) {
  let g = worn.get(id);
  if (soon && !g) worn.set(id, (g = make(id, true).group));
  if (!p) return void (g && (g.visible = false));
  if (!g) worn.set(id, (g = make(id, true).group));
  if (p.R) {
    // the bone looks along its x: the thing along its z
    const { R, o } = p;
    T4.set(-R[o + 2], R[o + 1], R[o], 0, -R[o + 5], R[o + 4], R[o + 3], 0, -R[o + 8], R[o + 7], R[o + 6], 0, 0, 0, 0, 1);
    g.quaternion.setFromRotationMatrix(T4.multiply(T5.makeRotationY(-(p.twist ?? 0) * RAD)));
  } else g.rotation.set(...p.turn, 'YXZ');
  g.scale.setScalar(0.1 * p.size);
  // painted before our eyes: only so much of it is there yet
  if (p.share !== undefined) {
    part(g.children[0], p.share);
  }
  g.position.set(p.x, p.y, p.z);
  // hold is given in metres as it stands straight, before the twist is taken out
  if (p.hold) g.position.sub(V.set(...p.hold).multiplyScalar(p.size).applyAxisAngle(UP, (p.twist ?? 0) * RAD).applyQuaternion(g.quaternion)); // prettier-ignore
  g.visible = true;
  if (id !== on?.id) {
    glassy.uniforms.uEx.value = E.exposure;
    glassy.uniforms.uDay.value = Math.min(1, Math.max(0.12, E.sky.uSun.value.y * 4 + 0.4));
  }
}
const UP = new THREE.Vector3(0, 1, 0);
// red stools for whoever sits down: the same clay without its tag
const rest = [];
export function stools(L) {
  for (let i = 0; i < Math.max(L.length, rest.length); i++) {
    if (!L[i]) {
      rest[i].visible = false;
      continue;
    }
    if (!rest[i]) {
      rest[i] = rest[0]?.clone() ?? make('stool', true).group;
      E.scene.add(rest[i]);
    }
    const [x, z] = toScene(L[i].E, L[i].N);
    rest[i].position.set(x, L[i].y, z);
    rest[i].rotation.y = Math.PI - L[i].yaw;
    rest[i].visible = true;
  }
}
/** What is carried lies in the back of the pickup that is being driven (matrix: where that is, read when it is drawn, or it would trail a
 *  picture behind). harm 0..1: how much has gone overboard. null: nothing */
const loaded = new Map();
let aboard = null;
export const loads = (id) => id in LOADS;
export function load(id, matrix, harm = 0) {
  if (aboard && aboard !== id) loaded.get(aboard).visible = false;
  aboard = id;
  if (!id) return;
  let g = loaded.get(id);
  if (!g) {
    loaded.set(id, (g = make(id, true).group));
    g.matrixAutoUpdate = false;
    for (const m of g.children) {
      m.onBeforeRender = () => m.matrixWorld.copy(g.of).scale(TENTH);
    }
  }
  g.of = matrix;
  g.visible = true;
  for (const m of g.children) part(m, 1 - 0.55 * harm);
}
const TENTH = new THREE.Vector3(0.1, 0.1, 0.1);
/** Several of one load, each where its matrix says: they share clay and materials. -> { at: [matrix], show(i, yes), clear() } */
export function several(id, n) {
  const first = make(id, true).group,
    at = Array.from({ length: n }, () => new THREE.Matrix4()),
    all = at.map((m, i) => {
      const g = i ? first.clone() : first;
      g.matrixAutoUpdate = false;
      for (const b of g.children) b.onBeforeRender = () => (b.matrixWorld.copy(m).scale(TENTH), b.modelViewMatrix.multiplyMatrices(E.camera.matrixWorldInverse, b.matrixWorld)); // prettier-ignore
      if (i) E.scene.add(g);
      return g;
    });
  return {
    at,
    show: (i, yes) => (all[i].visible = yes),
    clear() {
      for (const g of all) (E.scene.remove(g), g.children[0].geometry.dispose());
    },
  };
}
/** made before it is wanted, in a quiet moment */
export const ready = (id) => MODELS[id] && !made.has(id) && made.set(id, make(id));
