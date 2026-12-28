// NODE_PATH=$(npm root -g) node tools/dev/gulf/copies.cjs URL id[@hour][:x,z,yaw] ... : what a place itself draws in the picture of an emulated phone, by part and by
// row of copies, and how much of the rows is within the view at all. URL: the unpacked page.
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

    const out = await p.evaluate(async (id) => {
      const { E, THREE } = window.B, T = await import(new URL('js/th/index.js', document.baseURI).href), P = T.standing.get(id), show = P.look.u.uShow.value;
      const cam = E.camera, F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(P.node));
      const W = P.sheets?.copy.a, w = 8 * 0 + (P.sheets?.words || 0), L = P.sheets?.list.a, rows = [];
      const N = 12, sp = new THREE.Sphere();
      for (const g of P.pool.pages) {
        for (const e of [...g.near, ...g.far.map((f) => Object.assign(Object.create(f), { isFar: 1 }))]) {
          if (e.set) {
            const c = e.set, k = (c.seen ?? c.count)?.[e.level] || 0; // seen: only those in the picture, see pool.js
             if (!k || !F.intersectsBox(c.box)) continue;
            let seen = 0;
            for (let i = 0; i < k; i++) { const q = L[c.first * 3 + e.level * c.n + i] * N; sp.center.set(W[q], W[q + 1], W[q + 2]); sp.radius = c.span * Math.max(W[q + 4], W[q + 5], W[q + 6]); if (F.intersectsSphere(sp)) seen++; }
            rows.push([c.name + ' L' + e.level, (e.count / 3) * k, (e.count / 3) * seen]);
          } else {
            const s = show[e.k]; if (e.isFar ? s >= 1 : s <= e.level - 1 || s >= e.level + 1) continue;
            if (F.intersectsBox(e.box)) rows.push([(P.parts[e.k].name) + ' part L' + (e.isFar ? 0 : e.level), e.count / 3, e.count / 3]);
          }
        }
      }
      return rows.sort((a, b) => b[1] - a[1]);
    }, id);
    const C = out.filter((r) => / L\d$/.test(r[0]) && !/ part L/.test(r[0])), sum = (l, i) => Math.round(l.reduce((a, r) => a + r[i], 0) / 1e3);
    console.log(`\n${q}: ${sum(out, 1)}k drawn; copies ${sum(C, 1)}k, of them in view ${sum(C, 2)}k`);
    for (const r of out.slice(0, 14)) console.log('  ', r[0], (r[1] / 1e3).toFixed(1) + 'k', (r[2] / 1e3).toFixed(1) + 'k in view');
    await c.close();
  }
  await b.close();
})();
