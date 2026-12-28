// How long a place takes to stand, and what the page has to do for it: on the real land, at 60 pictures a second with 4 ms of work in each, as in
// the game, but nothing is drawn (drawing in software would drown it all).
//   node tools/dev/kit/stand.mjs CHECKOUT PLACE [PLACE ...]   CHECKOUT: folder under http://localhost:8800; the middle one of three rounds.
// In each round the code of the place comes from another address, so that page and worker meet it for the first time, as a visitor does.
import { createRequire } from 'node:module';
const profile = process.argv.includes('--profile'), // where the time of steps over 8 ms goes
  [co, ...names] = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  { chromium } = createRequire(import.meta.url)('playwright'),
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // prettier-ignore
// the longest unbroken stretches of work, each with the functions of our own that were under way in it
function long({ nodes, samples, timeDeltas }) {
  const by = new Map(nodes.map((n) => [n.id, n])), up = new Map(nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id]))), R = []; // prettier-ignore
  let r = null;
  samples.forEach((id, i) => {
    if (by.get(id).callFrame.functionName === '(idle)' || by.get(id).callFrame.functionName === '(program)')
      return void (r = null);
    if (!r) R.push((r = { ms: 0, in: {} }));
    const d = timeDeltas[i] / 1000,
      seen = new Set();
    r.ms += d;
    for (let n = id; n; n = up.get(n)) {
      const f = by.get(n).callFrame, k = `${f.functionName || '?'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; // prettier-ignore
      if (!seen.has(k)) ((r.in[k] = (r.in[k] ?? 0) + d), seen.add(k));
    }
  });
  for (const r of R.sort((a, b) => b.ms - a.ms).slice(0, 5))
    console.log(`  ${r.ms.toFixed(0)} ms: ` + Object.entries(r.in).filter(([k, v]) => v > r.ms * 0.2 && !/evaluate|\(root\)|UtilityScript/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')); // prettier-ignore
}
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
  const cdp = profile && (await p.context().newCDPSession(p));
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
  }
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
  if (cdp) long((await cdp.send('Profiler.stop')).profile);
  const o = rounds[1];
  console.log(
    `${name.padEnd(16)} stands ${(o.stands / 1000).toFixed(2)} s, all near parts ${(o.all / 1000).toFixed(2)} s; page works ${o.work.toFixed(0)} ms, ${o.over} steps over 4 ms, worst ${o.worst.join(', ')}; update() at most ${o.update.toFixed(0)} ms`,
  );
  await p.close();
}
await b.close();
