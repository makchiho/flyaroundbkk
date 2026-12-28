// The world of the other players is full, slow, forbidden, or breaks off in the middle: the game goes on alone, with a word only to somebody
// who was not alone, and without an error, and does not knock like mad. The real page side (online-page.mjs) with connections that behave badly. A minute, no server.
// node tools/test/online-gone.mjs [one of the cases]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { M, BYE, VERSION, MODE, BIT, EMPTY, Out, writeLook, writeMove } from '../../js/play/online/wire.js';
const HOW = {
  refused: { state: 'down' }, // nobody answers at that address
  silent: { state: 'down', wait: 13500 }, // it opens and then says nothing
  never: { state: 'down', wait: 13500 }, // it does not even open
  forbidden: { state: 'down' }, // the browser does not allow it at all
  full: { state: 'full' },
  day: { state: 'closed' }, // the share of the day is used up
  version: { state: 'old' },
  rooms: { state: 'rooms', most: 1 }, // there is no open world
  flood: { state: 'down' },
  rubbish: { state: 'on', wait: 3000 }, // it lets me in and then sends nonsense
  slow: { state: 'on', wait: 26000, words: [/line is slow/, /with the others again/] }, // nothing comes for twenty seconds, then it goes on
  back: { state: 'on', wait: 34000, words: [/line is slow/, /with the others again/] }, // who drives is not heard of for half a minute, then again, and is there
  dead: { state: 'on', wait: 52000, words: [/line is slow/, /with the others again/], least: 2 }, // nothing comes any more, and nobody says so: a new line
  still: { state: 'on', wait: 26000 }, // nobody moves, but the line is well
  left: { state: 'down', wait: 11000, words: [/line to the others is gone/], most: 7 }, // breaks off and stays so
  dies: { state: 'down', wait: 6000 }, // breaks off while I sit on somebody's back seat
};
const how = process.argv[2];
if (!how) {
  const bad = await Promise.all(
    Object.keys(HOW).map(
      (k) =>
        new Promise((done) => {
          let s = '';
          const p = spawn(process.execPath, [fileURLToPath(import.meta.url), k]);
          for (const o of [p.stdout, p.stderr]) o.on('data', (d) => (s += d));
          p.on('close', (e) => (console.log(s.trim()), done(e)));
        }),
    ),
  );
  process.exit(bad.some(Boolean) ? 1 : 0);
}
let asked = 0,
  gone = false;
