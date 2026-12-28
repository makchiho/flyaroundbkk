// node tools/dev/ground/arrive.cjs ROUNDS PLACE URL URL ... : seconds from opening a phone's page on foot at a place (js/th/list.js) until the land round it is there: a quarter, half and all of
// the windows of its shape and colours (share() in js/land/stream.js), for several checkouts in turns. Unpacked pages
const { chromium, devices } = require('playwright'); // prettier-ignore
const [rounds, id, ...urls] = process.argv.slice(2),
  root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
  const sum = new Map(urls.map((u) => [u, []]));
  for (let r = 0; r < +rounds; r++)
    for (const url of urls) {
      const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
      const p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage();
      p.setDefaultTimeout(200000);
      p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
      await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
      await p.goto(url, { waitUntil: 'commit' });
      const at = await p.evaluate(
        ([E, N]) =>
          new Promise((ok) => {
            const out = [];
            let S, F;
            const look = async () => {
              try {
                S ??= await import(new URL('js/land/stream.js', document.baseURI).href);
                F ??= await import(new URL('js/land/frame.js', document.baseURI).href);
                const [x, z] = F.toScene(E, N),
                  s = S.share(x, z);
                for (const q of [0.25, 0.5, 0.999]) if (s >= q && out.length === [0.25, 0.5, 0.999].indexOf(q)) out.push(performance.now() / 1000);
              } catch {}
              out.length === 3 || performance.now() > 180000 ? ok(out) : setTimeout(look, 100);
            };
            look();
          }),
        [E, N],
      );
      sum.get(url).push(at);
      console.log(`${url} ${id}: ${at.map((t) => t.toFixed(1)).join(' / ')} s`);
      await b.close();
    }
  for (const [u, l] of sum) console.log(`${u} middle ${[0, 1, 2].map((i) => middle(l.map((a) => a[i] ?? 999)).toFixed(1)).join(' / ')}`);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
