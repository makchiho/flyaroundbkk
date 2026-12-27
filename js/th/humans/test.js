// The people alone in the game's own light, for pictures: await show({ who: 'man', clip: 'walk', t: .4, yaw: 35, light: 'side', size: 2, up: .9 })
import * as E from '../../engine.js';
import * as THREE from 'three';
import * as H from './index.js';
import { COMMON, human, STYLED } from './shade.js';
import { looks, light, tones, DRESS_GLSL, UNPACK_GLSL } from './looks.js';
import { bake, row, pace, Crowd, CROWD_GLSL, SPOT_VERT, SPOT_FRAG, STRIDE, FADE_GLSL } from './crowd.js';
import { KEY } from '../../play/hero/key.js';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(E.Q, {
  near: 2500,
  load: 1,
  trees: 1,
  shadow: 512,
  tier: 1,
  mirror: false,
  keen: false,
});
await E.init(document.getElementById('c'), true);
const open = new THREE.WebGLRenderTarget(1, 1, {
  depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
});
open.depthTexture.compareFunction = THREE.LessEqualCompare;
E.renderer.setRenderTarget(open);
E.renderer.clear();
E.G.tCover.value = open.depthTexture;
E.resize(innerWidth, innerHeight);
E.scene.clear();
// the people's own shadow: seen from the sun
const map = new THREE.WebGLRenderTarget(2048, 2048, {
  depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType),
});
map.depthTexture.compareFunction = THREE.LessEqualCompare;
map.depthTexture.minFilter = map.depthTexture.magFilter = THREE.LinearFilter;
const OWN = {
    tOwn: { value: map.depthTexture },
    uOwn: { value: new THREE.Matrix4() },
  },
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
    COMMON +
      OWN_GLSL +
      `varying vec3 vP;void main(){float d=length(uCam-vP),a=.5+.5*pulse(vP.x/.6,.01,.99,d*.002)*pulse(vP.z/.6,.01,.99,d*.002),o=own(vP,vec3(0.,1.,0.),.004,.002);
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
/** 'st-blouse!' is st-blouse with bare feet */
async function person(who) {
  if (made.has(who)) return made.get(who);
  const name = who.replace('!', ''),
    bare = who !== name;
  const h = await H.file(name), c = H.corners(h), n = h.parent.length, moves = await H.file((h.common ? 'moves-all-' : 'moves-') + h.sex), A = (a, k, u) => new THREE.BufferAttribute(a, k, u); // prettier-ignore
  const data = new Float32Array(n * 12),
    tBones = new THREE.DataTexture(data, n * 3, 1, THREE.RGBAFormat, THREE.FloatType);
  const M = {
      tBones: { value: tBones },
      uTurn: { value: new THREE.Matrix4() },
    },
    v3 = (a) => ({ value: new THREE.Vector3(...a) }),
    q = {
      h,
      c,
      M,
      data,
      moves,
      group: new THREE.Group(),
      cast: new THREE.Group(),
      P: H.pose(h),
      levels: [],
      pics: [],
    },
    base = new THREE.BufferGeometry();
  base.setAttribute('position', A(c.position, 3));
  base.setAttribute('aN', A(c.normal, 4));
  base.setAttribute('uv', A(c.uv, 2));
  base.setAttribute('aT', A(c.tangent, 4));
  base.setAttribute('aB', A(c.bones, 4));
  base.setAttribute('aS', A(c.shares, 4, true));
  q.base = base;
  const small = name.endsWith('-far') ? '-512' : '';
  if (c.colour) (base.setAttribute('aC', A(c.colour, 3, true)), base.setAttribute('aM', A(h.get('mask'), 3, true)));
  if (h.common) {
    q.mask = picture(name.replace(/-(far|raw)$/, '') + '-m');
    q.dress = { tMask: { value: q.mask }, uTones: { value: tones(h).map((t) => new THREE.Vector3(...t)) } };
    for (const k of ['uHair', 'uSkin', 'uTop', 'uLegs']) q.dress[k] = { value: new THREE.Vector4() };
  }
  h.levels.forEach((L, l) => {
    const both = [new THREE.Group(), new THREE.Group()],
      index = A((bare && H.barefoot(h, l)) || (l ? h.get('index' + l) : c.index), 1);
    for (const [part, start, count] of L) {
      const g = new THREE.BufferGeometry();
      Object.assign(g.attributes, base.attributes);
      g.setIndex(index);
      g.setDrawRange(start, bare ? index.count : count);
      const nm = name.replace(/-far$/, '') + (h.common ? '' : ['-body', '-head', '-hair'][part]);
      q.pics[part] ??= [picture(nm + small), part < 2 ? picture(nm + '-n' + small) : null];
      const U = { ...KEY, ...OWN, ...M, tColour: { value: q.pics[part][0] }, tRelief: { value: q.pics[part][1] },  uSkin: v3(h.look?.skin ?? [1, 1, 1]), uHair: v3(h.look?.hair ?? [1, 1, 1]), uCloth: v3([1, 1, 1]), uSoaked: { value: 0 }, ...(h.common ? q.dress : {}) }; // prettier-ignore
      const m = h.common ? new THREE.Mesh(g, E.mat(VS, COMMON + OWN_GLSL + STYLED + `varying vec3 vP,vE,vN;varying vec4 vT;varying vec2 vUv;varying float vB;void main(){vec3 N=normalize(gl_FrontFacing?vN:-vN);gl_FragColor=vec4(styledLight(vP,vE,N,vT,vUv,own(vP,N,.0022,.004)),1.);}`, U)) : new THREE.Mesh(g, E.mat(VS, COMMON + OWN_GLSL + human(part) + `varying vec3 vP,vE,vN;varying vec4 vT;varying vec2 vUv;varying float vB;
        void main(){vec3 N=normalize(vN);${part === 2 ? 'if(!gl_FrontFacing)N=-N;' : ''}vec4 c=humanLight(vP,vE,N,vT,vUv,vB,own(vP${part === 2 ? '+uSun*.012' : ''},N,.0022,.003));${part === 2 ? 'if(c.a<.04+.92*fract(ign()+.61))discard;' : ''}gl_FragColor=vec4(c.rgb,1.);}`, U)); // prettier-ignore
      m.material.side = part === 2 || h.common ? THREE.DoubleSide : THREE.FrontSide;
      m.frustumCulled = false;
      both[0].add(m);
      const s = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: { ...M, t: { value: q.pics[part][0] } }, vertexShader: `${SKIN} varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*uTurn*vec4((vec4(position,1.)*bones()).xyz,1.);}`, fragmentShader: `uniform sampler2D t;varying vec2 u;void main(){${part === 2 ? 'if(texture2D(t,u).a<.5)discard;' : ''}gl_FragColor=vec4(1.);}` })); // prettier-ignore
      s.frustumCulled = false;
      both[1].add(s);
    }
    q.levels.push(both);
  });
  if (h.pictures) q.small = ['', '-m'].map((k) => picture(name.replace(/-far$/, '') + k + h.pictures[1]));
  while (![q.mask, ...(q.small ?? []), ...q.pics.flat()].every((t) => !t || t.done)) await wait(20);
  made.set(who, q);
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
  if (o.stool)
    for (let i = 0; i < who.length; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, o.stool, 0.34), E.mat('varying vec3 vN; void main() { vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', COMMON + 'varying vec3 vN; void main() { gl_FragColor = vec4(vec3(.5, .06, .05) * (.35 + .65 * max(dot(normalize(vN), uSun), 0.)), 1.); }', {})); // prettier-ignore
      m.name = 'stool' + i;
      E.scene.add(m);
    }
  E.setHour(L.h);
  const s = E.G.uSun.value,
    turn = L.lamp ? 0 : Math.atan2(s.x, s.z) + (L.off * Math.PI) / 180;
  all.forEach((q, i) => {
    const lv = q.levels[o.level ?? 0],
      x = (i - (all.length - 1) / 2) * (o.gap ?? 0.8);
    E.scene.add(lv[0]);
    scene.add(lv[1]);
    const F = Array.isArray(o.face) ? o.face[i] : (o.face ?? {});
    if (H.face(q.h, q.c, F ?? {})) ((q.base.attributes.position.needsUpdate = true), (q.base.attributes.aN.needsUpdate = true));
    const wear = o.look?.some((q) => Array.isArray(q)) ? o.look[i] : o.look;
    if (q.dress)
      ['uHair', 'uSkin', 'uTop', 'uLegs'].forEach((k, e) =>
        wear?.[e] >= 0 ? q.dress[k].value.set(...light(wear[e]), 1) : q.dress[k].value.set(0, 0, 0, 0),
      );
    const P = H.pose(q.h),
      clip = [o.clip ?? 'idle'].flat()[i] ?? [o.clip].flat()[0];
    if (clip !== 'rest') H.sample(q.h, q.moves, clip, o.t ?? 0.5, P);
    H.matrices(q.h, P, undefined, q.data);
    q.M.tBones.value.needsUpdate = true;
    const st = E.scene.getObjectByName('stool' + i);
    if (st)
      (st.rotation.set(0, turn, 0), st.position.set(x, o.stool / 2, -0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn));
    q.M.uTurn.value.makeRotationY(turn).multiply(new THREE.Matrix4().makeTranslation(x, 0, 0));
  });
  const a = turn + ((o.yaw ?? 0) * Math.PI) / 180, b = ((o.pit ?? 2) * Math.PI) / 180, fov = o.fov ?? 28, d = (o.size ?? 2.1) / 2 / Math.tan((fov * Math.PI) / 360), y = o.up ?? 0.92; // prettier-ignore
  eye.position
    .copy(s)
    .multiplyScalar(3)
    .add(new THREE.Vector3(0, 0.95, 0));
  eye.lookAt(0, 0.95, 0);
  eye.updateMatrixWorld();
  OWN.uOwn.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); // prettier-ignore
  if (L.shade) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ side: 2 }));
    c.position
      .copy(s)
      .multiplyScalar(2)
      .add(new THREE.Vector3(0, 0.95, 0));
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
/** many at once, out of the picture of movements: o: { who, n, t, yaw, pit, size, up, light, one (level for all), steps } */
window.many = async (o = {}) => {
  const q = await person(o.who ?? 'man'), L = LIGHTS[o.light ?? 'sun'], h = q.h, N = o.n ?? 400, s = E.G.uSun.value; // prettier-ignore
  if (!q.table) {
    const T = (q.table = bake(
      h,
      q.moves,
      h.common
        ? [
            'walk',
            'stroll',
            'run',
            'stand',
            'stand2',
            'talk',
            'listen',
            'phone',
            'wave',
            'sitdown',
            'standup',
            'left',
            'photo',
            'sit',
            'sit2',
          ]
        : ['walk', 'stroll', 'jog', 'idle', 'idle2', 'talk', 'listen', 'phone', 'wave'],
    ));
    q.tMoves = new THREE.DataTexture(T.data, T.width, T.height, THREE.RGBAFormat, THREE.FloatType);
    q.tMoves.needsUpdate = true;
  }
  E.scene.clear();
  E.scene.add(ground);
  E.setHour(L.h);
  const T = q.table, names = Object.keys(T.clips).slice(0, 9), C = new Crowd(N, h.levels.length), r = (i, k) => (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1, side = Math.ceil(Math.sqrt(N)); // prettier-ignore
  const far = o.far ?? 0;
  C.origin = [far, 0, far];
  for (let i = 0; i < N; i++) {
    const c = names[i % names.length], tall = 0.94 + 0.12 * r(i, 1), t = (o.t ?? 0) + r(i, 2) * 9, a = row(T, c, t * pace(T, c, c === 'jog' || c === 'run' ? 2.6 : c === 'stroll' ? 0.9 : 1.35, tall)); // prettier-ignore
    C.set(i, far + ((i % side) - side / 2 + r(i, 3) * 0.5) * 1.1, 0, far - (Math.floor(i / side) + r(i, 4) * 0.5) * 1.1, (r(i, 5) - 0.5) * (o.spin ?? 2.4), a, row(T, names[(i + 1) % names.length], t), i % 11 ? 0 : 0.5, tall, o.plain ? null : looks(((k) => () => r(i, k++))(7), 0.1)); // prettier-ignore
  }
  if (o.film) {
    // a street: most walk across, every fifth stops on the way and stands, some stand and talk; o.t: seconds since it began
    C.n = 0;
    for (let i = 0; i < N; i++) {
      const t = o.t ?? 0,
        way = i % 2 ? 1 : -1,
        z = -r(i, 4) * (o.deep ?? 9),
        tall = 0.94 + 0.12 * r(i, 1),
        v = 1.15 + 0.4 * r(i, 3),
        x0 = (r(i, 6) - 0.5) * (o.wide ?? 12),
        from = r(i, 2) * 5,
        mine = looks(
          (
            (k) => () =>
              r(i, k++)
          )(7),
          0.1,
        );
      if (i % 6 === 5) {
        const c = ['stand', 'talk', 'phone', 'listen'][(i / 6) & 3];
        C.set(i, far + x0, 0, far + z, (r(i, 5) - 0.5) * 3, row(T, c, from + t), 0, 0, tall, mine);
        continue;
      }
      const when = i % 5 ? 1e9 : 0.8 + r(i, 8),
        u = Math.min(Math.max((t - when) / 0.6, 0), 1),
        w = u * u * (3 - 2 * u),
        gone = t < when ? t : when + 0.6 * (u - u ** 3 + u ** 4 / 2); // the way while it slows down as the walk fades
      C.set(i, far + x0 + way * v * gone, 0, far + z, (way * Math.PI) / 2, row(T, 'walk', from + gone * pace(T, 'walk', v, tall)), row(T, 'stand', from + t), w, tall, mine); // prettier-ignore
    }
  }
  if (o.depths) {
    // the same person at several distances from whoever looks, each level where it belongs
    const from = (o.size ?? 4) / 2 / Math.tan(Math.PI / 9);
    C.n = 0;
    o.depths.forEach((d, i) => C.set(i, far + (i - (o.depths.length - 1) / 2) * (o.wide ?? 0.13) * d, 0, far + from - d, 0.25, row(T, 'stand', 1), 0, 0, 1, looks(() => 0.3))); // prettier-ignore
  }
  if (o.strip) {
    // one person at one moment after the other, from left to right; o.strip: [clip, clip, when it begins to go over, how long that takes, seconds between two]
    const [c, d, when, takes, dt] = o.strip;
    C.n = 0;
    for (let i = 0; i < N; i++) {
      const t = i * dt,
        x = Math.min(Math.max((t - when) / takes, 0), 1);
      C.set(i, far + (i - (N - 1) / 2) * (o.gap ?? 0.8), 0, far, o.spin ?? 1.2, row(T, c, t), row(T, d, Math.max(t - when, 0)), x * x * (3 - 2 * x), 1, looks(() => 0.3)); // prettier-ignore
    }
  }
  const a = ((o.yaw ?? 0) * Math.PI) / 180, b = ((o.pit ?? 8) * Math.PI) / 180, fov = 40, d = (o.size ?? 4) / 2 / Math.tan((fov * Math.PI) / 360), y = o.up ?? 1; // prettier-ignore
  E.camera.fov = fov;
  E.camera.closest = 0.05;
  E.camera.position.set(far + Math.sin(a) * Math.cos(b) * d, y + Math.sin(b) * d, far + Math.cos(a) * Math.cos(b) * d);
  const at = new THREE.Vector3(far, y, far), cam = E.camera.position; // prettier-ignore
  E.camera.lookAt(at);
  E.camera.updateMatrixWorld();
  E.camera.updateProjectionMatrix();
  const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(E.camera.projectionMatrix, E.camera.matrixWorldInverse)); // prettier-ignore
  C.sort([cam.x, cam.y, cam.z], f.planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]), o.steps ?? [6, 20, 400], o.soft); // prettier-ignore
  let triangles = 0, draws = 0; // prettier-ignore
  // shadows: near by the figure itself with the fewest triangles, seen from the sun; further off a round patch
  const near = o.near ?? 15, dark = new THREE.Scene(); // prettier-ignore
  C.shadows([cam.x, cam.y, cam.z], f.planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]), near, o.spots ?? 60); // prettier-ignore
  const crowded = (g, list, n) => {
    const b = new THREE.InstancedInterleavedBuffer(list.data, STRIDE);
    ['iA', 'iB', 'iC'].slice(0, n).forEach((k, e) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, e * 4)));
    g.instanceCount = list.n;
    return g;
  };
  const R = near + 3, mid = new THREE.Vector3(cam.x, 0, cam.z), sun = new THREE.OrthographicCamera(-R, R, R, -R, 1, 120); // prettier-ignore
  sun.position.copy(s).multiplyScalar(60).add(mid);
  sun.lookAt(mid);
  sun.updateMatrixWorld();
  OWN.uOwn.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse); // prettier-ignore
  if (!o.bare) {
    if (C.cast.n) {
      const l = h.levels.length - 1,
        g = new THREE.InstancedBufferGeometry();
      Object.assign(g.attributes, q.base.attributes);
      g.setIndex(new THREE.BufferAttribute(h.get('index' + l), 1));
      g.setDrawRange(h.levels[l][0][1], h.levels[l][0][2]);
      const m = new THREE.Mesh(crowded(g, C.cast, 3), E.mat(`attribute vec4 aN; ${CROWD_GLSL(2)} void main() { gl_Position = projectionMatrix * viewMatrix * vec4(folk(position, aN.xyz).p + uAway, 1.); }`, 'void main() { gl_FragColor = vec4(1.); }', { tMoves: { value: q.tMoves }, uAway: { value: new THREE.Vector3(...C.origin) } })); // prettier-ignore
      m.frustumCulled = false;
      m.material.side = THREE.DoubleSide;
      dark.add(m);
      draws++;
    }
    if (C.spots.n) {
      const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)),
        m = new THREE.Mesh(crowded(g, C.spots, 2), E.mat(SPOT_VERT, SPOT_FRAG, { uAway: { value: new THREE.Vector3(far - cam.x, -cam.y, far - cam.z) }, uReach: { value: new THREE.Vector2(near, o.spots ?? 60) }, uDark: { value: 0.6 } })); // prettier-ignore
      Object.assign(m.material, { transparent: true, depthWrite: false });
      m.frustumCulled = false;
      E.scene.add(m);
      draws++;
    }
  }
  E.renderer.setRenderTarget(map);
  E.renderer.clear();
  E.renderer.render(dark, sun);
  E.renderer.setRenderTarget(null);
  C.levels.forEach((lv, l) => {
    if (!lv.n) return;
    const both = new THREE.InstancedInterleavedBuffer(lv.data, STRIDE);
    for (const [part, start, count] of h.levels[l]) {
      const g = new THREE.InstancedBufferGeometry();
      Object.assign(g.attributes, q.base.attributes);
      ['iA', 'iB', 'iC'].forEach((k, e) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(both, 4, e * 4)));
      g.setAttribute('iD', new THREE.InterleavedBufferAttribute(both, 1, 12));
      g.setIndex(new THREE.BufferAttribute(l ? h.get('index' + l) : q.c.index, 1));
      g.setDrawRange(start, count);
      g.instanceCount = lv.n;
      const U = { ...q.dress, tMoves: { value: q.tMoves }, uAway: { value: new THREE.Vector3(far - cam.x, -cam.y, far - cam.z) }, tColour: { value: q.pics[part][0] } }; // prettier-ignore
      if (l === 1 && q.small) ((U.tColour = { value: q.small[0] }), (U.tMask = { value: q.small[1] }));
      const m = new THREE.Mesh(g, E.mat(`attribute vec4 aN; ${q.c.colour ? 'attribute vec3 aC, aM;' : ''} varying vec3 vK, vM; varying vec4 vH, vS, vT, vL; ${UNPACK_GLSL} varying vec3 vE, vN; varying vec2 vUv; varying float vC, vD; attribute float iD; ${CROWD_GLSL(l > 1 ? 2 : 4)}
        void main() { Folk f = folk(position, aN.xyz); vE = fromCamera(f); vN = f.n; vUv = uv; vC = iC.x; vD = iD; vH = unpacked(iC.x); vS = unpacked(iC.y); vT = unpacked(iC.z); vL = unpacked(iC.w); vM = ${q.c.colour ? 'aM' : 'vec3(0.)'}; vK = ${q.c.colour ? 'aC' : 'vec3(1.)'}; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vE, 1.); }`,
        COMMON + `uniform sampler2D tColour; varying vec3 vK, vM, vE, vN; varying vec4 vH, vS, vT, vL; ${h.common ? DRESS_GLSL + 'uniform sampler2D tMask;' : ''} varying vec2 vUv; varying float vC, vD; ${FADE_GLSL}
        void main() { if (away(vD)) discard; vec4 S = ${h.common && l > 1 && q.c.colour ? 'vec4(vK, 1.)' : 'texture2D(tColour, vUv)'}; ${part === 2 ? 'if (S.a < .5) discard;' : ''} vec3 N = normalize(${h.common && l ? 'vN' : 'gl_FrontFacing ? vN : -vN'}), c = S.rgb * S.rgb; ${h.common ? `c = dressed(c, ${l > 1 && q.c.colour ? 'vM' : 'texture2D(tMask, vUv).rgb'}, vH, vS, vT, vL);` : ''} ${part || h.common ? '' : 'c *= mix(vec3(1.), .5 + 1.2 * fract(vC * vec3(1., 7., 13.)), step(dot(c, vec3(.33)), .2) * .8);'}
        ${o.one === 'levels' ? `c = vec3(${['.8,.1,.1', '.1,.6,.1', '.1,.2,.8'][l]});` : ''}
        gl_FragColor = vec4(lit(c, N, uCam + vE, .8, 0., .02, 1.) + c * uSunCol * max(dot(N, uSun), 0.), 1.); }`, U)); // prettier-ignore
      m.material.side = part === 2 || h.common ? THREE.DoubleSide : THREE.FrontSide;
      m.frustumCulled = false;
      E.scene.add(m);
      triangles += (count / 3) * lv.n;
      draws++;
    }
  });
  E.forget();
  for (let i = 0; i < (o.frames ?? 4); i++) {
    E.G.uHere.value.x = 0;
    E.G.uCloud.value.w = 0;
    E.frame(i ? 0.001 : 0.016, at, d);
    await wait(0);
  }
  return { levels: C.levels.map((l) => l.n), shadows: [C.cast.n, C.spots.n], triangles, draws };
};
Object.assign(window, { E, H, THREE });
document.title = 'ready';
