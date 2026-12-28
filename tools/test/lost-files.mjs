// node tools/test/lost-files.mjs: a file that is missing, broken or never answers must not keep the land waiting. Each kind of file that the worker of the
// land (js/land/worker.js) can do without fails in every way there is, each time in a process of its own; the pieces of land come all the same
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
const [, me, kind, way] = process.argv,
  KINDS = {
    hills: /js\/land\/hills\/.*png/,
    list: /hills\/list\.js/,
    rock: /js\/th\/.*\/rock\.js/,
    map: /th\/map\//,
    pictures: /th\/land\/m?c\//,
  },
  WAYS = ['404', '500', 'broken', 'refused', 'silent'];
if (!kind) {
  const all = [
    ['none', 'none'],
    ...Object.keys(KINDS).flatMap((k) => (k === 'list' || k === 'rock' ? ['refused'] : WAYS).map((w) => [k, w])),
  ];
  for (const [k, w] of all) {
    // only the small files have a limit of time; for the others silence is the browser's business
    if (w === 'silent' && k !== 'hills') continue;
    const r = spawnSync(process.execPath, [me, k, w], { encoding: 'utf8', timeout: 120000 });
    assert.equal(r.status, 0, `${k} ${w}: ${r.stdout}${r.stderr}`);
    console.log('  ' + r.stdout.trim());
  }
  console.log('lost-files ok');
} else {
  const bad = KINDS[kind] || /$^/,
    answer = {
      404: () => new Response(null, { status: 404 }),
      500: () => new Response(null, { status: 500 }),
      broken: () => new Response(new Uint8Array(500).fill(7)),
      refused: () => Promise.reject(new TypeError('Failed to fetch')),
      silent: (how) =>
        new Promise((_, no) => {
          // (a clock of AbortSignal alone does not keep Node awake)
          const awake = setInterval(() => 0, 500);
          how?.signal?.addEventListener('abort', () => (clearInterval(awake), no(how.signal.reason)));
        }),
    };
  let failed = 0;
  registerHooks({
    resolve(at, context, next) {
      const r = next(at, context);
      if (/^(list|rock)$/.test(kind) && bad.test(r.url)) {
        failed++;
        throw new TypeError('Failed to fetch dynamically imported module');
      }
      return r;
    },
  });
  globalThis.fetch = async (u, how) => {
    const f = fileURLToPath(String(u).split('?')[0]);
    if (bad.test(f)) return (failed++, answer[way](how));
    try {
      return new Response(readFileSync(f));
    } catch {
      return new Response(null, { status: 404 });
    }
  };
  globalThis.createImageBitmap = async (b) => {
    if ((await b.arrayBuffer()).byteLength === 500) throw new Error('The source image could not be decoded');
    return { width: 2048, height: 2048, close() {} };
  };
  globalThis.OffscreenCanvas = class {
    getContext() {
      return { canvas: this, drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
    }
  };
  const said = new Set();
  console.warn = (...a) => said.add(a.join(' '));
  let done;
  globalThis.postMessage = (m) => done(m);
  globalThis.onmessage = null;
  globalThis.self = globalThis;
  await import('../../js/land/worker.js');
  const { geo } = await import('../../js/land/frame.js'),
    { squares } = await import('../../js/land/index.js').then(() => import('../../js/land/hills/list.js')).catch(() => ({})),
    // Phuket has all of it: hills given back, houses, pictures; Sail Rock is a place that shapes its ground
    [E, N] = kind === 'rock' ? geo(99.99046, 9.945) : geo(98.33, 7.95),
    t0 = Date.now(),
    out = [];
  if (kind === 'hills' && squares)
    assert(squares.has([(E + 25500) / 80000, (N + 30000) / 80000].map(Math.floor).join('_')), 'there are hills in this square');
  for (const [d, step, l] of [
    ['heights', 2.44, 0],
    ['close', 2.44, 0],
    ['tint', 9.77, 2],
    ['heights', 156.25, 3],
  ]) {
    // prettier-ignore
    const o = await new Promise((ok) => {
      done = ok;
      globalThis.onmessage({ data: { id: 1, do: d, step, l, fine: true, month: 8, r: [Math.floor((E + 25500) / step), Math.floor((N + 30000) / step), 32, 32] } });
    });
    assert(!o.err, `${d}: ${o.err}`);
    if (o.a) for (const v of o.a) assert(Number.isFinite(v), 'heights are numbers');
    out.push(d);
  }
  if (kind !== 'none') assert(failed, 'nothing was asked for: ' + kind);
  if (kind === 'hills' || kind === 'list') assert.equal(said.size, 1, 'said once: ' + [...said].join(' | '));
  console.log(
    kind,
    way,
    `${out.length} pieces came in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${failed} times failed`,
    [...said].join(' | ').slice(0, 120),
  );
  process.exit(0);
}
