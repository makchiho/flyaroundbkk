// node tools/dev/eyes/minute.cjs FOLDER OUT.json [--phone] [--mbit 10] [--ms 60] [--slow 4] [--draw] [--list] [--profile] [--more URL] [--hang NAME: the first file with that in its name never comes] [--step [--late: not before one stands] [--drive] [--ten]] [--stay 0] [--pic FILE.png [--tap SELECTOR] [--wait 10]] [--then "javascript"]
// The first minute as a stranger has it: a packed page (or a copy of the live one) over a line of so many megabits, every file with when it is
// asked for, when it is there and who asks. Without --draw the graphics card draws nothing: here it is a slow one made of software, and its time
// would hide everything else. What is left is the line and the page's own work, which can be compared between two versions.
// --more: files that are missing in the folder are taken from there and kept. --stay: seconds to go on after the first picture.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  has = (k) => a.includes('--' + k),
  root = fs.realpathSync(a[0]),
  out = a[1],
  mbit = +opt('mbit', 10),
  TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', wasm: 'application/wasm', woff2: 'font/woff2' }, // prettier-ignore
  packed = new Map(),
  L = [],
  line = [],
  lost = [],
  marks = {};
let t0 = 0,
  last = 0,
  spare = 0;
const now = () => +((performance.now() - t0) / 1000).toFixed(3);
setInterval(() => {
  const t = performance.now();
  let left = spare + (Math.min(t - last, 100) / 1000) * mbit * 125000;
  last = t;
  if (!line.length) return void (spare = 0);
  while (left >= 1 && line.length) {
    const q = line.shift(),
      n = Math.min(left | 0, 16384, q.body.length - q.at);
    if (q.res.destroyed || q.res.stream?.destroyed) {
      q.l.cut = true;
      continue;
    }
    q.res.write(q.body.subarray(q.at, q.at + n));
    left -= n;
    if ((q.at += n) < q.body.length) line.push(q);
    else (q.res.end(), (q.l.to = now()));
  }
  spare = Math.min(left, 1);
}, 4);
const pem = (() => {
  const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cert-'));
  require('child_process').execSync(`openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -keyout ${d}/key -out ${d}/cert`, { stdio: 'ignore' }); // prettier-ignore
  const [key, cert] = ['key', 'cert'].map((k) => fs.readFileSync(path.join(d, k)));
  fs.rmSync(d, { recursive: true });
  const spki = require('crypto').createPublicKey(cert).export({ type: 'spki', format: 'der' });
  return { key, cert, print: require('crypto').createHash('sha256').update(spki).digest('base64') };
})();
async function body(name) {
  const file = path.join(root, name === '/' ? 'index.html' : name);
  if (!file.startsWith(root + path.sep)) return null;
  if (!packed.has(file)) {
    let b = fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file) : null;
    if (!b && opt('more')) {
      const r = await fetch(opt('more') + name).catch(() => null);
      if (r?.ok) b = Buffer.from(await r.arrayBuffer());
    }
    // as the hosts of both pages send texts: packed with Brotli
    if (b && /\.(html|js|css|json|svg)$/.test(file)) b = zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }); // prettier-ignore
    packed.set(file, b);
  }
  return packed.get(file);
}
let hung = false;
const server = require('http2').createSecureServer(pem, async (q, res) => {
  const name = path.normalize(decodeURIComponent(q.url.replace(/[?#].*/, '')));
  if (name.startsWith('/mark/')) return ((marks[name.slice(6)] ??= now()), res.end());
  const from = now(),
    b = await body(name);
  if (!b) return (lost.push([from, name]), res.writeHead(404).end());
  const l = { url: name.slice(1) || 'index.html', from, bytes: b.length };
  L.push(l);
  if (opt('hang') && name.includes(opt('hang')) && !hung) return void (hung = true); // that file never comes
  setTimeout(() => {
    if (res.stream?.destroyed) return void (l.cut = true);
    const kind = (name === '/' ? 'html' : name).split('.').pop();
    res.writeHead(200, { 'content-type': TYPE[kind] || 'application/octet-stream', 'content-length': b.length, 'cache-control': 'max-age=600', ...(/^(html|js|css|json|svg)$/.test(kind) && { 'content-encoding': 'br' }) }); // prettier-ignore
    line.push({ res, body: b, at: 0, l });
  }, +opt('ms', 60));
});
// how fast this machine is just now, for it is not always the same: milliseconds for a fixed sum
const pace = () => {
  const t = performance.now();
  let x = 1;
  for (let i = 0; i < 6e7; i++) x = Math.imul(x ^ (x >>> 7), 1664525) + i;
  return x === 0.5 ? 0 : Math.round(performance.now() - t);
};
(async () => {
  pace();
  const speed = [pace()];
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const home = `https://127.0.0.1:${server.address().port}/`,
    phone = has('phone'),
    br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--ignore-certificate-errors-spki-list=' + pem.print] }), // prettier-ignore
    ctx = await br.newContext(phone ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }), // prettier-ignore
    p = await ctx.newPage(),
    c = await ctx.newCDPSession(p),
    who = new Map();
  await c.send('Network.enable');
  // the line above is the slow one; who asks is what is wanted here
  c.on('Network.requestWillBeSent', (e) => {
    const u = e.request.url.replace(home, '').replace(/[?#].*/, '') || 'index.html',
      s = [];
    for (let t = e.initiator.stack; t; t = t.parent) for (const f of t.callFrames) s.push(`${f.functionName || '-'}@${f.url.replace(home, '')}:${f.lineNumber + 1}:${f.columnNumber}`); // prettier-ignore
    if (!who.has(u))
      who.set(u, { type: e.initiator.type, by: (e.initiator.url || '').replace(home, ''), stack: s.slice(0, 8), kind: e.type });
  });
  const slow = +opt('slow', 1);
  if (slow > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: slow });
  if (has('profile')) {
    await c.send('Profiler.enable');
    await c.send('Profiler.setSamplingInterval', { interval: 1000 });
    await c.send('Profiler.start');
  }
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 200)));
  if (!has('draw'))
    await p.addInitScript(() => {
      for (const G of [self.WebGL2RenderingContext, self.WebGLRenderingContext])
        for (const k of [
          'drawArrays',
          'drawElements',
          'drawArraysInstanced',
          'drawElementsInstanced',
          'drawRangeElements',
          'clear',
          'blitFramebuffer',
        ])
          if (G?.prototype[k]) G.prototype[k] = () => {};
      // several stretches in one call as well (js/stretch.js)
      const P = self.WebGL2RenderingContext.prototype,
        ext = P.getExtension;
      P.getExtension = function (n) {
        const x = ext.call(this, n);
        if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = () => {};
        return x;
      };
      // nothing is drawn, so nothing need be put together either
      const s = Object.assign(document.createElement('style'), { textContent: '#c{visibility:hidden}' });
      new MutationObserver((_, o) => document.head && (document.head.append(s), o.disconnect())).observe(document, { childList: true, subtree: true }); // prettier-ignore
    });
  // what the card's own calls take of it, which is a matter of this machine: all calls that can wait for the card or copy much
  await p.addInitScript(() => {
    self.__gl = {};
    const P = self.WebGL2RenderingContext?.prototype;
    for (const k of Object.getOwnPropertyNames(P || {})) {
      if (!/^(tex|compressedTex|copyTex|generate|link|compile|getProgram|getShader|getActive|getUniformLoc|buffer|readPixels|finish|flush|clientWait|getError|getParameter|getExtension|validate)/.test(k)) continue; // prettier-ignore
      const f = P[k];
      if (typeof f !== 'function') continue;
      P[k] = function (...q) {
        const t = performance.now(),
          r = f.apply(this, q),
          o = (__gl[k] ??= [0, 0]);
        o[0] += performance.now() - t;
        o[1]++;
        return r;
      };
    }
  });
  await p.addInitScript(() => {
    self.__long = [];
    try {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => __long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); // prettier-ignore
    } catch {}
    const o = new MutationObserver(() => {
      const w = document.querySelector('#loadText')?.textContent || '';
      if (/^Opening/.test(w) && !self.__open) ((self.__open = true), fetch('/mark/opening'));
      if (!document.querySelector('#load')?.classList.contains('done')) return;
      o.disconnect();
      self.__shown = performance.now();
      fetch('/mark/shown');
    });
    o.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('load', () => fetch('/mark/load'), true);
  });
  t0 = performance.now();
  await p.goto(home + (opt('at') ? '?' + opt('at') : ''), { waitUntil: 'commit' });
  const until = Date.now() + 240000;
  while (!marks.shown && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
  const profiled = async () =>
    fs.writeFileSync(out.replace(/json$/, 'cpuprofile'), JSON.stringify((await c.send('Profiler.stop')).profile));
  if (has('profile') && !has('ten')) await profiled();
  // --drive: Drive instead. --ten: ten seconds more of it, and every task over 50 ms from the first picture on; with --profile that stretch is in the profile
  // --step: with the first picture there somebody taps Walk and keeps the key for walking down. When have they gone a stride?
  if (has('step')) {
    await p.evaluate(() => {
      let foot = false;
      const look = () => {
        const q = self.B?.mods?.play?.play;
        if (q?.mode === 'foot' || q?.mode === 'drive') {
          if (!foot) fetch('/mark/foot');
          foot = true;
          if ((q.mode === 'foot' ? q.body.speed : Math.hypot(q.me.vx, q.me.vz)) > 0.7)
            return ((self.__step = performance.now()), fetch('/mark/step')); // (by its own account: on a slow machine it goes a metre and more between two looks)
        }
        setTimeout(look, 30);
      };
      look();
    });
    // pressed as a finger does it: Playwright's own click() first waits for the page several times over, which cost a busy laptop five seconds
    const at = await p.evaluate((name) => {
      const b = [...document.querySelectorAll('button')].find((q) => q.textContent.trim() === name && q.offsetParent),
        r = b?.getBoundingClientRect();
      b?.addEventListener('click', () => fetch('/mark/heard'), { once: true, capture: true });
      return r && [r.x + r.width / 2, r.y + r.height / 2];
    }, has('drive') ? 'Drive' : 'Walk'); // prettier-ignore
    marks.tapped = now();
    if (at) await p.mouse.click(...at);
    else console.log('no such button');
    while (!marks.step && Date.now() < until) {
      if (!has('late') || marks.foot) await p.keyboard.down('KeyW'); // a key that is held says so again and again
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  let ten;
  if (has('ten') && marks.step)
    await p.evaluate(() => {
      const at = (self.__pictures = []);
      requestAnimationFrame(function one(t) {
        at.push(performance.now());
        if (t < __step + 9e4) requestAnimationFrame(one);
      });
      // when nothing of the streets and of Siam's blocks was left to build, and nothing at all, milliseconds after the first step
      self.__near = self.__all = 0;
      const look = setInterval(() => {
        const left = Object.keys(B.queue().left),
          now = Math.round(performance.now() - __step);
        if (left.some((k) => k === 'streets' || k.startsWith('siam '))) __near = 0;
        else __near ||= now;
        if (left.length) __all = 0;
        else __all ||= now;
        if (now > 9e4) clearInterval(look);
      }, 250);
    });
  if (has('ten') && marks.step) {
    // the key stays down, and says so again and again
    for (let t = Date.now(); Date.now() - t < +(opt('for') || 10) * 1000 + 1000;)
      (await p.keyboard.down('KeyW'), await new Promise((r) => setTimeout(r, 100)));
    if (has('profile')) await profiled();
    ten = await p.evaluate(() => {
      const over = (a, b) => __long.filter(([t]) => t >= a && t < b),
        say = (L) => ({ n: L.length, ms: L.reduce((n, [, d]) => n + d, 0), most: Math.max(0, ...L.map(([, d]) => d)) });
      return { before: say(over(__shown, __step)), after: say(over(__step, __step + 10000)), first4: say(over(__step, __step + 4000)), at: [__shown, __step].map(Math.round), tens: [0, 1, 2, 3, 4, 5, 6].map((k) => say(over(__step + k * 10000, __step + k * 10000 + 10000))),
        pictures: [0, 1, 2, 3, 4, 5, 6].map((k) => __pictures.filter((t) => t >= __step + k * 10000 && t < __step + k * 10000 + 10000).length), near: __near, all: __all, long: over(__shown, __step + 10000) }; // prettier-ignore
    });
  }
  // pictures of what is on show (with --draw): --pic FILE, at once; --tap SELECTOR, then again after --wait 10 seconds
  if (opt('pic')) {
    await p
      .screenshot({ path: opt('pic').replace(/png$/, 'a.png'), timeout: 180000 })
      .catch((e) => console.log(e.message.slice(0, 80)));
    if (opt('tap'))
      await p
        .locator(opt('tap'))
        .first()
        .click({ timeout: 60000 })
        .catch((e) => console.log(e.message.slice(0, 80)));
    await new Promise((r) => setTimeout(r, +opt('wait', 10) * 1000));
    await p
      .screenshot({ path: opt('pic').replace(/png$/, 'b.png'), timeout: 180000 })
      .catch((e) => console.log(e.message.slice(0, 80)));
  }
  let then = null;
  if (opt('then')) then = await p.evaluate(opt('then')).catch((e) => e.message.slice(0, 200));
  await new Promise((r) => setTimeout(r, +opt('stay', 0) * 1000));
  const page = await p.evaluate(() => ({ load: self.B?.load, paint: performance.getEntriesByType('paint').map((e) => [e.name, Math.round(e.startTime)]), long: __long, gl: Object.fromEntries(Object.entries(__gl).map(([k, [t, n]]) => [k, [Math.round(t), n]]).filter(([, v]) => v[0] > 20)) })); // prettier-ignore
  const shown = marks.shown ?? now();
  for (const l of L) l.who = who.get(l.url) || null;
  const before = L.filter((l) => l.from < shown),
    came = before.filter((l) => l.to && l.to <= shown),
    mb = (l) => +(l.reduce((n, q) => n + q.bytes, 0) / 1e6).toFixed(2),
    long = page.long.filter(([t]) => t / 1000 < shown);
  speed.push(pace());
  const sum = { speed, shown, marks, came: came.length, MB: mb(came), asked: before.length, askedMB: mb(before), lastThere: Math.max(...came.map((l) => l.to)), long: long.length, longMs: long.reduce((n, q) => n + q[1], 0), step: marks.step ? { files: L.filter((l) => l.to && l.to <= marks.step).length, MB: mb(L.filter((l) => l.to && l.to <= marks.step)) } : undefined, load: page.load, gl: page.gl, paint: page.paint, lost, then, ten }; // prettier-ignore
  fs.writeFileSync(out, JSON.stringify({ args: a, sum, long: page.long, files: L }, null, 1));
  console.log(JSON.stringify(sum));
  if (has('list'))
    for (const q of before)
      console.log(`${q.from.toFixed(2).padStart(6)} ${(q.to ?? NaN).toFixed(2).padStart(6)} ${(q.bytes / 1000).toFixed(0).padStart(6)}k ${q.url}  <- ${q.who ? q.who.type + ' ' + (q.who.stack[0] || q.who.by) : 'a worker'}`); // prettier-ignore
  await br.close();
  process.exit(0);
})();
