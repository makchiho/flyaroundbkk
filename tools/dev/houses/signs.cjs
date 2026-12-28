// How long after arriving the signs and shop fronts hang: node tools/dev/houses/signs.cjs lon,lat,heading [phone|desk] [slower, 4: a middling phone]
// The real game with the drawing itself left out, or a machine without a graphics card counts its own seconds. Unpacked page (URL=...), 40 m high.
const { chromium, devices } = require('playwright'),
  [spot, who = 'phone', slow = 1] = process.argv.slice(2),
  [lon, lat, head] = spot.split(',').map(Number),
  url = process.env.URL || 'http://localhost:8800/houses/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    { defaultBrowserType, ...phone } = devices['iPhone 14'],
    p = await (await b.newContext(who === 'desk' ? { viewport: { width: 1280, height: 720 } } : phone)).newPage();
  p.setDefaultTimeout(200e3);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 200)));
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer', 'generateMipmap', 'clear']) G[n] = () => {}; // prettier-ignore
    const ext = G.getExtension;
    G.getExtension = function (n) {
      const x = ext.call(this, n);
      if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = () => {};
      return x;
    };
    G.getBufferSubData = (...a) => void new Uint8Array(a[2].buffer, a[2].byteOffset, a[2].byteLength).fill(255);
    window.__hung = [];
    window.__who = [];
  });
  await p.route(/mod\/signs\.js/, async (r) => {
    const res = await r.fetch(),
      code = await res.text(),
      was = 'else want.push([off, () => r.done && dress(r, i)]);';
    if (!code.includes(was)) throw new Error('js/mod/signs.js looks different now');
    r.fulfill({
      response: res,
      body: code
        .replace('r.busy = true;', 'r.busy = true; __who?.push("survey asked " + r.cell.key + " " + Math.round(d) + " m");')
        .replace('        survey(r);', '        survey(r); __who?.push("surveyed " + r.cell.key);')
        .replace(was, 'else want.push([off, () => r.done && (dress(r, i), __hung.push([performance.now(), off]))]);'),
    });
  });
  if (+slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +slow });
  await p.goto(`${url}?at=${lon},${lat},120,${head},20&h=20.5`);
  await p.waitForFunction(() => window.B?.mods?.play && (document.querySelector('#load')?.classList.contains('done') || !document.querySelector('#load')), null, { polling: 100 }); // prettier-ignore
  const t0 = await p.evaluate(
    ([lon, lat, head]) => {
      const t = performance.now();
      B.mods.play.play.enter('fly', { sudden: true });
      const hold = () => {
        const s = B.mods.bird.state,
          [x, z] = B.ll(lon, lat);
        s.p?.set(x, 40, z);
        s.yaw = (-head * Math.PI) / 180;
        s.v = s.gam = 0;
        window.__n = (window.__n || 0) + 1;
        requestAnimationFrame(hold);
      };
      hold();
      import(new URL('js/hooks.js', document.baseURI).href).then(({ jobs, took }) => {
        let was = {};
        setInterval(() => {
          const c = { streets: 0 },
            d = {};
          for (const j of jobs) c[j.of || 'streets'] = (c[j.of || 'streets'] || 0) + 1;
          for (const k in took) if (took[k][0] - (was[k] || 0) > 5) d[k] = Math.round(took[k][0] - (was[k] || 0));
          for (const k in took) was[k] = took[k][0];
          __who.push(
            `${((performance.now() - t) / 1000).toFixed(0)} s, waiting ${JSON.stringify(c)}, ms done ${JSON.stringify(d)}`.slice(
              0,
              420,
            ),
          );
        }, 2000);
      });
      return t;
    },
    [lon, lat, head],
  );
  await new Promise((r) => setTimeout(r, 60e3));
  if (process.env.WHO) console.log(await p.evaluate(() => __who.join('\n')));
  const { L, n } = await p.evaluate(() => ({ L: __hung, n: __n }));
  for (const m of [60, 150, 300, 600]) {
    const T = L.filter((q) => q[1] < m).map((q) => (q[0] - t0) / 1000).sort((x, y) => x - y); // prettier-ignore
    console.log(`${who} ${spot}: nearer than ${m} m, ${T.length} pieces, first ${T[0]?.toFixed(1)}, half ${T[T.length >> 1]?.toFixed(1)}, last ${T.at(-1)?.toFixed(1)} s`); // prettier-ignore
  }
  console.log('pictures a second', (n / 60).toFixed(0));
  await b.close();
})();
