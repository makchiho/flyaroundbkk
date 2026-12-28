// Renderer: tile streaming, cached sun shadows, sky, river mirror and the post chain.
import { learn, measure, sparing as inStretches } from './stretch.js';
import * as behind from './behind.js';
import * as ME from './engine.js'; // this file as others see it
import { grab, blob, again as retry } from './data.js';
import * as THREE from 'three';
import { CITY } from './city.js';
import { COMMON, BOX_VS, POLY_VS, FACADE, FAR_HOUSE } from './glsl.js';
import { PHONE } from './shade/common.js';
import * as X from './glsl2.js';
import { AIR, exposure, hour, initShafts, initSky, setHour, sky, skyReady, skyStep } from './sky/index.js';
export {
  AIR,
  dateHere,
  exposure,
  followClock,
  following,
  hour,
  lightAt,
  setDay,
  setHour,
  sky,
  skyDirty,
  sunbeam,
} from './sky/index.js'; // the light: js/sky/
import { LM_VS, LM_FS } from './lmshade.js';
import { Build } from './build.js';
import { temples, showTemples } from './temples.js';
import { lookRound } from './sector.js';
import { wind } from './shade/wind.js';
import { atWork, awaited, calm, given, hooks, buildLater, left, runJobs, runPlain, jobs, later, waiting } from './hooks.js';
import { pack } from './coarse.js';
import { scrap } from './row.js';
import { exact } from './play/len.js';
import { fitted } from './texels.js';
import { RIVER, initRiver, updateRiver } from './river.js';
import { initLights, updateLights } from './lights.js';
import { sheetFrom } from './lightmap.js';
import { mirror as RV } from './shade/mirror.js';
import { initShadows, shadows, shadowsDirty } from './shadows.js';
import { land } from './land/index.js';
import { initTrees, stand, thin as thinTrees, fell, growing, updateTrees, mirrorTrees } from './trees.js';
import { O, home, leaving, toCountry } from './land/frame.js';
import { away } from './shade/low.js';
import { BLEND, GRID, OLD, flat, within } from './border.js';
import { HALF, around, begin, country, own, past, wanted } from './country.js';
import { turns } from './turns.js';
import { sparing } from './upload.js';
import { follow as horizon, leave, off as frameOff, KEEP as FARKEEP } from './horizon.js';
import { cut as cuttings } from './shade/cut.js';
import { Boxes } from './boxes.js';
const { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;
export const S = 1250; // cell size
// Where cell 0, 0 begins, metres east and north of the scene's own 0, 0: they move when the scene is measured from another frame
export let GX = CITY.grid.x,
  GY = CITY.grid.y;
const v = (x) => ({ value: x });
export const G = {
  ...cuttings,
  tStreet: cuttings.tCutB, // the light of street lamps in it, for lit()
  uStreet: v(cuttings.uCut.value[1]),
  uCam: v(new V3()),
  uSun: v(new V3(0.4, 0.7, 0.3).normalize()),
  uSunCol: v(new V3(5, 4.6, 4)),
  uSkyCol: v(new V3(0.8, 1, 1.4)),
  uGndCol: v(new V3(0.4, 0.4, 0.35)),
  uNight: v(0),
  uTime: v(0),
  uLitP: v(0.6),
  uShops: v(new V4(0.7, 0.7, 0.7, 0)), // which shops are open: js/shade/opening.js
  uAfar: v(0), // 1 out in the country, over 40 km from the middle of Bangkok
  uFrame: v(0),
  uWet: v(0),
  uRain: v(0),
  uFlash: v(0),
  uStrike: v(new V3(0, 0.2, -1)), // towards the last stroke of lightning
  tCover: v(null), // what hangs overhead near the eye (rain.js)
  uCover: v(new V4(0, 0, 1 / 200, 0)),
  uCoverY: v(0),
  tSky: v(null),
  tNoise: v(null),
  tS0: v(null),
  tS1: v(null),
  tS2: v(null),
  uSM0: v(new M4()),
  uSM1: v(new M4()),
  uSM2: v(new M4()),
  uTx: v(new V3()),
  uBias: v(new V3()),
  uPx3: v(new V3()),
  uCloud: v(new V4(0.6, 0, 0, 0)), // cloud shade: cover threshold, drift east and south (km), strength
  tLoc: v(null), // the light of signs, shops and avenues on their surroundings: four maps on one sheet (js/lightmap.js)
  uLocA: v(Array.from({ length: 4 }, () => new V4(1e6, 0, 1, 1))),
  uLocB: v(Array.from({ length: 4 }, () => new V4())),
  uFine: v(1), // how much of the finest of these maps the haze takes on: less of the lamps of a hand-made place (js/lightmap.js)
  uLoc: v(new V4(1e6, 0, 1, 1)), // the whole sheet, laid over the town so that the map round the eye lies true (sheetFrom)
  uEye: v(new V3()),
  uFace: v(new V3()),
  uWind: wind.uWind, // js/shade/wind.js
  uGust: wind.uGust,
  uStand: v(0), // how far round the eye the country's ground has arrived (js/land/show.js)
  uOld: v(new V4(-1e9, -1e9, 1e9, 1e9)), // Bangkok's own ground in the scene, west, north, east, south, once there is a country round it
  uO: v(new V2()), // where the scene's 0, 0 lies in the country: O of js/land/frame.js
  uCells: v([new V4(0, 0, 1, 0), new V4(0, 0, 1, 0)]), // storms that stand before the sun: x, z, radius, how dark
  uWide: v(0),
  uTalk: v(new V4()), // and in a conversation
  uVeil: v(new V4()), // js/play/index.js: see veiled() in js/shade/common.js
  uGild: v(new V2()), // where the sun stands low, east and south, and how golden the hour: what faces it is warm in the shade as well, what turns away is blue
  uHere: v(new V4(1, 0, 0, 0)), // round the eye: how much of the night is lamplight, height of the ground, of the lowest ground about, heat
  uWake: v(Array.from({ length: 8 }, () => new V4())),
};
const ZERO = v(new V3());
export let renderer, scene, shadowScene, camera;
export const Q = {
  scale: 1, // pixels drawn to each pixel of the page's own measure
  out: 0, // pixels shown to each, if more than are drawn: the antialiasing makes up the rest out of earlier frames (phones)
  shadow: 2048,
  mirror: true,
  taa: true,
  trees: 2300,
  near: 3200,
  mid: 8000,
  load: 9000,
  rise: 2.2, // and so much further for every metre the eye rises,
  most: 9000, // but no more than this
  plan: 3400, // how far off the outlines are kept from which shops, pavements, roofs and crowds are laid out
  jobs: 3,
  photo: 2048,
  wide: 16000, // how far the overview photographs reach
  landing: false, // the same behind the screen of a jump, js/play/hud/panels.js
  blind: false, // something opaque covers the whole picture: nothing is drawn, and that time goes into building
  early: false, // behind the loading screen: only what lies round the eye, the rest follows once the city is on show
  slim: false, // phones: nothing is kept ready that is not in sight
  tier: 2, // lens effects, see mod/lens.js
  keen: false, // stills: nothing left out that takes a few frames to find out
}; // quality; the governor moves these
const NONE = { color: [1, 1, 1], uv: [0, 0], uv1: [0, 0], aK: [0, 0] }; // what a shape has that says nothing about it
const mat = (vs, fs, u = {}, o = {}) =>
  Object.assign(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...G, ...u }, ...o }), {
    defaultAttributeValues: NONE,
  });
export { mat, shadowsDirty, temples };
// Marks a material whose objects move by themselves: opaque alpha of .98 instead of 1 tells the antialiasing (TAA_FS) to
// forget them quickly, so they leave no trail. Works on any fragment shader that ends with main().
export function moving(m) {
  m.fragmentShader = m.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a=.98;}');
  return m;
}
// The same for what travels with the camera, the player's own body and vehicle (alpha .96): the antialiasing and the shutter look for
// it where ride.matrix says it stood in the last picture, so that it stays as sharp as a wall. Set ride.on, and once a frame ride.matrix.
export function riding(m) {
  m.fragmentShader = m.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a=.96;}');
  return m;
}
// Better still for whoever can say where each of their points stood in the last picture (js/th/folk/close.js): alpha 2 and more is a way in
// pixels, on top of what the camera did, packed into the 15 bits of a half float. MARK writes it, js/shade/post.js reads it. Only for
// materials without blending. b, a: the point before and the point now, both through wasVP as clip x, y, w; size: of the picture in pixels.
export const MARK = `
float mark(vec3 b, vec3 a, vec2 size) {
  vec2 r = (b.xy / max(b.z, 1e-3) - a.xy / max(a.z, 1e-3)) * .5 * size;
  ivec2 q = ivec2(floor(sign(r) * sqrt(min(abs(r), 48.) / 48.) * 61. + .5)) + 61;
  return unpackHalf2x16(uint(16384 + q.x * 123 + q.y)).x;
}
`;
export const ride = { on: false, matrix: new M4(), was: new M4(), known: false };
hooks.shift.push((dx, dz) => ((ride.was.elements[12] += dx), (ride.was.elements[14] += dz)));

// ---- tiling noise: three independent fractal channels plus fine grain ----
function noiseTex() {
  const N = 512,
    o = new Uint8Array(N * N * 4),
    out = [];
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N);
    let amp = 1;
    const P = c === 3 ? [64, 128] : [8, 16, 32, 64, 128];
    for (const p of P) {
      let s = c * 977 + p * 31 + 7;
      const rnd = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        },
        g = new Float32Array(p * p).map(rnd),
        k = N / p,
        // the same for every line
        X0 = new Uint16Array(N),
        X1 = new Uint16Array(N),
        SX = new Float64Array(N);
      for (let x = 0; x < N; x++) {
        X0[x] = x / k;
        const fx = x / k - X0[x];
        SX[x] = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        X1[x] = (X0[x] + 1) % p;
      }
      for (let y = 0; y < N; y++) {
        const Y = y / k,
          y0 = Y | 0,
          fy = Y - y0,
          sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10),
          a = (y0 % p) * p,
          b = ((y0 + 1) % p) * p;
        for (let x = 0; x < N; x++) {
          const x0 = X0[x],
            sx = SX[x],
            x1 = X1[x];
          f[y * N + x] +=
            amp * ((g[a + x0] * (1 - sx) + g[a + x1] * sx) * (1 - sy) + (g[b + x0] * (1 - sx) + g[b + x1] * sx) * sy);
        }
      }
      amp *= 0.55;
    }
    let m = 0;
    for (let i = 0; i < f.length; i++) m += f[i];
    m /= f.length;
    let d = 0;
    for (let i = 0; i < f.length; i++) d += (f[i] - m) ** 2;
    d = Math.sqrt(d / f.length);
    for (let i = 0; i < f.length; i++) o[i * 4 + c] = Math.max(0, Math.min(255, (0.5 + ((f[i] - m) / d) * 0.155) * 255));
    scrap(f);
  }
  const t = new THREE.DataTexture(o, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  return given(t);
}

// ---- full-screen passes ----
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  fsScene = new THREE.Scene(),
  fsMesh = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    ),
  );
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
const FVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const passes = []; // the materials of the passes that nothing has been drawn with yet
const post = (fs, u, o) => {
  const m = new THREE.ShaderMaterial({
    vertexShader: FVS,
    fragmentShader: fs,
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    ...o,
  });
  passes.push(m);
  return m;
};
// Shaders are handed to the driver as soon as something that needs them joins the scene, one a frame, so that they are ready when it is
// first seen: most drivers compile them on other threads as long as nobody waits.
const warmed = new WeakSet(),
  sources = new Map();
// Until then whatever needs them stays out of the picture, for drawing with an unfinished one brings everything to a halt.
const wanting = new Map(); // material -> what waits for it, and the layers it belongs to
export const stages = []; // scenes that are drawn apart from the city and want their shaders made ready as well
const twin = new WeakMap(),
  crowd = [], // everything in a scene, used again every frame
  met = [], // everything in all of them and what it wore at the last look. As long as nothing has come, gone or changed its clothes ...
  wore = [];
let news = true; // ... nobody need look
for (const k of ['add', 'remove']) {
  const was = THREE.Object3D.prototype[k];
  THREE.Object3D.prototype[k] = function (...o) {
    news = true;
    return was.apply(this, o);
  };
}
const same = () => {
  for (let i = 0; i < met.length; i++) if (met[i].material !== wore[i]) return false;
  return true;
};
// More that is new than one frame hands over: out of the picture as well until its turn comes -> its layers
const queued = new Map();
// The programs of the generated houses are needed wherever one goes. three.js throws a program away with the last material that uses it, which
// is what a far jump does to them all: a material of their own, which never goes, keeps them.
const keep = (o, S) => {
  const m = o.material,
    k = Object.assign(Object.create(Object.getPrototypeOf(m)), m, { _listeners: undefined });
  k.uniforms = Object.fromEntries(Object.keys(m.uniforms).map((u) => [u, { value: null }]));
  o.material = k;
  renderer.compile(o, camera, S);
  o.material = m;
};
// What the first picture can do without when it is taken well inside Bangkok: the country beyond, and people close enough to touch. Their
// programs are made right after it, and they stay hidden until then.
const inside = () => Q.early && !Q.keen && home() && within(camera.position.x - 8000, -camera.position.z - 8000, 16000);
// The same for whoever is set down in the streets by a jump: no fields and no hills are seen from there, so nobody waits for them
const street = ({ x, z, y = 0 }) => home() && y < 200 && within(x - 8000, -z - 8000, 16000);
// On phones the country stays away as long as one is well inside Bangkok and not high above it: a hundred and fifty megabytes for hills behind the haze
const town = ({ x, z }) => Q.slim && !Q.keen && home() && high < 1500 && within(x - 9000, -z - 9000, 18000);
const BEYOND = /^(land|sea|stones|boulders|folk things|(plants|woods|close) \w+)$/;
function warm(most = 1) {
  let n = 0,
    over = false;
  if (!news && !queued.size && !wanting.size && same()) return 0;
  news = false;
  met.length = wore.length = 0;
  const city = inside();
  for (const [o, mask] of queued) if (!o.layers.mask) o.layers.mask = mask;
  queued.clear();
  for (const S of [scene, shadowScene, ...stages]) {
    let size = 0;
    for (const o of S.children) crowd[size++] = o;
    for (let i = 0; i < size; i++) {
      const o = crowd[i],
        m = o.material,
        own = o.children;
      for (let k = 0; k < own.length; k++) crowd[size++] = own[k];
      met.push(o);
      wore.push(m);
      if (!m || !m.isShaderMaterial) continue;
      if (warmed.has(m)) {
        const w = wanting.get(twin.get(m) || m);
        if (w && o.layers.mask) (w.push([o, o.layers.mask]), (o.layers.mask = 0));
        continue;
      }
      if (n >= most || (city && BEYOND.test(o.name))) {
        over = true;
        if (!Q.keen && o.layers.mask) (queued.set(o, o.layers.mask), (o.layers.mask = 0));
        continue;
      }
      warmed.add(m);
      let f = sources.get(m.vertexShader);
      if (!f) sources.set(m.vertexShader, (f = new Map()));
      let k = f.get(m.fragmentShader);
      if (!k) f.set(m.fragmentShader, (k = new Map()));
      const kind = [m.side, !!o.isInstancedMesh, m.transparent, m.blending, JSON.stringify(m.defines ?? 0)].join();
      if (k.has(kind)) {
        // another material has asked for the same program already: this one waits along with it
        const w = wanting.get(k.get(kind));
        if (w) (twin.set(m, k.get(kind)), w.push([o, o.layers.mask]), (o.layers.mask = 0));
        continue;
      }
      k.set(kind, m);
      // the program may go with it: then the next one asks anew
      m.addEventListener('dispose', () => k.get(kind) === m && k.delete(kind));
      renderer.setRenderTarget(T.main); // a program for a target is not the one for the screen
      if (o.name.startsWith('cell ')) keep(o, S);
      renderer.compile(o, camera, S);
      renderer.setRenderTarget(null);
      n++;
      wanting.set(m, [[o, o.layers.mask]]);
      o.layers.mask = 0;
    }
    crowd.length = size; // keeps nothing that has left
  }
  news ||= over;
  let shown = 0; // the first drawing with a program costs time once more: two a frame, except behind the loading screen
  for (const [m, w] of wanting) {
    if (shown >= 2 && !Q.early && !Q.blind && !Q.keen) break;
    if (renderer.properties.get(m).currentProgram?.isReady() === false) continue;
    for (const [o, mask] of w) o.layers.mask = mask;
    if (Q.blind) unused.push(w[0][0]);
    wanting.delete(m);
    shown++;
  }
  return n;
}
// The first drawing with a program costs time, and so does handing over what it draws with. While something covers the picture (Q.blind) the new
// ones are drawn a few at a time into a single dot, instead of all of them in the first picture after it, which would stand still for that long
const unused = [],
  ONLY = 1 << 30;
