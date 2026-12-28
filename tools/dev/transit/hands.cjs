// The real page, played with real keys and touches, in a browser that stays open. The game's clocks (pictures, performance.now, the hour) go by a thirtieth
// of a second a picture, however long this machine takes for it, and only what is photographed is drawn: a minute of play takes about a minute.
//   node tools/dev/transit/hands.cjs open [--port 8812] [--phone [--side]] [--w 960 --h 540] [--q "&w=rain"]   in the background; says "up"
//   node tools/dev/transit/hands.cjs do "js" [--port 8812]      runs in Node, with these at hand:
//      go(seconds, { every: 2, name: 'a' })   plays on, a picture every so many seconds       key('KeyW', seconds)   holds a key    press('KeyE')
//      look(right, up)   degrees with the mouse or a thumb    tap(x, y) or tap('css')    stick(x, y, seconds)   the left thumb    use()  what is offered
//      js('code')   in the page: B, play, transit, land, O in reach       shot('name')      words()   everything that can be read on the page just now
//      log()   since the last time: the worst jerks of the eye and of the player, against the carriage while aboard
//   Pictures go to $OUT (else /tmp/hands). what `do` returns is printed, and so is every error of the page
const http = require('http'),
  fs = require('fs'),
  a = process.argv.slice(2),
  what = a.shift(),
  o = { port: 8812, w: 960, h: 540, q: '' },
  rest = [];
while (a.length) {
  const k = a.shift();
  if (['--phone', '--side'].includes(k)) o[k.slice(2)] = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else rest.push(k);
}
if (what === 'open') open();
else {
  const q = http.request({ port: o.port, method: 'POST' }, (r) => {
    r.setEncoding('utf8');
    r.on('data', (d) => process.stdout.write(d));
    r.on('end', () => console.log());
  });
  q.on('error', (e) => console.log('no page open:', e.message));
  q.end(JSON.stringify({ what, code: rest.join('\n'), out: process.env.OUT }));
}

function inPage() {
  window.BLIND = false;
  let large = 0,
    tall = 0;
  const G = WebGL2RenderingContext.prototype,
    port = G.viewport,
    veil = (o, n) => {
      const was = o[n];
      o[n] = function (...a) {
        if (!window.BLIND || large * tall < 100000 || large >= tall * 4 || (large === 1024 && tall === 1024)) return was.apply(this, a);
      };
    };
  G.viewport = function (x, y, w, h) {
    ((large = w), (tall = h));
    port.call(this, x, y, w, h);
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) veil(G, n);
  const ext = G.getExtension;
  let done = false;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x && !done) {
      done = true;
      const P = Object.getPrototypeOf(x);
      for (const k in x) if (/^multiDraw/.test(k)) veil(P, k);
    }
    return x;
  };
  // the clocks: true ones until TIMED, then a thirtieth of a second a picture. Within a picture they creep on, so that work by the clock comes to an end
  const real = performance.now.bind(performance),
    date = Date.now.bind(Date),
    r = window.requestAnimationFrame.bind(window),
    D = Date;
  let base = 0,
    began = 0,
    ahead = 0, // of the true hour
    held = [];
  const now = () => (window.TIMED ? base + 33 * (1 - Math.exp((began - real()) / 90)) : real());
  performance.now = now;
  const hour = () => (window.TIMED ? D.start + now() - base0 : date());
  let base0 = 0;
  window.Date = class extends D {
    constructor(...a) {
      a.length ? super(...a) : super(hour());
    }
    static now() {
      return hour();
    }
  };
  window.timed = () => {
    base = base0 = real();
    began = base;
    D.start = date();
    window.TIMED = true;
  };
  window.PLAY = Infinity;
  window.each = null;
  const pump = () =>
    r((t) => {
      if (window.TIMED && window.PLAY <= 0) return void setTimeout(pump, 10);
      if (window.TIMED) ((base += 1000 / 30), (began = real()), window.PLAY--, (t = base));
      const list = held;
      held = [];
      for (const f of list) f(t);
      window.each?.();
    });
  window.requestAnimationFrame = (f) => (held.push(f), held.length === 1 && pump(), held.length);
  window.go = (n) => ((window.PLAY = n), new Promise((ok) => { const w = () => (window.PLAY <= 0 ? ok() : setTimeout(w, 4)); w(); })); // prettier-ignore
}

