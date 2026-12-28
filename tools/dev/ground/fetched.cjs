// node tools/dev/ground/fetched.cjs URL lon,lat ... : what a phone fetches from the moment it jumps to a place until 40 s after, by kind of file, and what
// of it came twice. One page for all, one jump after the other, so that what is shared is counted once. ALL=1 names every file above 100 kB.
const { chromium, devices } = require('playwright');
const [url, ...places] = process.argv.slice(2);
(async () => {
  const { geo } = await import(new URL('../../../js/land/frame.js', require('url').pathToFileURL(__filename)).href);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
    p = await c.newPage();
  let got = [];
  c.on('requestfinished', async (r) => {
    const s = await r.sizes().catch(() => null);
    if (s) got.push([new URL(r.url()).pathname, s.responseBodySize]);
  });
  const kind = (f) => f.replace(/^\/ground\//, '').replace(/[-\w.]*$/, '') + (/\.\w+$/.exec(f)?.[0] || ''),
    say = (name) => {
      const K = {}, F = {}; // prettier-ignore
      let all = 0, twice = 0; // prettier-ignore
      for (const [f, n] of got) {
        const k = (K[kind(f)] ??= [0, 0]);
        k[0]++, (k[1] += n), (all += n); // prettier-ignore
        if (F[f]) twice += n;
        F[f] = (F[f] || 0) + 1;
      }
      console.log(`${name}: ${got.length} files, ${(all / 1e6).toFixed(1)} MB, again ${(twice / 1e6).toFixed(1)}`);
      for (const [k, [n, s]] of Object.entries(K).sort((x, y) => y[1][1] - x[1][1]).slice(0, 14)) console.log('   ', k.padEnd(44), String(n).padStart(4), (s / 1e6).toFixed(2)); // prettier-ignore
      if (process.env.ALL)
        for (const [f, n] of got.sort((x, y) => y[1] - x[1])) if (n > 1e5) console.log('      ', f, (n / 1e6).toFixed(2));
      got = [];
    };
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500, timeout: 400e3 }); // prettier-ignore
  await p.waitForTimeout(10000);
  say('start');
  for (const q of places) {
    const [E, N] = geo(...q.split(',').map(Number));
    p.evaluate(([E, N]) => window.B.mods.play.play.jump(E, N, { mode: 'foot', yaw: 0, found: true }), [E, N]).catch(() => 0);
    await p.waitForTimeout(40000);
    say(q);
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
