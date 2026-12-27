// The heads alone in the game's own light, for pictures: await show({ who: 'man', yaw, light: 'sun', d: .7 }). See README.md
import * as E from '../../engine.js';
import * as THREE from 'three';
import * as H from './index.js';
import { COMMON, HEAD_GLSL, CARD_GLSL } from './shade.js';
import { KEY } from '../../play/hero/key.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, { near: 2500, load: 1, trees: 1, shadow: 512, tier: 1, mirror: false, keen: false });
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.scene.clear();
const flat = 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
E.scene.add(
  new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    E.mat(flat, COMMON + 'varying vec3 vP;void main(){gl_FragColor=vec4(lit(vec3(.27,.255,.235)*(.8+.4*textureLod(tNoise,vP.xz*.21,0.).r),vec3(0.,1.,0.),vP,.85,0.,.03,1.),1.);}'),
  ),
);
const picture = (name, srgb) => {
  const t = new THREE.TextureLoader().load(H.HERE + name + '.webp?' + Date.now(), (q) => (q.ok = true));
  t.flipY = !srgb;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
const VS = `
attribute vec4 aN; attribute vec2 aKind;
varying vec3 vP, vE, vN, vQ, vB, vV; varying vec2 vUv, vK; varying float vO;
uniform vec3 uCam; uniform mat4 uTurn;
void main() {
  vec3 p = (uTurn * vec4(position, 1.)).xyz;
  vP = p; vE = p - uCam; vN = mat3(uTurn) * aN.xyz; vQ = position; vB = aN.xyz; vUv = uv; vK = aKind; vO = aN.w;
  vV = -vE * mat3(uTurn);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const IN = `
varying vec3 vP, vE, vN, vQ, vB, vV; varying vec2 vUv, vK; varying float vO;
uniform sampler2DShadow tOwn; uniform mat4 uOwn;
float own(vec3 q, vec3 N, float soft) {
  vec3 u = (uOwn * vec4(q + N * .0016, 1.)).xyz;
  float a = ign() * 6.2832, s = 0.;
  for (int i = 0; i < 12; i++) { float f = float(i); vec2 o = vec2(cos(a + f * 2.4), sin(a + f * 2.4)) * sqrt((f + .5) / 12.) * soft; s += textureLod(tOwn, vec3(u.xy + o, u.z - .0008), 0.); }
  return s / 12.;
}`;
// the head's own shadow: seen from the sun
const map = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType) });
map.depthTexture.compareFunction = THREE.LessEqualCompare;
map.depthTexture.minFilter = map.depthTexture.magFilter = THREE.LinearFilter;
const OWN = { tOwn: { value: map.depthTexture }, uOwn: { value: new THREE.Matrix4() } },
  TURN = { uTurn: { value: new THREE.Matrix4() } };
const net = await H.file('base');
const made = new Map();
const stage = new THREE.Group();
E.scene.add(stage);
const casts = [];
async function person(name) {
  if (made.has(name)) return made.get(name);
  const h = await H.file(name),
    f = H.figure(net, h),
    g = new THREE.BufferGeometry(),
    A = (a, n) => new THREE.BufferAttribute(a, n);
  g.setAttribute('position', A(f.position, 3));
  g.setAttribute('aN', A(f.normal, 4));
  g.setAttribute('uv', A(f.uv, 2));
  g.setAttribute('aKind', A(f.kind, 2));
  g.setIndex(A(f.index, 1));
  const v4 = (a) => ({ value: new THREE.Vector4(...a) }),
    v3 = (a) => ({ value: new THREE.Vector3(...a) }),
    U = {
      ...KEY, ...OWN, ...TURN,
      tSkin: { value: picture(h.sex === 'f' ? 'skin-f' : 'skin-m', true) }, tBrows: { value: picture('brows') },
      uTone: v3(h.tone), uBall: v4(h.ball), uLidU: v4(h.lid[0]), uLidD: v4(h.lid[1]), uLidX: v4(h.lid[2]),
      uGaze: v4([0, 0, 0, 0]), uShut: v3([0, 0, 0]), uIris: v3(h.eyes ?? [0.085, 0.036, 0.016]), uBeard: { value: h.beard ?? 0 }, uHair: v3([0.016, 0.012, 0.010]),
    }, // prettier-ignore
    q = { f, U, group: new THREE.Group(), geo: [g] };
  const skin = new THREE.Mesh(g, E.mat(VS, COMMON + IN + HEAD_GLSL + `void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float d=length(vE);
    gl_FragColor=vec4(headLight(vP,vE,N,-vE/d,vQ,vB,normalize(vV),vUv,vO,vK,own(vP,N,.006)),1.);}`, U));
  skin.material.side = THREE.DoubleSide;
  q.group.add(skin);
  for (const k in f.cards) {
    const c = f.cards[k], b = new THREE.BufferGeometry(), nn = new Float32Array((c.position.length / 3) * 4).fill(0); // prettier-ignore
    for (let i = 0; i < nn.length; i += 4) (nn[i + 2] = 1), (nn[i + 3] = 1);
    b.setAttribute('position', A(c.position, 3));
    b.setAttribute('aN', A(nn, 4));
    b.setAttribute('uv', A(c.uv, 2));
    b.setIndex(A(c.index, 1));
    const m = new THREE.Mesh(b, E.mat(VS, COMMON + IN + CARD_GLSL + `void main(){float a=cardAlpha(vUv,${k === 'lashes'});if(a<.02+.96*fract(ign()+.37))discard;
      vec3 N=normalize(vN);gl_FragColor=vec4(lit(uHair*1.3,N,vP,.8,0.,.02,.7)+uHair*uSunCol*own(vP,N,.004)*max(dot(N,uSun)*.6+.4,0.),1.);}`, U)); // prettier-ignore
    m.material.side = THREE.DoubleSide;
    m.nocast = true;
    q.group.add(m);
    q.geo.push(b);
  }
  // prettier-ignore
  while (!U.tSkin.value.ok || !U.tBrows.value.ok) await wait(20);
  made.set(name, q);
  return q;
}
const LIGHTS = {
  sun: { h: 9.2, off: 35 }, side: { h: 16, off: 80 }, back: { h: 16.5, off: 165 }, shade: { h: 12, off: 30, shade: 1 }, lamp: { h: 19.5, off: 0, lamp: 1 },
}; // prettier-ignore
const eye = new THREE.OrthographicCamera(-0.24, 0.24, 0.24, -0.24, 0.1, 2),
  dark = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
/** o: { who, yaw, pit, d (metres away), fov, light, face: {...}, gaze: [left, up], up, n } */
window.show = async (o = {}) => {
  const q = await person(o.who ?? 'man'),
    L = LIGHTS[o.light ?? 'sun'];
  stage.clear();
  stage.add(q.group);
  if (H.set(q.f, o.face ?? {})) for (const g of q.geo) g.attributes.position.needsUpdate = true;
  if (q.geo[0].attributes.position.needsUpdate !== false) q.geo[0].attributes.aN.needsUpdate = true;
  const F = q.f.face, G = o.gaze ?? [0, 0]; // prettier-ignore
  q.U.uShut.value.set(F.blinkL ?? 0, F.blinkR ?? 0, F.open ?? 0);
  q.U.uGaze.value.set(G[0], G[1], G[0], G[1]);
  E.setHour(L.h);
  const s = E.G.uSun.value,
    turn = L.lamp ? 0 : Math.atan2(s.x, s.z) + (L.off * Math.PI) / 180, // which way the face looks
    a = turn + ((o.yaw ?? 0) * Math.PI) / 180,
    b = ((o.pit ?? 2) * Math.PI) / 180,
    d = o.d ?? 0.7,
    y = 1.60 + (o.up ?? 0); // prettier-ignore
  TURN.uTurn.value.makeRotationY(turn);
  E.G.uHere.value.x = L.lamp ? 1 : 0;
  E.G.uCloud.value.w = 0;
  eye.position.set(s.x, s.y, s.z).add(new THREE.Vector3(0, 1.55, 0));
  eye.lookAt(0, 1.55, 0);
  eye.updateMatrixWorld();
  eye.updateProjectionMatrix();
  OWN.uOwn.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); // prettier-ignore
  const scene = new THREE.Scene();
  for (const m of q.group.children)
    if (!m.nocast) {
      const c = new THREE.Mesh(m.geometry, dark);
      c.matrixAutoUpdate = false;
      c.matrix.copy(TURN.uTurn.value);
      c.frustumCulled = false;
      scene.add(c);
      m.frustumCulled = false;
    }
  if (L.shade) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.3), dark);
    c.position.copy(s).multiplyScalar(0.7).add(new THREE.Vector3(0, 1.55, 0));
    scene.add(c);
  }
  E.renderer.setRenderTarget(map);
  E.renderer.clear();
  E.renderer.render(scene, eye);
  E.renderer.setRenderTarget(null);
  E.camera.fov = o.fov ?? 28;
  E.camera.closest = 0.05;
  E.camera.position.set(Math.sin(a) * Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
  const at = new THREE.Vector3(0, y, 0);
  E.camera.lookAt(at);
  E.forget();
  for (let i = 0; i < (o.n ?? 7); i++) {
    E.G.uHere.value.x = L.lamp ? 1 : 0;
    E.G.uCloud.value.w = 0;
    E.frame(i ? 0.001 : 0.016, at, d);
    await wait(0);
  }
  return E.renderer.info.render.triangles;
};
Object.assign(window, { E, H, THREE });
document.title = 'ready';
