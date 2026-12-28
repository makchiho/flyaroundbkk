// A browser that stays open, so that a picture takes seconds and not the minutes the city needs to come up.
//   node tools/dev/transit/live.cjs serve [--port 8811] [--at lon,lat] [--page js/th/transit/test.html] [--w 960 --h 540] [--full] [--phone]    leave it running
//   node tools/dev/transit/live.cjs do [--port 8811] [out.png] "js" ["js" ...]     runs each piece (await allowed), prints what it returns; with out.png a
//                                                                      picture after each, side by side
//   node tools/dev/transit/live.cjs profile "js"                                      where the time goes while it runs (own time, by function)
//   node tools/dev/transit/live.cjs hitch "js"                                        the longest pieces of work without a pause while it runs, and
//                                                                      which functions of js/th/transit took how much of each, with what they call
//   node tools/dev/transit/live.cjs reload [--port 8811]                       after a change to the code
// In the page: B, play, walk, solid, camera, tr (transit), and T: T.clock (the second trains and boats live in; it stands still unless T.step or
// T.run moves it), await T.go(lon, lat, yaw), await T.run(seconds, 'w run'), T.hour(h), T.shoot is called for you.
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  { execFileSync } = require('child_process');
const a = process.argv.slice(2),
  what = a.shift(),
  o = { port: 8811, w: 960, h: 540, at: '100.5168,13.7385', n: 5, co: 'transit' },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (k === '--phone') o.phone = 1;
  if (k === '--full') o.full = 1;
  else if (/^--(port|w|h|at|page|n|co)$/.test(k)) o[k.slice(2)] = a.shift();
  else rest.push(k);
}
const setup = async () => {
  const m = await import(new URL('js/play/index.js', document.baseURI).href),
    index = await import(new URL('js/th/transit/index.js', document.baseURI).href),
    tr = index.transit,
    { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
    { play, walk, solid, camera } = m,
    { E, C, Tr } = B,
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    hand = { move: [0, 0], look: [0, 0] },
    T = { clock: tr.time(), hand };
  Object.assign(window, {
    index,
    play,
    walk,
    solid,
    camera,
    tr,
    T,
    land: (await import(new URL('js/land/index.js', document.baseURI).href)).land,
    frame: await import(new URL('js/land/frame.js', document.baseURI).href),
  });
  tr.time = () => T.clock;
  play.read = () => {
    const i = play.input;
    for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
    i.move = [...hand.move];
    i.look = [...hand.look];
    i.steer = hand.steer ?? hand.move[0];
    i.gas = hand.gas ?? Math.max(0, hand.move[1]);
    i.back = hand.back ?? Math.max(0, -hand.move[1]);
    i.kind = 'keys';
  };
  T.step = (dt = 1 / 30) => {
    T.clock += dt;
    updateMods(dt, E.camera.position);
    C.update(dt);
    E.stream(E.camera.position, C.t);
    Tr.update(dt, E.camera.position);
    E.camera.updateMatrixWorld();
  };
  T.settle = async (most = 400) => {
    for (let k = 0; k < most; k++) {
      updateMods(0, E.camera.position);
      E.stream(E.camera.position, C.t);
      await wait(20);
      if (k > 8 && !E.stat.want && E.idle() && index.settled()) break;
    }
  };
  T.run = async (s, words = '') => {
    Object.assign(hand, { move: [0, 0], look: [0, 0], run: false });
    for (const w of words.split(' ')) {
      if (w === 'w') hand.move[1] = 1;
      if (w === 's') hand.move[1] = -1;
      if (w === 'a') hand.move[0] = -1;
      if (w === 'd') hand.move[0] = 1;
      if (w === 'run') hand.run = true;
    }
    for (let k = 0; k < Math.max(1, s * 30); k++) {
      for (const w of ['use', 'jump', 'view', 'lights']) hand[w] = k === 0 && words.split(' ').includes(w);
      T.step();
      if (k % 10 === 9) await wait(0);
    }
    hand.move = [0, 0];
  };
  T.hour = (h) => E.setHour(h);
  // to a place in the country, on foot, or in another mode
  T.go = async (lon, lat, yaw = 0, mode = 'foot', how = {}) => {
    const [e, n] = frame.geo(lon, lat);
    return T.goto(e, n, yaw, mode, how);
  };
  T.goto = async (e, n, yaw = 0, mode = 'foot', how = {}) => {
    const [x, z] = frame.toScene(e, n);
    play.enter(mode, { x, z, yaw: (yaw * Math.PI) / 180, ...how });
    for (let k = 0; k < 60; k++) {
      await T.settle(30);
      for (let q = 0; q < 3; q++) T.step();
      if (!E.stat.want && E.idle() && (mode !== 'foot' || walk.body.time > 0)) break;
    }
    for (let k = 0; k < 20; k++) T.step();
  };
  // the camera anywhere, for looking: east, north, metres above the sea, yaw from north clockwise, pitch, all in degrees
  T.eye = (e, n, h, yaw, pit = 0, fov = 55) => {
    T.free = { e, n, h, yaw, pit, fov };
  };
  T.draw = async (n) => {
    if (T.free) {
      const f = T.free,
        R = Math.PI / 180,
        c = E.camera;
      const aim = () => {
        const [x, z] = frame.toScene(f.e, f.n);
        c.position.set(x, f.h, z);
        c.fov = f.fov;
        const d = [Math.sin(f.yaw * R) * Math.cos(f.pit * R), Math.sin(f.pit * R), -Math.cos(f.yaw * R) * Math.cos(f.pit * R)];
        c.lookAt(x + d[0] * 50, f.h + d[1] * 50, z + d[2] * 50);
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        C.t.set(x + d[0] * 50, f.h + d[1] * 50, z + d[2] * 50);
      };
      for (let k = 0; k < 200; k++) {
        aim();
        B.mods.transit.update(0, c.position);
        B.mods.weather.update(0, c.position);
        E.stream(c.position, C.t);
        await wait(20);
        if (k > 8 && !E.stat.want && E.idle() && index.settled()) break;
      }
      for (let k = 0; k < n; k++) {
        aim();
        // the first frame tells how high the ground lies here, only then the map of roofs can be drawn
        if (k) B.mods.weather.update(0, c.position);
        E.frame(k ? 0 : 0.016, C.t, 50);
        await wait(0);
      }
    } else {
      await T.settle(80);
      for (let k = 0; k < n; k++) {
        // no time at all: with a little, bodies that fade would stand still half way, as dots
        if (k < 3) updateMods(0, E.camera.position);
        E.frame(k ? 0 : 0.016, C.t, C.d);
      }
    }
    return {
      calls: E.stat.calls,
      tris: E.stat.tris,
      eye: E.camera.position.toArray().map((v) => +v.toFixed(1)),
      mode: play.mode,
      me: [play.me.x, play.me.y, play.me.z].map((v) => +v.toFixed(1)),
    };
  };
};
const post = (path, body) =>
  new Promise((good, bad) => {
    const q = http.request({ port: +o.port, method: 'POST', path }, (r) => {
      let s = '';
      r.on('data', (d) => (s += d));
      r.on('end', () => good(s));
    });
    q.on('error', bad);
    q.end(JSON.stringify(body));
  });
const hitch = async (p, js) => {
  const c = await p.context().newCDPSession(p);
  await c.send('Profiler.enable');
  await c.send('Profiler.setSamplingInterval', { interval: 400 });
  await c.send('Profiler.start');
  const e = await p.evaluate((js) => (0, eval)(`(async()=>{${js}})()`), js).catch((e) => e.message.slice(0, 300)),
    { profile: f } = await c.send('Profiler.stop'),
    by = new Map(f.nodes.map((n) => [n.id, n])),
    ours = new Map(); // node -> the outermost function of ours it was called from, or ''
  for (const n of f.nodes) for (const k of n.children ?? []) by.get(k).up = n;
  const from = (n) => {
    if (ours.has(n)) return ours.get(n);
    const u = n.up ? from(n.up) : '',
      q = n.callFrame,
      // (what is called every frame is measured by pace.mjs: here it is named by what it calls)
      own = /js\/th\/transit\//.test(q.url) && !/^(update|safely)$/.test(q.functionName),
      v = u || (own ? `${q.functionName || '?'} ${q.url.split('/').pop()}:${q.lineNumber + 1}` : '');
    ours.set(n, v);
    return v;
  };
  const runs = [],
    total = new Map();
  let run = null;
  f.samples.forEach((id, i) => {
    const n = by.get(id),
      d = (f.timeDeltas[i + 1] ?? 0) / 1000;
    if (/^\((idle|program)\)$/.test(n.callFrame.functionName)) return void (d > 0.3 && (run = null));
    if (!run) runs.push((run = { ms: 0, by: new Map(), rest: new Map() }));
    run.ms += d;
    const k = from(n),
      to = k ? run.by : run.rest,
      name = k || `${n.callFrame.functionName || '?'} ${n.callFrame.url.split('/').slice(-2).join('/')}`;
    to.set(name, (to.get(name) || 0) + d);
    if (k) total.set(k, (total.get(k) || 0) + d);
  });
  const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0),
    list = (m, n) =>
      [...m]
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([k, v]) => `${v.toFixed(1)} ${k}`)
        .join(', ');
  runs.sort((a, b) => sum(b.by) - sum(a.by));
  return [
    JSON.stringify(e),
    `ours over 4 ms: ${runs.filter((r) => sum(r.by) > 4).length} of ${runs.length} pieces`,
    ...runs.slice(0, 14).map((r) => `${sum(r.by).toFixed(1).padStart(7)} of ${r.ms.toFixed(0)} ms: ${list(r.by, 4)}`),
    'altogether ' + list(total, 14),
  ];
};
// the files as they are now: the usual server lets the browser keep old ones
const TYPE = {
    js: 'text/javascript',
    mjs: 'text/javascript',
    html: 'text/html',
    json: 'application/json',
    css: 'text/css',
    png: 'image/png',
    webp: 'image/webp',
    jpg: 'image/jpeg',
    svg: 'image/svg+xml',
  },
  root = require('path').join(__dirname, '../../..');
