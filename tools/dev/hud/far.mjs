import fs from 'node:fs';
globalThis.fetch = async (u) => {
  const f = decodeURI(String(u).replace('file://', ''));
  try {
    return new Response(fs.readFileSync(f));
  } catch {
    return new Response('', { status: 404 });
  }
};
const wait = new Map();
let id = 0;
globalThis.self = {
  postMessage: (d) => {
    const w = wait.get(d.id);
    wait.delete(d.id);
    d.err ? w[1](new Error(d.err)) : w[0](d.a);
  },
};
await import('../../../js/play/hud/desk-worker.js');
const { geo } = await import('../../../js/land/frame.js');
const ask = (what, q) =>
  new Promise((ok, no) => {
    wait.set(++id, [ok, no]);
    self.onmessage({ data: { id, what, ...q } });
  });
const P = {
  yaowarat: [100.5095, 13.7408],
  siam: [100.534, 13.7455],
  chiangmai: [98.9931, 18.7877],
  pai: [98.4407, 19.3587],
  phuket: [98.3869, 7.8841],
  betong: [101.0717, 5.7731],
  khorat: [102.0978, 14.9799],
  ubon: [104.8594, 15.2287],
  huahin: [99.9577, 12.5684],
  maesai: [99.8779, 20.4274],
  mukdahan: [104.7235, 16.5434],
  samui: [100.0136, 9.5357],
  maehongson: [97.9654, 19.302],
};
for (const [a, b, by] of [
  ['yaowarat', 'siam'],
  ['yaowarat', 'chiangmai'],
  ['yaowarat', 'chiangmai'],
  ['chiangmai', 'pai', 'scooter'],
  ['chiangmai', 'maehongson'],
  ['phuket', 'maesai'],
  ['betong', 'mukdahan'],
  ['yaowarat', 'huahin', 'tuktuk'],
  ['khorat', 'ubon'],
  ['yaowarat', 'samui'],
  ['yaowarat', 'phuket'],
]) {
  const c = process.cpuUsage(),
    t = performance.now(),
    r = await ask('route', { from: geo(...P[a]), to: geo(...P[b]), by: by || 'car' }).catch((e) => e),
    d = process.cpuUsage(c);
  console.log(
    `${a} -> ${b}`,
    r?.length ? `${(r.length / 1000).toFixed(0)} km ${(r.seconds / 3600).toFixed(1)} h, ${r.steps.length} steps` : r,
    ((d.user + d.system) / 1000).toFixed(0) + ' ms cpu',
    (performance.now() - t).toFixed(0),
  );
  if (r?.steps)
    console.log(
      '   ',
      r.steps
        .filter((s) => s.ref || s.name)
        .slice(0, 40)
        .map((s) => `${(s.at / 1000).toFixed(1)} ${s.kind} ${s.name?.[0] || ''}${s.ref?.[0] ? '(' + s.ref[0] + ')' : ''}`)
        .join(' | ')
        .slice(0, 2600),
    );
}
console.log((process.memoryUsage().rss / 1e6).toFixed(0), 'MB');
