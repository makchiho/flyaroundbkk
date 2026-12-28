// node tools/test/folkglsl.mjs [-v]: the shaders of the people (close bodies, what they hold, the crowd) through glslangValidator, put
// together as three.js would, once plainly and once in the variant for Windows. Says so and passes where that program is not installed.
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
// the shaders choose their variant while they are loaded, so that each needs a process of its own
if (!win) execFileSync(process.execPath, [process.argv[1], '--win', ...process.argv.slice(2)], { stdio: 'inherit' });
globalThis.FORCE_WIN = win;
globalThis.Worker = class {
  terminate() {}
  postMessage() {}
};
globalThis.made = [];
// the real text of the mark for the antialiasing, for the shaders take it in
const MARK = /export const MARK = (`[^`]*`);/.exec(fs.readFileSync(new URL('js/engine.js', root), 'utf8'))[1];
const ENGINE = `import * as THREE from '${three}';
export const G={uSun:{value:new THREE.Vector3(0,1,0)}},Q={near:3000},S=1250,GX=0,GY=0,cells=new Map(),hour=12,
  scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),
  // the bodies' buffers are made on the card itself: here there is none
  renderer={getContext:()=>new Proxy({},{get:(o,k)=>/^[A-Z0-9_]+$/.test(String(k))?1:()=>({})})},
  mat=(vs,fs)=>{const m={vertexShader:vs,fragmentShader:fs};made.push(m);return m},
  moving=(m)=>{m.fragmentShader=m.fragmentShader.replace(/}\\s*$/,'gl_FragColor.a=.98;}');return m};
export const MARK=${MARK};`;
registerHooks({
  resolve(name, c, next) {
    if (name === 'three') return { url: three, shortCircuit: true };
    if (name.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(ENGINE), shortCircuit: true };
    return next(name, c);
  },
});
const load = (f) => import(root + f),
  { ShaderChunk } = await import(three),
  { Close } = await load('js/th/folk/close.js'),
  { Things } = await load('js/th/folk/things.js'),
  gait = await load('js/traffic/gait.js'),
  { COMMON } = await load('js/glsl.js');
new Close({ big: 1, small: 1 });
new Things(20);
made.forEach((m, i) => (m.name = ['skin', 'sewn', 'hair', 'worn', 'things'][i]));
made.push({ name: 'crowd', vertexShader: gait.VS, fragmentShader: COMMON + gait.FS });
made.push({ name: 'shade', vertexShader: gait.SHADE_VS, fragmentShader: COMMON + gait.SHADE_FS });
const EXACT = ['float', 'int', 'sampler2D', 'samplerCube', 'sampler3D', 'sampler2DArray', 'sampler2DShadow', 'usampler2D']
    .map((t) => `precision highp ${t};`)
    .join(''),
  HEAD = {
    vert: `#version 300 es
#define varying out
#define attribute in
#define texture2D texture
#define USE_BATCHING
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
  whole = (s) => s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, k) => whole(ShaderChunk[k])),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'folk-'));
let n = 0;
try {
  for (const m of made) {
    const files = ['vert', 'frag'].map((k) => {
      const f = path.join(dir, `${m.name}.${k}`),
        text = whole(m[k === 'vert' ? 'vertexShader' : 'fragmentShader']);
      fs.writeFileSync(f, HEAD[k] + text);
      return f;
    });
    const { status, stdout } = spawnSync('glslangValidator', ['-l', ...files], { encoding: 'utf8' });
    assert.equal(status, 0, `${m.name}${win ? ' for Windows' : ''}:\n${stdout.split('\n').slice(0, 14).join('\n')}`);
    if (process.argv.includes('-v')) console.log('ok', m.name, win ? '(Windows)' : '');
    n++;
  }
} finally {
  fs.rmSync(dir, { recursive: true });
}
console.log(n, 'programs compiled', win ? 'for Windows' : '');