function prime(ms) {
  const t = performance.now(),
    eye = camera.layers.mask,
    to = T.main;
  while (unused.length && performance.now() - t < ms) {
    const o = unused.shift(),
      S = [scene, shadowScene].find((S) => {
        let q = o;
        while (q.parent) q = q.parent;
        return q === S;
      });
    if (S !== scene || !o.layers.mask) continue;
    const { mask } = o.layers,
      { frustumCulled, visible } = o;
    o.layers.mask = camera.layers.mask = ONLY;
    o.frustumCulled = false;
    o.visible = true;
    to.scissor.set(0, 0, 1, 1);
    to.scissorTest = true;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
    renderer.getContext().flush();
    to.scissorTest = false;
    renderer.setRenderTarget(null);
    o.layers.mask = mask;
    o.frustumCulled = frustumCulled;
    o.visible = visible;
  }
  camera.layers.mask = eye;
}
// Before the first picture everything is handed over, a few a frame, and nothing is drawn until the driver has finished: asking for a
// program that is not ready stops the graphics process until it is, and on Windows, where that can take half a minute, the browser
// then takes it for dead and resets the card. Answers how many are still to come, how many there are, and whether every one of
// those to come belongs to something that stays hidden until then, so that drawing need not wait for it.
const pending = new Set();
let counted = 0,
  asked = 0;
export function prepare() {
  let left = 6;
  left -= warm(left);
  for (; left > 0 && passes.length; left--) {
    const m = passes.shift();
    fsMesh.material = m;
    renderer.setRenderTarget(m.last ? null : T.main);
    renderer.compile(fsScene, fsCam);
    renderer.setRenderTarget(null);
  }
  const all = renderer.info.programs,
    now = performance.now();
  if (all.length !== counted) {
    for (const p of all) if (!p.seen) ((p.seen = true), pending.add(p));
    counted = all.length;
  }
  if (now - asked > 90) {
    asked = now;
    for (const p of pending) if (p.isReady()) pending.delete(p);
  }
  const hidden = new Set([...wanting.keys()].map((m) => renderer.properties.get(m).currentProgram)),
    fine = left > 0 && !passes.length && [...pending].every((p) => hidden.has(p));
  return { left: pending.size + passes.length + (left > 0 ? 0 : 1), total: all.length + passes.length, fine };
}
// layer: the slice, where the target is a volume
const pass = (m, t, layer) => {
  fsMesh.material = m;
  renderer.setRenderTarget(t, layer);
  renderer.render(fsScene, fsCam);
};
// waits until the program of a big pass is ready, without holding up the graphics card
pass.ready = async (m, t) => {
  fsMesh.material = m;
  renderer.setRenderTarget(t);
  renderer.compile(fsScene, fsCam);
  renderer.setRenderTarget(null);
  while (renderer.properties.get(m).currentProgram?.isReady() === false) await new Promise((r) => setTimeout(r, 50));
};
const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
    ...o,
  });

export { post, pass, rt, posed };

// ---- building template ----
const boxG = (() => {
  const p = [],
    n = [],
    f = [],
    I = [];
  const quad = (a, N, F) => {
      const b = p.length / 3;
      for (const c of a) {
        p.push(...c);
        n.push(...N);
        f.push(F);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    h = 0.5;
  quad(
    [
      [h, 0, h],
      [h, 0, -h],
      [h, 1, -h],
      [h, 1, h],
    ],
    [1, 0, 0],
    0,
  );
  quad(
    [
      [-h, 0, h],
      [h, 0, h],
      [h, 1, h],
      [-h, 1, h],
    ],
    [0, 0, 1],
    2,
  );
  quad(
    [
      [-h, 1, h],
      [h, 1, h],
      [h, 2, 0],
      [-h, 2, 0],
    ],
    [0, 1, 0],
    4,
  );
  quad(
    [
      [h, 1, -h],
      [-h, 1, -h],
      [-h, 2, 0],
      [h, 2, 0],
    ],
    [0, 1, 0],
    5,
  );
  const tri = (a, F) => {
    const b = p.length / 3;
    for (const c of a) {
      p.push(...c);
      n.push(0, 1, 0);
      f.push(F);
    }
    I.push(b, b + 1, b + 2);
  };
  tri(
    [
      [h, 1, h],
      [h, 1, -h],
      [h, 2, 0],
    ],
    6,
  );
  tri(
    [
      [-h, 1, -h],
      [-h, 1, h],
      [-h, 2, 0],
    ],
    7,
  );
  return {
    p: new THREE.BufferAttribute(new Float32Array(p), 3),
    n: new THREE.BufferAttribute(new Float32Array(n), 3),
    f: new THREE.BufferAttribute(new Float32Array(f), 1),
    i: new THREE.BufferAttribute(new Uint16Array(I), 1),
  };
})();
const quadG = {
  p: new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  i: new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
};
const inst = (T, at, n, sph) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = T.i;
  g.setAttribute('position', T.p);
  if (T.n) g.setAttribute('normal', T.n);
  if (T.f) g.setAttribute('aF', T.f);
  for (const k in at) g.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], k === 'aG' ? 2 : 4, false));
  g.instanceCount = n;
  g.boundingSphere = sph;
  return g;
};
const plain = (q, sph) => {
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(q.i, 1));
  g.setAttribute('position', new THREE.BufferAttribute(q.p, 3));
  if (q.n) g.setAttribute('normal', new THREE.BufferAttribute(...pack([q.n, 3, false], 'normal')));
  g.boundingSphere = sph;
  return g;
};
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}',
  FS = FAR_HOUSE + COMMON + FACADE + 'void main(){gl_FragColor=vec4(building(),1.);}';
const LOD = v(new V4()),
  noPh = v(new V4(0, 0, 0, 0)),
  noTex = v(null),
  TFAR = v(1500);
export { LOD, TFAR, kill };
// The graphics card has its own copy of a buffer once it is uploaded: let go of ours. Not for buffers that change or that are read again.
function letGo() {
  this.array = null;
}
// The same for one that nobody else reads: its memory goes back at once. Left to the browser it piles up to half a gigabyte while the city loads
function handBack() {
  scrap(this.array);
  this.array = null;
}
const unsent = [],
  sent = (g) => !(g.isInstancedBufferGeometry ? g.attributes.aA || g.attributes.iA : g.attributes.position).array;
// alone: nobody else reads its arrays
export const frugal = (g, alone = false) => {
  for (const a of [g.index, ...Object.values(g.attributes)]) {
    const b = a?.isInterleavedBufferAttribute ? a.data : a;
    if (b && b !== boxG.p && b !== boxG.n && b !== boxG.f && b !== boxG.i) b.onUploadCallback = alone ? handBack : letGo;
  }
  unsent.push(g);
  g.addEventListener('dispose', () => (g.gone = true));
  return g;
};
// Uploads happen when something is first drawn, so what stands behind the eye would keep its copy, and a turn of the head would bring
// a pile of them at once. A few a frame are sent ahead by drawing nothing at all of them.
let van = null;
function sendAhead(most = 2e6) {
  if (!unsent.length) return;
  if (!van) {
    van = { s: new THREE.Scene(), c: new THREE.Camera(), t: rt(1, 1) };
    van.m = new THREE.Mesh(
      undefined,
      new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: DEPTH }),
    );
    van.m.frustumCulled = false;
    van.s.add(van.m);
  }
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(van.t);
  for (let bytes = 0; unsent.length && bytes < most;) {
    const g = unsent.shift();
    if (g.gone || sent(g)) continue;
    for (const k in g.attributes)
      bytes += g.attributes[k].isInterleavedBufferAttribute ? 0 : g.attributes[k].array?.byteLength || 0;
    const { start, count } = g.drawRange;
    g.setDrawRange(0, 0);
    van.m.geometry = g;
    renderer.render(van.s, van.c);
    g.setDrawRange(start, count);
  }
  renderer.setRenderTarget(was);
}
// Five times for every picture copied into a sheet (copyTextureToTexture) three.js asks the card how pictures are laid out in memory, and each
// time everything waits until the card has done all that lies before it: 4,600 questions and more than a second while the city loads. Nobody but
// the page sets these, so it can answer itself.
function layout(gl) {
  const { pixelStorei, getParameter } = gl,
    kept = new Map(['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_PIXELS', 'SKIP_ROWS', 'SKIP_IMAGES'].map((k) => [gl['UNPACK_' + k], 0])),
    fresh = () => kept.forEach((_, k) => kept.set(k, 0));
  gl.pixelStorei = function (k, v) {
    if (kept.has(k)) kept.set(k, v);
    pixelStorei.call(this, k, v);
  };
  gl.getParameter = function (k) {
    return kept.has(k) ? kept.get(k) : getParameter.call(this, k);
  };
  // a card that was lost comes back with its own settings
  gl.canvas.addEventListener('webglcontextrestored', fresh);
}
// At its first use three.js asks every program for its log, and both its shaders for theirs, and each question waits until the card has done all that
// lies before it: up to 56 ms in a flight. Whether it is well is known along with its uniforms, which are asked for anyway; the logs are only read of
// one that is not (js/th/kit/shade.js then takes another look for the place).
function terse(gl) {
  const { getProgramInfoLog, getShaderInfoLog } = gl;
  let well = false; // the program asked about last
  gl.getProgramInfoLog = function (p) {
    well = this.getProgramParameter(p, this.LINK_STATUS);
    return well ? '' : getProgramInfoLog.call(this, p);
  };
  gl.getShaderInfoLog = function (s) {
    return well ? '' : getShaderInfoLog.call(this, s);
  };
}
// Large shapes of which only the stretches in sight are drawn: js/stretch.js. Looked at one by one, for their shaders must not move the corners
const LONG = new Set(
  'hero solids,hero walls,cell poly,cell slab,cell deck,cell road,far deck,far road,landmark,stadium,stadium near,lumphini banks,lumphini far'.split(
    ',',
  ),
);
const add = (g, m, sm, ro = 0, name = '') => {
  const a = new THREE.Mesh(g, m);
  a.name = name;
  a.matrixAutoUpdate = false;
  a.renderOrder = ro;
  const long = LONG.has(name);
  if (long) (measure(g), inStretches(a));
  scene.add(a);
  let b = null;
  if (sm) {
    b = new THREE.Mesh(g, sm);
    b.name = name;
    b.matrixAutoUpdate = false;
    if (long) inStretches(b);
    shadowScene.add(b);
  }
  return { a, b, g };
};
export const PULL = 0.0045; // roads on hilly ground are drawn this share of their distance nearer, so that the ground does not break through
// Made by hand for one place in Bangkok: it leaves the scene together with Bangkok's frame (see shift() below)
const here = (...list) => (list.forEach((o) => o && (o.userData.stays = true)), list[0]),
  stay = (...a) => {
    const [g, , sm, ro = 0, name] = a,
      o = add(...a);
    here(o.a, o.b);
    if (sm || (ro < 0 && ro > -6)) for (const f of hooks.shape) f(g, name, { flat: !sm, mesh: o.a });
    // who stands on it has read it by now (js/play/places.js): what never changes stays on the card only
    // Whoever writes to it or reads it later says setUsage(DynamicDrawUsage) before this. And no two meshes may share buffers of which one is
    // thrown away: the other would come back empty
    if (!g.boundingSphere && g.attributes.position?.array) g.computeBoundingSphere();
    for (const a of [g.index, ...Object.values(g.attributes)]) {
      const b = a?.isInterleavedBufferAttribute ? a.data : a;
      // (rows of copies are written anew now and then)
      if (
        b &&
        b.usage === THREE.StaticDrawUsage &&
        !b.isInstancedBufferAttribute &&
        !b.isInstancedInterleavedBuffer &&
        !Object.hasOwn(b, 'onUploadCallback')
      )
        b.onUploadCallback = letGo;
    }
    return o;
  };
export { here, stay, slide, settled };
// Many shapes share buffers: every group of trees has the same square, every crowd the same body. Throwing one away deletes them, and whichever shape
// was drawn last loses them for good, because its list of buffers (the vertex array) is still the bound one: it is never drawn again. The
// others keep theirs. So nothing is bound while something is thrown away.
// (Which of them are gone is noted here: asking the graphics card, isVertexArray(), waits until it has done everything it was given before.)
function unbind(gl) {
  const T = THREE.BufferGeometry.prototype,
    dispose = T.dispose,
    remove = gl.deleteVertexArray;
  let bound = null;
  gl.deleteVertexArray = function (o) {
    if (o === bound) bound = null;
    return remove.call(this, o);
  };
  let within = false; // a shape may throw away others with itself: the first one binds again what was bound
  T.dispose = function () {
    if (within) return dispose.call(this);
    within = true;
    bound = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    gl.bindVertexArray(null);
    try {
      dispose.call(this);
    } finally {
      if (bound) gl.bindVertexArray(bound);
      bound = null;
      within = false;
    }
  };
}
const kill = (o) => {
  if (!o) return;
  o.a.userData.stays = false;
  if (o.b) o.b.userData.stays = false;
  scene.remove(o.a);
  o.a.material.dispose();
  if (o.b) {
    shadowScene.remove(o.b);
    o.b.material.dispose();
  }
  o.g.dispose();
  if (thinned.delete(o)) for (const [s, q] of o.steps) if (s) q.dispose();
};
export { add, plain };
// Lighter copies of a modelled shape for the distance (coarse.js), made by the tile workers. steps: the size of detail each leaves out, in metres
const thinned = new Set();
// kept: the shape itself stays as it is, because others draw from the same corners
export function thin(o, steps = [0.4, 1.2, 3.6], kept = false) {
  const g = o.g,
    names = ['position', 'normal', ...Object.keys(g.attributes).filter((k) => k !== 'position' && k !== 'normal')],
    parts = names.map((k) => g.attributes[k]).map((a) => [a.array, a.itemSize, a.normalized]),
    index = g.index?.array;
  if (!g.boundingBox) g.computeBoundingBox();
  o.steps = [[0, g]];
  thinned.add(o);
  // the arrays are copied on the way: ours go to the graphics card
  const turn = kept ? -1 : unsent.indexOf(g);
  if (turn >= 0) unsent.splice(turn, 1); // a better packed one is coming
  ask({ coarse: steps, names, kept, parts, index }).then((r) => {
    if (!thinned.has(o)) return;
    if (!r.levels) return kept || unsent.push(g);
    if (!kept) [...parts.map((q) => q[0]), index].forEach(scrap);
    // they had to wait here for the worker: now what the card has can go, and the rest as soon as it has it
    else for (const a of [g.index, ...names.map((k) => g.attributes[k])]) if (a?.array) a.onUploadCallback = handBack;
    if (kept)
      [...parts.map((q, i) => !g.attributes[names[i]].array && q[0]), !g.index?.array && index].forEach((a) => a && scrap(a));
    r.levels.forEach((l, i) => {
      if (!l) return;
      const q = new THREE.BufferGeometry();
      names.forEach((k, j) => q.setAttribute(k, new THREE.BufferAttribute(...l.parts[j])));
      q.setIndex(new THREE.BufferAttribute(l.index, 1));
      q.boundingSphere = g.boundingSphere;
      q.boundingBox = g.boundingBox;
      if (Object.hasOwn(o.a, 'onBeforeRender')) measure(q);
      frugal(q, true);
      if (i) o.steps.push([steps[i - 1], q]);
      else {
        o.steps[0][1] = o.g = o.a.geometry = q;
        if (o.b) o.b.geometry = q;
        g.heir = q; // the same shape, packed
        g.dispose();
      }
    });
  });
  if (o.b) castThin(o);
  return o;
}
// (a function of its own: a lasting one made in thin() would hold on to the arrays that were sent away)
function castThin(o) {
  o.b.cast = (tx) => ((o.b.geometry = level(o, tx * 0.7)), true);
}
const level = (o, size) => {
  let g = o.g;
  for (const [s, q] of o.steps) if (s <= size) g = q;
  return g;
};
// A shape so wide that the eye is always within it, a whole district or its ground, would be drawn in full to its far end: there its first lighter copy
// is drawn from where its detail is too small to see, each stretch by its own distance (js/stretch.js). from: metres
function shareOut(o, from) {
  const { a } = o;
  if (!o.far) {
    const m = (o.far = new THREE.Mesh(o.steps[1][1], a.material));
    m.name = a.name;
    m.matrixAutoUpdate = false;
    m.renderOrder = a.renderOrder;
    inStretches(m);
    a.userData.band = [0, 0];
    m.userData.band = [0, Infinity];
    a.addEventListener('removed', () => m.removeFromParent());
  }
  const m = o.far;
  if (a.parent && !m.parent) a.parent.add(m);
  m.userData.stays = a.userData.stays;
  m.matrix.copy(a.matrix);
  m.matrixWorld.copy(a.matrixWorld);
  m.visible = a.visible;
  m.material = a.material; // it goes when the shape goes (js/fell.js)
  a.userData.band[1] = m.userData.band[0] = from;
}
const WIDE = 900; // metres
// before the picture or the mirror is drawn: detail smaller than about a pixel is left out, on phones, whose dots are finer than the eye, than two
function thinOut(eye, mirror) {
  const px = (Math.tan((camera.fov * Math.PI) / 360) * 2) / Math.min(T.h || 1080, 1200),
    keen = Q.slim ? 2 : 1.15;
  for (const o of thinned) {
    const d = o.g.boundingBox.distanceToPoint(eye);
    o.a.geometry = level(o, d * px * (mirror ? 2.5 : o.keen || keen));
    if (o.wide === undefined && o.steps.length > 1) {
      const { min, max } = o.g.boundingBox;
      o.wide = Math.max(max.x - min.x, max.z - min.z) > WIDE && Object.hasOwn(o.a, 'onBeforeRender') && o.g.index.count > 60000;
    }
    if (!o.wide) continue;
    if (mirror || d > 0) {
      if (o.far) ((o.far.visible = false), (o.a.userData.band[1] = Infinity));
    } else shareOut(o, o.steps[1][0] / (px * keen));
  }
}

