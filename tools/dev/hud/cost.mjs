// What everything written over the picture costs while one plays, on the real page:
//   NODE_PATH=$(npm root -g) node tools/dev/hud/cost.mjs URL [phone|desk] [--secs 12] [--only stand,walk,drive,led,fly,map] [--who]
// An unpacked checkout, or the names of the functions are those of the packer. This machine has no graphics card, so every order to draw is dropped.
// Per case and frame: the milliseconds of js/play/hud/, js/play/map.js and js/ui.js (own time of their functions and of what the browser does for them),
// and how often in a second the browser had to work out styles, lay the page out (forced: in the middle of a script that asked for a size) and paint,
// with the milliseconds of that per frame. --who: the functions, who forced a layout, and what was painted.
// At the end: the seconds from the touch on "Anywhere" until the map stands, and what the closed map keeps.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  WHO = args.includes('--who') && args.splice(args.indexOf('--who'), 1),
  SECS = +opt('secs', 12),
  ONLY = opt('only', 'stand,walk,drive,led,fly,map').split(','),
  [url, kind = 'phone'] = args;
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  x = await b.newContext(kind === 'phone' ? { ...devices['iPhone 14'], defaultBrowserType: undefined, locale: 'en-GB' } : { viewport: { width: 1600, height: 900 }, locale: 'en-GB' }), // prettier-ignore
  p = await x.newPage(),
  cdp = await x.newCDPSession(p);
