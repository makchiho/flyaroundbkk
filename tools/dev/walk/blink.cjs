// node tools/dev/walk/blink.cjs CHECKOUT OUT.png : over the cliff of Phu Kradueng in a real browser, down, and through the blink of dark back up.
// Prints by the clock how high the player is and what the lid does; eight pictures with everything that lies over the canvas, in one sheet.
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
    const shots = [];

    await p.evaluate(async () => {
      const at = (n) => import(new URL(n, document.baseURI).href),
        { play } = await at('js/play/index.js'),
        F = await at('js/land/frame.js');
      const E = F.geo(101.72669, 16.8598);
      window.P = play;
      window.F = F;
      window.BR = await at('js/play/brink.js');
      play.jump(E[0], E[1], { mode: 'foot', yaw: -1.57 });
    });
    await p.waitForTimeout(90000);
    await p.evaluate(async () => {
      const at = (n) => import(new URL(n, document.baseURI).href),
        { place } = await at('js/th/phu-kradueng/place.js'),
        { site } = await at('js/th/site.js');
      if (!place.back)
        BR.add({
          ...place,
          back: [
            {
              poly: [
                [-400, -400],
                [400, -400],
                [400, 400],
                [-400, 400],
              ],
              below: -12,
              to: [14, -3, 270],
            },
          ],
        });
      const [x, z] = F.toScene(...site(place).toCountry(-27, -3));
      window.L = [];
      const T = performance.now();
      let w = '';
      const look = () => {
        const e = document.querySelector('.h-blink'),
          r = [
            P.mode,
            P.me.y.toFixed(0),
            'dark',
            BR.dark(),
            'lid',
            e ? e.className + ' ' + getComputedStyle(e).opacity : '-',
          ].join(' ');
        if (r !== w) L.push(((performance.now() - T) / 1000).toFixed(1) + ' ' + r);
        w = r;
        requestAnimationFrame(look);
      };
      look();
      P.enter('foot', { x, z, y: place.level + 2, yaw: -1.57, again: true });
    });
    await p.keyboard.down('w');
    for (let k = 0; k < 8; k++) {
      shots.push((await p.screenshot({ timeout: 90000 })).toString('base64'));
      if (k === 3) await p.keyboard.up('w');
    }
    console.log(await p.evaluate(() => L.join('\n')));
    const q = await b.newPage({ viewport: { width: 2560, height: (shots.length / 4) * 360 } });
    await q.setContent(
      `<body style="margin:0;display:grid;grid-template-columns:repeat(4,640px)">${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`,
    );
    await q.screenshot({ path: out });
  } finally {
    await b.close();
    free();
  }
})().catch((e) => (console.log('FAIL', e.message), process.exit(1)));
