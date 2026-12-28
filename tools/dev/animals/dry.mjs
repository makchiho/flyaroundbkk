// The whole part without a browser: js/th/animals/index.js with a stub for the engine, on the real ground of th/land.
//   node tools/dev/animals/dry.mjs "name,lon,lat,hour[,height of the eye]" ...   who lives there, what the nearest do, bodies, triangles, ms
//   node tools/dev/animals/dry.mjs depth lon,lat                                 a chart of the sea there, metres of water, 6 km wide
// There are no houses and streets in it, and shaders are not compiled. When the engine exports something new, add its name to `stub`.
import { register } from 'node:module';
process.chdir(new URL('../../../', import.meta.url).pathname);
const stub = `
import * as THREE from 'three';
export const v = (x) => ({ value: x });
export const G = new Proxy({ uSun: v(new THREE.Vector3(.5,.6,.2)), uSunCol: v(new THREE.Vector3(3,3,3)) }, { get: (o, k) => (o[k] ??= v(null)) });
export const Q = { near: 2500, jobs: 6 }; export const scene = new THREE.Scene();
export const mat = (vs, fs, u, o) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...u }, ...o });
export const camera = new THREE.PerspectiveCamera(50, 1.6, .1, 5000);
export const renderer = { domElement: { height: 1080, width: 1920 }, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 0, getClearColor() {}, setClearColor() {}, clear() {}, render() {}, capabilities: {} };
export let hour = 9; export const shadowScene = new THREE.Scene();
export const setH = (h) => (hour = h); export const stat = {}; export const sky = {}; export const AIR = {};
export const GY = (...a) => a[0], GX = (...a) => a[0], LHAZE = (...a) => a[0], LOD = (...a) => a[0], PULL = (...a) => a[0], S = (...a) => a[0], TFAR = (...a) => a[0], WL = (...a) => a[0], add = (...a) => a[0], alt = (...a) => a[0], camlens = (...a) => a[0], cells = (...a) => a[0], dbg = (...a) => a[0], exposure = (...a) => a[0], farAdd = (...a) => a[0], farRoads = (...a) => a[0], farSky = (...a) => a[0], forget = (...a) => a[0], frame = (...a) => a[0], frugal = (...a) => a[0], ground = (...a) => a[0], here = (...a) => a[0], idle = (...a) => a[0], init = (...a) => a[0], kill = (...a) => a[0], lamps = (...a) => a[0], landmark = (...a) => a[0], loadPhoto = (...a) => a[0], loadTex = (...a) => a[0], mirrorAt = (...a) => a[0], moved = (...a) => a[0], moving = (...a) => a[0], pass = (...a) => a[0], plain = (...a) => a[0], post = (...a) => a[0], prepare = (...a) => a[0], rebind = (...a) => a[0], recentre = (...a) => a[0], reground = (...a) => a[0], resize = (...a) => a[0], ride = (...a) => a[0], riding = (...a) => a[0], rt = (...a) => a[0], setHour = (...a) => a[0], setRiver = (...a) => a[0], settled = (...a) => a[0], shadowsDirty = (...a) => a[0], shift = (...a) => a[0], skyDirty = (...a) => a[0], slide = (...a) => a[0], stages = (...a) => a[0], stats = (...a) => a[0], stay = (...a) => a[0], stream = (...a) => a[0], temples = (...a) => a[0], thin = (...a) => a[0], water = (...a) => a[0];
`;
const src = `
const stub = ${JSON.stringify(stub)};
export async function resolve(s, c, n) { if (s === 'three') return { url: 'file://${process.cwd()}/lib/three.module.min.js', shortCircuit: true }; if (/js\\/engine\\.js$|^\\.\\.?\\/.*engine\\.js$/.test(s) && !/sound|missions/.test(c.parentURL) ) return { url: 'stub:engine', shortCircuit: true }; if (/mod\\/sound\\.js$/.test(s)) return { url: 'stub:sound', shortCircuit: true }; if (/mod\\/weather\\.js$/.test(s)) return { url: 'stub:weather', shortCircuit: true }; return n(s, c); }
export async function load(u, c, n) { if (u === 'stub:engine') return { format: 'module', source: stub, shortCircuit: true }; if (u === 'stub:sound') return { format: 'module', source: 'export const said = {}; export const play = (n) => { said[n] = (said[n] || 0) + 1; }; export const step = () => {};', shortCircuit: true }; if (u === 'stub:weather') return { format: 'module', source: 'export const now = { rain: 0, wet: 0 };', shortCircuit: true }; return n(u, { ...c, format: 'module' }); }`;
register('data:text/javascript,' + encodeURIComponent(src));
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(String(u).startsWith('file:') ? fileURLToPath(String(u)) : process.cwd() + '/' + u));
  } catch {
    return Object.defineProperty(new Response(null, { status: 404 }), 'url', { value: String(u) });
  }
};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener = () => {};
globalThis.location = { search: '', href: 'http://x/', pathname: '/' };
globalThis.document = {
  baseURI: 'http://x/',
  addEventListener() {},
  createElement: () => ({ getContext: () => null, style: {} }),
  querySelector: () => null,
  getElementById: () => null,
  documentElement: { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} } },
  body: { append() {} },
};
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { grow } = await import(process.cwd() + '/js/th/animals/flesh.js');
const { KINDS } = await import(process.cwd() + '/js/th/animals/kinds/index.js');
globalThis.Worker = class {
  terminate() {}
  postMessage(id) {
    setTimeout(() => this.onmessage({ data: { id, A: grow(KINDS[id], [0, 1, 2]) } }), 0);
  }
};
const E = await import('stub:engine');
const I = await import(process.cwd() + '/js/th/animals/index.js');
const { land } = await import(process.cwd() + '/js/land/index.js');
const { O, geo, frameOf } = await import(process.cwd() + '/js/land/frame.js');
const H = await import(process.cwd() + '/js/land/height.js');
const { runJobs } = await import(process.cwd() + '/js/hooks.js');
const { play } = await import(process.cwd() + '/js/play/index.js');
const sound = await import('stub:sound');
export { E, I, land, O, geo, runJobs, play, sound };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
I.init({ Tr: { sim: { guests: [], cars: [] }, parked: new Map() } });
const out = [];
if (process.argv[2] === 'depth') {
  const [lon, lat] = process.argv[3].split(',').map(Number),
    [e, n] = geo(lon, lat);
  land.on = true;
  await H.need(e - 3000, n - 3000, e + 3000, n + 3000);
  O.x = Math.round(e / 80000) * 80000;
  O.z = Math.round(-n / 80000) * 80000;
  for (let b = 3000; b >= -3000; b -= 200) {
    let r = '';
    for (let a = -3000; a <= 3000; a += 120) {
      const w = land.water(e + a - O.x, -(n + b) - O.z);
      const d = w === null ? null : w - land.at(e + a - O.x, -(n + b) - O.z);
      r += d === null ? '#' : d < 1 ? '.' : d > 9.4 ? ' ' : Math.floor(d);
    }
    console.log(r, b);
  }
  process.exit(0);
}
for (const arg of process.argv.slice(2)) {
  const [name, lon, lat, hour, up = 1.7] = arg.split(',');
  land.on = true;
  const [e, n] = geo(+lon, +lat);
  try {
    await H.need(e - 1100, n - 1100, e + 1100, n + 1100);
  } catch (x) {
    console.log('need', x.message);
  }
  // a frame of 80 km as the page has it
  const X = Math.round(e / 80000) * 80000,
    Z = Math.round(-n / 80000) * 80000;
  O.x = X;
  O.z = Z;
  I.squares?.clear?.();
  I.animals.squares.clear();
  E.setH(+hour);
  const x = e - X,
    z = -n - Z;
  play.mode = 'foot';
  {
    const c = {};
    const { country } = await import(process.cwd() + '/js/th/animals/world.js');
    for (let a = -900; a <= 900; a += 45)
      for (let b = -900; b <= 900; b += 45) {
        const k = country.cover(e + a, n + b);
        c[k] = (c[k] || 0) + 1;
      }
    console.log('cover', JSON.stringify(c), 'tile', H.tileOf(e, n), !!H.tile(...H.tileOf(e, n)), 'E N', e | 0, n | 0);
  }
  Object.assign(play.me, { x, z, y: land.at(x, z) });
  E.camera.position.set(x, land.at(x, z) + +up, z);
  const kinds = {},
    t0 = process.cpuUsage();
  let frames = 0,
    cost = 0;
  for (let k = 0; k < 500; k++) {
    E.camera.rotation.y = k * 0.03;
    E.camera.updateMatrixWorld();
    runJobs(4, E.camera.position);
    const c0 = process.cpuUsage();
    I.update(1 / 60, E.camera.position);
    if (k > 350) {
      const c1 = process.cpuUsage(c0);
      cost += c1.user / 1000;
      frames++;
    }
    if (k % 12 === 0) await wait(4);
  }
  for (const q of I.animals.squares.values()) for (const h of q.herds) kinds[h.id] = (kinds[h.id] || 0) + h.n;
  const near = I.near(x, z, 150)
    .slice(0, 5)
    .map((a) => `${a.kind} ${a.doing} ${a.d.toFixed(0)}m`);
  console.log(
    name,
    '| height',
    land.at(x, z).toFixed(1),
    'water',
    land.water(x, z)?.toFixed(1),
    '| squares',
    I.stat.squares,
    JSON.stringify(kinds),
    '| near',
    near.join(', '),
    '| live',
    I.stat.live,
    'bodies',
    I.stat.bodies,
    'small',
    I.stat.small,
    'tris',
    I.stat.tris,
    'calls',
    I.stat.calls,
    '| ms',
    (cost / frames).toFixed(2),
  );
}
console.log('sounds', JSON.stringify(sound.said));
process.exit(0);
