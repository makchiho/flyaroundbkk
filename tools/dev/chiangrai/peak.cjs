// NODE_PATH=$(npm root -g) node tools/dev/chiangrai/peak.cjs URL OUT PLACE [without] : when and by whom the page of a phone is at its largest, from the first second on.
// Opens at the gate of the place as tools/dev/memory/phone-places.cjs does. `without`: the same spot, but the place is struck off the list: what the ground, the town and the
// people take there anyway. Every second the size of the renderer process; every 4 s scripts + arrays of the page and of each worker, not cleaned up first. SECS=100: how long
const fs = require('fs');
const { chromium, devices } = require('playwright');
const [url, out, id, without] = process.argv.slice(2),
  secs = +(process.env.SECS || 110);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    place = list.find((p) => p.id === id);
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    cdp = await b.newBrowserCDPSession(),
    c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
    p = await c.newPage(),
    t0 = Date.now(),
    s = () => (Date.now() - t0) / 1000;
  p.setDefaultTimeout(200e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  if (without)
    await p.route('**/js/th/list.js*', async (r) => {
      const q = await r.fetch(),
        t = await q.text(),
        cut = t + `\n{ const i = list.findIndex((p) => p.id === ${JSON.stringify(id)}); if (i >= 0) list.splice(i, 1); }\n`;
      await r.fulfill({ response: q, body: cut });
    });
  // START: an ordinary beginning, with its flight over the city
  if (place) {
    const go = place.arrive || { x: 0, z: 40, yaw: 0 },
      [E, N] = site(place).toCountry(go.x, go.z),
      yaw = (-((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180; // whoever walks counts it the other way round than a compass
    await p.addInitScript(
      (n) => sessionStorage.setItem('city-back', n),
      JSON.stringify({ mode: 'foot', E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }),
    );
  } else if (id !== 'START') throw new Error('no such place: ' + id);
  const d = await c.newCDPSession(p),
    workers = new Map(),
    asked = new Map();
  let n = 0;
  d.on('Target.attachedToTarget', (e) => workers.set(e.sessionId, e.targetInfo.url.replace(/.*\/js\//, '').replace(/\?.*/, '')));
  d.on('Target.detachedFromTarget', (e) => workers.delete(e.sessionId));
  d.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message);
    asked.get(e.sessionId + m.id)?.(m.result);
  });
  const ask = (k, method) =>
    new Promise((r) => {
      const i = ++n;
      asked.set(k + i, r);
      setTimeout(() => r(null), 1500);
      d.send('Target.sendMessageToTarget', { sessionId: k, message: JSON.stringify({ id: i, method, params: {} }) }).catch(() =>
        r(null),
      );
    });
  await d.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  let most = 0,
    last = '';
  const size = async () => {
    let v = 0;
    for (const q of (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter((r) => r.type === 'renderer'))
      try {
        const t = fs.readFileSync(`/proc/${q.id}/status`, 'utf8');
        const m = +(/VmRSS:\s+(\d+)/.exec(t)?.[1] || 0) / 1024;
        if (m > v) [v, pid] = [m, q.id];
      } catch {}
    return v;
  };
  // ten times a second: what is the process's own, what is the browser's program file, what it shares with the graphics process
  const course = [];
  let pid = 0;
  const watch = setInterval(() => {
    try {
      const t = fs.readFileSync(`/proc/${pid}/status`, 'utf8'),
        k = (w) => +(new RegExp(w + ':\\s+(\\d+)').exec(t)?.[1] || 0) / 1024;
      course.push([s(), k('VmRSS'), k('RssAnon'), k('RssFile'), k('RssShmem')]);
      most = Math.max(most, k('VmRSS'));
    } catch {}
  }, 100);
  const mb = (h) => (h ? (h.usedSize + (h.backingStorageSize || 0)) / 1e6 : 0);
  let on = true;
  const look = (async () => {
    while (on) {
      const at = s(),
        v = await size().catch(() => 0),
        page = await Promise.race([d.send('Runtime.getHeapUsage'), new Promise((r) => setTimeout(() => r(null), 1500))]).catch(
          () => null,
        ),
        rows = await Promise.all([...workers].map(async ([k, u]) => [u, mb(await ask(k, 'Runtime.getHeapUsage'))])),
        by = {};
      for (const [u, m] of rows) by[u] = (by[u] || 0) + m;
      console.log(
        `${at.toFixed(0).padStart(4)} s  process ${v.toFixed(0).padStart(5)}  page ${page ? ((page.usedSize / 1e6) | 0) + '+' + ((page.backingStorageSize / 1e6) | 0) : '?'}  workers ${rows.reduce((q, r) => q + r[1], 0) | 0}: ` +
          Object.entries(by)
            .sort((a, z) => z[1] - a[1])
            .filter((q) => q[1] > 4)
            .map(([u, m]) => `${u} ${m | 0}`)
            .join(', '),
      );
      await new Promise((r) => setTimeout(r, 3000));
    }
  })();
  // DUMP=12,30: the browser's own account of the process at these seconds, nothing cleaned up first
  const dump = async (at) => {
    const events = [],
      got = (e) => events.push(...e.value);
    cdp.on('Tracing.dataCollected', got);
    const over = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', {
      transferMode: 'ReportEvents',
      traceConfig: {
        includedCategories: ['disabled-by-default-memory-infra'],
        excludedCategories: ['*'],
        memoryDumpConfig: { triggers: [] },
      },
    });
    await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' });
    await cdp.send('Tracing.end');
    await over;
    cdp.off('Tracing.dataCollected', got);
    const all = {};
    for (const e of events) if (e.ph === 'v' && e.pid === pid) Object.assign(all, e.args.dumps?.allocators || {});
    const rows = Object.entries(all)
      .map(([k, { attrs: a }]) => [k, parseInt((a?.effective_size || a?.size)?.value || '0', 16) / 1048576])
      .filter((r) => r[1] > 6 && r[0].split('/').length < 5 && !/^global/.test(r[0]))
      .sort((a, z) => z[1] - a[1]);
    console.log(
      `==== asked at ${at} s, answered at ${s().toFixed(1)} s\n` +
        rows
          .slice(0, 45)
          .map(([k, v]) => `   ${v.toFixed(0).padStart(5)} ${k}`)
          .join('\n'),
    );
  };
  const dumps = (async () => {
    for (const at of (process.env.DUMP || '').split(',').filter(Boolean)) {
      while (s() < +at) await new Promise((r) => setTimeout(r, 100));
      await dump(at).catch((e) => console.log('no dump', e.message.slice(0, 100)));
    }
  })();
  // TIDY=1: the page and its workers are cleaned up every second. Without it Chrome on a big machine lets hundreds of MB of waste lie, and the highest moment says how lazy it is
  // and not what is needed; a phone that is short of memory is less patient. The truth for a phone lies between the two
  let tidy = !!process.env.TIDY;
  const broom = (async () => {
    while (tidy) {
      await Promise.race([
        Promise.all([
          d.send('HeapProfiler.collectGarbage').catch(() => 0),
          ...[...workers.keys()].map((k) => ask(k, 'HeapProfiler.collectGarbage')),
        ]),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
      await new Promise((r) => setTimeout(r, 1000));
    }
  })();
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
  const stood = s();
  console.log(`---- the page stands after ${s().toFixed(0)} s, ${most.toFixed(0)} MB at most so far`);
  while (s() < secs) await p.waitForTimeout(1000);
  await p.screenshot({ path: `${out}-${id}${without ? '-without' : ''}.png`, timeout: 200e3 });
  clearInterval(watch);
  const up = course.find((c) => c[0] > stood)?.[0] ?? 0,
    peak = (a) => a.reduce((m, c) => Math.max(m, c[1]), 0) | 0;
  console.log(
    `before the page stands ${peak(course.filter((c) => c[0] <= up))}, after it ${peak(course.filter((c) => c[0] > up))}`,
  );
  // the highest moment of every five seconds
  for (let k = 0; k < secs; k += 5) {
    const q = course.filter((c) => c[0] >= k && c[0] < k + 5).sort((a, z) => z[1] - a[1])[0];
    if (q)
      console.log(`  ${q[0].toFixed(1).padStart(6)} s  ${q[1] | 0} = own ${q[2] | 0} + program ${q[3] | 0} + shared ${q[4] | 0}`);
  }
  on = tidy = false;
  await broom;
  await dumps;
  await look;
  console.log(id, without ? 'WITHOUT the place' : 'with the place', 'at most', most.toFixed(0), 'MB');
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
