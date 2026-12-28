// node tools/test/skinsglsl.mjs [NAME ...] [-v]: every material of every place, really compiled and linked by the browser: the full variant, the one
// for Windows and the one for phones. A shader that does not compile draws nothing, and the place is gone from the game. Under a minute.
// It fails on the first error and names the place, the variant and the line. It also breaks a skin on purpose, and wants to see the place go
// back to the kit's plain look. (skins.mjs only compares names, but needs no browser.) What Direct3D itself refuses it cannot see.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
const root = new URL('../../', import.meta.url),
  began = Date.now(),
  args = process.argv.slice(2),
  loud = args.includes('-v'),
  only = args.filter((a) => a[0] !== '-'),
  names = readdirSync(new URL('js/th/', root)).filter(
    (d) => d !== 'kit' && existsSync(new URL(`js/th/${d}/place.js`, root)) && (!only.length || only.includes(d)),
  );
if (!names.length) throw new Error('no such place');
// places whose files make a material of their own, beside the kit's: each has to be made in page() below
const OWN = [
    'erawan-falls/mist.js',
    'thi-lo-su/rainbow.js',
    'lanna/yipeng.js',
    'market/smoke.js',
    'hot-waterfall/rings.js',
    'nakhon-pathom/bulbs.js',
    'bang-bao-light/beam.js',
    'yasothon-rockets/trail.js',
  ],
  PARTS = ['kit', 'animals', 'transit', 'folk', 'houses', 'roadside', 'beach', 'humans']; // these have tests of their own (humans: "whole figure" in heroglsl.mjs)
