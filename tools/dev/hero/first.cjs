// NODE_PATH=$(npm root -g) node tools/dev/hero/first.cjs URL OUT : a phone's first start, block by block (unpacked page): when each block of the district is begun and done, by the
// page's own count of work (B.load.spent, js/main.js), by the clock and by frames drawn; how far it is from the first eye. Pictures OUT-0.png when the
// city is on show, then after 3, 8 and 20 s.
const { chromium, devices } = require('playwright');
const [, , url, out] = process.argv;
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await (
    await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 })
  ).newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 500)));
  await p.addInitScript(() => {
    const log = (window.LOG = {});
    let hero = null,
      frames = 0;
    requestAnimationFrame(function count() {
      frames++;
      requestAnimationFrame(count);
    });
    const look = async () => {
      if (!window.B?.E) return;
      hero ||= (await import(new URL('js/hero/index.js', document.baseURI).href)).hero;
      const now = [Math.round(B.load?.spent || 0), Math.round(performance.now()), frames];
      for (const n in hero.kits) {
        const k = hero.kits[n],
          l = (log[n] ||= { at: k.at?.map(Math.round) });
        if (k.begun) l.begun ||= now;
        if (k.stat?.finish !== undefined) ((l.done ||= now), (l.stat = { ...k.stat }));
      }
      if (document.querySelector('#load')?.classList.contains('done')) log.shown ||= [...now, B.C ? [B.E.camera.position.x, B.E.camera.position.y, B.E.camera.position.z].map(Math.round) : 0]; // prettier-ignore
    };
    setInterval(look, 50);
  });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'));
  const t0 = Date.now();
  for (const [i, s] of [0, 3, 8, 20].entries()) {
    await p.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)));
    await p.screenshot({ path: `${out}-${i}.png` });
  }
  await p.waitForFunction(() => Object.values(LOG).filter((l) => l.at).every((l) => l.done), null, { timeout: 300000 }).catch(() => 0); // prettier-ignore
  const { shown, ...L } = await p.evaluate(() => LOG);
  console.log(
    `on show: ${shown[0]} ms of work, ${shown[1]} by the clock, eye at ${shown[3]}; ${JSON.stringify(await p.evaluate(() => B.load.since))}`,
  );
  for (const [n, l] of Object.entries(L).filter(([, l]) => l.at)) console.log(n.padEnd(10), `middle ${Math.round(Math.hypot(l.at[0] - shown[3][0], l.at[1] + shown[3][2]))} m from the eye; begun ${l.begun}, done ${l.done} ${JSON.stringify(l.stat)}`); // prettier-ignore
  await b.close();
})();
