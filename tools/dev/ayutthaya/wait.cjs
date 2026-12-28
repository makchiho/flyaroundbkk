// NODE_PATH=$(npm root -g) node tools/dev/ayutthaya/wait.cjs URL id ... : somebody on a phone goes to a place through the menu: what does it wait for? Seconds since
// the jump at which its land has come, its making begins, the smith has read it, it stands, the veil goes, and all that can be seen from there is done;
// and the milliseconds and pieces of work that each part of the page has had until it stood and until it was done. URL: the unpacked page
const { chromium, devices } = require('playwright');
const [url, ...ids] = process.argv.slice(2);
(async () => {
  const root = new URL('../../../', require('url').pathToFileURL(__filename)).href,
    { list } = await import(root + 'js/th/list.js'),
    { site } = await import(root + 'js/th/site.js');
  for (const id of ids) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
      p = await (await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined })).newPage(),
      place = list.find((q) => q.id === id),
      s = site(place),
      go = place.arrive || { x: 0, z: 0 };
    p.setDefaultTimeout(400e3);
    await p.addInitScript((n) => sessionStorage.setItem('city-back', n), JSON.stringify({ mode: 'foot', E: 2600, N: 60000, up: 0, yaw: 0, pit: 0.1, d: 100, v: 0, hour: 10, tries: 0 })); // prettier-ignore
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done') && window.B, null, { polling: 500 });
    await p.waitForTimeout(20000);
    const r = await p.evaluate(
      async ([id, E, N, gate]) => {
        const at = (n) => import(new URL(n, document.baseURI).href),
          { play } = await at('js/play/index.js'),
          { Place } = await at('js/th/kit/place.js'),
          { standing, away, places } = await at('js/th/index.js'),
          { land } = await at('js/land/index.js'),
          { O } = await at('js/land/frame.js'),
          EN = await at('js/engine.js'),
          { hooks } = await at('js/hooks.js'),
          P = Place.prototype,
          log = [],
          q0 = B.queue().took;
        let t0 = performance.now(), frames = 0, long = 0, last = t0; // prettier-ignore
        const now = () => +((performance.now() - t0) / 1000).toFixed(1),
          say = (what) => log.push([now(), what]);
        for (const k of ['begin', 'adopt', 'stand', 'reveal', 'end']) {
          const was = P[k];
          P[k] = function (...a) {
            say(`${this.id.replace('th:', '')} ${k}`);
            return was.apply(this, a);
          };
        }
        const cost = () => {
          const q = B.queue();
          return { had: Object.entries(q.took).map(([k, [ms, n]]) => [k, ms - (q0[k]?.[0] ?? 0), n - (q0[k]?.[1] ?? 0)]).filter((r) => r[1] > 30).sort((a, b) => b[1] - a[1]).slice(0, 9), left: q.left }; // prettier-ignore
        };
        const spec = places.find((q) => q.id === id), out = {}; // prettier-ignore
        play.jump(E, N, { mode: 'foot' });
        const veiled = () => [...document.querySelectorAll('[role=status]')].filter((e) => +getComputedStyle(e).opacity > 0.05 && e.textContent.trim()).map((e) => e.textContent.trim())[0]; // prettier-ignore
        let word = null, ready = false, stage = null, lands = null; // prettier-ignore
        while (now() < 170 && !out.done) {
          await new Promise(requestAnimationFrame);
          const n = performance.now();
          (frames++, (long = Math.max(long, n - last)), (last = n));
          const w = veiled() ?? '';
          if (w !== word) say('words: ' + (word = w));
          const fine = [[E, N], gate].map(([e, n]) => (land.ready(e - O.x, -n - O.z) ? 'fine' : 'coarse')).join(', '); // prettier-ignore
          if (fine !== ready) say('land at its middle and where one arrives: ' + (ready = fine));
          const o = standing.get(id);
          const how = o ? `${o.rough ? 'rough' : 'fine'} ${o.state}${o.waits ? ', models to ask for: ' + o.waits : ''}` : 'none';
          if (how !== stage) say('it is: ' + (stage = how));
          if (hooks.landing !== lands) say('landing: ' + (lands = hooks.landing));
          if (!out.stands && o?.state === 'on' && !o.rough) ((out.stands = now()), (out.then = cost()), (out.frames = frames));
          if (o?.idle && !o.rough) ((out.done = now()), (out.end = cost()));
        }
        return { log, out, frames, long: Math.round(long), away: Math.round(away(spec, EN.camera.position)) };
      },
      [id, s.E, s.N, s.toCountry(go.x, go.z)],
    );
    console.log('==', id, 'stands', r.out.stands, 's, done', r.out.done, 's;', r.frames, 'pictures, the longest', r.long, 'ms');
    for (const [t, w] of r.log) console.log('  ', t, w);
    for (const k of ['then', 'end']) if (r.out[k]) console.log('  ', k, JSON.stringify(r.out[k]));
    await b.close();
  }
})().catch((e) => (console.log('FAIL', e.message.slice(0, 400)), process.exit(1)));
