import fs from 'node:fs';
globalThis.fetch = async (u) => {
  const f = decodeURI(String(u).replace('file://', ''));
  try {
    return new Response(fs.readFileSync(f));
  } catch {
    return new Response('', { status: 404 });
  }
};
const { gather } = await import('../../../js/play/hud/atlas.js');
const { paint } = await import('../../../js/play/hud/ink.js');
for (const [n, E, N, k, w = 512] of [
  ['bkk 16', 0, 0, 16],
  ['bkk 2', -2300, -400, 2],
  ['cm 2', -168200, 557400, 2],
  ['cm 32', -168200, 557400, 32],
  ['phuket 32', -233000, -622000, 32],
  ['all 1500', 0, 0, 1500],
]) {
  const t = performance.now(),
    a = process.cpuUsage();
  try {
    const D = await gather(E - (w * k) / 2, N - (w * k) / 2, E + (w * k) / 2, N + (w * k) / 2, k),
      b = process.cpuUsage(a);
    let ops = 0;
    const g = new Proxy({}, { get: (o, p) => (p in o ? o[p] : () => ops++), set: (o, p, v) => ((o[p] = v), true) });
    const t1 = performance.now();
    D.base = null;
    paint(g, { E: E - (w * k) / 2, N: N + (w * k) / 2, k, size: w, s: 1 }, D);
    console.log(
      n,
      'roads',
      D.roads.length,
      'houses',
      D.houses.length,
      'water',
      D.water.length,
      'wet',
      D.wet?.length,
      'borders',
      D.borders?.map((b) => b.length).join(),
      'ops',
      ops,
      ((b.user + b.system) / 1000).toFixed(0) + ' ms',
      (performance.now() - t1).toFixed(0) + ' ms paint',
    );
  } catch (e) {
    console.log(n, 'FAIL', e.stack.split('\n').slice(0, 4).join(' | '));
  }
}
