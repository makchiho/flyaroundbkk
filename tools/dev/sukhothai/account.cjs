// node tools/dev/sukhothai/account.cjs URL id [...] : the page's process while a phone's page comes up at a place, every ten seconds, by the browser's own account (memory-infra) and
// without making it clean up; the last line is after a forced clean-up. MB. rss: what the system says; v8: scripts' heaps of the page and all workers as they
// lie there, used: what is in use or not collected yet of them; the other allocators as they come. The packed page
const { chromium, devices } = require('playwright'), fs = require('fs'); // prettier-ignore
const [url, ...ids] = process.argv.slice(2);
const root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  for (const id of ids) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
    const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
    const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(); // prettier-ignore
    p.setDefaultTimeout(400e3);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    const s = await b.newBrowserCDPSession(), pc = await c.newCDPSession(p), events = [], marks = []; // prettier-ignore
    s.on('Tracing.dataCollected', (e) => events.push(...e.value));
    const over = new Promise((r) => s.once('Tracing.tracingComplete', r));
    await s.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } }); // prettier-ignore
    const t0 = Date.now();
    await p.goto(url, { waitUntil: 'commit' });
    const pid = async () => { const { processInfo } = await s.send('SystemInfo.getProcessInfo'); return processInfo.filter((q) => q.type === 'renderer').map((q) => [q.id, rss(q.id)]).sort((a, b) => b[1] - a[1])[0][0]; }; // prettier-ignore
    const rss = (n) => { try { return +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${n}/status`, 'utf8'))[1] / 1024; } catch { return 0; } }; // prettier-ignore
    const dump = async (name) => { const n = await pid(), r = rss(n), d = await s.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' }).catch(() => null); if (d?.success) marks.push([name, n, r, d.dumpGuid]); }; // prettier-ignore
    for (let i = 1; i <= 15; i++) {
      await p.waitForTimeout(Math.max(0, t0 + i * 10e3 - Date.now()));
      await dump(Math.round((Date.now() - t0) / 1000) + ' s');
    }
    await pc.send('HeapProfiler.collectGarbage');
    await p.waitForTimeout(3000);
    await dump('cleaned');
    await s.send('Tracing.end');
    await over;
    const L = (n) => (n / 1048576).toFixed(0).padStart(5);
    console.log(`\n${id}`);
    for (const [name, n, r, guid] of marks) {
      const all = {}, key = String(guid).replace(/^0x/, ''); // prettier-ignore
      for (const e of events) if (e.ph === 'v' && e.pid === n && String(e.id ?? '').replace(/^0x/, '') === key) Object.assign(all, e.args.dumps?.allocators || {}); // prettier-ignore
      const get = (k, a = 'size') => { const v = all[k]?.attrs?.[a]; return v ? parseInt(v.value, 16) : 0; }; // prettier-ignore
      const v = Object.keys(all).filter((k) => /^v8\/(main|workers\/[^/]+|utility)(\/heap|)$/.test(k)), used = Object.keys(all).filter((k) => /^v8\/.*\/heap\/[^/]+$|^v8\/.*heap_spaces\/[^/]+$/.test(k)); // prettier-ignore
      const top = Object.keys(all).filter((k) => !k.includes('/') && !k.startsWith('global')).map((k) => [k, get(k, 'effective_size') || get(k)]).filter(([, n]) => n > 4e6).sort((a, b) => b[1] - a[1]); // prettier-ignore
      console.log(`${name.padEnd(8)} rss ${r.toFixed(0).padStart(5)}  ${top.map(([k, n]) => `${k} ${L(n).trim()}`).join('  ')}  | in v8 used ${L(used.reduce((a, k) => a + get(k, 'allocated_objects_size'), 0)).trim()}`); // prettier-ignore
      if (process.env.ALL && (name === 'cleaned' || r === Math.max(...marks.map((m) => m[2])))) for (const [k, n] of Object.keys(all).map((k) => [k, get(k)]).filter(([k, n]) => n > 6e6 && k.includes('/') && k.split('/').length < 6).sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log('        ', L(n), k); // prettier-ignore
      void v;
    }
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
