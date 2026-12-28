// One of the three stories of the start screen, from the finger on its picture to the card at the end, as a phone has it, on the packed page too:
//   NODE_PATH=$(npm root -g) node tools/dev/missions/tap.mjs URL bkk/sit /abs/prefix [--every 8] [--most 1500] [--pick 0] [--rest 90]
// rest: so many seconds of a race the hands do nothing, to see it lost
// The robot of auto.js plays. The page is told thirty pictures a second and goes at most twice as fast as the clock; only what is photographed is drawn,
// so this says what one sees and whether it can be finished, not how smoothly it goes. Pictures PREFIX-NN.png: at every step, every line of a scene, and
// every so many seconds of the game.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium, devices } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  args = process.argv.slice(2),
  opt = (k, d) => (args.includes('--' + k) ? args.splice(args.indexOf('--' + k), 2)[1] : d),
  EVERY = +opt('every', 8),
  MOST = +opt('most', 1500),
  PICK = +opt('pick', 0),
  REST = +opt('rest', 0),
  [url, id, pre] = args,
  t0 = Date.now(),
  sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), // prettier-ignore
  { defaultBrowserType, ...phone } = devices['iPhone 14'],
  x = await b.newContext({ ...phone, locale: 'en-GB' }),
  p = await x.newPage();
p.setDefaultTimeout(300000);
p.on('pageerror', (e) => console.log(sec(), 'PAGEERROR', e.message.slice(0, 300)));
p.on('console', (m) => m.type() === 'error' && console.log(sec(), 'CONSOLE', m.text().slice(0, 200)));
await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
await p.addInitScript(() => {
  window.BLIND = true;
  let large = 0,
    tall = 0;
  const G = WebGL2RenderingContext.prototype,
    port = G.viewport,
    veil = (o, n) => {
      const was = o[n];
      o[n] = function (...a) {
        // small pictures are made at any time: the sky is baked piece by piece into some of them. And the beds of the roads, js/cut.js: without them
        // the hill lies over the road and whoever drives there
        if (!window.BLIND || large * tall < 270000 || (large === 1024 && tall === 1024)) return was.apply(this, a);
      };
    };
  G.viewport = function (x, y, w, h) {
    ((large = w), (tall = h));
    port.call(this, x, y, w, h);
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) veil(G, n);
  const ext = G.getExtension;
  let done = false;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x && !done) {
      done = true;
      const P = Object.getPrototypeOf(x);
      for (const k in x) if (/^multiDraw/.test(k)) veil(P, k);
    }
    return x;
  };
  const r = window.requestAnimationFrame.bind(window);
  let held = [],
    clock = 0,
    last = 0;
  window.PLAY = Infinity; // frames still to go
  const pump = () =>
    r((t) => {
      if (!window.TIMED) clock = t;
      else if (window.PLAY <= 0) return void setTimeout(pump, 15);
      else ((clock += 1000 / 30), window.PLAY--);
      last = t;
      const now = held;
      held = [];
      for (const f of now) f(clock);
    });
  window.requestAnimationFrame = (f) => (held.push(f), held.length === 1 && pump(), held.length);
  window.go = (n) => ((window.PLAY = n), new Promise((ok) => { const w = () => (window.PLAY <= 0 ? ok() : setTimeout(w, 5)); w(); })); // prettier-ignore
});
await p.goto(url, { waitUntil: 'commit' });
await p.waitForSelector('#load.done', { state: 'attached' });
console.log(sec(), 'the start screen');
let n = 0;
const play = async (s) => p.evaluate((k) => go(k), Math.max(1, Math.round(s * 30))),
  shot = async (what = '') => {
    await p.evaluate(async () => {
      const k = window.PLAY;
      window.BLIND = false;
      if (window.TIMED) await go(4);
      else await new Promise((ok) => setTimeout(ok, 1500));
      window.PLAY = window.TIMED ? 0 : k;
    });
    const f = `${pre}-${String(n++).padStart(2, '0')}.png`;
    await p.screenshot({ path: f, animations: 'allow', timeout: 200000 });
    await p.evaluate(() => (window.BLIND = true));
    console.log(sec(), f.split('/').at(-1), what);
  };
await p.waitForSelector(`#go .card[data-id="${id}"]`);
await shot('before the tap');
await p.locator(`#go .card[data-id="${id}"]`).tap();
console.log(sec(), 'tapped');
await p.waitForTimeout(1200);
await shot('just after the tap');
await p.waitForFunction(() => window.B?.mods?.play?.play?.story?.run);
console.log(sec(), 'the story runs');
// the robot's hands: auto.js, with what it imports taken from the page
const robot = readFileSync(new URL('./auto.js', import.meta.url), 'utf8')
  .replace(/^import\(.*$/gm, '')
  .replace('let guide = null,\n  toScene = (E, N) => [E, -N];', 'const { toScene } = B.mods.play; let guide = play.way ?? null;')
  .replace('export function auto', 'function auto');
await p.evaluate(
  async ([robot, pick, rest]) => {
    const m = B.mods.play;
    Object.assign(window, { play: m.play, solid: m.solid, camera: m.camera, T: { t: 0, hand: { move: [0, 0], look: [0, 0] }, step: (dt) => (T.t += dt) } }); // prettier-ignore
    for (const o of Object.values(B.mods)) if (o?.hud?.way) play.way = o.hud.way;
    B.mods.missions ??= { story: play.story };
    (0, eval)(robot);
    auto(null, { pick });
    play.read = () => {
      const { hand } = T,
        i = play.input;
      T.step(1 / 30);
      for (const k of ['run', 'jump', 'use', 'brake', 'horn', 'lights', 'view', 'reset']) i[k] = !!hand[k];
      i.move = [...hand.move];
      i.look = [...hand.look];
      i.steer = hand.steer ?? hand.move[0];
      i.gas = hand.gas ?? Math.max(0, hand.move[1]);
      i.back = hand.back ?? Math.max(0, -hand.move[1]);
      const r = play.story.run;
      if (r?.step_?.do === 'race' && r.t < rest) Object.assign(i, { move: [0, 0], steer: 0, gas: 0, back: 0 });
    };
    window.PLAY = 0;
    window.TIMED = true;
  },
  [robot, PICK, REST],
);
const say = () => p.evaluate(() => { const r = play.story.run, u = r?.ui; return r ? { i: r.i, do: r.step_?.do, over: r.over, goal: u.goal?.[1], line: u.line && `${u.line.who}: ${u.line.en}`, n: u.line?.n, ask: !!u.ask, wide: !!u.wide, mode: play.mode, t: +T.t.toFixed(1) } : null; }), // prettier-ignore
  key = (s) => s && [s.i, s.wide ? s.n : 0, s.over, s.ask].join();
let was = null,
  since = 0;
for (;;) {
  const s = await say();
  if (!s) {
    console.log(sec(), 'no story runs any more');
    break;
  }
  if (key(s) !== was || since >= EVERY) {
    was = key(s);
    since = 0;
    await play(0.9);
    await shot(JSON.stringify(await say()));
  }
  if (s.over || s.t > MOST) break;
  await play(0.4);
  since += 0.4;
}
await play(2);
await shot('the end');
console.log((await p.evaluate(() => AUTO.log)).join('\n'));
await b.close();
