// node tools/dev/ground/glsl.mjs : compiles the shaders of the land, the plants, the trees and the water as three.js would hand them to WebGL2, in two
// seconds and without a browser. Needs glslangValidator (apt-get install glslang-tools), on the PATH or named by GLSLANG. It finds errors of
// grammar and missing names; what only Windows refuses it does not find (tools/windows-shaders).
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
const root = new URL('../../../', import.meta.url).href;
registerHooks({
  resolve: (s, c, n) => (s === 'three' ? { url: root + 'lib/three.module.min.js', shortCircuit: true } : n(s, c)),
});
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const R = root + 'js/shade/',
  bin = process.env.GLSLANG || 'glslangValidator',
  D = tmpdir() + '/land-';
const pre = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DShadow;
`;
const V =
    pre +
    `#define attribute in
#define varying out
#define texture2D texture
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
in vec3 position; in vec3 normal; in vec2 uv;
`,
  F =
    pre +
    `#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define texture2D texture
uniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
`;
export function check(name, src, vert) {
  const f = D + name + (vert ? '.vert' : '.frag');
  writeFileSync(f, (vert ? V : F) + src);
  const r = spawnSync(bin, [f], { encoding: 'utf8' });
  if (r.error) throw r.error;
  const bad = r.stdout.split('\n').filter((l) => /ERROR/.test(l));
  console.log(name, vert ? 'vs' : 'fs', bad.length ? 'BAD' : 'ok');
  const lines = ((vert ? V : F) + src).split('\n');
  for (const l of bad.slice(0, 8)) {
    const n = +(l.match(/:(\d+):/) || [])[1];
    console.log('  ', l.replace(/.*?ERROR: /, ''), '\n     ', (lines[n - 1] || '').trim().slice(0, 200));
  }
}
const { COMMON } = await import(R + 'common.js');
const land = await import(R + 'land.js'),
  pl = await import(R + 'land-plants.js'),
  fo = await import(R + 'land-forest.js'),
  tr = await import(R + 'tree.js');
check('land', land.LAND_VS, true);
check('land', COMMON + land.LAND_FS, false);
check('land far', land.FAR + COMMON + land.LAND_FS, false);
check('land before rain', land.UNSOAKED + land.DRY + COMMON + land.LAND_FS, false);
check('land dry', land.DRY + COMMON + land.LAND_FS, false);
check('land plain', land.DRY + land.GENTLE + COMMON + land.LAND_FS, false);
check('plants', pl.PLANT_VS, true);
check('plants', COMMON + pl.PLANT_FS, false);
check('forest', fo.FOREST_VS, true);
check('forest', COMMON + tr.TREE_FS, false);
check('near', tr.NEAR_VS, true);
check('near', COMMON + tr.NEAR_FS, false);
check('near win', COMMON + '\n#define WIN\n' + tr.NEAR_FS, false);
check('tree', tr.TREE_VS, true);
const st = await import(R + 'land-stones.js');
check('stones', st.STONE_VS, true);
check('stones', COMMON + st.STONE_FS, false);
const w = await import(R + 'land-water.js');
check('water', w.SEA_VS, true);
check('water', COMMON + w.SEA_FS, false);
