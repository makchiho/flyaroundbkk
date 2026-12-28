// node tools/dev/ground/peak.cjs ROUNDS PLACE URL URL ... : the highest moment in memory while a phone's page comes up on foot at a place (js/th/list.js), for several
// checkouts in turns, in a browser of its own each time. MB the page's process takes (VmRSS, looked at every 50 ms): the highest, when that was, and what is left at the end (SECS, 80).
// One run says little, they scatter by a hundred: compare the middles of at least five.
const { chromium, devices } = require('playwright'), fs = require('fs'); // prettier-ignore
const [rounds, id, ...urls] = process.argv.slice(2),
  root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
  secs = +(process.env.SECS || 80);
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
  const sum = new Map(urls.map((u) => [u, []]));
  for (let r = 0; r < +rounds; r++)
    for (const url of urls) {
      const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
      const p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage();
      p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
      await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
      const sys = await b.newBrowserCDPSession(),
        t0 = Date.now();
      let pids = [], top = 0, at = 0, now = 0; // prettier-ignore
      const who = async () => (pids = (await sys.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id)); // prettier-ignore
      const a = setInterval(() => who().catch(() => 0), 1000),
        c = setInterval(() => {
          now = 0;
          for (const n of pids)
            try {
              now = Math.max(now, +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${n}/status`, 'utf8'))[1] / 1024);
            } catch {} // (it has ended)
          if (now > top) [top, at] = [now, (Date.now() - t0) / 1000];
        }, 50);
      await p.goto(url, { waitUntil: 'commit' });
      await p.waitForTimeout(secs * 1000);
      clearInterval(a);
      clearInterval(c);
      sum.get(url).push(top);
      console.log(`${url} ${id}: ${top.toFixed()} MB at ${at.toFixed()} s, at the end ${now.toFixed()}`);
      await b.close();
    }
  for (const [u, l] of sum)
    console.log(`${u} middle ${middle(l).toFixed()}, ${Math.min(...l).toFixed()} to ${Math.max(...l).toFixed()} (${l.length})`);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 300)), process.exit(1)));
