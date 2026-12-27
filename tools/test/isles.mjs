// The places without cars (js/traffic/isles.js): the right ones are in, their neighbours with roads are not, no box touches another.
import { ISLES, ways, ANY } from '../../js/traffic/isles.js';
import { geo } from '../../js/land/frame.js';
let bad = 0;
const is = (ok, s) => ok || (bad++, console.log('WRONG', s));
// prettier-ignore
const AT = [
  ['Ko Phi Phi village', 98.774, 7.74, 'foot'], ['Maya Bay', 98.766, 7.678, 'foot'], ['Railay West', 98.8375, 8.0115, 'foot'],
  ['Ko Lipe', 99.303, 6.489, 'bikes'], ['Ko Samet', 101.453, 12.566, 'small'], ['Ko Lan', 100.777, 12.92, 'small'],
  ['Ban Phe', 101.437, 12.628, 'all'], ['Ao Nang', 98.822, 8.032, 'all'], ['Ao Nam Mao', 98.862, 8.031, 'all'], ['Pattaya', 100.877, 12.933, 'all'],
  ['Phuket Town', 98.388, 7.884, 'all'], ['Ko Lanta', 99.05, 7.6, 'all'], ['Siam', 100.534, 13.746, 'all'], ['Ko Kret, the kilns', 100.4832, 13.9069, 'bikes'], ['Ko Kret, the pier', 100.4906, 13.9123, 'bikes'],
  ['Pak Kret', 100.4975, 13.9125, 'all'], ['Bang Bua Thong side', 100.4655, 13.9125, 'all'],
];
for (const [n, lon, lat, kind] of AT) {
  const w = ways(...geo(lon, lat)),
    k = w === ANY ? 'all' : !w.bikes ? 'foot' : !w.trucks ? 'bikes' : 'small';
  is(k === kind, `${n}: ${k}, not ${kind}`);
}
for (const [i, { box: a, name }] of ISLES.entries()) {
  is(a[0] < a[2] && a[1] < a[3], name);
  for (const { box: b, name: other } of ISLES.slice(i + 1))
    is(a[2] < b[0] || b[2] < a[0] || a[3] <= b[1] || b[3] <= a[1], `${name} and ${other} overlap`);
}
console.log(bad ? `${bad} wrong` : `isles: ${ISLES.length} places, ${AT.length} looked up, all right`);
process.exit(bad ? 1 : 0);
