// node tools/test/stay.mjs : the surroundings (`beside` in place.js) never take the stand of a place of their own; and whoever arrives at a place finds it standing, on a phone too
import assert from 'node:assert/strict';
import { list } from '../../js/th/list.js';
import { site } from '../../js/th/site.js';
import { stay, most, beside } from '../../js/th/stay.js';
const at = new Map(list.map((p) => [p.id, site(p)])), own = list.filter((p) => !p.beside); // prettier-ignore
const from = (E, N) => (p) => Math.hypot(at.get(p.id).E - E, at.get(p.id).N - N);
const gate = (E, N) => (p) => { if (!p.arrive) return 1e9; const [e, n] = at.get(p.id).toCountry(p.arrive.x, p.arrive.z); return Math.hypot(e - E, n - N); }; // prettier-ignore
let spots = 0;
const missing = [];
for (const phone of [true, false]) {
  const look = (E, N) => {
    const all = stay(list, from(E, N), () => false, phone, gate(E, N)), without = stay(own, from(E, N), () => false, phone, gate(E, N)); // prettier-ignore
    assert.deepEqual(all.filter((p) => !p.beside).map((p) => p.id), without.map((p) => p.id), 'surroundings have pushed something out'); // prettier-ignore
    assert.ok(all.length <= most(phone) + beside(phone));
    spots++;
    return all;
  };
  for (const p of list) {
    const s = at.get(p.id), [E, N] = p.arrive ? s.toCountry(p.arrive.x, p.arrive.z) : [s.E, s.N]; // prettier-ignore
    if (!look(E, N).includes(p)) missing.push(`${p.id} ${phone ? 'on a phone' : ''}`);
    if (Math.hypot(s.E - 2900, s.N - 67300) < 5000) for (let e = -1500; e <= 1500; e += 150) for (let n = -1500; n <= 1500; n += 150) look(s.E + e, s.N + n); // prettier-ignore
  }
}
assert.deepEqual(missing, [], 'not there where one arrives');
console.log('stay ok', spots, 'spots,', list.length - own.length, 'places are surroundings');
