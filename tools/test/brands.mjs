// No road of the country has a brand for a name once it is read (js/land/brands.js), and old names of places are not taken for brands.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { branded, plain } from '../../js/land/brands.js';
import { net } from '../../js/land/netfiles.js';
import { mapIndex, mapTile } from '../../js/land/mapfiles.js';
const th = new URL('../../th/', import.meta.url).pathname;
globalThis.fetch = async (url) => new Response(await readFile(url));
for (const s of ['Novotel Way|ซอยโนโวเท็ล', 'Tesco Lotus|', '|ซอยโรงโค้ก', 'Soi Rong Coke|', '|ปตท.ทัพไทย', 'Thanon HomePro 1|', 'Ford|', '7-Eleven|', 'The Oriental 10A|', 'Pruksa Ville 35|'])
  assert(branded(...s.split('|')), s + ' is a brand'); // prettier-ignore
for (const s of ['Bangjak Road|ถนนบางจาก', 'Kasikorn Road|ถนนกสิกร', 'Rotchana Road|ถนนโรจนะ', 'Siam Square Soi 6|สยามสแควร์ซอย 6', 'Thung Hotel Road|ถนน ทุ่งโฮเต็ล', 'Montford Villa 10|มงฟอร์ด วิลล่า 10', 'Bumrungrad Road|ถนนบำรุงราษฎร์', 'Phrueksa Uthit Road|ถนนพฤกษาอุทิศ', 'Rama I Road|ถนนพระรามที่ 1', 'Krungsri Nai Road|ถนนกรุงศรีใน', 'Patong Central Road|', 'Shelley|', 'Wat Paisan Road|', 'Main Road|', 'Khlong Sing To|ซอยคลองสิงห์โต'])
  assert(!branded(...s.split('|')), s + ' is no brand'); // prettier-ignore
assert.deepEqual(plain(['Novotel Way', 'ซอยโนโวเท็ล', '304']), ['', '', '304'], 'the number of the highway stays');
let roads = 0,
  names = 0,
  bare = 0;
for (const f of await readdir(th + 'net')) {
  if (!/^-?\d+_-?\d+\./.test(f)) continue;
  const N = await net(th + 'net/' + f);
  for (const n of N.names) {
    names++;
    assert(!branded(...n), f + ': ' + n);
  }
  for (let e = 0; e < N.edges; e++) {
    roads++;
    if (!N.name[e]) bare++;
    else assert(N.names[N.name[e]].some(Boolean), f + ': a road with an empty name');
  }
}
let seen = 0;
const { land } = await mapIndex(th + 'map/');
for (const k in land) {
  const [X, Y] = k.split('_').map(Number);
  for (let i = 0; i < 16; i++) {
    const T = await mapTile(X * 4 + (i & 3), Y * 4 + (i >> 2));
    for (const n of T?.names || [])
      (seen++, assert(!branded(n[0], n[1]), k + ': ' + n), process.env.LIST && console.log('=' + n.join('|')));
  }
}
assert(names > 60000 && seen > 1000, `${names} and ${seen} names read`);
console.log(`brands ok: ${names} names of ${roads} pieces of road, ${bare} without; ${seen} names on the map`);
