// node tools/dev/chiangrai/hold.cjs BASE PLACE x z yaw [seconds] [shot.png] : what one place holds on a phone's page, in MB. BASE: http://localhost:8800/CHECKOUT/index.html,
// the shell of the game stopped (?still). It goes there on foot, waits until all stands, counts, then takes that place out of the list of js/th/index.js and counts again: the
// difference is the place's own. script, arrays: of the page; workers: scripts and arrays of all of them; buffers, textures: on the card, by the calls that made them.
// LONG=1 lists every worker and the largest textures with their size, format and maker
const { chromium, devices } = require('playwright');
const [base, id, x, z, yaw = 0, secs = 60, shot] = process.argv.slice(2);
(async () => {
  const t0 = Date.now(),
    b = await chromium.launch({
      args: [
        '--js-flags=--expose-gc',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });
  const c = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 }),
    p = await c.newPage();
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  p.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text().slice(0, 300)));
  await p.addInitScript(() => {
    const A = (window.__m = { buf: 0, tex: 0 }),
      G = WebGL2RenderingContext.prototype,
      size = new WeakMap(),
      cur = new Map(),
      wrap = (n, f) => {
        const was = G[n];
        G[n] = function (...a) {
          f(a, this);
          return was.apply(this, a);
        };
      };
    // bytes a texel by the inner format; what is not named here counts four
    const B = {
      0x8229: 1,
      0x822b: 2,
      0x822d: 2,
      0x822f: 4,
      0x822e: 4,
      0x8230: 8,
      0x881a: 8,
      0x8814: 16,
      0x8c3a: 4,
      0x8c43: 4,
      0x81a5: 2,
      0x81a6: 4,
      0x8cac: 4,
      0x83f0: 0.5,
      0x83f3: 1,
      0x8e8c: 1,
      0x9274: 0.5,
      0x9278: 1,
    };
    const live = (A.live = new Map());
    const add = (k, x, n, what) => {
      if (!x) return;
      const m = size.get(x) || { n: 0 };
      A[k] += n - m.n;
      m.n = n;
      size.set(x, m);
      if (k === 'tex')
        n
          ? live.set(x, [
              n,
              what,
              new Error().stack
                .split('\n')
                .slice(3, 14)
                .map((l) =>
                  l
                    .trim()
                    .replace(/^at /, '')
                    .replace(/https?:\/\/[^/]+\/[^/]+\//, ''),
                )
                .filter((l) => !/three\.module/.test(l))
                .slice(0, 3)
                .join(' < '),
            ])
          : live.delete(x);
    };
    wrap('bindBuffer', ([t, x]) => cur.set(t, x));
    wrap('bufferData', ([t, d]) => add('buf', cur.get(t), typeof d === 'number' ? d : d?.byteLength || 0));
    wrap('deleteBuffer', ([x]) => add('buf', x, 0));
    let unit = 0;
    const T = new Map();
    wrap('activeTexture', ([u]) => (unit = u));
    wrap('bindTexture', ([t, x]) => T.set(unit + ':' + t, x));
    const tex = (t) => T.get(unit + ':' + (t >= 0x8515 && t <= 0x851a ? 0x8513 : t));
    wrap('texStorage2D', ([t, l, f, w, h]) =>
      add(
        'tex',
        tex(t),
        w * h * (B[f] ?? 4) * (l > 1 ? 4 / 3 : 1) * (t === 0x8513 ? 6 : 1),
        `${w}x${h} ${f.toString(16)}${l > 1 ? ' mips' : ''}${t === 0x8513 ? ' cube' : ''}`,
      ),
    );
    wrap('texStorage3D', ([t, l, f, w, h, d]) =>
      add(
        'tex',
        tex(t),
        w * h * d * (B[f] ?? 4) * (l > 1 ? 4 / 3 : 1),
        `${w}x${h}x${d} ${f.toString(16)}${l > 1 ? ' mips' : ''}`,
      ),
    );
    wrap(
      'texImage2D',
      (a) =>
        a.length === 9 && !a[1] && add('tex', tex(a[0]), a[3] * a[4] * (B[a[2]] ?? 4), `${a[3]}x${a[4]} ${a[2].toString(16)}`),
    );
    wrap('deleteTexture', ([x]) => add('tex', x, 0));
  });
  const s = await c.newCDPSession(p),
    workers = new Map(),
    asked = new Map();
  let n = 0;
  s.on('Target.attachedToTarget', (e) => workers.set(e.sessionId, e.targetInfo.url));
  s.on('Target.detachedFromTarget', (e) => workers.delete(e.sessionId));
  s.on('Target.receivedMessageFromTarget', (e) => {
    const m = JSON.parse(e.message);
    asked.get(e.sessionId + m.id)?.(m.result);
  });
  const ask = (sessionId, method) =>
    new Promise((r) => {
      const k = ++n;
      asked.set(sessionId + k, r);
      setTimeout(() => r(null), 20000);
      s.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: k, method, params: {} }) }).catch(() =>
        r(null),
      );
    });
  await s.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const at = await p.goto(base.replace(/index.*/, 'js/th/site.js')).then(() =>
    p.evaluate(
      async ([id, x, z, yaw]) => {
        const S = await import('/' + location.pathname.split('/')[1] + '/js/th/site.js'),
          F = await import('/' + location.pathname.split('/')[1] + '/js/land/frame.js'),
          { place } = await import('/' + location.pathname.split('/')[1] + `/js/th/${id}/place.js`),
          [e, n] = S.site(place).toCountry(x, z);
        let a = place.lon,
          b = place.lat;
        for (let i = 0; i < 8; i++) {
          const [q, w] = F.geo(a, b);
          ((a += (e - q) / 104000), (b += (n - w) / 110700));
        }
        return `${a.toFixed(7)},${b.toFixed(7)},160,${((((place.yaw || 0) + yaw) % 360) + 360) % 360},25`;
      },
      [id, +x, +z, +yaw],
    ),
  );
  await p.goto(`${base}?still&n=1&at=${at}`);
  await p.waitForFunction(() => document.title === 'ready');
  await p.evaluate(async () => {
    const { play } = await import(new URL('js/play/index.js', document.baseURI).href),
      { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
      { runJobs } = await import(new URL('js/hooks.js', document.baseURI).href),
      { E, C } = B;
    const { standing } = await import(new URL('js/th/index.js', document.baseURI).href);
    // at least so long, and with `id` until that place is all there
    window.__run = async (ms, id) => {
      const t = performance.now();
      for (let k = 0; performance.now() - t < ms || (id && k < 2 && performance.now() - t < +(window.__most || 330000));) {
        const o = standing.get(id);
        if (o?.idle && !E.stat.want && E.idle()) k++;
        else k = 0;
        for (let i = 0; i < 30; i++) {
          runJobs(4, E.camera.position);
          updateMods(1 / 30, E.camera.position);
          C.update(1 / 30);
          E.stream(E.camera.position, C.t);
          await new Promise((r) => setTimeout(r, 5));
        }
        tickStill(1 / 30);
      }
    };
    await play.enter('foot', { x: C.t.x, z: C.t.z, yaw: C.yaw });
  });
  const sum = async (name) => {
    await s.send('HeapProfiler.collectGarbage');
    const h = await s.send('Runtime.getHeapUsage'),
      m = await p.evaluate(() => ({ buf: __m.buf, tex: __m.tex }));
    let w = 0,
      smith = 0;
    for (const [k, u] of workers) {
      await ask(k, 'HeapProfiler.enable');
      await ask(k, 'HeapProfiler.collectGarbage');
      const q = await ask(k, 'Runtime.getHeapUsage');
      const v = q ? (q.usedSize + q.backingStorageSize) / 1e6 : 0;
      w += v;
      if (process.env.LONG && name === id) console.log('  worker', v.toFixed(1).padStart(6), u.replace(/^https?:\/\/[^/]+/, ''));
      if (/smith/.test(u)) smith += v;
    }
    const r = [h.usedSize / 1e6, h.backingStorageSize / 1e6, w, smith, m.buf / 1e6, m.tex / 1e6];
    console.log(
      name.padEnd(26),
      ['script', 'arrays', 'workers', 'smith', 'buffers', 'textures'].map((k, i) => k + ' ' + r[i].toFixed(1)).join('  '),
    );
    return r;
  };
  await s.send('HeapProfiler.enable');
  await p.evaluate(([ms, id, most]) => ((window.__most = most), __run(ms, id)), [secs * 1000, id, process.env.MOST]);
  // now that the place stands: put down where it wants its visitors, as a journey from the map does (js/play/index.js, arrive)
  await p.evaluate(
    async ([id, x, z, yaw]) => {
      const { play } = await import(new URL('js/play/index.js', document.baseURI).href),
        { site } = await import(new URL('js/th/site.js', document.baseURI).href),
        { list } = await import(new URL('js/th/list.js', document.baseURI).href),
        { toScene } = await import(new URL('js/land/frame.js', document.baseURI).href),
        place = list.find((q) => q.id === id),
        [X, Z] = toScene(...site(place).toCountry(x, z));
      await play.enter('foot', {
        x: X,
        z: Z,
        yaw: (((place.yaw || 0) + yaw) * Math.PI) / 180,
        spot: { id, y: 0, pitch: place.arrive?.pitch },
      });
      await __run(4000);
      const me = play.me;
      console.log('stands', (me.x - X).toFixed(1), (me.z - Z).toFixed(1), 'm from the spot');
    },
    [id, +x, +z, +yaw],
  );
  if (shot) await p.screenshot({ path: shot });
  console.log('stands after', ((Date.now() - t0) / 1000).toFixed(0) + ' s of this machine');
  const a = await sum(id);
  if (process.env.LONG)
    for (const [n, k, what] of await p.evaluate(() => {
      const by = {};
      for (const [n, what, from] of __m.live.values()) {
        const q = (by[what + ' | ' + from] ??= [0, 0]);
        q[0] += n;
        q[1]++;
      }
      return Object.entries(by)
        .map(([w, [n, k]]) => [n / 1e6, k, w])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 30);
    }))
      console.log('  texture', n.toFixed(1).padStart(6), k + ' x', what);
  // what the place itself says: pages of corners, sheets, letters, solids
  console.log(
    await p.evaluate(async (id) => {
      const { standing } = await import(new URL('js/th/index.js', document.baseURI).href),
        o = standing.get(id),
        mb = (n) => (n / 1e6).toFixed(1);
      if (!o) return 'NOT THERE, but ' + [...standing.keys()];
      if (o.state !== 'on')
        return (
          'STATE ' +
          o.state +
          ' told ' +
          !!o.told +
          ' live ' +
          o.live +
          ' skins ' +
          o.told?.skins +
          ' passed ' +
          o.passed +
          ' rough ' +
          o.rough
        );
      const pages = o.pool.pages.map((q) => q.near.length + q.far.length),
        lev = [0, 0, 0];
      for (const q of o.pool.pages) {
        for (const e of q.far) lev[0] += e.count / 3;
        for (const e of q.near) lev[e.level] += e.count / 3;
      }
      const top = o.pool.pages
        .flatMap((q) => q.near)
        .map((e) => [e.count / 3, e.set ? 'copies ' + e.set.name : o.parts[e.k].name, e.level])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 14);
      return JSON.stringify({
        others: [...standing.keys()].filter((k) => k !== id),
        idle: o.idle,
        pages: pages.length,
        held_k: lev.map((v) => Math.round(v / 1000)),
        sheets: o.sheets && mb(Object.values(o.sheets).reduce((n, s) => n + s.a.byteLength, 0)),
        letters: !!o.letters.map,
        top: top.map((t) => t[1] + ':' + t[2] + ' ' + Math.round(t[0] / 1000) + 'k').join(', '),
      });
    }, id),
  );
  await p.evaluate(async (id) => {
    const { places } = await import(new URL('js/th/index.js', document.baseURI).href);
    places.splice(
      places.findIndex((p) => p.id === id),
      1,
    );
    await __run(15000);
  }, id);
  const e = await sum('without it');
  console.log(
    'OWN'.padEnd(26),
    ['script', 'arrays', 'workers', 'smith', 'buffers', 'textures'].map((k, i) => k + ' ' + (a[i] - e[i]).toFixed(1)).join('  '),
  );
  await b.close();
})().catch((e) => (console.log(id, 'FAIL', e.message.slice(0, 400)), process.exit(1)));
