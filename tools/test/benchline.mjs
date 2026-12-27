// The line the speed test gives to copy: what it calls the machine, and that it is one line. Node only.
import assert from 'node:assert/strict';
import { machine, oneLine, sums, FLIGHT } from '../../js/bench.js';
const says = (agent, want, hints, touches) => assert.equal(machine(agent, hints, touches), want);
const kit = 'AppleWebKit/537.36 (KHTML, like Gecko)';
says('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', 'iPhone, iOS 18.1, Safari 18.1'); // prettier-ignore
says(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${kit} Chrome/140.0.0.0 Safari/537.36`, 'Windows 11, Chrome 140', { platformVersion: '15.0.0' }); // prettier-ignore
says(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${kit} Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0`, 'Windows 10, Edge 140', { platformVersion: '10.0.0' }); // prettier-ignore
says('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0', 'Windows 10 or 11, Firefox 140');
says(`Mozilla/5.0 (Linux; Android 10; K) ${kit} Chrome/140.0.0.0 Mobile Safari/537.36`, 'Pixel 8, Android 15, Chrome 140', { model: 'Pixel 8', platformVersion: '15.0.0' }); // prettier-ignore
says(`Mozilla/5.0 (Linux; Android 10; K) ${kit} Chrome/140.0.0.0 Mobile Safari/537.36`, 'Android phone, Android 10, Chrome 140');
says('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 'iPad, Safari 18.1', {}, 5); // prettier-ignore
says('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 'Mac, Safari 18.1'); // prettier-ignore
const rows = FLIGHT.map(([name], i) => ({ name, ...sums([16, 17, 40]), scale: 0.8, rung: 1, there: i !== 2 })),
  l = oneLine({
    day: '2026-12-27',
    machine: 'Mac, Safari 18.1',
    card: 'Apple GPU',
    all: sums([16, 17, 40]),
    rows,
    size: [2000, 1200],
    page: [1280, 720],
    ratio: 2,
    kind: 'high',
    rungs: 6,
  });
assert(!l.includes('\n') && l.length < 420, l);
for (const w of ['Apple GPU', 'Yaowarat street 59/25', 'Ko Tapu 59/25*', 'drawn 2000x1200']) assert(l.includes(w), w + ': ' + l);
console.log('bench ok', l.length, 'letters');
