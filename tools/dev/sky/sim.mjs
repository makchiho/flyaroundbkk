// See sim.sh. node sim.mjs OUTDIR "[{lon,lat,up,yaw,pit,fov,hour,day,w,...}, ...]" : runs the sky's own JS without a page, and writes down every pass it asks for (sim.py draws them)
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
const root = process.env.ROOT || fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/, ''),
  out = process.argv[2]; // the checkout this file lies in
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const SIM = (globalThis.SIM = {});
registerHooks({
  resolve: (s, c, n) =>
    s === 'three' ? { url: pathToFileURL(root + '/lib/three.module.min.js').href, shortCircuit: true } : n(s, c),
  load: (u, c, n) => {
    if (!u.startsWith('file:') || !u.endsWith('.js')) return n(u, c);
    let s = fs.readFileSync(new URL(u), 'utf8');
    if (u.endsWith('/js/engine.js')) {
      const r = (a, b) => {
        if (!s.includes(a)) throw new Error('engine: ' + a);
        s = s.replace(a, b);
      };
      r(
        'export let renderer, scene, shadowScene, camera;',
        'export let renderer = SIM.renderer, scene = new THREE.Scene(), shadowScene = new THREE.Scene(), camera = SIM.camera(THREE);',
      );
      r('const pass = (m, t, layer) => {', 'const pass = (m, t, layer) => { return SIM.pass(m, t, layer);');
      s += '\nexport { noiseTex as SIM_noise, initSky as SIM_sky, initShafts as SIM_shafts, skyStep as SIM_step };';
    }
    return { format: 'module', shortCircuit: true, source: s };
  },
});
const el = () =>
  new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? undefined : el()),
    apply: () => el(),
    set: () => true,
    construct: () => el(),
  });
globalThis.document = {
  createElement: () => el(),
  getElementById: () => el(),
  addEventListener() {},
  querySelector: () => el(),
  title: '',
};
globalThis.location = { search: '', href: 'http://localhost/', hash: '' };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener = () => {};
globalThis.innerWidth = 800;
globalThis.innerHeight = 450;
globalThis.fetch = async (u) => {
  const p = String(u).startsWith('file:') ? new URL(u).pathname : root + '/' + String(u).replace(/^.*localhost\//, '');
  return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 });
};
const im = (p) => import(pathToFileURL(root + '/js/' + p).href);
const THREE = await import(pathToFileURL(root + '/lib/three.module.min.js').href);
const W = +(process.env.W || 640),
  H = +(process.env.H || 360);
let ops = [],
  tex = {},
  progs = new Map();
const bins = (a, name) => (fs.writeFileSync(out + '/' + name, Buffer.from(a.buffer, a.byteOffset, a.byteLength)), name);
let texId = new Map(),
  dataVersion = 0;
const tid = (t) => {
  if (!t) return null;
  if (typeof t === 'string') return t;
  if (!texId.has(t)) texId.set(t, 't' + texId.size);
  const id = texId.get(t);
  if (t.isDataTexture) {
    // written down again each time, for its numbers may have changed
    const name = id + '_' + t.version;
    if (tex[name]) return name;
    tex[name] = {
      w: t.image.width,
      h: t.image.height,
      kind: t.type === THREE.HalfFloatType ? 'f2' : t.type === THREE.FloatType ? 'f4' : 'f1',
      n: t.image.data.length / t.image.width / t.image.height,
      file: bins(t.image.data, name + '.bin'),
      rep: t.wrapS === THREE.RepeatWrapping,
      near: t.magFilter === THREE.NearestFilter,
      mips: t.generateMipmaps,
    };
    return name;
  }
  return id;
};
const tgt = (t) => {
  const q = t.texture,
    id = tid(q);
  tex[id] ??= {
    w: t.width,
    h: t.height,
    d: t.depth || 1,
    kind: q.type === THREE.HalfFloatType ? 'f2' : 'f1',
    n: 4,
    target: true,
    volume: !!t.isWebGL3DRenderTarget,
    rep: q.wrapS === THREE.RepeatWrapping,
    near: q.magFilter === THREE.NearestFilter,
    mips: !!q.generateMipmaps || (q.minFilter !== THREE.LinearFilter && q.minFilter !== THREE.NearestFilter),
  };
  return id;
};
const val = (x) =>
  x == null
    ? null
    : typeof x === 'number'
      ? x
      : typeof x === 'boolean'
        ? +x
        : typeof x === 'string'
          ? { t: x }
          : x.isTexture
            ? { t: tid(x) }
            : Array.isArray(x)
              ? x.flatMap((q) => val(q))
              : x.elements
                ? [...x.elements]
                : x.isColor
                  ? [x.r, x.g, x.b]
                  : x.toArray
                    ? x.toArray()
                    : null;
