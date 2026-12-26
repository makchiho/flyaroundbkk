// node tools/dev/kit/smith.mjs [PLACE ...]: what the worker does for a place, how long it takes and how much it hands over
import { Smith, buffers } from '../../../js/th/kit/smith.js';
for (const n of process.argv[2] ? process.argv.slice(2) : ['village-wat', 'brick-ruin', 'forms', 'swatches']) {
  const m = await import(`../../../js/th/${n}/index.js`),
    s = new Smith(m.place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) } });
  let t = performance.now();
  console.log(n, await s.open(m.build));
  const f = await s.far();
  console.log(
    'far',
    f.tris,
    f.boxes.length,
    (performance.now() - t).toFixed(0) + 'ms',
    'asked',
    f.asked,
    'boards',
    f.boards.length,
    'MB',
    buffers(f).reduce((a, b) => a + b.byteLength, 0) / 1e6,
  );
  let w = 0,
    fl = 0,
    tr = 0;
  t = performance.now();
  for (const p of s.P.parts) {
    const o = await s.part(p.k, 1);
    tr += o.tris;
    if (o.hits) ((w += o.hits.walls.length / 6), (fl += o.hits.floors.length / 9));
    if (o.boards.length) console.log(p.name, 'boards', o.boards.length);
  }
  console.log('near', tr, 'walls', w, 'floors', fl, (performance.now() - t).toFixed(0) + 'ms');
  for (let i = 0; i < s.P.sets.length; i++) await s.copy(i, 0);
}
