// node tools/test/pictures.mjs : every distant tree finds its own picture. The shader's lines that look it up are worked out here for all kinds, from
// all sides and from above, and compared with where js/trees.js puts them. (Once the sheet had grown by two rows and only one of the two
// knew: all trees beyond 60 m lost their crowns, and no other test saw it.)
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href;
registerHooks({
  resolve: (s, c, n) => (s === 'three' ? { url: root + 'lib/three.module.min.js', shortCircuit: true } : n(s, c)),
});
const { TREE_VS, TREE_FS, SHEET, placesOf } = await import(root + 'js/shade/tree.js'),
  { SPECIES, pack, kindOf } = await import(root + 'js/species.js'),
  line = (text, from) => {
    const l = text.split('\n').find((l) => l.trim().startsWith(from));
    assert(l, `the shader has no line "${from}" any more: this test has to learn its new words`);
    return l.replace(/\/\/.*/, '').trim();
  };
// so much GLSL as those lines speak, in JavaScript
const V = (x, y) => ({ x, y, get xyxy() { return { x, y, z: x, w: y }; } }), // prettier-ignore
  js = (l) =>
    l
      .replace(/\b(float|vec2) /g, 'let ')
      .replace(/^flat varying.*/, '')
      .replace(/(\d)\.(?!\d)/g, '$1'),
  find = new Function(
    ...['uPic', 'int', 'sl', 'lamp', 'row', 'a0', 'vec2', 'vec4', 'mod', 'floor', 'abs'],
    [
      line(TREE_VS, 'if (sl == '),
      line(TREE_VS, 'float pic = '),
      line(TREE_VS, 'vec2 at = '),
      line(TREE_VS, 'if (pic > 31.5)'),
      line(TREE_VS, 'vF = ').replace('vF =', 'const vF ='),
    ]
      .map(js)
      .join('\n') + '\nreturn [sl, vF];',
  ),
  size = line(TREE_FS, 'vec2 shotUv').match(/\/ vec2\((\d+)\., (\d+)\.\)/);
assert(size, 'shotUv() does not divide by the size of the sheet');
assert.deepEqual([+size[1], +size[2]], SHEET, 'the shader and js/trees.js have sheets of different size');
const taken = new Map();
let n = 0;
for (let slot = 0; slot < SPECIES.length; slot++) {
  // as a tree of this kind reaches the card
  const w = pack(7, slot),
    places = placesOf(slot);
  assert.equal(kindOf(w), slot, SPECIES[slot].id + ' is unpacked as something else');
  for (const [col, row, wide, high] of places)
    for (let y = row; y < row + high; y++)
      for (let x = col; x < col + wide; x++) {
        assert(x < SHEET[0] && y < SHEET[1], `${SPECIES[slot].id}: a picture beside the sheet`);
        assert(!taken.has(x + ' ' + y), `${SPECIES[slot].id} lies on ${taken.get(x + ' ' + y)}`);
        taken.set(x + ' ' + y, SPECIES[slot].id);
      }
  for (let row = 0; row < 3; row++)
    for (let a = 0; a < 8; a++) {
      const [sl, F] = find(SPECIES.map((_, i) => i), Math.floor, Math.floor(w / 256) % 32, Math.floor(w / 8192) / 7, row, a + 8, V, (x, y, z, w) => ({ x, y, z, w }), (a, b) => a - b * Math.floor(a / b), Math.floor, Math.abs), // prettier-ignore
        [col, top] = row > 1 ? places[1] : places[0],
        at = (i) => (row > 1 ? [col, top] : [col + (i % 8), top + row]);
      assert.equal(sl, slot, SPECIES[slot].id + ' is another kind to the shader');
      assert.deepEqual([[F.x, F.y], [F.z, F.w]], [at(a), at(a + 1)], `${SPECIES[slot].id}, row ${row}, side ${a}`); // prettier-ignore
      n++;
    }
}
console.log(`${n} views of ${SPECIES.length} kinds where the shader looks for them, on a sheet of ${SHEET.join(' x ')}`);
