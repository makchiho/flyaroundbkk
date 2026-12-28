// node tools/dev/walk/restart.cjs CHECKOUT OUT [id | lon,lat,up,yaw ...] : the page begins anew for somebody who stood at the arrival of a place (js/again.js) on a
// phone. How far from there do they stand, second by second, and where in the end? Pictures: OUT-id.png. UP=0: with a note that does not know the height
const { chromium, devices } = require('playwright'),
  { slot, free } = require(process.env.HOME + '/thai/tools/queue.js');
const [co, out, ...ids] = process.argv.slice(2);
(async () => {
  await slot(co);
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
  let bad = 0;
  try {
    for (const id of ids) {
      const place = list.find((p) => p.id === id),
        a = place.arrive,
        [E, N] = site(place).toCountry(a.x, a.z),
        yaw = (((place.yaw || 0) + (a.yaw || 0)) * Math.PI) / 180,
        c = await b.newContext({ ...devices[process.env.DESK ? 'Desktop Chrome' : 'iPhone 14'], defaultBrowserType: undefined }),
        p = await c.newPage();
      p.setDefaultTimeout(300e3);
      p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack).slice(0, 300)));
      await p.addInitScript(
        (n) => sessionStorage.setItem('city-back', n),
        JSON.stringify({
          mode: 'foot',
          E,
          N,
          up: +(process.env.UP ?? (place.level ?? 0) + (a.y ?? 0)),
          yaw,
          pit: 0.1,
          d: 100,
          v: 0,
          hour: 10,
          tries: 0,
        }),
      );
      await p.goto(`http://localhost:8800/${co}/index.html`);
      const look = () =>
        p.evaluate(
          async ([E, N, id]) => {
            const at = (n) => import(new URL(n, document.baseURI).href),
              { play } = await at('js/play/index.js'),
              { O } = await at('js/land/frame.js'),
              T = (await at('js/th/index.js')).standing?.get(id);
            const { me } = play;
            return [
              play.mode,
              Math.hypot(me.x + O.x - E, -me.z - O.z - N).toFixed(1),
              me.y.toFixed(2),
              T ? 'y0 ' + (T.y0 ?? 0).toFixed(2) + ' ' + T.state : '-',
              me.yaw.toFixed(2),
            ].join(' ');
          },
          [E, N, id],
        );
      const t0 = Date.now();
      let was = '', same = 0; // prettier-ignore
      while (Date.now() - t0 < +(process.env.SECONDS || 150) * 1000 && same < 12) {
        await p.waitForTimeout(2000);
        const now = await look().catch((e) => 'not yet');
        if (now !== was) console.log(id, ((Date.now() - t0) / 1000).toFixed(0) + ' s', now);
        same = now === was && now.startsWith('foot') && now.includes('y0') ? same + 1 : 0;
        was = now;
      }
      const far = +was.split(' ')[1];
      if (!(far < 1)) bad++;
      console.log(far < 1 ? 'ok  ' : 'BAD ', id, was, 'wanted yaw', yaw.toFixed(2));
      await p.screenshot({ path: `${out}-${id}.png` });
      await c.close();
    }
  } finally {
    await b.close();
    free?.();
  }
  process.exit(bad ? 1 : 0);
})();
