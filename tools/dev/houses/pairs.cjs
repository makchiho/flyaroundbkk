// NODE_PATH=$(npm root -g) node tools/dev/houses/pairs.cjs OUT BEFORE_URL AFTER_URL [--phone] [name ...]: the same still pictures of streets and towns from two builds,
// by day and by night, and how many dots differ: OUT/NAME-before.png, -after.png and, where more than a few do, -diff.png. Everything that moves stands still at the same moment
const { chromium, devices } = require('playwright'),
  fs = require('node:fs'),
  a = process.argv.slice(2),
  phone = a.includes('--phone'),
  [out, before, after, ...only] = a.filter((x) => x !== '--phone');
// lon, lat, metres away, turn, tilt, hour
const V = {
  oldtown: [100.5012, 13.756, 30, 20, 4, 10],
  oldtownair: [100.5012, 13.756, 500, 60, 25, 16.8],
  yaowarat: [100.5095, 13.7405, 45, -115, 3, 10],
  yaowaratnight: [100.5095, 13.7405, 90, 60, 12, 20.5],
  silomair: [100.5323, 13.7287, 1500, -125, 14, 17],
  chiangmai: [98.9867, 18.7883, 40, 120, 4, 9],
  chiangmainight: [98.9867, 18.7883, 60, 200, 6, 19.5],
  chiangmaiair: [98.9867, 18.7883, 700, 30, 20, 16.5],
  hatyai: [100.4705, 7.005, 45, 100, 5, 15],
  hatyaiair: [100.4705, 7.005, 1500, 200, 16, 8],
  isan: [103.237, 17.407, 35, 0, 5, 8],
  isanair: [103.237, 17.407, 900, 150, 20, 17],
  soi: [-6693, 343, 24, 175, 10, 10], // a shed stood on this lane of Bangkok (js/aside.js)
  fork: [11591, -23736, 26, 20, 12, 10], // and one where two lanes meet
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const one = async (n, tag, url) => {
    const v = V[n],
      c = await b.newContext(
        phone
          ? { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 2 }
          : { viewport: { width: 1200, height: 675 } },
      ),
      p = await c.newPage(),
      f = `${out}/${n}${phone ? '-phone' : ''}-${tag}.png`;
    p.setDefaultTimeout(400e3);
    p.on('pageerror', (e) => console.log('ERROR', n, tag, e.message.slice(0, 200)));
    await p.addInitScript(() => {
      let s = 7;
      Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    });
    await p.goto(`${url}?still&hq&n=2&at=${v.slice(0, 5)}&h=${v[5]}`);
    await p.waitForFunction(() => document.title === 'ready', null, { polling: 500 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' });
    const s = await p.evaluate(() => [window.B.E.stat.tris, window.B.E.stat.calls]);
    await p.screenshot({ path: f, timeout: 300e3 });
    await c.close();
    return [f, s];
  };
  const names = Object.keys(V).filter((n) => !only.length || only.includes(n));
  let k = 0;
  await Promise.all(
    [0].map(async () => {
      while (k < names.length) {
        const n = names[k++];
        try {
          const [[f, s], [g, t]] = [await one(n, 'before', before), await one(n, 'after', after)];
          const r = require('node:child_process').execFileSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
a, b = (np.asarray(Image.open(f).convert('RGB')).astype(int) for f in sys.argv[1:3])
d = np.abs(a - b).max(2)
print(f'{(d > 2).mean() * 100:.3f} % of the dots differ by more than 2 of 255, {(d > 24).mean() * 100:.3f} % by more than 24')
if (d > 24).mean() > 2e-4: Image.fromarray(np.clip(d * 4, 0, 255).astype('uint8')).save(sys.argv[1].replace('-before', '-diff'))
`, f, g]).toString().trim(); // prettier-ignore
          console.log(
            `${n}${phone ? ' phone' : ''}: ${(s[0] / 1e3).toFixed(0)}k/${s[1]} -> ${(t[0] / 1e3).toFixed(0)}k/${t[1]}; ${r}`,
          );
        } catch (e) {
          console.log('ERROR', n, e.message.slice(0, 200));
        }
      }
    }),
  );
  await b.close();
})();
