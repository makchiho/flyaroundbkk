// What trains, stations, piers and airfields hold in memory, on a phone's page: node tools/dev/transit/hold.cjs [BASE] [--pc] [lon,lat ...]
// It goes from place to place in one page, 60 s at each, and lists our meshes (MB of arrays, which the card holds once more) and the sheet of letters. After the last
// place it goes far from everything and waits: what is left then was not let go. BASE: http://localhost:8800/transit/index.html
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  pc = args.includes('--pc'),
  base = args.find((a) => a.startsWith('http')) || 'http://localhost:8800/transit/index.html',
  at = args.filter((a) => /^[\d.]+,[\d.]+$/.test(a)),
  PLACES = { start: null, 'Mae Hong Son': '97.9675,19.2985', 'Hua Lamphong': '100.5171,13.7390', Nana: '100.5553,13.7405', 'Chiang Mai station': '99.0170,18.7838', 'Pak Khlong pier': '100.4965,13.7410', 'empty hills': '98.7000,16.3000' }; // prettier-ignore
if (at.length) (Object.keys(PLACES).forEach((k) => delete PLACES[k]), at.forEach((a) => (PLACES[a] = a)));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    c = await b.newContext(pc ? { viewport: { width: 1280, height: 720 } } : { ...devices['iPhone 15'], deviceScaleFactor: 1 }),
    p = await c.newPage();
  p.setDefaultTimeout(900000);
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)));
  p.on('console', (m) => (m.type() === 'error' || /transit/.test(m.text())) && console.log('LOG', m.text().slice(0, 300)));
  let first = true;
  for (const [name, ll] of Object.entries(PLACES)) {
    if (first) {
      await p.goto(`${base}?still&n=1${ll ? `&at=${ll},160,0,25` : ''}`);
      await p.waitForFunction(() => document.title === 'ready');
    }
    const r = await p.evaluate(
      async ([ll, go]) => {
        const get = (f) => import(new URL(f, document.baseURI).href),
          { play } = await get('js/play/index.js'),
          { updateMods } = await get('js/mods.js'),
          { runJobs, hooks } = await get('js/hooks.js'),
          F = await get('js/land/frame.js'),
          T = await get('js/th/transit/text.js'),
          { E, C } = B;
        const at = ll && F.toScene(...F.geo(...ll.split(',').map(Number)));
        await play.enter('foot', at ? { x: at[0], z: at[1], yaw: 0 } : { x: C.t.x, z: C.t.z, yaw: C.yaw });
        for (let t = performance.now(), k = 0; performance.now() - t < 60000; k++) {
          runJobs(4, E.camera.position);
          updateMods(1 / 30, E.camera.position);
          C.update(1 / 30);
          E.stream(E.camera.position, C.t);
          if (k % 40 === 0) tickStill(1 / 30);
          await new Promise((r) => setTimeout(r, 5));
        }
        const seen = new Set(),
          by = {};
        for (const s of [E.scene, E.shadowScene])
          s.traverse((o) => {
            if (!o.name?.startsWith('transit') || !o.geometry) return;
            for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) {
              if (!a || seen.has(a.array)) continue;
              seen.add(a.array);
              const k = o.name.replace(/ glass$/, '');
              ((by[k] ??= [0, 0]), (by[k][0] += a.array.byteLength / 1e6), (by[k][1] += o.visible ? 1 : 0));
            }
          });
        const tex = T.held?.() ?? (E.renderer.properties.get((await get('js/th/transit/skin.js')).shared.tText.value ?? {}).__webglTexture ? (2048 * 2048 * 4 * 4) / 3 : 0); // prettier-ignore
        return { by, tex: tex / 1e6, slim: E.Q.slim };
      },
      [ll, !first],
    );
    first = false;
    const all = Object.entries(r.by).sort((x, y) => y[1][0] - x[1][0]),
      sum = all.reduce((n, [, q]) => n + q[0], 0);
    console.log(
      name.padEnd(20),
      `letters ${r.tex.toFixed(1)}  meshes ${sum.toFixed(1)} in ${all.length}${r.slim ? '  (phone)' : ''}`,
    );
    console.log('   ', all.slice(0, 14).map(([k, [n, v]]) => `${k.replace('transit ', '')} ${n.toFixed(1)}${v ? '' : '*'}`).join(', '), ' (*: not in sight)'); // prettier-ignore
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
