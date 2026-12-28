// NODE_PATH=$(npm root -g) node tools/dev/chiangmai/table.cjs URL OUT.json [id[#x,z,yaw,y][@hour[/weekday]] ...] : a table of places as a phone meets them. Each
// place gets a page of its own that begins at its gate. Seconds until the page is up, until the place stands, triangles and draw calls of one picture
// once all is there, the page's process at its highest and at rest, and which part drew the triangles. URL with ?stats. Pictures: OUT-id.png
// Needs th/half (tools/half.py), else the MB are too high. TOP=20: so many rows of parts. DESK=1: as a computer.
const fs = require('fs'),
  { chromium, devices } = require('playwright'),
  [url, out, ...ids] = process.argv.slice(2);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js'),
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    cdp = await b.newBrowserCDPSession(),
    all = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : {};
  if (!(await fetch(new URL('th/half/g0.webp', url)).catch(() => ({}))).ok) console.log('no th/half: the MB are too high');
  const rss = async () => {
    let m = 0;
    for (const r of (await cdp.send('SystemInfo.getProcessInfo')).processInfo)
      if (r.type === 'renderer') try { m = Math.max(m, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${r.id}/status`, 'utf8'))?.[1] || 0) / 1024); } catch {} // prettier-ignore
    return m;
  };
  for (const q of ids) {
    const [name, when = ''] = q.split('@'), [id, spot] = name.split('#'), [hour, day] = when.split('/'), place = list.find((o) => o.id === id); // prettier-ignore
    const c = await b.newContext(process.env.DESK ? { viewport: { width: 1440, height: 810 } } : { ...devices['iPhone 14'], defaultBrowserType: undefined }), p = await c.newPage(), wrong = new Set(); // prettier-ignore
    p.setDefaultTimeout(240e3);
    p.on('pageerror', (e) => wrong.add(e.message.slice(0, 160)));
    const at = spot?.split(',').map(Number), go = at ? { x: at[0], z: at[1], yaw: at[2], y: at[3] || 0 } : place.arrive || { x: 0, z: 40, yaw: 0 }, [E, N] = site(place).toCountry(go.x, go.z), yaw = (((place.yaw || 0) + (go.yaw || 0)) * Math.PI) / 180; // prettier-ignore
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E, N, up: 0, yaw, pit: 0.1, d: 100, v: 0, hour: +(hour || 16.5), tries: 0 })); // prettier-ignore
    if (day) await p.addInitScript((day) => { const was = Date.prototype.getUTCDay, more = day - was.call(new Date(Date.now() + 7 * 3600e3)) + 7; Date.prototype.getUTCDay = function () { return (was.call(this) + more) % 7; }; }, +day); // prettier-ignore
    let peak = 0;
    const watch = setInterval(async () => (peak = Math.max(peak, await rss().catch(() => 0))), 300), t0 = Date.now(), s = () => Math.round((Date.now() - t0) / 1000); // prettier-ignore
    try {
      await p.goto(url);
      await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 });
      const up = s();
      const left = () => p.evaluate((n) => { const Q = window.B.queue(), f = (o, g) => Object.entries(o).filter(([k]) => k.startsWith(n)).reduce((a, [, v]) => a + g(v), 0); return [f(Q.took, (v) => v[1]), f(Q.left, (v) => v)]; }, 'th:' + id); // prettier-ignore
      let rest = 0, stood = 0; // prettier-ignore
      while (rest < 4 && s() < 200) {
        await p.waitForTimeout(1500);
        const [done, more] = await left();
        rest = done && !more ? rest + 1 : 0;
        if (rest === 1) stood = s();
      }
      // the way visitors of a place arrive
      await p.evaluate(([E, N, yaw, id, y]) => { const { play, toScene } = window.B.mods.play, [x, z] = toScene(E, N); play.enter('foot', { x, z, yaw, spot: { id, y } }); }, [E, N, yaw, id, (go.y || 0) + 0.1]); // prettier-ignore
      await p.waitForTimeout(process.env.DESK ? 90000 : 25000); // the camera glides down to who arrives, slowly without a graphics card
      const r = await p.evaluate(async (top) => {
        window.B.E.stats?.report(true);
        await new Promise((r) => setTimeout(r, 12000));
        const R = window.B.E.stats?.report(true, top) || {}, S = window.B.E.stat;
        return { frames: R.frames, R, calls: S.calls, tris: S.tris };
      }, +(process.env.TOP || 14));
      const now = await rss();
      await p.screenshot({ path: `${out.replace(/\.json$/, '')}-${name.replace(/[#,]/g, '_')}.png`, timeout: 200e3 });
      all[q] = { up, stood, peak: Math.round(peak), now: Math.round(now), calls: r.calls, tris: r.tris, report: r.R, wrong: [...wrong] };
      fs.writeFileSync(out, JSON.stringify(all));
      console.log(q, `up ${up} s, stands ${stood || '?'} s, ${r.calls} calls, ${(r.tris / 1e6).toFixed(2)} M, ${Math.round(peak)} MB at most, ${Math.round(now)} now`, [...wrong].join(' | ')); // prettier-ignore
    } catch (e) {
      console.log(q, 'FAIL', e.message.slice(0, 200));
    }
    clearInterval(watch);
    await c.close();
  }
  await b.close();
  console.log('DONE');
})();
