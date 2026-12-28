// node tools/dev/sukhothai/draws.cjs URL [id ...] : who draws what in one frame of a phone's page, on foot where one arrives at a place: draw calls and thousands
// of triangles by the name of the thing and the pass (camera) it is drawn for. The unpacked page. HOUR=19: at that hour
const { chromium, devices } = require('playwright');
const [url, ...ids] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 }),
    p = await c.newPage(),
    base = new URL('.', url).pathname;
  p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
  await p.goto(url);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'), null, { timeout: 500000 }); // prettier-ignore
  for (const id of ids) {
    const r = await p.evaluate(
      async ([base, id, hour]) => {
        const get = (f) => import(base + f), { play } = await get('js/play/index.js'), T = await get('js/th/index.js'), H = await get('js/hooks.js'), { site } = await get('js/th/site.js'), { toScene } = await get('js/land/frame.js'); // prettier-ignore
        const wait = (ms) => new Promise((r) => setTimeout(r, ms)), { E, C } = window.B, q = T.places.find((q) => q.id === id), s = site(q), a = q.arrive ?? { x: 0, z: 30, yaw: 0 }; // prettier-ignore
        window.__jobs ??= setInterval(() => H.runJobs(60, E.camera.position), 80);
        if (hour) E.setHour(+hour);
        play.enter('map');
        const go = () => toScene(...s.toCountry(a.x, a.z));
        let [x, z] = go();
        C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
        await wait(1500);
        [x, z] = go();
        play.enter('foot', { x, z, yaw: ((a.yaw ?? 0) * Math.PI) / 180 - s.turn, sudden: true });
        for (let i = 0; i < 500 && !(T.standing.get(id)?.state === 'on' && !T.standing.get(id).rough); i++) await wait(500);
        await wait(25000);
        const R = E.renderer, was = R.renderBufferDirect, D = new Map(), info = R.info.render; // prettier-ignore
        const name = (o) => { let n = ''; for (let q = o; q && !n; q = q.parent) n = q.name; return n || o.material?.name || (o.type + ' ' + (o.material?.type ?? '') + ' ' + Object.keys(o.geometry?.attributes ?? {}).join(' ') + ' x' + (o.count ?? 1) + ' #' + o.renderOrder); }; // prettier-ignore
        let frame = 0;
        R.renderBufferDirect = function (cam, scene, g, m, o, group) {
          const t = info.triangles, k = info.calls; // prettier-ignore
          was.call(this, cam, scene, g, m, o, group);
          const pass = cam === E.camera ? 'eye' : cam.isOrthographicCamera ? 'shadow' : 'other', key = pass + ' ' + name(o); // prettier-ignore
          const e = D.get(key) ?? D.set(key, [0, 0]).get(key);
          e[0] += info.calls - k;
          e[1] += info.triangles - t;
        };
        const n0 = info.frame, t0 = performance.now(); // prettier-ignore
        while (frame < 8 && performance.now() - t0 < 60000) (await new Promise(requestAnimationFrame), frame++);
        R.renderBufferDirect = was;
        // the pieces of the place itself that the eye sees: triangles by part and level
        const T3 = await import('three'), P = T.standing.get(id), cone = new T3.Frustum(), own = {}; // prettier-ignore
        cone.setFromProjectionMatrix(
          new T3.Matrix4().multiplyMatrices(E.camera.projectionMatrix, E.camera.matrixWorldInverse).multiply(P.node),
        );
        const show = P.look.u.uShow.value, seen = (e, k, name) => { if (k && cone.intersectsBox(e.set ? e.set.box : e.box)) own[name] = (own[name] ?? 0) + (e.count / 3) * k; }; // prettier-ignore
        const named = (e) => P.parts.find((p) => p.k === e.k)?.name ?? '?';
        for (const g of P.pool.pages) {
          for (const e of g.near) if (e.set) seen(e, e.set.count[e.level], e.set.c?.name ?? P.sets.find((c) => c === e.set || c.stretch?.includes?.(e))?.name ?? 'copies'); else if (show[e.k] > e.level - 1 && show[e.k] < e.level + 1) seen(e, 1, named(e) + ' ' + e.level); // prettier-ignore
          for (const e of g.far) if (show[e.k] < 1) seen(e, 1, 'far ' + named(e));
        }
        return { own: Object.entries(own).sort((a, b) => b[1] - a[1]), frame, n: info.frame - n0, stat: [E.stat.calls, E.stat.tris], rows: [...D].map(([k, v]) => [k, v[0] / frame, v[1] / frame]).sort((a, b) => b[2] - a[2]) }; // prettier-ignore
      },
      [base, id, process.env.HOUR],
    );
    const all = r.rows.reduce((a, q) => [a[0] + q[1], a[1] + q[2]], [0, 0]);
    console.log(`${id}: ${all[0].toFixed(0)} calls, ${(all[1] / 1e3).toFixed(0)}k a frame (last frame says ${r.stat})`);
    for (const pass of ['eye', 'shadow', 'other']) { const L = r.rows.filter((q) => q[0].startsWith(pass)); console.log(`  ${pass}: ${L.reduce((a, q) => a + q[1], 0).toFixed(0)} calls, ${(L.reduce((a, q) => a + q[2], 0) / 1e3).toFixed(0)}k`); } // prettier-ignore
    for (const [k, n, t] of r.rows.slice(0, 30))
      console.log(`    ${k.slice(0, 110).padEnd(34)} ${n.toFixed(1).padStart(6)} ${(t / 1e3).toFixed(1).padStart(7)}k`);
    console.log(
      '  its own: ' +
        r.own
          .slice(0, 26)
          .map(([k, n]) => `${k} ${(n / 1000).toFixed(1)}k`)
          .join(', '),
    );
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
