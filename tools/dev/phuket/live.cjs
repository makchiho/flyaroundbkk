// a page that stays open: POST js to :8811/run?out=/abs.png&w=&h=  ; /open?url=
const { chromium } = require('playwright'), http = require('http');
let b, p, log = [];
const open = async (url, w, h) => {
  b ??= await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (p) await p.close();
  log = [];
  p = await b.newPage({ viewport: { width: w, height: h } });
  p.setDefaultTimeout(600000);
  await p.route(/~\d+\//, async (r) => { const n = r.request().url().match(/~\d+/)[0]; let f = await (await fetch(r.request().url().replace(/~\d+\//, '/'))).text(); f = f.replace(/(\n\s+id: '[\w-]+)',/, '$1' + n + "',"); r.fulfill({ body: f, contentType: 'text/javascript' }); });
  p.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => !/GPU stall|GL Driver/.test(m.text()) && log.push(m.type() + ' ' + m.text().slice(0, 700)));
  await p.goto(url, { waitUntil: 'commit' });
};
http.createServer((q, r) => {
  let s = '';
  q.on('data', (d) => (s += d)).on('end', async () => {
    const u = new URL(q.url, 'http://x'), g = (k) => u.searchParams.get(k);
    try {
      let out = '';
      if (u.pathname === '/open') await open(s, +(g('w') || 800), +(g('h') || 450));
      if (u.pathname === '/run') {
        if (g('w')) await p.setViewportSize({ width: +g('w'), height: +g('h') });
        if (s) out = await p.evaluate(async (js) => { const v = await (0, eval)(`(async()=>{${js}})()`); return v === undefined ? '' : JSON.stringify(v); }, s);
        if (g('out')) await p.screenshot({ path: g('out') });
      }
      r.end(out + '\n' + log.splice(0).slice(-25).join('\n'));
    } catch (e) { r.end('FAIL ' + e.message.slice(0, 600) + '\n' + log.splice(0).join('\n')); }
  });
}).listen(8811, '127.0.0.1');
