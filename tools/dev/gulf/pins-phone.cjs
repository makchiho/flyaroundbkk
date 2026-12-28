// NODE_PATH=$(npm root -g) node tools/dev/gulf/pins-phone.cjs URL OUT id[@hour] ... : takes the pins of js/play/hud/thailand.js as a player does who chooses
// them on the map (play.jump), on an iPhone 14 held upright, and pictures where they arrive: OUT-id.png. PC=1: a window of a computer instead.
// `province-93` is the pin of a province. Says in metres of the place where one stands. (tools/dev/memory/phone-places.cjs puts one on the next street.)
const { chromium, devices } = require('playwright');
const [url, out, ...ids] = process.argv.slice(2);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { FAMOUS, PROVINCES } = await import(root + 'js/play/hud/thailand.js'),
    { geo } = await import(root + 'js/land/frame.js');
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const q of ids) {
    const [id, hour = 10] = q.split('@'),
      f = id.startsWith('province-') ? PROVINCES.find((p) => 'province-' + p[0] === id) : FAMOUS.find((p) => p[0] === id);
    if (!f) throw new Error('no such pin: ' + id);
    const g = geo(f[3], f[4]),
      [E, N] = Array.isArray(g) ? g : [g.E, g.N];
    const c = await b.newContext(
        process.env.PC ? { viewport: { width: 1000, height: 562 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined },
      ),
      p = await c.newPage(),
      wrong = new Set();
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 200)));
    p.on('response', (r) => r.status() >= 400 && wrong.add(r.status() + ' ' + r.url().slice(-80)));
    // the page opens a kilometre away, so that the jump has a way to go
    await p.addInitScript(
      (n) => sessionStorage.setItem('city-back', n),
      JSON.stringify({ mode: 'foot', E: E + 1500, N, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: +hour, tries: 0 }),
    );
    try {
      await p.goto(url);
      await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
      // the map and the menu come after the street
      const ready = () => p.evaluate(async () => !!(await import(new URL('js/play/index.js', document.baseURI).href)).play.jump);
      for (let k = 0; k < 60 && !(await ready()); k++) await p.waitForTimeout(1500);
      await p.evaluate(async ([E, N]) => { const { play } = await import(new URL('js/play/index.js', document.baseURI).href); await play.jump(E, N); }, [E, N]); // prettier-ignore
      let rest = 0;
      const t0 = Date.now();
      while (rest < 4 && Date.now() - t0 < 150e3) {
        await p.waitForTimeout(3000);
        const left = await p.evaluate(() => Object.entries(window.B.queue().left).filter(([k]) => k.startsWith('th:')).reduce((a, [, v]) => a + v, 0)); // prettier-ignore
        rest = left || Date.now() - t0 < 15e3 ? 0 : rest + 1;
      }
      const at = await p.evaluate(async () => {
        const get = (n) => import(new URL(n, document.baseURI).href),
          [{ play }, { standing }] = await Promise.all([get('js/play/index.js'), get('js/th/index.js')]),
          L = [...standing].filter(([, o]) => o.toPlace || o.site);
        return { x: play.me.x, y: +play.me.y.toFixed(2), z: play.me.z, standing: [...standing.keys()].slice(0, 6), n: L.length };
      });
      await p.screenshot({ path: `${out}-${id}.png`, timeout: 240e3 });
      const O = await p.evaluate(async () => (await import(new URL('js/land/frame.js', document.baseURI).href)).O);
      const { site } = await import(root + 'js/th/site.js'),
        { list } = await import(root + 'js/th/list.js'),
        best = list.map((q) => [Math.hypot(site(q).E - at.x - O.x, site(q).N + at.z + O.z), q]).sort((a, b) => a[0] - b[0])[0][1];
      const [x, z] = site(best).toPlace(at.x + O.x, -at.z - O.z);
      console.log(
        id,
        `in ${best.id}: x ${x.toFixed(1)} z ${z.toFixed(1)} y ${at.y}`,
        best.arrive ? `(arrive x ${best.arrive.x} z ${best.arrive.z})` : '',
        [...wrong].join(' | '),
      );
    } catch (e) {
      console.log('BAD', id, e.message.slice(0, 200));
    }
    await c.close();
  }
  await b.close();
})();