// ---- one 1250 m cell ----
const reach = (size) => LOD.value.getComponent(size), // see uLod in js/shade/box.js
  piece = (g, m, shade) => {
    const o = add(g, shade ? null : m, null, 0, 'cell box').a;
    o.frustumCulled = false;
    if (!shade) return o;
    scene.remove(o);
    shadowScene.add(o);
    o.material = m;
    o.cast = () => false; // comes with the box.b of its cell
    return o;
  };
export const cells = new Map();
const ROAD_F = COMMON + X.ROAD_FS, // joined once: every new string of this length would be kept by the renderer
  DECK_F = COMMON + X.DECK_FS,
  GROUND_F = COMMON + X.GROUND_FS,
  PLAIN_DECK = 1100, // metres from which elevated roads are drawn without the inside of their parapets
  cone = new THREE.Frustum(),
  conePV = new M4();
class Cell {
  constructor(cx, cy, D) {
    this.cx = cx;
    this.cy = cy;
    const x = GX + cx * S,
      z = -(GY + cy * S);
    this.mid = new V3(x + S / 2, 0, z - S / 2);
    this.wild = D.wild = !own(Math.floor(cx / 4), Math.floor(cy / 4)); // outside Bangkok's old area, where the ground need not be level
    this.cars = D.cars || [];
    const uCell = v(new V3(x, z, S)),
      // the space it takes up: [west, east, top, north, south], metres from the middle, and the lowest and highest ground in it
      q = D.space || [-S / 2 - 60, S / 2 + 60, 460, -S / 2 - 60, S / 2 + 60],
      [, , , , , foot = 0, crest = 0] = q,
      sp = new THREE.Sphere(new V3(x + S / 2, 60 + (foot + crest) / 2, z - S / 2), S * 0.72 + 90 + (crest - foot) / 2);
    this.foot = foot;
    this.crest = crest;
    this.u = { uCell, tPhoto: v(null), uPh: v(new V4(x, z - S, 1 / S, 0)), tNear: v(null), uNear: v(0), uAway: away }; // the last three: js/th/houses
    this.n = D.n;
    this.o = [];
    this.space = new THREE.Box3(
      new V3(this.mid.x + q[0], foot - 6, this.mid.z + q[3]),
      new V3(this.mid.x + q[1], q[2], this.mid.z + q[4]),
    );
    this.ball = sp;
    if (D.a) {
      const u = { ...this.u, uCnt: TALL, uLod: LOD },
        m = mat(BOX_VS, FS, u, { side: 2 }), // eaves are seen from below
        dark = mat(BOX_VS, DEPTH, u),
        q = (this.tiles = new Boxes(
          D,
          S,
          () => inst(boxG, {}, 0, sp),
          (g, shade) => piece(g, shade ? dark : m, shade),
        ));
      this.box = add(frugal(q.whole, true), m, dark, 0, 'cell box');
      this.box.all = () => q.all();
      this.box.a.frustumCulled = false; // q knows better
      q.sets[0][0] = this.box.a;
      this.o.push(this.box);
      // the smallest houses, about 7 m across, and then the ordinary ones, about 13 m, are lost in a coarse map
      this.box.b.cast = (tx, i, m, cone) =>
        this.d < 9000 &&
        cone.intersectsBox(this.space) &&
        q.cast(tx > 8 ? 0 : Math.min(tx > 3 ? 1 : 2, this.rank), i > 0, cone, this.mid, this.foot - 6, this.space.max.y);
    }
    if (D.poly) {
      const g = plain(D.poly, sp),
        ib = new THREE.InterleavedBuffer(D.poly.a, 5);
      g.setAttribute('aQ0', new THREE.InterleavedBufferAttribute(ib, 3, 0));
      g.setAttribute('aQ1', new THREE.InterleavedBufferAttribute(ib, 2, 3));
      if (D.poly.ag) g.setAttribute('aG', new THREE.BufferAttribute(D.poly.ag, 2));
      const u = { ...this.u, uCell: (this.from = v(uCell.value.clone())) };
      this.poly = add(frugal(g), mat(POLY_VS, FS, u), mat(POLY_VS, DEPTH, u), 0, 'cell poly');
      this.o.push(this.poly);
    }
    this.raw = { a: D.a, b: D.b, ag: D.ag, n: D.n, poly: D.poly }; // until they are joined with those of the rest (Blocks)
    if (D.g) this.g = { ...D.g, n: null, x: x + S / 2, z: z - S / 2 }; // drawn together with the rest of the file (Streets)
    if (D.d) {
      const g = plain(D.d, sp);
      g.setAttribute('aR', new THREE.BufferAttribute(D.d.a, 4));
      this.deck = add(
        frugal(g, true),
        mat(X.DECK_VS, DECK_F, this.u, { side: 2 }),
        mat(X.DECK_VS, DEPTH, this.u, { side: 2 }),
        0,
        'cell deck',
      );
      this.o.push(this.deck);
    }
    if (D.e) {
      // the same with fewer edges, for the distance: drawn together with the rest of the file (slabs())
      this.deck.b.cast = (tx) => tx < 4 && this.d < PLAIN_DECK && !this.early;
      this.e = { ...D.e, x: x + S / 2, z: z - S / 2 };
      this.plainer = true;
    }
    for (const o of this.o) if (o.b) o.b.box = this.space;
    scrap(D.d?.n); // a smaller copy is in use
    D.d = D.e = null;
    this.plan = D;
    this.full = true; // plan.g and plan.poly are there
    if (D.t?.length) {
      this.tree = stand(cx + '_' + cy, x, z, S, D.t, D.tb, D.ts, TFAR, D.ty);
      this.o.push(this.tree);
    }
  }
  // how far away it is, and what that means for the detail in it
  lod(eye) {
    const b = this.space,
      d = exact(Math.max(b.min.x - eye.x, 0, eye.x - b.max.x), Math.max(b.min.z - eye.z, 0, eye.z - b.max.z)),
      dd = (this.d = exact(d, Math.max(eye.y - this.crest, this.foot - eye.y, 0))),
      L = LOD.value;
    this.rank = dd > L.y ? 0 : dd > L.z ? 1 : 2;
    if (this.tree) this.tree.b.visible = dd < TFAR.value;
  }
  get plain() {
    return !!this.blocks && this.tone === this.blocks.tone && this.u.uNear.value < 0.5;
  }
  // before the picture or the river's mirror is drawn: only what can be seen in it
  pose(mirror) {
    const on = cone.intersectsBox(this.space) && !behind.covers(this.space, 25), // (25: trees)
      d = this.d,
      // away from the banks only tall buildings can show in the water
      // and in a pond only what rises a degree over the land, or stands near
      low = mirror && mirror !== true && d > 600 && this.crest - mirror.y < d * 0.02,
      inland = mirror && (low || !(this.bank ??= byRiver(this)));
    if (this.box) {
      const r = inland
        ? 0
        : mirror
          ? Math.min(this.rank, d > (G.uNight.value > 0 ? 2500 : 1200) ? 0 : d > 700 ? 1 : 2)
          : this.rank;
      // what neither has a photograph for its roofs nor real houses among its own is drawn together with its neighbours
      this.boxes = !on || low ? -1 : this.plain && r < (Q.slim ? 1 : 2) ? r : null;
      if (this.boxes === null) this.tiles.lay(r, cone, this.mid, this.foot - 6, this.space.max.y, camera.position, reach);
      else this.tiles.hide();
    }
    if (this.poly) {
      this.outlines = !on ? -1 : inland ? 0 : +this.plain;
      this.poly.a.visible = on && !inland && !this.plain;
    }
    // where the ground is a photograph, streets fade into it at 420 m, all but their lamplight
    const bare = this.u.uPh.value.w > 0.5 && d > 420 && G.uNight.value <= 0;
    this.street = on && !mirror && d < 9000 && !bare ? 1 : -1;
    if (this.deck) {
      const far = this.plainer && d > (mirror ? 250 : PLAIN_DECK);
      this.deck.a.visible = on && !far && !inland && !this.early;
      this.flat = !this.plainer || (far && !on) || inland || (mirror && d > 500 && camera.position.y < 60) ? -1 : +far;
    }
    if (this.tree) this.tree.a.visible = on && (mirror ? d < 900 : thinTrees(this.cx + '_' + this.cy, d));
  }
  // wide: the one of the whole square
  photo(t, rect, wide) {
    this.u.tPhoto.value = t;
    this.tone = t && (wide ? t : this); // what its roofs are coloured by: nothing, that of the square or one of its own
    const p = this.u.uPh.value;
    if (t) p.set(rect[0], rect[1], 1 / rect[2], 1);
    else p.w = 0;
    this.blocks?.dress();
  }
  // the scene is measured from another point
  move(dx, dz) {
    const { uCell, uPh } = this.u;
    for (const p of [this.mid, this.ball.center, this.space.min, this.space.max]) ((p.x += dx), (p.z += dz));
    for (const u of [uCell, this.from]) if (u) ((u.value.x += dx), (u.value.y += dz));
    uPh.value.x += dx;
    uPh.value.y += dz;
  }
  free() {
    for (const f of hooks.drop) f(this);
    this.o.forEach(kill);
    this.tiles?.free();
    this.o = [];
    fell(this.cx + '_' + this.cy);
  }
}
// Many shapes in one: from: [{ p, n, a, i, x, z }], each moved by its x and z. ends: where each starts and stops among the corners
function joined(from) {
  const sum = (k) => from.reduce((n, q) => n + (q?.[k].length || 0), 0),
    p = new Float32Array(sum('p')),
    a = new Float32Array(sum('a')),
    i = new Uint32Array(sum('i')),
    n = from.find((q) => q)?.n && new Float32Array(p.length),
    ends = [0];
  let v = 0,
    c = 0;
  for (const q of from) {
    if (q) {
      const { x = 0, z = 0 } = q;
      p.set(q.p, v * 3);
      if (x || z) for (let k = v * 3; k < v * 3 + q.p.length; k += 3) ((p[k] += x), (p[k + 2] += z));
      n?.set(q.n, v * 3);
      a.set(q.a, v * 4);
      for (let k = 0; k < q.i.length; k++) i[c + k] = q.i[k] + v;
      v += q.p.length / 3;
      c += q.i.length;
    }
    ends.push(c);
  }
  const g = plain({ p, n, i }, null);
  g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
  g.computeBoundingSphere();
  return { g, ends };
}
const again = (g) => {
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.setIndex(g.index);
  q.boundingSphere = g.boundingSphere;
  return q;
};
// Shapes whose corners are places in the scene are moved by their matrix, which is otherwise the one that changes nothing. like: another
// shape that has been moved already
function slide(o, dx, dz, like) {
  if (like) o.matrix.copy(like.matrix);
  o.matrix.elements[12] += dx;
  o.matrix.elements[14] += dz;
  o.matrixWorldNeedsUpdate = true;
  return o;
}
// The same for a shape in Bangkok's metres that turns up while the scene is measured from elsewhere
const settled = (o) => (home() ? o : slide(o, -O.x, -O.z));
// Draws only some of the shapes that were joined: neighbours in one go
class Runs {
  // gap: how much of what is out of sight may be drawn to spare a call
  constructor({ g, ends }, m, ro, name, gap = 1 / 0) {
    Object.assign(this, { ends, m, ro, name, gap });
    this.list = [add(frugal(g, true), m, null, ro, name).a];
  }
  move(dx, dz) {
    this.list.forEach((o) => slide(o, dx, dz));
  }
  // want: for each shape 1 (draw it), 0 (do not) or -1 (out of sight, so it does not matter)
  lay(want) {
    const { ends, list } = this,
      n = want.length;
    let k = 0;
    for (let r = 0; r < n;) {
      if (want[r] !== 1) {
        r++;
        continue;
      }
      let to = r + 1;
      for (let q = to; q < n && want[q] && ends[q] - ends[to] <= this.gap; q++) if (want[q] === 1) to = q + 1;
      if (ends[to] > ends[r]) {
        const o = (list[k] ??= slide(add(again(list[0].geometry), this.m, null, this.ro, this.name).a, 0, 0, list[0]));
        o.visible = true;
        o.geometry.setDrawRange(ends[r], ends[to] - ends[r]);
        k++;
      }
      r = to;
    }
    for (; k < list.length; k++) list[k].visible = false;
  }
  free() {
    for (const o of this.list) {
      scene.remove(o);
      o.geometry.dispose();
    }
  }
}
// The houses of the cells of a file, drawn together wherever nothing sets one cell apart from the next: most of the city beyond the next streets.
// The outlines lie in one buffer, of which a cell near by draws its own part. The boxes are laid out once more: a row of the tall ones, which
// is all that is seen of a cell far out, and a row of the ordinary houses as well. The smallest are gone where this begins to pay
const PATH = [0, 1, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11, 7, 6, 2, 3], // the cells one after the other, each beside the one before
  TALL = v(new V3(1e6, 2e6, 1e9)); // which of them are the tall ones, see aK in js/shade/box.js
