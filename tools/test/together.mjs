// NODE_PATH=$(npm root -g) node tools/test/together.mjs : the page "Play together" of the menu (js/play/hud/rooms.js), really pressed, over a connection
// that is made up but keeps the rules of js/play/online/index.js. Whoever says yes is in and stays in the room they came for; whoever says alone is
// alone and in no room; a room can be made, and its link is the one that is copied.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'),
  root = fileURLToPath(new URL('../../', import.meta.url)),
  KIND = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' },
  map = readFileSync(join(root, 'index.html'), 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0],
  server = createServer((q, r) => {
    const path = new URL(q.url, 'http://x').pathname;
    if (path === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html>${map}<div id="box"></div>`);
    try {
      const f = readFileSync(join(root, normalize(decodeURIComponent(path))));
      r.writeHead(200, { 'content-type': KIND[extname(path)] || 'application/octet-stream' }).end(f);
    } catch {
      r.writeHead(404).end();
    }
  });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://localhost:${server.address().port}/`,
  b = await chromium.launch(),
  x = await b.newContext({ locale: 'en-GB', permissions: ['clipboard-read', 'clipboard-write'] });
let n = 0;
/** mode: 'foot' or 'fly'; came: by the link of a room; met: has played together before */
async function page({ mode = 'foot', came = false, met = false } = {}) {
  await x.clearCookies();
  const p = await x.newPage();
  p.setDefaultTimeout(20000);
  await p.goto(url);
  await p.evaluate(
    async ([mode, came, met]) => {
      localStorage.clear();
      const { play } = await import('/js/play/index.js'),
        { kept } = await import('/js/play/hud/save.js'),
        { together } = await import('/js/play/hud/rooms.js');
      kept.told.together = met ? 1 : 0;
      Object.defineProperty(play, 'mode', { configurable: true, value: mode });
      const room = (code) => ({ code, link: 'https://example.com/#room=' + code, open: false });
      let link = came,
        alone = false;
      const O = (window.O = {
        met,
        on: false,
        state: 'joining',
        near: [],
        name: { en: 'Quick Mango', th: 'มะม่วงไว' },
        riders: 'friends',
        world: false,
        hidden: 0,
        mute: false,
        room: came ? room('KRAB7T2M') : null, // prettier-ignore
        get alone() {
          return alone || !this.met;
        },
        setAlone: (v) => (alone = !!v),
        meet() {
          this.met = true;
          link = false;
          alone = false;
        },
        get invited() {
          return link && !!this.room && this.alone;
        },
        makeRoom() {
          this.room = room('LING4X9P');
        },
        joinRoom: () => false,
        leaveRoom() {
          this.room = null;
          link = false;
        },
      });
      play.online = O;
      window.shut = 0;
      together(document.querySelector('#box'), { close: () => window.shut++ });
    },
    [mode, came, met],
  );
  return {
    press: (name) => p.getByRole('button', { name, exact: true }).click(),
    how: () => p.evaluate(() => ({ alone: O.alone, met: O.met, room: O.room?.code ?? null, shut: window.shut })),
    text: () => p.evaluate(() => document.querySelector('#box').innerText),
    p,
  };
}
const test = async (what, how, f) => {
  const g = await page(how);
  await f(g).catch((e) => ((e.message = what + ': ' + e.message), Promise.reject(e)));
  await g.p.close();
  n++;
};
try {
  await test('yes, on foot', {}, async (g) => {
    assert.deepEqual(await g.how(), { alone: true, met: false, room: null, shut: 0 }, 'nobody is let in before the button');
    await g.press('Play together');
    assert.deepEqual(await g.how(), { alone: false, met: true, room: null, shut: 0 });
    await g.press('Make a room');
    assert.equal((await g.how()).room, 'LING4X9P');
    assert((await g.text()).includes('LING4X9P'), 'the code can be read');
    await g.press('Send the link');
    await g.p.getByText('Link copied').waitFor();
    assert.equal(await g.p.evaluate(() => navigator.clipboard.readText()), 'https://example.com/#room=LING4X9P');
    await g.press('Leave the room');
    assert.deepEqual(await g.how(), { alone: false, met: true, room: null, shut: 0 }, 'out of the room, still together');
  });
  await test('yes, invited, on foot', { came: true }, async (g) => {
    await g.press('Play together');
    assert.deepEqual(await g.how(), { alone: false, met: true, room: 'KRAB7T2M', shut: 0 });
  });
  await test('yes, invited, in the air', { came: true, mode: 'fly' }, async (g) => {
    await g.press('Play together');
    assert.deepEqual(await g.how(), { alone: false, met: true, room: 'KRAB7T2M', shut: 1 });
  });
  await test('yes, in the air', { mode: 'fly' }, async (g) => {
    await g.press('Play together');
    assert.deepEqual(await g.how(), { alone: false, met: true, room: null, shut: 0 });
  });
  for (const mode of ['foot', 'fly'])
    for (const came of [false, true])
      await test(`alone, ${came ? 'invited, ' : ''}${mode}`, { came, mode }, async (g) => {
        await g.press('Singleplayer');
        const { alone, room } = await g.how();
        assert.deepEqual({ alone, room }, { alone: true, room: null });
        // and may think better of it
        await g.p.getByRole('switch', { name: 'Singleplayer' }).click();
        await g.press('Play together');
        assert.equal((await g.how()).alone, false);
      });
  console.log('together ok:', n, 'ways in');
} finally {
  await b.close();
  server.close();
}
