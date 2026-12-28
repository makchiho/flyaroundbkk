// node tools/dev/frames/load.cjs CHECKOUT OUT.png [--mbit 20] [--ms 40] [--at query] [--phone] [--slow 4, so many times slower a processor] [--profile] [--bare, no pictures before it is on show: for times] [--jump lon,lat, once it is on show: standstills on the way there] [--lose water.png, a file that never comes] [--after 30, seconds, one more look]: the first visit on a line of so many megabits.
// Lists what comes down before the city is on show and takes a picture after 2, 5 and 15 s and when it is. The line is slowed down, the graphics
// card is not a real one: the moment of being on show swings from 40 to 130 s with the same files. What can be compared is `spent` and `stood` (the
// page's own count, js/main.js, which begins when the engine stands), the second on the clock at which all was there, when a file is asked for, and with --profile what the page's scripts work on until the city is on show.
const S = process.env.THAI || process.env.HOME + '/thai',
  { chromium } = require('playwright'),
  { slot, free } = require(S + '/tools/queue.js');
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  [co, out] = a,
  mbit = +opt('mbit', 20);
process.on('exit', free);
// texts come packed and any number of files at once (HTTP/2, which browsers speak only behind a certificate: one for this run), as from a real host
const fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  root = fs.realpathSync(path.join(S, co)),
  TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', wasm: 'application/wasm' }, // prettier-ignore
  packed = new Map(),
  L = [], // everything asked for, by workers too, which the browser would neither count nor slow down
  line = []; // what is on its way: all share the megabits
