// The same people drawn by two versions of js/th/folk/close.js, dot against dot: node tools/dev/heads/pair.cjs OUT CHECKOUT CHECKOUT
// Eight people come, go, come again (so that kept bodies and single rows of the table are what one sees), then walk on the spot for a while.
// Three pictures of each version: moving (what the last picture is asked for shows only there), standing still, and close by. By day and by night.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process');
const [, , out, ...cos] = process.argv;
(async () => {
  require('node:fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const co of cos) {
    const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
    p.setDefaultTimeout(600e3);
    p.on('pageerror', (e) => console.log('ERROR', co, e.message.slice(0, 200)));
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(co, m.text().slice(0, 200)));
    await p.addInitScript(() => {
      let s = 7;
      Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    });
    await p.goto(`http://localhost:8800/${co}/js/th/folk/test.html`);
    await p.waitForFunction(() => document.title === 'ready');
    for (const hour of [15, 20]) {
      await p.evaluate(async (hour) => {
        const { clock } = await import(new URL('js/play/online/clock.js', document.baseURI).href),
          { S, E } = window,
          T = new S.THREE.Vector3(0, 1, 0);
        E.setHour(hour);
        const who = ['walker', 'office', 'market', 'monk', 'student', 'walker', 'office', 'market'].map((role, i) => ({
            role,
            seed: 0.11 * i + 0.05,
          })),
          run = async (n, draw) => {
            for (let i = 0; i < n; i++) (S.step(1 / 30), (now += 1 / 30), draw && E.frame(1 / 30, T, 6));
          };
        let now = 1000;
        clock.time = () => now;
        S.look(0, 1, 0, 6);
        await S.cast(who); // now all bodies are made
        now = 2000;
        S.P.forEach((q) => q.remove());
        S.P = [];
        await run(40, true);
        const { toCountry } = await import(new URL('js/land/frame.js', document.baseURI).href);
        S.P = who.map((a, i) => {
          const [e, n] = toCountry((i - 3.5) * 0.95, 0);
          return S.folk.put({ id: 'again ' + i, yaw: Math.PI, y: 0, ...a, E: e, N: n });
        });
        await run(60, true);
      }, hour);
      for (const how of ['moving', 'still', 'near']) {
        await p.evaluate((how) => {
          const { S } = window;
          if (how === 'near') S.look(-0.5, 1.45, 0, 2.2, 80, 4);
          if (how !== 'moving') S.draw(8);
        }, how);
        await p.screenshot({ path: `${out}/${co}-${hour}-${how}.png` });
      }
      console.log(co, hour, JSON.stringify(await p.evaluate(() => window.S.folk.stats())));
    }
    await p.close();
  }
  await b.close();
  console.log(execFileSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
o, a, b = sys.argv[1:]
for h in (15, 20):
    for k in ('moving', 'still', 'near'):
        A, B = (np.asarray(Image.open(f'{o}/{c}-{h}-{k}.png').convert('RGB')).astype(int) for c in (a, b))
        d = abs(A - B).max(2)
        print(h, k, 'differ:', int((d > 0).sum()), 'by more than 8:', int((d > 8).sum()), 'most:', int(d.max()))
`, out, ...cos]).toString()); // prettier-ignore
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
