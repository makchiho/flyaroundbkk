// node tools/dev/ground/tris.cjs URL [phone|desk] lon,lat[,yaw] ... : how many triangles the bare land and the sea take, 25 s (WAIT) after a jump there on foot,
// and of what kinds its squares are. The same places for two checkouts can be laid side by side.
const { chromium, devices } = require('playwright');
let [url, ...places] = process.argv.slice(2);
const phone = places[0] !== 'desk';
if (/^(phone|desk)$/.test(places[0])) places.shift();
(async () => {
  const { geo } = await import(new URL('../../../js/land/frame.js', require('url').pathToFileURL(__filename)).href);
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await b.newContext(
      phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 960, height: 540 } },
    ),
    p = await c.newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500, timeout: 400e3 }); // prettier-ignore
  for (const q of places) {
    const [lon, lat, yaw = 0] = q.split(',').map(Number),
      [E, N] = geo(lon, lat);
    p.evaluate(([E, N, yaw]) => window.B.mods.play.play.jump(E, N, { mode: 'foot', yaw, found: true }), [E, N, yaw]).catch(
      () => 0,
    );
    await p.waitForTimeout(1000 * (process.env.WAIT || 25));
    const s = await p.evaluate(async () => ({
      ...(await import(new URL('js/land/show.js', document.baseURI).href)).stat,
      all: window.B.E.stat.tris,
    }));
    console.log(`${q}: land and sea ${(s.tris / 1e3).toFixed()}k${s.sea === undefined ? '' : `, of it sea ${(s.sea / 1e3).toFixed()}k`}, picture ${(s.all / 1e6).toFixed(2)} M, squares ${s.squares} + ${s.wet}, steps ${s.steps ?? '-'}, measured ${s.measured?.measured ?? '-'}, measuring ${s.measured ? (s.measured.ms / s.measured.measured).toFixed(2) : '-'} ms each, shadows of hills ${(s.cast ?? []).map((n) => (n / 1e3).toFixed()).join('+')}k, draw ${s.ms.toFixed(1)} ms`); // prettier-ignore
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
