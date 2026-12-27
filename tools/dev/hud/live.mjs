// The page as a visitor has it, no ?still: opens, waits for the first words, does what it is told and takes a picture after each step.
//   node tools/dev/hud/live.mjs OUT WxH[@touch] "css to click | js | seconds" ...     -> $THAI/shots/OUT-0.png ...
// Without a graphics card a frame takes a second or more: this shows whether things happen and in what order, not how smoothly.
import { createRequire } from 'node:module';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/x.js' : import.meta.url),
  { chromium } = require('playwright'),
  S = process.env.THAI || process.env.HOME + '/thai',
  Q = require(S + '/tools/queue.js'),
  [out, size, ...steps] = process.argv.slice(2),
  [w, h] = size.split('@')[0].split('x').map(Number),
  touch = /touch/.test(size);
process.on('exit', Q.free);
await Q.slot('hud');
const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }),
  p = await x.newPage(),
  t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
p.setDefaultTimeout(400000);
// frames stand still while a picture is taken or something is touched, or those never get their turn
await p.addInitScript(() => {
  const r = window.requestAnimationFrame.bind(window),
    held = [];
  window.requestAnimationFrame = (f) => (window.HOLD ? held.push(f) : r(f));
  window.hold = (on) => {
    window.HOLD = on;
    if (!on) for (const f of held.splice(0)) r(f);
  };
});
// what somebody had who has been here before: KEPT='{"last":[E,N,yaw,"foot",null]}'
if (process.env.KEPT) await p.addInitScript((s) => localStorage.setItem('thailand-1', s), process.env.KEPT);
// NET=1: what the workers of the map fetch, when they asked for it and when it was there
if (process.env.NET) p.on('worker', (w) => /ink|desk/.test(w.url()) && console.log(sec(), 'worker', w.url().split('/').pop()));
if (process.env.NET)
  for (const [e, f] of [
    ['request', (r) => r],
    ['requestfinished', (r) => r],
    ['requestfailed', (r) => r],
  ])
    // prettier-ignore
    x.on(e, (r) => /th\/(land|net|map|areas)|water\.png/.test(f(r).url()) && console.log(sec(), e, r.url().split('/').slice(-3).join('/')));
let told = 0;
// what the page saves lies beside the pictures
p.on('download', async (d) => {
  const to = `${S}/shots/${out}-${d.suggestedFilename()}`;
  await d.saveAs(to);
  console.log(sec(), 'saved', to);
});
p.on('pageerror', (e) => console.log(sec(), 'PAGEERROR', e.message, (e.stack || '').split('\n')[1]));
p.on(
  'console',
  (m) => (m.type() === 'error' || /^map/.test(m.text())) && told++ < 20 && console.log(sec(), m.text().slice(0, 300)),
);
await p.route(/fonts\.googleapis/, (r) =>
  r.fulfill({ status: 302, headers: { location: 'http://localhost:8800/work/fonts/kanit.css' } }),
);
await p.goto('http://localhost:8800/hud/index.html?lite');
await p.waitForSelector('#go button');
await p.waitForFunction(
  () => !document.getElementById('load') || getComputedStyle(document.getElementById('load')).opacity < 0.05,
);
console.log(sec(), 'the first words are there');
let n = 0;
const shot = async (what) => {
  const f = `${S}/shots/${out}-${n++}.png`;
  await p.evaluate(() => hold(true));
  await p.screenshot({ path: f, animations: 'allow' });
  const s = await p.evaluate(async () => {
    const { play } = await import(new URL('js/play/index.js', document.baseURI).href);
    return {
      mode: play.mode,
      me: [play.me.x, play.me.y, play.me.z].map(Math.round),
      offer: play.offer?.id,
      classes: document.body.className,
    };
  });
  await p.evaluate(() => hold(false));
  console.log(sec(), f, what, JSON.stringify(s));
};
await shot('start');
for (const s of steps) {
  if (/^[\d.]+$/.test(s)) await p.waitForTimeout(+s * 1000);
  else if (s.startsWith('js='))
    console.log(sec(), JSON.stringify(await p.evaluate((c) => (0, eval)(`(async()=>{${c}})()`), s.slice(3))));
  else await (touch ? p.tap(s) : p.click(s));
  await shot(s);
}
await b.close();
Q.free();
process.exit(0);
