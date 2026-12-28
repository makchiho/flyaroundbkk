// node tools/dev/sukhothai/thrown.cjs URL id [...] : what a phone's page makes and throws away while it comes up at a place, from opening until everything stands.
// Every array, file and picture from 8 KB on, in the page and in its workers, by the line that made it: MB made, MB of it still alive after a clean-up. The unpacked page.
const { chromium, devices } = require('playwright');
const [url, ...ids] = process.argv.slice(2);
const root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
// runs first in the page and in every worker
const watch = () => {
  const by = new Map(), ends = [], g = globalThis; // prettier-ignore
  g.__sum = 0;
  Error.stackTraceLimit = 14;
  const where = () => {
    const L = new Error().stack.split('\n').map((l) => /(?:at (?:async )?(\S+) \()?https?:\/\/[^/]+\/(?:.*?\/)?((?:js|lib)\/[^?:]+)[^:]*:(\d+)/.exec(l)).filter(Boolean); // prettier-ignore
    const own = L.filter((q) => !q[2].startsWith('lib/'));
    return (own.length ? own : L).slice(0, 2).map((q) => `${q[2].slice(3)}:${q[3]} ${q[1] ?? ''}`.trim()).join(' < ') || '?'; // prettier-ignore
  };
  const note = (o, n, kind) => {
    if (n < 8192) return;
    const k = kind + ' ' + where(), e = by.get(k) ?? by.set(k, { made: 0, n: 0, live: [] }).get(k); // prettier-ignore
    e.made += n;
    e.n++;
    if (o) e.live.push([new WeakRef(o), n]);
    g.__sum += n;
  };
  const buf = (b) => (b instanceof ArrayBuffer ? b : null);
  for (const k of [
    'Float32Array',
    'Float64Array',
    'Uint32Array',
    'Int32Array',
    'Uint16Array',
    'Int16Array',
    'Uint8Array',
    'Int8Array',
    'Uint8ClampedArray',
    'ArrayBuffer',
    'Float16Array',
  ]) {
    // prettier-ignore
    const was = g[k];
    if (!was) continue;
    g[k] = new Proxy(was, {
      construct(T, a, N) {
        const o = Reflect.construct(T, a, N === g[k] ? T : N);
        if (k === 'ArrayBuffer') note(o, o.byteLength, 'array');
        else if (!(a[0] instanceof ArrayBuffer) && !(a[0]?.buffer === o.buffer) && !(g.SharedArrayBuffer && a[0] instanceof SharedArrayBuffer)) note(buf(o.buffer), o.byteLength, 'array'); // prettier-ignore
        return o;
      },
    });
    was.prototype.constructor = was;
    if (was.prototype.slice) {
      const sl = was.prototype.slice;
      was.prototype.slice = function (...a) { const o = sl.apply(this, a); note(buf(o.buffer) ?? o, o.byteLength, 'slice'); return o; }; // prettier-ignore
    }
  }
  const later = (T, k, size) => {
    const was = T?.prototype[k];
    if (was) T.prototype[k] = function (...a) { const w = where(); return was.apply(this, a).then((o) => { const n = size(o); if (n >= 8192) { const key = k + ' ' + w, e = by.get(key) ?? by.set(key, { made: 0, n: 0, live: [] }).get(key); e.made += n; e.n++; g.__sum += n; if (typeof o === 'object') e.live.push([new WeakRef(o), n]); } return o; }); }; // prettier-ignore
  };
  later(g.Response, 'arrayBuffer', (o) => o.byteLength);
  later(g.Response, 'blob', (o) => o.size);
  later(g.Response, 'text', (o) => o.length);
  later(g.Response, 'json', () => 0);
  for (const T of [g.CanvasRenderingContext2D, g.OffscreenCanvasRenderingContext2D]) {
    if (!T) continue;
    const gi = T.prototype.getImageData, ci = T.prototype.createImageData; // prettier-ignore
    T.prototype.getImageData = function (...a) { const o = gi.apply(this, a); note(o.data.buffer, o.data.byteLength, 'getImageData'); return o; }; // prettier-ignore
    T.prototype.createImageData = function (...a) { const o = ci.apply(this, a); note(o.data.buffer, o.data.byteLength, 'createImageData'); return o; }; // prettier-ignore
  }
  const cb = g.createImageBitmap;
  if (cb) g.createImageBitmap = (...a) => { const w = new Error(); return cb(...a).then((o) => (void w, note(o, o.width * o.height * 4, 'bitmap'), o)); }; // prettier-ignore
  // twice a second: what lies there now, given back by hand (closed, sent away) or collected left out; the highest moment is kept
  const size = ([r, n]) => { const o = r.deref(); return !o || o.byteLength === 0 || o.width === 0 ? 0 : n; }; // prettier-ignore
  g.__top = { sum: 0, by: [], at: 0 };
  g.__line = [];
  setInterval(() => {
    let sum = 0;
    const now = [];
    for (const [k, e] of by) {
      e.live = e.live.filter(size);
      const n = e.live.reduce((a, q) => a + q[1], 0);
      if (n) now.push([k, n]);
      sum += n;
    }
    g.__line.push(Math.round(sum / 1e6));
    if (sum > g.__top.sum) g.__top = { sum, by: now, at: Math.round(performance.now() / 1000) };
  }, 500);
  // what comes by post from a worker was made there and is not counted twice
  g.__told = () => [...by].map(([k, e]) => [k, e.made, e.live.reduce((a, q) => a + size(q), 0), e.n]);
};
const src = `(${watch})();`;
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const id of ids) {
    const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
    const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(); // prettier-ignore
    p.setDefaultTimeout(400e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
    await p.addInitScript(src);
    await p.addInitScript((src) => {
      const W = window.Worker;
      window.Worker = class extends W {
        constructor(u, o) {
          const at = new URL(u, location.href).href;
          super(URL.createObjectURL(new Blob([o?.type === 'module' ? `import ${JSON.stringify(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })))};\nself.__is=${JSON.stringify(at)};\nimport ${JSON.stringify(at)};` : `${src};self.__is=${JSON.stringify(at)};importScripts(${JSON.stringify(at)})`], { type: 'text/javascript' })), o); // prettier-ignore
        }
      };
    }, src);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    const t0 = Date.now(), line = []; // prettier-ignore
    await p.goto(url);
    const all = async (f) => [['page', await p.evaluate(f)], ...(await Promise.all(p.workers().map(async (w) => [await w.evaluate(() => self.__is?.replace(/.*?\/js\//, '') ?? '?').catch(() => '?'), await w.evaluate(f).catch(() => null)])))]; // prettier-ignore
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 1000 });
    line.push(`up ${((Date.now() - t0) / 1000).toFixed(0)} s: ${(await all(() => globalThis.__sum)).map(([w, n]) => `${w} ${((n ?? 0) / 1e6).toFixed(0)}`).join(', ')}`); // prettier-ignore
    await p.waitForTimeout(110e3);
    const cdp = await c.newCDPSession(p);
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.collectGarbage');
    const T = await all(() => globalThis.__told()), rows = T.flatMap(([w, r]) => (r ?? []).map(([k, m, l, n]) => [w, k, m / 1e6, l / 1e6, n])); // prettier-ignore
    console.log(`\n${id}: MB made by then: ${line[0]}`);
    for (const [w, r] of T) if (r) console.log(`  ${w}: made ${(r.reduce((a, q) => a + q[1], 0) / 1e6).toFixed(0)} MB, alive ${(r.reduce((a, q) => a + q[2], 0) / 1e6).toFixed(0)} MB`); // prettier-ignore
    for (const [w, k, m, l, n] of rows.sort((a, b) => b[2] - b[3] - a[2] + a[3]).slice(0, 34)) console.log(`${(m - l).toFixed(1).padStart(7)} MB thrown of ${m.toFixed(1).padStart(6)}, ${String(n).padStart(5)} x  ${w === 'page' ? '' : '[' + w + '] '}${k}`); // prettier-ignore
    // at the highest moment of each: what lay there, and how much of that is still wanted at the end
    const tops = await all(() => [globalThis.__top, globalThis.__line]);
    console.log('  the highest moment of each');
    for (const [i, [w, r]] of tops.entries()) {
      if (!r || r[0].sum < 2e7) continue;
      const end = new Map((T[i][1] ?? []).map(([k, , l]) => [k, l]));
      console.log(
        `  ${w}: ${(r[0].sum / 1e6).toFixed(0)} MB lay there ${r[0].at} s after it began; every 5 s: ${r[1].filter((_, i) => i % 10 === 0).join(' ')}`,
      );
      for (const [k, n] of r[0].by.sort((a, b) => b[1] - a[1]).slice(0, 12))
        console.log(
          `${(n / 1e6).toFixed(1).padStart(9)} MB, at the end ${((end.get(k) ?? 0) / 1e6).toFixed(1).padStart(6)}  ${k}`,
        );
    }
    await c.close();
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
