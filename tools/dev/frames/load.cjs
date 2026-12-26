// node tools/dev/frames/load.cjs CHECKOUT OUT.png [--mbit 20] [--ms 40] [--at query] [--phone] [--slow 4, so many times slower a processor] [--profile] [--after 30, seconds, one more look]: the first visit on a line of so many megabits.
// Lists what comes down before the city is on show and takes a picture after 2, 5 and 15 s and when it is. The line is slowed down, the graphics
// card is not a real one: the moment of being on show swings from 40 to 130 s with the same files. What can be compared is `spent` and `stood` (the
// page's own count, js/main.js), when a file is asked for, and with --profile what the page's scripts work on until the city is on show.
const S = process.env.THAI || process.env.HOME + '/thai',
  { chromium } = require('playwright'),
  { slot, free } = require(S + '/tools/queue.js');
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  [co, out] = a,
  mbit = +opt('mbit', 20);
process.on('exit', free);
// texts come packed, as from a real host; one difference stays: that sends any number of files at once, this six
const fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  root = fs.realpathSync(path.join(S, co)),
  TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', wasm: 'application/wasm' }, // prettier-ignore
  packed = new Map(),
  L = [], // everything asked for, by workers too, which the browser would neither count nor slow down
  line = []; // what is on its way: all share the megabits
let t0 = 0,
  last = 0;
