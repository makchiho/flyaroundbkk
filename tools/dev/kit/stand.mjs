// How long a place takes to stand, and what the page has to do for it: on the real land, at 60 pictures a second with 4 ms of work in each, as in
// the game, but nothing is drawn (drawing in software would drown it all).
//   node tools/dev/kit/stand.mjs CHECKOUT PLACE [PLACE ...]   CHECKOUT: folder under http://localhost:8800; the middle one of three rounds.
// In each round the code of the place comes from another address, so that page and worker meet it for the first time, as a visitor does.
import { createRequire } from 'node:module';
const [co, ...names] = process.argv.slice(2),
  { chromium } = createRequire(import.meta.url)('playwright'),
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
for (const name of names) {
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  p.setDefaultTimeout(150000);
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  p.on('console', (m) => /^(place|job)/.test(m.text()) && console.log(m.text().slice(0, 300)));
  const own = `**/${co}/js/th/${name}/index.js`,
    shim = `export { place } from './place.js'; export const build = (P) => void P.part('box', (g) => g.box(0, 0, 0, 1, 1, 1));`;
  await p.route(own, (r) => r.fulfill({ contentType: 'text/javascript', body: shim }));
  await p.route('**/round*/**', (r) =>
    r.continue({
      url: r
        .request()
        .url()
        .replace(/round\d/, co),
    }),
  );
  await p.goto(`http://localhost:8800/${co}/js/th/view.html?place=${name}&land=1&load=1&quick&empty`);
  await p.waitForFunction(() => document.title === 'ready' || document.title === 'failed');
  const rounds = await p.evaluate(async (name) => {
    const at = location.pathname.replace(/js\/th.*/, ''),
      { Place } = await import(at + 'js/th/kit/place.js'),
      { runJobs, jobs } = await import(at + 'js/hooks.js'),
      out = [];
    window.P.end();
    for (let i = 0; i < 3; i++) {
      while (jobs.length) runJobs(50);
      await new Promise((r) => setTimeout(r, 500));
      const t0 = performance.now(), far = `../../../round${i}/js/th/${name}`, { place, build } = await import(`/round${i}/js/th/${name}/index.js`), o = { stands: 0, all: 0, work: 0, jobs: [], pictures: [] }, P = (window.P = new Place({ ...place, id: far })); // prettier-ignore
      P.people = () => {};
      const eye = { x: P.at[0] + 5, y: P.y0 + 2, z: P.at[1] + 25 };
      P.begin(build);
      while (!P.idle || jobs.length) {
        const t = performance.now();
        P.update(0.0166, eye, t / 1000);
        o.pictures.push(performance.now() - t);
        while (jobs.length && performance.now() - t < 4) {
          const s = performance.now();
          runJobs(0.0001, eye);
          const d = performance.now() - s;
          o.work += d;
          o.jobs.push([d, P.state]);
        }
        if (!o.stands && P.state === 'on') o.stands = performance.now() - t0;
        await new Promise((r) => setTimeout(r, Math.max(1, 16.6 - (performance.now() - t))));
        if (performance.now() - t0 > 30000) break;
      }
      o.all = performance.now() - t0;
      o.worst = o.jobs.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([d, s]) => d.toFixed(0) + (s === 'on' ? '' : ' before'));
      o.over = o.jobs.filter((j) => j[0] > 4).length;
      o.update = Math.max(...o.pictures);
      out.push(o);
      P.end();
    }
    return out.sort((a, b) => a.all - b.all);
  }, name); // prettier-ignore
  const o = rounds[1];
  console.log(
    `${name.padEnd(16)} stands ${(o.stands / 1000).toFixed(2)} s, all near parts ${(o.all / 1000).toFixed(2)} s; page works ${o.work.toFixed(0)} ms, ${o.over} steps over 4 ms, worst ${o.worst.join(', ')}; update() at most ${o.update.toFixed(0)} ms`,
  );
  await p.close();
}
await b.close();