class Blocks {
  constructor(cells) {
    const { cx, cy } = cells[0],
      place = (c) => (c.cx & 3) + (c.cy & 3) * 4;
    this.cells = cells = [...cells].sort((a, b) => PATH.indexOf(place(a)) - PATH.indexOf(place(b)));
    this.at = v(new V3(GX + (cx & ~3) * S, -(GY + (cy & ~3) * S), S)); // the corner of the square
    this.u = { uCell: this.at, tPhoto: v(null), uPh: v(new V4()), tNear: noTex, uNear: v(0), uAway: away };
    this.ball = new THREE.Sphere(this.at.value.clone().set(this.at.value.x + S * 2, 0, this.at.value.y - S * 2), S * 4); // asked for when things are put in order
    this.want = new Int8Array(cells.length);
    if (cells.some((c) => c.raw.poly)) this.outlines();
    this.rows = (Q.slim ? [0] : [0, 1]).map((r) => this.row(r)).filter(Boolean); // on phones memory is dearer than calls
    for (const c of cells) ((c.raw = null), (c.blocks = this));
    this.dress();
  }
  // those that wear the photograph of the square go together, or else those that wear none
  dress() {
    const c = this.cells.find((c) => c.tone && c.tone !== c);
    this.tone = this.u.tPhoto.value = c?.tone || null;
    if (c) this.u.uPh.value.copy(c.u.uPh.value);
    else this.u.uPh.value.w = 0;
  }
  outlines() {
    const { cells } = this,
      L = cells.map((c) => c.raw.poly),
      sum = (k) => L.reduce((n, q) => n + (q?.[k].length || 0), 0),
      p = new Float32Array(sum('p')),
      n = new Float32Array(p.length),
      a = new Float32Array(sum('a')),
      i = new Uint32Array(sum('i')),
      ag = L.some((q) => q?.ag) && new Float32Array((p.length / 3) * 2),
      ends = [0];
    let at = 0,
      to = 0;
    L.forEach((q, k) => {
      if (q) {
        const x = (cells[k].cx & 3) * S,
          z = -(cells[k].cy & 3) * S;
        p.set(q.p, at * 3);
        for (let j = at * 3; j < at * 3 + q.p.length; j += 3) ((p[j] += x), (p[j + 2] += z));
        n.set(q.n, at * 3);
        a.set(q.a, at * 5);
        if (q.ag) ag.set(q.ag, at * 2);
        for (let j = 0; j < q.i.length; j++) i[to + j] = q.i[j] + at;
        at += q.p.length / 3;
        to += q.i.length;
      }
      ends.push(to);
    });
    const g = plain({ p, n, i }, this.ball),
      ib = new THREE.InterleavedBuffer(a, 5);
    g.setAttribute('aQ0', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute('aQ1', new THREE.InterleavedBufferAttribute(ib, 2, 3));
    if (ag) g.setAttribute('aG', new THREE.BufferAttribute(ag, 2));
    this.runs = new Runs({ g, ends }, mat(POLY_VS, FS, this.u), 0, 'cell poly', 6000);
    this.runs.list[0].frustumCulled = false; // Blocks.pose() knows better
    cells.forEach((c, k) => {
      if (!c.poly) return;
      const part = again(g);
      part.boundingSphere = c.ball;
      part.setDrawRange(ends[k], ends[k + 1] - ends[k]);
      c.poly.g.dispose();
      c.poly.g = c.poly.a.geometry = c.poly.b.geometry = part;
      c.from.value.copy(this.at.value);
    });
  }
  row(r) {
    const { cells } = this,
      ends = [0];
    for (const c of cells) ends.push(ends.at(-1) + (c.raw.a ? c.raw.n[r] : 0));
    const n = ends.at(-1);
    if (!n) return null;
    const a = new Uint16Array(n * 10), // aA, aB, aK
      ag = cells.some((c) => c.raw.ag) && new Float32Array(n * 2);
    cells.forEach((c, k) => {
      const q = c.raw;
      for (let j = ends[k], i = 0; j < ends[k + 1]; j++, i++) {
        for (let e = 0; e < 4; e++) ((a[j * 10 + e] = q.a[i * 4 + e]), (a[j * 10 + 4 + e] = q.b[i * 4 + e]));
        a[j * 10 + 8] = c.cx & 3;
        a[j * 10 + 9] = (c.cy & 3) + (i < q.n[0] ? 0 : 4);
        if (q.ag) ((ag[j * 2] = q.ag[i * 2]), (ag[j * 2 + 1] = q.ag[i * 2 + 1]));
      }
    });
    const all = [new THREE.InstancedInterleavedBuffer(a, 10), ag && new THREE.InstancedInterleavedBuffer(ag, 2)],
      // the same buffers read from the first house of a cell on
      from = cells.map((_, k) => {
        const g = inst(boxG, {}, 0, this.ball),
          at = ends[k];
        for (const [name, size, o] of [['aA', 4, 0], ['aB', 4, 4], ['aK', 2, 8]]) g.setAttribute(name, new THREE.InterleavedBufferAttribute(all[0], size, at * 10 + o, false)); // prettier-ignore
        if (ag) g.setAttribute('aG', new THREE.InterleavedBufferAttribute(all[1], 2, at * 2, false));
        return g;
      });
    frugal(from[0], true);
    return { r, ends, from, list: [], m: mat(BOX_VS, FS, { ...this.u, uCnt: TALL, uLod: LOD }, { side: 2 }) };
  }
  pose() {
    const { cells, want } = this,
      n = cells.length;
    if (this.runs) {
      cells.forEach((c, k) => (want[k] = c.outlines ?? -1));
      this.runs.lay(want);
    }
    for (const { r, ends, from, list, m } of this.rows) {
      let used = 0;
      for (let k = 0; k < n; k++) {
        if (cells[k].boxes !== r || ends[k + 1] === ends[k]) continue;
        let to = k + 1;
        for (let q = to; q < n && (cells[q].boxes === r || cells[q].boxes === -1) && ends[q] - ends[to] < 200; q++)
          if (cells[q].boxes === r) to = q + 1;
        const o = (list[used] ??= add(from[k], m, null, 0, 'cell box').a);
        o.frustumCulled = false;
        o.visible = true;
        o.geometry = from[k];
        o.geometry.instanceCount = ends[to] - ends[k];
        used++;
        k = to - 1;
      }
      for (; used < list.length; used++) list[used].visible = false;
    }
  }
  move(dx, dz) {
    this.at.value.x += dx;
    this.at.value.y += dz;
    this.ball.center.x += dx;
    this.ball.center.z += dz;
    this.u.uPh.value.x += dx;
    this.u.uPh.value.y += dz;
  }
  free() {
    this.runs?.free();
    this.runs?.m.dispose();
    for (const { from, list, m } of this.rows) {
      for (const o of list) scene.remove(o);
      for (const g of from) g.dispose();
      m.dispose();
    }
  }
}
// The plainer elevated roads of the sixteen cells of a file
let slabM, slabD;
class Slabs extends Runs {
  constructor(cells) {
    const all = joined(cells.map((c) => c.e));
    slabM ??= mat(X.DECK_VS, DECK_F, { uCell: ZERO }, { side: 2 });
    slabD ??= mat(X.DECK_VS, DEPTH, { uCell: ZERO }, { side: 2 });
    super(all, slabM, 0, 'cell slab');
    for (const c of cells) {
      if (c.e) for (const k of ['p', 'n', 'a', 'i']) scrap(c.e[k]);
      c.e = null;
    }
    this.cells = cells;
    this.want = new Int8Array(cells.length);
    const { ends } = this,
      b = (this.b = new THREE.Mesh(again(all.g), slabD));
    b.name = 'cell slab';
    b.matrixAutoUpdate = false;
    b.cast = (tx, i, m, cone) => {
      let from = 1e9,
        to = 0;
      cells.forEach((c, k) => {
        if (ends[k + 1] === ends[k] || (tx < 4 && c.d < PLAIN_DECK) || !cone.intersectsBox(c.space)) return;
        from = Math.min(from, ends[k]);
        to = ends[k + 1];
      });
      b.geometry.setDrawRange(from, to - from);
      return to > 0;
    };
    shadowScene.add(b);
  }
  move(dx, dz) {
    super.move(dx, dz);
    slide(this.b, dx, dz);
  }
  pose() {
    this.cells.forEach((c, k) => (this.want[k] = c.flat ?? -1));
    this.lay(this.want);
  }
  free() {
    super.free();
    shadowScene.remove(this.b);
    this.b.geometry.dispose();
  }
}
// Their streets: over plain ground, and over photographs. In the country they lie on ground that rises and falls and may hide them, so
// they are tested against its depth, drawn a little towards the eye (uPull); in Bangkok only for as long as the eye is outside of it
let streetM, trackM, laneM; // near ones, those of the country, far ones
const flatly = { uPull: v(0) }; // what Bangkok's flat streets have
class Streets {
  constructor(cells, hilly) {
    const all = joined(cells.map((c) => c.g));
    streetM ??= [0, 1].map((ph) =>
      mat(X.ROAD_VS, ROAD_F, { uCell: ZERO, uPh: v(new V4(0, 0, 0, ph)), ...flatly }, { ...ROADO, ...outside() }),
    );
    if (hilly) trackM ??= [mat(X.ROAD_VS, ROAD_F, { uCell: ZERO, uPh: noPh, uPull: v(PULL) }, { ...ROADO, depthTest: true })];
    this.cells = cells;
    this.runs = (hilly ? trackM : streetM).map(
      (m, i) => new Runs({ g: i ? again(all.g) : all.g, ends: all.ends }, m, -5, 'cell road'),
    );
    this.want = [0, 1].map(() => new Int8Array(cells.length));
    for (const c of cells) c.g = null;
  }
  pose() {
    this.cells.forEach((c, k) => {
      const ph = +(c.u.uPh.value.w > 0.5);
      this.want[ph][k] = c.street;
      this.want[1 - ph][k] = c.street > 0 ? 0 : -1;
    });
    this.runs.forEach((r, i) => r.lay(this.want[i]));
  }
  move(dx, dz) {
    this.runs.forEach((r) => r.move(dx, dz));
  }
  free() {
    this.runs.forEach((r) => r.free());
  }
}
const ROADO = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  side: 2,
};

// phones: not where the hand-made ground lies, see TOPMOST
export const outside = () =>
  PHONE && { stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilFuncMask: 32, stencilWriteMask: 0 };

// ---- streaming ----
const files = new Map();
let workers = [],
  busy = 0,
  queue = [],
  index = null,
  photos = new Set(),
  syn = new Set(),
  upl = [];
export let stats = null; // the tally of ?stats, see stats.js
export const stat = { files: 0, want: 0, first: 0, bytes: 0 };
// Bangkok's own files; the country's tiles come from js/land/mapfiles.js, which the worker asks for them when there is no address
const tileURL = (k) => (own(...k.split('_').map(Number)) ? new URL('data/t' + k + '.png', document.baseURI).href : null),
  hilly = (k) => !own(...k.split('_').map(Number));
const fileXY = (k) => {
  const [a, b] = k.split('_').map(Number);
  return [GX + a * 5000 + 2500, -(GY + b * 5000 + 2500)];
};
// a cell takes its place in the scene (test pages bring cells of their own)
export function arrive(cx, cy, D) {
  for (const q of [D.lamps, D.paths]) settle(q);
  for (const f of hooks.data) f(D, GX + cx * S, -(GY + cy * S), S);
  const c = new Cell(cx, cy, D);
  c.key = cx + '_' + cy;
  cells.set(c.key, c);
  bindCell(c);
  for (const f of hooks.cell) f(c, D);
  return c;
}
const drop = (k, f) => {
  for (const c of f.cells) {
    c.free();
    cells.delete(c.cx + '_' + c.cy);
  }
  f.sheets?.forEach((q) => q.free());
  files.delete(k);
  far(k, true);
  shadowsDirty();
};
// The squares round the opening view come down while the engine starts and while the workers have their hands full with the ones before
const ahead = new Map();
// flight: it is the opening flight, not a link to a place
export function fetchAhead(x, z, look = null, flight = false, much = 6) {
  if (!home()) return;
  if (look) {
    // what the visit begins with, seen from the height of the roofs: the way it looks, in the scene
    const l = Math.hypot(...look) || 1;
    opening = { x, z, dx: look[0] / l, dz: look[1] / l, flight };
  }
  const first = index.files
    .map((k) => [exact(fileXY(k)[0] - x, fileXY(k)[1] - z), k])
    .filter(([d, k]) => wanted(d, Math.min(Q.load, 3200)) && !files.has(k))
    .sort((a, b) => a[0] - b[0])
    .slice(0, much)
    .map(([, k]) => k);
  // Each worker gets up and fetches its square and the small things it needs besides: the page itself is still being set up and has no ear for
  // what arrives. The others wait here for the next free hand
  let n = 0;
  for (; n < Math.min(crew(), first.length); n++) {
    const w = hand();
    if (!w) break;
    unpack(w, first[n], null, first.length);
  }
  // Those come one after the other, the nearest first. All at once they shared the line, a megabyte each, and arrived together when the last of them
  // did: a phone, which unpacks them one by one, had nothing to do until then. js/static.js has the line when the last is there.
  // One that hangs holds up the next for four seconds and no longer
  const line = new BroadcastChannel('squares'),
    all = [];
  let before = Promise.resolve();
  for (const k of first.slice(n)) {
    const got = before.then(() => grab(tileURL(k))).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))),
      done = got.catch(() => 0).then(() => line.postMessage(first.length)); // the worker asks again itself
    before = before.then(() => Promise.race([done, new Promise((ok) => setTimeout(ok, 4000))]));
    all.push(done);
    ahead.set(k, got);
  }
  Promise.all(all).then(() => line.close());
}
// among: how many come at the same time at the start, for js/static.js
let lastNo = 0;
function unpack(w, k, raw, among) {
  // A number, and not the square's name: one that is let go of while it is on its way may be asked for again, and of the same worker. The late half
  // was then taken for the whole, and the answer to the second question found nobody
  const no = ++lastNo;
  w.k = k;
  w.no = no;
  w.did = (w.did || 0) + 1;
  busy++;
  const f = {};
  files.set(k, f);
  (w.tiles ??= new Map()).set(no, f); // what it has begun and not finished
  w.postMessage({ id: k, no, url: tileURL(k), raw, soon: soon(k), among }, raw ? [raw] : []);
}
// Which of the sixteen cells of a square the first picture needs: those in sight and those near by, which throw shadows into it. The others
// come while it is being drawn, for they are half of the work and more; what stands further off than DEEP is a skyline over the roofs, as it is
// beyond the squares (Quarter.lacks). null: all of them
const DEEP = 3300;
let opening = null;
const facing = new V3();
// Where a jump ends it is those within CLOSE of the feet: there everything else follows at once
const CLOSE = 600;
let landedAt = -1e9;
let landing = null; // the place in the scene, as long as the screen of a jump stands
function soon(k) {
  if (landing) {
    const list = close(k);
    return list.length && list.length < 16 ? list : null;
  }
  const o = Q.early && home() && opening;
  if (!o) return null;
  const [a, b] = k.split('_').map(Number),
    wide = Math.cos(Math.min(1.5, Math.atan(0.6 * Math.max(innerWidth / innerHeight, 0.5)) + 0.3)), // a good deal wider than the picture
    list = [];
  for (let i = 0; i < 16; i++) {
    let yes = false;
    for (let j = 0; j < 36 && !yes; j++) {
      const x = GX + (a * 4 + (i % 4) + (j % 6) / 5) * S - o.x,
        z = -(GY + (b * 4 + (i >> 2) + Math.floor(j / 6) / 5) * S) - o.z,
        d = exact(x, z);
      yes = d < 1250 || (d < DEEP && x * o.dx + z * o.dz > d * wide);
    }
    if (yes) list.push(i);
  }
  return list.length && list.length < 16 ? list : null;
}
// the cells of a square within CLOSE of where a jump ends
function close(k) {
  const [a, b] = k.split('_').map(Number);
  return [...Array(16).keys()].filter((i) => {
    const x = GX + (a * 4 + (i % 4)) * S - landing.x,
      z = -(GY + (b * 4 + (i >> 2)) * S) - landing.z;
    return exact(Math.max(x, -x - S, 0), Math.max(-z, z - S, 0)) < CLOSE;
  });
}
/** The first picture is on its way: now for what it does not show */
export function rest() {
  opening = null;
  for (const w of workers) if (w.tiles?.size) w.postMessage({ rest: true });
}
let held = false, // the squares about the feet of whoever has jumped are still on their way: everything else waits
  streamed = 0,
  landed = 0, // when the eye last came down into the street
  dark = 0, // when Q.blind began
  taken = false, // did the last picture take in what had arrived?
  unsentFor = 0, // so many pictures nothing was sent ahead
  high = 0; // of the eye above the ground
