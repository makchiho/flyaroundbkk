// NODE_PATH=$(npm root -g) node tools/test/packed.cjs [DIR] : the PACKED page (tools/build.mjs) in a browser. Without DIR it is packed first.
// The other tests run on the source and cannot see what goes wrong in packing. Here every worker of the pack has to start, those that a street in
// Hat Yai needs have to answer, a hill and something at the roadside have to be there, and nothing may fail or be missing. About a minute.
const { chromium } = require('playwright'),
  { execFileSync } = require('node:child_process'),
  fs = require('node:fs'),
  http = require('node:http'),
  os = require('node:os'),
  path = require('node:path');
const NEEDED = ['js/worker.js', 'js/land/worker.js', 'js/static.js', 'js/th/roadside/worker.js', 'js/th/transit/worker.js'], // must have answered
  LONGEST = 150e3,
  TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' }; // prettier-ignore
(async () => {
  const t0 = Date.now(),
    wrong = new Set(),
    own = process.argv[2] ? null : fs.mkdtempSync(path.join(os.tmpdir(), 'packed-')),
    dir = path.resolve(process.argv[2] || path.join(own, 'dist'));
  if (own)
    execFileSync('node', [path.join(__dirname, '../build.mjs'), '--out', dir, '--link'], {
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  const server = http.createServer((q, r) => {
    const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(dir + path.sep) || !fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`,
    browser = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    });
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 320, height: 180 } });
    page.setDefaultTimeout(LONGEST);
    page.on('pageerror', (e) => wrong.add('error: ' + (e.stack || e.message).slice(0, 300)));
    page.on(
      'console',
      (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && wrong.add('console: ' + m.text().slice(0, 300)),
    );
    page.on(
      'response',
      (r) => r.status() > 399 && !/favicon/.test(r.url()) && wrong.add(r.status() + ' ' + r.url().replace(base, '')),
    );
    // who answers, and how high the land is that the land's worker sends
    await page.addInitScript(() => {
      const told = (window.told = { answers: {}, top: 0 }),
        Real = Worker;
      window.Worker = class extends Real {
        constructor(u, o) {
          super(u, o);
          const name = new URL(u, document.baseURI).pathname.slice(1);
          this.addEventListener('message', ({ data }) => {
            if (data?.err) return (told.faults ??= []).push(name + ': ' + data.err);
            told.answers[name] = (told.answers[name] || 0) + 1;
            if (name === 'js/land/worker.js')
              for (const a of Object.values(data || {}))
                if (a instanceof Float32Array)
                  for (let i = 0; i < a.length; i += 2) if (a[i] < 3000) told.top = Math.max(told.top, a[i]);
          });
        }
      };
    });
    // a street in Hat Yai, with hills behind the town, a still in the light setting
    await page.goto(base + '?still&live&lite&n=1&at=100.4740,7.0080,14,90,4,3&h=11');
    // it draws one picture and stands: from there on it is moved along here, for what is built bit by bit
    await page.waitForFunction(() => document.title === 'ready', null, { polling: 200 });
    const stands = await page.evaluate(
      async ([needed, until]) => {
        const { E, C } = window.B,
          draw = E.renderer.render,
          there = () =>
            needed.every((n) => told.answers[n]) &&
            told.top > 300 &&
            E.scene.children.some((o) => o.name === 'roadside' && o.visible && o.geometry.instanceCount > 0);
        E.renderer.render = () => {}; // nobody looks, and without a graphics card a picture takes a second
        while (!there() && performance.now() < until) {
          E.stream(E.camera.position, C.t);
          tickStill(0.016);
          await new Promise((r) => setTimeout(r, 20));
        }
        E.renderer.render = draw;
        tickStill(0.016); // and one with everything in it
        return there();
      },
      [NEEDED, LONGEST],
    );
    const seen = await page.evaluate(() => ({
      ...told,
      roadside: (window.B?.E?.scene?.children || [])
        .filter((o) => o.name === 'roadside')
        .map((o) => [o.visible, o.geometry.instanceCount]),
    }));
    for (const f of seen.faults || []) wrong.add(f);
    if (!stands) wrong.add('not all there: ' + JSON.stringify(seen));
    // every other worker of the pack: does it start at all?
    const all = fs
      .readdirSync(path.join(dir, 'js'), { recursive: true })
      .map((f) => 'js/' + f.split(path.sep).join('/'))
      .filter(
        (f) => f.endsWith('.js') && !f.startsWith('js/c/') && f !== 'js/main.js' && !f.endsWith('worklet.js') && !seen.answers[f],
      );
    const plain = await browser.newPage();
    await plain.goto(base + 'js/worker.js');
    for (const [f, e] of await plain.evaluate(
      (l) =>
        Promise.all(
          l.map(
            (u) =>
              new Promise((ok) => {
                const w = new Worker('/' + u, { type: 'module' });
                w.onerror = (e) => ok([u, e.message || 'does not load']);
                setTimeout(() => (w.terminate(), ok([u, ''])), 5000);
              }),
          ),
        ),
      all,
    ))
      if (e) wrong.add(`${f}: ${e}`);
    // and a square of Bangkok, which Hat Yai has no use for: its houses have to come out
    const city = await plain.evaluate(
      (url) =>
        new Promise((ok) => {
          const w = new Worker('/js/worker.js', { type: 'module' });
          w.onmessage = ({ data }) => data.id === '5_5' && ok(data.err || data.cells?.length || 'nothing');
          w.onerror = () => ok('does not load');
          setTimeout(() => ok('no answer'), 40000);
          fetch(url)
            .then((r) => r.arrayBuffer())
            .then((raw) => w.postMessage({ id: '5_5', url, raw }, [raw]));
        }),
      base + 'data/t5_5.png',
    );
    if (!(city > 0)) wrong.add('a square of Bangkok: ' + city);
    console.log(
      `answered: ${Object.keys(seen.answers).join(', ')}; only started: ${all.join(', ')}; highest land ${Math.round(seen.top)} m`,
    );
  } finally {
    await browser.close();
    server.close();
    if (own) fs.rmSync(own, { recursive: true, force: true });
  }
  for (const w of wrong) console.log('WRONG', w);
  console.log(wrong.size ? 'packed: FAULTS' : 'packed ok', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  process.exit(wrong.size ? 1 : 0);
})().catch((e) => (console.log('packed: FAULTS', e.message.slice(0, 400)), process.exit(1)));
