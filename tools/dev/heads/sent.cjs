// What the people near the player send to the graphics card, picture by picture, on a ride at a steady speed: node tools/dev/heads/sent.cjs CHECKOUT[,CHECKOUT]
//   [phone|desk] [--from lon,lat --to lon,lat] [--kmh 60] [--hour 10] [--secs 40] [--back] (there and back again) [--runs 1]
// CHECKOUT: a folder of the workshop, not packed. The car is set down along the way at each picture, so every run takes the same one whatever the traffic does.
// Bytes are told by whose array they are: the table of bones, the bodies' corners and triangles, everything else. Nothing is drawn, the orders are counted.
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  flag = (k) => args.includes('--' + k) && !!args.splice(args.indexOf('--' + k), 1);
const FROM = opt('from', '100.4705,7.0050').split(',').map(Number),
  TO = opt('to', '100.4717,6.9974').split(',').map(Number),
  KMH = +opt('kmh', 60),
  SECS = +opt('secs', 40),
  RUNS = +opt('runs', 1),
  HOUR = +opt('hour', 10),
  BACK = flag('back'),
  [where, who = 'phone'] = args;
const before = () => {
  const R = (window.__sent = { on: false, table: 0, bodies: 0, rest: 0, loads: 0, still: false, frames: [], arrays: null });
  const G = WebGL2RenderingContext.prototype,
    size = (a) => {
      const d = a.findLast((q) => ArrayBuffer.isView(q));
      return d ? [d, d.byteLength] : [null, 0];
    },
    book = (d, n) => {
      if (!R.on || !n) return;
      R[R.arrays?.table.includes(d?.buffer) ? 'table' : R.arrays?.bodies.includes(d?.buffer) ? 'bodies' : 'rest'] += n;
    };
  const bind = G.bindBuffer;
  G.bindBuffer = function (t, b) {
    if (t === 0x8f36) R.bound = b;
    return bind.call(this, t, b);
  };
  for (const n of ['texImage2D', 'texSubImage2D', 'texSubImage3D', 'bufferData', 'bufferSubData']) {
    const was = G[n];
    G[n] = function (...a) {
      const [d, all] = size(a);
      let bytes = all;
      if (n === 'bufferSubData') bytes = a[4] ? a[4] * d.BYTES_PER_ELEMENT : all;
      // a piece of a picture of four numbers a point
      if (n === 'texSubImage2D' && d instanceof Float32Array && a.length > 7) bytes = Math.min(all, a[4] * a[5] * 16);
      book(a[0] === 0x8f36 ? { buffer: R.bound } : d, bytes);
      return was.apply(this, a);
    };
  }
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const was = G[n];
    G[n] = function (...a) {
      if (!R.still) was.apply(this, a);
    };
  }
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x)
      for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) {
        const was = Object.getPrototypeOf(x)[k];
        x[k] = function (...a) {
          if (!R.still) was.apply(this, a);
        };
      }
    return x;
  };
};
// in the page: the way by road, then along it
const ride = async ({ from, to, kmh, secs, back, hour }) => {
  const R = window.__sent,
    { B } = window,
    { play } = B.mods.play,
    at = (f) => import(new URL(f, document.baseURI).href),
    { geo, toScene } = await at('js/land/frame.js'),
    { find } = await at('js/play/route.js'),
    { joined, landOf } = await at('js/play/hud/nets.js'),
    { net } = await at('js/land/netfiles.js'),
    { folk } = await at('js/th/folk/index.js'),
    solid = await at('js/play/solid.js'),
    G = {},
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    a = geo(...from),
    b = geo(...to);
  await play.jump(a[0], a[1], { mode: 'foot', yaw: 0, found: true });
  for (let i = 0; i < 200 && play.mode !== 'foot'; i++) await wait(300);
  const [p0, p1] = [landOf(...a), landOf(...b)],
    keys = [];
  for (let i = Math.min(p0[0], p1[0]); i <= Math.max(p0[0], p1[0]); i++) for (let k = Math.min(p0[1], p1[1]); k <= Math.max(p0[1], p1[1]); k++) keys.push(i + '_' + k); // prettier-ignore
  const F_ = await Promise.all(keys.map((k) => net(new URL(`th/net/${k}.png`, document.baseURI).href))),
    r = find({ main: null, fine: [joined(F_)] }, a, b, { by: 'car' });
  if (!r) throw new Error('no way');
  const line = [];
  for (let i = 0; i < r.line.length; i += 2) line.push([r.line[i], r.line[i + 1]]);
  const [x0, z0] = toScene(...line[0]);
  play.enter('drive', { ride: 'sedan', x: x0, z: z0, yaw: 0 });
  for (let i = 0; i < 200 && !play.ride; i++) await wait(200);
  B.E.setHour(hour);
  const long = [0];
  for (let i = 1; i < line.length; i++)
    long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = long.at(-1);
  let high = play.me.y;
  const put = (s) => {
    if (back) ((s %= 2 * L), (s = s > L ? 2 * L - s : s));
    else s %= L;
    let i = 1;
    while (i < line.length - 1 && long[i] < s) i++;
    const t = (s - long[i - 1]) / (long[i] - long[i - 1] || 1),
      E = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t,
      N = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t,
      [x, z] = toScene(E, N);
    high = solid.ground(x, z, high + 1, G).y;
    play.ride?.put(x, high + 0.02, z, Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]));
  };
  for (let t = performance.now(), calm = 0; calm < 8 && performance.now() - t < 45000;) {
    put(0);
    await wait(250);
    calm = B.E.stat.want === 0 && B.E.idle() ? calm + 1 : 0;
  }
  let raf = 0,
    t0 = 0,
    now = null,
    loads = 0;
  const v = kmh / 3.6,
    raise = (t) => {
      t0 ||= t;
      const C = folk.close;
      if (C && now !== C) {
        now = C;
        const load = C.load;
        C.load = function (...q) {
          loads++;
          return load.apply(this, q);
        };
      }
      if (C)
        R.arrays = {
          table: [C.was.image.data, C.table.image.data].filter(Boolean).map((q) => q.buffer),
          bodies: [...Object.values(C.at), C.g.index].map((q) => q.array?.buffer ?? q.buffer), // on the card alone since the end of December
        };
      put(((t - t0) / 1000) * v);
      if (R.on) R.frames.push([R.table, R.bodies, R.rest, C?.stats.people ?? 0, C?.stats.ms ?? 0, folk.stats().awake]);
      raf = requestAnimationFrame(raise);
    };
  raf = requestAnimationFrame(raise);
  await wait(4000);
  R.table = R.bodies = R.rest = R.frames.length = loads = 0;
  R.on = true;
  await wait(secs * 1000);
  R.on = false;
  cancelAnimationFrame(raf);
  const per = (k) => R.frames.map((f, i) => f[k] - (i ? R.frames[i - 1][k] : 0)),
    sort = (l) => [...l].sort((p, q) => p - q),
    M = (n) => +(n / 1e6).toFixed(3),
    F = R.frames,
    mean = (k) => F.reduce((s, f) => s + f[k], 0) / F.length,
    both = sort(F.map((f, i) => f[0] + f[1] - (i ? F[i - 1][0] + F[i - 1][1] : 0)));
  return { frames: F.length, places: folk.close?.most, height: +(play.me.y - high).toFixed(1), way: Math.round(L), points: line.length, awake: +mean(5).toFixed(1), people: +mean(3).toFixed(1), loads, faults: folk.close?.stats.faults, ms: +mean(4).toFixed(2),
    'MB a frame': { table: M(R.table / F.length), bodies: M(R.bodies / F.length), 'all else': M(R.rest / F.length) }, 'people, MB': { middle: M(both[both.length >> 1]), 'one in a hundred': M(both[Math.floor(both.length * 0.99)]), most: M(both.at(-1)) },
    'MB in all': { table: M(R.table), bodies: M(R.bodies), 'all else': M(R.rest) } }; // prettier-ignore
};
(async () => {
  for (let k = 0; k < RUNS; k++)
    for (const co of where.split(',')) {
      const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
        c = await b.newContext(
          who === 'phone'
            ? { ...devices['iPhone 14'], defaultBrowserType: undefined }
            : { viewport: { width: 1600, height: 900 } },
        ),
        p = await c.newPage(),
        wrong = [];
      p.setDefaultTimeout(400e3);
      p.on('pageerror', (e) => wrong.push(e.message.slice(0, 200)));
      p.on('console', (m) => m.type() === 'error' && wrong.push(m.text().slice(0, 200)));
      await p.addInitScript(before);
      // without a graphics card the page would soon take itself for a phone, and a phone has fewer places
      if (who === 'desk')
        await p.addInitScript(() => {
          const id = setInterval(() => {
            const Q = window.B?.E?.Q;
            if (Q) (clearInterval(id), Object.defineProperty(Q, 'near', { get: () => 3200, set() {} }));
          }, 5);
        });
      await p.goto(`http://localhost:8800/${co}/index.html`, { waitUntil: 'commit' });
      await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
      await p.evaluate(() => (window.__sent.still = true));
      console.log(
        co,
        who,
        KMH + ' km/h',
        JSON.stringify(await p.evaluate(ride, { from: FROM, to: TO, kmh: KMH, secs: SECS, back: BACK, hour: HOUR })),
        wrong.length ? 'ERRORS ' + wrong.length + ' ' + wrong[0] : '',
      );
      await b.close();
    }
  process.exit(0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
