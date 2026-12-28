// What the stories cost, on the real page:
//   NODE_PATH=$(npm root -g) node tools/dev/missions/cost.mjs URL [phone|desk] [--secs 12] [--ids bkk/sit,side/saensaep] [--who] [--runs 1]
// First somebody stands in Bangkok and plays no story: milliseconds a frame of js/play/missions/ and of all it calls, in others' files too.
// Then each story of --ids is begun from there: every task over 50 ms of its first --secs 25 seconds, and the longest frame once the picture is light.
// --who takes a profile as well and names the functions (an unpacked checkout); it costs time itself, so its numbers are not for a table.
// No graphics card here: every order to draw is dropped.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  WHO = args.includes('--who') && args.splice(args.indexOf('--who'), 1),
  SECS = +opt('secs', 12),
  IDS = opt('ids', 'bkk/sit,side/saensaep,side/phetchabun').split(',').filter(Boolean),
  [url, kind = 'phone'] = args;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
  short = (u) => u.replace(/^.*\/(js|lib)\//, '$1/').replace(/\?.*/, '');
async function open() {
  const x = await b.newContext(kind === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined, locale: 'en-GB' } : { viewport: { width: 1600, height: 900 }, locale: 'en-GB' }), // prettier-ignore
    p = await x.newPage(),
    cdp = await x.newCDPSession(p);
  p.setDefaultTimeout(200000);
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript(() => {
    window.LONG = [];
    new PerformanceObserver((l) => LONG.push(...l.getEntries().map((e) => [e.startTime, e.duration]))).observe({ type: 'longtask' }); // prettier-ignore
    const G = WebGL2RenderingContext.prototype;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'])
      G[n] = () => {};
    const ext = G.getExtension;
    G.getExtension = function (n) {
      const x = ext.call(this, n);
      if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = () => {};
      return x;
    };
  });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForSelector('#load.done', { state: 'attached' });
  await p.evaluate(() => {
    // the governor would try a smaller picture: without a graphics card that stands still for a second and says nothing about the page
    if (window.B?.gov) B.gov.frame = () => {};
    window.FRAMES = 0;
    const f = () => (FRAMES++, requestAnimationFrame(f));
    f();
  });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 300 });
  await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelector('#go [data-go=walk]').click());
  await p.waitForTimeout(22000);
  return { p, cdp, x };
}
/** [functions with what they call, own time], ms, between two times of the profile's clock */
function told(profile, parts) {
  const id = new Map(profile.nodes.map((n) => [n.id, n]));
  for (const n of profile.nodes) for (const c of n.children || []) id.get(c).up = n;
  return parts.map(([from, to]) => {
    const all = {},
      own = {};
    let t = profile.startTime,
      stories = 0;
    profile.samples.forEach((s, i) => {
      t += profile.timeDeltas[i];
      if (t < from || t > to) return;
      const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000,
        seen = new Set();
      let mine = false;
      for (let n = id.get(s); n; n = n.up) {
        const c = n.callFrame,
          k = c.url ? `${c.functionName || '-'} ${short(c.url)}:${c.lineNumber + 1}` : c.functionName;
        if (n === id.get(s)) own[k] = (own[k] || 0) + ms;
        if (/js\/play\/missions\//.test(c.url)) mine = true;
        if (!seen.has(k)) (seen.add(k), (all[k] = (all[k] || 0) + ms));
      }
      if (mine) stories += ms;
    });
    const top = (o, n) => Object.entries(o).filter(([k]) => !/^\((root|idle|program)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n); // prettier-ignore
    return { stories, all: top(all, 24), own: Object.entries(own).filter(([k]) => k !== '(idle)').sort((a, b) => b[1] - a[1]).slice(0, 12), sized: Object.entries(all).filter(([k]) => /setSize|resize|gov/i.test(k)), mine: top(Object.fromEntries(Object.entries(all).filter(([k]) => /js\/play\/missions\//.test(k))), 12) }; // prettier-ignore
  });
}
/** When a function of that name was first seen, on the profile's clock */
function began(profile, name) {
  const ids = new Set(profile.nodes.filter((n) => n.callFrame.functionName === name).map((n) => n.id));
  let t = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) {
    t += profile.timeDeltas[i];
    if (ids.has(profile.samples[i])) return t;
  }
  return NaN;
}
/** The dearest 50 ms of all whose stack goes through such files: [ms, the outermost of their functions there, ms in all] */
function dearest(profile, files) {
  const id = new Map(profile.nodes.map((n) => [n.id, n])),
    L = [];
  for (const n of profile.nodes) for (const c of n.children || []) id.get(c).up = n;
  let t = profile.startTime,
    sum = 0,
    all = 0,
    best = [0, '-'];
  profile.samples.forEach((s, i) => {
    t += profile.timeDeltas[i];
    let f = null;
    for (let n = id.get(s); n; n = n.up)
      if (files.test(n.callFrame.url))
        f = `${n.callFrame.functionName || '-'} ${short(n.callFrame.url)}:${n.callFrame.lineNumber + 1}`;
    const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000;
    if (!f) return;
    L.push([t, ms, f]);
    sum += ms;
    all += ms;
    while (L[0][0] < t - 50000) sum -= L.shift()[1];
    if (sum <= best[0]) return;
    const by = {};
    for (const [, m, k] of L) by[k] = (by[k] || 0) + m;
    best = [sum, Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v.toFixed(0)})`).join(', ')]; // prettier-ignore
  });
  return [...best, all];
}
{
  const { p, cdp, x } = await open();
  await cdp.send('Profiler.start');
  const n = await p.evaluate(() => FRAMES);
  await p.waitForTimeout(SECS * 1000);
  const { profile } = await cdp.send('Profiler.stop'),
    f = (await p.evaluate(() => FRAMES)) - n,
    [o] = told(profile, [[0, 1e18]]);
  console.log(`${kind}, no story: ${(o.stories / f).toFixed(3)} ms a frame, ${(f / SECS).toFixed(0)} frames a second`);
  if (WHO) for (const [k, v] of o.mine) console.log(`    ${(v / f).toFixed(4)} ms  ${k}`);
  await x.close();
}
for (const id of IDS) {
  const { p, cdp, x } = await open();
  if (WHO) await cdp.send('Profiler.start');
  const at = await p.evaluate(async (id) => {
    const { play } = await import(new URL('js/play/index.js', document.baseURI).href).catch(() => ({}));
    const P = play ?? window.B?.mods.play?.play;
    // eight milliseconds of a function with a name, by which the profile's clock is set
    (function setsTheClock() {
      window.MARK = performance.now();
      while (performance.now() < MARK + 8);
    })();
    await new Promise((ok) => setTimeout(ok, 300));
    LONG.length = 0;
    const t = performance.now();
    window.BEGUN = P.story.start(id, { again: true });
    // when the curtain begins to rise
    const c = document.querySelector('#curtain');
    window.LIGHT = t;
    if (+c.style.opacity) await new Promise((ok) => { const f = () => (+c.style.opacity ? requestAnimationFrame(f) : ok((window.LIGHT = performance.now()))); f(); }); // prettier-ignore
    return t;
  }, id);
  await p.waitForTimeout(25000);
  if (!(await p.evaluate(() => BEGUN))) console.log(id + ': did not begin');
  const [long, mark, light] = await p.evaluate(() => [LONG, MARK, LIGHT]),
    L = long.filter((e) => e[0] + e[1] >= at);
  const seen = L.filter((e) => e[0] > light);
  console.log(`${kind}, ${id}: light after ${((light - at) / 1000).toFixed(1)}s; over 50 ms before that ${L.length - seen.length}, longest ${Math.round(Math.max(0, ...L.filter((e) => e[0] <= light).map((e) => e[1])))}; after it ${seen.length}, longest ${Math.round(Math.max(0, ...seen.map((e) => e[1])))}: ${seen.map(([t, d]) => `${Math.round(d)} at ${((t - at) / 1000).toFixed(1)}s`).join(', ')}`); // prettier-ignore
  if (WHO) {
    const { profile } = await cdp.send('Profiler.stop'),
      cast = dearest(profile, /js\/(play\/missions\/|th\/folk\/|traffic\/figure|play\/hero\/)/),
      most = (seen.length ? seen : L).toSorted((a, b) => b[1] - a[1]).slice(0, 6),
      zero = began(profile, 'setsTheClock') - mark * 1000,
      c = (t) => zero + t * 1000;
    console.log(
      `  people, their bodies and the story: at most ${cast[0].toFixed(0)} ms within 50, in ${cast[1]}; ${cast[2].toFixed(0)} ms in all`,
    );
    told(
      profile,
      most.map(([t, d]) => [c(t) - 8000, c(t + d) + 8000]),
    ).forEach((o, i) => {
      console.log(
        `  ${Math.round(most[i][1])} ms at ${((most[i][0] - at) / 1000).toFixed(1)}s, of them ${o.stories.toFixed(0)} in js/play/missions/`,
      );
      for (const [k, v] of o.all.filter(([k]) => !/lib\/|main\.js/.test(k)).slice(0, 10))
        if (v > most[i][1] * 0.12) console.log(`    ${v.toFixed(0)} ms  ${k}`);
      if (o.sized.length) console.log('    pictures made anew: ' + o.sized.map(([k, v]) => `${v.toFixed(0)} ${k}`).join(', '));
      console.log('    own: ' + o.own.slice(0, 4).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(', ')); // prettier-ignore
    });
  }
  await x.close();
}
await b.close();
