// The workers lend one another the land: one works it out, the others get it; and nobody waits for one that is gone. node tools/test/lend.mjs
import { party } from '../../js/land/lend.js';
import { setTimeout as wait } from 'timers/promises';
let bad = 0;
const ok = (yes, what) => yes || (bad++, console.error('WRONG', what));
const open = [];
class Channel extends BroadcastChannel {
  constructor(n) {
    super(n);
    this.unref?.();
  }
}
const make = (n) => {
  const p = party(Channel, n),
    have = new Map();
  p.lender((k) => have.get(k));
  open.push(p);
  let worked = 0;
  return {
    p,
    have,
    get worked() {
      return worked;
    },
    async load(k, ms = 60) {
      const { lent, done, fail } = await p.borrow(k);
      if (lent) return (have.set(k, lent), lent);
      worked++;
      await wait(ms);
      if (ms < 0) return fail();
      const t = { k, h: new Float32Array([1, 2, 3]) };
      have.set(k, t);
      done();
      return t;
    },
  };
};
const [a, b, c] = ['a', 'b', 'c'].map(make);
// all at once
let got = await Promise.all([a, b, c].map((q) => q.load('1_1')));
ok(a.worked + b.worked + c.worked === 1, `three at once worked ${a.worked + b.worked + c.worked} times`);
ok(got.every((t) => t.h.length === 3 && t.h[2] === 3) && got[0].h !== got[1].h, 'each has a copy of its own');
// later
const d = make('d');
await a.load('2_2');
const n = a.worked + b.worked + c.worked;
await wait(20);
await b.load('2_2');
ok(a.worked + b.worked + c.worked === n, 'worked out again what another one has');
// two tiles, two workers: one each, at the same time
const [g, h] = ['g', 'h'].map(make),
  t2 = performance.now();
await Promise.all([g, h].flatMap((q) => [q.load('5_5', 200), q.load('6_6', 200)]));
ok(
  g.worked === 1 && h.worked === 1 && performance.now() - t2 < 380,
  `two tiles: ${g.worked} and ${h.worked}, ${Math.round(performance.now() - t2)} ms`,
);
// one that was not there when it was said
const young = make('young');
await young.load('5_5');
ok(!young.worked, 'the new one does not ask who has it');
// one that has let go of it, and does not say so
a.have.delete('2_2');
b.have.delete('2_2');
const t0 = performance.now();
ok((await c.load('2_2')).k === '2_2' && performance.now() - t0 < 1500, 'waits for one that has it no longer');
// one that is gone
const gone = make('gone');
await gone.load('3_3');
await wait(20);
gone.p.close();
const t1 = performance.now();
ok((await d.load('3_3')).k === '3_3' && performance.now() - t1 < 1500, 'waits for one that is gone');
// one that fails: the next one works
const e = a.load('4_4', -1),
  f = (await wait(5), b.load('4_4'));
await e.catch(() => 0);
ok((await f).k === '4_4', 'the file that did not come for one is asked for by the next');
open.forEach((p) => p.close());
if (bad) process.exit(1);
console.log('lend ok');
process.exit(0);
