// node tools/dev/kit/glsl.mjs [--win] [--skin]: checks the kit's shaders with glslangValidator (apt: glslang-tools), as three.js would hand them to the card.
// --win: the slim version for Windows; --skin: with a skin of a place's own put in
import { registerHooks } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const root = new URL('../../../', import.meta.url).href;
const T = root + 'lib/three.module.min.js';
// a stand-in for the engine: every name that any file asks of it is something that can be called, read and built; only mat() answers with the shader
const names = new Set();
for (const f of readdirSync(new URL('js', root), { recursive: true }))
  if (f.endsWith('.js'))
    for (const [, l] of readFileSync(new URL('js/' + f, root), 'utf8').matchAll(/import \{([^}]*)\} from '[^']*\/engine\.js'/g))
      for (const n of l.split(',')) names.add(n.trim().split(' ')[0]);
names.delete('');
const ENGINE = `const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : any), apply: () => any, construct: () => any, set: () => true });
export const mat = (vs, fs, u, o) => ({ vs, fs, u, dispose() {} });
${[...names].filter((n) => n !== 'mat').map((n) => `export const ${n} = any;`).join('\n')}`; // prettier-ignore
registerHooks({
  resolve: (n, c, next) =>
    n === 'three'
      ? { url: T, shortCircuit: true }
      : n.endsWith('/engine.js')
        ? {
            url: 'data:text/javascript,' + encodeURIComponent(ENGINE),
            shortCircuit: true,
          }
        : next(n, c),
});
globalThis.matchMedia = () => ({ matches: false });
globalThis.Worker = class {
  terminate() {}
  postMessage() {}
};
globalThis.FORCE_WIN = process.argv.includes('--win');
const { materials } = await import(root + 'js/th/kit/shade.js');
const M = materials();
if (process.argv.includes('--skin')) M.skin({ glsl: 'float foo(float x){return x;}', main: 'alb *= foo(.5);' });
const HV = `#version 300 es
#define attribute in
#define varying out
#define texture2D texture
precision highp float; precision highp int;
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
in vec3 position; in vec3 normal; in vec2 uv;
`,
  HF = `#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define gl_FragDepthEXT gl_FragDepth
#define texture2D texture
#define textureCube texture
precision highp float; precision highp int;
uniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
`;
const dir = mkdtempSync(tmpdir() + '/glsl-');
let bad = 0;
for (const inst of [false, true])
  for (const shade of [false, true]) {
    const m = M.mat(shade, inst),
      D = Object.keys(m.defines)
        .map((k) => `#define ${k} 1\n`)
        .join('');
    const put = (h, s) => h.replace('\n', '\n' + D) + s;
    const f = dir + '/kit';
    writeFileSync(f + '.vert', put(HV, m.vs));
    writeFileSync(f + '.frag', put(HF, m.fs));
    for (const e of ['.vert', '.frag'])
      try {
        execFileSync('glslangValidator', [f + e]);
      } catch (x) {
        bad++;
        console.log(inst, shade, e, x.stdout.toString().slice(0, 1200));
      }
    const all = m.vs + m.fs,
      names = [...all.matchAll(/uniform\s+(?:highp\s+|lowp\s+)?\w+\s+([^;]+);/g)].flatMap((q) =>
        q[1].split(',').map((s) => s.trim().replace(/\[.*/, '')),
      );
    globalThis.miss = names.filter((n) => !(n in m.u));
    if (!inst) console.log(shade ? 'shadow' : 'colour', 'uniforms from the engine:', [...new Set(miss)].join(' '));
  }
console.log(bad ? bad + ' BAD' : 'shaders well');
process.exit(0);
