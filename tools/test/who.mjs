// Who one plays (js/play/hud/who.js): every person can put on every outfit, and choices that no longer exist do no harm.
import test from 'node:test';
import assert from 'node:assert/strict';
const { OUTFITS, whole, cut } = await import('../../js/play/hero/wardrobe.js'),
  { changes, choose, looks, people, who, worn } = await import('../../js/play/hud/who.js'),
  { kept } = await import('../../js/play/hud/save.js');
const put = [],
  H = { OUTFITS, look: (o) => put.push(o) };

test('the person stays the same in all clothes, and every word is one that the wardrobe knows', () => {
  for (const p of people(H))
    for (const o of OUTFITS) {
      const l = looks(H, p, o),
        w = whole(l);
      for (const k in l) assert.equal(w[k], l[k], `${p.id} in ${o.id}: ${k}`);
      for (const k in p.look) assert.equal(l[k], p.look[k], `${p.id} in ${o.id}: ${k}`);
      if (p.look.sex === 'm')
        assert.ok(!['sin', 'sundress', 'skirt'].includes(l.legs) && l.top !== 'swim' && l.head !== 'scarf', o.id);
      cut(l);
    }
});
test('nothing chosen yet: the first of each; ids nobody knows any more: the same', () => {
  assert.deepEqual([who(H).id, worn(H).id], [people(H)[0].id, OUTFITS[0].id]);
  Object.assign(kept, { who: 'gone', wear: 'gone' });
  assert.deepEqual([who(H).id, worn(H).id], [people(H)[0].id, OUTFITS[0].id]);
});
test('changing one leaves the other alone', () => {
  choose(H, { who: 'woman' });
  choose(H, { wear: 'market' });
  assert.deepEqual([kept.who, kept.wear], ['woman', 'market']);
  assert.equal(put.at(-1).sex, 'f');
  assert.equal(put.at(-1).back, 'sling');
});
test('a whole figure in its own clothes is handed over as it stands, with outfits about or without', () => {
  const P = [{ id: 'a', en: 'A', th: 'ก', outfits: false, look: { figure: 'a' } }, people(H)[0]];
  for (const Q of [
    { ...H, PEOPLE: P },
    { look: H.look, PEOPLE: P },
  ]) {
    assert.equal(changes(Q, P[0]), false);
    assert.deepEqual(looks(Q, P[0]), { figure: 'a' });
  }
  assert.equal(changes({ ...H, PEOPLE: P }, P[1]), true);
});
test('people of hero’s own take the place of the two, with words of their own', () => {
  const Q = { ...H, PEOPLE: [{ id: 'one', en: 'One', th: 'หนึ่ง', look: { sex: 'f', person: 'one' } }] };
  assert.equal(who(Q).id, 'one');
  assert.equal(looks(Q).person, 'one');
});
