// NODE_PATH=$(npm root -g) node tools/dev/memory/back.cjs DIST OUT.json [rounds] : the way back to Bangkok on a phone's page, from a page in ~/thai/DIST (unpacked: it asks js/ for its parts).
// From Siam to Mae Hong Son by the map and home again, as a visitor goes. Every quarter of a second: the process, the page and every worker (MB: used /
// taken / arrays), which work was done and for how long (ms, by place), and what stands. Prints the highest moments and the way back in steps of half a second.
// Needs th/half (tools/half.py), or the large photographs hide everything else. PIC=folder/ for pictures of the arrival; TABLE=0: only the highest moments
// GC=1 collects every second: what is really held then, apart from what the browser has only not cleaned up yet
const { chromium, devices } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const [, , dist, out, rounds = 1] = process.argv,
  root = path.join(process.env.HOME, 'thai', dist),
  FAR = [97.964, 19.3],
  HOME = [100.5345, 13.7462, 0.5];
const T = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' }; // prettier-ignore
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (u.endsWith('/')) u += 'index.html';
  fs.readFile(path.join(root, u), (e, d) => {
    r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' });
    r.end(d);
  });
});
srv.listen(0, async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const system = await b.newBrowserCDPSession(),
    c = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 }),
    p = await c.newPage(),
    main = await c.newCDPSession(p);
  p.setDefaultTimeout(400000);
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 600)));
  const id = (await system.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id);
  const rss = () =>
    Math.max(...id.map((i) => +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${i}/status`, 'utf8'))?.[1] || 0) / 1024));
  // what the process shares with the graphics card's, which are things on their way there, and its own
  const kinds = () => {
    const t = id.map((i) => fs.readFileSync(`/proc/${i}/status`, 'utf8')).sort((a, b) => /VmRSS:\s+(\d+)/.exec(b)[1] - /VmRSS:\s+(\d+)/.exec(a)[1])[0]; // prettier-ignore
    return ['Anon', 'Shmem'].map((k) => Math.round(+new RegExp(`Rss${k}:\\s+(\\d+)`).exec(t)?.[1] / 1024) || 0);
  };
  // the workers answer for themselves
  const W = new Map(),
    wait = new Map(),
    last = {};
  let n = 0;
  main.on('Target.attachedToTarget', ({ sessionId, targetInfo: q }) =>
    W.set(sessionId, [
      ++n,
      q.title && !q.title.startsWith('http') ? q.title : q.url.split('/').slice(-2).join('/').split('?')[0],
    ]),
  );
  main.on('Target.detachedFromTarget', ({ sessionId }) => (W.delete(sessionId), delete last[sessionId]));
  main.on('Target.receivedMessageFromTarget', ({ message }) => {
    const m = JSON.parse(message);
    wait.get(m.id)?.(m.result);
    wait.delete(m.id);
  });
  await main.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  let asked = 0;
  const ask = (s) =>
    new Promise((ok) => {
      const i = ++asked;
      wait.set(i, ok);
      setTimeout(() => (wait.delete(i), ok(null)), 3000);
      main
        .send('Target.sendMessageToTarget', { sessionId: s, message: JSON.stringify({ id: i, method: 'Runtime.getHeapUsage' }) })
        .catch(() => ok(null));
    });
  const mb = (q) => [q.usedSize, q.totalSize, q.backingStorageSize || 0].map((v) => Math.round(v / 1e6));
  const learn = (k, f) => {
    const l = (last[k] ??= {});
    if (l.busy) return;
    l.busy = true;
    f().then(
      (q) => ((l.busy = false), q && (l.v = mb(q))),
      () => (l.busy = false),
    );
  };
  let rows = [],
    marks = [],
    peak = 0;
  const all = [];
  setInterval(() => (peak = Math.max(peak, rss())), 50);
  setInterval(() => {
    learn('page', () => main.send('Runtime.getHeapUsage'));
    const w = {};
    for (const [s, [i, name]] of W) {
      learn(s, () => ask(s));
      if (last[s]?.v) w[name + '#' + i] = last[s].v;
    }
    rows.push({ at: Date.now(), rss: Math.round(rss()), kinds: kinds(), page: last.page?.v, w });
  }, 250);
  if (process.env.GC) setInterval(() => main.send('HeapProfiler.collectGarbage').catch(() => 0), 1000);
  await p.goto(`http://localhost:${srv.address().port}/?t=14&at=${HOME[0]},${HOME[1]},160,30,25`);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'));
  const first = Math.round(peak);
  console.log('load'.padEnd(10), 'highest', String(first).padStart(5), '(until the city shows)');
  await p.evaluate(async () => {
    const u = (f) => import(new URL('js/' + f, document.baseURI).href),
      { hero } = await u('hero/index.js'),
      H = await u('hooks.js'),
      { play } = await u('play/index.js'),
      F = await u('land/frame.js');
    let was = {};
    const marks = [];
    // what has been done since the last look: work by place, blocks finished, squares there
    const look = () => {
      const { took, left } = H.queue(),
        did = {};
      for (const [k, [ms]] of Object.entries(took)) if (ms - (was[k] || 0) > 15) did[k] = ms - (was[k] || 0);
      was = Object.fromEntries(Object.entries(took).map(([k, [ms]]) => [k, ms]));
      marks.push({
        at: Date.now(),
        did,
        left: Object.values(left).reduce((a, b) => a + b, 0),
        blocks: Object.values(hero.kits).filter((k) => k.stat).length,
        files: B.E.stat.files,
        phase: window.__trip.on ? (B.E.Q.landing ? 'map' : 'veil') : '',
      });
    };
    window.__trip = {};
    window.__marks = () => marks.splice(0);
    setInterval(look, 250);
    window.__go = ([lon, lat, yaw]) => {
      const t = performance.now(),
        [e, n] = F.geo(lon, lat);
      window.__trip = { on: true };
      play.dive(e, n, { mode: 'foot', yaw, found: true }).then(() => {
        window.__trip = {
          took: ((performance.now() - t) / 1000).toFixed(1),
          near: H.unmade(B.C.t.x, B.C.t.z, 500),
          all: H.unmade(B.C.t.x, B.C.t.z, 2500),
        };
      });
    };
    window.__all = () => H.unmade(B.C.t.x, B.C.t.z, 2500);
  });
  const stage = async (name, f) => {
    ((rows = []), (peak = 0));
    await p.evaluate(() => __marks());
    const t0 = Date.now();
    const said = await f();
    marks = await p.evaluate(() => __marks());
    all.push({ name, t0, peak: Math.round(peak), rows, marks, said });
    console.log(name.padEnd(10), 'highest', String(Math.round(peak)).padStart(5), said || '');
  };
  const trip = async (to) => {
    await p.evaluate((q) => __go(q), to);
    await p.waitForFunction(() => __trip.took, null, { polling: 200 });
    const r = await p.evaluate(() => __trip);
    return `map down after ${r.took} s, unfinished within 500 m ${r.near}, 2.5 km ${r.all}`;
  };
  await stage('start', () => p.waitForTimeout(25000));
  for (let i = 1; i <= rounds; i++) {
    await stage('out ' + i, () => trip(FAR));
    await stage('away ' + i, () => p.waitForTimeout(20000));
    await stage('back ' + i, async () => {
      const said = await trip(HOME);
      if (process.env.PIC) await p.screenshot({ path: `${process.env.PIC}${dist}-back${i}.png` });
      return said;
    });
    await stage('settling ' + i, async () => {
      const t = Date.now();
      await p.waitForFunction(() => __all() === 0, null, { polling: 300, timeout: 120000 }).catch(() => 0);
      const s = ((Date.now() - t) / 1000).toFixed(1);
      await p.waitForTimeout(20000);
      return `everything stands ${s} s later`;
    });
  }
  fs.writeFileSync(out, JSON.stringify(all));
  if (process.env.TABLE !== '0')
    for (const { name, t0, rows, marks } of all.filter((q) => /back|settling/.test(q.name))) {
      console.log('\n' + name);
      for (let i = 0; i < rows.length; i += 2) {
        const { at, rss, kinds, page, w } = rows[i],
          M = marks.filter((m) => m.at <= at && m.at > at - 510),
          m = M.at(-1),
          did = {};
        for (const { did: d } of M) for (const k in d) did[k] = (did[k] || 0) + d[k];
        console.log(
          ((at - t0) / 1000).toFixed(1).padStart(5),
          String(rss).padStart(5),
          `(${kinds.join('+')})`.padEnd(11),
          'page ' + (page || []).join('/').padEnd(12),
          m ? `${m.phase.padEnd(4)} squares ${m.files} blocks ${m.blocks} left ${m.left}`.padEnd(42) : ''.padEnd(42),
          Object.entries(w)
            .map(([k, v]) => k.replace(/^.*\//, '') + ' ' + v.join('/'))
            .join('  '),
          '|',
          Object.entries(did)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([k, v]) => k + ' ' + v)
            .join(', '),
        );
      }
    }
  await b.close();
  process.exit(0);
});
