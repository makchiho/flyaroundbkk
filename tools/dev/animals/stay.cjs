// A browser that stays open, so that a second look takes seconds instead of minutes.
//   node tools/dev/animals/stay.cjs stage 8901 "js/th/animals/test.html" 800 500 &          keeps a page, waits for document.title 'ready'
//   curl -s localhost:8901/run --data-binary 'await look("dog")'                             runs js there, answers its value and the log
//   curl -s "localhost:8901/shot?/abs/a.png" --data-binary 'await look("dog")'               the same, then a picture
//   curl -s localhost:8901/reload                                                            after a change in the code
//   curl -s localhost:8901/prof --data-binary '...'                                          runs js, says which functions took the time, ms
//   ... 390 780 phone                                                                         as last arguments: the page takes itself for a phone
// Errors of the page come back with the next answer.
const { chromium } = require('playwright'),
  http = require('http');
const [co, port, page, w = 800, h = 500, phone] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({
      viewport: { width: +w, height: +h },
      ...(phone && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
    });
  const cdp = await p.context().newCDPSession(p);
  let log = [];
  const say = (s) => log.length < 60 && log.push(s.slice(0, 700));
  p.setDefaultTimeout(280000);
  p.on('pageerror', (e) => say('PAGEERROR ' + (e.stack || e.message)));
  p.on(
    'console',
    (m) => /GPU stall/.test(m.text()) || say(`${m.type() === 'log' ? '' : m.type().toUpperCase() + ' '}${m.text()}`),
  );
  const open = async () => {
    // nothing out of the browser's store: it mixes old modules with new ones, silently
    await cdp.send('Network.enable');
    await cdp.send('Network.clearBrowserCache');
    await p.goto(`http://localhost:8800/${co}/${page}`);
    await p.waitForFunction(() => document.title === 'ready');
  };
  let line = open().catch((e) => say('OPEN ' + e.message));
  const work = async (q, js) => {
    const t = Date.now();
    let v;
    try {
      if (q[0] === '/reload') await open();
      if (q[0] === '/prof') {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
        await cdp.send('Profiler.start');
      }
      if (js) v = await p.evaluate((js) => (0, eval)(`(async()=>{${js}\n})()`), js);
      if (q[0] === '/prof') {
        const { profile: P } = await cdp.send('Profiler.stop'),
          by = new Map(P.nodes.map((n) => [n.id, n])),
          t = {};
        P.samples.forEach((s, i) => {
          const f = by.get(s).callFrame,
            k = f.functionName + ' ' + f.url.split('/').pop() + ':' + f.lineNumber;
          t[k] = (t[k] || 0) + P.timeDeltas[i] / 1000;
        });
        v = Object.entries(t)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 26)
          .map(([k, m]) => m.toFixed(1) + ' ' + k)
          .join('\n');
      }
      if (q[0] === '/shot') await p.screenshot({ path: decodeURIComponent(q[1]) });
    } catch (e) {
      say('FAIL ' + e.message);
    }
    const out = [...log, v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v), `${((Date.now() - t) / 1000).toFixed(1)} s`]; // prettier-ignore
    log = [];
    return out.filter(Boolean).join('\n') + '\n';
  };
  http
    .createServer((r, s) => {
      let js = '';
      r.on('data', (d) => (js += d)).on('end', () => (line = line.then(() => work(r.url.split('?'), js)).then((t) => s.end(t))));
    })
    .listen(+port, '127.0.0.1');
})();
