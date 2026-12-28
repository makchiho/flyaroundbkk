// node --expose-gc tools/dev/ground/worker-memory.mjs [lon,lat ...]: what js/land/worker.js holds on to on a phone, where one worker does both the
// heights and the colours: the pieces round a place asked for in the order of js/land/stream.js. Pictures are empty ones of the true size.
// `sum`: a checksum of all pieces, to see that a change leaves the land as it was, byte for byte. RAW=1: no cleaning by hand in between, so that `held` and
// `peak` are what the engine lets lie. `held`: what is still in use after a job (Mbyte of tables), `peak`: the most there was at once without a tidy machine.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
globalThis.fetch = async (u) => {
  try {
    return new Response(readFileSync(fileURLToPath(String(u).split('?')[0])));
  } catch {
    return new Response(null, { status: 404 });
  }
};
// (the picture of the whole country has another size)
const dots = (b) => (b.size === FAR ? { width: 1976, height: 3504, close() {} } : { width: 2048, height: 2048, close() {} }),
  FAR = statSync(new URL('../../../th/land/far.webp', import.meta.url)).size;
globalThis.createImageBitmap = async (b, x, y, w, h, how) =>
  typeof x === 'number' ? { width: how?.resizeWidth ?? w, height: how?.resizeHeight ?? h, close() {} } : dots(b);
// dots that say where in the picture they lie
globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    Object.assign(this, { width: w, height: h });
  }
  getContext() {
    let [X, Y, W] = [0, 0, 0];
    return {
      canvas: this,
      drawImage: (p, x, y) => ([X, Y, W] = [-x, -y, p.width]),
      getImageData(x, y, w, h) {
        const data = new Uint8ClampedArray(w * h * 4);
        for (let r = 0, q = 0; r < h; r++)
          for (let c = 0; c < w; c++)
            for (let k = 0; k < 4; k++, q++) data[q] = (((c + X) * 31 + (r + Y) * 57 + k * 83 + W) * 7919) >> 6;
        return { data };
      },
    };
  }
};
globalThis.onmessage = null;
globalThis.self = globalThis;
globalThis.name = 'land, all in one';
let done = null;
globalThis.postMessage = (m) => done?.(m);
await import('../../../js/land/worker.js');
const { geo } = await import('../../../js/land/frame.js'),
  { Window } = await import('../../../js/land/windows.js'),
  { levels } = await import('../../../js/land/index.js'),
  { TEXELS } = await import('../../../js/land/cover.js');
const ask = (m) =>
  new Promise((ok) => {
    done = ok;
    globalThis.onmessage({ data: { id: 1, ...m } });
  });
const mb = () => process.memoryUsage().arrayBuffers / 1e6;
for (const at of process.argv.slice(2).length ? process.argv.slice(2) : ['98.2955,7.8965', '98.93,18.8']) {
  const [E, N] = geo(...at.split(',').map(Number)),
    H = levels.map((w) => new Window(w.n, w.step, w.chunk)),
    C = TEXELS.map((s, l) => new Window(1024, s, l ? 128 : 64));
  let held = 0,
    peak = 0,
    jobs = 0;
  const sum = createHash('sha256');
  const by = {},
    t0 = Date.now();
  for (;;) {
    let best = null;
    H.forEach((w, l) => {
      w.look(E, N);
      const m = w.inside() / (w.n * w.step * 0.5) + (4 - l) * 0.02;
      if (!w.full && (!best || m < best[0])) best = [m, w, l, 0];
    });
    C.forEach((w, l) => {
      w.look(E, N);
      const m = w.inside() / (w.n * w.step * 0.5) + 0.05 + (4 - l) * 0.03 + (l ? 0 : 0.1);
      if (!w.full && (!best || m < best[0])) best = [m, w, l, 1];
    });
    if (!best) break;
    const [, w, l, k] = best,
      q = w.next();
    if (!q) {
      w.full = true;
      continue;
    }
    const o = await ask(
      k ? { do: l ? 'tint' : 'close', step: w.step, fine: l < 3, month: 11, r: q.r } : { do: 'heights', l, step: w.step, r: q.r },
    );
    if (o.err) throw new Error(o.err);
    for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) sum.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    peak = Math.max(peak, mb());
    w.got(q);
    if (!process.env.RAW) globalThis.gc();
    const now = mb(),
      name = (k ? 'colours ' : 'heights ') + l;
    held = Math.max(held, now);
    by[name] = Math.max(by[name] || 0, Math.round(now));
    jobs++;
  }
  console.log(
    at,
    jobs,
    'jobs',
    ((Date.now() - t0) / 1000).toFixed(1) + ' s',
    'held',
    Math.round(held),
    'peak',
    Math.round(peak),
    'sum',
    sum.digest('hex').slice(0, 16),
    JSON.stringify(by),
  );
}

process.exit(0);
