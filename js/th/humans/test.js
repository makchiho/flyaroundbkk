// The people alone in the game's own light, for pictures: await show({ who: 'man', clip: 'walk', t: .4, yaw: 35, light: 'side', size: 2, up: .9 })
import * as E from '../../engine.js';
import * as THREE from 'three';
import * as H from './index.js';
import { COMMON, human } from './shade.js';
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
// the people's own shadow: seen from the sun
const map = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType) });
map.depthTexture.compareFunction = THREE.LessEqualCompare;
map.depthTexture.minFilter = map.depthTexture.magFilter = THREE.LinearFilter;
const OWN = { tOwn: { value: map.depthTexture }, uOwn: { value: new THREE.Matrix4() } },
  OWN_GLSL = `uniform sampler2DShadow tOwn; uniform mat4 uOwn;
float own(vec3 q, vec3 N, float soft, float off) {
  vec3 u = (uOwn * vec4(q + N * off, 1.)).xyz;
  if (min(u.x, u.y) < .01 || max(u.x, u.y) > .99 || u.z > .995) return 1.;
  float a = ign() * 6.2832, s = 0.;
  for (int i = 0; i < 12; i++) { float f = float(i); vec2 o = vec2(cos(a + f * 2.4), sin(a + f * 2.4)) * sqrt((f + .5) / 12.) * soft; s += textureLod(tOwn, vec3(u.xy + o, u.z - .0006), 0.); }
  return s / 12.;
}`;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
  E.mat(
    'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    COMMON + OWN_GLSL + `varying vec3 vP;void main(){float d=length(uCam-vP),a=.5+.5*pulse(vP.x/.6,.01,.99,d*.002)*pulse(vP.z/.6,.01,.99,d*.002),o=own(vP,vec3(0.,1.,0.),.004,.002);
      vec3 c=vec3(.30,.285,.26)*(.8+.4*textureLod(tNoise,vP.xz*.21,0.).r)*a;c*=mix(.42,1.,o);gl_FragColor=vec4(lit(c,vec3(0.,1.,0.),vP,.85,0.,.03,1.),1.);}`,
    OWN,
  ),
);
E.scene.add(ground);
const picture = (name) => {
  const t = new THREE.TextureLoader().load(H.HERE + name + '.webp?' + Date.now(), () => (t.done = true), undefined, () => (t.done = true)); // prettier-ignore
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const SKIN = `
attribute vec4 aN, aT, aB, aS; uniform highp sampler2D tBones; uniform mat4 uTurn;
mat4 bones() { mat4 m = mat4(0.); for (int i = 0; i < 4; i++) { int k = int(aB[i] + .5) * 3; m += aS[i] * mat4(texelFetch(tBones, ivec2(k, 0), 0), texelFetch(tBones, ivec2(k + 1, 0), 0), texelFetch(tBones, ivec2(k + 2, 0), 0), vec4(0., 0., 0., 1.)); } return m; }`;
const VS = `${SKIN}
varying vec3 vP, vE, vN; varying vec4 vT; varying vec2 vUv; varying float vB; uniform vec3 uCam;
void main() { mat4 m = bones(); vec3 p = (uTurn * vec4((vec4(position, 1.) * m).xyz, 1.)).xyz; vP = p; vE = p - uCam; vN = mat3(uTurn) * (aN.xyz * mat3(m)); vT = vec4(mat3(uTurn) * (aT.xyz * mat3(m)), aT.w); vUv = uv; vB = aN.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const made = new Map();
async function person(name) {
  if (made.has(name)) return made.get(name);
  const h = await H.file(name), c = H.corners(h), n = h.parent.length, moves = await H.file('moves-' + h.sex), A = (a, k, u) => new THREE.BufferAttribute(a, k, u); // prettier-ignore
  const data = new Float32Array(n * 12), tBones = new THREE.DataTexture(data, n * 3, 1, THREE.RGBAFormat, THREE.FloatType);
  const M = { tBones: { value: tBones }, uTurn: { value: new THREE.Matrix4() } },
    v3 = (a) => ({ value: new THREE.Vector3(...a) }),
    q = { h, c, M, data, moves, group: new THREE.Group(), cast: new THREE.Group(), P: H.pose(h), levels: [], pics: [] },
    base = new THREE.BufferGeometry();
  base.setAttribute('position', A(c.position, 3));
  base.setAttribute('aN', A(c.normal, 4));
  base.setAttribute('uv', A(c.uv, 2));
  base.setAttribute('aT', A(c.tangent, 4));
  base.setAttribute('aB', A(c.bones, 4));
  base.setAttribute('aS', A(c.shares, 4, true));
  q.base = base;
  h.levels.forEach((L, l) => {
    const both = [new THREE.Group(), new THREE.Group()],
      index = A(l ? h.get('index' + l) : c.index, 1);
    for (const [part, start, count] of L) {
      const g = new THREE.BufferGeometry();
      Object.assign(g.attributes, base.attributes);
      g.setIndex(index);
      g.setDrawRange(start, count);
      const nm = name + ['-body', '-head', '-hair'][part];
      q.pics[part] ??= [picture(nm), part < 2 ? picture(nm + '-n') : null];
      const U = { ...KEY, ...OWN, ...M, tColour: { value: q.pics[part][0] }, tRelief: { value: q.pics[part][1] }, uSkin: v3(h.look?.skin ?? [1, 1, 1]), uHair: v3(h.look?.hair ?? [1, 1, 1]), uCloth: v3([1, 1, 1]), uSoaked: { value: 0 } }; // prettier-ignore
      const m = new THREE.Mesh(g, E.mat(VS, COMMON + OWN_GLSL + human(part) + `varying vec3 vP,vE,vN;varying vec4 vT;varying vec2 vUv;varying float vB;
        void main(){vec3 N=normalize(vN);${part === 2 ? 'if(!gl_FrontFacing)N=-N;' : ''}vec4 c=humanLight(vP,vE,N,vT,vUv,vB,own(vP${part === 2 ? '+uSun*.012' : ''},N,.0022,.003));${part === 2 ? 'if(c.a<.04+.92*fract(ign()+.61))discard;' : ''}gl_FragColor=vec4(c.rgb,1.);}`, U)); // prettier-ignore
      m.material.side = part === 2 ? THREE.DoubleSide : THREE.FrontSide;
      m.frustumCulled = false;
      both[0].add(m);
      const s = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: { ...M, t: { value: q.pics[part][0] } }, vertexShader: `${SKIN} varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*uTurn*vec4((vec4(position,1.)*bones()).xyz,1.);}`, fragmentShader: `uniform sampler2D t;varying vec2 u;void main(){${part === 2 ? 'if(texture2D(t,u).a<.5)discard;' : ''}gl_FragColor=vec4(1.);}` })); // prettier-ignore
      s.frustumCulled = false;
      both[1].add(s);
    }
    q.levels.push(both);
  });
  while (!q.pics.flat().every((t) => !t || t.done)) await wait(20);
  made.set(name, q);
  return q;
}
const LIGHTS = { sun: { h: 9.2, off: 35 }, side: { h: 16, off: 80 }, back: { h: 16.5, off: 165 }, shade: { h: 12, off: 30, shade: 1 }, lamp: { h: 19.5, off: 0, lamp: 1 } }; // prettier-ignore
const eye = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, 0.1, 6);
/** o: { who (one or several), clip, t, yaw, pit, size (metres in the height of the picture), up, fov, light, face, level, gap, n } */
window.show = async (o = {}) => {
  const who = [o.who ?? 'man'].flat(),
    L = LIGHTS[o.light ?? 'sun'],
    all = await Promise.all(who.map(person)),
    scene = new THREE.Scene();
  E.scene.clear();
  E.scene.add(ground);
  E.setHour(L.h);
  const s = E.G.uSun.value,
    turn = L.lamp ? 0 : Math.atan2(s.x, s.z) + (L.off * Math.PI) / 180;
  all.forEach((q, i) => {
    const lv = q.levels[o.level ?? 0],
      x = (i - (all.length - 1) / 2) * (o.gap ?? 0.8);
    E.scene.add(lv[0]);
    scene.add(lv[1]);
    const F = Array.isArray(o.face) ? o.face[i] : (o.face ?? {});
    if (H.face(q.h, q.c, F ?? {})) (q.base.attributes.position.needsUpdate = true), (q.base.attributes.aN.needsUpdate = true);
    const P = H.pose(q.h),
      clip = [o.clip ?? 'idle'].flat()[i] ?? [o.clip].flat()[0];
    if (clip !== 'rest') H.sample(q.h, q.moves, clip, o.t ?? 0.5, P);
    H.matrices(q.h, P, undefined, q.data);
    q.M.tBones.value.needsUpdate = true;
    q.M.uTurn.value.makeRotationY(turn).multiply(new THREE.Matrix4().makeTranslation(x, 0, 0));
  });
  const a = turn + ((o.yaw ?? 0) * Math.PI) / 180, b = ((o.pit ?? 2) * Math.PI) / 180, fov = o.fov ?? 28, d = (o.size ?? 2.1) / 2 / Math.tan((fov * Math.PI) / 360), y = o.up ?? 0.92; // prettier-ignore
  eye.position.copy(s).multiplyScalar(3).add(new THREE.Vector3(0, 0.95, 0));
  eye.lookAt(0, 0.95, 0);
  eye.updateMatrixWorld();
  OWN.uOwn.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); // prettier-ignore
  if (L.shade) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ side: 2 }));
    c.position.copy(s).multiplyScalar(2).add(new THREE.Vector3(0, 0.95, 0));
    c.lookAt(eye.position);
    scene.add(c);
  }
  E.renderer.setRenderTarget(map);
  E.renderer.clear();
  E.renderer.render(scene, eye);
  E.renderer.setRenderTarget(null);
  E.camera.fov = fov;
  E.camera.closest = 0.05;
  E.camera.position.set(Math.sin(a) * Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
  const at = new THREE.Vector3(0, y, 0);
  E.camera.lookAt(at);
  E.forget();
  for (let i = 0; i < (o.n ?? 6); i++) {
    E.G.uHere.value.x = L.lamp ? 1 : 0;
    E.G.uCloud.value.w = 0;
    E.frame(i ? 0.001 : 0.016, at, d);
    await wait(0);
  }
};
Object.assign(window, { E, H, THREE });
document.title = 'ready';
