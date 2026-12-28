// Triangles of the figures close by, on a phone on foot at three corners of Siam: node tools/dev/heads/count.cjs CHECKOUT[,CHECKOUT] [--hour 13] [--secs 40] [--out DIR]
// For each corner over so many seconds: triangles of the passers-by with a body of their own (middle, most), how many they are, how many metres off the farthest of them is,
// how many of those who could have one within 8 m do not (the crowd's figure does), and the player: triangles in the picture, in the shadow, metres from the lens.
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  HOUR = +opt('hour', 13),
  SECS = +opt('secs', 40),
  OUT = opt('out', null);
(async () => {
  for (const co of args[0].split(',')) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
      p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage();
    p.setDefaultTimeout(400e3);
    p.on('pageerror', (e) => console.log('ERROR', co, e.message.slice(0, 200)));
    await p.goto(`http://localhost:8800/${co}/index.html?live&n=1&at=100.534,13.7455,160,0,25`);
    await p.waitForFunction(() => window.B?.mods?.play && window.B.E?.idle?.());
    for (const [i, [x, z, yaw]] of [
      [-1876.2, 568.2, -95.8],
      [-1732.6, 563.4, 166.3],
      [-1937, 422, 60],
    ].entries()) {
      const r = await p.evaluate(
        async ([x, z, yaw, hour, secs]) => {
          const at = (f) => import(new URL(f, document.baseURI).href),
            { play } = window.B.mods.play,
            { E } = window.B,
            { toCountry } = await at('js/land/frame.js'),
            { folk } = await at('js/th/folk/index.js'),
            { everyone } = await at('js/play/hero/draw.js'),
            wait = (ms) => new Promise((r) => setTimeout(r, ms)),
            [e, n] = toCountry(x, z);
          await play.jump(e, n, { mode: 'foot', yaw: (yaw * Math.PI) / 180, found: true });
          for (let k = 0; k < 200 && play.mode !== 'foot'; k++) await wait(200);
          E.setHour(hour);
          for (let k = 0, calm = 0; k < 160 && calm < 8; k++) {
            await wait(250);
            calm = E.stat.want === 0 && E.idle() && folk.close && !folk.stats().waiting ? calm + 1 : 0;
          }
          const rows = [],
            t0 = performance.now();
          while (performance.now() - t0 < secs * 1000) {
            await wait(500);
            if (!folk.close) continue;
            const here = folk.close.places.filter((q) => q.who && q.t > 0),
              who = new Set(here.map((q) => q.who)),
              me = [...everyone].find((f) => f.mine),
              c = E.camera.position,
              m = me?.root.elements;
            rows.push({
              tris: Math.round(here.reduce((s, q) => s + q.tris, 0)),
              people: who.size,
              far: Math.max(0, ...[...who].map((p) => p.far)),
              left: [...folk.minds].filter((p) => p.fit && !who.has(p) && p.far < 8).length,
              me:
                me?.meshes.map((o) => Math.round(o.geometry.index.count / 3)).join('/') +
                ' at ' +
                Math.hypot(m[12] - c.x, m[13] + 1 - c.y, m[14] - c.z).toFixed(1),
            });
          }
          const mid = (k) => rows.map((r) => r[k]).sort((a, b) => a - b),
            say = (k) => [mid(k)[rows.length >> 1], mid(k).at(-1)].map((v) => +v.toFixed(1));
          return {
            samples: rows.length,
            tris: say('tris'),
            people: say('people'),
            far: say('far'),
            'without, within 8 m': say('left'),
            me: rows.at(-1)?.me,
          };
        },
        [x, z, yaw, HOUR, SECS],
      );
      console.log(co, 'corner', i + 1, JSON.stringify(r));
      if (OUT) await p.screenshot({ path: `${OUT}/${co}-${HOUR}-${i + 1}.png` });
    }
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