for (const d of readdirSync(new URL('js/th/', root), { withFileTypes: true }))
  if (d.isDirectory() && !PARTS.includes(d.name))
    for (const f of readdirSync(new URL(`js/th/${d.name}/`, root)))
      if (
        f.endsWith('.js') &&
        !OWN.includes(`${d.name}/${f}`) &&
        /\bE\.mat\(|\bShaderMaterial\b|from '[^']*glsl\.js'/.test(readFileSync(new URL(`js/th/${d.name}/${f}`, root), 'utf8'))
      ) {
        console.log(`BROKEN js/th/${d.name}/${f} makes a material of its own: add it to tools/test/skinsglsl.mjs`);
        process.exit(1);
      }
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (path === '/')
    return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><canvas id="c"></canvas><script type="importmap">{"imports":{"three":"./lib/three.module.min.js"}}</script>'); // prettier-ignore
  if (path.includes('..')) return r.writeHead(404).end();
  try {
    let s = readFileSync(new URL('.' + path, root));
    // the engine without its start: a renderer and two empty scenes are all that a material needs
    if (path === '/js/engine.js')
      s = s + '\nrenderer = new THREE.WebGLRenderer({ canvas: document.querySelector("#c") }); scene = new THREE.Scene(); shadowScene = new THREE.Scene(); camera = new THREE.PerspectiveCamera();'; // prettier-ignore
    r.writeHead(200, { 'content-type': TYPE[extname(path)] || 'application/octet-stream' }).end(s);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const need = createRequire(import.meta.url);
let play;
try {
  play = need('playwright');
} catch {
  play = need(execSync('npm root -g').toString().trim() + '/playwright');
}
const browser = await play.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore

/** in the browser */
async function page({ names, loud }) {
  const THREE = await import('three'),
    E = await import('/js/engine.js'),
    { materials } = await import('/js/th/kit/shade.js'),
    { Paper, finish } = await import('/js/th/kit/paper.js'),
    { SORTS } = await import('/js/th/kit/apart.js'),
    out = { programs: 0, places: 0, skins: [], bad: [], win: (await import('/js/glsl.js')).WIN };
  const R = E.renderer,
    gl = R.getContext(),
    seen = new Map();
  let error = null;
  const kit = materials('kit'), // the first one listens for errors, as in the game
    kits = R.debug.onShaderError;
  const tell = (gl, p, vs, fs) => {
    // the first complaint, with the line it is about
    const logs = [vs, fs].map((o) => gl.getShaderInfoLog(o) || ''),
      k = /ERROR/.test(logs[0]) ? 0 : 1,
      e = /ERROR: 0:(\d+).*/.exec(logs[k]);
    error = e
      ? `${e[0]}\n    ${gl.getShaderSource([vs, fs][k]).split('\n')[e[1] - 1]?.trim()}`
      : gl.getProgramInfoLog(p) || logs.join('');
  };
  const quad = new THREE.PlaneGeometry();
  // -> what is wrong with it, or null. The same source is compiled once
  const check = (m) => {
    const key = JSON.stringify([m.vertexShader, m.fragmentShader, m.defines, m.side, m.transparent]);
    if (seen.has(key)) return seen.get(key);
    error = null;
    R.debug.onShaderError = tell;
    const S = new THREE.Scene();
    S.add(new THREE.Mesh(quad, m));
    R.compile(S, E.camera);
    const p = R.properties.get(m).currentProgram;
    p.getUniforms(); // waits for the card's answer
    if (!error) {
      // what it asks for and nobody gives it stays 0 without a word
      const lost = p.getUniforms().seq.map((u) => u.id).filter((n) => !(n in m.uniforms) && !/^(model|view|projection|normal|camera|isOrtho|toneMapping)/.test(n)); // prettier-ignore
      m.lost = lost;
    }
    out.programs++;
    seen.set(key, error);
    return error;
  };
  let plain = null;
  const all = (id, look, own = {}) => {
    for (const [what, m] of [
      ...SORTS.map((s) => [s ? 'sort ' + s : 'plain', look.mat(false, false, {}, '', s)]),
      ['shadow', look.mat(true)],
      ...SORTS.map((s) => ['by itself', look.mat(false, true, own, 'own', s)]),
      ['shadow by itself', look.mat(true, true, own, 'own')],
    ]) {
      // prettier-ignore
      const e = check(m);
      if (e) return void out.bad.push(`${id}, ${what}: ${e}`);
      if (what !== 'plain' || !m.lost) continue;
      if (!plain) plain = new Set(m.lost);
      for (const n of m.lost)
        if (!plain.has(n)) out.bad.push(`${id}: its skin declares the uniform ${n}, and nobody gives it a value`);
    }
  };
  all('the kit', kit);
  if (out.bad.length) return out;
  for (const id of names) {
    const { place, build } = await import(`/js/th/${id}/index.js`),
      got = [];
    const P = new Paper(place, { files: '/th/' });
    P.skin = (o) => got.push(o);
    // only the calls count, nothing is modelled. What the page alone does may stop it halfway: a skin is asked for long before
    let end = null;
    try {
      await finish(build(P));
    } catch (e) {
      end = e;
    }
    if (end && !got.length) return (out.bad.push(`${id}: build() stopped before it asked for a skin: ${end.stack}`), out);
    out.places++;
    if (got.length) out.skins.push(id);
    const look = materials(id);
    for (const o of got) look.skin(o);
    all(id, look);
    look.dispose();
    if (out.bad.length) return out;
  }
  // the materials that places make themselves
  const was = new Set(E.scene.children);
  const { smoke } = await import('/js/th/market/smoke.js'),
    yipeng = await import('/js/th/lanna/yipeng.js');
  smoke({ id: 'smoke', look: materials('smoke'), pose() {} }, [[0, 0, 0]]);
  (await import('/js/th/erawan-falls/mist.js')).mist(
    { id: 'mist', look: materials('mist'), pose() {} },
    [[0, 0, 0, 1, 0, 1]],
    [[0, 0, 0, 1]],
  );
  (await import('/js/th/thi-lo-su/rainbow.js')).rainbow({ id: 'bow', look: materials('bow'), pose() {} }, [[0, 0, 9, 1], [9, 0, 9, 1]], 0, [1, 0, 0]); // prettier-ignore
  (await import('/js/th/nakhon-pathom/bulbs.js')).bulbs({ id: 'bulbs', look: materials('bulbs'), pose() {} }, [[0, 0, 0]]);
  (await import('/js/th/hot-waterfall/rings.js')).rings({ id: 'rings', look: materials('rings'), pose() {} }).mesh.visible = true;
  (await import('/js/th/yasothon-rockets/trail.js'))
    .trail({ id: 'trail', look: materials('trail'), pose() {} }, [0, 11, 0])
    .set(5, true);
  (await import('/js/th/bang-bao-light/beam.js')).beam({ id: 'beam', at: [0, 0], y0: 6, state: 'near' }); // stands in a scene of its own, see late.js
  const { lights } = await import('/js/th/late.js');
  if (lights().length < 2) out.bad.push('the lighthouse has no beam: look at late.js');
  // an evening of the festival, at a place that has it
  yipeng.force(1);
  yipeng.stand.all = () => [{ rows: { festival: true, lamps: [], people: [] }, state: 'on' }];
  try {
    E.setHour(20); // sets the hour, and then misses the sky
  } catch {}
  try {
    yipeng.update(0.1, new THREE.Vector3());
  } catch {} // the layers are made before the first of them flies
  const own = E.scene.children.filter((o) => !was.has(o) && o.material);
  if (!own.some((o) => o.name === 'yi peng')) out.bad.push('the lanterns were not made: look at yipeng.js');
  for (const o of [...own, ...lights()]) {
    const e = check(o.material);
    if (e) out.bad.push(`${o.name}: ${e}`);
  }
  if (out.bad.length) return out;
  // a skin that cannot compile: drawn as the game does, twice
  R.debug.onShaderError = kits;
  const said = [],
    say = console.error;
  console.error = (...a) => said.push(a.join(' '));
  const L = [materials('broken one'), materials('broken two')].map((l) => (l.skin({ glsl: 'uniform float uWide;', main: 'alb = nonsense;' }), l)), // prettier-ignore
    S = new THREE.Scene();
  for (const l of L) S.add(new THREE.Mesh(quad, l.mat(false, true)));
  E.camera.position.z = 5;
  for (const o of S.children) o.frustumCulled = false;
  R.render(S, E.camera);
  R.render(S, E.camera);
  console.error = say;
  const well = (m) => {
    const p = R.properties.get(m).currentProgram?.program;
    return !!p && gl.getProgramParameter(p, gl.LINK_STATUS);
  };
  if (!S.children.every((o) => well(o.material))) out.bad.push('a place whose skin does not compile is not shown at all');
  if (said.length !== 1 || !/broken one, broken two/.test(said[0])) out.bad.push('a broken skin should give one line, not ' + JSON.stringify(said)); // prettier-ignore
  out.said = said[0];
  return out;
}

const VARIANTS = [
  ['full', false, {}],
  ['windows', true, {}],
  ['phone', true, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }],
];
let bad = 0;
await Promise.all(
  VARIANTS.map(async ([variant, win, how]) => {
    const c = await browser.newContext(how),
      p = await c.newPage();
    p.setDefaultTimeout(110000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.stack || e.message));
    await p.addInitScript((w) => (globalThis.FORCE_WIN = w), win);
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    try {
      const o = await p.evaluate(page, { names, loud });
      if (o.win !== win) o.bad.push('this is not the variant that was asked for');
      for (const b of o.bad) (bad++, console.log(`BROKEN (${variant}) ${b}`));
      if (!o.bad.length)
        console.log(`${variant}: ${o.places} places, ${o.skins.length} with a skin, ${o.programs} programs compiled`);
      if (loud) console.log(' ', o.skins.join(' '), '\n ', o.said);
    } catch (e) {
      bad++;
      console.log(`BROKEN (${variant}) ${e.message}\n${errors.slice(0, 3).join('\n')}`);
    }
    await c.close();
  }),
);
await browser.close();
server.close();
console.log(bad ? 'BROKEN' : 'skins compile', `(${((Date.now() - began) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