const files = () =>
  http
    .createServer((q, r) => {
      // THAI_MAP=http://localhost:8800/NAME: the map from the workshop's server, which has the whole country
      if (process.env.THAI_MAP && q.url.startsWith('/th/'))
        return void http
          .get(
            process.env.THAI_MAP + q.url,
            (a) => (
              r.writeHead(a.statusCode, {
                'content-type': a.headers['content-type'] || 'application/octet-stream',
                'cache-control': 'max-age=9999',
              }),
              a.pipe(r)
            ),
          )
          .on('error', () => (r.writeHead(502), r.end()));
      const f = root + decodeURIComponent(q.url.split('?')[0]).replace(/\.\./g, '');
      fs.readFile(f, (e, b) => {
        r.writeHead(e ? 404 : 200, {
          'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream',
          'cache-control': /\.m?js$|html$|transit/.test(f) ? 'no-store' : 'max-age=9999',
        });
        r.end(q.method === 'HEAD' ? undefined : b);
      });
    })
    .listen(+o.port + 100, '127.0.0.1');
(async () => {
  if (what === 'do') {
    const out = /\.png$/.test(rest[0] || '') ? rest.shift() : null;
    return console.log(await post('/do', { out, js: rest, n: +o.n }));
  }
  if (what === 'profile') return console.log(await post('/profile', { js: rest }));
  if (what === 'hitch') return console.log(await post('/hitch', { js: rest }));
  if (what === 'reload') return console.log(await post('/reload', { at: o.at }));
  files();
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--js-flags=--max-old-space-size=6000',
      ],
    }),
    p = await b.newPage({ viewport: { width: +o.w, height: +o.h }, ...(o.phone && { hasTouch: true, isMobile: true }) });
  p.setDefaultTimeout(400000);
  // told to stop: the browser goes by itself then, and these two servers with it
  process.on('SIGTERM', () => setTimeout(() => process.exit(0), 500));
  let said = [];
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => {
    if (/GPU stall/.test(m.text())) return;
    if (['error', 'warning'].includes(m.type()) || o.page)
      said.push(
        m.type() +
          ' ' +
          m
            .text()
            .replace(/[\s\S]*?(ERROR[^\n]*)[\s\S]*/, '$1')
            .slice(0, 500),
      );
  });
  // read anew before every job, so that a change to them needs no new page
  const helpers = () => p.evaluate((c) => (0, eval)(`(()=>{${c}})()`), fs.readFileSync(__dirname + '/live-page.js', 'utf8'));
  const open = async (at = o.at) => {
    const t = Date.now();
    await p.goto(
      o.page
        ? `http://localhost:${+o.port + 100}/${o.page}`
        : `http://localhost:${+o.port + 100}/index.html?still&n=1${o.full ? '' : '&lite'}&at=${at},160,0,25`,
    );
    await p.waitForFunction(() => document.title === 'ready');
    if (!o.page) {
      await p.evaluate(setup);
      await helpers();
    }
    return 'up after ' + ((Date.now() - t) / 1000).toFixed(0) + 's';
  };
  let line = open().then(
    (s) => fs.writeSync(1, s + '\n'),
    (e) => said.push('FAIL ' + e.message),
  );
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        line = line.then(async () => {
          const t = Date.now(),
            out = [];
          try {
            const m = JSON.parse(s || '{}');
            if (q.url === '/reload') out.push(await open(m.at));
            else if (q.url === '/hitch') out.push(...(await hitch(p, m.js[0])));
            else if (q.url === '/profile') {
              const c = await p.context().newCDPSession(p);
              await c.send('Profiler.enable');
              await c.send('Profiler.setSamplingInterval', { interval: 500 });
              await c.send('Profiler.start');
              const e = await p
                .evaluate(
                  (js) =>
                    Promise.race([
                      (0, eval)(`(async()=>{${js}})()`),
                      new Promise((g) => setTimeout(() => g('25 s are over'), 25000)),
                    ]),
                  m.js[0],
                )
                .catch((e) => e.message.slice(0, 300));
              const { profile: f } = await c.send('Profiler.stop'),
                own = new Map(),
                by = new Map(f.nodes.map((n) => [n.id, n]));
              f.samples.forEach((id, i) => {
                const n = by.get(id).callFrame,
                  k = `${n.functionName || '?'} ${n.url.split('/').slice(-3).join('/')}:${n.lineNumber + 1}`;
                own.set(k, (own.get(k) || 0) + f.timeDeltas[i] / 1000);
              });
              out.push(
                JSON.stringify(e),
                ...[...own]
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 30)
                  .map(([k, v]) => v.toFixed(0).padStart(7) + ' ms ' + k),
              );
            } else {
              const F = [];
              if (!o.page) await helpers();
              for (const js of m.js) {
                const v = await p.evaluate(async (c) => {
                  if (window.T?.hand) T.free = null;
                  return (0, eval)(`(async()=>{${c}})()`);
                }, js);
                if (v !== undefined) out.push(JSON.stringify(v));
                if (m.out) {
                  if (!o.page) out.push(JSON.stringify(await p.evaluate((n) => T.draw(n), m.n || 5)));
                  const f = m.out.replace(/\.png$/, '') + `.v${F.length}.png`;
                  await p.screenshot({ path: f });
                  F.push(f);
                }
              }
              if (F.length)
                execFileSync('python3', [
                  '-c',
                  `
import sys,os
from PIL import Image
F=sys.argv[2:];I=[Image.open(f).convert('RGB') for f in F];w,h=I[0].size;k=min(2,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
c.save(sys.argv[1]);[os.remove(f) for f in F]`,
                  m.out,
                  ...F,
                ]);
            }
          } catch (e) {
            out.push('FAIL ' + e.message.slice(0, 700));
          }
          r.end([...said, ...out, ((Date.now() - t) / 1000).toFixed(0) + 's'].join('\n'));
          said = [];
        });
      });
    })
    .listen(+o.port, '127.0.0.1');
})();
