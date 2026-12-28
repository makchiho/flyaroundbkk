// NODE_PATH=$(npm root -g) node tools/test/firsttouch.mjs [URL] : the first touch of a visitor on a phone does what it should. From each word of the start
// screen: the first story, Walk, Drive, Fly. Tap it, then a finger as a thumb would: the tuk-tuk is steered within a second, whoever walks walks, the car
// turns and moves. The real page; nothing is drawn (every order to draw is dropped), or this machine without a graphics card would need ten minutes.
// Without a URL it serves this checkout itself.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url)),
  KIND = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }; // prettier-ignore
let url = process.argv[2],
  server;
if (!url) {
  server = createServer((q, r) => {
    const f = join(root, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
    try {
      const { size } = statSync(f);
      r.writeHead(200, { 'content-type': KIND[extname(f)] || 'application/octet-stream', 'content-length': size });
      createReadStream(f).pipe(r);
    } catch {
      r.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  url = `http://127.0.0.1:${server.address().port}/`;
}
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const undrawn = () => {
  const G = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'])
    G[n] = () => {};
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const x = ext.call(this, n);
    if (n === 'WEBGL_multi_draw' && x) for (const k in x) if (/^multiDraw/.test(k)) Object.getPrototypeOf(x)[k] = () => {};
    return x;
  };
};
const T0 = Date.now(),
  since = () => ((Date.now() - T0) / 1000).toFixed(0) + ' s';
const say = process.env.TALK ? (...a) => console.log(since(), ...a) : () => {};
async function open(name) {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-GB' }),
    p = await x.newPage(),
    cdp = await x.newCDPSession(p);
  p.setDefaultTimeout(90000);
  await p.addInitScript(undrawn);
  // a browser that keeps nothing: asking for the memory throws
  if (name === 'forgetful')
    await p.addInitScript(() => {
      for (const k of ['localStorage', 'sessionStorage'])
        Object.defineProperty(window, k, { configurable: true, get: () => { throw new DOMException('denied', 'SecurityError'); } }); // prettier-ignore
    });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForSelector('#load.done', { state: 'attached' });
  await p.waitForFunction(() => document.querySelector('#go button')?.checkVisibility({ opacityProperty: true, visibilityProperty: true })); // prettier-ignore
  await p.evaluate(async () => {
    const m = (n) => import(new URL(n, document.baseURI).href);
    window.PL = (await m('js/play/index.js')).play;
    window.BIRD = (await m('js/mods.js')).mods.bird.state;
  });
  const put = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  return { p, x, put, cdp };
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const until = async (p, f, what, s = 40) => {
  await p.waitForFunction(f, null, { polling: 50, timeout: s * 1000 }).catch(() => assert.fail(`${what}: not after ${s} s`));
};
// a thumb: down, a way in eight steps of 40 ms, and it stays there
const drag = async (put, x, y, dx, dy) => {
  await put('touchStart', x, y);
  for (let i = 1; i <= 8; i++) (await wait(0.04), await put('touchMove', x + (dx * i) / 8, y + (dy * i) / 8));
};
const middle = (p, q) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q); // prettier-ignore
const CASES = {
  async story({ p, put }) {
    await p.locator('#go [data-go=story]').first().tap();
    await until(
      p,
      () => PL.story?.run && document.querySelector('.h-task.on')?.innerText.trim(),
      'the task of the first story',
      10,
    );
    assert(await p.evaluate(() => BIRD.auto), 'the story begins in a tuk-tuk that flies by itself');
    await drag(put, 120, 420, 90, 0);
    await until(p, () => !BIRD.auto, 'the story: a finger steers', 1);
  },
  // tapped at once, before the crowd has begun: whoever speaks in the first scene stands there all the same
  async race({ p }) {
    await p.locator('#go .card').nth(1).tap();
    await until(p, () => document.body.classList.contains('telling'), 'the first scene of the race', 60);
    const there = () => ['yot', 'jit'].every((id) => [...PL.folk.minds].some((q) => q.id === 'story/' + id));
    await until(p, there, 'both who speak in it', 5);
  },
  async walk({ p, put }) {
    await p.locator('#go [data-go=walk]').tap();
    await until(p, () => PL.mode === 'foot' && document.querySelector('#hud > .stick')?.checkVisibility(), 'on foot');
    const [x, y] = await middle(p, '#hud > .stick');
    await p.evaluate(() => (window.WAS = [PL.me.x, PL.me.z]));
    await drag(put, x, y, 0, -50);
    await until(p, () => Math.hypot(PL.me.x - WAS[0], PL.me.z - WAS[1]) > 0.5, 'Walk: the thumb walks', 12); // on its way down it is not lost: it walks as soon as one stands
  },
  async drive({ p, put }) {
    await p.locator('#go [data-go=drive]').tap();
    await until(
      p,
      () => PL.mode === 'drive' && PL.ride && document.querySelector('#hud > .stick')?.checkVisibility(),
      'at the wheel',
    );
    // nobody has touched a pedal yet: the stick pushed forward drives too
    await p.evaluate(() => (window.WAS = [PL.me.x, PL.me.z]));
    await drag(put, ...(await middle(p, '#hud > .stick')), 0, -50);
    await until(p, () => Math.hypot(PL.me.x - WAS[0], PL.me.z - WAS[1]) > 0.5, 'Drive: the stick alone drives', 3);
    await put('touchEnd');
    const [x, y] = await middle(p, '#hud .p-gas');
    await p.evaluate(() => (window.WAS = [PL.me.x, PL.me.z]));
    await put('touchStart', x, y);
    await until(p, () => Math.hypot(PL.me.x - WAS[0], PL.me.z - WAS[1]) > 0.5, 'Drive: the pedal drives', 3);
    await put('touchEnd');
    await drag(put, ...(await middle(p, '#hud > .stick')), 50, 0);
    await until(p, () => PL.input.steer > 0.5, 'Drive: the thumb turns the wheel', 1);
    await put('touchEnd');
    await p.evaluate(() => document.querySelector('#hud').classList.remove('first')); // the horn comes once the pedals are known
    await put('touchStart', ...(await middle(p, '#hud .p-horn')));
    await wait(0.2);
    await put('touchEnd');
    await until(p, () => document.querySelector('#snd').getAttribute('aria-pressed') === 'true', 'Drive: the horn is heard', 6);
  },
  async fly({ p, put }) {
    await p.locator('#go [data-go=fly]').tap();
    await until(p, () => PL.mode === 'fly' && !document.querySelector('#go')?.checkVisibility({ opacityProperty: true, visibilityProperty: true }), 'in the air', 10); // prettier-ignore
    await wait(0.5);
    await p.evaluate(() => (window.WAS = BIRD.yaw));
    await drag(put, 120, 420, 90, 0);
    await until(p, () => !BIRD.auto && Math.abs(BIRD.yaw - WAS) > 0.02, 'Fly: a finger steers', 1);
  },
  // several fingers: gas, wheel and handbrake at once; each lets go of its own; and when a call comes in all of them do
  async hands({ p, cdp }) {
    await p.locator('#go [data-go=drive]').tap();
    await until(p, () => PL.mode === 'drive' && PL.ride && document.querySelector('#hud > .stick')?.checkVisibility(), 'at the wheel'); // prettier-ignore
    await p.evaluate(async () => (await import(new URL('js/play/hud/first.js', document.baseURI).href)).over());
    await p.waitForFunction(() => getComputedStyle(document.querySelector('.p-hand')).pointerEvents !== 'none', null, { timeout: 40000 }); // prettier-ignore
    await wait(1);
    const [gx, gy] = await middle(p, '.p-gas'),
      [hx, hy] = await middle(p, '.p-hand'),
      [sx, sy] = await middle(p, '#hud > .stick'),
      G = { x: gx, y: gy, id: 1 },
      S = { x: sx, y: sy, id: 2 },
      H = { x: hx, y: hy, id: 3 },
      send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', G);
    await send('touchStart', G, S);
    await send('touchMove', G, ((S.x += 45), S));
    await send('touchStart', G, S, H);
    await until(p, () => PL.input.gas && PL.input.steer > 0.5 && PL.input.brake, 'three fingers: gas, wheel, handbrake', 3);
    await send('touchEnd', H);
    await until(p, () => PL.input.gas && PL.input.steer > 0.5 && !PL.input.brake, 'the handbrake let go, the others not', 3);
    await p.evaluate(() => dispatchEvent(new Event('blur')));
    await until(p, () => !PL.input.gas && Math.abs(PL.input.steer) < 0.05, 'a call comes in: nothing stays pressed', 3);
  },
  // from high up: the menu is there, the city's name only over the city, and "Land" comes down
  async high({ p }) {
    await p.locator('#go [data-go=fly]').tap();
    await until(p, () => PL.mode === 'fly' && !document.querySelector('#go')?.checkVisibility({ opacityProperty: true, visibilityProperty: true }), 'in the air', 10); // prettier-ignore
    await until(p, () => document.querySelector('.h-menu')?.checkVisibility(), 'a menu in the air', 10);
    await p.evaluate(() => ((BIRD.auto = false), (BIRD.p.y = 520)));
    await wait(1);
    await p.locator('#land').tap();
    await until(p, () => PL.mode === 'foot', 'Land from 520 m', 40);
  },
};
// a gamepad and nothing else: the cross and A choose "Fly", the stick steers, Start is the menu and B leads back
CASES.pad = async ({ p }) => {
  await p.evaluate(() => {
    window.G = { id: 'pad', index: 0, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; // prettier-ignore
    navigator.getGamepads = () => [G];
  });
  const b = async (i) => {
    for (const on of [true, false]) {
      await p.evaluate(([i, on]) => Object.assign(G.buttons[i], { pressed: on, value: +on }), [i, on]);
      await wait(0.4);
    }
  };
  for (let i = 0; i < 12 && (await p.evaluate(() => document.activeElement.dataset.go !== 'fly')); i++) await b(13);
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.go),
    'fly',
    'the cross walks through the words of the start',
  );
  await b(0);
  await until(p, () => PL.mode === 'fly' && !document.querySelector('#go')?.checkVisibility({ opacityProperty: true, visibilityProperty: true }), 'A takes the word', 10); // prettier-ignore
  await p.evaluate(() => (G.axes[0] = 0.8));
  await until(p, () => !BIRD.auto, 'the stick steers', 5);
  await p.evaluate(() => (G.axes[0] = 0));
  await until(p, () => document.querySelector('#hud.air:not([hidden])'), 'the interface in the air', 10);
  await b(9);
  await until(p, () => !document.querySelector('#menu').hidden, 'Start opens the menu', 3);
  await b(1);
  await until(p, () => document.querySelector('#menu').hidden, 'B leads back', 3);
};
CASES.forgetful = async (o) => {
  await CASES.drive(o);
  await until(o.p, () => PL.missions?.list, 'the stories, in a browser that keeps nothing');
};
// a friend asks to come while the menu or the map lies over the street: it can be read and answered there
CASES.asked = async (o) => {
  await CASES.walk(o);
  const { p } = o,
    tap = (name) => p.getByRole('button', { name, exact: true }).filter({ visible: true }).first().tap({ timeout: 8000 });
  await p.evaluate(() => {
    window.SAID = [];
    const O = Object.create(PL.online ?? null, { asks: { writable: true, value: null } });
    Object.defineProperty(PL, 'online', { configurable: true, value: O });
    window.ASK = () => (O.asks = { visit: true, words: { en: 'A friend wants to come to you', th: 'ก' }, answer: (v) => (SAID.push(v), (O.asks = null)) }); // prettier-ignore
  });
  const open = (id) => p.evaluate((id) => !!document.querySelector(id) && !document.querySelector(id).hidden, id),
    sheet = () => p.evaluate(() => !!document.querySelector('.sheet:not([hidden])'));
  for (const where of ['menu', 'map']) {
    await p.evaluate(() => document.querySelector('.h-menu').click());
    await until(p, () => !document.querySelector('#menu').hidden, 'the menu', 5);
    if (where === 'map') await tap('Map');
    for (const [word, v] of [
      ['No, thanks', false],
      ['Yes', true],
    ]) {
      // prettier-ignore
      await p.evaluate(() => ASK());
      await until(p, () => document.querySelector('.asked:not([hidden])'), `the question over the ${where}`, 5);
      await tap(word);
      assert.equal(await p.evaluate(() => SAID.pop()), v, `${word} over the ${where}`);
      assert.equal(await open('.asked'), false, 'the question goes');
      assert.equal(await sheet(), !v, v ? `the ${where} closes, one sees who comes` : `the ${where} stays`);
    }
  }
};
let bad = 0;
for (const [name, run] of Object.entries(CASES)) {
  if (process.env.ONLY && process.env.ONLY !== name) continue;
  const o = await open(name);
  o.p.on('pageerror', (e) => (bad++, console.log(`firsttouch ${name}: ${e.message}`)));
  say(name, 'open');
  await run(o).catch((e) => (bad++, console.log(`firsttouch ${name}: ${e.message}`)));
  say(name, 'done');
  await o.x.close();
}
await b.close();
server?.close();
console.log(
  bad
    ? `firsttouch: ${bad} wrong`
    : 'firsttouch ok: the first story, the race, Walk, Drive, Fly, several fingers, down from high up, no memory, a gamepad, a friend who asks',
);
process.exit(bad ? 1 : 0);
