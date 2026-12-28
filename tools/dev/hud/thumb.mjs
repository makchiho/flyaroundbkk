// Two thumbs on the glass of the test page: walking, running by pushing on, looking round meanwhile, letting go, sliding from pedal to pedal.
//   node tools/dev/hud/thumb.mjs      ten seconds; says what play.input was told
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(process.env.NODE_PATH + '/x.js'),
  { chromium } = require('playwright');
const b = await chromium.launch();
async function glass(mode) {
  const x = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }),
    p = await x.newPage(),
    cdp = await x.newCDPSession(p),
    f = {};
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto(`http://localhost:8800/hud/tools/hud-test.html?touch&mode=${mode}`);
  await p.waitForFunction(() => window.T);
  await p.waitForTimeout(500);
  const send = (type) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(f).map(([id, [x, y]]) => ({ x, y, id: +id })) });
  return {
    p,
    down: (id, x, y) => ((f[id] = [x, y]), send('touchStart')),
    move: async (id, x, y, n = 6) => {
      const [a, c] = f[id];
      for (let i = 1; i <= n; i++)
        ((f[id] = [a + ((x - a) * i) / n, c + ((y - c) * i) / n]), await send('touchMove'), await p.waitForTimeout(16));
    },
    // touchEnd lifts the one it names; a move that leaves one out lifts nobody
    up: (id) => {
      const [x, y] = f[id];
      delete f[id];
      return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id: +id }] });
    },
    wait: (ms) => p.waitForTimeout(ms),
    // what the game is told over some frames; look is added up
    hear: () =>
      p.evaluate(async () => {
        const I = T.play.input,
          s = { look: 0 };
        for (let i = 0; i < 6; i++) (await new Promise(requestAnimationFrame), (s.look += Math.abs(I.look[0])));
        return { ...s, move: I.move.map((v) => +v.toFixed(2)), run: I.run, gas: I.gas, back: I.back };
      }),
  };
}
const G = await glass('foot');
await G.down(1, 150, 260);
await G.move(1, 150, 230);
let s = await G.hear();
console.log('half way', JSON.stringify(s));
assert(s.move[1] > 0.2 && s.move[1] < 0.75 && !s.run);
await G.move(1, 150, 180);
await G.wait(500);
s = await G.hear();
console.log('pushed on', JSON.stringify(s));
assert(s.move[1] > 0.95 && s.run);
await G.down(2, 600, 120);
const [, both] = await Promise.all([G.move(2, 700, 120, 12), G.hear()]);
console.log('and looking', JSON.stringify(both));
assert(both.look > 0.02 && both.run);
await G.up(2);
await G.move(1, 150, 215);
s = await G.hear();
console.log('eased off', JSON.stringify(s));
assert(!s.run && s.move[1] > 0.2 && s.move[1] < 0.6);
await G.up(1);
s = await G.hear();
assert(!s.move[0] && !s.move[1]);
const D = await glass('drive'),
  at = (c) =>
    D.p.evaluate(
      (q) => ((r) => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector(q).getBoundingClientRect()),
      c,
    ),
  gas = await at('.p-gas'),
  back = await at('.p-back');
await D.down(1, ...back);
s = await D.hear();
assert(s.back === 1 && !s.gas);
await D.move(1, ...gas);
s = await D.hear();
console.log('slid to the other pedal', JSON.stringify(s));
assert(s.gas === 1 && !s.back);
await D.up(1);
s = await D.hear();
assert(!s.gas && !s.back);
console.log('thumbs ok');
await b.close();
