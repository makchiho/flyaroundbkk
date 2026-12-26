// node tools/dev/roadside/glsl.mjs : compiles the shaders of the roadside and of the roads without a browser, the way three.js would hand
// them over. Needs glslangValidator (apt install glslang-tools)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
const R = new URL('../../../js/', import.meta.url).href,
  W = (process.env.THAI || homedir() + '/thai') + '/work/roadside-glsl/';
mkdirSync(W, { recursive: true });
const { COMMON } = await import(R + 'shade/common.js');
const { WIND_GLSL } = await import(R + 'shade/wind.js');
const S = await import(R + 'th/roadside/shade.js'),
  X = await import(R + 'shade/road.js');
const V = `#version 300 es
#define attribute in
#define varying out
#define texture2D texture
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp sampler2DArray;
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
in vec3 position; in vec3 normal; in vec2 uv;
`,
  F = `#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define texture2D texture
#define textureCube texture
#define texture2DLodEXT textureLod
#define texture2DGradEXT textureGrad
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp sampler2DArray;
uniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;
`;
const fum = readFileSync(new URL('th/roadside/fumes.js', R), 'utf8'),
  glo = readFileSync(new URL('th/roadside/glow.js', R), 'utf8'),
  pick = (n, fum) => {
    const i = fum.indexOf(`const ${n} = \``) + n.length + 10;
    return fum
      .slice(i, fum.indexOf('`;', i))
      .replace(/\$\{PUFFS\}/g, '9')
      .replace(/\$\{REACH\}/g, '75')
      .replace('${WIND_GLSL}', WIND_GLSL);
  };
const L = {
  pile: [S.PILE_VS, COMMON + S.PILE_FS],
  pileshadow: [S.PILE_VS, S.PILE_SHADOW],
  road: [X.ROAD_VS, COMMON + X.ROAD_FS],
  deck: [X.DECK_VS, COMMON + X.DECK_FS],
  walk: [X.ROAD_VS, COMMON + X.WALK_FS],
  fumes: [pick('VS', fum), COMMON + pick('FS', fum)],
  glow: [pick('VS', glo), COMMON + pick('FS', glo)],
};
for (const [n, [v, f]] of Object.entries(L)) {
  writeFileSync(W + n + '.vert', V + v);
  writeFileSync(W + n + '.frag', F + f);
  for (const e of ['.vert', '.frag']) {
    const r = spawnSync('glslangValidator', [W + n + e], { encoding: 'utf8' });
    const src = (e === '.vert' ? V + v : F + f).split('\n');
    const bad = r.stdout
      .split('\n')
      .filter((l) => /ERROR/.test(l))
      .slice(0, 5);
    console.log(n + e, r.status === 0 ? 'ok' : 'FAILED');
    for (const b of bad) console.log('  ', b, '|', (src[+(b.match(/0:(\d+)/)?.[1] || 1) - 1] || '').trim().slice(0, 160));
  }
}
