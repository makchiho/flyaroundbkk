// A shopping street from the tuk-tuk in the real game, not ?still, on an emulated phone: node tools/dev/houses/evening.cjs OUT lon,lat,heading[,hour] [--desk]
// After arriving at 40 m: a picture after 5, 15, 30 and 120 seconds by the clock; then 30 seconds each at 15 and at 90 m. One sheet, OUT.png; URL=... another page.
const { chromium, devices } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  a = process.argv.slice(2),
  desk = a.includes('--desk'),
  [out, spot] = a.filter((x) => x !== '--desk'),
  [lon, lat, head, hour = 20.5] = spot.split(',').map(Number),
  url = process.env.URL || 'http://localhost:8800/houses/index.html',
  nap = (s) => new Promise((r) => setTimeout(r, s * 1000));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    { defaultBrowserType, ...phone } = devices['iPhone 14'],
    p = await (await b.newContext(desk ? { viewport: { width: 1000, height: 600 } } : phone)).newPage(),
    files = [];
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 200)));
  await p.goto(`${url}?at=${lon},${lat},120,${head},20&h=${hour}`);
  await p.waitForFunction(() => window.B?.mods?.play && (document.querySelector('#load')?.classList.contains('done') || !document.querySelector('#load')), null, { polling: 500 }); // prettier-ignore
  const t0 = Date.now();
  await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
  console.log(
    'mode',
    await p.evaluate(
      async ([lon, lat, head, hour]) => {
        B.E.setHour(hour);
        const { play } = B.mods.play;
        play.enter('fly', { sudden: true });
        for (let i = 0; i < 100 && !B.mods.bird.flying?.(); i++) await new Promise((r) => setTimeout(r, 200));
        window.high = 40;
        const hold = () => {
          const s = B.mods.bird.state,
            [x, z] = B.ll(lon, lat);
          s.p.set(x, window.high, z);
          s.yaw = (-head * Math.PI) / 180;
          s.v = s.gam = 0;
          requestAnimationFrame(hold);
        };
        hold();
        return play.mode;
      },
      [lon, lat, head, hour],
    ),
  );
  const shot = async (say) => {
    const n = `${out}-${files.length}.png`;
    await p.screenshot({ path: n, timeout: 300e3 });
    files.push(n);
    const told = await p.evaluate(() => [
      B.E.camera.position.toArray().map(Math.round),
      +B.E.G?.uNight?.value?.toFixed?.(2),
      JSON.stringify(B.E.stat),
    ]);
    console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', say, JSON.stringify(told).slice(0, 260));
  };
  for (const s of [5, 15, 30, 120]) {
    await nap(Math.max(0, s - (Date.now() - t0) / 1000));
    await shot('40 m');
  }
  for (const h of [15, 90]) {
    await p.evaluate((h) => (window.high = h), h);
    await nap(30);
    await shot(h + ' m');
  }
  await b.close();
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nI=[Image.open(f).convert("RGB") for f in sys.argv[2:]]\nw,h=I[0].size\nk=min(1,700/w)\nI=[i.resize((int(w*k),int(h*k))) for i in I]\nw,h=I[0].size\nn=3\ns=Image.new("RGB",(w*n,h*((len(I)+n-1)//n)))\nfor q,i in enumerate(I): s.paste(i,(w*(q%n),h*(q//n)))\ns.save(sys.argv[1])', out + '.png', ...files]); // prettier-ignore
})();
