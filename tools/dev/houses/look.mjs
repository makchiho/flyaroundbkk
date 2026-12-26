// Quick looks at the test page: the browser and the page stay open between calls, so that only the first look waits for the programs.
//   node tools/dev/houses/look.mjs NAME [--new] [--w 800 --h 450 --n 2] "street:'row',x:20,yaw:-60,hour:10" "js:code" ...   -> $THAI/shots/houses-NAME.png
// --new loads the page again (after a change in the code). --q '?near=0' goes behind the address. --stop closes the browser.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.THAI || homedir() + '/thai',
  PORT = 9377,
  HOLD = S + '/work/houses-browser.pid',
  a = process.argv.slice(2),
  o = { w: 800, h: 450, n: 2, q: '' },
  views = [];
let name = '';
while (a.length) {
  const k = a.shift();
  if (k === '--new' || k === '--stop') o[k.slice(2)] = true;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else if (!name) name = k;
  else views.push(k);
}
const t0 = Date.now(),
  tick = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), s),
  alive = () => {
    try {
      process.kill(+readFileSync(HOLD, 'utf8'), 0);
      return true;
    } catch {
      return false;
    }
  };
if (o.stop) {
  if (alive()) process.kill(+readFileSync(HOLD, 'utf8'));
  rmSync(HOLD, { force: true });
  process.exit();
}
if (!existsSync(HOLD) || !alive()) {
  const c = spawn(chromium.executablePath(), ['--headless', '--no-sandbox', '--remote-debugging-port=' + PORT, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'], { detached: true, stdio: 'ignore' }); // prettier-ignore
  c.unref();
  writeFileSync(HOLD, String(c.pid));
}
let b;
for (let i = 0; !b && i < 60; i++)
  b = await chromium.connectOverCDP('http://127.0.0.1:' + PORT).catch(() => new Promise((r) => setTimeout(r, 250)));
const ctx = b.contexts()[0],
  p = ctx.pages()[0] || (await ctx.newPage());
let n = 0;
p.on('pageerror', (e) => console.log('PAGEERROR', (e.stack || e.message).slice(0, 500)));
p.on('console', (m) => ['error', 'warning', 'log'].includes(m.type()) && !/GPU stall/.test(m.text()) && n++ < 12 && console.log(m.type(), m.text().slice(0, 600))); // prettier-ignore
await p.setViewportSize({ width: +o.w, height: +o.h });
const url = 'http://localhost:8800/houses/js/th/houses/test.html' + o.q;
if (o.new || p.url() !== url) {
  await (await ctx.newCDPSession(p)).send('Network.setCacheDisabled', { cacheDisabled: true }); // else files changed a minute ago come from the cache
  await p.goto(url);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 200000 });
  tick('page ready');
}
await p.evaluate(([w, h]) => T.E.resize(w, h), [+o.w, +o.h]);
const files = [];
for (const [i, v] of views.entries()) {
  const r = await p.evaluate((js) => (0, eval)(`(async()=>{${js}})()`), v.startsWith('js:') ? v.slice(3) : `await view({${v}})`);
  if (r !== undefined) console.log(JSON.stringify(r));
  if (v.startsWith('js:') && !v.includes('view(')) continue;
  const f = `${S}/shots/houses-${name}.v${i}.png`;
  await p.screenshot({ path: f, timeout: 100000 });
  files.push(f);
  tick('view ' + i);
}
if (files.length)
  execFileSync('python3', ['-c', `
import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`, `${S}/shots/houses-${name}.png`, String(o.n), ...files]); // prettier-ignore
process.exit();
