// NODE_PATH=$(npm root -g) node tools/dev/ayutthaya/upright.cjs URL FOLDER id ... : the first picture of a place upright on a phone, as one sees it once the bar
// of the loading has gone and the place stands, and which other places stand with it. URL: the unpacked page. Writes FOLDER/up-ID.png
const { chromium, devices } = require('playwright');
const [url, out, ...ids] = process.argv.slice(2);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js');
  for (const id of ids) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
      p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage(),
      place = list.find((q) => q.id === id),
      go = place.arrive || { x: 0, z: 40, yaw: 0 },
      [E, N] = site(place).toCountry(go.x, go.z);
    p.setDefaultTimeout(300e3);
    const back = { mode: 'foot', E, N, up: (place.level || 0) + (go.y || 0), yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: +process.env.HOUR || 10, tries: 0 }; // prettier-ignore
    if (!process.env.BACK) Object.assign(back, { E: 2600, N: 60000 });
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify(back));
    const t0 = Date.now(),
      s = () => ((Date.now() - t0) / 1000) | 0;
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 300 });
    const up = s(),
      ask = () => p.evaluate(async () => [...(await import(new URL('js/th/index.js', location.href.replace(/[^/]*$/, '')).href)).standing].map(([id, o]) => id + (o.rough ? ' (rough)' : o.idle ? '' : ' (at work)'))); // prettier-ignore
    // as the menu does it, from a place far off; BACK=1: as a page that is opened again where one was
    const jump = () => import(new URL('js/play/index.js', location.href.replace(/[^/]*$/, '')).href).then((m) => !!m.play.jump);
    if (!process.env.BACK) (await p.waitForFunction(jump, null, { polling: 500 }), await p.waitForTimeout(5000)), await p.evaluate(async ([E, N]) => (await import(new URL('js/play/index.js', location.href.replace(/[^/]*$/, '')).href)).play.jump(E, N, { mode: 'foot' }), [site(place).E, site(place).N]); // prettier-ignore
    let stood = 0;
    while (s() < up + 120 && !stood) ((await ask()).includes(id) && (stood = s()), await p.waitForTimeout(500));
    await p.waitForTimeout(+process.env.WAIT || 12000);
    await p.screenshot({ path: `${out}/up-${id}.png` });
    const at = await p.evaluate(async () => { const at = (n) => import(new URL(n, location.href.replace(/[^/]*$/, '')).href), { play } = await at('js/play/index.js'), F = await at('js/land/frame.js'); return [...F.toCountry(play.me.x, play.me.z), play.me.y, play.view?.yaw]; }), q = site(place).toPlace(at[0], at[1]); // prettier-ignore
    console.log('  stands at', q.map((v) => v.toFixed(1)).join(', '), 'height', at[2].toFixed(1), 'and was put to', go.x, go.z);
    console.log(id, 'up', up, 's, stands', stood || 'NEVER', 's:', (await ask()).join(', '));
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