/** How high the eye is above the ground under it, in metres: what decides how much detail is worth drawing */
export const alt = () => high;
// A scene is on: nothing comes, goes or is built but what the scene itself wants. Unless the camera flies far from where it began, or it never ends
let stood = null;
function still(eye) {
  if (stood?.on !== calm.on) stood = { on: calm.on, x: eye.x + O.x, z: eye.z + O.z };
  if (performance.now() - calm.on > calm.most || exact(eye.x + O.x - stood.x, eye.z + O.z - stood.z) > 300)
    return (buildLater(false), false);
  runJobs(3, eye);
  sendAhead(1e6);
  warm(1);
  for (const c of cells.values()) c.lod(eye);
  updateTrees(eye, camera, Q);
  updateLights(eye);
  streamed = performance.now();
  return true;
}
export function stream(eye, focus) {
  if (!index) return;
  if (!centred) recentre();
  centred = false;
  high = eye.y - land.at(eye.x, eye.z);
  if (calm.on && still(eye)) return;
  const zoom = Math.max(1, Math.min(2.2, 1.05 / Math.tan((camera.fov * Math.PI) / 360) / 2.6));
  LOD.value.set(90000, Q.mid * zoom, Q.near * zoom + high * 0.6, 0);
  TFAR.value = Q.trees * zoom + high * 0.8;
  const px = focus.x * 0.6 + eye.x * 0.4,
    pz = focus.z * 0.6 + eye.z * 0.4,
    all = Q.load + Math.min(high * Q.rise, Q.most),
    R = Q.early || Q.landing ? Math.min(Q.load, 3200) : all; // what is there already stays
  const want = [],
    call = (k, d) => wanted(d, R) && !files.has(k) && want.push([Math.max(0, d - HALF), k]);
  for (const k of index.files) {
    const [x, z] = fileXY(k);
    call(k, exact(x - px, z - pz));
  }
  around(px + O.x, -(pz + O.z), R + HALF, call);
  for (const [k, f] of files) {
    const [x, z] = fileXY(k);
    if (f.cells && past(exact(x - px, z - pz), Math.max(R, all))) drop(k, f);
  }
  if (!Q.early) ahead.clear();
  if (opening) {
    // whoever begins somewhere else, or looks another way, needs the squares whole
    const { x, z } = facing.set(0, 0, -1).applyQuaternion(camera.quaternion), // (its matrix is made anew only when something is drawn)
      l = exact(x, z) || 1;
    if (!Q.early || exact(eye.x - opening.x, eye.z - opening.z) > 200 || x * opening.dx + z * opening.dz < 0.95 * l) rest();
  }
  want.sort((a, b) => a[0] - b[0]);
  landing = Q.landing ? { x: px, z: pz } : null;
  hooks.landing = !!landing;
  if (landing) landedAt = performance.now();
  stat.want = want.length;
  stat.first = Math.max(stat.first, want.length + files.size); // some may be under way since before the first turn (fetchAhead)
  if (landing) {
    // where a jump ends the squares about the feet have the processor to themselves until their first cells are there
    const first = want.filter(([, k]) => close(k).length);
    held = !!first.length || [...files].some(([k, f]) => !f.cells && !f.err && close(k).length);
    if (held) want.splice(0, Infinity, ...first);
  } else held = false;
  while (want.length) {
    const w = hand();
    if (!w) break;
    const k = want.shift()[1],
      got = ahead.get(k);
    ahead.delete(k);
    if (!got) unpack(w, k);
    else {
      w.k = k; // taken, until the file is there
      files.set(k, {});
      const go = (raw) => unpack(w, k, raw);
      got.then(go, () => go());
    }
  }
  handOut();
  dismiss();
  // While somebody plays, what has arrived, what is to be built and what goes to the card do not all fall into the same picture: they take turns
  const t = performance.now(),
    plays = !Q.early && !Q.landing && !Q.blind && !awaited.at && !calm.dark,
    takes = !plays || !jobs.length || !(taken = !taken);
  while (takes && upl.length && performance.now() - t < (Q.early || Q.landing ? 60 : 5)) {
    const j = upl.shift();
    if (files.get(j.k) !== j.f) continue; // it was let go of before it had arrived
    const c = arrive(...j.a);
    c.early = true; // its viaducts wait until the far ones go, or two rows of piers stand side by side
    j.f.cells.push(c);
    j.part.cells.push(c);
    if (j.last) {
      const { cells: L, second } = j.part;
      for (const q of L) q.early = false;
      j.f.sheets ??= [];
      if (L.some((c) => c.raw.a || c.raw.poly)) j.f.sheets.push(new Blocks(L));
      if (L.some((c) => c.e)) j.f.sheets.push(new Slabs(L));
      if (L.some((c) => c.g)) j.f.sheets.push(new Streets(L, hilly(j.k)));
      far(j.k, false);
      if (!second) stat.files++;
      shadowsDirty();
    }
  }
  for (const q of quarters.values()) if (q.old) q.build();
  // Where pictures take long to draw, building gets its share of that time too, or a place would stand half built for minutes. While
  // somebody hangs in the air until their street is finished it is the same for every picture: they look on, and a share of long pictures makes them longer
  awaited.most = Q.slim ? 8 : 28; // (measured with tools/dev/hud/firststep.mjs: a phone is there no later with 8, a computer would be about 2 s later)
  // Whoever has just come down into the street looks round and sets off: for twenty seconds the picture counts for more than anything far off. (A share of
  // long pictures makes them longer: a laptop showed 8 to 10 a second.) And there the streets come before places one cannot see from them
  const now = performance.now(),
    low = !Q.early && !Q.blind && high < 40;
  if (!low || awaited.at) landed = now;
  // The way back from a scene into the game: the view turns, the cars drive on, and what was put aside comes back little by little
  const soft = plays && now - calm.over < 5000;
  const share = awaited.at
    ? awaited.most
    : Math.min(low && now - landed < 20000 ? 6 : 80, (now - streamed) * (waiting(eye, 3000) ? 0.2 : 0.1));
  streamed = now;
  // beneath a map that covers everything building gets nearly all of it, once the flight on that map is over
  if (!Q.blind) dark = now;
  const spent = () => plays && performance.now() - t;
  if (spent() < 4)
    runJobs(
      soft ? 2 : Math.max(Q.jobs, share, calm.dark || now - dark > 1800 ? 50 : 0),
      eye,
      Q.jobs >= 30,
      low ? 1500 : Infinity,
    ); // behind the loading screen the streets come first
  if (spent() < 6 || ++unsentFor > 3) {
    unsentFor = 0;
    sendAhead(soft ? 5e5 : Q.jobs > 5 ? 8e6 : 2e6);
    warm(soft ? 1 : Q.jobs > 5 ? 6 : 3);
  }
  for (const c of cells.values()) c.lod(eye);
  plans();
  updateTrees(eye, camera, Q);
  updateLights(eye);
  photoStream(px, pz, eye);
  // behind the loading screen of Bangkok line and processor belong to the city: the hills are far away, ten megabytes of them. Near the border
  // they come as soon as the first squares of the city are there
  if (!inside() && !town(eye) && !(Q.landing && street(eye)) && !(Q.early && home() && (stat.want || busy || !stat.files)))
    land.stream?.(eye, focus);
  // (the far view of the country needs seven megabytes of heights, and the hands that unpack the city)
  ownFar(eye, 26000);
  const sight = Q.near < 2000 ? 26000 : 1e9;
  if (!inside() && !town(eye) && !held) horizon(eye, sight, ask, beyond);
  else leave(eye, sight);
}
// Shops, pavements, roofs and crowds are laid out from the outlines of a cell, plan.g and plan.poly, when the eye comes near. Nobody asks
// for them further out, and those of all loaded cells are near a hundred megabytes: they are dropped there and unpacked again in time.
function plans() {
  const lack = new Map(),
    outer = [];
  for (const c of cells.values())
    if (c.full) {
      // (a tile of the country is emptier than Bangkok's, and laying its roads once more takes longer than its outlines are worth)
      if (!c.wild && c.d > Q.plan * 1.35 && !c.leaving) (outer.push(c), (c.leaving = true));
    } else if (c.d < Q.plan && !c.asked) {
      const k = (c.cx >> 2) + '_' + (c.cy >> 2);
      c.asked = true;
      (lack.get(k) || lack.set(k, []).get(k)).push(c);
    }
  // A job of the streets may still be about to read them: these are done one after the other, so this one comes when all of today's are over. (To wait
  // until nobody has any work kept them for good: a palace far away has some for as long as nobody comes near it)
  if (outer.length)
    jobs.push({
      f() {
        for (const c of outer) {
          c.leaving = false;
          if (!c.full || c.d <= Q.plan * 1.35) continue;
          c.plan.g = c.plan.poly = null;
          c.full = false;
        }
      },
    });
  for (const [k, L] of lack)
    ask({
      id: k,
      url: tileURL(k),
      only: L.map((c) => (c.cx & 3) + (c.cy & 3) * 4),
    }).then(({ plans: P, err }) => {
      if (err) return console.error('plan', k, err);
      L.forEach((c, i) => {
        c.asked = false;
        c.full = true;
        Object.assign(c.plan, P[i]);
      });
    });
}
/** Bangkok's ground or, elsewhere, the land with its photographed grounds can be shown */
export const dressed = () => home() || (land.dressed?.() ?? true);
/** How far the world stands round a place of the scene, 0 to 1: the land (not for whoever stands in Bangkok), the houses and streets within
 *  1.5 km, and the work still to be done near by. Asked for any place, also before the eye is there. For the screen of a far jump. */
export function stands({ x, z, y } = camera.position) {
  let all = 0,
    here = 0;
  const count = (k, d) => {
    if (d > HALF + 1500) return;
    all++;
    here += !!files.get(k)?.sheets;
  };
  for (const k of index?.files || []) {
    const [a, b] = fileXY(k);
    count(k, Math.max(Math.abs(a - x), Math.abs(b - z)));
  }
  around(x + O.x, -(z + O.z), HALF * 3, count);
  const built = all ? here / all : 1,
    work = built / (1 + left({ x, z }, 2000) / 30);
  return 0.5 * (street({ x, z, y }) ? 1 : (land.share?.(x, z) ?? 1)) + 0.4 * built + 0.1 * work;
}
/** how much waits for its shaders or for its first drawing: nothing of it is in the picture yet, or it will hold up the one it comes in with */
export const unready = () => wanting.size + queued.size + unused.length;
export const idle = () =>
  !queued.size &&
  !land.busy?.() &&
  !busy &&
  !upl.length &&
  !pbusy &&
  !atWork() &&
  !growing() &&
  !asks.length &&
  !workers.some((w) => w.k);
// The hands that unpack tiles and photographs. They hold on to a lot of memory, so they are sent home when there is nothing to do.
let most = 2,
  cap = 9,
  slack = 0; // when the last of them had work
// A visit begins with four squares, and with three hands everybody would wait for the fourth: one more behind the loading screen, but not on phones,
// which have less room
const crew = () => Math.min(cap, Q.early && most > 2 ? 4 : most);
/** At most so many of them, whatever the machine says about itself */
export const hands = (n) => (cap = n);
function hand() {
  let w = workers.find((w) => !w.k);
  if (w?.did > (Q.slim ? 0 : 4) && !w.tiles.size) {
    // a fresh one is quickly made, and what the old one has piled up, a hundred megabytes and more, goes with it
    w.terminate();
    workers.splice(workers.indexOf(w), 1);
    w = null;
  }
  return w || workers.length >= crew() ? w : another();
}
function another() {
  const w = new Worker(new URL('js/worker.js', document.baseURI), {
    type: 'module',
    name: Q.slim ? 'squares, phone' : 'squares',
  });
  w.onmessage = onTile;
  w.onerror = (e) => console.error('worker', e.message);
  workers.push(w);
  return w;
}
/** So many of them get up right away, while the page itself is still being set up: a browser starts one only when the page takes a breath */
export function wake(n) {
  slack = performance.now();
  while (workers.length < n) another();
}
// other work for them: ask(message) -> their answer
const asks = [];
const ask = (msg) => new Promise((got) => asks.push({ msg, got }));
function handOut() {
  while (asks.length) {
    const small = !!asks[0].msg.coarse,
      w = hand() || (small && workers.find((w) => w.k === 'small' && w.got.length < 3));
    if (!w) return;
    const { msg, got } = asks.shift();
    // The plainer shapes are worked out at one go, so a few of them may lie ready with a worker: a page that is busy looks after it only now and then
    w.k = small ? 'small' : 'ask';
    (w.got ??= []).push(got);
    w.postMessage(msg);
  }
}
function dismiss() {
  const t = performance.now();
  if (workers.some((w) => w.k || w.tiles?.size) || ahead.size)
    slack = t; // squares on their way will want them
  else if (workers.length && t - slack > 2000) workers.splice(0).forEach((w) => w.terminate());
}
function onTile(e) {
  const w = e.target,
    { id: k, no } = e.data;
  const f = no && w.tiles.get(no);
  if (!f) {
    const f = w.got.shift();
    if (!w.got.length) w.k = null;
    stat.bytes += e.data.bytes || 0;
    f(e.data);
    return;
  }
  // after the first part of a square the worker is free for another one: two workers would wait for ever with two squares half done
  const { which, more } = e.data;
  if (w.no === no) w.k = w.no = null;
  if (!more) (w.tiles.delete(no), busy--);
  else if (!opening) w.postMessage({ rest: true });
  if (e.data.err) {
    console.error('tile', k, e.data.err);
    f.err = true;
    return;
  }
  stat.bytes += e.data.bytes || 0;
  if (files.get(k) !== f) return; // let go of meanwhile
  const second = !!f.cells;
  f.cells ??= [];
  const [a, b] = k.split('_').map(Number);
  if (!e.data.cells.length) f.sheets = []; // nothing there
  f.lacks = more ? new Set([...Array(16).keys()].filter((i) => !which.includes(i))) : null;
  const part = { cells: [], second };
  e.data.cells.forEach((D, i, all) =>
    upl.push({ a: [a * 4 + (which[i] % 4), b * 4 + (which[i] >> 2), D], f, k, part, last: i === all.length - 1 }),
  );
}
// The worker counts in country metres: [x, y, z, strength] each
const settle = (q) => {
  if (q && !home()) for (let i = 0; i < q.length; i += 4) ((q[i] -= O.x), (q[i + 2] -= O.z));
};
const groups = new Map();
const far = (k, on) => {
  const { lacks = null } = files.get(k) || {}; // cells of it that are still to come: their houses stay (Quarter)
  (groups.get(k) || []).forEach((m) => {
    m.a.visible = on;
    if (m.b) m.b.visible = on;
    m.a.lacks = on ? null : lacks;
  });
};
export const farAdd = (k, m) => {
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(m);
  added?.push([k, m]);
};
let added = null; // what comes while beyond() is at work
// the far view of another part of the country, in ribbons measured from the middle of its frame (js/horizon.js). -> what takes it away
function beyond({ sky, major }, X, Z) {
  const of = `${X} ${Z} `,
    mine = (added = []);
  farSky(sky, of);
  const sheets = farRoads(major, X * 80000, Z * 80000, true);
  added = null;
  return () => takeAway(mine, sheets, (id) => id.startsWith(of));
}
function takeAway(mine, sheets, whose) {
  // a square on the edge of a frame has something of its neighbour as well, which stays
  for (const [k, m] of mine) {
    m.free?.();
    const L = groups.get(k);
    L.splice(L.indexOf(m), 1);
    if (!L.length) groups.delete(k);
  }
  for (const [id, q] of quarters) if (whose(id)) (q.free(), quarters.delete(id));
  for (const r of sheets) {
    r.free();
    sheetsFar.splice(sheetsFar.indexOf(r), 1);
    const i = lanes.indexOf(r.lay0);
    if (i >= 0) lanes.splice(i, 1);
  }
  shadowsDirty();
}
// Bangkok's own far view, from js/static.js. A phone lets go of it like that of any other frame when it is out of sight, some forty megabytes on
// the card, and has it made once more on the way back
const ours = { mine: [], sheets: [], parts: 0, worker: null };
export function farOwn({ sky, major }) {
  added = ours.mine;
  if (sky) farSky(sky);
  if (major) ours.sheets.push(...farRoads(major));
  added = null;
  ours.parts++;
}
function ownFar(eye, reach) {
  if (!Q.slim) return;
  const [E, N] = toCountry(eye.x, eye.z),
    d = frameOff(E, N, 0, 0);
  if (ours.parts > 1 && d > reach * FARKEEP) {
    takeAway(ours.mine, ours.sheets, (id) => !id.includes(' '));
    ours.mine = [];
    ours.sheets = [];
    ours.parts = 0;
    ours.gone = true;
  } else if (ours.gone && !ours.worker && d < reach && !Q.landing) {
    const w = (ours.worker = new Worker(new URL('js/static.js?far', document.baseURI), { type: 'module', name: 'static' })),
      done = () => {
        w.terminate();
        ours.worker = null;
        ours.gone = false;
      };
    w.onerror = (e) => (console.error('far view of Bangkok', e.message), done());
    w.onmessage = ({ data: D }) => {
      if (D.err) console.error('far view of Bangkok', D.err);
      if (D.sky || D.major) farOwn(D);
      else if (D.err) ours.parts++;
      if (ours.parts > 1) done();
    };
  }
}

// ---- photo ground: sharp tiles near the eye, a 5 km overview further out ----
const ptex = new Map();
let pbusy = 0;
// Photographs go to the graphics card packed, an eighth of the size (js/texels.js), where it can read that
let packs; // 'dxt', 'etc' or false
const packed = () =>
  (packs ??=
    typeof OffscreenCanvas !== 'undefined' &&
    (renderer.extensions.has('WEBGL_compressed_texture_s3tc')
      ? 'dxt'
      : renderer.extensions.has('WEBGL_compressed_texture_etc') && 'etc'));
// size: [width, height] to bring the picture to, best with many factors of two, or { step, half } (fitted in js/texels.js). now: do not wait for a free hand
export const loadPhoto = (u, crop, size, w = hand()) =>
  !packed() || !w
    ? loadTex(u, crop, size)
    : new Promise((ok, no) => {
        w.k = u;
        w.got = [
          ({ photo, err }) => {
            if (err) return no(err);
            const t = new THREE.CompressedTexture(
              photo,
              photo[0].width,
              photo[0].height,
              packs === 'dxt' ? THREE.RGB_S3TC_DXT1_Format : THREE.RGB_ETC2_Format,
            );
            t.anisotropy = 8;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            t.onUpdate = () => {
              t.mipmaps = [];
              t.onUpdate = null;
              for (const m of photo) scrap(m.data);
            };
            t.needsUpdate = true;
            ok(t);
          },
        ];
        w.postMessage({ photo: true, id: u, url: new URL(u, document.baseURI).href, crop, size, format: packs });
      });
const loadTex = (u, crop, size) => retry(() => openTex(u, crop, size));
async function openTex(u, crop, size) {
  const b = await blob(u);
  stat.bytes += b.size;
  const io = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  if (size && !Array.isArray(size)) {
    const whole = await createImageBitmap(b);
    size = fitted(size, whole.width, whole.height);
    whole.close();
  }
  if (size) Object.assign(io, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'medium' });
  const i = await (crop ? createImageBitmap(b, ...crop, io) : createImageBitmap(b, io)),
    t = new THREE.Texture(i);
  // the picture itself is not needed once the card has it
  t.onUpdate = () => {
    i.close();
    t.onUpdate = null;
  };
  t.flipY = false;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
export { loadTex };
// some tiles are packed four to an image: q{column pair}_{row pair}, north at the top
const quad = new Set(),
  photoFile = (k) => {
    if (k[0] === 'o' && Q.photo < 2048 && CITY.country) return [`${CITY.country}half/${k}.webp`]; // tools/half.py
    if (!quad.has(k)) return [`data/${k[0] === 'o' ? k : (syn.has(k) ? 's' : 'p') + k}.webp`];
    const [a, b] = k.split('_').map(Number);
    return [`data/q${a >> 1}_${b >> 1}.webp`, [(a & 1) * 2048, (1 - (b & 1)) * 2048, 2048, 2048]];
  };
// where a photograph lies: its middle in the scene, and its side
const photoAt = (k) => {
  const sz = k[0] === 'o' ? 5000 : S,
    [a, b] = k.replace('o', '').split('_').map(Number);
  return [GX + (a + 0.5) * sz, -(GY + (b + 0.5) * sz), sz];
};
let calls = 0,
  owed = false; // photographs are still to come
