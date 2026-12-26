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
const { trials, course } = await import('../../../js/play/hud/jobs.js');
for (const d of trials) {
  const t = performance.now();
  const r = await course(d, (a, b, by) => ask('route', { from: a, to: b, by })).catch((e) => String(e));
  console.log(
    d.id,
    d.title[0],
    r?.length ? `${(r.length / 1000).toFixed(1)} km ${(r.seconds / 60).toFixed(0)} min` : r,
    (performance.now() - t).toFixed(0),
  );
}
