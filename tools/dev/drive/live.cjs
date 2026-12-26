// A browser that stays open, so that a round of pictures takes seconds and not minutes. In the background:
//   node tools/dev/drive/live.cjs CHECKOUT PATH [--w 960 --h 540 --port 8811]     PATH: js/play/garage/road.html, or index.html?still&...
// then, as often as you like:
//   curl -s localhost:8811/ --data-binary 'await run(1); return state()'         runs it in the page, prints what it returns
//   curl -s 'localhost:8811/?/abs/out.jpg' --data-binary '...'                   and takes a picture afterwards
//   curl -s localhost:8811/reload                                                after a change to the code
const { chromium } = require('playwright'),
  http = require('http'),
  a = process.argv.slice(2),
  [co, page] = a.splice(0, 2),
  o = { w: 960, h: 540, port: 8811 };
while (a.length) o[a.shift().slice(2)] = +a.shift();
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: o.w, height: o.h } });
  let said = [];
  p.setDefaultTimeout(600000);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable'); // without it the next line does nothing
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); // reload means the code of now
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => {
    if (!/GPU stall/.test(m.text()) && said.length < 30) said.push(m.type() + ' ' + m.text().slice(0, 700));
  });
  const open = async () => {
    const t = Date.now();
    await p.goto(`http://localhost:8800/${co}/${page}`);
    await p.waitForFunction(() => document.title === 'ready');
    return `ready after ${((Date.now() - t) / 1000).toFixed(0)} s`;
  };
  const tell = () => said.splice(0).map((l) => l + '\n').join(''); // prettier-ignore
  let line = open().then((r) => (console.log(r), r));
  http
    .createServer((q, r) => {
      let js = '';
      q.on('data', (d) => (js += d));
      q.on('end', () => {
        // one after the other
        line = line
          .catch(() => {})
          .then(async () => {
            const t = Date.now();
            let out;
            try {
              if (q.url === '/reload') out = await open();
              else out = await p.evaluate((c) => (0, eval)(`(async()=>{${c}\n})()`), js);
              const f = decodeURIComponent(q.url.split('?')[1] || '');
              if (f) await p.screenshot({ path: f, ...(/jpg$/.test(f) && { quality: 88 }) });
            } catch (e) {
              out = 'FAIL ' + e.message.slice(0, 600);
            }
            r.end(
              `${tell()}${typeof out === 'string' ? out : (JSON.stringify(out) ?? '')}\n${((Date.now() - t) / 1000).toFixed(1)} s\n`,
            );
          });
      });
    })
    .listen(o.port, '127.0.0.1');
})();
