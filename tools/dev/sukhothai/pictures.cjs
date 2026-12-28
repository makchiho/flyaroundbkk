// node tools/dev/sukhothai/pictures.cjs URL id [...] : does the page's process grow with the pictures that are being unpacked? Its size every 100 ms against how many are open
// at that moment, in the page and all workers, on a phone's page while a place comes up. The unpacked page
const { chromium, devices } = require('playwright');
const [url, ...ids] = process.argv.slice(2);
const root = new URL('../../../', require('url').pathToFileURL(__filename)).href;
// runs first in the page and in every worker
const watch = () => {
  const g = globalThis,
    cb = g.createImageBitmap;
  g.__ev = [];
  let id = 0;
  const now = () => performance.timeOrigin + performance.now();
  if (cb)
    g.createImageBitmap = (...a) => {
      const me = ++id,
        t = now();
      return cb(...a).then((o) => {
        const n = o.width * o.height * 4;
        g.__ev.push([me, t, now(), n]);
        const e = g.__ev[g.__ev.length - 1],
          c = o.close.bind(o);
        o.close = () => {
          e[4] = now();
          c();
        };
        return o;
      });
    };
  const gi = g.OffscreenCanvasRenderingContext2D?.prototype,
    w = gi?.getImageData;
  if (w)
    gi.getImageData = function (...a) {
      const t = now(),
        o = w.apply(this, a);
      g.__ev.push(['data', t, now(), o.data.byteLength, now()]);
      return o;
    };
};
const src = `(${watch})();`;
(async () => {
  const { list } = await import(root + 'js/th/list.js'), { site } = await import(root + 'js/th/site.js'); // prettier-ignore
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
  for (const id of ids) {
    const place = list.find((p) => p.id === id), go = place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z); // prettier-ignore
    const c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(); // prettier-ignore
    p.setDefaultTimeout(400e3);
    p.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
    await p.addInitScript(src);
    await p.addInitScript((src) => {
      const W = window.Worker;
      window.Worker = class extends W {
        constructor(u, o) {
          const at = new URL(u, location.href).href;
          super(URL.createObjectURL(new Blob([o?.type === 'module' ? `import ${JSON.stringify(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })))};\nself.__is=${JSON.stringify(at)};\nimport ${JSON.stringify(at)};` : `${src};self.__is=${JSON.stringify(at)};importScripts(${JSON.stringify(at)})`], { type: 'text/javascript' })), o); // prettier-ignore
        }
      };
    }, src);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw: (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore

    const fs = require('fs'),
      sys = await b.newBrowserCDPSession(),
      R = [];
    let pids = [];
    const look = async () => {
      pids = (await sys.send('SystemInfo.getProcessInfo')).processInfo.filter((q) => q.type === 'renderer').map((q) => q.id);
    };
    const iv = setInterval(() => {
        let m = 0;
        for (const n of pids)
          try {
            m = Math.max(m, +/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${n}/status`, 'utf8'))[1] / 1024);
          } catch {}
        R.push([Date.now(), m]);
      }, 100),
      i2 = setInterval(look, 1000);
    const t0 = Date.now();
    await p.goto(url);
    await p.waitForTimeout(130e3);
    clearInterval(iv);
    clearInterval(i2);
    const ev = (await Promise.all([p, ...p.workers()].map((w) => w.evaluate(() => globalThis.__ev).catch(() => []))))
      .flat()
      .filter((e) => e && e[3] > 1e6);
    const open = (t) => {
      let n = 0,
        m = 0;
      for (const [k, a, , z, c] of ev)
        if (k !== 'data' && t >= a && t <= (c ?? a + 1000)) {
          n++;
          m += z;
        }
      return [n, m / 1e6];
    };
    const by = {};
    for (const [t, m] of R) {
      if (t - t0 < 12000) continue;
      const [n] = open(t);
      (by[n] ??= []).push(m);
    }
    console.log(
      id,
      'pictures unpacked',
      ev.filter((e) => e[0] !== 'data').length,
      'MB',
      (ev.filter((e) => e[0] !== 'data').reduce((a, e) => a + e[3], 0) / 1e6).toFixed(0),
    );
    for (const [n, l] of Object.entries(by)) {
      l.sort((a, b) => a - b);
      console.log(
        '  open at once',
        n,
        ': samples',
        l.length,
        'process middle',
        l[l.length >> 1].toFixed(0),
        'most',
        l.at(-1).toFixed(0),
      );
    }
    console.log(
      '  the highest: ' +
        [...R]
          .sort((a, b) => b[1] - a[1])
          .filter((q, i, A) => A.findIndex((r) => Math.abs(r[0] - q[0]) < 3000) === i)
          .slice(0, 6)
          .map(([t, m]) => `${m.toFixed(0)} MB at ${((t - t0) / 1000).toFixed(1)} s with ${open(t)[0]} open`)
          .join('; '),
    );
    console.log(
      '  line, highest of each 2 s: ' +
        Array.from({ length: 65 }, (_, k) => {
          const q = R.filter(([t]) => t - t0 >= k * 2000 && t - t0 < k * 2000 + 2000);
          return q.length ? Math.max(...q.map((r) => r[1])).toFixed(0) : '-';
        }).join(' '),
    );
    await c.close();
  }
  await b.close();
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