class Socket {
  readyState = 0;
  bufferedAmount = 0;
  constructor() {
    asked++;
    if (how === 'forbidden') throw new DOMException('insecure', 'SecurityError');
    if (how === 'never') return;
    setTimeout(() => {
      if (how === 'refused' || gone) return this.end(1006);
      this.readyState = 1;
      this.onopen?.();
    }, 30);
  }
  close(code = 1005) {
    setTimeout(() => this.end(code), 5);
  }
  end(code, reason = '') {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.onerror?.({});
    this.onclose?.({ code, reason });
  }
  give = (o) => this.onmessage?.({ data: o.done().buffer });
  send(b) {
    if (b === 'p' && how === 'still') return void this.onmessage?.({ data: 'q' });
    if (typeof b === 'string' || b[0] !== M.HELLO || how === 'silent') return;
    if (BYE[how]) return setTimeout(() => this.end(BYE[how], how === 'day' ? String(Date.now() + 3600e3) : ''), 20);
    const now = Date.now();
    this.give(new Out().u8(M.WELCOME).u8(VERSION).u8(1).u32(77).f64(now).u16(2).u8(100).u16(0).u8(1));
    if (how === 'rubbish') {
      const t = setInterval(() => {
        if (this.readyState !== 1) return clearInterval(t);
        this.onmessage?.({ data: crypto.getRandomValues(new Uint8Array((1 + Math.random() * 60) | 0)).buffer });
      }, 5);
      return;
    }
    // somebody with a tuk-tuk, and I am on their back seat
    const look = { name: [0, 0, 7], lang: 'en', riders: 0, kind: 0, colour: 0x3060b0, variant: 0, tone: 0, seed: 0.3, look: [] };
    this.give(writeLook(new Out().u8(M.LOOK).u8(2).u32(99).u8(0), look));
    this.give(writeMove(new Out().u8(M.MOVE).u8(2), { ...EMPTY, t: now, E: 2, N: 0, vN: 5, mode: MODE.drive, bits: BIT.ground }));
    if (how === 'slow') setTimeout(() => this.give(writeMove(new Out().u8(M.MOVE).u8(2), { ...EMPTY, t: Date.now(), E: 2, N: 30, mode: MODE.drive, bits: BIT.ground })), 23000); // prettier-ignore
    if (how === 'back') setTimeout(() => this.give(writeMove(new Out().u8(M.MOVE).u8(2), { ...EMPTY, t: Date.now(), E: 2, N: 60, vN: 5, mode: MODE.drive, bits: BIT.ground })), 30000); // prettier-ignore
    if (['slow', 'still', 'dead', 'back'].includes(how)) return;
    if (how === 'left') return setTimeout(() => ((gone = true), this.end(1006)), 2500);
    setTimeout(() => this.give(new Out().u8(M.SEAT).u8(1).u8(2).u8(1)), 600);
    setTimeout(() => ((gone = true), this.end(1006)), 2500);
  }
}
const said = [];
// a file of the game's own that is not served here (js/hero/ground.js) is none of our business
for (const k of ['warn', 'error']) console[k] = (...a) => a[0] !== 'hero ground' && said.push(a.join(' '));
process.on('unhandledRejection', (e) => said.push('rejected: ' + e.stack));
const { page } = await import('./online-page.mjs'),
  G = await page(Socket),
  states = new Set(),
  modes = new Set(),
  took = [];
G.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 1.4 });
const from = performance.now(),
  long = HOW[how].wait ?? 2500;
while (performance.now() - from < long) {
  const t = performance.now();
  G.step(1 / 60); // an error in here would stop the picture
  took.push(performance.now() - t);
  states.add(G.online.state);
  modes.add(G.play.mode);
  await new Promise((r) => setTimeout(r, 16));
}
const { online, play, S } = G;
assert(
  [...states].includes(HOW[how].state) && (how === 'dies' || online.state === HOW[how].state),
  how + ': state ' + [...states],
);
if (how === 'back') assert.equal(online.near.length, 1, 'whoever comes back is never seen again');
if (how === 'dies') {
  assert(modes.has('guest'), 'never sat on the back seat');
  assert.equal(online.near.length, 0, 'somebody stayed behind as a ghost');
}
assert.equal(play.mode, 'foot', 'not back on my own feet');
const before = S.N;
for (let i = 0; i < 60; i++) G.step(1 / 60);
assert(Math.abs(S.N - before - 1.4) < 0.01, 'I cannot walk on');
if (how !== 'rubbish') {
  const { words = [] } = HOW[how];
  assert(G.hints.length === words.length && words.every((w, i) => w.test(G.hints[i])), 'words: ' + G.hints.join(' | '));
  assert.deepEqual(said, [], 'an error: ' + said[0]);
}
assert(asked <= (HOW[how].most ?? (how === 'dies' ? 6 : 4)), `knocked ${asked} times in ${(long / 1000).toFixed(0)} s`);
assert(asked >= (HOW[how].least ?? 1), 'no new line');
took.sort((a, b) => a - b);
console.log('ok  ', how.padEnd(10), 'I walk on alone;', online.state.padEnd(7), 'asked', asked, 'times in', (long / 1000).toFixed(0) + (how === 'rubbish' ? ' s,' : ' s, ' + (G.hints.length || 'no') + ' words, no error,'), took[took.length >> 1].toFixed(2), 'ms a picture'); // prettier-ignore
process.exit(0);
