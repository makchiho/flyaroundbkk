// node tools/test/turns.mjs : the workers of a phone go one after another (js/turns.js)
import { turns } from '../../js/turns.js';
let bad = 0;
const ok = (name, is, want) => {
    const good = JSON.stringify(is) === JSON.stringify(want);
    if (!good) bad++;
    console.log(good ? 'ok  ' : 'BAD ', name, good ? '' : `${JSON.stringify(is)} instead of ${JSON.stringify(want)}`);
  },
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  log = [],
  T = (name) => turns(name, { small: true, end: () => log.push(name + ' closed') }),
  say = (s) => () => log.push(s),
  flush = () => log.splice(0);
const a = T('a'),
  b = T('b'),
  c = T('c');
a.send(say('a1'));
a.send(say('a2'));
b.send(say('b1'));
c.send(say('c1'));
b.send(say('b2'));
ok('only the first one begins, and may go on asking', flush(), ['a1', 'a2']);
b.send(say('b now'), true);
ok('what somebody waits for goes past the line', flush(), ['b now']);
b.done();
ok('and gives no turn away', flush(), []);
a.done();
ok('not before the last answer', flush(), []);
a.done();
ok('then the next one, with all it has', flush(), ['b1', 'b2']);
await wait(20);
ok('the first is closed at once while others wait', flush(), ['a closed']);
c.hurry();
ok('hurry', flush(), ['c1']);
c.done();
b.done();
b.lost();
a.send(say('a3'));
ok('a worker that has stopped does not hold up the line', flush(), ['a3']);
a.done();
await wait(1000);
a.send(say('a4'));
await wait(1000);
ok('one that is asked again in time stays', flush().includes('a closed'), false);
a.done();
await wait(1700);
ok('and is closed after a rest', flush().includes('a closed'), true);
const d = turns('d', { small: false, end: say('d closed') });
d.send(say('d1'));
a.send(say('a5'));
d.send(say('d2'));
ok('elsewhere nobody waits', flush(), ['d1', 'a5', 'd2']);
console.log(bad ? `${bad} BAD` : 'all well');
process.exit(bad ? 1 : 0);
