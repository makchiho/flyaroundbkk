// NODE_PATH=$(npm root -g) node tools/dev/andaman/books.cjs URL PLACE : the browser's own account of a phone's page while a place comes up, beside the size of the process AT THE SAME
// MOMENT. Under load a dump takes up to twenty seconds; a size read before it belongs to another moment, and the difference looks like memory nobody owns.
// private: without the pages of the browser's own program (some 110 MB) and what is shared. KEYS=1: everything over 8 MB at the highest moment
const { chromium, devices } = require('playwright'), fs = require('fs');
const [url, id] = process.argv.slice(2), root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js');
  const place = list.find((p) => p.id === id), go = place.arrive, [E, N] = site(place).toCountry(go.x, go.z);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(); p.setDefaultTimeout(300e3);
  await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }));
  const s = await b.newBrowserCDPSession(), ev = [], marks = [];
  s.on('Tracing.dataCollected', (e) => ev.push(...e.value)); const over = new Promise((r) => s.once('Tracing.tracingComplete', r));
  await s.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  const t0 = Date.now(); await p.goto(url, { waitUntil: 'commit' });
  const st = (n) => { try { const t = fs.readFileSync(`/proc/${n}/status`, 'utf8'); return ['VmRSS', 'RssAnon', 'RssFile', 'RssShmem'].map((k) => +new RegExp(k + ':\\s+(\\d+)').exec(t)[1] / 1024); } catch { return [0, 0, 0, 0]; } };
  while (Date.now() - t0 < 75e3) {
    await p.waitForTimeout(2500);
    const ids = (await s.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id), n = ids.sort((a, b) => st(b)[0] - st(a)[0])[0], r = st(n);
    const d = await s.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' }).catch(() => null);
    if (d?.success) marks.push([(Date.now() - t0) / 1000, n, r, d.dumpGuid, st(n)]);
  }
  await s.send('Tracing.end'); await over;
  const out = [];
  for (const [t, n, r, guid] of marks) {
    let own = null; const all = {}; for (const e of ev) if (e.ph === 'v' && e.pid === n && String(e.id).replace(/^0x/, '') === String(guid).replace(/^0x/, '')) { Object.assign(all, e.args.dumps?.allocators || {}); if (e.args.dumps?.process_totals) own = e.args.dumps.process_totals; }
    out.push([t, r, all, own, marks.find((m) => m[3] === guid)[4]]);
  }
  const g = (a, k, w = 'size') => (a[k]?.attrs?.[w] ? parseInt(a[k].attrs[w].value, 16) / 1048576 : 0), f = (x) => x.toFixed(0).padStart(4);
  if (process.env.KEYS) { const a = out.reduce((x, y) => (y[1][0] > x[1][0] ? y : x))[2]; for (const k in a) { const m = Object.entries(a[k].attrs || {}).filter(([, v]) => v.units === 'bytes').map(([w, v]) => [w, parseInt(v.value, 16) / 1048576]).filter((q) => q[1] > 8); if (m.length && k.split('/').length < 5) console.log(k, m.map(([w, v]) => w + ' ' + v.toFixed(0)).join(', ')); } }
  const H = (o, k) => (o?.[k] ? parseInt(o[k], 16) / 1048576 : 0);
  for (const [t, r, a, o, r2] of out) { if (!o || !g(a, 'v8')) continue; const kinds = { arrays: g(a, 'partition_alloc/partitions/array_buffer'), buffers: g(a, 'partition_alloc/partitions/buffer'), scripts: g(a, 'v8'), malloc: g(a, 'malloc'), blink: g(a, 'blink_gc') }, sum = Object.values(kinds).reduce((x, y) => x + y, 0), young = Object.keys(a).filter((k) => /new_space$/.test(k)).reduce((x, k) => x + g(a, k), 0);
    console.log(`${f(t)} s: read before ${f(r[0])}, after ${f(r2[0])}; in the dump: private ${f(H(o, 'private_footprint_bytes'))} | accounts ${f(sum)} = ${Object.entries(kinds).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' + ')} (young ${young.toFixed(0)}, most arrays so far ${g(a, 'partition_alloc/partitions/array_buffer', 'max_committed_size').toFixed(0)})`); }
  await b.close();
})();
