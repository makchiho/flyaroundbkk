// Keeps the viewer of places open, so that a picture takes seconds instead of minutes:
//   node tools/dev/chiangmai/live.mjs PORT "place=doi-suthep&land=1" [w h]     in the background; one such page needs 1 to 3 GB
//   tools/dev/chiangmai/shot.sh PORT /abs/out.png "js" "js" ...                a picture after each piece of js, two to a row
// In the page, besides what js/th/view.js offers: await bring()   fetches the land round the eye;   await again('doi-suthep')   sets the
// place up once more from the files as they are now (index.js and what it imports; for place.js, kit/mesh.js or shaders restart it);
// await size(1600, 900). The checkout is served as /V@NUMBER/ as well, so that the browser takes changed modules for new ones.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/')('playwright');
const [port, query, w = 800, h = 450] = process.argv.slice(2),
  root = path.resolve(import.meta.dirname, '../../..'),
  TYPE = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', wasm: 'application/wasm' }; // prettier-ignore
let page, version = 0, line = Promise.resolve(); // prettier-ignore
const log = [];
async function shots(out, list) {
  const t = Date.now(), files = [], told = []; // prettier-ignore
  log.length = 0;
  for (const [i, js] of list.entries()) {
    const s = Date.now(),
      wide = js.match(/\bsize\((\d+), *(\d+)\)/);
    if (wide) await page.setViewportSize({ width: +wide[1], height: +wide[2] });
    const v = await page.evaluate(
      async (js) => {
        const r = await (0, eval)(`(async()=>{${js}})()`);
        return r === undefined ? '' : JSON.stringify(r);
      },
      js.replaceAll('again(', `again(${++version},`),
    );
    if (!/^\s*return/.test(js)) {
      const f = `${out}.${i}.png`;
      await page.screenshot({ path: f });
      files.push(f);
    }
    told.push(`${i}: ${((Date.now() - s) / 1000).toFixed(1)} s ${v}`);
  }
  if (files.length)
    execFileSync('python3', ['-c', 'import sys,os\nfrom PIL import Image\nF=sys.argv[2:];I=[Image.open(f).convert("RGB") for f in F];w,h=I[0].size;k=min(2,len(I));c=Image.new("RGB",(w*k,h*((len(I)+k-1)//k)))\nfor i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))\nc.save(sys.argv[1]);[os.remove(f) for f in F]', out, ...files]); // prettier-ignore
  return [...told, ...new Set(log), `${((Date.now() - t) / 1000).toFixed(1)} s in all`].join('\n') + '\n';
}
http
  .createServer((q, a) => {
    if (q.method === 'POST') {
      let b = '';
      q.on('data', (d) => (b += d)).on('end', () => {
        const { out, list } = JSON.parse(b);
        line = line.then(() => shots(out, list)).then((t) => a.end(t), (e) => a.end('FAIL ' + e.message.slice(0, 600) + '\n' + log.join('\n') + '\n')); // prettier-ignore
      });
      return;
    }
    const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/V(@\d+)?\//, '/'));
    if (!f.startsWith(root + '/')) return a.writeHead(403).end();
    fs.readFile(f, (e, d) => {
      if (e) return a.writeHead(404).end();
      a.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d); // prettier-ignore
    });
  })
  .listen(+port, '127.0.0.1');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
page = await browser.newPage({ viewport: { width: +w, height: +h } });
process.on('SIGTERM', () => browser.close().finally(() => process.exit()));
page.setDefaultTimeout(6e5);
page.on('pageerror', (e) => log.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
page.on('console', (m) => /GPU stall|GL Driver/.test(m.text()) || (log.length < 30 && log.push(m.type() + ' ' + m.text().slice(0, 500)))); // prettier-ignore
const opened = Date.now();
line = (async () => {
  await page.goto(`http://127.0.0.1:${port}/V/js/th/view.html?${query}`);
  await page.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
  await page.evaluate(async () => {
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)),
      flat = !/land=1/.test(location.search);
    E.Q.load = 1500; // metres of map round the eye: the whole of it takes minutes. E.Q.load = 6000 for a last picture
    window.bring = async (seconds = 40) => {
      if (flat) return;
      const t = performance.now(), focus = new THREE.Vector3(P.at[0], P.y0, P.at[1]); // prettier-ignore
      for (let still = 0; still < 3 && performance.now() - t < seconds * 1000;) {
        E.stream(E.camera.position, focus);
        await wait(10);
        still = E.idle() ? still + 1 : 0;
      }
      P.moved();
    };
    window.again = (v, name) => show(name, `/V@${v}/js/th`);
    const { queue } = await import('/V/js/hooks.js');
    Object.assign(window, { queue, patience: 12000 });
    window.size = (w, h) => E.resize(w, h); // shots() makes the window as large
    // sets the clock of all players, by which people walk: seconds from now. Then a few await tick(0.25), so that those near by are there in full
    window.later = async (sec) => {
      const { clock } = await import('/V/js/play/online/clock.js'), t = (await import('/V/js/traffic/sim.js')).clock + sec; // prettier-ignore
      clock.time = () => t;
      for (const f of clock.onJump) f();
    };
    window.plain = () => (document.querySelector('#n').style.display = 'none'); // no title, for a postcard
  });
  log.unshift('open after ' + ((Date.now() - opened) / 1000).toFixed(0) + ' s');
  console.log(log.join('\n'));
})().catch((e) => console.log('FAIL', e.message, log.join('\n')));
