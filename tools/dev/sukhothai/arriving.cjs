// node tools/dev/sukhothai/arriving.cjs URL [OUT] id|lon,lat ... : what the process of a phone's page holds while one goes to a place as the map does
// (play.jump): each on a fresh page, best a packed one (node tools/build.mjs) with th/half. MB: highest at the start, before leaving, highest on the
// way and in the 25 s after landing, and at the end; then scripts + arrays of the page. The graphics side is not counted. OUT: a picture of each
const fs = require('fs');
const { chromium, devices } = require('playwright');
let [url, out, ...ids] = process.argv.slice(2);
if (!/\//.test(out)) ((ids = [out, ...ids]), (out = null));
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    { geo } = await import(root + 'js/land/frame.js');
  for (const id of ids) {
    const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    const p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage(),
      mine = (await (await b.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id), // prettier-ignore
      now = () => Math.max(...mine.map((n) => +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${n}/status`, 'utf8'))?.[1] || 0) / 1024)); // prettier-ignore
    let peak = 0, t0 = 0, when = 0; // prettier-ignore
    const watch = setInterval(() => { const m = now(); if (m > peak) ((peak = m), (when = (Date.now() - t0) / 1000)); }, 100); // prettier-ignore
    // who holds it: the page and every worker, used / taken / arrays, asked every half second; WHO=1 prints them at the highest moment
    const main = await p.context().newCDPSession(p), W = new Map(), wait = new Map(), rows = []; // prettier-ignore
    let n = 0;
    if (process.env.WHO) {
      main.on('Target.attachedToTarget', ({ sessionId, targetInfo }) =>
        W.set(sessionId, targetInfo.url.split('/').slice(-3).join('/').split('?')[0]),
      );
      main.on('Target.detachedFromTarget', ({ sessionId }) => W.delete(sessionId));
      main.on('Target.receivedMessageFromTarget', ({ message }) => { const m = JSON.parse(message); wait.get(m.id)?.(m.result); wait.delete(m.id); }); // prettier-ignore
      await main.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
      const last = {}, asking = new Set(); // prettier-ignore
      const ask = (k, name, f) => { if (asking.has(k)) return; asking.add(k); f().then((q) => { asking.delete(k); if (q) last[k] = [name, q.usedSize, q.totalSize, q.backingStorageSize ?? 0]; }, () => 0); }; // prettier-ignore
      const every = setInterval(() => {
        ask('page', 'page', () => main.send('Runtime.getHeapUsage'));
        for (const [s, name] of W) ask(s, name, () => new Promise((ok) => { const i = ++n; wait.set(i, ok); main.send('Target.sendMessageToTarget', { sessionId: s, message: JSON.stringify({ id: i, method: 'Runtime.getHeapUsage' }) }).catch(() => ok(null)); })); // prettier-ignore
        if (t0) rows.push([(Date.now() - t0) / 1000, now(), JSON.stringify(Object.entries(last).filter(([k]) => k === 'page' || W.has(k)).map(([, v]) => v))]); // prettier-ignore
      }, 500);
      p.on('close', () => clearInterval(every));
    }
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => console.log('error:', e.message.slice(0, 200)));
    await p.goto(url, { waitUntil: 'commit' });
    await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
    await p.waitForTimeout(12000);
    const start = Math.round(peak), before = Math.round(now()); // prettier-ignore
    const place = list.find((q) => q.id === id), at = place ? site(place) : null, [E, N] = at ? [at.E, at.N] : geo(...id.split(',').map(Number)); // prettier-ignore
    peak = 0;
    t0 = Date.now();
    p.evaluate(
      ([E, N, how]) => window.B.mods.play.play.jump(E, N, { mode: 'foot', ...how }),
      [E, N, place ? {} : { yaw: 0, found: true }],
    ).catch(() => 0);
    await p.waitForTimeout(3000);
    await p.waitForFunction(() => window.B.mods.play.play.mode === 'foot', null, { polling: 500 });
    const landed = Math.round((Date.now() - t0) / 1000);
    await p.waitForTimeout(25000);
    clearInterval(watch);
    const end = now(), s = await p.context().newCDPSession(p); // prettier-ignore
    if (out) await p.screenshot({ path: `${out}-${id}.png` });
    await s.send('HeapProfiler.enable');
    await s.send('HeapProfiler.collectGarbage');
    const h = await s.send('Runtime.getHeapUsage');
    console.log(id.padEnd(20), `start ${start}, before ${before}, highest ${Math.round(peak)} after ${Math.round(when)} s (on foot after ${landed} s), end ${Math.round(end)}; held ${Math.round(h.usedSize / 1e6)}+${Math.round(h.backingStorageSize / 1e6)}`); // prettier-ignore
    if (process.env.WHO)
      for (const k of [rows.reduce((a, r) => (r[1] > a[1] ? r : a)), rows.at(-1)]) {
        console.log(`  at ${k[0].toFixed(1)} s, ${Math.round(k[1])} MB:`);
        for (const [name, a, b, c] of JSON.parse(k[2]).sort((x, y) => y[2] + y[3] - x[2] - x[3])) if (b + c > 8e6) console.log('   ', name.padEnd(40), [a, b, c].map((v) => Math.round(v / 1e6)).join(' / ')); // prettier-ignore
      }
    await p.close();
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
