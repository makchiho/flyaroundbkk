// node benchlive.js <checkout> <out.png>: runs the speed test (js/bench.js, address ?bench) in the browser of the workshop, about ten minutes. It only proves
// that the test runs to its end: the renderer there is software, its frame rates say nothing.
const { chromium } = require('playwright'), { slot, free } = require('./queue.js');
const [co, out] = process.argv.slice(2);
(async () => {
  await slot(co);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }), t = Date.now(), f = out.replace('.png', '');
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack).slice(0, 400)));
  p.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && console.log('ERR', m.text().slice(0, 300)));
  try {
    await p.goto(`http://localhost:8800/${co}/index.html?bench`);
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 20000));
      const s = await p.evaluate(() => [document.title, document.querySelector('#loadText')?.textContent, [...document.querySelectorAll('body>div:last-of-type p')].map((q) => q.textContent).join('|').slice(0, 90), !!window.B?.bench]);
      console.log(((Date.now() - t) / 1000).toFixed(0), JSON.stringify(s));
      if (i === 12) await p.screenshot({ path: f + '.mid.png', timeout: 60000 }).catch(() => {});
      if (s[3]) break;
    }
    console.log(await p.evaluate(() => JSON.stringify(window.B?.bench && { ...B.bench, rows: B.bench.rows.map(({ ms, ...r }) => r) })));
    await p.screenshot({ path: out, timeout: 90000 });
  } finally { await b.close(); free(); }
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
