// From "Walk" at the start to the first step, in milliseconds after the tap: NODE_PATH=$(npm root -g) node tools/dev/hud/firststep.mjs URL [phone|desk] [times]
// Nothing is drawn, so it is the page's own work and not that of the graphics card. The tap comes as soon as the words stand there, the worst case.
//   foot: the game has taken it up   furnished: poles and stands have their places   put down: one stands   near: the models within 25 m are there
//   still: how long the picture stood until then, in the middle, one time in ten, at the worst
//   step: one walks   models: all that have been asked for are there   pictures: how many there were up to the first step
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_PATH + '/x.js')('playwright');
const [url = 'http://localhost:8800/hud/index.html', kind = 'desk', times = 3] = process.argv.slice(2);
const view =
  kind === 'phone'
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 900 } };
const undrawn = () => {
  const G = WebGL2RenderingContext.prototype,
    get = G.getExtension;
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'])
    G[n] = () => {};
  G.getExtension = function (n) {
    const x = get.call(this, n);
    if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = () => {};
    return x;
  };
};
const walk = async () => {
  const [{ play }, spot, pile] = await Promise.all(
    ['js/play/index.js', 'js/play/spot.js', 'js/th/roadside/pile.js'].map((n) => import(new URL(n, document.baseURI).href)),
  );
  const seen = {},
    t = performance.now(),
    once = (n, v) => v && (seen[n] ??= Math.round(performance.now() - t));
  document.querySelector('#go [data-go=walk]').click();
  play.on('place', () => once('put down', true));
  let last = t;
  const gaps = [];
  for (let n = 1; performance.now() - t < 60000 && !seen.models; n++) {
    await new Promise(requestAnimationFrame);
    const now = performance.now();
    if (!seen.step) gaps.push(now - last);
    last = now;
    if (play.mode !== 'foot') continue;
    const { me } = play;
    once('foot', true);
    once('furnished', spot.furnished(me.x, me.z));
    if (play.input.move[1] === 0) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
    if (!seen['put down']) continue;
    once('near', pile.stands?.(me.x, me.z));
    if (once('step', Math.hypot(me.vx || 0, me.vz || 0) > 0.3)) seen.pictures ??= n;
    if (seen.step) once('models', pile.settled());
  }
  gaps.sort((a, b) => a - b);
  // how long the picture stood still until the first step: usually, one time in ten, at the worst; ms
  seen.still = [0.5, 0.9, 1].map((k) => Math.round(gaps[Math.ceil(gaps.length * k) - 1]));
  return seen;
};
for (let i = 0; i < +times; i++) {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await (await b.newContext(view)).newPage();
  p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => console.log('fault', e.message));
  await p.addInitScript(undrawn);
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForSelector('#load.done', { state: 'attached' });
  console.log(kind, JSON.stringify(await p.evaluate(walk)));
  await b.close();
}
