// NODE_PATH=$(npm root -g) node tools/dev/andaman/frames.cjs URL PLACE ... : sixty frames one after the other on an emulated phone, each with its triangles by pass (picture, every map with its width in metres),
// beside what E.stat.tris says. The dearest frame is one in which two maps meet. URL: the unpacked page.
const { chromium, devices } = require('playwright'),
  path = require('node:path');
const [, , url, ...ids] = process.argv;
(async () => {
  const root = path.join(__dirname, '../../..'),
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
    const F = await p.evaluate(async () => {
      const { E } = window.B, r = E.renderer, was = r.renderBufferDirect, out = []; let cur = null;
      r.renderBufferDirect = function (cam, scene, geo, m, o, g) { const a = r.info.render.triangles, t = r.getRenderTarget(); was.call(this, cam, scene, geo, m, o, g); if (!cur) return; const k = `${t ? t.width + 'x' + t.height + '#' + t.texture.id : 'screen'} ${cam.type.slice(0, 5)} ${cam.isOrthographicCamera ? Math.round(cam.right - cam.left) + ' m' : ''}`; cur[k] = (cur[k] || 0) + r.info.render.triangles - a; };
      for (let i = 0; i < 60; i++) { cur = {}; const d = E.stat.drawn; await new Promise((ok) => requestAnimationFrame(ok)); out.push([E.stat.tris, E.stat.drawn - d, cur]); }
      r.renderBufferDirect = was; return out;
    });
    for (const [t, d, c] of F) { const sum = Object.values(c).reduce((a, b) => a + b, 0); if (sum > 1000) console.log(`stat ${(t / 1e3).toFixed(0)}k, counted ${(sum / 1e3).toFixed(0)}k, drawn +${d}: ` + Object.entries(c).filter((q) => q[1] > 3000).map(([k, v]) => k + ' ' + (v / 1e3).toFixed(0) + 'k').join(' | ')); }
    await c.close();
  }
  await b.close();
})();
