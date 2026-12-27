// node tools/dev/walk/firstwalk.cjs CHECKOUT OUT.png [query] : a visitor's first minute in a real browser: the page opens, flies, "walk" is pressed.
// Prints by the clock where the camera is, whether it is inside something, and when the player stands; a picture every few seconds, in one sheet.
const { chromium } = require('playwright'),
  { slot, free } = require(process.env.HOME + '/thai/tools/queue.js');
const [co, out, query = ''] = process.argv.slice(2);
(async () => {
  await slot(co);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }),
      t0 = Date.now(),
      sec = (t = t0) => ((Date.now() - t) / 1000).toFixed(0);
    p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack).slice(0, 300)));
    p.on(
      'console',
      (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && console.log('ERR', m.text().slice(0, 300)),
    );
    await p.goto(`http://localhost:8800/${co}/index.html${query}`);
    await p.waitForSelector('#go button[data-t=walk]', { timeout: 400000, state: 'attached' });
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { timeout: 400000 });
    await p.waitForTimeout(6000);
    console.log('pressed after', sec(), 's');
    await p.evaluate(async () => {
      const m = await import(new URL('js/play/index.js', document.baseURI).href);
      window.L = [];
      window.M = m;
      let last = null;
      const look = () => {
        const c = B.E.camera.position,
          q = [c.x, c.y, c.z],
          n = (v) => +v.toFixed(1),
          g = m.play;
        L.push([((performance.now() - window.T0) / 1000).toFixed(1), g.mode, ...q.map(n), m.solid.inside(q[0], q[2], 0.1, q[1] - 0.1, 0.2).length ? 'INSIDE' : '', document.querySelector('.h-blink.shut') ? 'DARK' : '', 'me', n(g.me.x), n(g.me.y), n(g.me.z), last ? 'step ' + n(Math.hypot(...q.map((v, i) => v - last[i]))) : '', document.querySelector('.h-line.on')?.textContent || ''].join(' ')); // prettier-ignore
        last = q;
        requestAnimationFrame(look);
      };
      window.T0 = performance.now();
      document.querySelector('#go button[data-t=walk]').click();
      look();
    });
    const shots = [],
      t1 = Date.now();
    for (let k = 0; k < 12; k++) {
      shots.push((await p.screenshot({ timeout: 90000 })).toString('base64'));
      console.log('picture', k, 'at', sec(t1), 's');
      await p.waitForTimeout(k < 10 ? 700 : 3000);
    }
    console.log(await p.evaluate(() => L.join('\n')));
    const q = await b.newPage({ viewport: { width: 2560, height: 1080 } });
    await q.setContent(
      `<body style="margin:0;display:grid;grid-template-columns:repeat(4,640px)">${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`,
    );
    await q.screenshot({ path: out });
  } finally {
    await b.close();
    free();
  }
})().catch((e) => (console.log('FAIL', e.message), process.exit(1)));