function photoStream(px, pz, eye) {
  if (!photos.size) return;
  // The opening flight sees no ground that a photograph would show: its first picture is the same with none of them and with six, which are up to
  // two and a half megabytes. They come right after it
  if (opening?.flight && Q.early && !Q.keen) return;
  // a look at all of them in every eighth picture will do, unless somebody waits for the first or some are still to come: only two are fetched
  // at a time, and where a picture takes long eight of them are an age
  if (!Q.early && !Q.landing && !Q.keen && !Q.blind && !owed && calls++ & 7) return;
  const near = Math.max(1500, Math.min(2600, high * 1.6));
  const want = [];
  for (const k of photos) {
    const big = k[0] === 'o',
      key = k,
      [x, z, sz] = photoAt(k);
    const d = Math.max(0, Math.max(Math.abs(x - px), Math.abs(z - pz)) - sz / 2),
      keep = big ? Q.wide : near,
      lim = Q.early || Q.landing ? (big ? 2500 : 700) : keep,
      h = ptex.get(key);
    if (d < lim && !(high > 3000 && !big)) {
      if (!h) want.push([big ? d - 9e4 : d, key]);
    } else if (h && h.t && d > keep * 1.4 + 300) {
      scene.remove(h.m);
      h.m.material.dispose();
      h.m.geometry.dispose();
      h.t.dispose();
      ptex.delete(key);
      bind();
    }
  }
  want.sort((a, b) => a[0] - b[0]);
  while (pbusy < 2 && want.length) {
    const w = packed() ? hand() : null;
    if (packed() && !w) break;
    const [, k] = want.shift();
    const h = {};
    ptex.set(k, h);
    pbusy++;
    const [url, crop] = photoFile(k);
    const size = Q.photo < 2048 ? [Q.photo, Q.photo] : null;
    loadPhoto(url, crop, size, w)
      .catch((e) => {
        if (!url.includes('half/') || !/ 404$/.test(e?.message || e)) throw e;
        return loadPhoto(`data/${k}.webp`, null, size); // whoever has not made the small ones
      })
      .then((t) => new Promise((ok) => later(() => ok((renderer.initTexture(t), t))))) // one a frame or so
      .then((t) => {
        const [x, z, sz] = photoAt(k);
        h.t = t;
        h.rect = [x - sz / 2, z - sz / 2, sz];
        const g = new THREE.PlaneGeometry(sz, sz).rotateX(-Math.PI / 2);
        const top = TOPMOST(k[0] === 'o' ? -14 : -15);
        const m = (h.m = new THREE.Mesh(
          g,
          mat(
            X.FLAT_VS,
            GROUND_F,
            {
              uCell: v(new V3(x, z, 0)), // (moved by shift())
              tGround: v(null),
              uGr: noPh,
              tPhoto: v(t),
              uPh: v(new V4(...h.rect.slice(0, 2), 1 / sz, 1)),
            },
            { ...NOTW, ...top?.with, ...(!within(x + O.x - sz / 2, -z - O.z - sz / 2, sz, BLEND) && { defines: { EDGE: 1 } }) },
          ),
        ));
        m.position.set(0, 0, 0);
        m.matrixAutoUpdate = false;
        m.geometry.boundingSphere = new THREE.Sphere(new V3(x, 0, z), sz * 0.72);
        m.renderOrder = top?.renderOrder ?? (k[0] === 'o' ? -8 : -7);
        scene.add(m);
        bind();
      })
      .catch((e) => {
        console.error('photo', k, e);
        if (!/ 404$/.test(e?.message || e)) setTimeout(() => ptex.get(k) === h && ptex.delete(k), 20000); // asked for once more
      })
      .finally(() => pbusy--);
  }
  owed = want.length > 0;
}
function bind() {
  for (const c of cells.values()) bindCell(c);
}
function bindCell(c) {
  const a = ptex.get(c.cx + '_' + c.cy),
    b = ptex.get('o' + (c.cx >> 2) + '_' + (c.cy >> 2)),
    h = a && a.t ? a : b && b.t ? b : null;
  c.photo(h && photos.has(c.cx + '_' + c.cy) ? h.t : null, h && h.rect, h === b);
}
export const rebind = bind;
// Phones draw Bangkok's grounds from the uppermost to the lowest, and each marks where it lies (64), so that no dot is painted that another
// ground hides: else the big picture, the sharper photographs and the hand-made ground would all be worked out in full, one over the other.
// The hand-made one (FIRST) lies over itself here and there, so it only marks. Its outline keeps the streets
// out (32) and is marked before anything else, for canals and pools lie open in it
export const FIRST = {
  stencilWrite: true,
  stencilRef: 96,
  stencilWriteMask: 96,
  stencilFunc: THREE.AlwaysStencilFunc,
  stencilZPass: THREE.ReplaceStencilOp,
};
const TOPMOST = (order) =>
  PHONE
    ? {
        renderOrder: order,
        with: {
          stencilWrite: true,
          stencilRef: 0,
          stencilFunc: THREE.EqualStencilFunc,
          stencilFuncMask: 65, // nor over the river
          stencilWriteMask: 64,
          stencilZPass: THREE.InvertStencilOp,
        },
      }
    : null;
// ground skips the river (stencil 1), water fills it
// (whoever asks for the river looks at its bit alone: the others belong to the grounds, above, and to js/mod/cables.js)
const NOTW = {
  stencilWrite: true,
  stencilRef: 1,
  stencilFuncMask: 1,
  stencilFunc: THREE.NotEqualStencilFunc,
  depthFunc: THREE.AlwaysDepth,
};

// ---- mirror for the river ----
// Is any water in sight? The card is asked each frame how much of the river's outline shows between the buildings, and answers a few
// frames later: without water in the picture the mirror, half of all the work along the river, is not drawn.
const probes = [];
let round = 0,
  wetAt = -99, // the last round that saw water: none so far, so that the first pictures of a place do not pay for a mirror nobody sees
  counts = 4; // from this round on it counts: in the first pictures much is missing yet that will hide the water
const stoodAt = new THREE.Vector3();
function probe(tops) {
  if (Q.keen) return;
  const m = mat(X.FLAT_VS, DEPTH, { uCell: ZERO }, { colorWrite: false, depthWrite: false, side: 2 }),
    gl = renderer.getContext();
  for (const g of tops) {
    const o = new THREE.Mesh(g, m);
    o.renderOrder = 1; // after everything solid
    o.matrixAutoUpdate = false;
    settled(o);
    o.layers.set(2); // not in the mirror itself
    let q = null,
      asked = -1;
    o.onBeforeRender = () => {
      if (asked >= 0 && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        if (asked >= counts && gl.getQueryParameter(q, gl.QUERY_RESULT)) wetAt = Math.max(wetAt, asked);
        asked = -1;
      }
      if (asked >= 0) return;
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, (q ??= gl.createQuery()));
      o.open = true;
    };
    o.onAfterRender = () => {
      if (!o.open) return;
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
      o.open = false;
      asked = round;
    };
    scene.add(o);
    probes.push(o);
  }
  camera.layers.enable(2);
}
const dry = () => probes.length > 0 && round - wetAt > 12;
let mirror,
  fresh = false, // it shows this place
  afloat = false, // the eye is lower than the street
  mcam = new THREE.PerspectiveCamera();
export const swims = { on: false }; // the player is in the water: js/play/index.js
const shores = [], // the outline of all water, by square
  banks = []; // river and canal walls, by square
export const WL = -1.6;
// Still water that wants a picture of what stands round it, as the river has: a place calls mirrorAt(id, { x, z, r, y }), metres of the
// scene, while it stands and mirrorAt(id) when it goes. One at a time, the nearest within 400 m. js/shade/mirror.js is for its shader
const ponds = new Map();
export const mirrorAt = (id, pond) => (pond ? ponds.set(id, { ...pond }) : ponds.delete(id));
hooks.shift.push((dx, dz) => ponds.forEach((p) => (p.spots || [p]).forEach((q) => ((q.x += dx), (q.z += dz)))));
const view = new THREE.Frustum(),
  sight = new THREE.Matrix4(),
  round_ = new THREE.Sphere();
function pondNear(e) {
  let best = null,
    at = 400;
  if (!ponds.size) return null;
  view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const look = (p, r, wide) => {
    const d = exact(p.x - e.x, p.z - e.z) - r,
      up = e.y - p.y;
    if (d >= at || up < 0.05 || up > 300) return;
    // behind the eye, or so flat that it is a line of three or four dots: nobody sees what it mirrors
    if (d > 0 && r && (up * 2 * r) / (d * (d + 2 * r)) < 0.004) return;
    round_.center.set(p.x, p.y, p.z);
    round_.radius = r || wide;
    if (d > 0 && !view.intersectsSphere(round_)) return;
    [best, at] = [p, d];
  };
  // of the land's water only single spots are known, some metres apart, more the further they are: how wide it is nobody has said
  for (const p of ponds.values())
    if (p.spots) for (const q of p.spots) look(q, 0, 4 + 0.3 * exact(q.x - e.x, q.z - e.z));
    else look(p, p.r);
  return best;
}
const plane = new V4(),
  corner = new V4();
