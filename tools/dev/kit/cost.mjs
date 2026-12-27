// node tools/dev/kit/cost.mjs [-v] PLACE...: triangles from the dearest standpoint of a place, looking every way, on flat ground and without rows of
// copies. both: levels 1 and 2 of what stands near, as it is held in memory and while one fades into the other; drawn: only the finer of the two.
// -v: the twelve dearest parts there, at level 1 and at level 2
const R = new URL('../../../js/th/', import.meta.url).href;
const { Smith } = await import(R + 'kit/smith.js');
const v = process.argv.includes('-v');
for (const n of process.argv.slice(2)) {
  if (n === '-v') continue;
  const m = await import(R + n + '/index.js'),
    s = new Smith(m.place, { grid: { x: -60, z: -60, step: 1, n: 122, m: 122, h: new Float32Array(122 * 122) } });
  await s.open(m.build);
  const L = [];
  for (const p of s.P.parts) {
    const a = await s.part(p.k, 1),
      b = p.close ? await s.part(p.k, 2) : null;
    L.push({ p, a, b, box: a.box || p.box });
  }
  if (!L[0].box) {
    console.log(n, 'no box');
    continue;
  }
  const d = (b, x, y, z) =>
    Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5]));
  let best = [0];
  const pts = [];
  for (const l of L)
    if (l.b)
      for (const fx of [-0.1, 0.25, 0.5, 0.75, 1.1])
        for (const fz of [-0.1, 0.25, 0.5, 0.75, 1.1])
          pts.push([l.box[0] + (l.box[3] - l.box[0]) * fx, 1.7, l.box[2] + (l.box[5] - l.box[2]) * fz]);
  for (const e of pts) {
    let t = 0,
      w = [];
    for (const l of L) {
      const q = d(l.box, ...e);
      if (q < l.p.near) ((t += l.a.tris), w.push([l.p.name, l.a.tris, l.b && q < l.p.close ? l.b.tris : 0]));
      if (l.b && q < l.p.close) t += l.b.tris;
    }
    if (t > best[0]) best = [t, w, e];
  }
  const only = best[1] ? best[1].reduce((q, w) => q + (w[2] || w[1]), 0) : 0;
  console.log(n.padEnd(20), 'both', (best[0] / 1000).toFixed(0) + 'k', ' drawn', (only / 1000).toFixed(0) + 'k');
  if (v) for (const w of best[1].sort((a, b) => b[1] + b[2] - a[1] - a[2]).slice(0, 12)) console.log('   ', w.join('  '));
}
