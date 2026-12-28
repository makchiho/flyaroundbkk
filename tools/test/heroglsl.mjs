// node tools/test/heroglsl.mjs [-v]: the shaders of the player's body and of what it holds, through glslangValidator (apt-get install
// glslang-tools), plainly and in the variant for Windows. The rule for Windows, no derivative and no texture2D inside a branch or a loop, is
// checked without that program too.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
const mark =
  fs.readFileSync(new URL('../../js/engine.js', import.meta.url), 'utf8').match(/export const MARK = `[^`]*`;/)?.[0] ?? '';
const ENGINE = `${mark}import * as THREE from '${three}';
export const G={uSun:{value:new THREE.Vector3(0,1,0)}},Q={near:3000},S=1250,GX=0,GY=0,cells=new Map(),hour=12,
  scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),renderer=null,
  mat=(vs,fs)=>{const m={vertexShader:vs,fragmentShader:fs};made.push(m);return m},
  moving=(m)=>{m.fragmentShader=m.fragmentShader.replace(/}\\s*$/,'gl_FragColor.a=.98;}');return m},riding=moving;`;
registerHooks({
  resolve(name, c, next) {
    if (name === 'three') return { url: three, shortCircuit: true };
    if (name.endsWith('/engine.js')) return { url: 'data:text/javascript,' + encodeURIComponent(ENGINE), shortCircuit: true };
    return next(name, c);
  },
});
const { ShaderChunk } = await import(three),
  { Figure } = await import(root + 'js/play/hero/draw.js'),
  { CAST_VS, CAST_FS } = await import(root + 'js/play/hero/shade.js');
const f = new Figure(true),
  shadow = f.goods.get('umbrella').cast.material;
const [whole_, wholeShade] = f.figure();
// lids and socks are put into the light of js/th/humans/shade.js by its words
if (
  !/alb = over\(/.test(whole_.fragmentShader) ||
  !/vec3 over\(/.test(whole_.fragmentShader) ||
  !/float wet = /.test(whole_.fragmentShader) ||
  !/return settled\(/.test(whole_.fragmentShader)
)
  throw new Error(
    'js/th/humans/shade.js has changed: lids, socks, rain and lamplight no longer fit in, see PAINTED in js/play/hero/shade-whole.js',
  );
made.forEach((m, i) => (m.name = ['skin', 'cloth', 'hair', 'held', 'whole figure'][i]));
made.push({ name: 'shade of a whole figure', vertexShader: wholeShade.vertexShader, fragmentShader: wholeShade.fragmentShader });
made.push({ name: 'shade', vertexShader: CAST_VS, fragmentShader: CAST_FS });
made.push({ name: 'shade of what is held', vertexShader: shadow.vertexShader, fragmentShader: shadow.fragmentShader });
// brackets inside main() count from 1; deeper is a branch or a loop
for (const m of made) {
  const code = m.fragmentShader.replace(/\/\/.*$/gm, ''),
    main = code.slice(code.indexOf('void main()'));
  let deep = 0;
  main.split('\n').forEach((line) => {
    const inline = /^\s*(if|for)\b/.test(line);
    let d = deep;
    for (const c of line) d += c === '{' ? 1 : c === '}' ? -1 : 0;
    if (Math.max(d, deep) > 1 || inline)
      assert(
        !/\b(fwidth|dFdx|dFdy|texture2D|press)\s*\(/.test(line),
        `${m.name}: a derivative in a branch: ${line.trim().slice(0, 90)}`,
      );
    deep = d;
  });
}
if (spawnSync('glslangValidator', ['-v']).error) {
  console.log('glslangValidator is not here: only the rule for Windows checked');
  process.exit(0);
}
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
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-'));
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
