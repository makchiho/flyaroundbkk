// node tools/dev/walk/farjump.cjs CHECKOUT OUT.png [query] : two far jumps in a real browser, by air to Pattaya and on foot to Patong, with the land LAG=6 seconds late.
// Prints by the clock what of the land is there and how thick the cloud is; a picture every two seconds, in one sheet. HOW=fly or foot: only that one;
// HOW=foot:101.8,16.87 : to there instead; HOW=drive or drive:lon,lat : at the wheel.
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
    const logs = [];
    for (const one of (process.env.HOW || 'fly foot').split(/ |,(?=[fd])/)) {
      const [how, spot] = one.split(':');
      const lag = +(process.env.LAG || 6) * 1000;
      if (lag)
        await p.route(/\/th\/land\//, async (r) => (await new Promise((q) => setTimeout(q, lag)), r.continue().catch(() => {})));
      await p.evaluate(
        async ([how, spot]) => {
          const at = (n) => import(new URL(n, document.baseURI).href),
            { play } = await at('js/play/index.js'),
            { geo, toScene } = await at('js/land/frame.js'),
            { land, levels } = await at('js/land/index.js'),
            clouds = await at('js/clouds.js').catch(() => null),
            S0 = await at('js/play/solid.js'),
            to = spot ? spot.split(',').map(Number) : how === 'fly' ? [100.8765, 12.9276] : [98.2965, 7.8965], // Pattaya, Patong
            [E, N] = geo(...to);
          window.L = [];
          const T0 = performance.now(),
            me = (window.run = {});
          if (how === 'fly') {
            B.mods.bird?.flying?.() && B.mods.bird.leave();
            const [x, z] = toScene(E, N);
            B.C.go({ x, z, y: 0, d: 900, yaw: 0, pit: 0.45 });
          } else play.jump(E, N, { mode: how, ...(how === 'drive' && { ride: 'tuktuk' }) });
          let was = '';
          const look = () => {
            if (window.run !== me) return;
            const [x, z] = toScene(E, N),
              box = [...document.body.children].find((e) => e.style.position === 'fixed' && /radial/.test(e.style.background)),
              row = [
                play.mode,
                'land',
                land.ready(x, z),
                (land.share(x, z) ?? 1).toFixed(2),
                levels.map((w) => w.share(E, N).toFixed(1)).join('/'),
                'cloud',
                box && box.style.display !== 'none' ? (+box.style.opacity).toFixed(1) : 0,
                'lacks',
                clouds?.missing(x, z)?.id ?? '-',
                'wood',
                land.planted?.(x, z, 150) ?? '-',
                'houses',
                S0.ready(x, z, 50),
                'ride',
                !!play.ride,
                'fly',
                B.C.fly?.t?.toFixed(1) ?? '-',
                'idle',
                B.C.there(),
              ].join(' ');
            if (row !== was) L.push(((performance.now() - T0) / 1000).toFixed(1) + ' ' + row);
            was = row;
            requestAnimationFrame(look);
          };
          look();
        },
        [how, spot],
      );
      const t1 = Date.now();
      for (let k = 0; k < 12; k++) {
        shots.push((await p.screenshot({ timeout: 90000 })).toString('base64'));
        logs.push(one + ' picture ' + k + ' at ' + sec(t1) + ' s');
        await p.waitForTimeout(+(process.env.EVERY || 1500));
      }
      logs.push(await p.evaluate(() => L.join('\n')));
    }
    console.log(logs.join('\n'));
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
