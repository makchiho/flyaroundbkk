// What the traffic costs the page itself, in milliseconds of JavaScript for every picture, without drawing any (this machine has no graphics card).
//   node tools/dev/drive/ms.cjs CHECKOUT [--at E,N in metres] [--hour 18] [--go walk|drive|stand|glide] [--n 900 pictures] [--slim] [--top 25] [--lines 'update js/traffic.js'] [--garbage] [--under 'step js/play/drive.js'] [--slow 1]
// Says the middle, the mean and the slowest hundredth of a picture's traffic, of everything together, and which functions it went to (own time,
// from the browser's profiler, files js/traffic* and js/play/{around,vehicles}.js). The same number of pictures before and after a change; the
// machine must be idle, three runs where they waver.
const { chromium } = require('playwright'),
  a = process.argv.slice(2),
  co = a[0],
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  n = +opt('n', 900),
  slim = a.includes('--slim');
(async () => {
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--js-flags=--expose-gc',
      ],
    }),
    p = await b.newPage({ viewport: { width: 480, height: 270 } });
  p.setDefaultTimeout(600000);
  p.on('pageerror', (e) => console.log('PAGEERROR ' + e.message.slice(0, 300)));
  const cdp = await p.context().newCDPSession(p);
  await p.goto(`http://localhost:8800/${co}/index.html?still&live&n=1${slim ? '&lite' : ''}&at=100.534,13.7455,160,0,25`);
  await p.waitForFunction(() => document.title === 'ready');
  const [E, N] = opt('at', '520,-20').split(',').map(Number);
  await p.evaluate(
    async ([E_, N_, hour, how, slim]) => {
      (0, eval)(await (await fetch('tools/dev/drive/stage.js')).text());
      const F = await import(new URL('js/land/frame.js', document.baseURI).href);
      if (slim) B.E.Q.slim = true;
      await begin(100.534, 13.7455, 30);
      const [x, z] = F.toScene(E_, N_);
      E.setHour(hour);
      play.enter('foot', { x, z, yaw: 0 });
      for (let k = 0; k < 40; k++) {
        await settle(20);
        tick(1 / 15);
      }
      if (how === 'drive') await onLane('sedan', 4);
      for (let k = 0; k < 90; k++) tick(1 / 30);
      E.frame(0.001, C.t, C.d);
      const up = Tr.update,
        ro = Tr.roll;
      window.T_ = { up, ro };
    },
    [E, N, +opt('hour', 18), opt('go', 'walk'), slim],
  );
  if (opt('slow')) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +opt('slow') });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const run = () =>
    p.evaluate(
      async ([n, how]) => {
        const all = [],
          tr = [],
          t0 = { ...spent };
        gc();
        play.input.move = how === 'walk' ? [0, 1] : [0, 0];
        if (how !== 'drive') {
          const r = play.read;
          play.read = () => (r(), (play.input.move = how === 'walk' ? [0, 1] : [0, 0]));
        }
        const step = () => {
          const a = performance.now(),
            b = spent.traffic;
          TICK(1 / 60);
          all.push(performance.now() - a);
          tr.push(spent.traffic - b);
        };
        const TICK = tick;
        if (how === 'glide') {
          // the lens alone, 80 km/h due west 3 m above the ground: streets come in and go, and nothing holds it up
          const eye = E.camera.position,
            T = (await import(new URL('js/traffic.js', document.baseURI).href)).update,
            { runJobs, runPlain } = await import(new URL('js/hooks.js', document.baseURI).href);
          for (let k = 0; k < n; k++) {
            eye.x -= 80 / 3.6 / 60;
            const a = performance.now();
            E.stream(eye, C.t);
            runJobs(4, eye);
            const b = performance.now();
            T(1 / 60, eye);
            tr.push(performance.now() - b);
            all.push(performance.now() - a);
            if (k % 5 === 4) (runPlain(), await new Promise((q) => setTimeout(q, 4)));
          }
        } else if (how === 'drive') {
          // whoever drives: the pilot asks for a thirtieth at a time
          window.tick = () => (step(), step());
          await pilot(n / 60, 80);
          window.tick = TICK;
        } else
          for (let k = 0; k < n; k++) {
            step();
            if (k % 20 === 19) await new Promise((q) => setTimeout(q, 0));
          }
        const of = (l) => {
          const s = [...l].sort((a, b) => a - b),
            f = (q) => +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(2);
          return {
            middle: f(0.5),
            mean: +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(2),
            hundredth: f(0.99),
            worst: f(1),
            over8: s.filter((q) => q > 8).length,
          };
        };
        let parked = 0;
        for (const l of Tr.parked.values()) parked += l.length;
        return {
          traffic: of(tr),
          all: of(all),
          cars: Tr.sim.cars.size,
          parked,
          km: Math.round(Tr.reach),
          at: [play.me.x, play.me.z].map(Math.round),
        };
      },
      [n, opt('go', 'walk')],
    );
  await run(); // the compiler has seen it all
  // --garbage: who makes what the sweeper has to clear away, KB a picture, everything the page allocates (its own numbers waver by a tenth)
  if (a.includes('--garbage')) {
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); // prettier-ignore
    await run();
    const { profile } = await cdp.send('HeapProfiler.stopSampling'),
      m = new Map(),
      // what the browser's own functions make goes to whoever has called them
      go = (q, by = '') => {
        const f = q.callFrame,
          k = `${f.functionName || '(nameless)'} ${f.url.replace(/.*?\/(js|tools|lib)\//, '$1/').replace(/\?.*/, '')}:${f.lineNumber + 1}`,
          to = f.url || !by ? k : by;
        m.set(to, (m.get(to) || 0) + q.selfSize);
        q.children.forEach((c) => go(c, to));
      };
    go(profile.head);
    const l = [...m].sort((x, y) => y[1] - x[1]);
    console.log('garbage and what is kept, KB a picture:', (l.reduce((s, q) => s + q[1], 0) / 1024 / n).toFixed(1));
    for (const [k, t] of l.slice(0, +opt('top', 25))) console.log((t / 1024 / n).toFixed(2), k);
    return void (await b.close());
  }
  await cdp.send('Profiler.start');
  console.log(JSON.stringify(await run()));
  const { profile } = await cdp.send('Profiler.stop'),
    self = new Map(),
    dt = new Map();
  profile.samples.forEach((s, i) => dt.set(s, (dt.get(s) || 0) + profile.timeDeltas[i]));
  for (const q of profile.nodes) {
    const f = q.callFrame,
      file = f.url.replace(/.*?\/(js|tools|lib)\//, '$1/').replace(/\?.*/, ''),
      k = /^js\/(traffic|play\/(around|vehicles))/.test(file)
        ? `${f.functionName || '(nameless)'} ${file}:${f.lineNumber + 1}`
        : a.includes('--every')
          ? `. ${f.functionName} ${file}:${f.lineNumber + 1}`
          : '';
    if (k) self.set(k, (self.get(k) || 0) + (dt.get(q.id) || 0));
  }
  // --under 'step js/play/drive.js': all that it calls, each with what that calls in turn
  if (opt('under')) {
    const by = new Map(profile.nodes.map((q) => [q.id, q])),
      name = (q) =>
        `${q.callFrame.functionName || '(nameless)'} ${q.callFrame.url.replace(/.*?\/(js|tools|lib)\//, '$1/').replace(/\?.*/, '')}`,
      sum = new Map(),
      walk = (q, on, above) => {
        const k = name(q),
          t =
            q.children?.reduce((s, c) => s + walk(by.get(c), on || k === opt('under'), on ? new Set(above).add(k) : above), 0) ||
            0,
          all = t + (dt.get(q.id) || 0);
        if ((on || k === opt('under')) && !above.has(k)) sum.set(k, (sum.get(k) || 0) + all);
        return all;
      };
    walk(profile.nodes[0], false, new Set());
    for (const [k, t] of [...sum].sort((a, b) => b[1] - a[1]).slice(0, +opt('top', 25)))
      console.log('under', (t / 1000 / n).toFixed(3), k);
  }
  // --lines 'update js/traffic.js': where in it
  if (opt('lines')) {
    const L = new Map();
    for (const q of profile.nodes)
      if (opt('lines') === `${q.callFrame.functionName} ${q.callFrame.url.replace(/.*?\/js\//, 'js/').replace(/\?.*/, '')}`)
        for (const t of q.positionTicks || []) L.set(t.line, (L.get(t.line) || 0) + t.ticks);
    for (const [k, t] of [...L].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log('line', k, ((t * 0.2) / n).toFixed(3));
  }
  const l = [...self].sort((a, b) => b[1] - a[1]);
  console.log('own time, ms a picture:', (l.reduce((s, q) => s + q[1], 0) / 1000 / n).toFixed(2));
  for (const [k, t] of l.slice(0, +opt('top', 25))) console.log((t / 1000 / n).toFixed(3), k);
  await b.close();
})();
