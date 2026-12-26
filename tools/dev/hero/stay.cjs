// A browser that stays open, so that the next picture takes seconds: node tools/dev/hero/stay.cjs [port 8811] &   (once, in the background)
// then:  tools/dev/hero/s.sh OUT "js" "js" ...   W=480 H=600 N=4 by environment; R=1 loads the page again first (after a change of code).
const { chromium } = require('playwright'),
  http = require('http'),
  { execFileSync } = require('child_process'),
  S = (process.env.THAI ?? process.env.HOME + '/thai') + '/shots/';
const port = +(process.argv[2] ?? 8811);
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  let p = null,
    log = [];
  const open = async (w, h, page) => {
    await p?.close();
    p = await b.newPage({ viewport: { width: w, height: h } });
    p.setDefaultTimeout(100000);
    p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 700)));
    p.on(
      'console',
      (m) =>
        /GPU stall|willReadFrequently/.test(m.text()) || log.length > 60 || log.push(m.type() + ' ' + m.text().slice(0, 900)),
    );
    await p.goto('http://localhost:8800/hero/' + page);
    await p.waitForFunction(() => document.title === 'ready');
  };
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        line = line.then(async () => {
          const t = Date.now(),
            { out, js, w = 480, h = 600, n = 4, again, page = 'js/play/hero/test.html' } = JSON.parse(s),
            F = [];
          log = [];
          try {
            if (!p || again) await open(w, h, page);
            log.push('open ' + (Date.now() - t));
            for (const [i, c] of js.entries()) {
              await p.setViewportSize({ width: w, height: h });
              const t1 = Date.now(),
                v = await p.evaluate(
                  async (c) => (
                    (window.E ??= window.B.E).resize(innerWidth, innerHeight),
                    await (0, eval)(`(async()=>{${c}})()`)
                  ),
                  c,
                );
              if (v !== undefined) log.push(JSON.stringify(v));
              const f = `${S}${out}.v${i}.png`;
              await p.screenshot({ path: f });
              F.push(f);
              log.push(`shot ${i} ${Date.now() - t1}`);
            }
          } catch (e) {
            log.push('FAIL ' + e.message.slice(0, 900));
          }
          if (F.length)
            execFileSync('python3', [
              '-c',
              `
import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
              `${S}${out}.png`,
              String(n),
              ...F,
            ]);
          r.end(log.join('\n') + `\n${((Date.now() - t) / 1000).toFixed(1)}s\n`);
        });
      });
    })
    .listen(port, '127.0.0.1');
})();
