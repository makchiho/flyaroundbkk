// node page.js <checkout> <out.png> <path of the page> [--w 640] [--h 400] [--n 3 (pictures across)] [--max 120 (seconds)] "js" "js" ...
// Pictures of a small test page of your own, e.g. js/land/test.html: opens http://localhost:8800/<checkout>/<path>, waits until
// document.title is 'ready', then runs each piece of js (await allowed) and takes a picture after it; all are stacked in out.png.
// It waits in its own line (one light page at a time), so keep the page light: no whole city, done in about a minute.
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), { slot, free } = require('./queue.js');
const a = process.argv.slice(2), [co, out, page] = a.splice(0, 3), o = { w: 640, h: 400, n: 3, max: 120 }, V = [];
while (a.length) { const k = a.shift(); if (/^--(w|h|n|max)$/.test(k)) o[k.slice(2)] = +a.shift(); else V.push(k); }
(async () => {
  await slot(co, true);
  const t = Date.now(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const stop = setTimeout(() => { console.log('STOPPED after', o.max, 's'); free(); b.close().finally(() => process.exit(1)); }, o.max * 1000);
  const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
  let n = 0;
  p.setDefaultTimeout(o.max * 1000);
  p.on('pageerror', (e) => console.log('PAGEERROR', (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && n++ < 10 && !/GPU stall/.test(m.text())) console.log('CONSOLE', m.text().slice(0, 500)); else if (m.type() === 'log' && n++ < 40) console.log(m.text().slice(0, 300)); });
  await p.goto(`http://localhost:8800/${co}/${page}`);
  await p.waitForFunction(() => document.title === 'ready');
  const F = [];
  for (let i = 0; i < Math.max(1, V.length); i++) {
    if (V[i]) await p.evaluate(async (js) => { await (0, eval)(`(async()=>{${js}})()`); }, V[i]);
    const f = out.replace(/\.png$/, '') + `.v${i}.png`;
    await p.screenshot({ path: f });
    F.push(f);
  }
  clearTimeout(stop); await b.close(); free();
  execFileSync('python3', ['-c', `
import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`, out, String(o.n), ...F]);
  console.log('saved', out, ((Date.now() - t) / 1000).toFixed(0) + 's');
})().catch((e) => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
