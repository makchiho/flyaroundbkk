// node tools/test/standing.mjs [lon,lat ...] : does what is planted stand on the ground that is drawn? Two workers of the land, as the page has
// them, one drawing the heights and one planting the trees; each has seen other places before, files come late and in any order, and every one
// fails the first time. Then every tree of the square and of its neighbours is held against the table of heights the page reads
// (land.at, boulders, and in the shaders the grass, the stones and the far crowns, which know no other ground).
// CALM=1: no file fails.
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
if (!isMainThread) {
  const seen = new Set();
  globalThis.fetch = async (u) => {
    const at = new URL(String(u).split('?')[0], root);
    await new Promise((ok) => setTimeout(ok, Math.random() * 60));
    if (!process.env.CALM && /th\/land\//.test(at.href) && !seen.has(at.href)) {
      seen.add(at.href);
      if (Math.random() < 0.5) throw new TypeError('Failed to fetch');
      return new Response(null, { status: 503 });
    }
    return readFile(at).then((b) => new Response(b), () => new Response(null, { status: 404 })); // prettier-ignore
  };
  console.warn = () => {}; // samples lack files that woods.js can do without
  globalThis.onmessage = null; // (assigned by worker.js)
  globalThis.postMessage = (m) => parentPort.postMessage(m);
  await import('../../js/land/worker.js');
  parentPort.on('message', (data) => globalThis.onmessage({ data }));
  parentPort.postMessage({ id: 0 });
} else {
  const { geo } = await import('../../js/land/frame.js'),
    { WEST, SOUTH, old } = await import('../../js/land/height.js');
  const spots = {
    'Mae Taeng': '98.8605,19.2155 98.845,19.205 98.88,19.23 98.90,19.19',
    Pai: '98.44,19.36 98.42,19.33 98.47,19.38 98.50,19.31',
    'Khun Tan': '99.27,18.50 99.24,18.47 99.30,18.53 99.22,18.43',
    'Doi Inthanon': '98.4867,18.5885 98.4797,18.5533 98.52,18.54 98.45,18.62',
    'Khao Sok': '98.53,8.91 98.56,8.94 98.60,8.97 98.50,8.88',
    'Phi Phi': '98.766,7.6785 98.7714,7.7380 98.758,7.745 98.782,7.735',
    Railay: '98.8375,8.0115 98.845,8.018 98.83,8.03 98.85,8.03',
    'Doi Suthep': '98.9212,18.8047 98.895,18.815',
  };
  const list = process.argv[2]
    ? process.argv.slice(2).map((s) => ['given', s])
    : Object.entries(spots).flatMap(([n, l]) => l.split(' ').map((s) => [n, s]));
  const hand = async () => {
    const w = new Worker(new URL(import.meta.url)),
      open = new Map();
    let n = 0;
    await new Promise((ok, no) => {
      w.on('error', no);
      w.on('message', (m) => (m.id ? open.get(m.id)?.(m) : ok()));
    });
    return { w, ask: (m) => new Promise((ok) => (open.set(++n, ok), w.postMessage({ id: n, ...m }))) };
  };
  const [ground, trees] = await Promise.all([hand(), hand()]),
    STEP = 4.8828125, // the page's second window
    CELL = 625,
    n = CELL / STEP;
  // the one has been on a flight and knows the wide squares, the other comes from the south
  const wide = async (E, N) => {
    const s = 78.125;
    const r = await ground.ask({ do: 'heights', l: 3, step: s, r: [Math.floor((E - WEST) / s) - 32, Math.floor((N - SOUTH) / s) - 32, 64, 64] });
    assert(!r.err, r.err);
  };
  // a worker that has lost the index of the files would draw a made-up country, and well agree with another one that has lost it too
  const [e, m] = geo(98.4867, 18.5885).map((v, i) => Math.floor((v - [WEST, SOUTH][i]) / STEP));
  for (const w of [ground, trees]) {
    const r = await w.ask({ do: 'heights', l: 1, step: STEP, r: [e, m, 2, 2] });
    assert(!r.err && Math.abs(r.a[0] - 2560) < 40, 'not Doi Inthanon: ' + (r.err || r.a[0]));
  }
  let all = 0,
    bare = 0;
  for (const [i, [name, at]] of list.entries()) {
    const [E, N] = geo(...at.split(',').map(Number)),
      a = Math.floor((E - WEST) / CELL),
      b = Math.floor((N - SOUTH) / CELL);
    if (i % 2 === 0) await wide(E, N);
    const [T, G] = await Promise.all([
      trees.ask({ do: 'woods', a, b, thin: 1 }),
      ground.ask({ do: 'heights', l: 1, step: STEP, r: [a * n, b * n, n + 2, n + 2] }),
      // others ask meanwhile, for ground far away
      trees.ask({ do: 'woods', a: a + 64 * ((i % 3) - 1), b: b + 32, thin: 1 }),
    ]);
    assert(!T.err && !G.err, `${name}: ${T.err || G.err}`);
    const high = (x, y) => {
      const u = x / STEP,
        v = y / STEP,
        c = Math.floor(u),
        r = Math.floor(v),
        h = (i, j) => G.a[((r + j) * (n + 2) + c + i) * 2];
      return (h(0, 0) * (1 - u + c) + h(1, 0) * (u - c)) * (1 - v + r) + (h(0, 1) * (1 - u + c) + h(1, 1) * (u - c)) * (v - r);
    };
    const off = [];
    for (const [t, y] of [[T.t, T.yt], [T.show, T.ys]]) // prettier-ignore
      for (let k = 0; k < (y?.length || 0); k++)
        off.push(Math.abs(y[k] - high((t[k * 4] / 65535) * CELL, (t[k * 4 + 1] / 65535) * CELL)));
    off.sort((p, q) => p - q);
    if (!off.length) bare++;
    else {
      const mid = off[off.length >> 1],
        most = off[Math.floor(off.length * 0.98)];
      console.log(`${name} ${at}: ${off.length / 2} trees, off by ${mid.toFixed(2)} m, 98 of 100 below ${most.toFixed(1)}, worst ${off.at(-1).toFixed(1)}`);
      assert(mid < 0.8 && most < 6, `${name} ${at}: trees off the ground`);
    }
    all += off.length / 2;
  }
  console.log(`${all} trees at ${list.length} places (${bare} without any) stand on the ground`);
  assert(all > 200 || process.argv[2]);
  await Promise.all([ground.w.terminate(), trees.w.terminate()]);
}
