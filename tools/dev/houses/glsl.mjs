// node tools/dev/houses/glsl.mjs [--win]: checks the shaders of the houses with glslangValidator (apt-get install glslang-tools), as three.js would hand
// them to WebGL2; --win: the form that Windows gets. At the end uniforms that no file of the engine names (cameraPosition uFade tGoods are right)
import { fileURLToPath as pathOf } from 'node:url';
import { mkdirSync as folder } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const R = pathOf(new URL('../../../js/', import.meta.url)),
  D = (process.env.THAI || process.env.HOME + '/thai') + '/work/houses-glsl/';
folder(D, { recursive: true });
globalThis.FORCE_WIN = process.argv.includes('--win');
const { NEAR_VS, NEAR_SHADOW, nearFS } = await import(R + 'th/houses/shade.js');
const { BOX_VS, POLY_VS, FACADE, FAR_HOUSE, COMMON } = await import(R + 'glsl.js');
const V = `#version 300 es
#define attribute in
#define varying out
#define texture2D texture
precision highp float;
precision highp int;
uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix;
uniform vec3 cameraPosition;
in vec3 position; in vec3 normal; in vec2 uv;
`,
  F = `#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define texture2D texture
#define textureCube texture
precision highp float;
precision highp int;
precision highp sampler2DArray; precision highp sampler2DShadow; precision highp sampler3D;
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
`;
const list = {
  'near.vert': V + NEAR_VS,
  'near.frag': F + nearFS(false),
  'fade.frag': F + nearFS(true),
  'shadow.frag': F + NEAR_SHADOW,
  'box.vert': V + BOX_VS,
  'poly.vert': V + POLY_VS,
  'far.frag': F + FAR_HOUSE + COMMON + FACADE + 'void main(){gl_FragColor=vec4(building(),1.);}',
};
// for tools/windows-shaders/run.sh: SHADERS=$THAI/work/houses-glsl/win
if (globalThis.FORCE_WIN) {
  folder(D + 'win', { recursive: true });
  const pairs = {
    near: ['near.vert', 'near.frag'],
    fade: ['near.vert', 'fade.frag'],
    shadow: ['near.vert', 'shadow.frag'],
    far: ['box.vert', 'far.frag'],
  };
  for (const [n, [v, f]] of Object.entries(pairs)) {
    writeFileSync(D + `win/${n}.v`, list[v]);
    writeFileSync(D + `win/${n}.f`, list[f]);
  }
  writeFileSync(D + 'win/names.txt', Object.keys(pairs).join('\n') + '\n');
}
let bad = 0;
for (const [n, s] of Object.entries(list)) {
  writeFileSync(D + n, s);
  try {
    execFileSync('glslangValidator', [D + n], { encoding: 'utf8' });
    console.log(n, 'ok', s.length);
  } catch (e) {
    bad++;
    console.log(
      n,
      'FAILS\n' +
        String(e.stdout)
          .split('\n')
          .filter((l) => /ERROR/.test(l))
          .slice(0, 12)
          .join('\n'),
    );
    const ln = +(String(e.stdout).match(/:(\d+):/) || [])[1];
    if (ln)
      console.log(
        '   >',
        s
          .split('\n')
          .slice(ln - 2, ln + 1)
          .join('\n   > '),
      );
  }
}
import { readFileSync } from 'node:fs';
const src = [
  'engine.js',
  'sky/index.js',
  'mod/signs.js',
  'mod/weather.js',
  'shadows.js',
  'lights.js',
  'mod/lights.js',
  'land/index.js',
  'mod/streets.js',
  'land/maps.js',
]
  .map((f) => {
    try {
      return readFileSync(R + f, 'utf8');
    } catch {
      return '';
    }
  })
  .join('\n');
const names = [
  ...new Set(
    [...list['near.frag'].matchAll(/uniform\s+(?:highp\s+|lowp\s+)?\w+\s+([^;]+);/g)].flatMap((q) =>
      q[1].split(',').map((x) => x.trim().replace(/\[.*/, '')),
    ),
  ),
];
console.log('named nowhere in the engine:', names.filter((n) => !new RegExp('\\b' + n + '\\b').test(src)).join(' '));
process.exit(bad ? 1 : 0);
