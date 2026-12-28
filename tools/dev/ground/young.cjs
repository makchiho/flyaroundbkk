// node tools/dev/ground/young.cjs URL PLACE : who makes the small rubbish while a phone's page comes up on foot at a place (js/th/list.js): objects, closures, strings and plain
// lists, not the memory of typed arrays (that is tools/dev/ground/worker-memory.mjs). The browser gives page and workers room for young things by it, up to 64 MB each, and keeps it.
// MB made in the first SECS (80) seconds, collected or not, by the browser's own sampling: for the page and each worker, and the TOP (12) functions in it. Unpacked page
const { chromium, devices } = require('playwright'); // prettier-ignore
const [url, id] = process.argv.slice(2),
  root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
  top = +(process.env.TOP || 12);
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
    p = await c.newPage(),
    s = await c.newCDPSession(p),
    how = { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true };
  await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
  // the workers are spoken to through the page's own line, each message in an envelope
  const hands = new Map(),
    waits = new Map();
  let number = 0;
  const say = (sessionId, method, params = {}) =>
    new Promise((ok) => {
      const id = ++number;
      waits.set(id, ok);
      s.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) }).catch(() => ok(null));
      setTimeout(() => ok(null), 20000);
    });
  s.on('Target.receivedMessageFromTarget', ({ message }) => {
    const m = JSON.parse(message);
    if (m.id) waits.get(m.id)?.(m.result ?? null);
  });
  s.on('Target.attachedToTarget', async ({ sessionId, targetInfo }) => {
    hands.set(sessionId, targetInfo);
    await say(sessionId, 'HeapProfiler.enable');
    await say(sessionId, 'HeapProfiler.startSampling', how);
    await say(sessionId, 'Runtime.runIfWaitingForDebugger');
  });
  await s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: false });
  await s.send('HeapProfiler.enable');
  await s.send('HeapProfiler.startSampling', how);
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForTimeout(+(process.env.SECS || 80) * 1000);
  const all = [['the page', (await s.send('HeapProfiler.getSamplingProfile')).profile]];
  for (const [k, t] of hands) {
    const r = await say(k, 'HeapProfiler.getSamplingProfile');
    all.push([(t.title && t.title !== t.url ? t.title + ' ' : '') + t.url.replace(/^.*\/(js\/)/, '$1'), r?.profile]);
  }
  const rows = [];
  for (const [name, f] of all) {
    if (!f) {
      rows.push([name, 0, [], 'did not answer, or has ended']);
      continue;
    }
    const by = new Map();
    let sum = 0;
    (function walk(n) {
      const q = n.callFrame,
        at = `${q.functionName || '(nameless)'} ${q.url.replace(/^.*?\/(js|node_modules|vendor)\//, '$1/')}:${q.lineNumber + 1}`;
      by.set(at, (by.get(at) || 0) + n.selfSize);
      sum += n.selfSize;
      n.children.forEach(walk);
    })(f.head);
    rows.push([name, sum, [...by].sort((x, y) => y[1] - x[1]).slice(0, top)]);
  }
  for (const [name, sum, L, note] of rows.sort((x, y) => y[1] - x[1])) {
    console.log(`${(sum / 1048576).toFixed().padStart(6)} MB  ${name} ${note || ''}`);
    for (const [at, n] of L) if (n > sum * 0.02) console.log(`        ${(n / 1048576).toFixed().padStart(6)}  ${at}`);
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
