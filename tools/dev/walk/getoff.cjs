// [AT='[[lon,lat,metres up,heading],...]'] node tools/dev/walk/getoff.cjs CHECKOUT OUT.png : E in the air in a real browser: what the hint says, the way down,
// and where one stands. Eight pictures for each place, and by the clock what is on the screen.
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

    for (const [lon, lat, high, yaw] of JSON.parse(process.env.AT || '[[100.5341,13.7455,7,0.6],[98.2952,7.8935,20,1.6]]')) {
      await p.evaluate(
        async ([lon, lat]) => {
          const at = (n) => import(new URL(n, document.baseURI).href),
            { play } = await at('js/play/index.js'),
            F = await at('js/land/frame.js');
          window.P = play;
          window.F = F;
          window.bird = await at('js/mod/bird.js');
          window.solid = await at('js/play/solid.js');
          window.V = (await import('three')).Vector3;
          play.jump(...F.geo(lon, lat), { mode: 'foot' });
        },
        [lon, lat],
      );
      await p.waitForTimeout(75000);
      await p.evaluate(
        ([lon, lat, high, yaw]) => {
          const [x, z] = F.toScene(...F.geo(lon, lat)),
            y = Math.max(solid.ground(x, z, 400).y, solid.wet(x, z) ?? -1e9) + high;
          P.enter('fly', { sudden: true });
          bird.from(new V(x, y, z), yaw, 12);
          window.L = [];
          const T = performance.now();
          let w = '';
          const look = () => {
            const a = document.querySelector('.h-ask'),
              r = [
                P.mode,
                bird.state.mode,
                'high',
                bird.state.height.toFixed(0),
                'asks',
                getComputedStyle(a).display === 'none' ? '-' : a.textContent + ' ' + getComputedStyle(a).opacity,
                document.querySelector('#hint').textContent,
              ].join(' ');
            if (r !== w) L.push(((performance.now() - T) / 1000).toFixed(1) + ' ' + r);
            w = r;
            window.go && requestAnimationFrame(look);
          };
          window.go = true;
          look();
        },
        [lon, lat, high, yaw],
      );
      await p.waitForFunction(() => P.offer?.id === 'down', null, { timeout: 60000 }).catch(() => console.log('no hint'));
      for (let k = 0; k < 8; k++) {
        shots.push((await p.screenshot({ timeout: 90000 })).toString('base64'));
        if (k === 0) await p.keyboard.press('e');
        if (k > 4) await p.waitForTimeout(3000);
      }
      console.log(await p.evaluate(() => ((window.go = false), L.join('\n'))));
    }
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