const odd = new Set();
const sound = (where, u) => {
  for (const k in u)
    for (const q of [u[k]].flat())
      if (typeof q === 'number' && !Number.isFinite(q)) {
        const w = `NOT A NUMBER ${where} ${k}`;
        if (!odd.has(w)) {
          odd.add(w);
          console.log(w, u[k]);
        }
      }
  return u;
};
const prog = (m) => {
  const k = m.vertexShader + '\0' + m.fragmentShader;
  if (!progs.has(k)) progs.set(k, 'p' + progs.size);
  return progs.get(k);
};
const unis = (m) => sound(m.name || 'pass', Object.fromEntries(Object.entries(m.uniforms).map(([k, q]) => [k, val(q.value)])));
let view = null,
  current = null;
SIM.pass = (m, t, layer) => {
  const op = {
    p: prog(m),
    name: m.name,
    u: unis(m),
    t: tgt(t),
    w: t.width,
    h: t.height,
    layer: layer ?? null,
    mips: t.texture.generateMipmaps,
  };
  if (t.scissorTest) {
    op.sc = [t.scissor.x, t.scissor.y, t.scissor.z, t.scissor.w];
    // only the strips that this view can see; the rest is filled from the small picture
    const c = ((t.scissor.x + t.scissor.z / 2) / t.width) * 360 - 180,
      a = Math.abs(((c - view.yaw + 540) % 360) - 180);
    if (a > view.half + 5 && !op.mips) {
      if (ops.at(-1)?.name === 'far towers') ops.pop(); // nor its towers
      return;
    }
  }
  ops.push(op);
};
SIM.camera = () => new THREE.PerspectiveCamera(60, W / H, 1, 90000);
SIM.renderer = {
  autoClear: false,
  clear() {},
  setRenderTarget: (t) => (current = t),
  compile() {},
  properties: { get: () => ({}) },
  info: { programs: [] },
  render(scene) {
    const o = scene.children[0];
    if (!o?.isPoints) return;
    const g = o.geometry,
      m = o.material;
    if (!o.isPoints) return;
    ops.push({
      p: prog(m),
      name: m.name,
      u: unis(m),
      t: 'fog',
      points: g.attributes.aS.count,
      attrs: Object.fromEntries(
        Object.entries(g.attributes)
          .filter(([k]) => k !== 'position')
          .map(([k, a]) => [k, [a.itemSize, bins(a.array, 'at_' + k + '.bin')]]),
      ),
    });
  },
};
await im('engine.js');
const E = await im('engine.js');
const { hooks } = await im('hooks.js'),
  { O, geo, frameOf } = await im('land/frame.js'),
  height = await im('land/height.js'),
  { land } = await im('land/index.js');
const sky = await im('sky/index.js'),
  rain = await im('shade/rain.js'),
  weather = await im('mod/weather.js'),
  X = await im('shade/sky.js'),
  P = await im('shade/post.js'),
  C = await im('shade/common.js'),
  { dayOf } = await im('sky/almanac.js'),
  { mist } = await im('sky/mist.js');
const { LOOKS } = await im('mod/lens.js');
E.G.tNoise.value = E.SIM_noise();
if (process.env.PHONE) E.Q.mirror = false;
E.SIM_sky(false);
E.SIM_shafts();
await sky.skyReady();
rain.openRoofMap();
const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, ...o });
for (const f of hooks.resize)
  try {
    f(W, H, rt);
  } catch (e) {
    console.log('resize', e.message);
  }
const boot = ops,
  views = [];
const cam = E.camera,
  v3 = () => ({ value: new THREE.Vector3() }),
  fogU = {
    ...E.AIR,
    tC: { value: 'scene' },
    tD: { value: 'depth' },
    tA: { value: 'ao' },
    tNoise: E.G.tNoise,
    uMoon: sky.sky.uMoon,
    uTime: E.G.uTime,
    tSky: E.G.tSky,
    uR: v3(),
    uU: v3(),
    uF: v3(),
    uCam: E.G.uCam,
    uSun: E.G.uSun,
    uSunCol: E.G.uSunCol,
    uRain: E.G.uRain,
    uPx: { value: new THREE.Vector2(1 / W, 1 / H) },
    uNF: { value: new THREE.Vector2() },
    uNight: E.G.uNight,
  };
