// node tools/dev/trees/windows.mjs DIR : writes the shaders of the trees and of the ground they stand on as Windows gets them, for   SHADERS=DIR tools/windows-shaders/run.sh
// (a minute, where the whole page takes ten). Whether they are within its three seconds is known only from there.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
const root = new URL('../../../', import.meta.url).href,
  dir = process.argv[2];
globalThis.FORCE_WIN = true;
registerHooks({
  resolve: (s, c, n) => (s === 'three' ? { url: root + 'lib/three.module.min.js', shortCircuit: true } : n(s, c)),
});
const { COMMON } = await import(root + 'js/shade/common.js'),
  tr = await import(root + 'js/shade/tree.js'),
  fo = await import(root + 'js/shade/land-forest.js'),
  pl = await import(root + 'js/shade/land-plants.js'),
  la = await import(root + 'js/shade/land.js'),
  gr = await import(root + 'js/shade/ground.js'),
  types = ['sampler2D', 'samplerCube', 'sampler3D', 'sampler2DArray', 'sampler2DShadow']
    .map((t) => `precision highp ${t};`)
    .join(' '),
  pre = `#version 300 es\nprecision highp float; precision highp int; ${types}\n#define texture2D texture\n`,
  V = `${pre}#define attribute in\n#define varying out
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
in vec3 position; in vec3 normal; in vec2 uv;\n`,
  F = `${pre}#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor
uniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\n`,
  all = {
    near: [tr.NEAR_VS, COMMON + tr.NEAR_FS],
    pictures: [tr.TREE_VS, COMMON + tr.TREE_FS],
    forest: [fo.FOREST_VS, COMMON + tr.TREE_FS],
    undergrowth: [pl.PLANT_VS, COMMON + pl.PLANT_FS],
    land: [la.LAND_VS, COMMON + la.LAND_FS],
    'land-dry': [la.LAND_VS, la.DRY + COMMON + la.LAND_FS],
    'land-plain': [la.LAND_VS, la.DRY + la.GENTLE + COMMON + la.LAND_FS],
    'land-far': [la.LAND_VS, la.FAR + COMMON + la.LAND_FS],
    'land-prints-before-rain': [la.LAND_VS, la.UNSOAKED + la.TROD + COMMON + la.LAND_FS],
    'land-diving-before-rain': [la.LAND_VS, la.UNSOAKED + la.DIVING + COMMON + la.LAND_FS],
    'land-before-rain': [la.LAND_VS, la.UNSOAKED + COMMON + la.LAND_FS],
    'land-dry-before-rain': [la.LAND_VS, la.UNSOAKED + la.DRY + COMMON + la.LAND_FS],
    'land-plain-before-rain': [la.LAND_VS, la.UNSOAKED + la.DRY + la.GENTLE + COMMON + la.LAND_FS],
    'land-far-before-rain': [la.LAND_VS, la.UNSOAKED + la.FAR + COMMON + la.LAND_FS],
    'old-ground': [gr.FLAT_VS, COMMON + gr.GROUND_FS],
    'near-shadow': ['#define SHADE\n' + tr.NEAR_VS, tr.NEAR_SH],
  };
fs.mkdirSync(dir, { recursive: true });
for (const [n, [v, f]] of Object.entries(all)) {
  fs.writeFileSync(`${dir}/${n}.v`, V + v);
  fs.writeFileSync(`${dir}/${n}.f`, F + f);
}
fs.writeFileSync(`${dir}/names.txt`, Object.keys(all).join('\n') + '\n');
