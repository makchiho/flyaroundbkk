// A browser that stays open, so that a round of pictures costs seconds instead of a start each time (for a machine of one's own: no queue).
//   node tools/dev/ayutthaya/stage.mjs serve &                       opens it on port 8877; one page for each place, up to three
//   node tools/dev/ayutthaya/stage.mjs PLACE OUT.png [--new] [--land] [--w 900 --h 520 --n 2 --s 1] "js" "js" ...
// --new: load the page again (after a change to the code); --land: with the real land. Every js is run, then a picture is taken; prints what
// the js returned, the time it took, draw calls and triangles. A js that begins with - takes no picture.
import http from 'node:http';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const [what, ...a] = process.argv.slice(2);
if (what === 'serve') {
  const { chromium } = createRequire('/')('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  const pages = new Map();
  let line = Promise.resolve();
  const work = async ({ place, out, fresh, land, w, h, n, js, page: path }) => {
    const said = [], key = place + (land ? '+land' : ''), t0 = Date.now(); // prettier-ignore
    let p = pages.get(key);
    if (p && fresh) (await p.close(), pages.delete(key), (p = null));
    if (!p) {
      while (pages.size > 2) { const [k, q] = pages.entries().next().value; await q.close(); pages.delete(k); } // prettier-ignore
      p = await b.newPage({ viewport: { width: w, height: h } });
      p.setDefaultTimeout(200000);
      p.said = said;
      p.on('pageerror', (e) => p.said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
      p.on('console', (m) => (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) ? p.said.push('CONSOLE ' + m.text().slice(0, 700)) : m.type() === 'log' && p.said.push(m.text().slice(0, 600)))); // prettier-ignore
      await p.goto(`http://localhost:8800/ayutthaya/${path || 'js/th/view.html'}?place=${place}${land ? '&land=1' : ''}`);
      await p.waitForFunction(() => ['ready', 'failed'].includes(document.title));
      pages.set(key, p);
      said.push(`up in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    p.said = said;
    const v = p.viewportSize();
    if (v.width !== w || v.height !== h) (await p.setViewportSize({ width: w, height: h }), await p.evaluate(([w, h]) => E.resize(w, h), [w, h])); // prettier-ignore
    const F = [];
    for (const [i, c] of js.entries()) {
      const t = Date.now(), mute = c[0] === '-'; // prettier-ignore
      const r = await p.evaluate(async (c) => { const r = await (0, eval)(`(async()=>{${c}})()`); const i = window.E?.renderer?.info.render; return [r, i && [i.calls, i.triangles]]; }, mute ? c.slice(1) : c).catch((e) => ['FAULT ' + e.message.slice(0, 500)]); // prettier-ignore
      if (!mute) (await p.screenshot({ path: `${out}.v${i}.png` }), F.push(`${out}.v${i}.png`));
      said.push(`${i}: ${((Date.now() - t) / 1000).toFixed(1)} s ${r[1] ? r[1].join(' calls, ') + ' tris (last pass)' : ''} ${r[0] === undefined ? '' : JSON.stringify(r[0])}`); // prettier-ignore
    }
    if (F.length)
      execFileSync('python3', ['-c', `
import sys,os
from PIL import Image
k=int(sys.argv[2]);F=sys.argv[3:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`, out, String(n), ...F]); // prettier-ignore
    return said.join('\n') + '\n';
  };
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d)).on('end', () => {
        line = line.then(() => work(JSON.parse(s))).then((t) => r.end(t), (e) => r.end('FAIL ' + (e.stack || e) + '\n')); // prettier-ignore
      });
    })
    .listen(8877, '127.0.0.1', () => console.log('stage open'));
} else {
  const o = { place: what, out: a.shift(), w: 900, h: 520, n: 2, js: [] };
  while (a.length) {
    const k = a.shift();
    if (k === '--new') o.fresh = true;
    else if (k === '--land') o.land = true;
    else if (/^--(w|h|n)$/.test(k)) o[k.slice(2)] = +a.shift();
    else o.js.push(k);
  }
  const r = await fetch('http://127.0.0.1:8877', { method: 'POST', body: JSON.stringify(o) });
  process.stdout.write(await r.text());
}
