// Every order to draw while somebody walks, by who put the thing there: how many a picture, in which pass, and the milliseconds three.js takes over them.
//   NODE_PATH=$(npm root -g) node tools/dev/walk/calls.cjs URL [--at lon,lat[,yaw]] [--hour 13] [--n 600 pictures] [--desk] [--stand] [--out FILE.json]
// URL: an unpacked checkout, or all sources are one file. Nothing is really drawn (no graphics card here), so the times are the page's own work alone.
// Single calls are far shorter than what a clock in the page can tell, but over some hundred thousand of them the sum is right.
const { chromium, devices } = require('playwright'),
  fs = require('node:fs');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  flag = (k) => args.includes('--' + k) && !!args.splice(args.indexOf('--' + k), 1);
const AT = opt('at', ''),
  HOUR = opt('hour', '13'),
  N = +opt('n', 600),
  OUT = opt('out', ''),
  DESK = flag('desk'),
  STAND = flag('stand'),
  [url] = args;
(async () => {
  const br = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    c = await br.newContext(
      DESK ? { viewport: { width: 1600, height: 900 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined },
    ),
    p = await c.newPage();
  p.setDefaultTimeout(400e3);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 200)));
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype;
    window.STILL = false;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const was = G[n];
      G[n] = function (...a) {
        if (!window.STILL) was.apply(this, a);
      };
    }
  });
  await p.goto(`${url}${url.includes('?') ? '&' : '?'}stats&h=${HOUR}`, { waitUntil: 'commit' });
  await p.waitForFunction(
    () => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'),
    null,
    {
      polling: 500,
    },
  );
  await p.evaluate(async (at) => {
    window.STILL = true;
    const { play } = window.B.mods.play,
      { E } = window.B;
    if (at) {
      const [lon, lat, yaw = 0] = at.split(',').map(Number),
        { geo } = await import(new URL('js/land/frame.js', document.baseURI).href),
        [e, n] = geo(lon, lat);
      await play.jump(e, n, { mode: 'foot', yaw, found: true });
    } else play.enter('foot', { sudden: true });
    for (let i = 0; i < 200 && play.mode !== 'foot'; i++) await new Promise((r) => setTimeout(r, 200));
    const t = performance.now();
    for (let calm = 0; calm < 8 && performance.now() - t < 60000;) {
      await new Promise((r) => setTimeout(r, 250));
      calm = E.stat.want === 0 && (!E.idle || E.idle()) ? calm + 1 : 0;
    }
  }, AT);
  if (!STAND) await p.keyboard.down('KeyW');
  await p.waitForTimeout(3000);
  const got = await p.evaluate(async (n) => {
    const { renderer } = window.B.E,
      by = {},
      draw = renderer.renderBufferDirect,
      render = renderer.render;
    let frames = 0,
      whole = 0,
      deep = 0,
      last = null;
    renderer.render = function (...a) {
      const t = performance.now();
      deep++;
      render.apply(this, a);
      if (!--deep) whole += performance.now() - t;
    };
    renderer.renderBufferDirect = function (camera, scene, g, material, o, group) {
      const i = renderer.info.render,
        c0 = i.calls,
        t0 = i.triangles,
        t = performance.now();
      draw.call(this, camera, scene, g, material, o, group);
      const ms = performance.now() - t,
        screen = !scene?.isScene || camera.name === 'screen';
      const pass = screen ? 'screen' : camera.name || 'other',
        k = [
          pass,
          screen ? material.name || 'pass' : o.from || '?',
          screen ? '' : o.name || o.type,
          material.name || material.type,
        ].join('|');
      const r = (by[k] ||= [0, 0, 0, 0]);
      r[0] += i.calls - c0;
      r[1] += i.triangles - t0;
      r[2] += ms;
      if (material !== last) r[3]++;
      last = material;
    };
    await new Promise((done) => {
      const f = () => (++frames < n ? requestAnimationFrame(f) : done());
      requestAnimationFrame(f);
    });
    renderer.render = render;
    renderer.renderBufferDirect = draw;
    const { me } = window.B.mods.play.play;
    return { n: frames, whole: whole / frames, by, at: [me.x, me.z] };
  }, N);
  await br.close();
  const rows = Object.entries(got.by).map(([k, r]) => [...k.split('|'), ...r.map((v) => v / got.n)]);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ ...got, rows }));
  const sum = (L, i) => L.reduce((s, r) => s + r[i], 0);
  console.log(
    `${got.n} pictures, all of render ${got.whole.toFixed(2)} ms, orders ${sum(rows, 4).toFixed(0)}, in them ${sum(rows, 6).toFixed(2)} ms, now at ${got.at.map((v) => v.toFixed(0))}`,
  );
  const table = (title, key, most = 30) => {
    const m = new Map();
    for (const r of rows) {
      const q = m.get(key(r)) || m.set(key(r), [0, 0, 0, 0]).get(key(r));
      for (let i = 0; i < 4; i++) q[i] += r[4 + i];
    }
    console.log(`\n${title}\n   calls  k tris      ms  changes of material`);
    for (const [k, r] of [...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, most))
      if (r[0] >= 0.3)
        console.log(
          `${r[0].toFixed(1).padStart(8)}${(r[1] / 1000).toFixed(0).padStart(8)}${r[2].toFixed(3).padStart(8)}${r[3].toFixed(1).padStart(8)}  ${k}`,
        );
  };
  table('by pass', (r) => r[0]);
  table('by source', (r) => r[1], 60);
  table('by thing', (r) => [r[1], r[2], r[3], r[0]].join(' | '), 90);
})();