// what lies under the water must not show in it, nor the water itself: the near plane of the picture is laid just over its surface
function clipBelow(cam, y) {
  const m = cam.projectionMatrix.elements,
    w = cam.matrixWorldInverse;
  // the camera is flipped, so that it looks up from below: what is above y is on the far side
  plane.set(0, 1, 0, -y - 0.015).applyMatrix4(back.copy(cam.matrixWorld).transpose());
  corner.set((Math.sign(plane.x) + m[8]) / m[0], (Math.sign(plane.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
  plane.multiplyScalar(2 / plane.dot(corner));
  m[2] = plane.x;
  m[6] = plane.y;
  m[10] = plane.z + 1;
  m[14] = plane.w;
}
// Does nobody miss this in the river's mirror? Far roads on pillars, stools and small signs are thinner than a ripple, and what rises less
// than about a degree stands behind the trees of the other bank. Blades of grass and lotus leaves lie level with the water
const LEVEL = /^(lumphini (turf|lotus|lotus far|ripples|mats|ground|lane))$/; // (and the boxes of air conditioners on a wall)
// For an eye near the water: what only stands far off, behind the trees and houses of the other bank, or is thin as a wire. Left out one by one at
// Lumphini's lake and by the river, day and night, none of it changed the picture: docs/thailand/fast/trees.md
const BEHIND = /^(road cables \d|transit far halls)$/,
  BLOCKS = /^(hero (solids|walls)|aphiwat far|stadium)$/; // whole districts and large buildings: only for water beside them
// metres over the map from the eye to the box round a shape
function gap(o, e) {
  const { boundingBox: b, boundingSphere: s } = o.geometry,
    x = o.matrix.elements[12] - e.x,
    z = o.matrix.elements[14] - e.z;
  if (!b) return s ? exact(s.center.x + x, s.center.z + z) - s.radius : 0;
  return exact(Math.max(b.min.x + x, 0, -b.max.x - x), Math.max(b.min.z + z, 0, -b.max.z - z));
}
function lost(o, e, level, pond) {
  if (LEVEL.test(o.name)) return true;
  if (e.y < 60) {
    if (BEHIND.test(o.name) || (BLOCKS.test(o.name) && gap(o, e) > (G.uNight.value > 0 ? 2500 : 500))) return true;
    if (o.name === 'far box' && G.uNight.value <= 0) return true; // at night their windows are the lights on the river
  }
  if (!pond && (o.name === 'far deck' || o.name === 'roadside' || o.across < 3)) return true; // round a pond they stand at its very edge
  const g = o.geometry,
    b = g?.boundingSphere,
    m = o.matrix.elements;
  if (!b || o.frustumCulled === false || o.isInstancedMesh) return false;
  const top = (g.isInstancedBufferGeometry || !g.boundingBox ? b.center.y + b.radius : g.boundingBox.max.y) + m[13] - level,
    off = exact(b.center.x + m[12] - e.x, b.center.z + m[14] - e.z) - b.radius;
  return off > 600 && top < off * 0.02;
}
function drawMirror(focus, cut) {
  const e = camera.position,
    // metres over the map from the eye to the middle of a shape, less its radius
    off = (b) => {
      const { center: c, radius } = b.geometry.boundingSphere,
        m = b.matrix.elements;
      return exact(c.x + m[12] - e.x, c.z + m[14] - e.z) - radius;
    };
  for (const b of banks) b.visible = e.y < 2500 && off(b) < 2000;
  // The river is cut out of the ground at the height of the street. Whoever swims looks from below that: then it is cut out on the water
  // itself, and the walls that rise from it are drawn whole.
  // (sooner when the player swims: a hand above that height the near plane would cut a hole into it)
  if (e.y < (swims.on ? 0.34 : 0.02) !== afloat) {
    afloat = !afloat;
    for (const b of [...shores, ...probes]) {
      b.position.y = b.matrix.elements[13] = afloat ? WL : 0;
      b.matrixWorldNeedsUpdate = true;
    }
    for (const b of banks) b.material.stencilFunc = afloat ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc;
  }
  if (e.y < 30 !== low || (low && exact(e.x + O.x - lowAt[0], e.z + O.z - lowAt[1]) > 500)) {
    low = e.y < 30;
    lowAt = [e.x + O.x, e.z + O.z];
    lanes.forEach((f) => f());
  }
  // from low down, water far away is thinner than a line
  const far = Math.min(24000, 1500 + 800 * Math.sqrt(Math.max(2, e.y - WL)));
  for (const b of shores) b.visible = off(b) < far;
  for (const b of probes) b.visible = off(b) < 5000;
  updateRiver(e, waterNear(focus, e));
  round++;
  if (cut && stoodAt.distanceTo(e) > 300) ((wetAt = -99), (counts = round + 4)); // somewhere else: here water has to show itself anew
  stoodAt.copy(e);
  const pond = pondNear(e);
  if (!Q.mirror || !(pond || (e.y < 1500 && waterNear(focus, e) && !dry()))) {
    RV.uRefl.value = 0;
    fresh = false;
    return;
  }
  // slower machines draw it every other frame: the ripples hide that, and it is looked up from where it was drawn
  if (fresh && !cut && Q.tier < 2 && round & 1) return;
  fresh = true;
  RV.uRefl.value = 1;
  RV.uLevel.value = pond ? pond.y : WL;
  FLIP.elements[13] = 2 * RV.uLevel.value;
  RV.uProj.value = camera.projectionMatrix.elements[5];
  mcam.projectionMatrix.copy(camera.projectionMatrix);
  mcam.matrixWorldAutoUpdate = false;
  mcam.matrixWorld.copy(camera.matrixWorld).premultiply(FLIP);
  mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
  RV.uRVP.value.multiplyMatrices(mcam.projectionMatrix, mcam.matrixWorldInverse);
  if (pond) clipBelow(mcam, pond.y);
  // Seen in a mirror every face would turn its back. The picture is drawn with left and right exchanged as well, so that all stays as it is;
  // materials set to the other side instead had a second program each, made in the middle of play. The shaders of the water know
  for (const i of [0, 4, 8, 12]) mcam.projectionMatrix.elements[i] *= -1;
  const hid = [];
  for (const o of scene.children)
    if (o.visible && (o.renderOrder < 0 || o.name === 'sea' || lost(o, e, RV.uLevel.value, pond))) {
      o.visible = false;
      hid.push(o);
    }
  const short = []; // lists that hold what is too small for the river as well: only their first part (js/pack.js)
  if (!pond)
    for (const o of scene.children)
      if (o.visible && o.few !== undefined)
        (short.push([o.geometry, o.geometry.instanceCount]), (o.geometry.instanceCount = o.few));
  posed(mcam, pond || true);
  mirrorTrees(true);
  RV.tRefl.value = null; // nothing may look at the picture while it is being drawn,
  RV.uRefl.value = -1; // and the water itself stays out of it
  renderer.setRenderTarget(mirror);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, mcam);
  mirrorTrees(false);
  hid.forEach((o) => (o.visible = true));
  for (const [g, n] of short) g.instanceCount = n;
  RV.tRefl.value = mirror.texture;
  RV.uRefl.value = 1;
}
function posed(cam, mirror) {
  cone.setFromProjectionMatrix(conePV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const c of cells.values()) c.pose(mirror);
  for (const f of files.values()) f.sheets?.forEach((q) => q.pose());
  thinOut(camera.position, mirror);
}
// what wide water looks like: said by the city, or seen from space (index.json: 0 to 255 on screen), or else a blue green sea
const wide = () => {
  const seen = index.water?.map((q) => Math.max((q / 255) ** 2.2, 0.006));
  return new V3(...(CITY.water || seen || [0.022, 0.062, 0.068]));
};
// coarse map of where wide water is, in squares of 600 m, so the mirror is only drawn when it can be seen: listed in data/index.json,
// or else taken from the course of the river
const wet = new Set();
const waterNear = (f, e) => {
  for (const [x, z] of [
    [f.x + O.x, f.z + O.z],
    [(f.x + e.x) / 2 + O.x, (f.z + e.z) / 2 + O.z],
    [e.x + O.x, e.z + O.z],
  ])
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) if (wet.has(Math.round(x / 600) + a + ',' + (Math.round(z / 600) + b))) return true;
  return false;
};
// is there river within some 300 m of this square?
const byRiver = (c) => {
  const x = CITY.grid.x + c.cx * S,
    z = -(CITY.grid.y + c.cy * S),
    g = (q) => Math.round(q / 600);
  for (let a = g(x - 200); a <= g(x + S + 200); a++)
    for (let b = g(z - S - 200); b <= g(z + 200); b++) if (wet.has(a + ',' + b)) return true;
  return false;
};
export const setRiver = (P) => P.forEach((p) => wet.add(Math.round(p[0] / 600) + ',' + Math.round(-p[1] / 600)));

// ---- set-up ----
let T = {},
  P = {},
  hist = 0,
  first = true;
export const forget = () => (first = true); // the picture has jumped: the antialiasing starts afresh
export const dbg = {
  get T() {
    return T;
  },
  get P() {
    return P;
  },
};
/** the view of the last picture: from the scene to the screen */
export { pvp as wasVP };
const pvp = new M4(),
  was = { eye: new V3(), look: new V3() },
  jit = new V2(),
  // the frame's own matrices, kept so that drawing leaves nothing to be cleared away
  vp = new M4(),
  ivp = new M4(),
  re = new M4(),
  spare = new M4(),
  rideRe = new M4(),
  back = new M4(),
  pm = new M4(),
  look = new V3(),
  px = new V2(),
  opx = new V2(),
  nf = new V2(),
  FLIP = new M4().set(1, 0, 0, 0, 0, -1, 0, 2 * WL, 0, 0, 1, 0, 0, 0, 0, 1),
  ctx = { vp, pvp, ivp, re, rideRe, px, opx, nf, pass };
const run = (stage, src) => {
  for (const p of hooks.pass[stage]) if (!p.on || p.on()) src = p.run(ctx, src) || src;
  return src;
};
/** listed(): called once it is known which squares there are, long before the engine stands */
export async function init(canvas, small, listed) {
  // Right after a crash, or with many tabs open, a browser may refuse the first time and agree a moment later
  for (let i = 0; !renderer; i++)
    try {
      const powerPreference = i ? 'default' : 'high-performance';
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference, stencil: false, depth: false });
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  unbind(renderer.getContext());
  layout(renderer.getContext());
  if (!Q.keen) terse(renderer.getContext());
  learn(renderer.getContext());
  turns.on = Q.slim;
  // for a while after a jump the squares and the land round the feet come before the rails, the roadside and the people's clothes
  turns.first = () => performance.now() - landedAt < 15000 && (workers.some((w) => w.k || w.tiles?.size) || !!land.busy?.());
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.sortObjects = true;
  scene = new THREE.Scene();
  shadowScene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = shadowScene.matrixWorldAutoUpdate = true;
  camera = new THREE.PerspectiveCamera(42, 1, 1, 80000);
  camera.name = 'main';
  mcam.name = 'mirror';
  fsCam.name = 'screen';
  if (/[?&]stats\b/.test(location.search)) {
    stats = await import('./stats.js');
    stats.watch({ renderer, scenes: [scene, shadowScene] });
  }
  G.tNoise.value = noiseTex();
  initSky(small);
  initTrees(
    { mat, add, kill, scene, shadowScene, renderer, loadTex, shadowsDirty, TFAR },
    matchMedia('(pointer:coarse)').matches,
  );
  [index] = await Promise.all([grab('data/index.json').then((r) => r.json()), begin()]);
  most = small || !Q.mirror ? 2 : Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
  listed?.();
  await land.init?.({ E: ME, G });
  initShadows();
  initShafts();
  await skyReady();
  setHour(hour);
  P.ao = post(X.AO_FS, {
    tD: v(0),
    tC: v(0),
    uPx: v(new V2()),
    uNF: v(new V2()),
    uPr: v(new V4()),
    uN: v(new V2(2, 4)),
    uFrame: G.uFrame,
    uEx: v(1),
  });
  P.aob = post(X.AOB_FS, { tA: v(0), uPx: v(new V2()) });
  P.fog = post(X.FOG_FS, {
    ...AIR,
    tC: v(0),
    tD: v(0),
    tA: v(0),
    tNoise: G.tNoise,
    uMoon: sky.uMoon,
    uTime: G.uTime,
    tSky: G.tSky,
    uR: v(new V3()),
    uU: v(new V3()),
    uF: v(new V3()),
    uCam: G.uCam,
    uSun: G.uSun,
    uSunCol: G.uSunCol,
    uRain: G.uRain,
    uPx: v(new V2()),
    uNF: v(new V2()),
    uNight: G.uNight,
  });
  const t2 = PHONE && { tM0: v(0), tM1: v(0), tM2: v(0) }; // see AROUND_FS
  if (t2) P.around = post(X.AROUND_FS, { tC: v(0), tD: v(0) }, { glslVersion: THREE.GLSL3 });
  P.taa = post(t2 ? X.TAA2_FS : X.TAA_FS, {
    ...t2,
    tC: v(0),
    tH: v(0),
    tD: v(0),
    tM: v(0),
    uRe: v(new M4()),
    uRide: v(new M4()),
    uPx: v(new V2()),
    uJ: v(new V2()),
    uHx: v(new V2()),
    uUp: v(1),
    uN: v(0),
    uStill: v(0),
  });
  P.keep = post(X.KEEP_FS, { tH: v(0) });
  P.plain = post(X.PLAIN_FS, { tC: v(0), uEx: v(1) });
  for (const k in P) P[k].name = k;
  P.plain.last = true;
  initLights();
  if (country.on) {
    // what lies beyond the border is the country's now (js/border.js)
    const inside = (is, n) => (k) =>
      is(
        ...k
          .replace('o', '')
          .split('_')
          .map((q) => Math.floor(q / (k[0] === 'o' ? 1 : n))),
      );
    index.files = index.files.filter(inside(own, 1));
    for (const k of ['photo', 'syn', 'quad']) index[k] = index[k]?.filter(inside(flat, 4));
  }
  for (const k of index.photo || []) photos.add(k);
  for (const k of index.syn || []) {
    photos.add(k);
    syn.add(k);
  }
  for (const k of index.quad || []) quad.add(k);
  for (const k of index.wet || []) wet.add(k);
}
// ---- when the viewer leaves the frame ----
// Graphics cards count in short numbers, so the scene is measured from a point that is never far from the eye (js/land/frame.js). When that
// point changes everything in the scene is told its new place, in one go and between two pictures: nobody sees it. What was made by hand
// for Bangkok stays behind, out of the scene, and is there again on return.
let centred = false; // recentre() has been called since the last stream()
const parked = new Map([
  ['scene', []],
  ['shade', []],
]);
function park() {
  for (const [k, S] of [
    ['scene', scene],
    ['shade', shadowScene],
  ]) {
    const list = parked.get(k);
    if (home()) {
      for (const o of list) if (o.userData.stays) S.children.push(o);
      parked.set(k, []);
    } else if (S.children.some((o) => o.userData.stays)) {
      list.push(...S.children.filter((o) => o.userData.stays));
      S.children = S.children.filter((o) => !o.userData.stays);
    }
  }
}
/** Call first thing in a frame: changes the frame if the eye has left it */
export function recentre() {
  centred = true;
  const e = camera.position,
    to = leaving(e.x, e.z);
  if (!to) return !home() && scene.children.length !== seenIn && park();
  // work that has been queued remembers places in the old frame: wait for a quiet moment, or finish it if there is no time for that
  const plain = jobs.some((j) => !j.of);
  if (!to.hard && (plain || upl.length)) return;
  if (to.hard) {
    // so far out that most of what stands here is of no more use
    const reach = Q.load + 20000;
    for (const [k, f] of files) {
      const [x, z] = fileXY(k);
      if (f.cells && exact(x - e.x, z - e.z) > reach) drop(k, f);
    }
    runPlain();
  }
  shift(to.x, to.z);
}
let seenIn = 0;
/** Measures the scene from another point, multiples of 80 km. recentre() does it in time; from outside only for tests */
export function shift(ox, oz) {
  const dx = O.x - ox,
    dz = O.z - oz;
  O.x = ox;
  O.z = oz;
  G.uO.value.set(ox, oz);
  GX += dx;
  GY -= dz;
  for (const c of cells.values()) c.move(dx, dz);
  for (const f of files.values()) f.sheets?.forEach((q) => q.move(dx, dz));
  for (const q of quarters.values()) q.move(dx, dz);
  for (const o of [...sheetsFar, ...lampSet.map((m) => ({ move: (x, z) => slide(m, x, z) }))]) o.move(dx, dz);
  for (const b of new Set([...shores, ...banks, ...probes, ...soils])) slide(b, dx, dz);
  if (big) slide(big, dx, dz);
  for (const m of soils) {
    const { uGr } = m.material.uniforms;
    uGr.value.x += dx;
    uGr.value.y += dz;
  }
  for (const h of ptex.values())
    if (h.m) {
      const { uPh } = h.m.material.uniforms;
      slide(h.m, dx, dz);
      uPh.value.x += dx;
      uPh.value.y += dz;
      h.rect[0] += dx;
      h.rect[1] += dz;
    }
  // the eye, and what is remembered of the last picture
  camera.position.x += dx;
  camera.position.z += dz;
  was.eye.x += dx;
  was.eye.z += dz;
  pvp.multiply(spare.makeTranslation(-dx, 0, -dz));
  fresh = false;
  park();
  seenIn = scene.children.length;
  for (const f of hooks.shift) f(dx, dz);
  shadowsDirty();
}
// ---- landmarks and the ordinary temples ----
const LMF = COMMON + LM_FS,
  LMD = DEPTH;
