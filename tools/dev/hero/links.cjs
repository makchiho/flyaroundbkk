// NODE_PATH=$(npm root -g) node tools/dev/hero/links.cjs URL START... : what does a phone wait for until the first picture, wherever it begins? START: '#lumphini' or '#room=ABCD',
// a link as people pass it on; or the id of a place in js/th/list.js, where the page goes on as one does that the phone had closed (js/again.js). '' is the ordinary start.
// Prints the page's own work in seconds (B.load.spent, js/main.js), when each thing it waits for was there, the clock, and whether it gave up waiting. OUT=folder/name: pictures.
const { chromium, devices } = require('playwright'),
  path = require('path');
const [, , url, ...starts] = process.argv;
(async () => {
  const { list } = await import(path.join(__dirname, '../../../js/th/list.js')),
    { site } = await import(path.join(__dirname, '../../../js/th/site.js'));
  for (const s of starts) {
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 })).newPage(),
      place = list.find((q) => q.id === s),
      said = [];
    p.on('pageerror', (e) => said.push('ERROR ' + e.message.slice(0, 200)));
    p.on('console', (m) => m.text().startsWith('shown without') && said.push('GAVE UP WAITING'));
    if (place) {
      const go = place.arrive || { x: 0, z: 40, yaw: 0 },
        [E, N] = site(place).toCountry(go.x, go.z),
        yaw = (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180;
      await p.addInitScript(
        (n) => sessionStorage.setItem('city-back', n),
        JSON.stringify({ mode: 'foot', E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 }),
      );
    } else if (s && !/^#[\w-]+(=.*)?$/.test(s)) throw new Error(`no place and no link: ${s}`);
    const t0 = Date.now();
    await p.goto(url + (place ? '' : s));
    const there = await p
      .waitForFunction(() => window.B?.load && document.querySelector('#load')?.classList.contains('done'), null, { timeout: 240000, polling: 200 }) // prettier-ignore
      .then(() => true, () => false); // prettier-ignore
    const secs = (Date.now() - t0) / 1000,
      l = there && (await p.evaluate(() => ({ ...B.load, files: B.E.stat.files, first: B.E.stat.first })));
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}-${s.replace(/\W+/g, '') || 'start'}.png` });
    console.log(
      (s || 'start').padEnd(16),
      there
        ? `${(l.spent / 1000).toFixed(1)} s of work, ${secs.toFixed(0)} by the clock; ` + Object.entries(l.since).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}`).join(', ') // prettier-ignore
        : 'not on show after 240 s',
      ...said,
    );
    await b.close();
  }
})();
