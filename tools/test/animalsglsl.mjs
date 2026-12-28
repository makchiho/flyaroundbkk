// node tools/test/animalsglsl.mjs [-v]: the shaders of the animals (every kind's skin, shadows, flyers, fish, glow points, corals) through
// glslangValidator, put together as three.js would, and whether every uniform is given. Passes where that program is not installed.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
if (spawnSync('glslangValidator', ['-v']).error) {
  console.log('glslangValidator is not here: nothing checked');
  process.exit(0);
}
const root = new URL('../../', import.meta.url).href,
  three = root + 'lib/three.module.min.js',
  win = process.argv.includes('--win');
if (!win) execFileSync(process.execPath, [process.argv[1], '--win', ...process.argv.slice(2)], { stdio: 'inherit' });
globalThis.FORCE_WIN = win;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.Worker = class {
  terminate() {}
  postMessage() {}
};
globalThis.made = [];
const own = fs.readFileSync(new URL(root + 'js/engine.js'), 'utf8');
const names = [...own.matchAll(/^\s+([ut][A-Z]\w*):/gm)].map((m) => m[1]); // what the engine gives to every material
const ENGINE = `import * as THREE from '${three}';
export const G={uSun:{value:new THREE.Vector3(0,1,0)}},Q={near:3000},S=1250,GX=0,GY=0,cells=new Map(),hour=12,stat={},stages=[],GLSL3=1,
  scene=new THREE.Scene(),shadowScene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),renderer={capabilities:{}},
  mat=(vs,fs,u,o)=>{const m={vertexShader:vs,fragmentShader:fs,uniforms:u};made.push(m);return m},
  post=(fs,u)=>mat('varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fs,u),rt=()=>({}),
  alt=()=>100,
  moving=(m)=>{m.fragmentShader=m.fragmentShader.replace(/}\\s*$/,'gl_FragColor.a=.98;}');return m};`;
registerHooks({
  resolve(name, c, next) {
    if (name === 'three') return { url: three, shortCircuit: true };
    if (name.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(ENGINE), shortCircuit: true };
    return next(name, c);
  },
});
const load = (f) => import(root + f),
  S = await load('js/th/animals/shade.js'),
  { KINDS } = await load('js/th/animals/kinds/index.js');
for (const id in KINDS) {
  const [vertexShader, fragmentShader] = S.body(KINDS[id]);
  made.push({ name: id, vertexShader, fragmentShader });
}
made.push({ name: 'cast', vertexShader: S.CAST_VS, fragmentShader: S.CAST_FS });
made.push({ name: 'shadow', vertexShader: S.SHADOW_VS, fragmentShader: S.SHADOW_FS });
let k = made.length;
const swarm = await load('js/th/animals/swarm.js');
(swarm.init(), swarm.all());
for (const n of ['near', 'far', 'fish', 'glow', 'cloud', 'town', 'crowd']) made[k++].name = n;
(await load('js/th/animals/reef.js')).init();
for (const n of ['coral', 'bush']) made[k++].name = n;
(await load('js/th/animals/deep.js')).init();
made[k++].name = 'deep';
(await load('js/th/animals/smoke.js')).init();
made[k++].name = 'smoke';
(await load('js/th/animals/spray.js')).init();
for (const n of ['drops', 'rings']) made[k++].name = n;
(await load('js/th/animals/sleeper.js')).make();
made[k++].name = 'sleeper';
const EXACT = ['float', 'int', 'sampler2D', 'samplerCube', 'sampler3D', 'sampler2DArray', 'sampler2DShadow', 'usampler2D']
    .map((t) => `precision highp ${t};`)
    .join(''),
  HEAD = {
    vert: `#version 300 es
#define varying out
#define attribute in
#define texture2D texture
${EXACT}
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix;
uniform mat3 normalMatrix;
uniform vec3 cameraPosition;
in vec3 position, normal;
in vec2 uv;
`,
    frag: `#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define texture2D texture
${EXACT}
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
`,
  },
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'animals-')),
  bad = [];
let n = 0;
try {
  for (const m of made) {
    const files = ['vert', 'frag'].map((k) => {
      const f = path.join(dir, `${m.name}.${k}`);
      fs.writeFileSync(f, HEAD[k] + m[k === 'vert' ? 'vertexShader' : 'fragmentShader']);
      return f;
    });
    const { status, stdout } = spawnSync('glslangValidator', ['-l', ...files], { encoding: 'utf8' });
    if (status) bad.push(`${m.name}${win ? ' for Windows' : ''}:\n${stdout.split('\n').slice(0, 8).join('\n')}`);
    else if (process.argv.includes('-v')) console.log('ok', m.name, win ? '(Windows)' : '');
    if (m.uniforms) {
      const asked = [...(m.vertexShader + m.fragmentShader).matchAll(/^\s*uniform\s+(?:highp\s+|lowp\s+|mediump\s+)?\w+\s+([^;]+);/gm)].flatMap((q) => q[1].split(',').map((s) => s.trim().replace(/\[.*/, ''))); // prettier-ignore
      const miss = [...new Set(asked)].filter((q) => !(q in m.uniforms) && !names.includes(q));
      if (miss.length) console.log(m.name, 'asks for', miss.join(' '), '- not among the engine’s own');
    }
    n++;
  }
} finally {
  fs.rmSync(dir, { recursive: true });
}
assert(!bad.length, bad.join('\n'));
console.log(n, 'programs compiled', win ? 'for Windows' : '');
process.exit(0);
