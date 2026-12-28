// Copies outside the picture are not drawn (see() of js/th/kit/place.js). Is the picture the same without them, and what does it save?
//   NODE_PATH=$(npm root -g) node tools/dev/kit/insight.cjs URL PLACE [PLACE...] [--rows]     URL: the unpacked page
// An emulated phone at the arrival of each place, looking four ways. The same moment is drawn three times: as it is, as it is once more (what differs
// by itself), and with every copy within reach. Says how many points of the picture differ, and the triangles of the place in each.
const { chromium, devices } = require('playwright'),
  path = require('node:path');
const [, , url, ...ids] = process.argv.filter((a) => a !== '--rows');
(async () => {
  const root = path.resolve(__dirname, '../../..'),
    { list } = await import(root + '/js/th/list.js'),
    { site } = await import(root + '/js/th/site.js'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const id of ids) {
    const place = list.find((p) => p.id === id),
      go = place.arrive || { x: 0, z: 40, yaw: 0 },
      [E, N] = site(place).toCountry(go.x, go.z),
      c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }),
      p = await c.newPage();
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 160)));
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
    let rest = 0;
    for (let i = 0; i < 40 && rest < 3; i++) {
      await p.waitForTimeout(3000);
      rest = (await p.evaluate((n) => { const q = window.B.queue(), f = (o) => Object.keys(o).some((k) => k.startsWith(n)); return f(q.took) && !Object.entries(q.left).some(([k, v]) => k.startsWith(n) && v); }, 'th:' + id)) ? rest + 1 : 0; // prettier-ignore
    }
    const [out, rows] = await p.evaluate(
      async ([id, rows]) => {
        const list = [],
          { E, THREE } = window.B,
          T = await import(new URL('js/th/index.js', document.baseURI).href),
          P = T.standing.get(id),
          { renderer, scene, camera } = E,
          [w, h] = [390, 700],
          rt = new THREE.WebGLRenderTarget(w, h, { samples: 0 }),
          see = P.pool.see,
          base = camera.quaternion.clone(),
          up = new THREE.Vector3(0, 1, 0),
          out = [];
        const draw = () => {
          const px = new Uint8Array(w * h * 4),
            was = renderer.getRenderTarget();
          renderer.setRenderTarget(rt);
          renderer.clear();
          renderer.render(scene, camera);
          renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
          renderer.setRenderTarget(was);
          let n = 0;
          for (const g of P.pool.pages)
            for (const m of g.meshes)
              if (m) for (let i = 0; i < m._multiDrawCount; i++) n += (m._multiDrawCounts[i] / 3) * m._multiDrawInstances[i];
          return [px, n];
        };
        const differ = (a, b) => {
          let n = 0;
          for (let i = 0; i < a.length; i += 4)
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 3) n++;
          return n;
        };
        for (const turn of [0, 90, 180, 270]) {
          camera.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(up, (turn * Math.PI) / 180).multiply(base));
          camera.updateMatrixWorld();
          P.pool.see = see;
          draw();
          const [a, n] = draw(),
            [b] = draw();
          P.pool.see = null;
          const [c, all] = draw();
          out.push([turn, n, all, differ(a, b), differ(a, c)]);
          if (rows)
            for (const g of P.pool.pages)
              for (const e of g.near)
                if (e.set?.seen && e.set.count[e.level])
                  list.push(
                    `   ${turn} ${e.set.name} L${e.level}: ${e.count / 3} triangles x ${e.set.count[e.level]} -> ${e.set.seen[e.level]}`,
                  );
        }
        P.pool.see = see;
        camera.quaternion.copy(base);
        return [out, list];
      },
      [id, process.argv.includes('--rows')],
    );
    for (const [turn, n, all, self, d] of out)
      console.log(`${id} ${String(turn).padStart(3)} deg: triangles of the place ${(all / 1000).toFixed(0)}k -> ${(n / 1000).toFixed(0)}k; points that differ ${d} of 273,000 (by itself ${self})`); // prettier-ignore
    for (const r of rows) console.log(r);
    await c.close();
  }
  await b.close();
})();
