// node tools/dev/frames/return.cjs URL [name:lon,lat ...] : a page that has to begin anew far away on foot (js/again.js), as after the system has closed
// it for want of memory. Says when the loading screen went, when one stood on foot, and what went wrong on the way; ends with 1 if one did not stand
// within LIMIT seconds (default 150; pictures are drawn by the processor here) or anything threw. PHONE=1: an iPhone's page.
const { chromium, devices } = require('playwright');
const [url, ...given] = process.argv.slice(2),
  places = given.length ? given : ['trang:99.608349,7.557483', 'mae-hong-son:97.9654,19.3020'],
  LIMIT = +(process.env.LIMIT || 150);
(async () => {
  const { geo } = await import('../../../js/land/frame.js');
  let bad = 0;
  for (const q of places) {
    const [name, at] = q.split(':'),
      [E, N] = geo(...at.split(',').map(Number));
    const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
    const small = { viewport: { width: 200, height: 300 }, deviceScaleFactor: 1 },
      p = await (
        await b.newContext(process.env.PHONE ? { ...devices['iPhone 14'], defaultBrowserType: undefined, ...small } : small)
      ).newPage(),
      wrong = [];
    p.setDefaultTimeout(LIMIT * 1000);
    p.on('pageerror', (e) => wrong.push(e.stack.slice(0, 200)));
    p.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 200)));
    await p.addInitScript(([E, N]) => {
      if (!sessionStorage.getItem('begun')) sessionStorage.setItem('city-back', JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: 0, hour: 8, tries: 0 }));
      sessionStorage.setItem('begun', 1);
    }, [E, N]); // prettier-ignore
    const t0 = Date.now(),
      since = () => ((Date.now() - t0) / 1000).toFixed(1);
    await p.goto(url, { waitUntil: 'commit' });
    let open = null,
      foot = null;
    try {
      await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 300 });
      open = since();
      await p.waitForFunction(() => window.B?.mods?.play?.play?.mode === 'foot', null, { polling: 300, timeout: Math.max(1, LIMIT * 1000 - (Date.now() - t0)) }); // prettier-ignore
      foot = since();
      await p.waitForTimeout(15000); // what comes late may go wrong as well
    } catch (e) {
      wrong.push(e.message.slice(0, 120));
    }
    const off = await p
      .evaluate(
        async ([E, N]) => {
          const { me, mode } = window.B?.mods?.play?.play || {};
          return me ? { mode, off: Math.round(Math.hypot(me.E - E, me.N - N)) } : null;
        },
        [E, N],
      )
      .catch(() => null);
    if (!foot || wrong.length) bad++;
    console.log(name.padEnd(16), `open ${open} s, on foot ${foot} s`, JSON.stringify(off), wrong.length ? '\n  ' + [...new Set(wrong)].join('\n  ') : ''); // prettier-ignore
    await b.close();
  }
  process.exit(bad ? 1 : 0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