async function open() {
  const { chromium, devices } = require('playwright'),
    t0 = Date.now(),
    said = [],
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    { defaultBrowserType, ...phone } = devices[o.side ? 'iPhone 14 landscape' : 'iPhone 14'],
    x = await b.newContext(o.phone ? { ...phone, deviceScaleFactor: 1.5, locale: 'en-GB' } : { viewport: { width: +o.w, height: +o.h }, locale: 'en-GB' }), // prettier-ignore
    p = await x.newPage(),
    cdp = await x.newCDPSession(p),
    size = p.viewportSize();
  p.setDefaultTimeout(400000);
  p.on('pageerror', (e) => said.push('PAGEERROR ' + (e.stack || e.message).slice(0, 500)));
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ERR_FAILED|fonts/.test(m.text()) && said.push(m.type() + ' ' + m.text().slice(0, 400))); // prettier-ignore
  await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
  await p.addInitScript(inPage);
  const ready = async () => {
    await p.waitForSelector('#load.done', { state: 'attached' });
    await p.evaluate(async () => {
      const imp = (f) => import(new URL(f, document.baseURI).href),
        m = await imp('js/play/index.js'),
        { land } = await imp('js/land/index.js'),
        { transit } = await imp('js/th/transit/index.js');
      Object.assign(window, { play: m.play, solid: m.solid, camera: m.camera, O: m.O, land, transit });
      const at = (E, N) => [E - m.O.x, -N - m.O.z],
        F = (window.FRAMES = []);
      window.at = at;
      window.each = () => {
        const { me } = play,
          c = B.E.camera,
          r = play.mode === 'aboard' && transit.riding?.();
        F.push([me.x + m.O.x, me.y, me.z + m.O.z, c.position.x + m.O.x, c.position.y, c.position.z + m.O.z, c.rotation.y, r ? r.at.v : NaN, play.mode, r ? r.at.a : 0, c.fov]); // prettier-ignore
        if (F.length > 9000) F.splice(0, 3000);
      };
    });
  };
  await p.goto(`http://localhost:8800/transit/index.html?n=2${o.q}`, { waitUntil: 'commit' });
  await ready();
  await p.evaluate(() => (timed(), (window.BLIND = true), (window.PLAY = 0)));
  let out = '/tmp/hands',
    n = 0,
    print = () => {};
  const frames = (k) => p.evaluate((k) => window.go(k), k);
  const shot = async (name = 'p', smooth = 8) => {
    const f = `${out}/${name}-${String(n++).padStart(3, '0')}.png`;
    fs.mkdirSync(out, { recursive: true });
    await p.evaluate((k) => ((window.BLIND = false), window.go(k)), smooth);
    await p.screenshot({ path: f, animations: 'allow' });
    await p.evaluate(() => (window.BLIND = true));
    return f;
  };
  const go = async (s, { every = 0, name = 'p' } = {}) => {
    const F = [];
    for (let left = Math.round(s * 30); left > 0;) {
      const k = Math.min(left, every ? Math.round(every * 30) : 30);
      await frames(k);
      left -= k;
      if (every) F.push(await shot(name));
    }
    return F;
  };
  const touch = (type, pts) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const tools = {
    p,
    load: (f) => tools.js(fs.readFileSync(f, 'utf8')), // a file, run in the page
    cdp,
    go,
    shot,
    size,
    ready,
    print: (...a) => print(a.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(' ') + '\n'),
    js: (c, v) => p.evaluate(([c, v]) => (0, eval)(`(async(v)=>{${c}})`)(v), [c, v]),
    async key(k, s = 0.1, more) {
      for (const q of [].concat(k)) await p.keyboard.down(q);
      const F = await go(s, more);
      for (const q of [].concat(k)) await p.keyboard.up(q);
      return F;
    },
    async press(k) {
      await p.keyboard.press(k);
      await frames(4);
    },
    async look(r, u = 0) {
      // dragged with the mouse, or a thumb on the right half
      const [X, Y] = [size.width * 0.7, size.height * 0.45],
        N = 8;
      if (o.phone) await touch('touchStart', [[X, Y]]);
      else (await p.mouse.move(X, Y), await p.mouse.down());
      for (let i = 1; i <= N; i++) {
        const q = [X + (r * 3 * i) / N, Y - (u * 3 * i) / N];
        if (o.phone) await touch('touchMove', [q]);
        else await p.mouse.move(...q);
        await frames(1);
      }
      if (o.phone) await touch('touchEnd', []);
      else await p.mouse.up();
      await frames(6);
    },
    async stick(x, y, s, more) {
      const X = size.width * 0.18,
        Y = size.height * 0.75;
      await touch('touchStart', [[X, Y]]);
      await frames(1);
      await touch('touchMove', [[X + x * 60, Y - y * 60]]);
      const F = await go(s, more);
      await touch('touchEnd', []);
      await frames(2);
      return F;
    },
    async tap(x, y) {
      if (typeof x === 'string') {
        const q = await p.evaluate((s) => {
          const e = [...document.querySelectorAll(s)].find((e) =>
              e.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
            ),
            r = e?.getBoundingClientRect();
          return r && [r.left + r.width / 2, r.top + r.height / 2];
        }, x);
        if (!q) return 'not there: ' + x;
        [x, y] = q;
      }
      if (o.phone) (await touch('touchStart', [[x, y]]), await frames(2), await touch('touchEnd', []));
      else await p.mouse.click(x, y);
      await frames(4);
      return [Math.round(x), Math.round(y)];
    },
    words: () =>
      p.evaluate(() => {
        const L = [],
          W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (W.nextNode()) { const e = W.currentNode.parentElement, s = W.currentNode.data.trim(); if (!s || /SCRIPT|STYLE/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; let q = e, a = 1; while (q && q !== document.body) ((a *= +getComputedStyle(q).opacity), (q = q.parentElement)); const r = e.getBoundingClientRect(); if (a > 0.15 && r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) L.push(s); } // prettier-ignore
        return L.join(' | ');
      }),
    state: () => p.evaluate(() => ({ mode: play.mode, me: [play.me.x + O.x, play.me.y, -(play.me.z + O.z)].map((v) => +v.toFixed(1)), offer: play.offer && [play.offer.id, (play.offer.say ?? play.offer).en], ride: play.ride?.label?.en, v: play.ride?.speed?.toFixed?.(1), t: +transit.time().toFixed(1) })), // prettier-ignore
    // the change of speed from picture to picture, m/s, of eye and player; aboard less that of the carriage
    log: (from = 0) =>
      p.evaluate(() => {
        const F = FRAMES.splice(0),
          out = { frames: F.length, eye: [], me: [], turn: [] };
        const add = (k, v, i) => {
          const L = out[k];
          L.push([+v.toFixed(2), i]);
        };
        for (let i = 2; i < F.length; i++) {
          const [a, b, c] = [F[i - 2], F[i - 1], F[i]];
          if (a[8] !== c[8]) continue;
          for (const [k, q] of [['me', 0], ['eye', 3]]) add(k, 30 * Math.hypot(c[q] - 2 * b[q] + a[q], c[q + 1] - 2 * b[q + 1] + a[q + 1], c[q + 2] - 2 * b[q + 2] + a[q + 2]), i); // prettier-ignore
          const w = (v) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI));
          add('turn', (180 / Math.PI) * Math.abs(w(w(c[6] - b[6]) - w(b[6] - a[6]))), i); // prettier-ignore
        }
        for (const k of ['eye', 'me', 'turn']) { const S = out[k].sort((p, q) => q[0] - p[0]); out[k] = { worst: S.slice(0, 5), p99: S[Math.floor(S.length / 100)]?.[0], mid: S[S.length >> 1]?.[0] }; } // prettier-ignore
        return out;
      }),
  };
  tools.use = () => (o.phone ? tools.tap('#hud .use, #hud button.use, #hud [data-do=use]') : tools.press('KeyE'));
  let line = Promise.resolve();
  http
    .createServer((q, r) => {
      let s = '';
      q.on('data', (d) => (s += d));
      q.on('end', () => {
        const m = JSON.parse(s);
        line = line.then(async () => {
          let v;
          try {
            if (m.what === 'close') (setTimeout(() => b.close().then(() => process.exit(0)), 50), (v = 'closed'));
            else {
              out = m.out || out;
              print = (t) => r.write(t);
              v = await new (Object.getPrototypeOf(async () => {}).constructor)(...Object.keys(tools), m.code)(...Object.values(tools)); // prettier-ignore
            }
          } catch (e) {
            v = 'FAIL ' + e.message.slice(0, 900);
          }
          r.end((typeof v === 'string' ? v : (JSON.stringify(v) ?? '')) + (said.length ? '\n!! ' + [...new Set(said.splice(0))].slice(0, 8).join('\n!! ') : '')); // prettier-ignore
        });
      });
    })
    .listen(+o.port, '127.0.0.1', () => console.log('up after', ((Date.now() - t0) / 1000).toFixed(0) + 's'));
}