p.setDefaultTimeout(200000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.addInitScript(() => {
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
const wait = (s) => p.waitForTimeout(s * 1000);
await p.goto(url, { waitUntil: 'commit' });
await p.waitForSelector('#load.done', { state: 'attached' });
await wait(4);
await p.evaluate(async () => {
  const m = (n) => import(new URL(n, document.baseURI).href);
  window.PL = (await m('js/play/index.js')).play;
  window.HUD = (await m('js/play/hud/index.js')).hud;
  const { O } = await m('js/land/frame.js');
  window.EN = () => [PL.me.x + O.x, -PL.me.z - O.z];
  window.ME = () => ({ E: EN()[0], N: EN()[1], x: PL.me.x, z: PL.me.z });
  window.WAY = await m('js/play/hud/way.js');
  window.BIRD = (await m('js/mods.js')).mods.bird;
  window.FRAMES = 0;
  const f = () => (FRAMES++, requestAnimationFrame(f));
  f();
});
const MINE = /js\/(play\/hud\/|play\/map\.js|ui\.js)/,
  at = (u) => u.replace(/^.*\/js\//, 'js/').replace(/\?.*/, '');
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 400 });
async function measure(name) {
  if (!ONLY.includes(name)) return;
  const events = [],
    take = (e) => events.push(...e.value);
  cdp.on('Tracing.dataCollected', take);
  const n0 = await p.evaluate(() => FRAMES);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: 'devtools.timeline,disabled-by-default-devtools.timeline.stack,disabled-by-default-devtools.timeline' }); // prettier-ignore
  await wait(SECS);
  const over = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
  await cdp.send('Tracing.end');
  await over;
  cdp.off('Tracing.dataCollected', take);
  const frames = (await p.evaluate(() => FRAMES)) - n0,
    sum = {},
    by = {};
  const main = events.filter((e) => e.ph === 'X');
  for (const e of main) {
    const what = { UpdateLayoutTree: 'styles', Layout: 'layouts', Paint: 'paints', PrePaint: 'prepaint', Layerize: 'layerize' }[
      e.name
    ];
    if (!what) continue;
    const s = (sum[what] ||= { n: 0, ms: 0, forced: 0 });
    s.n++;
    s.ms += (e.dur || 0) / 1000;
    s.of = (s.of || 0) + (e.args?.elementCount || 0);
    const stack = e.args?.beginData?.stackTrace ?? e.args?.data?.stackTrace;
    if (stack?.length && what !== 'paints') {
      s.forced++;
      const q = stack[0],
        k = `${what} asked for by ${q.functionName || '?'} ${at(q.url)}:${q.lineNumber}`;
      by[k] = (by[k] || 0) + 1;
    }
    if (what === 'paints') {
      const c = e.args.data.clip,
        k = `painted ${e.args.data.nodeName ?? ''} ${Math.round(Math.max(...c.filter((_, i) => !(i & 1))) - c[0])} x ${Math.round(Math.max(...c.filter((_, i) => i & 1)) - c[1])}`; // prettier-ignore
      by[k] = (by[k] || 0) + 1;
    }
  }
  await cdp.send('Profiler.start');
  const n1 = await p.evaluate(() => FRAMES);
  await wait(SECS);
  const { profile } = await cdp.send('Profiler.stop'),
    f2 = (await p.evaluate(() => FRAMES)) - n1,
    id = new Map(profile.nodes.map((n) => [n.id, n])),
    fun = {};
  for (const n of profile.nodes) for (const c of n.children || []) id.get(c).up = n;
  let mine = 0;
  profile.samples.forEach((s, i) => {
    const ms = profile.timeDeltas[i] / 1000;
    // to the innermost function of ours; what the browser itself does below it counts for it, other files' functions do not
    for (let n = id.get(s); n; n = n.up) {
      const c = n.callFrame;
      if (!c.url && c.functionName !== '(root)' && !/^\((idle|program|garbage)/.test(c.functionName)) continue;
      if (MINE.test(c.url)) ((mine += ms), (fun[`${c.functionName || '?'} ${at(c.url)}:${c.lineNumber + 1}`] = (fun[`${c.functionName || '?'} ${at(c.url)}:${c.lineNumber + 1}`] || 0) + ms)); // prettier-ignore
      break;
    }
  });
  const per = (k) => (sum[k] ? `${k} ${(sum[k].n / SECS).toFixed(1)}/s${sum[k].forced ? ` (${(sum[k].forced / SECS).toFixed(1)} asked for by scripts)` : ''} ${(sum[k].ms / frames).toFixed(2)} ms${sum[k].of ? ` (${(sum[k].of / sum[k].n).toFixed(1)} elements)` : ''}` : k + ' 0'); // prettier-ignore
  console.log(`${kind} ${name}: ${(frames / SECS).toFixed(0)} frames/s; own script ${(mine / f2).toFixed(3)} ms a frame; ${['styles', 'layouts', 'prepaint', 'paints', 'layerize'].map(per).join('; ')}`); // prettier-ignore
  if (WHO) {
    const run = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${a.animationName || a.transitionProperty} of ${a.effect.target?.id || a.effect.target?.className}${a.effect.pseudoElement || ''}`)); // prettier-ignore
    if (run.length) console.log('    still running: ' + run.join(', '));
    for (const [k, v] of Object.entries(fun).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`    ${(v / f2).toFixed(4)} ms  ${k}`); // prettier-ignore
    for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`    ${(v / SECS).toFixed(1)}/s  ${k}`); // prettier-ignore
  }
}
const heap = async () => {
  await cdp.send('HeapProfiler.collectGarbage');
  const pics = await p.evaluate(
    () => [...document.querySelectorAll('canvas:not(#c)')].reduce((n, c) => n + c.width * c.height * 4, 0) / 1e6,
  );
  return [(await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6, pics];
};
const down = (k) => p.evaluate((k) => dispatchEvent(new KeyboardEvent('keydown', { code: k, bubbles: true })), k),
  up = (k) => p.evaluate((k) => dispatchEvent(new KeyboardEvent('keyup', { code: k, bubbles: true })), k);
const tap = (q) => p.evaluate((q) => document.querySelector(q).click(), q);
if (ONLY.some((o) => o !== 'map' && o !== 'fly')) {
  await tap('#go [data-go=walk]');
  await p.waitForFunction(() => PL.mode === 'foot');
  await wait(22);
  await measure('stand');
  await down('KeyW');
  await measure('walk');
  await up('KeyW');
  if (ONLY.some((o) => o === 'drive' || o === 'led')) {
    await p.evaluate(() => PL.enter('drive', { ride: 'sedan', x: PL.me.x, z: PL.me.z, yaw: PL.me.yaw }));
    await wait(5);
    await down('KeyW');
    await measure('drive');
    await up('KeyW');
    await p.evaluate(() => WAY.lead(EN()[0] + 2500, EN()[1] + 1500, ['Test', 'Test'], ME(), 'car', {}));
    await wait(5);
    await down('KeyW');
    await measure('led');
    await up('KeyW');
    await p.evaluate(() => WAY.stop());
  }
}
if (ONLY.includes('fly')) {
  await p.evaluate(() => (PL.enter('fly', { sudden: true }), BIRD.steer?.()));
  await wait(12);
  await measure('fly');
}
if (ONLY.includes('map')) {
  if (ONLY.length > 1) (await p.reload({ waitUntil: 'commit' }), await p.waitForSelector('#load.done', { state: 'attached' }));
  // what the game itself still fetches must not count as the map's
  let a = await heap();
  for (let i = 0; i < 12; i++) {
    await wait(5);
    const b = await heap();
    if (Math.abs(b[0] - a[0]) < 0.4) break;
    a = b;
  }
  const kept = () => p.evaluate(async () => (await import(new URL('js/play/hud/squares.js', document.baseURI).href)).held()).then((h) => `${h.n} squares ${(h.bytes / 1e6).toFixed(1)} MB`); // prettier-ignore
  const s0 = await kept();
  const ms = await p.evaluate(async () => {
    const t = performance.now();
    document.querySelector('#go [data-go=anywhere]').click();
    const c = () => document.querySelector('.a-map');
    while (!c()?.checkVisibility() || c().width < 10) await new Promise(requestAnimationFrame);
    const first = performance.now() - t;
    // it stands when nothing changes for half a second: a small copy is compared
    const g = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }).getContext('2d', {
      willReadFrequently: true,
    });
    let was = '',
      since = performance.now();
    while (performance.now() - since < 1200 && performance.now() - t < 30000) {
      g.drawImage(c(), 0, 0, 64, 64);
      const d = g.getImageData(0, 0, 64, 64).data.join();
      if (d !== was) ((was = d), (since = performance.now()));
      await new Promise((r) => setTimeout(r, 60));
    }
    return [first, since - t];
  });
  const open = await heap(),
    s1 = await kept();
  await p.evaluate(() => document.querySelector('.a-map').parentElement.querySelector('.sheet-close').click());
  await wait(3);
  const shut = await heap(),
    f = (v) => `${v[0].toFixed(1)} MB heap + ${v[1].toFixed(1)} MB pictures in the page`;
  console.log(`${kind} map: there after ${ms[0].toFixed(0)} ms, whole after ${ms[1].toFixed(0)} ms; before ${f(a)}; open ${f(open)}; closed ${f(shut)}; squares ${s0}, ${s1}, ${await kept()}`); // prettier-ignore
}
await b.close();
