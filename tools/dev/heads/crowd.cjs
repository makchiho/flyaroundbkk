// The crowd's own step in milliseconds of JavaScript a picture, on foot down Yaowarat at 19:00: node tools/dev/heads/crowd.cjs CHECKOUT[,CHECKOUT] [phone|desk]
//   [--from lon,lat --to lon,lat] [--hour 19] [--secs 40] [--slow 1: so many times slower a processor] [--names: and in which functions]
// Not packed. all: update() of js/mod/people.js with everything in it; folk: of that, those who are awake near the player (js/th/folk/); close: of that, their detailed bodies.
// Nothing is drawn. The names cost time themselves: take the milliseconds from a run without.
const { chromium, devices } = require('playwright');
const args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  flag = (k) => args.includes('--' + k) && !!args.splice(args.indexOf('--' + k), 1);
const FROM = opt('from', '100.5078,13.7413').split(',').map(Number),
  TO = opt('to', '100.5118,13.7389').split(',').map(Number),
  HOUR = +opt('hour', 19),
  SECS = +opt('secs', 40),
  SLOW = +opt('slow', 1),
  NAMES = flag('names'),
  [where, who = 'phone'] = args;
const walk = async ({ from, to, hour }) => {
  const { B } = window,
    { play } = B.mods.play,
    at = (f) => import(new URL(f, document.baseURI).href),
    { geo, toScene } = await at('js/land/frame.js'),
    { find } = await at('js/play/route.js'),
    { joined, landOf } = await at('js/play/hud/nets.js'),
    { net } = await at('js/land/netfiles.js'),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    a = geo(...from),
    b = geo(...to),
    F = await net(new URL(`th/net/${landOf(...a).join('_')}.png`, document.baseURI).href),
    r = find({ main: null, fine: [joined([F])] }, a, b, { by: 'foot' });
  if (!r) throw new Error('no way');
  await play.jump(a[0], a[1], { mode: 'foot', yaw: 0, found: true });
  for (let i = 0; i < 200 && play.mode !== 'foot'; i++) await wait(300);
  B.E.setHour(hour);
  for (let t = performance.now(), calm = 0; calm < 8 && performance.now() - t < 45000;) {
    await wait(250);
    calm = B.E.stat.want === 0 && B.E.idle() ? calm + 1 : 0;
  }
  let i = 2,
    way = 1;
  const read = play.read,
    was = { x: play.me.x, z: play.me.z };
  window.__way = 0;
  play.read = (dt) => {
    read?.(dt);
    const { me } = play,
      goal = toScene(r.line[i], r.line[i + 1]),
      d = Math.hypot(goal[0] - me.x, goal[1] - me.z);
    window.__way += Math.min(1, Math.hypot(me.x - was.x, me.z - was.z));
    ((was.x = me.x), (was.z = me.z));
    if (d < 4) {
      if (i + 2 * way < 0 || i + 2 * way >= r.line.length) way = -way; // and back again
      i += 2 * way;
    }
    play.view.yaw = Math.atan2(goal[0] - me.x, -(goal[1] - me.z));
    play.input.move[0] = 0;
    play.input.move[1] = 1;
  };
  await wait(6000);
};
(async () => {
  for (const co of where.split(',')) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
      c = await b.newContext(
        who === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 } },
      ),
      p = await c.newPage(),
      wrong = [];
    p.setDefaultTimeout(400e3);
    p.on('pageerror', (e) => wrong.push(e.message.slice(0, 200)));
    await p.addInitScript((desk) => {
      window.__t = { all: [], folk: [], close: [] };
      const G = WebGL2RenderingContext.prototype;
      for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const was = G[n];
        G[n] = function (...a) {
          if (!window.__still) was.apply(this, a);
        };
      }
      if (desk) {
        const id = setInterval(() => {
          const Q = window.B?.E?.Q;
          if (Q) (clearInterval(id), Object.defineProperty(Q, 'near', { get: () => 3200, set() {} }));
        }, 5);
      }
    }, who === 'desk');
    // a clock round each of the three
    for (const [file, head, key] of [
      ['js/mod/people.js', 'export function update(dt, eye) {', 'all'],
      ['js/th/folk/index.js', 'function update(dt) {', 'folk'],
      ['js/th/folk/close.js', '  show(persons, eye, dt) {', 'close'],
    ])
      await p.route(new RegExp(`/${co}/${file.replaceAll('.', '\\.')}(\\?.*)?$`), async (route) => {
        const r = await route.fetch(),
          s = await r.text();
        if (s.split(head).length !== 2) throw new Error(file + ' looks different now');
        const now = key === 'close' ? '  show_(persons, eye, dt) {' : head.replace('export ', '').replace('update(', 'update_('),
          call = key === 'close' ? 'this.show_(persons, eye, dt)' : key === 'all' ? 'update_(dt, eye)' : 'update_(dt)';
        await route.fulfill({
          response: r,
          body: s.replace(
            head,
            `${head} const t_ = performance.now(); try { return ${call}; } finally { window.__t.${key}.push(performance.now() - t_); } }\n${now}`,
          ),
        });
      });
    await p.goto(`http://localhost:8800/${co}/index.html`, { waitUntil: 'commit' });
    await p.waitForFunction(() => window.B?.mods?.play?.play?.jump && document.querySelector('#load')?.classList.contains('done'), null, { polling: 500 }); // prettier-ignore
    await p.evaluate(() => (window.__still = true));
    await p.evaluate(walk, { from: FROM, to: TO, hour: HOUR });
    const cdp = await c.newCDPSession(p);
    if (SLOW > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    if (NAMES) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      await cdp.send('Profiler.start');
    }
    await p.evaluate(() => {
      for (const l of Object.values(window.__t)) l.length = 0;
      window.__way = 0;
    });
    await p.waitForTimeout(SECS * 1000);
    const r = await p.evaluate(async () => {
      const { folk } = await import(new URL('js/th/folk/index.js', document.baseURI).href),
        of = (l) => {
          const s = [...l].sort((a, b) => a - b),
            f = (q) => +(s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0).toFixed(2);
          return { middle: f(0.5), hundredth: f(0.99), worst: f(1) };
        };
      return { pictures: window.__t.all.length, metres: Math.round(window.__way), stats: folk.stats(), ...Object.fromEntries(Object.entries(window.__t).map(([k, l]) => [k, of(l)])) }; // prettier-ignore
    });
    const { awake, people } = r.stats;
    console.log(
      co,
      who,
      JSON.stringify({ ...r, stats: { awake, people } }),
      wrong.length ? 'ERRORS ' + wrong.length + ' ' + wrong[0] : '',
    );
    if (NAMES) {
      const { profile } = await cdp.send('Profiler.stop'),
        node = new Map(profile.nodes.map((n) => [n.id, n])),
        above = new Map(),
        own = {},
        all = {};
      for (const n of profile.nodes) for (const k of n.children ?? []) above.set(k, n.id);
      const name = ({ callFrame: f }) =>
          `${f.functionName || '-'} ${f.url.replace(/^.*?\/(js|lib)\//, '$1/').replace(/\?.*/, '')}:${f.lineNumber + 1}`,
        inside = new Map();
      for (const n of profile.nodes) {
        const chain = [];
        for (let k = n.id; k !== undefined; k = above.get(k)) chain.push(name(node.get(k)));
        const root = chain.findIndex((q) => /^update_? js\/mod\/people\.js/.test(q));
        if (root >= 0) inside.set(n.id, chain.slice(0, root + 1));
      }
      profile.samples.forEach((id, i) => {
        const q = inside.get(id);
        if (!q) return;
        const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000 / r.pictures;
        own[q[0]] = (own[q[0]] ?? 0) + ms;
        for (const k of new Set(q)) all[k] = (all[k] ?? 0) + ms;
      });
      for (const [title, o, n] of [['in the function itself', own, 16], ['with all it calls', all, 24]]) // prettier-ignore
        console.log(`  ms a picture, ${title}:\n` + Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `  ${v.toFixed(3)}  ${k}`).join('\n')); // prettier-ignore
    }
    await b.close();
  }
  process.exit(0);
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