let onShow = 0,
  stood = 0, // when everything for the first picture was there, before it was drawn
  t0 = 0,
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
const pem = (() => {
  const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cert-'));
  require('child_process').execSync(
    `openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -keyout ${d}/key -out ${d}/cert`,
    { stdio: 'ignore' },
  );
  const [key, cert] = ['key', 'cert'].map((k) => fs.readFileSync(path.join(d, k)));
  fs.rmSync(d, { recursive: true });
  // the browser is told to trust this very key: behind a certificate it doubts it would keep no file and fetch each one again
  const spki = require('crypto').createPublicKey(cert).export({ type: 'spki', format: 'der' });
  return { key, cert, print: require('crypto').createHash('sha256').update(spki).digest('base64') };
})();
const server = require('http2').createSecureServer(pem, (q, res) => {
  const name = path.normalize(decodeURIComponent(q.url.replace(/[?#].*/, ''))),
    file = path.join(root, name === '/' ? 'index.html' : name),
    kind = file.split('.').pop();
  if (name === '/stood') return ((stood = +q.url.split('?')[1] / 1000), res.end());
  if (name === '/on-show') return ((onShow = now()), res.end()); // told by the page itself: whoever asks it waits for its next pause
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
    return res.writeHead(404).end();
  if (opt('lose', 0) && name.endsWith(opt('lose', ''))) return; // never answered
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
// what the scripts of a page have worked on
let home = '';
function table(profile) {
  const by = new Map(profile.nodes.map((n) => [n.id, n])),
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
    for (const [k, v] of [...m].sort((x, y) => y[1] - x[1]).slice(0, +opt('lines', 45)))
      console.log(`${v.toFixed(0).padStart(8)}  ${k}`);
  }
}
(async () => {
  await slot(co);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  home = `https://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--ignore-certificate-errors-spki-list=' + pem.print,
      ],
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
  p.on(
    'console',
    (m) =>
      /^(error|warning)$/.test(m.type()) &&
      !/GPU stall|GL Driver/.test(m.text()) &&
      console.log(m.type().toUpperCase(), m.text().slice(0, 300)),
  );
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  // Without a graphics card the browser reads the canvas back whenever it puts the page together, and waits until all that was given to the
  // card is done: one to four seconds of standstill that no visitor has. It lies behind the loading screen, so it is left out until that goes
  await p.addInitScript(() => {
    const hide = Object.assign(document.createElement('style'), {
      textContent: 'body:has(#load:not(.done)) #c{visibility:hidden}',
    });
    new MutationObserver((_, o) => document.head && (document.head.append(hide), o.disconnect())).observe(document, { childList: true, subtree: true }); // prettier-ignore
  });
  await p.addInitScript(() => {
    // the page writes B.load anew all the time: at the very moment when it says so, for soon after nothing in the page moves
    let B, load;
    Object.defineProperty(window, 'B', {
      configurable: true,
      get: () => B,
      set(v) {
        B = v;
        Object.defineProperty(v, 'load', {
          configurable: true,
          get: () => load,
          set(q) {
            if (q?.stood && !load?.stood) fetch('/stood?' + performance.now());
            load = q;
          },
        });
      },
    });
    const seen = new MutationObserver(() => {
      if (!document.querySelector('#load')?.classList.contains('done')) return;
      seen.disconnect();
      fetch('/on-show');
    });
    seen.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  const began = Date.now(),
    shots = [];
  await p.goto(`${home}index.html?${opt('at', '')}`, { waitUntil: 'commit' });
  const shot = async (n) => {
    const f = out.replace(/\.png$/, `.${n}.png`);
    await p.screenshot({ path: f, timeout: 120000 }).then(() => shots.push(f), (e) => console.log('no picture', n, e.message.slice(0, 80))); // prettier-ignore
    console.log(`picture ${n}: asked for at ${n} s, taken at ${((Date.now() - began) / 1000).toFixed(1)} s`);
  };
  // a picture holds the page up for seconds, at another moment in every version: --bare, to compare times
  for (const s of a.includes('--bare') ? [] : [2, 5, 15]) {
    await new Promise((r) => setTimeout(r, Math.max(0, s * 1000 - (Date.now() - began))));
    await shot(s);
  }
  const done = await p.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { timeout: +opt('most', 400) * 1000 }).then(() => true, () => false); // prettier-ignore
  const shown = onShow || (Date.now() - began) / 1000;
  if (!done)
    console.log('what stands:', await p.evaluate(() => JSON.stringify({ load: B.load, stat: B.E.stat, idle: B.E.idle(), dressed: B.E.dressed(), queue: B.queue().left, bar: document.querySelector('#loadText')?.textContent, kits: Object.entries(B.mods.hero?.hero?.kits || {}).map(([k, v]) => [k, v.made, v.pending, v.stat?.finish]) }))); // prettier-ignore
  if (a.includes('--profile')) {
    table((await c.send('Profiler.stop')).profile);
  }
  await shot('shown');
  console.log(done ? `on show after ${shown.toFixed(1)} s on this machine` : 'NOT on show after 400 s', JSON.stringify(await p.evaluate(() => ({ ...window.B?.load, programs: B.E.renderer.info.programs.length, code: B.E.renderer.info.programs.reduce((n, q) => n + q.cacheKey.length, 0), textures: B.E.renderer.info.memory.textures, shapes: B.E.renderer.info.memory.geometries })))); // prettier-ignore
  // which shader programs there are when the city comes on show, by what draws with them and how much code they have
  if (a.includes('--programs'))
    for (const l of await p.evaluate(() => {
      const { E } = B,
        by = new Map(E.renderer.info.programs.map((q) => [q, new Map()]));
      for (const S of [E.scene, ...(E.stages || [])])
        S.traverse((o) => {
          for (const m of [o.material].flat())
            for (const [, q] of (m && E.renderer.properties.get(m).programs) || []) {
              const k = o.name || m.name || 'with ' + Object.keys(m.uniforms || {}).filter((u) => !/^u(Sun|Sky|Fog|Time)/.test(u)).slice(-5).join(' '); // prettier-ignore
              if (by.has(q)) by.get(q).set(k, (by.get(q).get(k) || 0) + (o.visible ? 1 : 0));
            }
        });
      return [...by].map(
        ([q, l]) =>
          q.id +
          ' ' +
          ([...l]
            .slice(0, 5)
            .map(([k, n]) => `${k} (${n} on show)`)
            .join(', ') || '-'),
      );
    }))
      console.log('program', l);
  if (a.includes('--after')) {
    await new Promise((r) => setTimeout(r, +opt('after', 30) * 1000));
    await shot('after');
    console.log('then:', JSON.stringify(await p.evaluate(() => ({ mode: B.mods.play.play.mode, play: !!B.mods.play.play.ctx, screen: !!B.mods.hud.hud?.S, stories: !!B.mods.play.play.missions, flying: B.mods.bird.flying(),  jobs: B.queue().left })))); // prettier-ignore
  }
  // the way a player travels: how long the screen stands before it lifts, and what is there when it does. --dive east,north/east,north in country metres, one after the other
  let n = 0;
  for (const to of opt('dive', '').split('/').filter(Boolean)) {
    const from = L.length;
    n++;
    await p.waitForFunction(() => window.B?.mods?.play?.play?.dive, null, { timeout: 120000 });
    const seen = await p.evaluate(async ([E1, N1]) => {
      const t0 = performance.now(),
        s = () => +((performance.now() - t0) / 1000).toFixed(1),
        there = () => document.querySelector('.a-there'), // the map is made when it is first asked for
        steps = [];
      B.mods.play.play.dive(E1, N1, { mode: 'foot', name: { en: 'There' } });
      let stands = 0, // when the map has seen enough and the first picture is drawn beneath it: long here, a blink with a graphics card
        turn = s();
      const still = [];
      for (let last = ''; s() < 300 && !there()?.parentElement.classList.contains('gone');) {
        await new Promise((r) => setTimeout(r, 100));
        if (s() - turn > 0.7) still.push([turn, +(s() - turn).toFixed(1)]);
        turn = s();
        if (!there()) continue;
        if (B.E.Q.blind) stands = -1;
        else if (stands < 0) stands = s();
        const bar = there().children,
          now = bar[4].textContent + ' ' + Math.round((bar[3].getAttribute('aria-valuenow') || 0) / 10) * 10;
        if (now !== last) steps.push([s(), (last = now)]);
      }
      return { stands, lifts: s(), still, steps };
    }, to.split(',').map(Number));
    const came = L.slice(from);
    console.log(
      `${to}: the screen lifts after`,
      JSON.stringify(seen),
      `${came.length} files, ${(came.reduce((n, q) => n + q.bytes, 0) / 1e6).toFixed(1)} MB`,
    );
    const by = {},
      t1 = came[0]?.from || 0;
    for (const q of came) {
      const k =
        q.url.replace(/[^/]*$/, '') +
        q.url
          .split('/')
          .pop()
          .replace(/[-\d_]+/g, '#');
      by[k] ??= [0, 0, 1e9, 0];
      by[k] = [by[k][0] + q.bytes, by[k][1] + 1, Math.min(by[k][2], q.from - t1), Math.max(by[k][3], (q.to || now()) - t1)];
    }
    for (const [k, [m, l, u, v]] of Object.entries(by).sort((x, y) => y[1][0] - x[1][0]).slice(0, 14)) console.log(`${(m / 1e6).toFixed(2).padStart(7)} MB ${String(l).padStart(4)}  ${k}  ${u.toFixed(1)} to ${v.toFixed(1)} s`); // prettier-ignore
    await shot('lifted' + n);
    await new Promise((r) => setTimeout(r, 25000));
    await shot('later' + n);
  }
  if (a.includes('--jump')) {
    await c.send('Profiler.enable');
    await c.send('Profiler.setSamplingInterval', { interval: 2000 });
    await c.send('Profiler.start');
    const seen = await p.evaluate(
      async ({ lon, lat, most }) => {
        const { E, C } = B,
          { O } = await import(new URL('js/land/frame.js', document.baseURI).href),
          known = new Set(E.renderer.info.programs),
          gaps = [],
          made = [],
          x = (lon - 100.531) * 108100 - O.x,
          z = -(lat - 13.7475) * 110600 - O.z;
        if (B.mods.bird.flying()) B.mods.bird.leave();
        await new Promise((r) => setTimeout(r, 100));
        C.set({ x, z, y: 0, d: 260, yaw: 0.4, pit: 0.3 });
        // who draws with a program that is not ready, and how long that takes
        const gl = E.renderer.getContext(),
          log = gl.getProgramInfoLog.bind(gl),
          par = gl.getExtension('KHR_parallel_shader_compile'),
          waits = [];
        gl.getProgramInfoLog = (q) => {
          const done = par ? gl.getProgramParameter(q, par.COMPLETION_STATUS_KHR) : 'cannot be asked',
            t = performance.now(),
            r = log(q),
            ms = performance.now() - t;
          if (ms > 30 || done === false) {
            const who = [];
            for (const S of [E.scene, ...E.stages])
              S.traverse((o) => {
                for (const m of [o.material].flat())
                  if (m && E.renderer.properties.get(m).currentProgram?.program === q) who.push(o.name || o.type);
              });
            waits.push([
              Math.round(t - t0),
              Math.round(ms),
              done,
              [...new Set(who)].slice(0, 4).join(', '),
              new Error().stack
                .split('\n')
                .slice(2)
                .map((l) => /at (\S+)/.exec(l)?.[1])
                .filter((n) => n?.length > 3)
                .slice(0, 7)
                .join(' < '),
            ]);
          }
          return r;
        };
        const t0 = performance.now();
        for (let last = t0, full = 0; last - t0 < most * 1000 && !(full && last - full > 5000);) {
          await new Promise(requestAnimationFrame);
          const t = performance.now(),
            v = E.stands(C.t);
          if (t - last > 400) gaps.push([Math.round(last - t0), Math.round(t - last), +v.toFixed(2)]);
          for (const q of E.renderer.info.programs)
            if (!known.has(q)) (known.add(q), made.push([Math.round(t - t0), q.name || q.type]));
          if (v === 1) full ||= t;
          last = t;
        }
        const far = Math.hypot(C.t.x + O.x - (lon - 100.531) * 108100, C.t.z + O.z + (lat - 13.7475) * 110600);
        return { gaps, made, waits, stands: E.stands(C.t), far };
      },
      { lon: +opt('jump', '').split(',')[0], lat: +opt('jump', '').split(',')[1], most: +opt('most', 150) },
    );
    if (seen.far > 2000) console.log(`ERROR it never got there: ${seen.far.toFixed(0)} m away`);
    console.log('jumped; standstills [begins at ms, lasts ms, how far it stands]:', JSON.stringify(seen.gaps));
    for (const w of seen.waits) console.log('waited for a program:', JSON.stringify(w));
    console.log(`${seen.made.length} new programs:`, JSON.stringify(seen.made), 'stands', seen.stands);
    table((await c.send('Profiler.stop')).profile);
    await shot('jumped');
  }
  const all = L.filter((q) => q.to && q.from < shown).sort((x, y) => x.to - y.to),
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
  const needed = all.filter((q) => q.from < (stood || shown));
  console.log(
    `needed: ${needed.length} files, ${(sum(needed) / 1e6).toFixed(1)} MB asked for before all was there for the first picture, at ${stood.toFixed(1)} s; the rest came while it was drawn, which takes long without a graphics card`,
  );
  for (const s of [2, 5, 10, 15, 20, 30])
    console.log(`  after ${s} s: ${(sum(all.filter((q) => q.to < s)) / 1e6).toFixed(1)} MB`);
  for (const [k, l] of Object.entries(kinds).sort((x, y) => sum(y[1]) - sum(x[1])).slice(0, 22)) console.log(`${(sum(l) / 1e6).toFixed(2).padStart(7)} MB ${String(l.length).padStart(4)}  ${k}  ${Math.min(...l.map((q) => q.from)).toFixed(1)} to ${Math.max(...l.map((q) => q.to)).toFixed(1)} s`); // prettier-ignore
  if (a.includes('--list')) for (const q of all) console.log(`${q.from.toFixed(1)} ${q.to.toFixed(1)} ${q.bytes} ${q.url}`);
  console.log('the largest:');
  for (const q of [...all].sort((x, y) => y.bytes - x.bytes).slice(0, 25)) console.log(`${(q.bytes / 1e6).toFixed(2).padStart(7)} MB  ${q.from.toFixed(1)} to ${q.to.toFixed(1)} s  ${q.url}`); // prettier-ignore
  await b.close();
  process.exit(0);
})();
