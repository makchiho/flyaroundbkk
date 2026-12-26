// the whole desk worker in Node, with the real files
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
const ask = (what, q) =>
  new Promise((ok, no) => {
    wait.set(++id, [ok, no]);
    self.onmessage({ data: { id, what, ...q } });
  });
const cpu = async (n, f) => {
  const a = process.cpuUsage(),
    r = await f(),
    b = process.cpuUsage(a);
  console.log(n, ((b.user + b.system) / 1000).toFixed(0) + ' ms cpu', JSON.stringify(r)?.slice(0, 700));
  return r;
};
const L = (r) => r.map((p) => `${p.name}/${p.th}(${p.kind}${(p.far / 1000).toFixed(0)}km)`).join(' ; ');
await cpu('where', () => ask('where', { E: -2380, N: -400 }));
await cpu('where', () => ask('where', { E: -168200, N: 557400 }));
for (const q of [
  'hua hin',
  'pai',
  'sayam',
  'thonglor',
  'krabi',
  'railay',
  'น้ำตกเอราวัณ',
  'erawan',
  'khao yai',
  'betong',
  'mae klong',
  'suan luang',
  'wat arun',
  'doi inthanon',
  'ko lipe',
  'ปาย',
  'nong khai',
  'bang rak',
  'cha-am',
  'phimai',
  'sukhothai',
  'pattaya',
])
  await cpu(q, async () => L((await ask('find', { q, E: 0, N: 0, n: 3 })) || []));
await cpu('near Yaowarat', async () => L(await ask('near', { E: -2380, N: -400, r: 900, n: 12 })));
await cpu('near CM', async () => L(await ask('near', { E: -168200, N: 557400, r: 900, n: 20 })));
await cpu('near CM 5 km', async () => (await ask('near', { E: -168200, N: 557400, r: 5200, n: 300 })).length);
await cpu('inside CM', async () => L(await ask('inside', { E0: -171000, N0: 555000, E1: -165000, N1: 560000, k: 6, n: 40 })));
await cpu('inside south', async () =>
  L(await ask('inside', { E0: -280000, N0: -660000, E1: -180000, N1: -600000, k: 90, n: 40 })),
);
const A = await cpu('areas', async () => {
  const a = await ask('areas', {});
  return a.provinces.length;
});
console.log((process.memoryUsage().rss / 1e6).toFixed(0), 'MB');
