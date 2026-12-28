// NODE_PATH=$(npm root -g) node tools/dev/compare.cjs OUT NAME=URL NAME=URL [view …] : the same views of Bangkok as a phone in two builds, without the tuk-tuk; OUT/VIEW-HOUR-NAME.jpg and one sheet of all
const { chromium, devices } = require('playwright'), fs = require('node:fs');
const [,, out, a, b, ...only] = process.argv;
// lon, lat, metres away, turn, tilt, hour
const V = {
  phayathai: [100.53205, 13.74925, 160, 0, 50, 13], ratchadamri: [100.5398, 13.7489, 160, 90, 50, 13], chitlom: [100.5446, 13.7493, 160, 90, 45, 13], siamsquare: [100.5341, 13.7452, 150, 30, 14, 17.5],
  street: [100.5349, 13.7461, 45, 80, 3, 13], streetnight: [100.5349, 13.7461, 45, 80, 3, 21], lumbridge: [100.5420, 13.7318, 140, 40, 35, 13], watarun: [100.4889, 13.7437, 330, 60, 18, 17.8],
  palace: [100.4925, 13.7510, 420, 200, 30, 10], yaowarat: [100.5095, 13.7405, 90, 60, 12, 20.5], klong: [100.5215, 13.7540, 150, 90, 35, 13], express: [100.5450, 13.7205, 350, 20, 25, 13],
  rama8: [100.4970, 13.7690, 500, 120, 20, 18.3], stadium: [100.5265, 13.7467, 260, 0, 35, 13], benja: [100.5575, 13.7295, 450, 0, 30, 8],
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [n, v] of Object.entries(V)) {
    if (only.length && !only.includes(n)) continue;
    for (const w of [a, b]) {
      const [name, url] = [w.slice(0, w.indexOf('=')), w.slice(w.indexOf('=') + 1)], c = await br.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(), t = Date.now();
      p.setDefaultTimeout(300e3);
      p.on('pageerror', (e) => console.log('ERROR', n, name, e.message.slice(0, 200)));
      try {
        await p.goto(`${url}?still&live&hq&at=${v.slice(0, 5).join()}&h=${v[5]}`);
        await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
        await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
        await p.evaluate(() => { for (let i = 0; i < 5; i++) window.tickStill(0.001); });
        await p.waitForTimeout(800);
        const s = await p.evaluate(() => { const r = window.B.E.renderer.info.render; return [r.calls, r.triangles]; });
        await p.screenshot({ path: `${out}/${n}-${name}.jpg`, type: 'jpeg', quality: 88, timeout: 200e3 });
        console.log(n, name, `${((Date.now() - t) / 1000).toFixed(0)} s, ${s[0]} calls, ${(s[1] / 1e6).toFixed(2)} M`);
      } catch (e) { console.log('ERROR', n, name, e.message.slice(0, 150)); }
      await c.close();
    }
  }
  await br.close();
})();
