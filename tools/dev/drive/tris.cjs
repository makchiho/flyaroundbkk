// What the vehicles add to one picture: draw calls and triangles in all its passes, by model and by distance, beside those of the whole picture
// (that total is too high: shapes drawn in stretches, js/stretch.js, are counted whole; tools/dev/fast/bench.cjs has the true one).
//   node tools/dev/drive/tris.cjs CHECKOUT [--at E,N in metres] [--yaw 0] [--hour 18] [--slim] [--top 40]
const { chromium } = require('playwright'),
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  slim = a.includes('--slim');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await b.newPage({ viewport: slim ? { width: 390, height: 664 } : { width: 960, height: 540 } });
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('PAGEERROR ' + e.message.slice(0, 300)));
  await p.goto(`http://localhost:8800/${a[0]}/index.html?still&live&n=1${slim ? '&lite' : ''}&at=100.534,13.7455,160,0,25`);
  await p.waitForFunction(() => document.title === 'ready');
  const [E, N] = opt('at', '520,-20').split(',').map(Number),
    r = await p.evaluate(
      async ([E_, N_, hour, yaw, slim]) => {
        (0, eval)(await (await fetch('tools/dev/drive/stage.js')).text());
        const F = await import(new URL('js/land/frame.js', document.baseURI).href),
          fleet = await import(new URL('js/traffic/fleet.js', document.baseURI).href);
        if (slim) B.E.Q.slim = true;
        await begin(100.534, 13.7455, 30);
        const [x, z] = F.toScene(E_, N_);
        E.setHour(hour);
        play.enter('foot', { x, z, yaw });
        for (let k = 0; k < 40; k++) (await settle(20), tick(1 / 15));
        for (let k = 0; k < 60; k++) tick(1 / 30);
        const names = new Map(),
          sum = {},
          all = { calls: 0, tris: 0 },
          R = E.renderer,
          was = R.renderBufferDirect;
        for (const k in fleet.kinds) for (const l of ['near', 'mid', 'far']) if (fleet.kinds[k][l]) names.set(fleet.kinds[k][l].m, k + ' ' + l); // prettier-ignore
        R.renderBufferDirect = function (cam, sc, g, m, o, grp) {
          const c = Math.min(grp?.count ?? 1e9, g.drawRange.count, g.index ? g.index.count : g.attributes.position?.count || 0),
            t = (c / 3) * (g.isInstancedBufferGeometry ? g.instanceCount : o.isInstancedMesh ? o.count : 1),
            q = (sum[names.get(o) || (/traffic|flow|streak|beam/.test(o.name) ? o.name : 'rest')] ??= {
              calls: 0,
              tris: 0,
              n: 0,
            });
          all.calls++;
          if (t < 1e9) all.tris += t;
          q.calls++;
          if (t < 1e9) q.tris += t;
          q.n = g.instanceCount;
          return was.call(this, cam, sc, g, m, o, grp);
        };
        E.frame(1 / 30, C.t, C.d);
        R.renderBufferDirect = was;
        return { all, sum, reach: fleet.reach };
      },
      [E, N, +opt('hour', 18), +opt('yaw', 0), slim],
    );
  const own = Object.entries(r.sum).filter(([k]) => k !== 'rest'),
    add = (l) => [l.reduce((s, q) => s + q[1].calls, 0), Math.round(l.reduce((s, q) => s + q[1].tris, 0))];
  console.log(
    'picture',
    r.all.calls,
    'calls',
    Math.round(r.all.tris),
    'triangles; vehicles',
    ...add(own),
    JSON.stringify(r.reach),
  );
  for (const l of ['near', 'mid', 'far']) console.log(l, ...add(own.filter(([k]) => k.endsWith(l))));
  for (const [k, q] of own.sort((x, y) => y[1].tris - x[1].tris).slice(0, +opt('top', 40))) console.log(k, q.calls, Math.round(q.tris), 'n', q.n); // prettier-ignore
  await b.close();
})();
