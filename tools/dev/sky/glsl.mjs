// node tools/dev/sky/glsl.mjs [checkout] [win] : compiles the sky's shaders with glslangValidator (apt: glslang-tools), without a browser: 5 s.
// win: the variants Windows gets, phone: those of phones and tablets. What it wrote lies in $THAI/work/sky/glsl
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const S = (process.env.THAI || process.env.HOME + '/thai') + '/',
  root = process.argv[2] || fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/, '');
globalThis.FORCE_PHONE = process.argv[3] === 'phone';
globalThis.FORCE_WIN = process.argv[3] === 'win' || FORCE_PHONE;
registerHooks({
  resolve: (s, c, n) =>
    s === 'three' ? { url: pathToFileURL(root + '/lib/three.module.min.js').href, shortCircuit: true } : n(s, c),
  load: (u, c, n) =>
    u.startsWith('file:') && u.endsWith('.js')
      ? { format: 'module', shortCircuit: true, source: fs.readFileSync(new URL(u)) }
      : n(u, c),
});
const el = () =>
  new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : el()),
    apply: () => el(),
    set: () => true,
    construct: () => el(),
  });
globalThis.document ??= {
  createElement: () => el(),
  getElementById: () => el(),
  addEventListener() {},
  querySelector: () => el(),
  title: '',
};
globalThis.location ??= { search: '', href: 'http://localhost/', hash: '' };
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener ??= () => {};
globalThis.innerWidth = 800;
globalThis.innerHeight = 450;
const im = (p) => import(pathToFileURL(root + '/js/' + p).href);
const FVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const out = [];
const X = await im('shade/sky.js');
for (const k of ['VOL_FS', 'SKY_FS', 'FAR_FS', 'SHAFT_FS', 'FOG_FS']) out.push([k, FVS, X[k]]);
const C = await im('shade/common.js');
await im('engine.js');
const E = await im('engine.js');
const mist = await im('sky/mist.js'),
  stars = await im('sky/stars.js'),
  drift = await im('sky/drift.js'),
  rain = await im('shade/rain.js');
out.push(['mist', FVS, mist.FS], ['stars', stars.VS, stars.FS], ['drift', drift.VS, C.COMMON + drift.FS]);
let first = true;
if (FORCE_PHONE) rain.setSmall(true);
try {
  rain.warm((f) => {
    if (first) {
      first = false;
      f();
    }
  });
} catch (e) {
  console.log('rain.make', e.message);
}
const { M } = rain.parts();
for (const k in M || {}) {
  const m = M[k].o?.material || M[k];
  out.push(['rain-' + k, m.vertexShader, m.fragmentShader, m.defines]);
}
const T = await im('shade/tree.js');
out.push(['tree-vs', T.TREE_VS, null], ['tree-near-vs', T.NEAR_VS, null]);
const P = await im('shade/post.js');
out.push(
  ['meter', FVS, P.METER_FS],
  ['taa', FVS, P.TAA_FS],
  ['taa2', FVS, P.TAA2_FS],
  ['out', FVS, P.OUT_FS],
  ['ao', FVS, P.AO_FS],
);
out.push(['around', FVS, P.AROUND_FS, { GL3: 1 }]);
out.push(['hero-ground', FVS, C.COMMON + (await im('shade/ground.js')).HERO_FS]);
out.push([
  'common',
  FVS,
  C.COMMON + 'varying vec2 vUv;void main(){gl_FragColor=vec4(lit(vec3(.5),vec3(0.,1.,0.),vec3(vUv,1.),.5,0.,.04,1.),1.);}',
]);
const HEAD = `#version 300 es
#define varying in
#define texture2D texture
#define textureCube texture
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp sampler2DArray;
`;
const dir = S + 'work/sky/glsl/';
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
let bad = 0;
for (const [n, v, f, d = {}] of out) {
  const def = Object.entries(d || {})
    .map(([k, x]) => `#define ${k} ${x}\n`)
    .join('');
  const vs =
    HEAD.replace('varying in', 'varying out') +
    '#define attribute in\n' +
    def +
    'uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;in vec3 position;in vec3 normal;in vec2 uv;\n' +
    v;
  const fsrc =
    f &&
    HEAD +
      (d.GL3 ? '' : 'layout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n') +
      def +
      'uniform mat4 viewMatrix;uniform vec3 cameraPosition;\n' +
      f;
  for (const [ext, src] of [
    ['vert', vs],
    ['frag', fsrc],
  ]) {
    if (!src) continue;
    const file = dir + n + '.' + ext;
    fs.writeFileSync(file, src.replace(/flat varying/g, ext === 'vert' ? 'flat out' : 'flat in'));
    try {
      execFileSync('glslangValidator', [file], { stdio: 'pipe' });
    } catch (e) {
      bad++;
      console.log(
        'BAD',
        n,
        ext,
        String(e.stdout)
          .split('\n')
          .filter((l) => /ERROR/.test(l))
          .slice(0, 6)
          .join('\n   '),
      );
    }
  }
}
console.log(out.length, 'programs', bad, 'bad');
process.exit(bad ? 1 : 0);
