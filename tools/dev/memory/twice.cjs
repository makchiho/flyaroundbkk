// node tools/dev/memory/twice.cjs URL [block,block ...] : builds each block of the district from Siam to Ploenchit, and Silom, Asok and the Elephant Building, takes it
// down and builds it again. On phones that happens on every journey out of Bangkok, so the second must be the first to the last corner, and the lists all blocks share
// (places, parts, signs, lamps, pools of light, screens, styles, drawings) must come back to the same length: | before | built | taken down | built again
// URL: http://localhost:8800/NAME/index.html
const { chromium, devices } = require('playwright');
const SITES = ['silom', 'asok', 'elephant'];
const [url, some] = process.argv.slice(2);
const names = some?.split(',') || [
  'square',
  'paragon',
  'pathum',
  'central',
  'erawan',
  'mbk',
  'gaysorn',
  'chidlom',
  'ploenchit',
  ...SITES,
];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
    p = await (await b.newContext({ ...devices['iPhone 15'], deviceScaleFactor: 1 })).newPage();
  let bad = 0;
  p.setDefaultTimeout(580000);
  const err = (t) => (bad++, console.log('ERROR', t.slice(0, 400)));
  p.on('pageerror', (e) => err(e.stack));
  p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && err(m.text()));
  await p.goto(url + '?still&blocks=none&sites=none&t=14&at=100.5345,13.7462,160,30,25');
  await p.waitForFunction(() => document.title === 'ready');
  for (const name of names) {
    const [same, counts] = await p.evaluate(
      async ([name, site]) => {
        const get = (f) => import(new URL('js/' + f, document.baseURI).href),
          { hero, raise } = await get('hero/index.js'),
          { Kit } = await get('hero/kit.js'),
          { jobs, from } = await get('hooks.js'),
          data = await (await get('hero/list.js')).heroData(),
          make = (await get(site ? `lm/${name}/index.js` : `hero/${name}.js`)).default,
          { field, signs, styles } = hero.sys,
          of = 'twice ' + name,
          count = () =>
            [field.sites, [...field.pools], signs.rows, signs.points, signs.pools, signs.screens, styles.list, signs.atlas.prints].map((l) => l.length).join(' '), // prettier-ignore
          hash = (a) => {
            let x = 2166136261;
            for (const v of new Uint8Array(a.buffer, a.byteOffset, a.byteLength)) x = Math.imul(x ^ v, 16777619);
            return x >>> 0;
          };
        const build = () => {
          const k = (hero.kits[name] = new Kit(name, data[name] || [], hero.sys)),
            finish = k.finish;
          let is = '';
          k.finish = function () {
            is = JSON.stringify([
              this.solids.map((q) => q.map(hash)),
              ['rows', 'points', 'pools'].map((l) => hash(new Float32Array(this.held[l].flat()))),
              [this.walls.n, this.sites.length, this.grove.length],
            ]);
            return finish.call(this);
          };
          from(of, () => raise(k, make));
          for (let i; (i = jobs.findIndex((j) => j.of === of)) >= 0;) {
            const [j] = jobs.splice(i, 1);
            from(of, j.f);
          }
          return is;
        };
        const all = [count()],
          is = build();
        all.push(count());
        hero.kits[name].fall();
        all.push(count());
        const again = build();
        all.push(count());
        hero.kits[name].fall();
        return [is && is === again, all];
      },
      [name, SITES.includes(name)],
    );
    // taken down: no places, signs or lights of it are left; built again: as many of everything as the first time
    const cut = (s) => s.split(' '),
      [before, built, down, again] = counts.map(cut),
      even = built.join() === again.join() && [0, 2, 3, 4, 5].every((i) => down[i] === before[i]);
    if (!same || !even) bad++;
    console.log(same && even ? 'ok  ' : 'BAD ', name.padEnd(10), same ? '' : 'the second is another', '|', counts.join(' | '));
  }
  await b.close();
  console.log(bad ? 'FAIL' : 'twice ok');
  process.exit(bad ? 1 : 0);
})();
