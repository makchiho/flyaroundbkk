// NODE_PATH=$(npm root -g) node tools/dev/gulf/frame-split.cjs URL id[@hour][:x,z,yaw] ... : what one frame at a place consists of, on an emulated phone (PC=1: computer):
// triangles and draw calls by pass (picture, shadow maps, mirror) and by thing. URL: the unpacked page, whose objects have their names.
const { chromium, devices } = require('playwright'),
  path = require('node:path');
const [, , url, ...ids] = process.argv;
(async () => {
  const root = path.resolve(__dirname, '../../..'),
    { list } = await import(root + '/js/th/list.js'),
    { site } = await import(root + '/js/th/site.js'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const q of ids) {
    const [head, spot] = q.split(':'), [id, hour = 10] = head.split('@'), place = list.find((p) => p.id === id), S = site(place), go = place.arrive || { x: 0, z: 40, yaw: 0 }; // prettier-ignore
    const [x, z, yaw] = spot ? spot.split(',').map(Number) : [go.x, go.z, go.yaw || 0],
      [E, N] = S.toCountry(x, z),
      c = await b.newContext(process.env.PC ? { viewport: { width: 1000, height: 562 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined }), // prettier-ignore
      p = await c.newPage();
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 160)));
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + yaw) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: +hour, tries: 0 })); // prettier-ignore
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
    let rest = 0;
    for (let i = 0; i < 60 && rest < 4; i++) {
      await p.waitForTimeout(3000);
      rest = (await p.evaluate((n) => { const q = window.B.queue(), f = (o) => Object.keys(o).some((k) => k.startsWith(n)); return f(q.took) && !Object.entries(q.left).some(([k, v]) => k.startsWith(n) && v); }, 'th:' + id)) ? rest + 1 : 0; // prettier-ignore
    }
    const rows = await p.evaluate(async () => {
      const { E } = window.B, r = E.renderer, was = r.renderBufferDirect, sum = new Map(); // prettier-ignore
      let frames = 0;
      const tick = () => frames++;
      r.renderBufferDirect = function (cam, scene, geo, m, o, group) {
        const a = r.info.render.triangles, c = r.info.render.calls, t = r.getRenderTarget(); // prettier-ignore
        was.call(this, cam, scene, geo, m, o, group);
        const to = !t ? 'screen' : t.texture?.name || `${t.width}x${t.height}`,
          key = `${to} | ${o.name || o.parent?.name || m.name || o.type}`,
          s = sum.get(key) || [0, 0];
        s[0] += r.info.render.triangles - a;
        s[1] += r.info.render.calls - c;
        sum.set(key, s);
      };
      const n0 = E.stat.drawn;
      await new Promise((ok) => setTimeout(ok, 9000));
      r.renderBufferDirect = was;
      const n = Math.max(1, E.stat.drawn - n0);
      return [n, [...sum].map(([k, [a, c]]) => [k, a / n, c / n]).filter((q) => q[1] > 500 || q[2] >= 1).sort((a, b) => b[1] - a[1])];
    });
    const all = rows[1].reduce((a, q) => a + q[1], 0);
    console.log(`\n${q}: mean of ${rows[0]} frames, ${(all / 1e3).toFixed(0)}k triangles, ${rows[1].reduce((a, q) => a + q[2], 0).toFixed(0)} calls`);
    for (const [k, t, n] of rows[1].slice(0, +process.env.TOP || 14)) console.log(`  ${(t / 1e3).toFixed(1).padStart(7)}k ${n.toFixed(1).padStart(6)}  ${k}`);
    await c.close();
  }
  await b.close();
})();
