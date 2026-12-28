// NODE_PATH=$(npm root -g) node tools/dev/memory/start.cjs DIST OUT.json : a phone’s start on a packed page in ~/thai/DIST. Second by second
// HALF: a folder with what tools/half.py makes, where th/half is missing. Prints
// PLACE: the id of a place in js/th/list.js; the page then goes on there, on foot, as one does that had to begin anew (js/again.js).
// what the process, the page and every worker hold (MB: used / taken / arrays), and the highest moment before and after setting foot
const { chromium, devices } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(process.env.HOME, 'thai', process.argv[2]),
  secs = +(process.argv[4] || 0);
const T = {
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
};
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (u.endsWith('/')) u += 'index.html';
  fs.readFile(
    process.env.HALF && u.startsWith('/th/half/') ? path.join(process.env.HALF, u.slice(9)) : path.join(root, u),
    (e, d) =>
      e
        ? (r.writeHead(404), r.end())
        : (r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }), r.end(d)),
  );
});
srv.listen(0, async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const bs = await b.newBrowserCDPSession();
  const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
    p = await c.newPage();
  const id = (await bs.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id);
  const rss = () =>
    Math.max(...id.map((i) => +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${i}/status`, 'utf8'))?.[1] || 0) / 1024));
  const main = await c.newCDPSession(p),
    W = new Map();
  let n = 0;
  const wait = new Map();
  main.on('Target.attachedToTarget', ({ sessionId, targetInfo }) =>
    W.set(sessionId, targetInfo.url.split('/').slice(-2).join('/').split('?')[0].slice(-26) + (targetInfo.title ? '' : '')),
  );
  main.on('Target.detachedFromTarget', ({ sessionId }) => W.delete(sessionId));
  main.on('Target.receivedMessageFromTarget', ({ message }) => {
    const m = JSON.parse(message);
    wait.get(m.id)?.(m.result);
    wait.delete(m.id);
  });
  await main.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const ask = (s) =>
    new Promise((ok) => {
      const i = ++n;
      wait.set(i, ok);
      setTimeout(() => (wait.delete(i), ok(null)), 3000);
      main
        .send('Target.sendMessageToTarget', { sessionId: s, message: JSON.stringify({ id: i, method: 'Runtime.getHeapUsage' }) })
        .catch(() => ok(null));
    });
  const rows = [],
    last = {};
  let peak = 0;
  const t0 = Date.now();
  const mb = (q) =>
    q && [Math.round(q.usedSize / 1e6), Math.round(q.totalSize / 1e6), Math.round((q.backingStorageSize || 0) / 1e6)];
  const upd = (k, f) => {
    if (last[k]?.busy) return;
    (last[k] ??= {}).busy = 1;
    f().then(
      (q) => {
        last[k].busy = 0;
        if (q) last[k].v = mb(q);
      },
      () => (last[k].busy = 0),
    );
  };
  const iv = setInterval(() => {
    peak = Math.max(peak, rss());
  }, 50);
  const tick = setInterval(() => {
    upd('page', () => main.send('Runtime.getHeapUsage'));
    const t = {};
    let i = 0;
    for (const [s, name] of W) {
      upd(s, () => ask(s));
      t[name + '#' + ++i] = last[s]?.v;
    }
    rows.push({ t: +((Date.now() - t0) / 1000).toFixed(2), rss: Math.round(rss()), page: last.page?.v, w: t });
  }, 250);
  if (process.env.PLACE) {
    const js = path.join(__dirname, '../../../js/th/'),
      { list } = await import(js + 'list.js'),
      { site } = await import(js + 'site.js'),
      place = list.find((q) => q.id === process.env.PLACE),
      go = place.arrive || { x: 0, z: 40, yaw: 0 },
      [E, N] = site(place).toCountry(go.x, go.z),
      yaw = (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180;
    await p.addInitScript(
      (n) => sessionStorage.setItem('city-back', n),
      JSON.stringify({ mode: 'foot', E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }),
    );
  }
  await p.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'commit' });
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, {
    timeout: 150000,
    polling: 500,
  });
  const up = (Date.now() - t0) / 1000;
  await p.waitForTimeout(3000);
  const start = peak;
  peak = 0;
  if (!process.env.PLACE) await p.evaluate(() => document.querySelector('#go button[data-t=walk]').click());
  await p.waitForTimeout(process.env.PLACE ? 60000 : 25000);
  clearInterval(tick);
  clearInterval(iv);
  fs.writeFileSync(process.argv[3], JSON.stringify(rows));
  console.log(`${process.argv[2]}: on show at ${up.toFixed(1)} s, start ${Math.round(start)} MB, on foot ${Math.round(peak)} MB`);
  const step = 4;
  for (let i = 0; i < rows.length; i += step) {
    const q = rows[i];
    if (q.t > up + (process.env.PLACE ? 60 : 12)) break;
    console.log(
      String(q.t).padStart(6),
      String(q.rss).padStart(5),
      'page',
      (q.page || []).join('/').padEnd(12),
      Object.entries(q.w)
        .filter(([, v]) => v)
        .map(([k, v]) => k.replace(/^.*\//, '') + ' ' + v.join('/'))
        .join('  '),
    );
  }
  await b.close();
  process.exit(0);
});
