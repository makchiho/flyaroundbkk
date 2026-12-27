// Visits a page as people do, with mouse and keys, so that a packed page can be tried too (tools/build.mjs): what is not there or fails is listed.
//   NODE_PATH=$(npm root -g) node tools/dev/visit.cjs http://localhost:8800/dist/ /abs/out [--at lon,lat,dist,yaw,pitch,height] [--hour 16.5] [--w 800 --h 450] [--phone]
// Pictures: out-1.png the city from the air, -2 on foot, -3 after some steps, -4 at the wheel. Without a graphics card it takes about ten minutes.
const { chromium, devices } = require('playwright');
const { parseArgs } = require('node:util');
const { values: o, positionals: [url, out] } = parseArgs({
  allowPositionals: true,
  options: { at: { type: 'string' }, hour: { type: 'string' }, w: { type: 'string', default: '800' }, h: { type: 'string', default: '450' }, phone: { type: 'boolean' } },
});
(async () => {
  const t0 = Date.now(), wrong = [], told = new Set(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...a);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    ctx = await browser.newContext(o.phone ? { ...devices['iPhone 14'], defaultBrowserType: undefined } : { viewport: { width: +o.w, height: +o.h } }),
    page = await ctx.newPage(),
    note = (s) => told.has(s) || (told.add(s), wrong.push(s), say('WRONG', s));
  page.setDefaultTimeout(900e3);
  page.on('pageerror', (e) => note('error: ' + (e.stack || e.message).slice(0, 400)));
  page.on('console', (m) => m.type() === 'error' && note('console: ' + m.text().slice(0, 300)));
  page.on('response', (r) => r.status() >= 400 && note(`${r.status()} ${r.url()}`));
  page.on('requestfailed', (r) => /ERR_ABORTED/.test(r.failure()?.errorText) || note(`${r.failure()?.errorText} ${r.url()}`));
  const q = new URLSearchParams({ lite: '', ...(o.at && { at: o.at }), ...(o.hour && { h: o.hour }) });
  await page.goto(`${url.replace(/\/$/, '')}/?${q}`);
  await page.waitForFunction(() => document.querySelector('#load')?.classList.contains('done'), null, { polling: 1000 });
  say('the city stands');
  const state = () => page.evaluate(() => { const c = window.B?.E?.camera?.position; return { at: c && [c.x, c.y, c.z].map(Math.round), calls: window.B?.E?.renderer?.info.render.calls, go: [...document.querySelectorAll('#go button')].map((b) => b.dataset.t + (b.hidden ? ' (hidden)' : '')) }; }),
    shot = async (n) => (await page.screenshot({ path: `${out}-${n}.png`, timeout: 300e3 }), say(`${out}-${n}.png`, JSON.stringify(await state()))),
    press = async (word) => { await page.waitForSelector(`#go button[data-t=${word}]:not([hidden])`); await page.evaluate((w) => document.querySelector(`#go button[data-t=${w}]`).click(), word); say('pressed', word); };
  await page.waitForTimeout(8000);
  await shot(1);
  await press('walk');
  await page.waitForTimeout(40000);
  await shot(2);
  await page.keyboard.down('w');
  await page.waitForTimeout(30000);
  await page.keyboard.up('w');
  await shot(3);
  await page.keyboard.press('e');
  await page.waitForTimeout(30000);
  await shot(4);
  say(wrong.length ? `${wrong.length} things wrong` : 'nothing wrong');
  await browser.close();
  process.exitCode = wrong.length ? 1 : 0;
})().catch((e) => (console.log('FAIL', e.message.slice(0, 500)), process.exit(1)));
