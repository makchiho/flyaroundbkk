// The vocabulary side by side: towers at z = 0, roofs at 45, halls at 95, figures at 135, gates and parts at 160, houses at 195, town at 240
import * as C from '../kit/chedi.js';
import * as F from '../kit/figures.js';
import * as H from '../kit/halls.js';
import * as K from '../kit/parts.js';
import * as R from '../kit/roof.js';
import * as T from '../kit/town.js';
import * as U from '../kit/houses.js';
import { round4 } from '../kit/ruins.js';
export { place } from './place.js';
export function build(P) {
  const row = (z, gap, list, o) =>
    list.forEach(([name, f], i) =>
      P.part(name, { solid: false, ...o }, (g) => g.at((i - (list.length - 1) / 2) * gap, 0, z, 0, 1, f)),
    );
  const some = (z, gap, name, list) =>
    P.part(name, { solid: false }, (g) => list.forEach((f, i) => g.at((i - (list.length - 1) / 2) * gap, 0, z, 0, 1, f)));
  row(0, 15, [
    ['chedi', 'gold', {}], ['chedi', 'wash', { porch: true, o: { age: 0.6 } }], ['chedi', 'brick', { base: 'octagon', tip: false }], ['lanna', 'gold', {}], ['lanna', 'wash', { eight: true }],
    ['lotusBud', 'brick', {}], ['lotusBud', 'wash', { o: { age: 0.8 } }], ['prang', 'brick', { slim: 0.35 }], ['prang', 'carved', { slim: 0, trident: false, o: { age: 0.5 } }], ['prang', 'china', { slim: 1, base: 3 }], ['that', 'wash', {}], ['srivijaya', 'wash', {}],
  ].map(([k, skin, o], i) => [k + i, (g) => C[k](g, 20, { skin, ...o })])); // prettier-ignore
  row(45, 24, ['central', 'lanna', 'isan', 'south', 'plain'].map((s) => ['roof ' + s, (g) => R.roof(g, { style: s, w: 12, l: 22, y: 3.5 })])); // prettier-ignore
  row(95, 22, [
    ['hall central', (g) => H.hall(g, { altar: true })], ['hall lanna', (g) => H.hall(g, { style: 'lanna', w: 11, l: 24, floor: 1, altar: true })], ['hall open', (g) => H.hall(g, { style: 'lanna', open: true, w: 12, l: 24, wall: 3.4, floor: 0.8, aisles: 4, altar: true })],
    ['hall isan', (g) => H.hall(g, { style: 'isan', w: 6, l: 11, bays: 4, wall: 3.4 })], ['hall south', (g) => H.hall(g, { style: 'south', colonnade: true })], ['sala', (g) => H.sala(g)],
  ]); // prettier-ignore
  some(135, 4, 'images', ['earth', 'meditation', 'standing', 'walking'].map((pose, i) => (g) => F.buddha(g, i < 2 ? 2 : 3, { pose, base: 0.2, skin: ['gold', 'bronze', 'white', 'stone'][i], robe: i ? undefined : 0xe08020 }))); // prettier-ignore
  P.part('reclining', { solid: false }, (g) =>
    g.at(-20, 0, 135, 0, 1, (g) => F.buddha(g, 12, { pose: 'reclining', skin: 'white' })),
  );
  some(135.01, 5, 'beasts', []);
  P.part('keepers', { solid: false }, (g) => [(g) => F.singha(g, 3), (g) => F.elephant(g, 2.4), (g) => F.yaksha(g, 5), (g) => F.naga(g, [[0, 0.3, -8], [0, 0.3, -4], [0, 0.3, 0]], 0.28, 2.6, { heads: 7 })].forEach((f, i) => g.at(14 + i * 5, 0, 135, 0, 1, f))); // prettier-ignore
  // a chedi borne by elephants, with images in niches above them
  P.part('elephants', { solid: false }, (g) =>
    g.at(62, 0, 126, 0, 1, (g) => {
      g.ink('wash', 0xd8cfba, { age: 0.6 }).box(0, 0, 0, 13, 0.5, 13).box(0, 0.5, 0, 11, 3, 11).box(0, 3.5, 0, 11.6, 0.35, 11.6);
      round4(g, 11, 4, (g, i, corner) => g.at(0, 0.5, 0, 0, 1, (g) => F.elephant(g, 2.7, { half: true, skin: 'stucco' })), {
        corners: true,
      });
      g.at(0, 3.85, 0, 0, 1, (g) => {
        g.ink('wash', 0xd8cfba, { age: 0.6 }).box(0, 0, 0, 8, 2.6, 8);
        round4(g, 8, 3, (g) => C.niche(g, 1.7, 2.5, 0.35, { inside: (g) => F.buddha(g, 1.1, { skin: 'white', base: 0.12 }) }));
        g.at(0, 2.6, 0, 0, 1, (g) => C.chedi(g, 11, { skin: 'wash', terraces: 0, base: 'octagon' }));
      });
    }),
  );
  row(160, 12, [...['central', 'lanna', 'roof', 'city'].map((kind) => ['gate ' + kind, (g) => K.gate(g, 3, 9, { kind })]), ['belfry', (g) => K.belfry(g)], ['stair', (g) => K.nagaStair(g, 24, 4, { landings: 12 })]]); // prettier-ignore
  some(
    175,
    3.2,
    'small things',
    ['sema', 'bells', 'drum', 'tung', 'flag', 'lampPost', 'jar', 'pot', 'bench', 'spiritHouse'].map((k) => (g) => K[k](g)),
  );
  row(195, 11, ['central', 'lanna', 'isan', 'south', 'plain'].map((style, i) => ['house ' + style, (g) => U.stilt(g, { style, seed: i })])); // prettier-ignore
  P.part('row', { solid: false }, (g) => [['sino', 0xe8c98a], ['sino', 0x8ab8b0], ['sino', 0xd89a8a], ['wood', 0x7a5636], ['modern', 0xd8d4c8]].forEach(([style, colour], i) => g.at((i - 2) * 5 + 45, 0, 195, 0, 1, (g) => U.shophouse(g, { style, colour, seed: i, floors: i > 3 ? 4 : 2, sign: (g, w) => P.sign(g, ['ร้านข้าวต้ม', 'RICE SOUP'], w * 0.7, 0.8) })))); // prettier-ignore
  some(215, 5, 'market', [(g) => U.stall(g, 2, { goods: 'fruit' }), (g) => U.stall(g, 2, { goods: 'flowers', cover: 'awning' }), (g) => U.stall(g, 2, { goods: 'cloth', seed: 2 }), (g) => T.boat(g, 9), (g) => T.boat(g, 5, { kind: 'paddle', goods: 1 }), (g) => T.boat(g, 14, { kind: 'rice' })]); // prettier-ignore
  row(240, 18, [...['gold', 'plain', 'sino'].map((style) => ['clock ' + style, (g) => T.clockTower(g, 14, { style })]), ['truss', (g) => g.at(0, 4, 0, 60, 1, (g) => T.truss(g, 30))]]); // prettier-ignore
}