const list = (0, eval)('(' + process.argv[3] + ')');
for (const [i, V] of list.entries()) {
  const {
    lon = 100.53,
    lat = 13.75,
    up = 2,
    yaw = 0,
    pit = 0,
    fov = 60,
    hour = 17,
    day,
    w = 'live',
    storms,
    name,
    dry,
    ...f
  } = V;
  ops = [];
  const [Ee, N] = geo(lon, lat),
    [ox, oz] = frameOf(Ee, N);
  O.x = ox;
  O.z = oz;
  await height.need(Ee - 5200, N - 5200, Ee + 5200, N + 5200);
  const [ma, mb] = height.midOf(Ee, N);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) await height.loadMid(ma + a, mb + b);
  const x = Ee - ox,
    z = -N - oz,
    gy = land.at(x, z);
  cam.fov = fov;
  cam.aspect = W / H;
  cam.near = up > 30 ? 5 : 0.5;
  cam.far = 90000;
  cam.position.set(x, gy + up, z);
  cam.rotation.set((pit * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ');
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  E.G.uCam.value.copy(cam.position);
  view = { yaw: ((yaw % 360) + 360) % 360, half: (Math.atan(Math.tan((fov * Math.PI) / 360) * (W / H)) * 180) / Math.PI };
  if (Math.abs(pit) > 20) view.half = 180;
  sky.setDay(day ? dayOf(...day) : sky.HOUSE_DAY);
  if (storms)
    f.storms = storms.map((q, k) => {
      const s = {
        east: 0,
        north: 20000,
        r: 5000,
        top: 12000,
        grown: 1,
        rain: 1,
        anvil: 1,
        bolts: 0,
        lean: [0.3, 0.1],
        id: 0.37 * (k + 1),
        k: [k, 1, 1],
        ...q,
      };
      return { ...s, E: Ee + s.east, N: N + s.north, dist: Math.hypot(s.east, s.north) };
    });
  for (const k in weather.force) delete weather.force[k];
  if (w === 'live') Object.assign(weather.force, f);
  weather.set(w, 0);
  sky.setHour(hour);
  // twice: the mist tells the light how deep the eye lies in it
  for (let k = 0; k < 2; k++) {
    ops = ops.filter((o) => o.name === 'sky' || o.name === 'far towers');
    weather.update(k ? 0 : 0.016, cam.position);
    if (w !== 'live') Object.assign(weather.now, f);
    E.AIR.uEdge.value.set(...(height.old(Ee, N) ? [7000, 15000] : [45000, 35000]));
    E.SIM_step(0);
    const D = 'depth',
      ty = Math.tan((fov * Math.PI) / 360),
      vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      nf = new THREE.Vector2(cam.near, cam.far);
    const ctx = { D, nf, ty, vp, dt: 0, camera: cam, cut: true, T: { h: H, w: W } };
    ops.push({ scene: true });
    for (const p of hooks.pass.lit) if (String(p.run).includes('shaftM')) p.run(ctx, null);
    const e = cam.matrixWorld.elements;
    fogU.uR.value.set(e[0], e[1], e[2]).multiplyScalar(ty * cam.aspect);
    fogU.uU.value.set(e[4], e[5], e[6]).multiplyScalar(ty);
    fogU.uF.value.set(-e[8], -e[9], -e[10]);
    fogU.uNF.value.copy(nf);
    ops.push({
      p: prog({
        vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: X.FOG_FS,
      }),
      name: 'fog',
      u: unis({ name: 'fog', uniforms: fogU }),
      t: 'fog',
      w: W,
      h: H,
    });
    for (const p of hooks.pass.fogged) if (String(p.run).includes('uTurn') && p.on()) p.run(ctx, { height: H });
  }
  // the land: near and far heights
  const grid = (n, step, f) => {
    const a = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let q = 0; q < n; q++) a[j * n + q] = f(Ee + (q - n / 2 + 0.5) * step, N - (j - n / 2 + 0.5) * step);
    return a;
  };
  const n0 = bins(
      grid(768, 12, (e, n) => height.at(e, n)),
      `v${i}_h0.bin`,
    ),
    n1 = bins(
      grid(768, 120, (e, n) => height.distant(e, n)),
      `v${i}_h1.bin`,
    );
  const g = {};
  for (const k in E.G) if (!/^t[A-Z]/.test(k) || k === 'tSky' || k === 'tNoise') g[k] = val(E.G[k].value);
  sound('scene', g);
  const { storms: _, season, ...c } = weather.now;
  views.push({
    ops,
    n0,
    n1,
    g,
    name: name || '',
    cam: [x, gy + up, z],
    E: Ee,
    N,
    O: [ox, oz],
    uR: fogU.uR.value.toArray(),
    uU: fogU.uU.value.toArray(),
    uF: fogU.uF.value.toArray(),
    nf: [cam.near, cam.far],
    ex: sky.exposure,
    old: height.old(Ee, N) || !!dry,
    say: JSON.stringify({
      sun: +sky.here.sun[1].toFixed(3),
      moon: +sky.here.moon[1].toFixed(2),
      full: +sky.here.full.toFixed(2),
      town: +sky.here.town.toFixed(2),
      floor: sky.here.floor | 0,
      relief: sky.here.relief | 0,
      ground: gy | 0,
      ex: +sky.exposure.toFixed(3),
      sunk: +mist.sunk.toFixed(2),
      ...Object.fromEntries(
        Object.entries(c)
          .filter(([, v]) => typeof v === 'number' && v)
          .map(([k, v]) => [k, +v.toFixed(2)]),
      ),
    }),
  });
}
fs.writeFileSync(
  out + '/sim.json',
  JSON.stringify({
    W,
    H,
    boot,
    views,
    tex,
    progs: Object.fromEntries([...progs].map(([k, v]) => [v, k.split('\0')])),
    common: C.COMMON,
    out: P.OUT_FS,
    plain: P.PLAIN_FS,
    looks: LOOKS,
  }),
);
console.log('views', views.length, 'programs', progs.size, 'odd numbers', odd.size);
for (const q of views) console.log(q.name, q.say);
process.exit(0);
