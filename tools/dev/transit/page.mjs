// the page's part of transit without a browser: do the shaders pass (needs glslangValidator), and what does a frame cost at 13 places?
//   timeout 110 node tools/dev/transit/page.mjs
import { root } from './stub.mjs';
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const { COMMON } = await import(root + 'js/shade/common.js'),
  skin = await import(root + 'js/th/transit/skin.js');
const pre = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DShadow;
`,
  V =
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
let bad = 0;
for (const [n, s, v] of [
  ['many', skin.MANY_VS, 1],
  ['one', skin.ONE_VS, 1],
  ['skin', COMMON + skin.SKIN_FS],
  ['still', COMMON + skin.STILL_FS],
  ['pane', COMMON + skin.PANE_FS],
  ['cast', skin.CAST_FS],
]) {
  const f = tmpdir() + '/transit-' + n + (v ? '.vert' : '.frag'),
    src = (v ? V : F) + s;
  writeFileSync(f, src);
  const r = spawnSync('glslangValidator', [f], { encoding: 'utf8' }),
    L = src.split('\n');
  const e = (r.stdout + (r.error || '')).split('\n').filter((l) => /ERROR|Error/.test(l));
  bad += e.length;
  console.log('shader', n, e.length ? 'BAD' : 'ok');
  for (const l of e.slice(0, 6))
    console.log('  ', l, '\n     ', (L[+(l.match(/:(\d+):/) || [])[1] - 1] || '').trim().slice(0, 180));
}
const M = await import(root + 'js/th/transit/index.js'),
  { O, frameOf } = await import(root + 'js/land/frame.js'),
  hooks = await import(root + 'js/hooks.js');
let now = 3e7;
M.transit.time = () => now;
await M.init();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function stay(name, e, n, frames = 60) {
  const [x, z] = frameOf(e, n);
  O.x = x;
  O.z = z;
  const eye = { x: e - x, y: 2, z: -n - z };
  let worst = 0;
  for (let i = 0; i < frames; i++) {
    now += 0.05;
    const t = performance.now();
    M.update(0.05, eye);
    if (i > frames * 0.7) worst = Math.max(worst, performance.now() - t);
    hooks.runJobs(20);
    await wait(12);
    if (i === frames - 20)
      for (let k = 0; k < 300 && !M.settled(); k++) {
        M.update(0.05, eye);
        hooks.runJobs(20);
        await wait(15);
      }
  }
  console.log(name.padEnd(16), JSON.stringify(M.count()), 'update', worst.toFixed(2), 'ms', M.settled() ? '' : 'NOT SETTLED');
}
for (const id of ['dmk', 'bkk', 'cnx', 'hkt']) {
  while (!M.transit.fields) await wait(20);
  const f = M.transit.fields.find((q) => q.id === id),
    [x, z] = frameOf(f.land.a[0] + 60, f.land.a[1]);
  await stay(id, f.land.a[0] + 60, f.land.a[1], 240);
}
const at = (id, s) => {
  const l = M.transit.lines.find((q) => q.id === id);
  return l;
};
await stay('Tha Tien', -4403, 131);
await stay('Aphiwat', 1160, 6570);
const phi = M.transit.boats?.find((b) => b.id === 'phiphi').stations;
if (phi) {
  await stay('Phi Phi', phi[1].E, phi[1].N);
  await stay('Rassada', phi[0].E, phi[0].N);
}
for (const [id, k] of [
  ['south', 'หัวหิน'],
  ['north', 'เชียงใหม่'],
  ['namtok', 'ถ้ำกระแซ'],
  ['maeklong', 'แม่กลอง'],
  ['ubon', 'แก่งคอย'],
]) {
  const l = at(id);
  if (!l.course) {
    l.asked ??= M.ask('line', { line: id }).then((d) => l.take(d));
    await l.asked;
  }
  const q = l.stations.find((q) => q.th.includes(k));
  if (!q) {
    console.log('no station', id, k);
    continue;
  }
  await stay(q.en, q.E, q.N, 80);
}
console.log(bad ? 'BAD' : 'shaders well');
process.exit(0);
