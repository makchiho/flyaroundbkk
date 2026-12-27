// What things are made of. One row a material; shade.js reads the table from a small texture, so a new material is a new row here.
//   ink   colour it has when none is given
//   lay   relief it is drawn with (reliefs.js), u v: metres one tile of it covers, deep: how strongly it stands out
//   fit   1: whole numbers of tiles to a face, as high as the face (rows of petals); 2: mirrored about the middle of the face (gables)
//   ro me f0   roughness, metal, reflectivity
//   tone  how much of the relief's own light and dark is used
//   mask  what the relief's mask does: 1 gold on the colour, 2 joints or gaps in the colour `join`, 3 holes, 4 bits of mirror
//   patch streak damp top   weathering at full age: large patches, runs of rain, rising damp, black and moss on what lies flat
//   kind  what is special about it (see shade.js)
export const KIND = {
  plain: 0, tile: 1, gold: 2, leaf: 3, water: 4, glass: 5, lamp: 6, neon: 7, cloth: 8, ruin: 9, room: 10, grass: 11, rock: 12, mirror: 13,
  sign: 14, iron: 15, wood: 16, china: 17,
}; // prettier-ignore
const row = (ink, o) => ({ ink, lay: 'flat', u: 1, v: 1, deep: 1, fit: 0, ro: 0.8, me: 0, f0: 0.04, tone: 1, mask: 0, join: 0x3a352c, patch: 0.3, streak: 0, damp: 0, top: 0, kind: 'plain', ...o }); // prettier-ignore
export const TABLE = {
  // ---- plaster and stone ----
  wash: row(0xf3eee2, { lay: 'trowel', u: 2.4, v: 2.4, deep: 0.35, tone: 0.35, ro: 0.86, patch: 0.32, streak: 0.8, damp: 0.7, top: 0.85 }), // lime wash; age 0 new, 1 black with rain
  paint: row(0xd8c9a4, { lay: 'trowel', u: 2.4, v: 2.4, deep: 0.25, tone: 0.3, ro: 0.62, patch: 0.3, streak: 0.55, damp: 0.6, top: 0.6 }), // painted walls
  brick: row(0xa8674a, { lay: 'brick', u: 1.28, v: 1.04, deep: 1.0, mask: 2, join: 0x8b7a60, ro: 0.92, patch: 0.5, streak: 0.4, damp: 0.6, top: 0.7, kind: 'ruin' }), // p: share of plaster left on it, q: grass and moss
  laterite: row(0x8c5236, { lay: 'pitted', u: 2.4, v: 2.4, deep: 1.2, mask: 2, join: 0x35261d, ro: 0.95, patch: 0.5, streak: 0.45, damp: 0.5, top: 0.8 }),
  sandstone: row(0xb09a86, { lay: 'ashlar', u: 3.2, v: 3.2, deep: 0.8, mask: 2, join: 0x4d4238, ro: 0.88, patch: 0.45, streak: 0.55, damp: 0.5, top: 0.8 }),
  carved: row(0xa98f7a, { lay: 'khmer', u: 1.2, v: 1.2, deep: 1.5, ro: 0.86, patch: 0.45, streak: 0.5, damp: 0.45, top: 0.8 }), // sandstone covered with foliage
  stucco: row(0xefe9da, { lay: 'flowers', u: 1.1, v: 1.1, deep: 1.4, ro: 0.8, patch: 0.3, streak: 0.6, damp: 0.5, top: 0.7 }), // white flowers in relief
  marble: row(0xe9e6de, { lay: 'veins', u: 3, v: 3, deep: 0, ro: 0.24, f0: 0.05, patch: 0.12, streak: 0.2, damp: 0.2, top: 0.35 }),
  granite: row(0x8d8a86, { lay: 'terrazzo', u: 0.5, v: 0.5, deep: 0, tone: 0.45, ro: 0.42, f0: 0.045, patch: 0.15, streak: 0.2, damp: 0.2, top: 0.3 }),
  terrazzo: row(0xcfc5b2, { lay: 'terrazzo', u: 0.7, v: 0.7, deep: 0, tone: 1, ro: 0.26, f0: 0.05, patch: 0.1 }),
  concrete: row(0x9c978c, { lay: 'trowel', u: 3, v: 3, deep: 0.5, tone: 0.8, ro: 0.88, patch: 0.4, streak: 0.8, damp: 0.6, top: 0.8 }),
  // ---- underfoot ----
  slabs: row(0xb8b0a2, { lay: 'slabs', u: 4.8, v: 4.8, deep: 0.8, mask: 2, join: 0x5b5347, ro: 0.72, patch: 0.4, top: 0.35 }),
  bricks: row(0xa4644a, { lay: 'herring', u: 1.6, v: 1.6, deep: 0.8, mask: 2, join: 0x5d5142, ro: 0.86, patch: 0.45, top: 0.5 }), // brick paving
  setts: row(0x8f8a80, { lay: 'setts', u: 1.6, v: 1.6, deep: 1.1, mask: 2, join: 0x4c463c, ro: 0.78, patch: 0.4, top: 0.35 }),
  tiles: row(0xc0573a, { lay: 'square', u: 2.4, v: 2.4, deep: 0.5, mask: 2, join: 0x6b5a4a, ro: 0.45, patch: 0.35, top: 0.3 }), // floor tiles
  sand: row(0xd9c6a0, { lay: 'gravel', u: 1.6, v: 1.6, deep: 0.3, tone: 0.3, ro: 0.95, patch: 0.3 }),
  gravel: row(0xa79c8a, { lay: 'gravel', u: 1.2, v: 1.2, deep: 1.0, ro: 0.95, patch: 0.4 }),
  mud: row(0x8a6a48, { lay: 'trowel', u: 3.5, v: 3.5, deep: 0.9, tone: 0.8, ro: 0.95, patch: 0.5, top: 0.2 }),
  lawn: row(0x55682f, { lay: 'grass', u: 1.6, v: 1.6, deep: 1.0, ro: 0.95, patch: 0.5, kind: 'grass' }), // p: how dry
  rock: row(0x8f8a7e, { lay: 'rock', u: 9, v: 9, deep: 1.2, ro: 0.92, patch: 0.4, streak: 0.8, top: 0.7, kind: 'rock' }), // q: how green
  // ---- roofs ----
  tile: row(0xb5441c, { lay: 'flat tile', u: 1.36, v: 1.68, deep: 1.0, mask: 2, join: 0x2a1c14, ro: 0.36, f0: 0.05, patch: 0.3, streak: 0.35, top: 0.4, kind: 'tile' }), // p: border in units of 1.2 m; q: its colours, EDGE
  scale: row(0x2f6a45, { lay: 'scallop', u: 1.28, v: 1.2, deep: 1.0, mask: 2, join: 0x1e1a14, ro: 0.36, f0: 0.05, patch: 0.3, streak: 0.35, top: 0.4, kind: 'tile' }), // rounded tails
  pantile: row(0xa8553a, { lay: 'barrel', u: 1.8, v: 1.9, deep: 1.2, mask: 2, join: 0x2a1c14, ro: 0.6, patch: 0.45, streak: 0.4, top: 0.6, kind: 'tile' }), // half-round, as on shophouses
  shingle: row(0x7a6a58, { lay: 'shingle', u: 1.6, v: 1.6, deep: 1.1, mask: 2, join: 0x241d16, ro: 0.9, patch: 0.4, streak: 0.3, top: 0.35, kind: 'wood' }),
  iron: row(0xb9bcbc, { lay: 'ripple', u: 1.216, v: 2.4, deep: 1.0, ro: 0.4, me: 0.55, patch: 0.25, streak: 0.5, top: 0.1, kind: 'iron' }), // corrugated; age: rust; p = 1: painted in the colour
  thatch: row(0xa08a5c, { lay: 'straw', u: 1.4, v: 1.4, deep: 1.4, ro: 0.97, patch: 0.4, streak: 0.3, top: 0.4 }),
  // ---- ornament ----
  gold: row(0xffffff, { lay: 'pressed', u: 0.46, v: 0.46, deep: 0.35, tone: 0.3, ro: 0.27, me: 0.78, patch: 0.3, streak: 0.3, kind: 'gold' }), // gold leaf
  petal: row(0xffffff, { lay: 'petal', u: 0.42, v: 0.42, fit: 1, deep: 1.0, ro: 0.3, me: 0.8, patch: 0.3, kind: 'gold' }), // a row of lotus petals to a face; p = 1: in the colour given instead of gold
  kanok: row(0xffffff, { lay: 'kanok', u: 1.2, v: 1.2, deep: 1.0, ro: 0.3, me: 0.8, patch: 0.3, kind: 'gold' }), // gilded carving all over
  gable: row(0x7a1c16, { lay: 'kanok', u: 1.2, v: 1.2, fit: 2, deep: 1.1, mask: 1, ro: 0.16, f0: 0.08, patch: 0.15, kind: 'mirror' }), // gilded scrolls on glass of the colour; p: how much larger; q: how much weaker the gold
  mosaic: row(0x1f7a55, { lay: 'mirrors', u: 0.54, v: 0.54, deep: 1.0, mask: 2, join: 0xd9a63a, ro: 0.1, f0: 0.12, patch: 0.1, kind: 'mirror' }), // small mirrors of coloured glass set in gilt
  frost: row(0xf6f6f4, { lay: 'kanok', u: 0.9, v: 0.9, deep: 1.2, mask: 4, ro: 0.5, patch: 0.08, streak: 0.15, top: 0.2, kind: 'mirror' }), // white carving edged with mirror
  enamel: row(0x1238a8, { lay: 'kanok', u: 1.4, v: 1.4, deep: 0.8, mask: 1, ro: 0.2, f0: 0.06, patch: 0.1, kind: 'mirror' }), // deep blue with gold lines
  stencil: row(0x5a1410, { lay: 'diaper', u: 0.62, v: 0.62, deep: 0.15, mask: 1, ro: 0.28, f0: 0.05, patch: 0.2 }), // gold leaf patterns on lacquer
  lacquer: row(0x5a1410, { lay: 'flat', ro: 0.18, f0: 0.05, patch: 0.15 }),
  door: row(0x3a0f0c, { lay: 'kanok', u: 0.72, v: 0.72, deep: 0.5, mask: 1, ro: 0.3, f0: 0.05, patch: 0.2 }), // carved and gilded leaves
  scales: row(0x2d7a48, { lay: 'scales', u: 0.8, v: 0.8, deep: 1.2, mask: 2, join: 0xd9a63a, ro: 0.3, f0: 0.06, patch: 0.2, streak: 0.3, kind: 'china' }), // of a naga
  china: row(0xf2efe6, { lay: 'shards', u: 0.8, v: 0.8, deep: 1.0, mask: 2, join: 0xbfb8a8, ro: 0.2, f0: 0.06, patch: 0.15, streak: 0.3, kind: 'china' }), // broken porcelain
  mural: row(0x7a6a48, { lay: 'mural', u: 2.4, v: 2.4, deep: 0, tone: 1.2, ro: 0.85, patch: 0.4 }),
  // ---- wood and the like ----
  teak: row(0x7a4e2c, { lay: 'planks', u: 1.6, v: 3.2, deep: 0.8, mask: 2, join: 0x1c130c, ro: 0.6, patch: 0.35, streak: 0.4, damp: 0.4, top: 0.4, kind: 'wood' }), // boards run along v; q = 1: along u; age: silver grey
  carving: row(0x6b4326, { lay: 'kanok', u: 0.9, v: 0.9, deep: 1.4, ro: 0.62, patch: 0.3, streak: 0.3, top: 0.4, kind: 'wood' }), // teak carved all over
  lattice: row(0x6b4326, { lay: 'kanok', u: 0.9, v: 0.9, deep: 1.2, mask: 3, ro: 0.62, patch: 0.3, kind: 'wood' }), // the same cut right through
  bamboo: row(0xb59a58, { lay: 'weave', u: 1.0, v: 1.0, deep: 1.0, ro: 0.55, patch: 0.35, streak: 0.3, kind: 'wood' }),
  bark: row(0x6e6252, { lay: 'straw', u: 1.8, v: 2.6, deep: 1.6, ro: 0.95, patch: 0.4, damp: 0.3, top: 0.5 }),
  rope: row(0xa89468, { lay: 'straw', u: 0.3, v: 0.3, deep: 1, ro: 0.9 }),
  // ---- metal, glass, light ----
  bronze: row(0x8a6a34, { lay: 'trowel', u: 1.2, v: 1.2, deep: 0.2, ro: 0.38, me: 0.85, patch: 0.4, streak: 0.5, kind: 'plain' }),
  steel: row(0xc8ccd0, { lay: 'flat', ro: 0.18, me: 0.95, patch: 0.1 }),
  metal: row(0x4a5458, { lay: 'flat', ro: 0.45, f0: 0.06, patch: 0.2, streak: 0.4, kind: 'iron', }), // painted; age: rust
  glass: row(0x3a5a60, { lay: 'flat', ro: 0.06, f0: 0.08, patch: 0, kind: 'glass' }), // p: share of the light within that shows after dark
  lamp: row(0xffe2b0, { ro: 0.3, patch: 0, kind: 'lamp' }), // shines after dark; p > .5: always
  neon: row(0xff3a7a, { ro: 0.3, patch: 0, kind: 'neon' }), // q: how it blinks
  room: row(0x4a3324, { ro: 0.9, patch: 0.2, kind: 'room' }), // a dim room behind an opening
  sign: row(0xffffff, { ro: 0.4, patch: 0.05, streak: 0.1, kind: 'sign' }), // lettering from P.sign; p: shines after dark
  // ---- cloth, plants, water, plain things ----
  cloth: row(0xe07a1a, { lay: 'weave', u: 0.12, v: 0.12, deep: 0.2, tone: 0.2, ro: 0.9, patch: 0.1, kind: 'cloth' }), // p: how far it moves in the wind, corner by corner
  carpet: row(0x74201e, { lay: 'weave', u: 0.07, v: 0.07, deep: 0.3, tone: 0.3, ro: 0.95, f0: 0.015, patch: 0.25, kind: 'cloth' }), // woven: a border and small flowers in the field; age: how trodden
  leaf: row(0x3f5f2a, { lay: 'leaves', u: 0.9, v: 0.9, deep: 1.6, ro: 0.85, f0: 0.02, patch: 0.4, kind: 'leaf' }), // clipped bushes; q > 0: with flowers
  water: row(0x2e4a40, { ro: 0.05, f0: 0.02, patch: 0.2, kind: 'water' }),
  glaze: row(0x2a6a4a, { lay: 'flat', ro: 0.14, f0: 0.06, patch: 0.15 }), // glazed pots and tiles without a pattern
  plain: row(0x808080, { lay: 'flat', ro: 0.7, patch: 0.15 }),
  gilt: row(0xffffff, { lay: 'trowel', u: 0.9, v: 0.9, deep: 0.05, tone: 0.12, ro: 0.34, me: 0.8, patch: 0.22, streak: 0.2, kind: 'gold' }), // smooth gold leaf without a pattern: images, bells of chedis
  ribbed: row(0xb09a86, { lay: 'barrel', u: 1.8, v: 1.9, deep: 1.0, mask: 2, join: 0x4d4238, ro: 0.96, f0: 0.015, patch: 0.45, streak: 0.5, top: 0.7 }), // roofs of sandstone cut like tiles, as on Khmer towers and halls
}; // prettier-ignore
export const M = Object.fromEntries(Object.keys(TABLE).map((k, i) => [k, i]));
export const LAYERS = [
  'flat', 'trowel', 'brick', 'pitted', 'ashlar', 'khmer', 'flowers', 'veins', 'terrazzo', 'slabs', 'herring', 'setts', 'square', 'gravel', 'grass',
  'rock', 'flat tile', 'scallop', 'barrel', 'shingle', 'ripple', 'straw', 'pressed', 'petal', 'kanok', 'diaper', 'scales', 'shards', 'mirrors',
  'mural', 'planks', 'weave', 'leaves',
]; // prettier-ignore
// colours that go with a roof (tile, scale, pantile): the border, and the line inside it. The same numbers pick second colours elsewhere
export const EDGE = { green: 0, orange: 1, red: 2, cream: 3, yellow: 4, blue: 5, brown: 6, white: 7, none: 8 };
export const EDGES = [
  [0x174d2b, 0xe6a833], [0xdb6b21, 0xedbd52], [0x9e2b14, 0xe69e38], [0xdbccad, 0xb85c24], [0xe68f29, 0x1a4d2e], [0x1c3a80, 0xe8c24a],
  [0x5a2e1c, 0xc98a3a], [0xf0ece0, 0xc8962c], [0, 0],
]; // prettier-ignore
const lin = (c) => {
  const x = c / 255;
  return x * x * (x * 0.3 + 0.7);
};
export const rgb = (c) => [lin((c >> 16) & 255), lin((c >> 8) & 255), lin(c & 255)];
export const WIDE = 5; // texels a material takes
export function table() {
  const names = Object.keys(TABLE),
    a = new Float32Array(names.length * WIDE * 4);
  names.forEach((k, i) => {
    const t = TABLE[k],
      R = [
        [LAYERS.indexOf(t.lay), 1 / t.u, 1 / t.v, t.deep],
        [t.ro, t.me, t.f0, t.tone],
        [t.mask, t.fit, KIND[t.kind], 0],
        [t.patch, t.streak, t.damp, t.top],
        [...rgb(t.join), 0],
      ];
    if (R[0][0] < 0 || KIND[t.kind] === undefined) throw new Error('material ' + k);
    R.forEach((r, j) => a.set(r, (i * WIDE + j) * 4));
  });
  return { a, w: WIDE, h: names.length };
}
/** ink in this colour takes the colour of each copy: P.copies() */
export const COPY = 0xff00ff;
