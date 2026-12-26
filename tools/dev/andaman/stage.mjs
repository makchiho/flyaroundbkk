// A page that stays open between pictures, so that a new view costs seconds and only changed code costs a new start:
//   node tools/dev/andaman/stage.mjs serve [--port 8811] [--w 900 --h 560]          (in the background)
//   node tools/dev/andaman/stage.mjs shot out.png "js/th/view.html?place=ko-tapu&land=1" "js" "js" ... [--fresh] [--n 2] [--port 8811]
// The page is opened again when its address differs from the last or with --fresh (after a change of code).
import { createRequire } from 'node:module';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
const require = createRequire('/opt/node-tools/x.js'),
  a = process.argv.slice(2),
  o = { port: 8811, w: 900, h: 560, n: 2 },
  rest = [];
for (let i = 0; i < a.length; i++) {
  const k = a[i].slice(2);
  if (a[i] === '--fresh') o.fresh = true;
  else if (a[i].startsWith('--') && k in o) o[k] = +a[++i];
  else rest.push(a[i]);
}
const [what, out, page, ...js] = rest;
if (what === 'serve') {
  let pw;
  try {
    pw = require('playwright');
  } catch {
    pw = createRequire(import.meta.url)('playwright');
  }
  const b = await pw.chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => b.close().finally(() => process.exit(0)));
  let p,
    now,
    log = [];
  const open = async (page) => {
    if (p) await p.close();
    p = await b.newPage({ viewport: { width: o.w, height: o.h } });
    p.setDefaultTimeout(300000);
    p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
    p.on('console', (m) => log.length < 60 && !/GPU stall/.test(m.text()) && log.push(m.type() + ' ' + m.text().slice(0, 1500)));
    now = page;
    await p.goto('http://localhost:8800/andaman/' + page);
    await p.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
  };
  http
    .createServer(async (q, r) => {
      let s = '';
      for await (const c of q) s += c;
      const { out, page, js, n, fresh, w, h } = JSON.parse(s),
        F = [];
      log = [];
      const say = log.push.bind(log);
      log.push = (x) => (console.log(((Date.now() / 1000) % 1000).toFixed(1), x), say(x));
      try {
        let t = Date.now();
        const lap = (k) => (log.push(`${k} ${((Date.now() - t) / 1000).toFixed(1)}s`), (t = Date.now()));
        if (!p || fresh || page !== now) {
          await open(page);
          lap('open');
        }
        await p.setViewportSize({ width: w, height: h });
        for (const j of js.length ? js : ['']) {
          await p.evaluate(async (c) => {
            if (E.resize && (window.was_ ?? '') !== innerWidth + 'x' + innerHeight) E.resize(innerWidth, innerHeight);
            window.was_ = innerWidth + 'x' + innerHeight;
            await (0, eval)(`(async()=>{${c}})()`);
            if (/[?&]quick/.test(location.search)) snap(4);
          }, j);
          const f = out.replace(/\.png$/, '') + `.v${F.length}.png`;
          await p.screenshot({ path: f });
          F.push(f);
          lap('view');
        }
        execFileSync('python3', [
          '-c',
          `import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
          out,
          String(n),
          ...F,
        ]);
      } catch (e) {
        log.push('FAIL ' + e.message.slice(0, 600));
      }
      r.end(log.join('\n'));
    })
    .listen(o.port, '127.0.0.1', () => console.log('open'));
} else {
  const r = await fetch(`http://127.0.0.1:${o.port}/`, { method: 'POST', body: JSON.stringify({ ...o, out, page, js }) });
  console.log(await r.text());
}
