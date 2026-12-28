// Is the server up, and does it do what it should? Two players made of arithmetic meet in a room of their own for some seconds; it costs about
// ten of the day's 100,000 units.
//   node server/check.mjs wss://flyaroundbkk-online.NAME.workers.dev https://ADDRESS.OF.THE.PAGE           it is open
//   node server/check.mjs wss://...                                 https://...                 closed    it is shut
import assert from 'node:assert/strict';
import { Net } from '../js/play/online/net.js';
import { BYE, VERSION, EMPTY } from '../js/play/online/wire.js';
import { anyName, newCode } from '../js/play/online/words.js';
const [url, origin, closed] = process.argv.slice(2),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  socket = (u, from = origin) => new WebSocket(u, { headers: { Origin: from } }),
  // what a connection ends with: a number of BYE, or 'refused'
  ends = (q, from) =>
    new Promise((yes) => {
      const w = socket(`${url}/play?${q}`, from);
      w.onclose = (e) => yes(e.code);
      w.onerror = () => yes('refused');
      setTimeout(() => (yes('open'), w.close()), 8000);
    }),
  ok = (s) => console.log('ok  ', s);
assert(origin, 'node server/check.mjs wss://SERVER https://PAGE [closed]');
assert.equal((await fetch(url.replace(/^ws/, 'http') + '/')).status, 404);
ok('it answers, and has nothing to show to a browser');
if (closed) {
  assert.equal(await ends(`v=${VERSION}&a=0,0&r=${newCode()}`), BYE.day);
  ok('the door is shut');
  process.exit(0);
}
assert.equal(await ends(`v=${VERSION}&a=0,0&r=${newCode()}`, 'https://example.com'), 'refused');
ok('other pages are turned away');
const alone = await ends(`v=${VERSION}&a=0,0`);
if (alone === BYE.rooms) ok('only rooms: strangers do not meet (WORLD = no)');
else console.log('NOTE the open world is ON: strangers meet (WORLD = yes)', alone);
const code = newCode(),
  two = [0, 1].map((i) => {
    let off = 0;
    const net = new Net({
      url,
      clock: { now: () => Date.now() + off, set: (t) => (off = t - Date.now()) },
      secret: crypto.getRandomValues(new Uint8Array(16)),
      look: { name: anyName(), lang: 'en', riders: 0, kind: 255, colour: 0x8899aa, variant: 0, tone: 1, seed: i + 1 },
      socket,
    });
    net.join({ E: i * 2, N: 0, code, open: false });
    return { net, me: { ...EMPTY, E: i * 2, N: 0 } };
  }),
  t = Date.now(),
  seen = () => two.every((p) => [...p.net.others.values()].some((o) => o.s && o.look));
while (!seen() && Date.now() - t < 15000) {
  for (const p of two) p.net.step(p.me, 0.05);
  await sleep(50);
}
assert(seen(), `two in one room do not see each other: ${two.map((p) => p.net.state)}`);
ok(`two in one room see each other after ${((Date.now() - t) / 1000).toFixed(1)} s`);
two.forEach((p) => p.net.leave?.());
process.exit(0);
