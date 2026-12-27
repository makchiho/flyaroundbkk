// node tools/test/online-afar.mjs: friends further off wear what they wear close by (js/play/online/afar.js): is there a coarse file of everybody a
// player can be, with its pictures and all the movements, and does what is sent name the same figure?
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? next(root + 'lib/three.module.min.js', c) : next(s, c)) });
// the little of a page that is asked for while the modules are read
const set = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
set('matchMedia', () => ({ matches: false, addEventListener() {} }));
set('location', { search: '', hash: '', href: root, hostname: 'localhost' });
set('document', {
  baseURI: root,
  addEventListener() {},
  createElement: () => ({ style: {}, getContext: () => null }),
  querySelector: () => null,
});
set('window', globalThis);
set('addEventListener', () => {});
const get = (p) => import(root + p),
  H = await get('js/th/humans/index.js'),
  { bake, row } = await get('js/th/humans/crowd.js'),
  { FIGURES, PEOPLE } = await get('js/play/hero/figures.js'),
  { pack, unpack } = await get('js/play/hero/wardrobe.js'),
  { clipOf, CLIPS } = await get('js/play/online/afar.js'),
  file = (n) => new URL('js/th/humans/files/' + n, root),
  read = (n) => ((b) => H.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))(readFileSync(file(n + '.bin')));
let most = 0;
for (const [name, F] of Object.entries(FIGURES)) {
  assert.equal(unpack(pack({ figure: name })).figure, name, 'what is sent is ' + name);
  const h = read(F.file + '-far'),
    moves = read('moves-all-' + (F.fem ? 'f' : 'm'));
  assert.equal(h.levels.length, 3, name);
  assert(h.get('mask') && h.get('colour'), name + ' has colours for the coarsest level');
  assert(F.suit?.length === 2 && h.tall > 1.4 && h.tall < 2.1, name + ' has clothes to swim in, and a height to lie down by');
  for (const p of ['-512', '-256', '-m', '-m-256']) assert(existsSync(file(F.file + p + '.webp')), F.file + p);
  for (const c of CLIPS) assert(moves.clips[c], `${name}: ${c}`);
  let bytes = 0;
  for (const c of CLIPS) {
    const T = bake(h, moves, [c]);
    bytes += T.data.byteLength;
    assert(T.data.every(Number.isFinite), `${name}: ${c} is made of numbers`);
    assert(row(T, c, 1e4) < T.height, c);
  }
  most = Math.max(most, bytes);
}
assert(PEOPLE.every((p) => FIGURES[p.look.figure]));
for (let v = 0; v < 8; v += 0.1)
  for (const act of ['', 'wave', 'dance', 'sitfloor', 'phone']) assert(CLIPS.includes(clipOf(v, act, false)));
assert.equal(clipOf(0, '', true), 'sit');
assert(most < 2.5e6, 'the movements of one figure take ' + most);
console.log(`afar ok: ${Object.keys(FIGURES).length} figures, ${(most / 1e6).toFixed(1)} MB of movements each on the card`);
