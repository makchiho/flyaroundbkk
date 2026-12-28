// node tools/test/find.mjs : places are found however they are spelled
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Finder, sound } from '../../js/play/hud/finder.js';
const P = [
  ['Yaowarat', 'เยาวราช', -2380, -460, 900, 'd'],
  ['Chao Phraya River', 'แม่น้ำเจ้าพระยา', -3000, 0, 5000, 'w'],
  ['Wat Phra That Doi Suthep', 'วัดพระธาตุดอยสุเทพ', -170000, 559000, 300, 't'],
  ['Chiang Mai', 'เชียงใหม่', -168000, 559000, 9000, 'c'],
  ['Chiang Rai', 'เชียงราย', -80000, 680000, 9000, 'c'],
  ['Nakhon Ratchasima', 'นครราชสีมา', 200000, 140000, 9000, 'c'],
  ['Phuket', 'ภูเก็ต', -237000, -649000, 9000, 'c'],
  ['Ko Samui', 'เกาะสมุย', -50000, -470000, 9000, 'i'],
  ['Samut Prakan', 'สมุทรปราการ', 9000, -15000, 9000, 'c'],
  ['Suvarnabhumi Airport', 'ท่าอากาศยานสุวรรณภูมิ', 25000, -5000, 3000, 'a'],
  ['Hua Hin', 'หัวหิน', -60000, -120000, 4000, 'c'],
  ['Mae Hong Son', 'แม่ฮ่องสอน', -270000, 610000, 3000, 'c'],
  ['Ayutthaya', 'พระนครศรีอยุธยา', 5000, 68000, 6000, 'c'],
];
const F = new Finder(P);
for (const [q, want] of [
  ['yaowarat', 'Yaowarat'],
  ['Yaovarat', 'Yaowarat'],
  ['yowarat', 'Yaowarat'],
  ['เยาวราช', 'Yaowarat'],
  ['เยาวราด', 'Yaowarat'],
  ['jao praya', 'Chao Phraya River'],
  ['Chao Phya', 'Chao Phraya River'],
  ['doi sutep', 'Wat Phra That Doi Suthep'],
  ['changmai', 'Chiang Mai'],
  ['chiengmai', 'Chiang Mai'],
  ['Chiang mai', 'Chiang Mai'],
  ['chieng rai', 'Chiang Rai'],
  ['korat', 'Nakhon Ratchasima'],
  ['puket', 'Phuket'],
  ['pooket', 'Phuket'],
  ['koh samui', 'Ko Samui'],
  ['samutprakarn', 'Samut Prakan'],
  ['เกาะสมุย', 'Ko Samui'],
  ['suvarnabumi', 'Suvarnabhumi Airport'],
  ['huahin', 'Hua Hin'],
  ['mae hongson', 'Mae Hong Son'],
  ['ayuttaya', 'Ayutthaya'],
  ['อยุธยา', 'Ayutthaya'],
  ['เชียงใหม', 'Chiang Mai'],
])
  // prettier-ignore
  assert.equal(F.find(q)[0]?.name, want, `${q} (${sound(q)}) -> ${F.find(q).map((r) => r.name)}`);
assert.equal(F.find('zzzz qqq').length, 0);
assert.equal(F.find('xyzzy').length, 0);
const f = new URL('../../data/places.json', import.meta.url);
if (fs.existsSync(f)) {
  const B = new Finder(JSON.parse(fs.readFileSync(f))),
    t = performance.now();
  for (const q of ['lumpini', 'jatujak', 'sayam', 'บางรัก', 'thonglor']) console.log(q, '->', B.find(q, 0, 0, 4).map((r) => r.name).join(' | ')); // prettier-ignore
  console.log(`${B.P.length} places, ${((performance.now() - t) / 5).toFixed(1)} ms each`);
}
console.log('find ok');
// ---- everyday words ----
const { daily, nearest } = await import('../../js/play/hud/daily.js');
for (const q of ['coffee', 'Food', 'shops', 'clothes', 'market', 'a toilet', '7-eleven', '7 Eleven', 'hotel', 'beaches', 'temple', 'train', 'boat', 'airport', 'กาแฟ', 'ห้องน้ำ'])
  assert(daily(q), q + ' is an everyday word'); // prettier-ignore
for (const q of ['Siam', 'Foodland', 'Hotel Muse', 'Phuket']) assert(!daily(q), q + ' is a name');
{
  const stall = (sells, E, name = sells, goods = []) => ({ E, N: 0, sells, name: { en: name, th: name }, goods }),
    stalls = [stall('clothes', 500), stall('noodle', 90), stall('drinks', 60, 'Iced drinks', [{ en: 'Old-style iced coffee', th: 'กาแฟโบราณ' }]), stall('clothes', 200)],
    G = new Finder([...P, ['Beach', 'หาด', 3000, 0, 240, 'b'],
        ['Wrong Beach', 'หาดผิด', 900, 0, 144, 'b'], ['Coffin Cave', 'ถ้ำ', 0, 685000, 100, 'l'], ['Bang Bus', 'ขนส่ง', 100, 0, 100, 's'], ['Siam station', 'สถานีสยาม', 900, 0, 100, 's']]),
    ask = (q, more = {}) => nearest(daily(q), { E: 0, N: 0 }, { stalls, sort: async (...a) => G.sort(...a), ...more });
  assert.deepEqual((await ask('clothes')).map((p) => p.far), [200, 500], 'the nearest first');
  assert.equal((await ask('coffee'))[0].name, 'Old-style iced coffee');
  assert.equal((await ask('clothes', { open: (s) => s.E > 300 }))[0].E, 500, 'what is open before what is shut');
  assert.equal((await ask('train'))[0].name, 'Siam station', 'a bus is no train');
  assert.equal((await ask('beach'))[0].name, 'Beach');
  assert.equal((await ask('airport'))[0].name, 'Suvarnabhumi Airport');
  assert.deepEqual(await ask('toilet'), [], 'none is said to be there');
  const R = new Finder([['Railay Beach', '', 400, 0, 144, 'b'], ['Railay Beach', '', 5000, -640000, 480, 'b'], ['Small Bay', '', 300, 0, 120, 'b']]);
  assert.deepEqual(R.find('railay').map((p) => p.size), [480, 144], 'the beach itself before a business called after it');
  assert.equal(R.find('small bay')[0].size, 120, 'a real small one is still found');
  assert.equal(G.find('coffee').length, 0, 'no coffin for coffee');
} // prettier-ignore
console.log('everyday words ok');
