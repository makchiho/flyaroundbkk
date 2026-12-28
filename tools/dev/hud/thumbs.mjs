// Whatever can be touched on a phone is at least 44 points wide and high, and clear of the notch and the home bar.
//   node tools/dev/hud/thumbs.mjs [URL] [side]     some minutes, on the real page: the start, the map and its card, the menu with all its pages,
// on foot, at the wheel, in the air. What counts is where a finger hits it, not how large it is drawn. Ends with 1 if one is too small.
// Queue it like every browser (tools/dev/queue.js) where several work on one machine.
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_PATH + '/x.js')('playwright'),
  side = process.argv.includes('side'),
  url = process.argv.slice(2).find((a) => /^http/.test(a)) || 'http://localhost:8800/hud/index.html',
  LEAST = 44,
  insets = side ? { top: 0, bottom: 21, left: 47, right: 47 } : { top: 47, bottom: 34, left: 0, right: 0 },
  b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  x = await b.newContext({ viewport: side ? { width: 844, height: 390 } : { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-GB' }), // prettier-ignore
  p = await x.newPage(),
  faults = new Set();
p.setDefaultTimeout(240000);
p.on('pageerror', (e) => faults.add('PAGEERROR ' + e.message));
const cdp = await x.newCDPSession(p);
await cdp.send('Emulation.setSafeAreaInsetsOverride', {
  insets: Object.fromEntries(Object.entries(insets).flatMap(([k, v]) => [[k, v], [k + 'Max', v]])), // prettier-ignore
});
let all = 0;
async function look(where) {
  const L = await p.evaluate(
    ([LEAST, insets]) => {
      const out = [];
      // two that lie on each other: one of them is hit by mistake
      const V = [...document.querySelectorAll('#hud button')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })), // prettier-ignore
        call = (e) => (e.textContent.trim() || e.getAttribute('aria-label') || e.className).slice(0, 30);
      V.forEach((e, i) => {
        const a = e.getBoundingClientRect();
        for (const f of V.slice(i + 1)) {
          const c = f.getBoundingClientRect(),
            [l, r, t, u] = [Math.max(a.left, c.left), Math.min(a.right, c.right), Math.max(a.top, c.top), Math.min(a.bottom, c.bottom)]; // prettier-ignore
          if (r - l < 5 || u - t < 5) continue;
          const top = document.elementFromPoint((l + r) / 2, (t + u) / 2);
          if (e.contains(top) || f.contains(top)) out.push([call(e), `lies on "${call(f)}"`]);
        }
      });
      for (const e of document.querySelectorAll('button, a[href], input, select, [role=button], [role=radio], [role=option]')) {
        if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        let r = e.getBoundingClientRect();
        // in a list that slides: brought under the eye first
        if (r.width && (r.top < 0 || r.bottom > innerHeight - insets.bottom || r.left < 0 || r.right > innerWidth))
          (e.scrollIntoView({ block: 'center', inline: 'center' }), (r = e.getBoundingClientRect()));
        const X = Math.round(r.left + r.width / 2),
          Y = Math.round(r.top + r.height / 2),
          on = (x, y) => {
            const q = document.elementFromPoint(x, y);
            return !!q && (e === q || e.contains(q) || !!q.closest('label')?.contains(e));
          };
        if (!on(X, Y)) continue; // under something else: not to be touched now
        let [t, u, l, m] = [Y, Y, X, X];
        while (on(X, t - 1)) t--;
        while (on(X, u + 1)) u++;
        while (on(l - 1, Y)) l--;
        while (on(m + 1, Y)) m++;
        const w = m - l + 1,
          h = u - t + 1,
          bad = [];
        if (w < LEAST || h < LEAST) bad.push(`${w}x${h}`);
        if (Y < insets.top) bad.push('under the notch');
        if (Y > innerHeight - insets.bottom) bad.push('on the home bar');
        if (X < insets.left || X > innerWidth - insets.right) bad.push('at the round edge');
        const name = (e.textContent.trim() || e.getAttribute('aria-label') || e.placeholder || e.id || e.className).slice(0, 30);
        out.push([name, bad.join(', ')]);
      }
      return out;
    },
    [LEAST, insets],
  );
  all += L.length;
  console.log(`${where}: ${L.length}`);
  for (const [name, bad] of L) if (bad) (faults.add(`${where}: "${name}" ${bad}`), console.log(`   "${name}" ${bad}`));
}
const wait = (s) => p.waitForTimeout(s * 1000);
await p.goto(url, { waitUntil: 'commit' });
await p.waitForSelector('#load.done', { state: 'attached' });
await wait(4);
await look('start');
await p.evaluate(async () => {
  const m = (n) => import(new URL(n, document.baseURI).href);
  window.T = { play: (await m('js/play/index.js')).play, panels: await m('js/play/hud/panels.js'), over: (await m('js/play/hud/first.js')).over, first: (await m('js/play/hud/first.js')).first }; // prettier-ignore
});
await p.locator('#go [data-t=anywhere]').tap();
await wait(5);
await look('map');
await p.locator('.a-wish button').first().tap();
await wait(2);
await look('card');
await p.locator('.sheet-close:visible').first().tap();
await wait(1);
await p.locator('#go [data-t=drive]').tap();
await p.waitForFunction(() => T.play.mode === 'drive' && T.first.placed, null, { polling: 400 });
await wait(6);
await look('wheel');
await p.evaluate(() => (T.over(), T.play.enter('foot', { x: T.play.me.x, z: T.play.me.z, again: true, sudden: true })));
await wait(30); // the buttons come one after the other (js/play/hud/first.js)
await look('foot');
// at a table there are two offers, one of them with long words
await p.evaluate(() => {
  const o = { id: 'eat', d: 0, go() {}, also: { by: 'jump', en: 'Stand up', th: 'ลุกขึ้น' } };
  Object.assign(o, { en: 'Eat', th: 'กิน' });
  window.LONG = () => Object.assign(o, { id: 'eat-long', en: 'Roast pork and coffee, 80 baht' });
  T.own = Object.getOwnPropertyDescriptor(T.play, 'offer');
  Object.defineProperty(T.play, 'offer', { get: () => o, set() {}, configurable: true });
});
await wait(4);
await look('table');
await p.evaluate(() => void LONG());
await wait(4);
await look('table, long words');
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
await p.evaluate(() => void (delete T.play.offer, T.own && Object.defineProperty(T.play, 'offer', T.own)));
await wait(2);
const menu = p.locator('.h-menu');
await menu.tap();
await wait(2);
await look('menu');
const pages = await p.evaluate(() =>
  [...document.querySelectorAll('nav button')].filter((e) => e.checkVisibility()).map((e) => e.textContent.trim()),
);
for (const name of pages) {
  if (/^(Back to the game|Map|Photo|Fly over the city)$/.test(name)) continue;
  await p.locator('nav button', { hasText: name }).first().tap();
  await wait(1.5);
  await look('menu, ' + name);
  // back to the list, or the menu once more if the page has shut it
  const back = p.locator('.m-back:visible').first();
  if (await back.isVisible().catch(() => false)) await back.tap();
  else if (!(await p.locator('nav button', { hasText: 'Settings' }).first().isVisible())) await menu.tap({ timeout: 4000 }).catch(() => {}); // prettier-ignore
  await wait(1);
}
// in the air, with a place to fly to
await p.goto(url, { waitUntil: 'commit' });
await p.waitForSelector('#load.done', { state: 'attached' });
await wait(4);
await p.locator('#go [data-t=fly]').tap();
await p.waitForFunction(() => document.querySelector('.h-task.on'), null, { polling: 400 });
await wait(2);
await look('air');
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace('.png', '-air.png') });
// the first story begins in a tuk-tuk that flies by itself: how to steer is said, and a finger takes it over
await p.goto(url, { waitUntil: 'commit' });
await p.waitForSelector('#load.done', { state: 'attached' });
await wait(4);
await p.evaluate(async () => (window.B = (await import(new URL('js/mods.js', document.baseURI).href)).mods.bird.state) && 0);
await p.locator('#go [data-t=story], #go .card, #go button').first().tap();
await p.waitForFunction(() => document.querySelector('.h-task.on')?.innerText.trim(), null, { polling: 400 });
await look('story in the air');
const finger = (type, n) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 120 + n * 12, y: side ? 200 : 420, id: 1 }] }); // prettier-ignore
await finger('touchStart', 0);
for (let n = 1; n < 6; n++) (await finger('touchMove', n), await wait(0.4));
await finger('touchEnd');
await wait(2);
if (await p.evaluate(() => B.auto)) faults.add('story in the air: a finger on the picture does not take over the steering');
await b.close();
console.log(faults.size ? `thumbs: ${faults.size} of ${all} are wrong` : `thumbs ok, ${all} things to touch`);
process.exit(faults.size ? 1 : 0);