const now = () => (performance.now() - (t0 ||= performance.now())) / 1000;
setInterval(() => {
  const t = performance.now();
  let left = (Math.min(t - last, 100) / 1000) * mbit * 125000;
  last = t;
  while (left > 0 && line.length) {
    const q = line.shift(),
      n = Math.min(left, 16384, q.body.length - q.at) | 0 || 1;
    q.res.write(q.body.subarray(q.at, q.at + n));
    left -= n;
    if ((q.at += n) < q.body.length) line.push(q);
    else (q.res.end(), (q.l.to = now()));
  }
}, 4);
const server = require('http').createServer((q, res) => {
  const name = path.normalize(decodeURIComponent(q.url.replace(/[?#].*/, ''))),
    file = path.join(root, name === '/' ? 'index.html' : name),
    kind = file.split('.').pop();
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
    return res.writeHead(404).end();
  const text = ['html', 'js', 'css', 'json', 'svg'].includes(kind);
  let body = packed.get(file) || fs.readFileSync(file);
  if (text && !packed.has(file)) packed.set(file, (body = zlib.gzipSync(body)));
  const l = { url: name.slice(1), from: now(), bytes: body.length };
  L.push(l);
  setTimeout(() => {
    res.writeHead(200, { 'content-type': TYPE[kind] || 'application/octet-stream', 'content-length': body.length, 'cache-control': 'max-age=600', ...(text && { 'content-encoding': 'gzip' }) }); // prettier-ignore
    line.push({ res, body, at: 0, l });
  }, +opt('ms', 40));
});
(async () => {
  await slot(co);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const home = `http://127.0.0.1:${server.address().port}/`;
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
    c = await ctx.newCDPSession(p);
  if (opt('slow', 0)) await c.send('Emulation.setCPUThrottlingRate', { rate: +opt('slow', 1) });
  if (a.includes('--profile')) {
    await c.send('Profiler.enable');
    await c.send('Profiler.setSamplingInterval', { interval: 1000 });
    await c.send('Profiler.start');
  }
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  const began = Date.now(),
    shots = [];
  await p.goto(`${home}index.html?${opt('at', '')}`, { waitUntil: 'commit' });
  const shot = async (n) => {
    const f = out.replace(/\.png$/, `.${n}.png`);
    await p.screenshot({ path: f, timeout: 120000 }).then(() => shots.push(f), (e) => console.log('no picture', n, e.message.slice(0, 80))); // prettier-ignore
    console.log(`picture ${n}: asked for at ${n} s, taken at ${((Date.now() - began) / 1000).toFixed(1)} s`);
  };
  for (const s of [2, 5, 15]) {
    await new Promise((r) => setTimeout(r, Math.max(0, s * 1000 - (Date.now() - began))));
    await shot(s);
  }
  const done = await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { timeout: +opt('most', 400) * 1000 }).then(() => true, () => false); // prettier-ignore
  const shown = (Date.now() - began) / 1000;
  if (!done)
    console.log('what stands:', await p.evaluate(() => JSON.stringify({ load: B.load, stat: B.E.stat, idle: B.E.idle(), dressed: B.E.dressed(), queue: B.queue().left, bar: document.querySelector('#loadText')?.textContent, kits: Object.entries(B.mods.hero?.hero?.kits || {}).map(([k, v]) => [k, v.made, v.pending, v.stat?.finish]) }))); // prettier-ignore
  if (a.includes('--profile')) {
    const { profile } = await c.send('Profiler.stop'),
      by = new Map(profile.nodes.map((n) => [n.id, n])),
      self = new Map(),
      whole = new Map(),
      name = (n) =>
        `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.replace(home, '')}:${n.callFrame.lineNumber + 1}`,
      add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    for (const n of profile.nodes) for (const k of n.children || []) by.get(k).up = n;
    profile.samples.forEach((id, i) => {
      const ms = profile.timeDeltas[i] / 1000,
        seen = new Set();
      add(self, name(by.get(id)), ms);
      for (let n = by.get(id); n; n = n.up) if (!seen.has(name(n))) (seen.add(name(n)), add(whole, name(n), ms));
    });
    for (const [t, m] of [
      ['by themselves', self],
      ['with all they call', whole],
    ]) {
      console.log(`milliseconds, ${t}:`);
      for (const [k, v] of [...m].sort((x, y) => y[1] - x[1]).slice(0, 45)) console.log(`${v.toFixed(0).padStart(8)}  ${k}`);
    }
  }
  await shot('shown');
  console.log(done ? `on show after ${shown.toFixed(1)} s on this machine` : 'NOT on show after 400 s', JSON.stringify(await p.evaluate(() => window.B?.load))); // prettier-ignore
  if (a.includes('--after')) {
    await new Promise((r) => setTimeout(r, +opt('after', 30) * 1000));
    await shot('after');
    console.log('then:', JSON.stringify(await p.evaluate(() => ({ mode: B.mods.play.play.mode, play: !!B.mods.play.play.ctx, screen: !!B.mods.hud.hud?.S, stories: !!B.mods.play.play.missions, flying: B.mods.bird.flying(),  jobs: B.queue().left })))); // prettier-ignore
  }
  const all = L.filter((q) => q.to && q.to < shown).sort((x, y) => x.to - y.to),
    load = await p.evaluate(() => window.B?.load),
    sum = (l) => l.reduce((n, q) => n + q.bytes, 0),
    kinds = {};
  for (const q of all) {
    const k = q.url.replace(/\?.*/, '').replace(/[^/]*$/, '') + '*.' + (q.url.replace(/\?.*/, '').split('.').pop() || '');
    (kinds[k] ??= []).push(q);
  }
  console.log(
    `${all.length} files, ${(sum(all) / 1e6).toFixed(1)} MB before that (letters from other hosts not counted): ${((sum(all) * 8) / mbit / 1e6).toFixed(1)} s of a line of ${mbit} Mbit`,
  );
  for (const s of [2, 5, 10, 15, 20, 30])
    console.log(`  after ${s} s: ${(sum(all.filter((q) => q.to < s)) / 1e6).toFixed(1)} MB`);
  for (const [k, l] of Object.entries(kinds).sort((x, y) => sum(y[1]) - sum(x[1])).slice(0, 22)) console.log(`${(sum(l) / 1e6).toFixed(2).padStart(7)} MB ${String(l.length).padStart(4)}  ${k}  ${Math.min(...l.map((q) => q.from)).toFixed(1)} to ${Math.max(...l.map((q) => q.to)).toFixed(1)} s`); // prettier-ignore
  console.log('the largest:');
  for (const q of [...all].sort((x, y) => y.bytes - x.bytes).slice(0, 25)) console.log(`${(q.bytes / 1e6).toFixed(2).padStart(7)} MB  ${q.from.toFixed(1)} to ${q.to.toFixed(1)} s  ${q.url}`); // prettier-ignore
  await b.close();
  process.exit(0);
})();
