// What a house looks like before and after it changes: node tools/dev/houses/change.cjs OUT.png [--phone] lon,lat,metres,turn,tilt,hour ...   (the unpacked page, URL=...)
// One row for every place: painted (js/shade/low.js), built plainly, built in full; the camera stands still. The numbers: how many dots differ by more than 24 of 255
const { chromium, devices } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  a = process.argv.slice(2),
  phone = a.includes('--phone'),
  [out, ...views] = a.filter((x) => x !== '--phone'),
  url = process.env.URL || 'http://localhost:8800/houses/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    files = [];
  for (const v of views) {
    const [lon, lat, far, turn, tilt, hour] = v.split(',').map(Number),
      c = await b.newContext(phone ? { ...devices['iPhone 14 landscape'], defaultBrowserType: undefined } : { viewport: { width: 1000, height: 560 } }), // prettier-ignore
      p = await c.newPage();
    p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
    p.setDefaultTimeout(400e3);
    await p.goto(`${url}?still&hq&n=2&at=${[lon, lat, far, turn, tilt]}&h=${hour}`);
    await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
    for (const [r, f] of [
      [0, 0],
      [150, 0],
      [150, 150],
    ]) {
      await p.evaluate(
        async ([r, f]) => {
          const m = await import(new URL('js/th/houses/near.js', document.baseURI).href),
            E = window.B.E;
          m.range(r, f);
          await m.settle(E.camera.position);
          for (let i = 0; i < 4; i++) window.tickStill(i ? 0 : 0.001);
        },
        [r, f],
      );
      const n = `${out.replace(/\.png$/, '')}-${files.length}.png`;
      await p.screenshot({ path: n, timeout: 300e3 });
      files.push(n);
    }
    await c.close();
  }
  await b.close();
  const said = execFileSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
out, *f = sys.argv[1:]
I = [Image.open(x).convert('RGB') for x in f]
w, h = I[0].size
s = Image.new('RGB', (w * 3, h * (len(I) // 3)))
for i, m in enumerate(I): s.paste(m, (w * (i % 3), h * (i // 3)))
s.save(out)
d = lambda a, b: round(100 * float((np.abs(np.asarray(a, int) - np.asarray(b, int)).max(2) > 24).mean()), 1)
for i in range(0, len(I), 3): print(i // 3, 'painted to plain', d(I[i], I[i + 1]), '%, plain to full', d(I[i + 1], I[i + 2]), '%')
`, out, ...files]); // prettier-ignore
  console.log(String(said));
})();
