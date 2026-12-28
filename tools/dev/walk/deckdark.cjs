// [AT='["richelieu","sail-rock"]'] node tools/dev/walk/deckdark.cjs CHECKOUT OUT.png : far jumps on to the decks of boats in a real browser. Every
// picture is written down: a jump of the camera of more than 3 m has to happen in the dark. Six pictures for each place in one sheet.
const { chromium } = require('playwright'),
  { slot, free } = require(process.env.HOME + '/thai/tools/queue.js');
const [co, out] = process.argv.slice(2);
(async () => {
  await slot(co);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } });
    p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack).slice(0, 300)));
    await p.goto(`http://localhost:8800/${co}/index.html`);
    await p.waitForSelector('#go button[data-t=walk]', { timeout: 400000, state: 'attached' });
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { timeout: 400000 });
    await p.waitForTimeout(5000);
    const shots = [];
    for (const id of JSON.parse(process.env.AT || '["richelieu","sail-rock","lotus-lake"]')) {
      await p.evaluate(async (id) => {
        const at = (n) => import(new URL(n, document.baseURI).href),
          { play } = await at('js/play/index.js'),
          F = await at('js/land/frame.js'),
          D = await at('js/play/descent.js'),
          { site } = await at('js/th/site.js'),
          E = await at('js/engine.js'),
          s = site((await at(`js/th/${id}/place.js`)).place);
        if (s) if (s) play.jump(s.E, s.N, { mode: 'foot' }); // as the menu does: the place itself says where one arrives
        const t0 = performance.now(),
          L = (window.L = []);
        window.stop?.();
        let on = true,
          last = null;
        window.stop = () => (on = false);
        window.ME = play.me;
        const look = () => {
          if (!on) return;
          const lid = document.querySelector('.h-blink.shut'),
            c = E.camera.position,
            q = { t: (performance.now() - t0) / 1000, x: c.x + F.O.x, y: c.y, z: c.z + F.O.z, on: D.active(), dark: D.dark(), lid: lid ? +getComputedStyle(lid).opacity : 0, o: F.O.x }; // prettier-ignore
          if (last && last.o === q.o) q.step = Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z);
          L.push((last = q));
          requestAnimationFrame(look);
        };
        look();
      }, id);
      const t0 = Date.now(),
        dark = () => p.evaluate(() => L.at(-1)?.dark || L.at(-1)?.lid > 0.2);
      let took = 0;
      while (Date.now() - t0 < 100000) {
        if ((took < 2 && (await dark())) || (Date.now() - t0) / 1000 > [15, 30, 45, 60, 75, 95][shots.length % 6]) {
          if (shots.length % 6 < 6) shots.push((await p.screenshot()).toString('base64'));
          if (await dark()) took++;
          if (shots.length % 6 === 0) break;
        }
        await p.waitForTimeout(150);
      }
      const r = await p.evaluate(() => {
        stop();
        const jumps = L.filter((q) => q.step > 3 && q.on).map((q) =>
          [q.t, q.step, q.dark, q.lid].map((v) => (typeof v === 'number' ? +v.toFixed(1) : v)),
        );
        return { pictures: L.length, dark: L.filter((q) => q.dark).length, most: Math.max(...L.map((q) => q.lid)), end: L.findLast((q) => q.on)?.t, jumps: jumps.slice(-8), at: [P().x, P().y, P().z] }; // prettier-ignore
        function P() {
          return window.ME;
        }
      });
      console.log(id, JSON.stringify(r));
    }
    await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(6,426px)">${shots.map((s) => `<img width=426 src="data:image/png;base64,${s}">`).join('')}`); // prettier-ignore
    await p.setViewportSize({ width: 2556, height: 240 * Math.ceil(shots.length / 6) });
    await p.screenshot({ path: out });
  } finally {
    await b.close();
    free?.();
  }
})();
