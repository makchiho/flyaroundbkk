// PLACE=id node tools/dev/ground/worker-live.cjs URL [seconds after arriving]: what js/land/worker.js holds in a phone's page, five times a second from
// the start, without cleaning up (HELD=1: cleaned up before every look, so only what is in use; SAY=1: every look; SNAP=100 TO=FILE: a snapshot of the heap when there is so much): scripts and tables together, in MB. The most there was, the most from arriving on, and at the end before and after cleaning
const { chromium, devices } = require('playwright');
const { pathToFileURL } = require('url');
const [url, secs = 60] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 }),
    p = await c.newPage(),
    s = await c.newCDPSession(p),
    asked = new Map(),
    chunks = [];
  let id = 0,
    parts = '',
    land = null;
  s.on('Target.attachedToTarget', (e) => /js\/land\/worker\.js/.test(e.targetInfo.url) && (land = e.sessionId));
  s.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message);
    if (m.method === 'HeapProfiler.addHeapSnapshotChunk') return void chunks.push(m.params.chunk);
    asked.get(e.sessionId + m.id)?.(m.result);
  });
  const ask = (method) =>
    new Promise((r) => {
      const n = ++id;
      asked.set(land + n, r);
      setTimeout(() => r(null), 20000);
      s.send('Target.sendMessageToTarget', { sessionId: land, message: JSON.stringify({ id: n, method, params: {} }) }).catch(
        () => r(null),
      );
    });
  await s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const root = new URL('../../../', pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    place = list.find((q) => q.id === process.env.PLACE),
    go = place.arrive || { x: 0, z: 40, yaw: 0 },
    [E, N] = site(place).toCountry(go.x, go.z);
  await p.addInitScript(
    (n) => sessionStorage.setItem('city-back', n),
    JSON.stringify({
      mode: 'foot',
      E,
      N,
      up: 0,
      yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180,
      pit: 0.1,
      d: 100,
      v: 0,
      hour: 10,
      tries: 0,
    }),
  );
  const began = Date.now(),
    use = async () => {
      if (process.env.HELD && land) await ask('HeapProfiler.collectGarbage');
      const h = land && (await ask('Runtime.getHeapUsage'));
      parts = h && `${(h.usedSize / 1e6).toFixed(0)} + ${(h.backingStorageSize / 1e6).toFixed(0)}`;
      return h ? (h.usedSize + h.backingStorageSize) / 1e6 : 0;
    };
  let most = 0,
    after = 0,
    arrived = 0,
    on = true;
  const watch = (async () => {
    while (on) {
      const n = await use();
      if (n > +process.env.SNAP && !chunks.length) {
        await ask('HeapProfiler.takeHeapSnapshot');
        require('fs').writeFileSync(process.env.TO, chunks.join(''));
        console.log('snapshot at', n.toFixed(0));
      }
      most = Math.max(most, n);
      if (process.env.SAY) console.log(((Date.now() - began) / 1000).toFixed(1), n.toFixed(0), parts, arrived ? 'arrived' : '');
      if (arrived) after = Math.max(after, n);
      await new Promise((r) => setTimeout(r, 200));
    }
  })();
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done') ?? true, null, { timeout: 500000 });
  const at = await use();
  arrived = 1;
  await p.waitForTimeout(+secs * 1000);
  on = false;
  await watch;
  const end = await use();
  await ask('HeapProfiler.collectGarbage');
  const say = (n) => n.toFixed(0);
  console.log(
    process.env.PLACE,
    'most',
    say(most),
    'on arriving',
    say(at),
    'most since',
    say(after),
    'at the end',
    say(end),
    'cleaned up',
    say(await use()),
  );
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
