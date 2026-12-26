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
const f = new URL('../../data/places.json', import.meta.url);
if (fs.existsSync(f)) {
  const B = new Finder(JSON.parse(fs.readFileSync(f))),
    t = performance.now();
  for (const q of ['lumpini', 'jatujak', 'sayam', 'บางรัก', 'thonglor']) console.log(q, '->', B.find(q, 0, 0, 4).map((r) => r.name).join(' | ')); // prettier-ignore
  console.log(`${B.P.length} places, ${((performance.now() - t) / 5).toFixed(1)} ms each`);
}
console.log('find ok');
