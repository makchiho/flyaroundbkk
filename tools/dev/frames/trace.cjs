// What a frame in play draws, by pass and by the part that put it there: the same views on two checkouts, so that they can be laid side by side.
//   node tools/dev/frames/trace.cjs CHECKOUT OUT.json [--full] [--phone] [--frames 12] [--drive 50 (km/h, else a slow step)] [--only NAME,...]        then: trace.py OUT.json OTHER.json
// The page is opened with ?still&live&stats: nothing moves by itself, but shadow maps are kept and the mirror is drawn only for water in sight,
// as in play. Cars, people and boats differ from one time to the next.
const S = process.env.THAI || process.env.HOME + '/thai',
  { chromium } = require('playwright'),
  { slot, free } = require(S + '/tools/queue.js'),
  a = process.argv.slice(2),
  [co, out] = a,
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
process.on('exit', free);
// longitude, latitude, distance, turn, tilt, height of what is looked at, hour
const VIEWS = {
  siam: [100.5345, 13.7457, 14, 95, 4, 3, 19],
  yaowarat: [100.5095, 13.7405, 14, -60, 4, 3, 18.6],
  arun: [100.4889, 13.7437, 340, -120, 9, 34, 17.4],
  asok: [100.5605, 13.7373, 14, 130, 4, 3, 8.5],
  silom: [100.5323, 13.7287, 14, -125, 4, 3, 17],
  oldtown: [100.501, 13.7517, 16, 80, 5, 3, 10],
  ratchaprasong: [100.5398, 13.744, 420, 30, 18, 20, 10.5],
  skyline: [100.529, 13.727, 5200, -20, 14, 60, 17.9],
  flight: [100.5345, 13.7457, 120, 95, 25, 10, 17], // sixty metres up; only when asked for
};
// Yaowarat at street level, along the street and across it, by day and in the evening; only when asked for (--only street)
for (const [i, yaw] of [-60, 30, 120, -150].entries())
  for (const hour of [11, 20]) VIEWS[`street${i}_${hour}`] = [100.5095, 13.7405, 14, yaw, 4, 3, hour];
(async () => {
  await slot(co);
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    phone = a.includes('--phone'),
    ctx = await b.newContext({
      viewport: phone ? { width: 390, height: 780 } : { width: 800, height: 450 },
      isMobile: phone,
      hasTouch: phone,
    }),
    p = await ctx.newPage(),
    only = opt('only', '').split(',').filter(Boolean),
    all = {};
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
  const names = Object.keys(VIEWS).filter((n) =>
    only.length ? only.some((o) => n === o || (o === 'street' && n.startsWith(o))) : !/^(flight|street\d)/.test(n),
  );
  await p.goto(
    `http://localhost:8800/${co}/index.html?still&live&stats&n=1${a.includes('--full') ? '' : '&lite'}&at=${VIEWS[names[0]].slice(0, 6)}`,
  );
  await p.waitForFunction(() => document.title === 'ready');
  for (const n of names) {
    all[n] = await p.evaluate(
      async ({ v: [lon, lat, d, yaw, pit, y, hour], frames, go }) => {
        const { E, C, Tr } = B,
          R = Math.PI / 180,
          wait = (ms) => new Promise((r) => setTimeout(r, ms)),
          [x, z] = B.ll(lon, lat),
          { updateMods } = await import(new URL('js/mods.js', document.baseURI).href),
          { runJobs } = await import(new URL('js/hooks.js', document.baseURI).href),
          step = (dt) => (runJobs(8, E.camera.position), Tr.update(dt, E.camera.position), window.tickStill(dt));
        C.set({ x, z, y, d, yaw: yaw * R, pit: pit * R });
        E.setHour(hour);
        for (let k = 0; k < 80; k++) C.update(0.1);
        for (let k = 0; k < 600; k++) {
          updateMods(0.04, E.camera.position);
          runJobs(20, E.camera.position);
          E.stream(E.camera.position, C.t);
          await wait(20);
          if (k > 40 && !E.stat.want && E.idle()) break;
        }
        for (let k = 0; k < 8; k++) (step(1 / 30), await wait(0)); // maps and lists settle
        E.stats.report(true);
        let worst = [0, 0];
        for (let k = 0; k < frames; k++) {
          C.set({ x: x + k * go * Math.sin(-yaw * R), z: z - k * go * Math.cos(yaw * R), y, d, yaw: yaw * R, pit: pit * R });
          const i = E.renderer.info,
            was = i.autoReset;
          i.autoReset = false;
          i.reset();
          step(1 / 30);
          worst = [Math.max(worst[0], i.render.triangles), Math.max(worst[1], i.render.calls)];
          i.autoReset = was;
          await wait(0);
        }
        const play = E.stats.report(true, 400);
        // the same as a still picture draws it: every shadow map whole, the mirror always
        E.Q.keen = true;
        for (let k = 0; k < 2; k++) (step(0.001), await wait(0));
        E.Q.keen = false;
        const still = E.stats.report(true, 400);
        return { ...play, still, worst, idle: E.idle(), scale: E.Q.scale, near: E.Q.near };
      },
      { v: VIEWS[n], frames: +opt('frames', 12), go: a.includes('--drive') ? +opt('drive', 50) / 108 : 0.05 },
    );
    const { frames, idle, scale, near, still, worst, ...passes } = all[n],
      sum = (k) => Object.values(passes).reduce((s, q) => s + q[k], 0);
    console.log(n.padEnd(14), (sum('tris') / 1e6).toFixed(2) + ' M', sum('calls').toFixed(0), 'calls', idle ? '' : 'NOT AT REST', Object.entries(passes).map(([k, q]) => `${k} ${(q.tris / 1e6).toFixed(2)}/${q.calls.toFixed(0)}`).join('  ')); // prettier-ignore
    await p.screenshot({ path: out.replace(/\.json$/, '') + `.${n}.png` });
    require('fs').writeFileSync(out, JSON.stringify(all));
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
