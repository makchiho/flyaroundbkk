// A viewer page that stays open, so that a round of looking costs seconds instead of a minute:
//   node tools/dev/kit/bench.mjs open CHECKOUT 'js/th/view.html?place=stuff' [port 8811]   (in the background; ends with `shut`)
//   node tools/dev/kit/bench.mjs shot /abs/out.png [--w 480 --h 320 --n 4 --port 8811] "js" "js" ...   a picture after each piece of js, on one sheet
//   node tools/dev/kit/bench.mjs shut
// `await reshade()` in the page takes the shader, the table of materials and the reliefs afresh from the disk.
// Call it again after `show(NAME)`: a new place starts with the shader the page was opened with.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const a = process.argv.slice(2),
  what = a.shift();
if (what === 'open') {
  const [co, page, port = 8811] = a,
    { chromium } = createRequire(import.meta.url)('playwright'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({ viewport: { width: 480, height: 320 } });
  let log = [];
  p.setDefaultTimeout(180000);
  p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
  p.on(
    'console',
    (m) =>
      /GPU stall|useProgram|GL Driver/.test(m.text()) ||
      log.includes(m.text().slice(0, 1500)) ||
      log.push(m.text().slice(0, 1500)),
  );
  await p.goto(`http://localhost:8800/${co}/${page}`);
  await p.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        line = line.then(async () => {
          const { w, h, js, shut } = JSON.parse(s),
            F = [];
          if (shut) return (r.end('{}'), await b.close(), process.exit());
          try {
            const v = p.viewportSize();
            if (v.width !== w || v.height !== h) {
              await p.setViewportSize({ width: w, height: h });
              await p.evaluate(() => E.resize(innerWidth, innerHeight));
            }
            for (const j of js) {
              const o = await p.evaluate((j) => (0, eval)(`(async()=>{${j}\n})()`), j);
              if (o !== undefined) log.push(JSON.stringify(o));
              if (log.some((l) => /Shader Error/.test(l))) throw new Error('the shader is broken');
              F.push((await p.screenshot()).toString('base64'));
            }
          } catch (e) {
            log.push('FAIL ' + e.message.slice(0, 900));
          }
          r.end(JSON.stringify({ log, F }));
          log = [];
        });
      });
    })
    .listen(port, '127.0.0.1', () => console.log('open', log.join('\n')));
} else {
  const o = { w: 480, h: 320, n: 4, port: 8811 },
    js = [],
    out = what === 'shot' && a.shift();
  while (a.length) {
    const k = a.shift();
    if (/^--(w|h|n|port)$/.test(k)) o[k.slice(2)] = +a.shift();
    else js.push(k);
  }
  const t = Date.now(),
    r = await (await fetch(`http://127.0.0.1:${o.port}`, { method: 'POST', body: JSON.stringify(what === 'shut' ? { shut: 1 } : { ...o, js }) })).json(); // prettier-ignore
  if (r.log?.length) console.log(r.log.join('\n'));
  if (r.F?.length) {
    execFileSync('python3', ['-c', `
import sys,json,base64,io
from PIL import Image
o=json.load(sys.stdin);I=[Image.open(io.BytesIO(base64.b64decode(f))).convert('RGB') for f in o['F']];w,h=I[0].size;k=min(o['n'],len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1])`, out], { input: JSON.stringify({ F: r.F, n: o.n }) }); // prettier-ignore
    console.log(out, ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
}
