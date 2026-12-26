// Keeps one test page open, so that a picture costs seconds and not a minute.
//   node tools/dev/sukhothai/stage.mjs open "js/th/view.html?place=si-chum" [port]      in the background
//   node tools/dev/sukhothai/stage.mjs shot out.png [--w 800 --h 500 --n 2] [--port 8811] "js" "js" ...   a picture after each piece, stacked in one
//   ... "= js" prints what the piece returns and takes no picture;  "reload" loads the page again, "goto ADDRESS" another;  "close" ends it
// Several pages can be open at once, each on a port of its own; swiftshader takes the cores it finds, so two at most.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
let [cmd, what, ...rest] = process.argv.slice(2);
if (cmd === 'open') {
  const { chromium } = createRequire(import.meta.url)('playwright'),
    port = +(rest[0] || 8811);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-http-cache'] }); // prettier-ignore
  const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  let log = [];
  // else a module changed a minute ago comes out of the browser's store; the workers have only the switch above against it
  await (await p.context().newCDPSession(p)).send('Network.setCacheDisabled', { cacheDisabled: true });
  p.setDefaultTimeout(300000);
  p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => !/GPU stall/.test(m.text()) && log.length < 30 && log.push(m.type() + ' ' + m.text().slice(0, 1500)));
  const load = async () => {
    await p.goto('about:blank');
    await p.goto('http://localhost:8800/sukhothai/' + what);
    await p.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
  };
  const first = load().catch((e) => log.push('LOAD ' + e.message));
  http
    .createServer(async (q, r) => {
      let s = '';
      for await (const c of q) s += c;
      const { w, h, js } = JSON.parse(s),
        out = [];
      await first;
      try {
        if (js === 'close') return (r.end('{}'), await b.close(), process.exit(0));
        if (js === 'reload' || js.startsWith('goto ')) await load((what = js.startsWith('goto ') ? js.slice(5) : what));
        else {
          const v = p.viewportSize();
          if (w && (v.width !== w || v.height !== h)) {
            await p.setViewportSize({ width: w, height: h });
            await p.evaluate(([w, h]) => window.E?.resize(w, h), [w, h]);
          }
          const quiet = js.startsWith('=');
          const x = await p.evaluate(async (js) => await (0, eval)(`(async()=>{${js}})()`), quiet ? js.slice(1) : js);
          if (quiet) out.push(JSON.stringify(x));
          else var png = (await p.screenshot()).toString('base64');
        }
      } catch (e) {
        out.push('FAIL ' + e.message.slice(0, 600));
      }
      r.end(JSON.stringify({ png, out: [...out, ...log] }));
      log = [];
    })
    .listen(port, '127.0.0.1');
} else {
  const o = { w: 800, h: 500, n: 2, port: 8811 },
    V = [];
  while (rest.length) {
    const k = rest.shift();
    if (/^--(w|h|n|port)$/.test(k)) o[k.slice(2)] = +rest.shift();
    else V.push(k);
  }
  const F = [];
  for (const js of V) {
    const t = Date.now(),
      ask = () => fetch(`http://127.0.0.1:${o.port}`, { method: 'POST', body: JSON.stringify({ ...o, js }) }),
      // it may just be starting
      a = await (await ask().catch(() => new Promise((r) => setTimeout(r, 3000)).then(ask))).json();
    for (const l of a.out || []) console.log(l);
    if (a.png) {
      F.push(`${what}.${F.length}.png`);
      writeFileSync(F.at(-1), Buffer.from(a.png, 'base64'));
    }
    console.log(((Date.now() - t) / 1000).toFixed(1) + 's', js.slice(0, 60));
  }
  if (F.length)
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
k=int(sys.argv[2]);I=[Image.open(f).convert('RGB') for f in sys.argv[3:]];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1])`, what, String(o.n), ...F]); // prettier-ignore
  for (const f of F) rmSync(f);
}
