// The great materials at the size of buildings, one stand every 16 m from left to right: gold, whitewash, laterite, brick, teak, glazed tiles,
// mirror glass, sandstone; before each lies something to walk on. For judging them at 1, 15 and 300 m in every light: tools/dev/kit/light.mjs
import { chedi, lanna } from '../kit/chedi.js';
import { column, platform, wall, frame } from '../kit/halls.js';
import { pediment, roof, section } from '../kit/roof.js';
import { ruinWall, rubble } from '../kit/ruins.js';
import { naga } from '../kit/figures.js';
export { place } from './place.js';
export const STANDS = ['gold', 'wash', 'laterite', 'brick', 'teak', 'tile', 'mosaic', 'stone'];
const at = (k) => (STANDS.indexOf(k) - 3.5) * 16;
export function build(P) {
  P.flood(0xffc080, 1, 14);
  const stand = (k, f) => P.part(k, { near: 320, close: 26 }, (g) => g.at(at(k), 0, 0, 0, 1, f));
  stand('gold', (g) => lanna(g, 15, { skin: 'gold', o: { age: 0.25 } }));
  stand('wash', (g) => chedi(g, 14, { skin: 'wash', o: { age: 0.65 } }));
  stand('laterite', (g) => {
    g.ink('laterite', undefined, { age: 0.6, glow: 1 });
    g.box(0, 0, -1, 11, 0.7, 5)
      .box(0, 0.7, -1.4, 9.6, 0.6, 4.2)
      .box(0, 1.3, -2.2, 8.4, 4.2, 1.6)
      .box(-3, 5.5, -2.2, 2.4, 1.1, 1.5);
  });
  stand('brick', (g) => {
    g.lit(1);
    ruinWall(g.push().move(0, 0, -2), 11, 6.5, 1.2, { seed: 4, low: 0.4, plaster: 0.4, grass: 0.6, holes: [{ x: -1.5, y: 0.8, w: 1.5, h: 2.6, arch: 1 }] }); // prettier-ignore
    g.pop();
    g.at(3.4, 0, 1.4, 0, 1, (g) => rubble(g, 1.6, 18));
  });
  stand('teak', (g) => {
    platform(g, 11, 6, 0.6, { mat: 'wash', o: { age: 0.4 } });
    g.push().move(0, 0.6, 1);
    wall(g, 10, 3.8, 0.2, [{ x: 2, y: 0, w: 1.3, h: 2.5 }], { mat: 'teak', o: { age: 0.35, glow: 0.8 } });
    g.ink('teak', 0x5a3418, { age: 0.5, glow: 0.8 });
    for (const x of [-5, -1.7, 1.2, 2.8, 5]) g.box(x, 0, 0.1, 0.22, 3.9, 0.22);
    g.ink('carving', undefined, { age: 0.3, glow: 0.8 }).box(0, 3.0, 0.14, 10, 0.55, 0.08);
    g.pop();
  });
  stand('tile', (g) => {
    roof(g.push().turn(90).move(-2, 0, 0), { style: 'central', w: 8, l: 11, y: 0.7, h: 5.4, laps: 2, front: 1, back: 1 });
    g.pop();
  });
  stand('mosaic', (g) => {
    platform(g, 11, 5, 0.5, { mat: 'marble' });
    for (const [x, m, c] of [[-4.6, 'mosaic', undefined], [-2.7, 'mosaic', 0x1b3f9a], [4.6, 'frost', undefined]]) g.at(x, 0.5, 0.8, 0, 1, (g) => column(g, 0.36, 4.6, { kind: 'redent', mat: m, colour: c, o: { glow: 0.9 } })); // prettier-ignore
    pediment(g.push().move(1, 0.4, 0.3), section(3, 0.6, 4.2, 1), 0.6, { colour: 0x14509a });
    g.pop();
  });
  stand('stone', (g) => {
    g.ink('sandstone', undefined, { age: 0.6, glow: 1 })
      .box(0, 0, -2, 11, 1.2, 3)
      .ink('carved', undefined, { age: 0.5, glow: 1 });
    g.box(-2, 1.2, -2.4, 6, 3.6, 1.4).ink('granite', undefined, { age: 0.3 }).box(3.4, 1.2, -2, 2.6, 1.4, 1.6);
    g.at(2.4, 0, 1.6, 0, 1, (g) =>
      naga(
        g,
        [
          [0, 0.3, -2, 0.1],
          [0, 0.35, 0],
        ],
        0.22,
        1.6,
        { heads: 5 },
      ),
    );
  });
  ['slabs', 'marble', 'laterite', 'bricks', 'teak', 'tiles', 'granite', 'setts'].forEach((m, i) =>
    P.part('floor ' + m, { solid: false }, (g) => {
      const x = (i - 3.5) * 16;
      P.paving(g, [[x - 7.6, 3], [x + 7.6, 3], [x + 7.6, 13], [x - 7.6, 13]], { mat: m, ink: { age: 0.35 }, lift: 0.04 }); // prettier-ignore
    }),
  );
}
