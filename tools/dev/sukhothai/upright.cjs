// node tools/dev/sukhothai/upright.cjs URL OUT [id ...] : the first look at a place on a phone held upright, by the way the map itself takes
// (play.enter with the spot), after the flight down. Pictures: OUT-id.png. HOUR=10
const { chromium, devices } = require('playwright');
const [url, out, ...ids] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const c = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }),
    p = await c.newPage(),
    base = new URL('.', url).pathname;
  p.setDefaultTimeout(300e3);
  p.on('pageerror', (e) => console.log('error:', e.message.slice(0, 200)));
  await p.goto(url);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'), null, {
    polling: 500,
  });
  for (const id of ids) {
    const said = await p.evaluate(
      async ([base, id, hour]) => {
        const { play } = await import(base + 'js/play/index.js'),
          T = await import(base + 'js/th/index.js'),
          H = await import(base + 'js/hooks.js'),
          { site } = await import(base + 'js/th/site.js'),
          { toScene } = await import(base + 'js/land/frame.js'),
          wait = (ms) => new Promise((r) => setTimeout(r, ms));
        window.__jobs ??= setInterval(() => H.runJobs(60, window.B.E.camera.position), 80);
        const E = await import(base + 'js/engine.js');
        E.setHour(hour);
        play.enter('map');
        await wait(300);
        const at = site(T.places.find((q) => q.id === id)), spot = T.arrival(at.E, at.N); // prettier-ignore
        const go = (land) => { const [x, z] = toScene(spot.E, spot.N); play.hover?.(x, z); if (land) play.enter('foot', { x, z, yaw: spot.yaw, sudden: true, again: true, roam: false, spot }); }; // prettier-ignore
        window.B.C.set({ x: toScene(spot.E, spot.N)[0], z: toScene(spot.E, spot.N)[1], y: 10, d: 300, yaw: spot.yaw, pit: 0.35 });
        await wait(1500);
        go(true);
        const t = performance.now(), on = () => { const P = T.standing.get(id); return P && !P.rough && P.state === 'on'; }; // prettier-ignore
        while (performance.now() - t < 200000 && !(on() && play.mode === 'foot')) await wait(500);
        // once more: who enters a place goes by the clock of all players again
        E.followClock(false);
        E.setHour(hour);
        await wait(25000);
        return [on(), play.mode, E.hour.toFixed(1) + ' h', Math.round((performance.now() - t) / 1000)];
      },
      [base, id, +(process.env.HOUR || 10)],
    );
    await p.screenshot({ path: `${out}-${id}.png`, timeout: 200e3 });
    console.log(id, said.join(' '));
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
