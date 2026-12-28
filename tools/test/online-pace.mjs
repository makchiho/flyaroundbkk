// A page that makes two pictures a second moves slower than the clock: a tenth of a second for each picture (js/main.js). What it tells the others must
// be the speed one really sees there, or they show it far ahead and it jumps back again and again.   node tools/test/online-pace.mjs
import assert from 'node:assert/strict';
import { M, VERSION, MODE, BIT, EMPTY, In, Out, readMove, writeMove, writeLook } from '../../js/play/online/wire.js';
const told = [];
class Socket {
  readyState = 0;
  bufferedAmount = 0;
  constructor() {
    setTimeout(() => ((this.readyState = 1), this.onopen?.({})), 5);
  }
  close() {}
  give = (o) => this.onmessage?.({ data: o.done().buffer });
  send(b) {
    if (typeof b === 'string') return;
    if (b[0] === M.HELLO) {
      this.give(new Out(32).u8(M.WELCOME).u8(VERSION).u8(1).u32(77).f64(Date.now()).u16(2).u8(100).u16(0).u8(1));
      // somebody stands there and looks on, or nothing would be said
      const look = {
        name: [0, 0, 7],
        lang: 'en',
        riders: 0,
        kind: 255,
        colour: 0x3060b0,
        variant: 0,
        tone: 0,
        seed: 0.3,
        look: [],
      };
      this.give(writeLook(new Out().u8(M.LOOK).u8(2).u32(99).u8(0), look));
      this.give(
        writeMove(new Out().u8(M.MOVE).u8(2), {
          ...EMPTY,
          t: Date.now(),
          E: 4,
          N: 15,
          mode: MODE.foot,
          bits: BIT.ground,
          rest: true,
        }),
      );
    }
    if (b[0] === M.MOVE) told.push(readMove(new In(b.slice(1)), Date.now()));
  }
}
console.warn = console.error = () => {};
const { page } = await import('./online-page.mjs'),
  G = await page(Socket);
G.go({ mode: 'foot', E: 0, N: 0, yaw: 0, v: 10 });
for (let i = 0; i < 90; i++) (G.step(1 / 60), await new Promise((r) => setTimeout(r, 16)));
const well = told.at(-1);
told.length = 0;
for (let i = 0; i < 18; i++) (G.step(0.1), await new Promise((r) => setTimeout(r, 400)));
const v = told.at(-1)?.vN;
console.log('at sixty pictures a second', well?.vN.toFixed(1), 'm/s, at two and a half', v?.toFixed(1), 'm/s');
assert(Math.abs(well.vN - 10) < 1.2, 'the speed is wrong on a good page: ' + well.vN);
assert(Math.abs(v - 2.5) < 0.6, 'told ' + v + ' m/s, and made 2.5');
console.log('ok   a slow page tells the speed the others really see');
process.exit(0);
