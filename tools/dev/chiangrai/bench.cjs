// A page that stays open, so that a picture costs seconds and not a minute and a half of starting up.
//   node bench.cjs serve <checkout> "js/th/view.html?place=NAME" [--w 1200 --h 675 --port 8811]   in the background; prints READY
//   node bench.cjs do out.jpg [--port 8811] "js" "js" ...    runs each piece in the page, a picture after it, two to a row; what it returns is printed
//   node bench.cjs js [--port 8811] "js"                     only the value, no picture           node bench.cjs stop [--port 8811]
const http = require('http'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const [, , cmd, ...a] = process.argv, o = { w: 1200, h: 675, port: 8811, n: 2 }, V = [];
while (a.length) { const k = a.shift(); if (/^--(w|h|port|n)$/.test(k)) o[k.slice(2)] = +a.shift(); else V.push(k); }
const ask = (q) => new Promise((ok, no) => {
  const r = http.request({ host: '127.0.0.1', port: o.port, method: 'POST' }, (s) => { let t = ''; s.on('data', (d) => (t += d)); s.on('end', () => ok(JSON.parse(t))); });
  r.on('error', no); r.end(JSON.stringify(q));
});
(async () => {
  if (cmd === 'serve') {
    const { chromium } = require('playwright'), log = [];
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
    p.setDefaultTimeout(280000);
    p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
    p.on('console', (m) => { if (log.length < 30 && !/GPU stall/.test(m.text())) log.push(m.type() + ' ' + m.text().slice(0, 900)); });
    await p.goto(`http://localhost:8800/${V[0]}/${V[1]}`);
    await p.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
    let line = Promise.resolve();
    http.createServer((q, s) => { let t = ''; q.on('data', (d) => (t += d)); q.on('end', () => { line = line.then(async () => {
      const { js, shot, stop } = JSON.parse(t), t0 = Date.now(), r = {};
      try {
        if (js) r.value = await p.evaluate(async (j) => JSON.stringify(await (0, eval)(`(async()=>{${/\breturn\b/.test(j) ? j : 'return ' + j}})()`)), js) // waited for: a view is ready when eye() says so;
        if (shot) await p.screenshot({ path: shot });
      } catch (e) { r.error = e.message.slice(0, 600); }
      r.log = log.splice(0); r.s = (Date.now() - t0) / 1000;
      s.end(JSON.stringify(r));
      if (stop) { await b.close(); process.exit(0); }
    }); }); }).listen(o.port, '127.0.0.1', () => console.log('READY', log.splice(0).join('\n')));
    return;
  }
  if (cmd === 'stop') return void (await ask({ stop: 1 }));
  const out = cmd === 'do' ? path.resolve(V.shift()) : null, F = [];
  for (const [i, js] of V.entries()) {
    const shot = out && out + `.v${i}.png`, r = await ask({ js, shot });
    if (shot && fs.existsSync(shot)) F.push(shot);
    console.log(`${r.s.toFixed(1)}s`, r.error ? 'ERROR ' + r.error : (r.value ?? ''), r.log.length ? '\n' + r.log.join('\n') : '');
  }
  if (F.length) execFileSync('python3', ['-c', `
import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1],quality=92);[os.remove(f) for f in F]`, out, String(o.n), ...F]);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
