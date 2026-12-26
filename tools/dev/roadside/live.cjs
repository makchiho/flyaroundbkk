// The whole page kept open, so that a picture from the eye of somebody who stands in the street takes seconds instead of minutes.
//   node tools/dev/roadside/live.cjs serve [CHECKOUT roadside] [--w 960 --h 540 --full --win (as Windows sees it) --port 8831] &      opens it, answers until stopped
//   node tools/dev/roadside/live.cjs shot out.jpg [--n 2 (across)] [--port 8831] "E,N,up,turn,tilt,field @hour #js" ...
//   "&KIND n,dist,side,up,tilt,field @hour" instead of a place: the front of the n-th nearest thing of that kind, side: degrees round it
//   node tools/dev/roadside/live.cjs js "return ..."        reload        rain|storm|haze|clear       stop
// E, N: country metres or longitude, latitude of the EYE; up: above the ground; turn: 0 looks north, clockwise; tilt: degrees down;
// a seventh number is the distance that is sharp (14; for a thing by its kind how far off it is).
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const S = process.env.THAI || path.join(os.homedir(), 'thai'), a = process.argv.slice(2), o = { w: 960, h: 540, port: 8831, n: 2 }, rest = [];
while (a.length) { const k = a.shift(); if (k === '--full' || k === '--win') o[k.slice(2)] = 1; else if (/^--(w|h|port|n)$/.test(k)) o[k.slice(2)] = +a.shift(); else rest.push(k); }
const what = rest.shift();
if (what !== 'serve') {
  const r = http.request({ port: o.port, method: 'POST' }, (q) => { let s = ''; q.on('data', (d) => (s += d)); q.on('end', () => console.log(s)); });
  r.on('error', (e) => console.log('no page is open:', e.message));
  r.end(JSON.stringify({ what, rest: what === 'shot' ? [path.resolve(rest[0]), ...rest.slice(1)] : rest, n: o.n }));
} else serve(rest[0] || 'roadside');
async function serve(co) {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
  p.setDefaultTimeout(240000);
  await (await p.context().newCDPSession(p)).send('Network.setCacheDisabled', { cacheDisabled: true }); // files change while it is open
  let said = [], weather = '', at = '98.9893,18.7990,32,60,6,1.5', up = null;
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|no pixels/.test(m.text()) && said.push(m.text().replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1').slice(0, 400)));
  const open = async () => {
    await p.goto(`http://localhost:8800/${co}/index.html?still&n=1${o.full ? '' : '&lite'}${o.win ? '&win=1' : ''}${weather ? '&w=' + weather : ''}&at=${at}`);
    await p.waitForFunction(() => document.title === 'ready');
    await p.evaluate(inside);
  };
  up = open().catch((e) => said.push('FAIL ' + e.message));
  const tell = () => { const s = said.join('\n'); said = []; return s && '\n' + s; };
  let line = Promise.resolve();
  http.createServer((q, r) => {
    let s = '';
    q.on('data', (d) => (s += d));
    q.on('end', () => { line = line.then(() => run(JSON.parse(s))).catch((e) => 'FAIL ' + e.message.slice(0, 600)).then((t) => r.end(t + tell())); });
  }).listen(o.port, '127.0.0.1');
  async function run({ what, rest, n }) {
    const t = Date.now(), sec = () => ((Date.now() - t) / 1000).toFixed(0) + 's';
    if (what === 'stop') { setTimeout(() => process.exit(0), 200); return 'closed'; }
    await up;
    if (/^(reload|rain|storm|haze|clear)$/.test(what)) { if (what !== 'reload') weather = what === 'clear' ? '' : what; await (up = open()); return 'open again ' + sec(); }
    if (what === 'js') return JSON.stringify(await p.evaluate(`(async()=>{${rest[0]}})()`));
    const out = rest.shift(), F = [], told = [];
    for (const v of rest) {
      const m = v.match(/^\s*([^@#]+?)\s*(?:@([\d.]+))?\s*(?:#([\s\S]*))?$/), k = m[1].match(/^&(\w+)\s*(.*)$/);
      const c = k ? await p.evaluate(([n, a]) => window.front_(n, a), [k[1], k[2].split(',').map(Number)]) : m[1].split(',').map(Number);
      if (!c) { told.push('nothing of the kind: ' + m[1]); continue; }
      told.push(JSON.stringify(await p.evaluate(({ c, h, js }) => window.goto_(c, h, js), { c, h: +m[2] || 0, js: m[3] || '' })));
      const f = path.join(os.tmpdir(), `live-${o.port}-${F.length}.png`);
      await p.screenshot({ path: f });
      F.push(f);
    }
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
k=int(sys.argv[2]);I=[Image.open(f).convert('RGB') for f in sys.argv[3:]];w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1],quality=90)`, out, String(n), ...F]);
    return told.join('\n') + `\n${out} ${sec()}`;
  }
}
// runs in the page
async function inside() {
  const u = (f) => new URL(f, document.baseURI).href, { B } = window, hooks = await import(u('js/hooks.js'));
  let pile, road, frame, land, signs, clock;
  try { pile = await import(u('js/th/roadside/pile.js')); road = await import(u('js/th/roadside/index.js')); frame = await import(u('js/land/frame.js')); land = (await import(u('js/land/index.js'))).land; signs = await import(u('js/th/roadside/signs.js')); clock = (await import(u('js/play/online/clock.js'))).clock; } catch { /* main has none of these */ }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Object.assign(window, { pile, road, hooks, frame, land });
  window.front_ = (name, [n = 0, dist = 5, side = 25, up = 1.6, tilt = 4, fov = 55, sharp = dist]) => {
    const e = B.E.camera.position, l = pile.places(name).sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.z) - Math.hypot(b[0] - e.x, b[1] - e.z))[n || 0];
    if (!l) return null;
    const a = l[2] + (side * Math.PI) / 180, x = l[0] + Math.sin(a) * dist, z = l[1] + Math.cos(a) * dist, [E, N] = frame.toCountry(x, z);
    return [E, N, up, (Math.atan2(l[0] - x, -(l[1] - z)) * 180) / Math.PI, tilt, fov, sharp];
  };
  window.goto_ = async ([e, n, up = 1.6, turn = 0, tilt = 2, fov = 60, sharp = 14], hour, js) => {
    const { E, C, Tr } = B, R = Math.PI / 180, t0 = performance.now(), deg = e > 97 && e < 106 && n > 5 && n < 21;
    const place = () => (deg ? B.ll(e, n) : frame ? ((q) => [q.x ?? q[0], q.z ?? q[1]])(frame.toScene(e, n)) : [e, -n]);
    let [x, z] = place();
    const see = () => {
      [x, z] = place();
      const y = (land ? land.at(x, z) : 0) + up, c = Math.cos(tilt * R), d = sharp;
      E.camera.fov = fov;
      E.camera.position.set(x, y, z);
      C.t.set(x + Math.sin(turn * R) * c * d, y - Math.sin(tilt * R) * d, z - Math.cos(turn * R) * c * d);
      C.d = d;
      E.camera.lookAt(C.t);
      E.camera.updateProjectionMatrix();
      E.camera.updateMatrixWorld();
    };
    C.pilot = see;
    C.set({ x, z, y: up, d: 14, yaw: 0, pit: 0.1 });
    if (hour) { E.setHour(hour); if (clock) { const c = clock.now(); clock.set(c + (((hour - clock.hour() + 36) % 24) - 12) * 3600e3, 1, 'picture'); } } // what is open goes by the clock
    let q = 0;
    for (let i = 0; i < 900 && q < 10; i++) {
      E.recentre?.();
      see();
      E.stream(E.camera.position, C.t);
      for (const m of i % 4 ? [] : Object.values(B.mods)) try { m?.update?.(0, E.camera.position); } catch {}
      hooks.runJobs?.(12);
      road?.update(E.camera.position);
      await wait(15);
      q = i > 8 && !E.stat.want && E.idle() && !(hooks.atWork ? hooks.atWork() : hooks.jobs?.length) && (!road || (road.idle() && pile.settled() && !signs.waiting(E.camera.position))) ? q + 1 : 0;
    }
    if (js) await (0, eval)(`(async()=>{${js}})()`);
    for (let k = 0; k < 3; k++) Tr.update(0.4, E.camera.position);
    const m = performance.now();
    for (let k = 0; k < (window.FRAMES || 5); k++) { window.tickStill ? window.tickStill(k ? 0 : 0.016) : E.frame(k ? 0 : 0.016, C.t, C.d); await wait(0); }
    const s = E.stat;
    return { calls: s.calls, tris: s.tris, ...(pile ? { mine: pile.stats.tris, shade: pile.stats.shade, copies: pile.stats.copies, fill: +pile.stats.ms.toFixed(1), cells: road.stats.cells } : {}), load: Math.round(m - t0), draw: Math.round(performance.now() - m) };
  };
}