let lmM, lmD;
export function landmark(L) {
  const b = new Build();
  L.f(b);
  const g = b.geo();
  lmM ??= mat(LM_VS, LMF, {}, { side: 2 });
  lmD ??= mat(LM_VS, LMD, {}, { side: 2 });
  const o = thin(stay(frugal(g), lmM, lmD, 0, 'landmark'));
  o.keen = 0.5; // few, and looked at closely: their crowns must not shift by even a pixel
  shadowsDirty();
  return o;
}
const RES = v(new V2(1, 1));
export const LHAZE = v(0); // how thick the air is, 0..1, for haloes; follows weather.now.haze
let lampM;
export function lamps(p, c, pa, ca) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pa || new THREE.BufferAttribute(p, 3));
  g.setAttribute('aL', ca || new THREE.BufferAttribute(c, 3));
  g.computeBoundingSphere();
  lampM ??= new THREE.ShaderMaterial({
    vertexShader: X.LAMP_VS,
    fragmentShader: X.LAMP_FS,
    uniforms: { uEye: G.uEye, uNight: G.uNight, uRain: G.uRain, uWet: G.uWet, uTime: G.uTime, uHaze: LHAZE, uRes: RES, uO: G.uO },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const m = new THREE.Points(g, lampM);
  m.matrixAutoUpdate = false;
  m.renderOrder = 5;
  scene.add(settled(m));
  lampSet.push(m);
  return m;
}
const lampSet = [];
// far stand-ins, one set per 5 km file, hidden once the detailed tile is in. Four files are drawn together, to save calls
const quarters = new Map();
class Quarter {
  // n: how many files across, i, j: counted in such squares
  constructor(i, j, n = 2) {
    const x = GX + i * n * 5000,
      z = -(GY + j * n * 5000);
    this.n = n;
    this.sets = [];
    this.room = new THREE.Box3(); // nothing built yet: the page may measure anew before that
    this.u = {
      uCell: v(new V3(x, z, n * 5000)),
      tPhoto: noTex,
      uPh: noPh,
      uCnt: v(new V3()),
      uLod: LOD,
      uAway: away,
      tNear: noTex,
      uNear: v(0),
    };
  }
  put(k, D) {
    const [i, j] = k.split('_').map(Number),
      [x, z] = fileXY(k),
      [lo, hi] = D.ag ? span(D.ag) : [0, 0],
      most = D.b.reduce((h, v, k) => (k % 4 === 1 && v > h ? v : h), 0), // the tallest house
      s = {
        D,
        i,
        j,
        on: true,
        lacks: null,
        box: new THREE.Box3(new V3(x - 2700, lo - 50, z - 2700), new V3(x + 2700, hi + 15 + most / 20, z + 2700)),
      };
    // places within the file become places within the square
    const { n } = this,
      part = 65535 / n;
    for (let q = 0; q < D.a.length; q += 4) {
      D.a[q] = D.a[q] / n + (i & (n - 1)) * part;
      D.a[q + 1] = D.a[q + 1] / n + (j & (n - 1)) * part;
    }
    this.sets.push(s);
    this.old = true;
    const show = (on) => {
      s.on = on;
      this.old = true;
    };
    return {
      a: {
        set visible(on) {
          show(on);
        },
        // hidden but for the houses in these cells of the square
        set lacks(cells) {
          s.lacks = cells;
        },
      },
    };
  }
  // the houses of a set in the cells that are still to come
  left({ D, lacks, i, j }) {
    const { n } = this,
      cell = (v, o) => Math.min(3, Math.floor(((v / 65535) * n - (o & (n - 1))) * 4)),
      a = [],
      b = [];
    for (let q = 0; q < D.a.length; q += 4)
      if (lacks.has(cell(D.a[q], i) + 4 * cell(D.a[q + 1], j))) {
        a.push(...D.a.subarray(q, q + 4));
        b.push(...D.b.subarray(q, q + 4));
      }
    return { a, b };
  }
  move(dx, dz) {
    this.u.uCell.value.x += dx;
    this.u.uCell.value.y += dz;
    // the room is measured when it is built, and that may still be to come
    for (const { box } of this.room ? [...this.sets, { box: this.room }] : this.sets)
      for (const p of [box.min, box.max]) ((p.x += dx), (p.z += dz));
    const c = this.o?.g.boundingSphere.center;
    if (c) ((c.x += dx), (c.z += dz));
  }
  build() {
    this.old = false;
    const L = this.sets.flatMap((s) => (s.on ? s : s.lacks ? { ...s, D: this.left(s) } : [])),
      n = L.reduce((n, s) => n + s.D.a.length, 0),
      room = (this.room = new THREE.Box3()),
      at = { aA: new Uint16Array(n), aB: new Uint16Array(n) };
    if (L.some((s) => s.D.ag)) at.aG = new Float32Array(n / 2);
    let i = 0;
    for (const { D, box } of L) {
      at.aA.set(D.a, i);
      at.aB.set(D.b, i);
      if (D.ag) at.aG.set(D.ag, i / 2);
      i += D.a.length;
      room.union(box);
    }
    this.o?.g.dispose();
    if (n) {
      const g = frugal(inst(boxG, at, n / 4, room.getBoundingSphere(new THREE.Sphere())), true);
      this.u.uCnt.value.setScalar(n / 4);
      // (both sides, as the houses near by: with one side only it would be a program of its own, the largest there is, made for nothing)
      this.o ??= add(g, mat(BOX_VS, FS, this.u, { side: 2 }), mat(BOX_VS, DEPTH, this.u), 0, 'far box');
      this.o.g = this.o.a.geometry = this.o.b.geometry = g;
    }
    if (this.o) this.o.a.visible = this.o.b.visible = n > 0;
  }
  free() {
    if (!this.o) return;
    scene.remove(this.o.a);
    shadowScene.remove(this.o.b);
    this.o.g.dispose();
    this.o.a.material.dispose();
    this.o.b.material.dispose();
  }
}
const span = (ag) => {
  let lo = 1e9,
    hi = -1e9;
  for (let i = 0; i < ag.length; i += 2) ((lo = Math.min(lo, ag[i] - ag[i + 1])), (hi = Math.max(hi, ag[i])));
  return [lo, hi];
};
// of: the frame of the country they belong to, '' for Bangkok's own; those are drawn sixteen files at a time, for they are thinly spread
export function farSky(o, of = '') {
  const s = of ? 2 : 1;
  for (const k in o) {
    const [x, z] = fileXY(k),
      [i, j] = k.split('_').map((q) => q >> s),
      id = of + i + '_' + j;
    for (const f of hooks.data) f(o[k], x - 2500, z + 2500, 5000, k);
    if (!quarters.has(id)) quarters.set(id, new Quarter(i, j, 1 << s));
    farAdd(k, quarters.get(id).put(k, { a: o[k].a, b: o[k].b, ag: o[k].ag }));
    if (files.get(k)?.cells) far(k, false);
  }
  shadowsDirty();
}
// Roads of four files in one shape. The flat ones begin 6 km away: from near the ground they are not there
const lanes = [],
  sheetsFar = [],
  none = [0, 0, 0, 0];
let low = false,
  lowAt = [0, 0];
function farSheet(L, name, m, ro, x, z) {
  const all = joined(L.map((q) => q.D)),
    up = name === 'far deck' && L.every((q) => q.D?.up) && L.map((q) => q.D.up); // js/static.js has worked them out already
  // joined they are copies: the pieces themselves go, 29 MB of Bangkok's
  for (const q of L) {
    if (q.D) [q.D.p, q.D.n, q.D.a, q.D.i].forEach(scrap);
    q.D = null;
  }
  if (up) {
    const n = new Int8Array(up.reduce((k, q) => k + q.length, 0));
    up.reduce((k, q) => (n.set(q, k), k + q.length), 0);
    up.forEach(scrap);
    all.g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
  } else if (name === 'far deck') {
    all.g.computeVertexNormals();
    const n = all.g.attributes.normal.array;
    all.g.setAttribute('normal', new THREE.BufferAttribute(...pack([n, 3, false], 'normal')));
    scrap(n);
  }
  const runs = new Runs(all, m, ro, name),
    on = L.map(() => 1),
    seen = new Int8Array(L.length),
    // from the street a road on pillars seven kilometres off is thinner than two dots, and there are houses in between
    near = ({ k }) => {
      const [a, b] = fileXY(k);
      return exact(a - camera.position.x, b - camera.position.z) < 7000 + HALF;
    },
    lay = () => {
      if (name === 'far road' || !low) return runs.lay(low ? none : on);
      L.forEach((q, i) => (seen[i] = on[i] && +near(q)));
      runs.lay(seen);
    };
  lay();
  sheetsFar.push(runs);
  runs.list.forEach((o) => slide(settled(o), x, z));
  lanes.push((runs.lay0 = lay));
  L.forEach(({ k }, i) =>
    farAdd(k, {
      a: {
        set visible(yes) {
          on[i] = +yes;
          lay();
        },
      },
    }),
  );
  return runs;
}
// x, z: where their 0, 0 lies in the country (east, south). wild: they are not Bangkok's, and the ground there need not be level
export function farRoads(o, x = 0, z = 0, wild = false) {
  const sheets = [],
    u = { uCell: ZERO, uPh: wild ? v(new V4(RAILS, 0, 0, -1)) : noPh, tPhoto: noTex, ...(wild ? { uPull: v(PULL) } : flatly) },
    fours = { g: new Map(), d: new Map() };
  for (const k in o)
    for (const s in fours) {
      const id = k.split('_').map((q) => q >> (wild ? 2 : 1)) + '';
      if (!o[k][s]) continue;
      if (!fours[s].has(id)) fours[s].set(id, []);
      fours[s].get(id).push({ k, D: { ...o[k][s], n: null } });
      o[k][s] = null;
    }
  const road = mat(X.ROAD_VS, ROAD_F, u, wild ? { ...ROADO, depthTest: true } : { ...ROADO, ...outside() }),
    deck = mat(X.DECK_VS, DECK_F, u, { side: 2 });
  if (!wild) laneM = road;
  for (const L of fours.g.values()) sheets.push(farSheet(L, 'far road', road, -5, x, z));
  for (const L of fours.d.values()) sheets.push(farSheet(L, 'far deck', deck, 0, x, z));
  for (const k in o) if (files.get(k)?.cells) far(k, false);
  return sheets;
}
const RAILS = 1400; // js/th/transit lays its tracks round the eye a little further than this
let big = null; // the wide water under all of Bangkok's rivers
const soils = [];
// sharper pictures for the same ground
export function reground(list) {
  list.forEach((t, i) => {
    if (!t || !soils[i]) return;
    const u = soils[i].material.uniforms.tGround,
      old = u.value;
    renderer.initTexture(t);
    u.value = t;
    soils[i].lacks = false;
    old?.dispose();
  });
}
// what the ground looks like where there is no picture of it
const earth = () => {
  const t = new THREE.DataTexture(new Uint8Array([112, 110, 98, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
// level ground over rectangles [west, north, east, south], its corners measured from `mid`. Cut into squares: a single 100 km triangle
// underfoot loses its depth at some camera angles and hides everything below the horizon
function carpet(rects, mid, step) {
  const p = [],
    at = [];
  for (const [a, b, c, d] of rects) {
    if (c <= a || d <= b) continue;
    const nx = Math.ceil((c - a) / step - 0.01),
      nz = Math.ceil((d - b) / step - 0.01),
      o = p.length / 3;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) p.push(a + ((c - a) * i) / nx - mid.x, 0, b + ((d - b) * j) / nz - mid.y);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const q = o + j * (nx + 1) + i;
        at.push(q, q + nx + 1, q + 1, q + nx + 1, q + nx + 2, q + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(at), 1));
  return g;
}
export function ground(list) {
  for (const [picture, x, z, w, h, ro] of list) {
    const t = picture || earth();
    const top = TOPMOST(-12 - ro * 0.1);
    const more = ro ? 0 : 60000,
      all = [x - more, z - more, x + w + more, z + h + more],
      u = {
        uCell: v(new V3(x + w / 2, z + h / 2, 0)),
        tGround: v(t),
        uGr: v(new V4(x, z, 1 / w, 1 / h)),
        tPhoto: v(null),
        uPh: noPh,
      };
    const o = { ...NOTW, ...top?.with, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }, // under the country's ground where the two lie at one height
      lay = (rects, defines) => {
        const m = new THREE.Mesh(
          carpet(rects, u.uCell.value, (w + 2 * more) / 40),
          mat(X.FLAT_VS, GROUND_F, u, { ...o, ...(defines && { defines }) }),
        );
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        m.renderOrder = top?.renderOrder ?? -10 + ro;
        return m;
      };
    let m;
    if (PHONE) {
      // Bangkok's own part apart from what lies round it (see EDGE in js/shade/ground.js)
      const [W, N, E, S] = all,
        [a, b, c, d] = [Math.max(W, OLD.west), Math.max(N, -OLD.north), Math.min(E, OLD.east), Math.min(S, -OLD.south)];
      m = lay([[a, b, c, d]]);
      m.add(lay([[W, N, E, b], [W, d, E, S], [W, b, a, d], [c, b, E, d]], { EDGE: 1 })); // prettier-ignore
    } else m = lay([all]);
    m.lacks = !picture && !!ro; // the sharp one may still come: reground()
    m.visible = !m.lacks;
    settled(m);
    u.uGr.value.x -= O.x;
    u.uGr.value.y -= O.z;
    scene.add(m);
    soils.push(m);
  }
}
export function water({ top, bank, quay }) {
  for (const f of hooks.water) f({ top, bank, quay }); // before the arrays go to the graphics card
  const inW = { stencilWrite: true, stencilRef: 1, stencilFuncMask: 1, stencilFunc: THREE.EqualStencilFunc, side: 2 },
    mm = mat(
      X.FLAT_VS,
      DEPTH,
      { uCell: ZERO },
      {
        colorWrite: false,
        depthWrite: false,
        depthTest: false,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilZPass: THREE.ReplaceStencilOp,
        stencilZFail: THREE.ReplaceStencilOp,
        side: 2,
      },
    ),
    bm = mat(X.BANK_VS, COMMON + X.BANK_FS, {}, inW),
    put = (g, m, ro) => {
      const o = new THREE.Mesh(g, m);
      o.renderOrder = ro;
      o.matrixAutoUpdate = false;
      scene.add(settled(o));
      return o;
    },
    geo = (q) => {
      const g = plain(q, null);
      if (q.u) g.setAttribute('aU', new THREE.BufferAttribute(q.u, 1));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      return frugal(g, true); // whoever read them above has copies
    },
    tops = top.map(geo);
  for (const g of tops) shores.push(put(g, mm, -20));
  probe(tops);
  for (const q of bank) banks.push(put(geo(q), bm, -6));
  for (const b of banks) b.name = 'bank';
  big = put(
    new THREE.PlaneGeometry(160000, 160000, 40, 40).rotateX(-Math.PI / 2).translate(0, WL, 0),
    mat(
      X.FLAT_VS,
      COMMON + X.WATER_FS,
      { uCell: ZERO, uOpen: v(wide()), ...RV, ...RIVER },
      { ...inW, depthFunc: THREE.AlwaysDepth },
    ),
    -6.5,
  );
  big.frustumCulled = false;
  initRiver(tops, quay);
}
let shape = 0; // of the page, as it was measured last
/** w, h: of the page. If only the sharpness changes (js/govern.js), the picture gathered so far goes over into the new size: nobody sees the change,
 *  and shadows, mirrors and haze need not begin anew */
export function resize(w, h) {
  const old = !first && P.keep && Q.taa && Math.abs(w / h - shape) < 1e-4 ? T[hist ? 'a' : 'b'] : null;
  shape = w / h;
  const W = Math.max(2, Math.round(w * Q.scale)),
    H = Math.max(2, Math.round(h * Q.scale)),
    up = Q.out > Q.scale * 1.05,
    OW = up ? Math.round(w * Q.out) : W,
    OH = up ? Math.round(h * Q.out) : H;
  renderer.setPixelRatio(1);
  renderer.setSize(OW, OH, false);
  camera.aspect = w / h;
  for (const k in T) if (T[k] !== old) T[k].dispose?.();
  T.w = W;
  T.h = H;
  T.ow = OW;
  T.oh = OH;
  RES.value.set(W, H);
  const dt = new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type);
  dt.format = THREE.DepthStencilFormat;
  dt.minFilter = dt.magFilter = THREE.NearestFilter;
  T.main = rt(W, H, { depthBuffer: true, stencilBuffer: true, depthTexture: dt });
  T.fog = rt(W, H);
  if (PHONE) T.around = rt(W, H, { count: 3, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  T.a = rt(OW, OH);
  T.b = rt(OW, OH);
  if (old) {
    P.keep.uniforms.tH.value = old.texture;
    pass(P.keep, T[hist ? 'a' : 'b']);
    old.dispose();
  }
  const w2 = Math.ceil(W / 2),
    h2 = Math.ceil(H / 2);
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  T.ao0 = rt(w2, h2, near);
  T.ao = rt(w2, h2, near);
  for (const f of hooks.resize) f(W, H, rt, OW, OH);
  mirror?.dispose();
  fresh = false;
  mirror = rt(w2, h2, { depthBuffer: true });
  first ||= !old;
}
const HAL = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};
export let moved = 0;
// What stands between the finished scene and the screen. js/mod/lens.js fits the film camera here.
export const camlens = { finish: null };
let unseen = false; // the last one was not drawn (Q.blind)
export function frame(dt, focus, dist) {
  const e = camera.position,
    U = G;
  U.uTime.value += dt;
  U.uFrame.value++;
  U.uCam.value.copy(e);
  U.uEye.value.copy(e);
  sheetFrom(e);
  renderer.info.reset();
  sparing(renderer);
  stats?.tick();
  high = e.y - land.at(e.x, e.z);
  if (country.on && streetM) {
    const [E, N] = toCountry(e.x, e.z),
      off = exact(Math.max(0, GRID.west - E, E - GRID.east), Math.max(0, GRID.south - N, N - GRID.north)), // of Bangkok's map
      out = off > 0;
    flatly.uPull.value = out ? PULL : 0;
    for (const m of [...streetM, laneM]) if (m) m.depthTest = out;
    // the plain round the city stands in for land that is not there. Where there is some it is not missed, and one sees further
    for (const m of soils) m.visible = !m.lacks && (!land.on || off < 60000);
    const k = land.on ? Math.min(1, off / 12000) : 0;
    AIR.uEdge?.value.set(7000 + 38000 * k, 15000 + 20000 * k);
  }
  camera.near = Math.max(
    camera.closest || 0.5,
    Math.min(30, Math.min(high, dist, Math.max(0, e.y - ((country.on && land.water?.(e.x, e.z)) || 0))) * 0.06),
  ); // (over deep water the surface is nearer than the bed, also on a lake in the hills)
  camera.far = 90000;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  lookRound();
  showTemples(e, T.h);
  skyStep(dt);
  vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  let mv = 0;
  for (let i = 0; i < 16; i++) mv += Math.abs(vp.elements[i] - pvp.elements[i]);
  moved = mv;
  // the view has jumped rather than travelled: nothing remembered from the last frame is of use
  camera.getWorldDirection(look);
  const cut = first || unseen || e.distanceTo(was.eye) > Math.max(40, dist * 0.5) || look.dot(was.look) < 0.8;
  was.eye.copy(e);
  was.look.copy(look);
  if (cut) for (const f of hooks.cut) f(e);
  for (const f of hooks.draw) f(dt);
  if ((unseen = Q.blind)) {
    // the land chooses its squares, and the shaders of what has come are made ready, so that the first picture after this has them all
    posed(camera, false);
    land.draw?.({ renderer, camera, focus, dist });
    prepare();
    prime(12);
    return 0;
  }
  stat.drawn = (stat.drawn || 0) + 1;
  const nsh = shadows(focus, dist, dt, (cut && !first) || dt < 0.002);
  for (const m of lampSet) m.visible = G.uNight.value > 0.02;
  drawMirror(focus, cut || Q.keen);
  const up = T.ow / T.w,
    n = Q.taa ? (U.uFrame.value % (up > 1 ? 32 : 16)) + 1 : 0;
  pm.copy(camera.projectionMatrix);
  jit.set(n ? HAL(n, 2) - 0.5 : 0, n ? HAL(n, 3) - 0.5 : 0); // in pixels
  camera.projectionMatrix.elements[8] += (jit.x * 2) / T.w;
  camera.projectionMatrix.elements[9] += (jit.y * 2) / T.h;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  ivp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  behind.look(camera);
  posed(camera, false);
  for (const f of hooks.under) f(e);
  land.draw?.({ renderer, camera, focus, dist });
  for (const q of quarters.values()) if (q.o) behind.drop(q.o.a, q.room);
  for (const o of shores.concat(banks))
    behind.drop(o, o.geometry.boundingBox, o.matrixWorld.elements[12], o.matrixWorld.elements[14]);
  renderer.setRenderTarget(T.main);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.render(scene, camera);
  behind.done();
  stat.calls = renderer.info.render.calls;
  stat.tris = renderer.info.render.triangles;
  px.set(1 / T.w, 1 / T.h);
  opx.set(1 / T.ow, 1 / T.oh);
  nf.set(camera.near, camera.far);
  const D = T.main.depthTexture,
    ty = Math.tan((camera.fov * Math.PI) / 360);
  let u = P.ao.uniforms;
  u.tD.value = D;
  u.uPx.value.copy(px);
  u.uNF.value.copy(nf);
  u.uPr.value.set(ty * camera.aspect, ty, 0, 0);
  u.tC.value = T.main.texture;
  u.uEx.value = exposure;
  u.uN.value.set(2, Q.near < 2000 ? 3 : 4);
  pass(P.ao, T.ao0);
  u = P.aob.uniforms;
  u.tA.value = T.ao0.texture;
  u.uPx.value.set(1 / T.ao.width, 1 / T.ao.height);
  pass(P.aob, T.ao);
  // re: from this frame's picture to where the same point stood in the last one. Built here in double precision.
  spare.copy(vp).invert();
  re.copy(cut ? vp : pvp).multiply(spare);
  rideRe.copy(re);
  if (ride.on && ride.known && !cut)
    rideRe.copy(pvp).multiply(ride.was).multiply(back.copy(ride.matrix).invert()).multiply(spare);
  ride.was.copy(ride.matrix);
  ride.known = ride.on;
  Object.assign(ctx, { T, D, ty, dt, dist, cut, camera, renderer, first, exposure, moved: mv, over: undefined });
  u = P.fog.uniforms;
  u.tC.value = run('lit', T.main).texture;
  u.tD.value = D;
  u.tA.value = T.ao.texture;
  {
    const e = camera.matrixWorld.elements;
    u.uR.value.set(e[0], e[1], e[2]).multiplyScalar(ty * camera.aspect);
    u.uU.value.set(e[4], e[5], e[6]).multiplyScalar(ty);
    u.uF.value.set(-e[8], -e[9], -e[10]);
  }
  u.uPx.value.copy(px);
  u.uNF.value.copy(nf);
  pass(P.fog, T.fog);
  let cur = run('fogged', T.fog);
  if (Q.taa) {
    const a = hist ? T.a : T.b,
      b = hist ? T.b : T.a;
    hist ^= 1;
    u = P.taa.uniforms;
    u.tC.value = cur.texture;
    u.tH.value = a.texture;
    u.tD.value = D;
    u.tM.value = T.main.texture;
    u.uRe.value.copy(re);
    u.uRide.value.copy(rideRe);
    u.uPx.value.copy(px);
    u.uJ.value.copy(jit);
    u.uHx.value.copy(opx);
    u.uUp.value = up;
    u.uStill.value = mv < 1e-5 ? 1 : 0;
    u.uN.value = cut ? 0 : mv < 1e-5 ? 22 : 9;
    if (P.around) {
      Object.assign(P.around.uniforms, u);
      pass(P.around, T.around);
      [u.tM0.value, u.tM1.value, u.tM2.value] = T.around.textures;
    }
    pass(P.taa, b);
    cur = b;
  }
  cur = run('resolved', cur);
  first = false;
  pvp.copy(vp);
  camera.projectionMatrix.copy(pm);
  camera.projectionMatrixInverse.copy(pm).invert();
  if (camlens.finish) camlens.finish(ctx, cur);
  else {
    P.plain.uniforms.tC.value = cur.texture;
    P.plain.uniforms.uEx.value = exposure;
    pass(P.plain, null);
  }
  return nsh;
}
