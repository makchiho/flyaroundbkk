// node tools/dev/sound/memory.cjs URL on|off [stay] : what sound costs the process of a phone's page, in MB. Goes to START, to Yaowarat at night and through three
// other regions, a minute each and always on the move, twice through all of it unless `stay` is said (then only START: off, on, off again). Run once with
// `on` and once with `off`: the difference is the sound. `held`: what the desk has decoded, now and at most
const fs = require('fs');
const { chromium, devices } = require('playwright');
const [url, how = 'on', stay] = process.argv.slice(2);
const TOUR = [
  ['START', [520.5, -30], 16.5],
  ['Yaowarat', [-2292, -458], 20.5],
  ['Chiang Mai', [98.9931, 18.7877], 17.5],
  ['Patong', [98.295, 7.894], 21],
  ['Khao Yai', [101.3725, 14.4394], 6.3],
];
(async () => {
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--autoplay-policy=no-user-gesture-required',
      ],
    }),
    p = await (await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 })).newPage();
  let bad = 0;
  p.on('pageerror', (e) => bad++ < 5 && console.log('error:', e.message.slice(0, 200)));
  await p.goto(url);
  await p.waitForFunction(() => window.B?.E && document.querySelector('#load')?.classList.contains('done'), null, {
    timeout: 500000,
  });
  await p.evaluate(async () => {
    const get = (f) => import(new URL(f, document.baseURI).href),
      [{ play }, sound, desk, frame] = await Promise.all(
        ['js/play/index.js', 'js/mod/sound.js', 'js/sound/mixer.js', 'js/land/frame.js'].map(get),
      );
    Object.assign(window, { play, sound, desk, frame, most: 0 });
    setInterval(() => (window.most = Math.max(window.most, desk.count.bytes)), 500);
  });
  const { processInfo } = await (await b.newBrowserCDPSession()).send('SystemInfo.getProcessInfo'),
    page = processInfo
      .filter((q) => q.type === 'renderer')
      .map((q) => [q.id, +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${q.id}/status`, 'utf8'))[1]])
      .sort((a, b) => b[1] - a[1])[0][0],
    s = await p.context().newCDPSession(p),
    wait = (sec) => p.waitForTimeout(sec * 1000),
    // the middle of ten looks, after the rubbish has been taken out
    size = async () => {
      // (now and then the browser never answers that: then it is measured with the rubbish, and the line says so)
      const clean = await Promise.race([s.send('HeapProfiler.collectGarbage').then(() => true), wait(20)]);
      if (!clean) console.log('  not collected:');
      const L = [];
      for (let i = 0; i < 10; i++) {
        await wait(0.5);
        L.push(+/RssAnon:\s+(\d+)/.exec(fs.readFileSync(`/proc/${page}/status`, 'utf8'))[1] / 1024);
      }
      return L.sort((a, b) => a - b)[5];
    },
    tell = async (what) => {
      const took = await size();
      const q = await p.evaluate(() => {
        const o = {
          made: !!desk.ctx,
          held: +(desk.count.bytes / 1e6).toFixed(1),
          most: +(window.most / 1e6).toFixed(1),
          mode: play.mode,
        };
        window.most = 0;
        return o;
      });
      console.log(what.padEnd(26), `process ${took.toFixed(0)} MB`, JSON.stringify(q));
    },
    go = async ([, at, hour]) => {
      await p.evaluate(
        async ([at, hour]) => {
          const { E, C, ll } = window.B,
            home = Math.abs(at[0]) > 180 || at[1] < 0;
          E.setHour(hour);
          let [x, z] = home ? frame.toScene(...at) : ll(...at);
          play.enter('map');
          C.set({ x, z, y: 10, d: 300, yaw: 0.4, pit: 0.35 });
          await new Promise((r) => setTimeout(r, 4000));
          [x, z] = home ? frame.toScene(...at) : ll(...at);
          play.enter('foot', { x, z, sudden: true });
        },
        [at, hour],
      );
      await wait(12);
    },
    turn = (on) => p.evaluate((on) => sound.on(on), on);
  await wait(20);
  // is the page itself still there? (the browser also forgets long waits in it when the rubbish goes and nobody asks)
  let last = Date.now();
  const watch = setInterval(async () => {
    const t = Date.now(),
      a = await Promise.race([
        p.evaluate(() => [play.mode, Math.round(performance.now() / 1000), document.hidden]).catch((e) => e.message),
        wait(4),
      ]);
    if (a === undefined || !Array.isArray(a))
      console.log('  the page does not answer', a ?? '', Math.round((t - last) / 1000), 's since it did');
    else last = t;
  }, 15000);
  await tell('before anything');
  if (stay) {
    await go(TOUR[0]);
    await wait(60);
    await tell('START, sound off');
    await wait(30);
    await tell('START, still off');
    await turn(true);
    await wait(60);
    await tell('START, on for a minute');
    await wait(60);
    await tell('START, on for two');
    await turn(false);
    await wait(45);
    await tell('START, off again');
  } else {
    if (how === 'on') await turn(true);
    for (let round = 1; round <= +(process.env.ROUNDS ?? 2); round++)
      for (const q of TOUR) {
        await go(q);
        await wait(48);
        await tell(`${round} ${q[0]}`);
      }
  }
  console.log('errors', bad);
  clearInterval(watch);
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
