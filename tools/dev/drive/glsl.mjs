import { tmpdir } from 'os';
// compiles the garage's shaders with glslangValidator, in both variants
import { execFileSync } from 'child_process';
import { writeFileSync } from 'fs';
const D = new URL('../../../js/', import.meta.url).href;
const noop = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : noop),
  apply: () => noop,
  construct: () => noop,
  set: () => true,
});
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('window', globalThis);
set('addEventListener', () => {});
set('location', { search: process.argv[2] === 'win' ? '?win' : '', href: 'http://x/', pathname: '/' });
set('navigator', {
  userAgent: process.argv[2] === 'win' ? 'Windows NT 10.0' : 'X11; Linux',
  hardwareConcurrency: 4,
  platform: process.argv[2] === 'win' ? 'Win32' : 'Linux',
});
set('devicePixelRatio', 1);
set('innerWidth', 800);
set('innerHeight', 600);
set('matchMedia', () => ({ matches: false, addEventListener() {} }));
set('document', {
  createElement: () => ({ getContext: () => noop, style: {}, addEventListener() {}, width: 1, height: 1 }),
  addEventListener() {},
  documentElement: { style: {} },
  querySelector: () => null,
  getElementById: () => null,
  baseURI: 'http://x/',
  fonts: { load: async () => [], add() {}, ready: Promise.resolve() },
  body: { append() {} },
});
set('localStorage', { getItem: () => null, setItem() {} });
set(
  'FontFace',
  class {
    load() {
      return Promise.resolve(this);
    }
  },
);
set(
  'Worker',
  class {
    postMessage() {}
    addEventListener() {}
  },
);
set('fetch', () => new Promise(() => {}));
const { WIN } = await import(D + 'shade/common.js');
console.log('WIN', WIN);
const { skins } = await import(D + 'play/garage/skin.js');
const { MODELS } = await import(D + 'traffic/models.js');
const PRE = (v) =>
  `#version 300 es\n${v ? '#define attribute in\n#define varying out' : '#define varying in\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor'}\n#define texture2D texture\n#define textureCube texture\n#define texture2DLodEXT textureLod\nprecision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler3D;precision highp sampler2DArray;precision highp sampler2DShadow;precision highp isampler2D;precision highp usampler2D;\n${v ? 'uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;in vec3 position;in vec3 normal;in vec2 uv;\n' : 'uniform mat4 viewMatrix;uniform vec3 cameraPosition;\n'}`;
const T = {
  car: [
    { trim: MODELS.sedan.trim, shader: { cars: true } },
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  big: [
    { trim: MODELS.bus.trim, shader: { bigs: true }, styles: Array.from({ length: 36 }, () => [0, 0, 0, 0]) },
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  bike: [{ trim: MODELS.scoot.trim, shader: { bikes: true } }],
  boat: [{ trim: MODELS.scoot.trim, shader: { bikes: true, boats: true } }],
};
for (const k in T) {
  const o = skins(...T[k]);
  for (const p of ['body', 'inside', 'glass']) {
    const m = o[p];
    if (!m) continue;
    const M = Array.isArray(m) ? m[0] : m;
    for (const [ext, src] of [
      ['vert', M.vertexShader],
      ['frag', M.fragmentShader],
    ]) {
      const f = tmpdir() + '/drive-x.' + ext;
      writeFileSync(
        f,
        PRE(ext === 'vert') +
          (M.defines
            ? Object.entries(M.defines)
                .map(([a, b]) => `#define ${a} ${b}\n`)
                .join('')
            : '') +
          src,
      );
      try {
        execFileSync('glslangValidator', [f]);
        console.log(k, p, ext, 'ok', src.length);
      } catch (e) {
        console.log(
          k,
          p,
          ext,
          'BAD',
          String(e.stdout)
            .split('\n')
            .filter((l) => /ERROR/.test(l))
            .slice(0, 6)
            .join('\n'),
        );
      }
    }
  }
}
process.exit(0);
