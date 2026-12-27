// node tools/test/online-evening.mjs : the evening of a festival with the friends of a room (js/play/online/index.js, js/th/lanna/evening.js).
// Nobody is taken there without a yes, nobody is asked twice, strangers and older servers hear nothing of it. No server: messages come from here.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
// what would change the day, the hour and the place only takes notes here
globalThis.went = [];
const FAKE =
  'data:text/javascript,' + encodeURIComponent('export const go = async (id, how) => void globalThis.went.push([id, how]);');
registerHooks({
  resolve: (s, c, next) => (/lanna\/evening\.js$/.test(s) ? { url: FAKE, format: 'module', shortCircuit: true } : next(s, c)),
});
const { page } = await import('./online-page.mjs'),
  { M, VERSION, KNOWS, EMPTY, In, Out, OPS, GAMES, writeMove, writeLook, writePlay, readPlay } =
    await import('../../js/play/online/wire.js');
let line = null;
const sent = []; // what the page says about games
class Wire {
  readyState = 0;
  bufferedAmount = 0;
  constructor() {
    line = this;
    setTimeout(() => ((this.readyState = 1), this.onopen?.({})), 1);
  }
  send(b) {
    if (!b.byteLength) return; // a sign of life
    const r = new In(new Uint8Array(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength));
    if (r.u8() === M.PLAY) {
      const p = readPlay(r, Date.now());
      sent.push([OPS[p.op], GAMES[p.game], p.x]);
    }
  }
  close() {
    this.readyState = 3;
  }
  give(o) {
    this.onmessage?.({ data: o.done().slice().buffer });
  }
}
// the clock is ours: offers keep ten seconds apart
const now = Date.now;
let ahead = 0;
Date.now = () => now() + ahead;
const still = performance.now.bind(performance);
performance.now = () => still() + ahead;
const P = await page(Wire),
  { online, play } = P,
  run = (s) => {
    for (let i = 0; i < s * 10; i++) {
      if (i % 50 === 0) for (const slot of there) moves(slot);
      ahead += 100;
      P.step(0.1);
    }
  },
  calm = () => new Promise((r) => setTimeout(r, 20)),
  E = GAMES.indexOf('evening'),
  op = (o) => OPS.indexOf(o),
  there = new Set(), // who walks about
  moves = (slot) =>
    line.give(writeMove(new Out(80).u8(M.MOVE).u8(slot), { ...EMPTY, t: online.clock.now(), E: 3, N: slot, mode: 1 })),
  comes = (slot, friend) => {
    line.give(writeLook(new Out(80).u8(M.LOOK).u8(slot).u32(slot * 7).u8(friend), { name: [slot, 1, 1], lang: 'en', riders: 0, kind: 255, colour: 0, look: [] })); // prettier-ignore
    there.add(slot);
    moves(slot);
  },
  says = (slot, o, x, id = 5, game = E) =>
    line.give(writePlay(new Out(40).u8(M.PLAY).u8(slot), { op: op(o), game, id, n: 0, t: online.clock.now(), E: 0, N: 0, x })),
  welcome = async (knows) => {
    line.give(new Out(32).u8(M.WELCOME).u8(VERSION).u8(1).u32(99).f64(Date.now()).u16(7).u8(100).u16(0).u8(knows));
    await calm();
  };
P.go({ mode: 'foot', E: 0, N: 0 });
online.makeRoom();
P.step(0.1);
await calm();
await welcome(KNOWS.evening);
assert(online.on && !online.world, 'the page is not in');
const ok = (what) => console.log('ok  ', what);

// ---- the one who is asked ----
comes(2, 1);
comes(3, 0);
run(1);
says(3, 'offer', 0);
run(1);
assert(!online.asks, 'a stranger may not ask');
says(2, 'offer', 7);
run(1);
assert(!online.asks, 'an evening that does not exist');
says(2, 'offer', 0);
run(1);
assert(/Yi Peng/.test(online.asks?.words.en) && !went.length, 'the question');
online.asks.answer(false);
await calm();
assert(!went.length && !online.asks, 'taken along after a no');
run(12);
says(2, 'offer', 0); // for a friend who has come later
run(2);
assert(!online.asks, 'asked twice');
says(2, 'stop', 0);
run(70);
says(2, 'offer', 0);
run(2);
assert(!online.asks, 'asked again when it was over');
assert(
  online.near.some((o) => o.friend),
  'the friend is not there at all',
);
there.delete(2); // cut off, and back again
run(40);
assert(!online.near.some((o) => o.friend), 'still there');
comes(2, 1);
run(1);
says(2, 'offer', 0);
run(2);
assert(!online.asks, 'asked again by a friend who was cut off');
run(12);
ok('no is no, once and for all; strangers do not ask');
says(2, 'offer', 1, 6);
run(1);
assert(/Loy Krathong/.test(online.asks?.words.en));
run(16);
await calm();
assert(!online.asks && !went.length, 'no answer is a no');
run(12);
P.go({ mode: 'drive' });
play.mode = 'map';
says(2, 'offer', 0, 8);
run(1);
assert(!online.asks, 'not over the map');
play.mode = 'drive';
run(1);
assert(online.asks, 'asked afterwards');
online.asks.answer(true);
await calm();
assert.deepEqual(went, [['ping', { with: true }]]);
assert.deepEqual(sent.at(-1), ['join', 'evening', 14]);
play.tell('evening', { id: 'ping', day: 1 }, false);
run(12);
assert(!sent.some((s) => s[0] === 'offer'), 'whoever came along asks nobody else');
assert.equal(online.game, null, 'an evening is in the way of the games');
online.say('do convoy');
assert.equal(online.game?.game, 'convoy');
online.quit();
says(2, 'stop', 0, 8);
run(1);
play.tell('evening', null, false);
ok('yes takes one there, beside the games, and only once it can be asked');

// set down where the friend stands already: beside them
P.go({ mode: 'foot', E: 3, N: 2 });
run(12);
says(2, 'offer', 0, 9);
run(1);
online.asks.answer(true);
await calm();
run(1);
const apart = Math.hypot(P.S.E - 3, P.S.N - 2);
assert(apart > 1 && apart < 2, `one stands ${apart} m from the other`);
says(2, 'stop', 0, 9);
P.go({ E: 0, N: 0 });
run(1);
ok('nobody is set down inside another');

// ---- the one who asks ----
run(12);
sent.length = 0;
play.tell('evening', { id: 'sa-si', day: 1 }, true);
run(1);
assert.deepEqual(sent, [['offer', 'evening', 1]]);
run(30);
assert.equal(sent.length, 1, 'said again without a reason');
comes(4, 0);
run(12);
assert.equal(sent.length, 1, 'a stranger is no reason');
comes(5, 1);
run(12);
assert.deepEqual(sent, [['offer', 'evening', 1], ['offer', 'evening', 1]]); // prettier-ignore
play.tell('evening', null, true);
assert.deepEqual(sent.at(-1), ['stop', 'evening', 1]);
ok('friends are asked, and those who come later');

// ---- an older server ----
await welcome(0);
sent.length = 0;
run(12);
play.tell('evening', { id: 'ping', day: 1 }, true);
comes(6, 1);
run(20);
assert.deepEqual(sent, [], 'an older server is told of it');
online.leaveRoom();
ok('an older server hears nothing');
process.exit(0);
