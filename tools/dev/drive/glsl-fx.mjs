import { tmpdir } from 'os';
import { execFileSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
const D = new URL('../../../js/', import.meta.url).href;
const src = readFileSync(new URL(D + 'play/wheels-fx.js'), 'utf8');
const get = (n) => new RegExp(n + ' = `([\\s\\S]*?)`').exec(src)[1];
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const noop = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : noop),
  apply: () => noop,
  construct: () => noop,
  set: () => true,
});
set('window', globalThis);
set('matchMedia', () => ({ matches: false }));
set('addEventListener', () => {});
set('location', { search: '', href: 'http://x/', pathname: '/' });
set('navigator', { userAgent: 'X11', platform: 'Linux' });
set('document', { createElement: () => ({ getContext: () => noop }) });
const { COMMON } = await import(D + 'shade/common.js');
const PRE = (v) =>
  `#version 300 es\n${v ? '#define attribute in\n#define varying out' : '#define varying in\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor'}\n#define texture2D texture\n#define textureCube texture\n#define texture2DLodEXT textureLod\nprecision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler3D;precision highp sampler2DArray;precision highp sampler2DShadow;\n${v ? 'uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;in vec3 position;in vec3 normal;in vec2 uv;\n' : 'uniform mat4 viewMatrix;uniform vec3 cameraPosition;\n'}`;
for (const [n, ext, c] of [
  ['PUFF_VS', 'vert', 0],
  ['PUFF_FS', 'frag', 1],
  ['TRACK_VS', 'vert', 0],
  ['TRACK_FS', 'frag', 1],
  ['LAMP_FS', 'frag', 0],
]) {
  const f = tmpdir() + '/drive-y.' + ext;
  writeFileSync(f, PRE(ext === 'vert') + (c ? COMMON : '') + get(n));
  try {
    execFileSync('glslangValidator', [f]);
    console.log(n, 'ok');
  } catch (e) {
    console.log(
      n,
      'BAD',
      String(e.stdout)
        .split('\n')
        .filter((l) => /ERROR/.test(l))
        .slice(0, 5)
        .join('\n'),
    );
  }
}
process.exit(0);
