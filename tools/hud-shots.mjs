// Pictures of the interface over still pictures:  node tools/hud-shots.mjs OUT.png "name|WxH[@scale]|query|js to run|wait ms" ...
// --base http://localhost:8000/ is where the page is served; --lock FILE.js: a module whose slot(name) and free() keep the machine's queue
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/x.js' : import.meta.url),
  { chromium } = require('playwright'),
  a = process.argv.slice(2),
  opt = (k, d) => {
    const i = a.indexOf('--' + k);
    return i < 0 ? d : a.splice(i, 2)[1];
  },
  base = opt('base', 'http://localhost:8800/hud/'),
  lock = opt('lock'),
  fonts = opt('fonts', ''),
  out = path.resolve(a.shift()),
  L = lock && require(path.resolve(lock));
if (L) (process.on('exit', L.free), await L.slot('hud', true));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [i, s] of a.entries()) {
  const [name, size, query = '', js = '', wait = '1500'] = s.split('|'),
    [wh, scale = '1'] = size.split('@'),
    [w, h] = wh.split('x').map(Number),
    touch = /touch/.test(query),
    x = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +scale, hasTouch: touch, isMobile: touch }),
    p = await x.newPage();
  p.on('pageerror', (e) => console.log(name, 'ERROR', e.message, (e.stack || '').split('\n')[1]));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.text().slice(0, 300)));
  await p.goto(`${base}tools/hud-test.html?${query}${fonts && '&fonts=' + fonts}`);
  await p.waitForFunction(() => window.T);
  if (js) await p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), js).catch((e) => console.log(name, 'JS', e.message));
  await p.waitForTimeout(+wait);
  await p.evaluate(() => document.fonts.ready);
  // the squares of the map, however busy the machine is
  const t0 = Date.now();
  await p.waitForFunction(() => !T.awaited() && (T.calm = (T.calm || 0) + 1) > 4, null, { timeout: 40000, polling: 150 }).catch(() => console.log(name, 'the map is not whole')); // prettier-ignore
  const late = Date.now() - t0;
  const f = out.replace(/\.png$/, `-${name || i}.png`);
  await p.screenshot({ path: f });
  console.log(f, await p.evaluate(() => `${T.ms.toFixed(2)} ms a frame`), `map whole ${late} ms later`);
  await x.close();
}
await b.close();
L?.free();
process.exit(0);
