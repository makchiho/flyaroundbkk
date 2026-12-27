// node tools/dev/roadside/phone.cjs URL [seconds] [desk] [lon,lat] : what the roadside costs on a phone's page, on foot at the usual start, or somewhere in the country:
// what it holds in arrays and on the graphics card (MB), what its worker holds, and its share of the main thread in the first minute on foot (a
// profile: milliseconds in functions of js/th/roadside and all they call). desk: as a computer's page, to compare.
const { chromium, devices } = require('playwright');
const [url, ...rest] = process.argv.slice(2),
  desk = rest.includes('desk'),
  secs = +(rest.find((a) => /^\d+$/.test(a)) || 60),
  at = rest.find((a) => /,/.test(a)),
  MINE = /\/js\/th\/roadside\//;
(async () => {
  const b = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--js-flags=--expose-gc',
    ],
  });
  const c = await b.newContext(
      desk ? { viewport: { width: 640, height: 400 } } : { ...devices['iPhone 15'], deviceScaleFactor: 1 },
    ),
    p = await c.newPage(),
    s = await c.newCDPSession(p),
    workers = new Map(),
    asked = new Map();
  let id = 0;
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  p.on('console', (m) => m.type() === 'error' && console.log('error', m.text().slice(0, 200)));
  s.on('Target.attachedToTarget', (e) => workers.set(e.sessionId, e.targetInfo.url));
  s.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message);
    asked.get(e.sessionId + m.id)?.(m.result);
  });
  const ask = (sessionId, method) =>
    new Promise((r) => {
      const n = ++id;
      asked.set(sessionId + n, r);
      setTimeout(() => r(null), 8000);
      s.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: n, method, params: {} }) }).catch(() =>
        r(null),
      );
    });
  await s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  await p.goto(url + (at ? `${url.includes('?') ? '&' : '?'}at=${at}` : ''));
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done') ?? true, null, { timeout: 500000 });
  const held = () =>
    p.evaluate(async () => {
      const I = (f) => import(new URL('js/th/roadside/' + f, document.baseURI).href),
        [pile, index] = [await I('pile.js'), await I('index.js')],
        r = (n) => Math.round(n * 10) / 10;
      return {
        slim: (await import(new URL('js/engine.js', document.baseURI).href)).Q.slim,
        ...pile.held(),
        waiting: index.stats.waiting?.() ?? null,
        rows: pile.stats.rows,
        copies: pile.stats.copies,
        fill: r(pile.stats.ms),
        tris: Math.round(pile.stats.tris),
      };
    });
  await p.waitForTimeout(8000);
  console.log('before the walk', JSON.stringify(await held()));
  await s.send('Profiler.enable');
  await s.send('Profiler.setSamplingInterval', { interval: 500 });
  await s.send('Profiler.start');
  await p.evaluate(() => document.querySelector('#go button[data-t=walk]')?.click());
  await p.waitForTimeout(secs * 1000);
  const { profile } = await s.send('Profiler.stop'),
    node = new Map(profile.nodes.map((n) => [n.id, n])),
    up = new Map();
  for (const n of profile.nodes) for (const k of n.children || []) up.set(k, n.id);
  // the outermost function of ours that a sample lies in
  const root = new Map();
  for (const n of profile.nodes) {
    let mine = null;
    for (let i = n.id; i !== undefined; i = up.get(i)) if (MINE.test(node.get(i).callFrame.url)) mine = node.get(i).callFrame;
    root.set(n.id, mine);
  }
  const by = new Map(),
    own = new Map();
  let all = 0,
    ours = 0,
    page = 0;
  profile.samples.forEach((k, i) => {
    const ms = profile.timeDeltas[i] / 1000,
      f = node.get(k).callFrame;
    if (f.functionName !== '(idle)') page += ms;
    if (/\.js/.test(f.url)) all += ms;
    const r = root.get(k);
    if (!r) return;
    ours += ms;
    const name = (q) => `${q.functionName || '?'} ${q.url.split('/').slice(-2).join('/')}:${q.lineNumber + 1}`;
    by.set(name(r), (by.get(name(r)) || 0) + ms);
    own.set(name(f), (own.get(name(f)) || 0) + ms);
  });
  console.log(`main thread in ${secs} s: ours ${ours.toFixed(0)} ms, all scripts ${all.toFixed(0)}, busy ${page.toFixed(0)}`);
  const list = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(6)}  ${k}`).join('\n'); // prettier-ignore
  console.log('called from outside:\n' + list(by, 12) + '\nitself:\n' + list(own, 16));
  console.log('after it', JSON.stringify(await held()), 'frames', await p.evaluate(() => window.B?.E?.stat?.frames ?? null));
  for (const [k, u] of workers) {
    if (!MINE.test(u)) continue;
    await ask(k, 'HeapProfiler.enable');
    const w = await ask(k, 'Runtime.getHeapUsage');
    await ask(k, 'HeapProfiler.collectGarbage');
    const h = await ask(k, 'Runtime.getHeapUsage');
    console.log(
      'worker: scripts',
      (h.usedSize / 1e6).toFixed(1),
      'arrays',
      (h.backingStorageSize / 1e6).toFixed(1),
      'before cleaning up',
      ((w.usedSize + w.backingStorageSize) / 1e6).toFixed(1),
    );
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
