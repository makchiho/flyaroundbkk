// node tools/dev/isan/lotus-glsl.mjs: does js/shade/lotus.js go through the GLSL compiler, alone and inside the water of js/shade/land-water.js?
// Needs glslangValidator (apt package glslang-tools). Says nothing about how it looks.
import { registerHooks } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = new URL('../../../', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: root + 'lib/three.module.min.js', shortCircuit: true } : next(s, c)) }); // prettier-ignore
const { LOTUS_GLSL } = await import(root + 'js/shade/lotus.js');
const { COMMON } = await import(root + 'js/shade/common.js');
const { SEA_FS } = await import(root + 'js/shade/land-water.js');
const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler3D;
#define varying in
#define texture2D texture
#define gl_FragColor outC
out vec4 outC;
`;
const dir = mkdtempSync(join(tmpdir(), 'lotus-'));
const test = (name, src) => {
  const f = join(dir, name + '.frag');
  writeFileSync(f, src);
  const r = spawnSync('glslangValidator', [f], { encoding: 'utf8' });
  console.log(name, r.error ? r.error.message : r.status ? r.stdout.split('\n').slice(0, 6).join('\n') : 'ok');
  if (r.error || r.status) process.exitCode = 1;
};
test('alone', head + 'uniform sampler2D tNoise; vec4 ns(vec2 p) { return texture2D(tNoise, p); } in vec3 vP; uniform vec3 uCam;' + LOTUS_GLSL + 'void main() { outC = lotus(vP.xz, normalize(uCam - vP), length(fwidth(vP.xz)), 2.); }'); // prettier-ignore
if (SEA_FS.includes('lotus(')) test('in the water', head + COMMON + SEA_FS);
else console.log('in the water: js/shade/land-water.js of this checkout does not call lotus() yet (it does on branch th/ground)');
