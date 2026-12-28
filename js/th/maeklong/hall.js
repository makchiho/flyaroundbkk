// The municipal market south of the rail: five long roofs side by side, rows of tiled counters, buyers in between.
import { dice } from '../kit/ruins.js';
import { shed } from '../kit/houses.js';
import { COLOUR } from '../market/goods.js';
import { bulb, crates, hanging, scales } from '../market/stalls.js';
import { BOARDS } from './stock.js';
const FRONT = 7,
  W = 13.6,
  X0 = -16.6,
  LENGTH = [40, 44, 48, 46, 38],
  EACH = 2.75,
  BAY = 0.75; // metres; BAY: so much wider is the gap between two counters where somebody sells // prettier-ignore
// what each of the long rows sells: numbers of boards
const by = (...n) => BOARDS.map((b, i) => (n.includes(b[0]) ? i : -1)).filter((i) => i >= 0);
const SELLS = [by('veg', 'herbs'), by('veg', 'herbs', 'dried'), by('sea', 'mackerel'), by('sea', 'mackerel'), by('fruit'), by('fruit'), by('dried', 'paste'), by('paste', 'dried'), by('sweets', 'dried'), by('flowers', 'sweets')]; // prettier-ignore
const COUNTERS = LENGTH.flatMap((l, k) =>
  [-1, 1].flatMap((e, j) => {
    const r = dice(k * 9 + j + 3),
      row = [];
    for (let i = 0, z = FRONT + 2.6, crossed = false; z < FRONT + l - 2.2; i++) {
      const seed = k * 40 + j * 20 + i,
        some = () => SELLS[k * 2 + j][Math.floor(r() * SELLS[k * 2 + j].length)];
      row.push({ k, x: X0 + k * W + e * 3.35, z, boards: [some(), some()], seed, manned: seed % 3 === 0 });
      z += EACH + (seed % 3 === 0 ? BAY : 0);
      if (!crossed && z > FRONT + l / 2) ((crossed = true), (z += 1.6)); // a way through
    }
    return row;
  }),
);
/** boards of goods in the hall: [number of the board, row for P.copies] */
export const HALL = COUNTERS.flatMap((c) => c.boards.map((b, i) => [b, [c.x + (i ? 0.62 : -0.62), 0.86, c.z, i ? 90 : -90]]));
const STRETCHES = 4;
function counter(g, c) {
  g.at(c.x, 0.05, c.z, 0, 1, (g) => {
    g.ink('tiles', [0xe8ece8, 0xbcd4dc, 0xd8e0c8][c.k % 3], { age: 0.5 }).box(0, 0, 0, 2.3, 0.8, EACH - 0.5);
    if (!g.close) c.boards.forEach((b, i) => g.ink('plain', tint(b)).box(i ? 0.6 : -0.6, 0.8, 0, 0.8, 0.08, 1.9));
    if (!g.fine) return;
    const r = dice(c.seed);
    g.at(0.0, 0.8, 1.02, 20, 0.85, (g) => scales(g, [0xd8641a, 0x2f7a5a, 0x3a6a9a][c.seed % 3]));
    if (c.seed % 3 === 1) g.at(-0.2, 0, EACH / 2, 90, 1, (g) => crates(g, 1 + Math.floor(r() * 3), c.seed));
    g.push().move(0, 3.1, 0).solid(false);
    g.ink('bamboo', 0x9a8a68).box(0, -0.72, 0, 0.03, 0.03, EACH, { under: true });
    for (const e of [-1, 1]) g.at(e * 0.62, 0.3, e * 0.5, 0, 1, (g) => bulb(g, 1.05, SELLS[2].includes(c.boards[0]) ? 0xc8281c : [0x2f7a4a, 0xc8281c, 0xe8e2d4][c.seed % 3])); // prettier-ignore
    if (c.seed % 4 === 1)
      g.at(0, -0.72, 0, 90, 1, (g) => hanging(g, EACH * 0.8, c.seed % 8 > 4 ? 'bags' : 'garlic', c.seed));
    g.pop();
  });
}
export function hall(P) {
  // the counters in stretches of a few metres, so that only those in view are drawn. Under the roof they throw no shadow one could see: only the row
  // at the open front does
  for (const [k, l] of LENGTH.entries())
    for (let n = 0; n < STRETCHES; n++) {
      const mine = COUNTERS.filter((c) => c.k === k && Math.min(STRETCHES - 1, Math.floor(((c.z - FRONT) / l) * STRETCHES)) === n);
      if (mine.length) P.part(`counters ${k} ${n}`, { near: 90, close: 0, cast: !n }, (g) => mine.forEach((c) => counter(g, c)));
    }
  P.part('hall', { near: 100, close: 0 }, function* (g) {
    P.paving(g, [[-24.5, 5.9], [46, 5.9], [45, 47], [31, 57], [-10, 57], [-24, 49]], { mat: 'concrete', ink: { age: 0.6 }, lift: 0.05 }); // prettier-ignore
    if (g.fine) g.at(X0 + 2 * W, 4.55, FRONT - 0.75, 180, 1, (g) => P.sign(g, ['ตลาดสดเทศบาลเมืองสมุทรสงคราม'], 9, 0.95, { back: 0x1f5a4a, ink: 0xf8f0d8, night: 0.4 })); // prettier-ignore
    for (const [k, l] of LENGTH.entries()) {
      const x = X0 + k * W;
      g.at(x, 0, FRONT + l / 2 - 0.4, 0, 1, (g) => shed(g, W - 0.5, l, { h: 4.3, posts: 6, age: 0.55 + 0.1 * (k % 3) }));
      yield;
      g.solid(false);
      for (let z = FRONT + 4; z < FRONT + l - 3; z += 8) g.ink('lamp', 0xf0f4ff).box(x, 4.02, z, 0.06, 0.05, 1.5, { under: true }); // prettier-ignore
      g.solid(true);
    }
  });
  LENGTH.forEach((l, k) => {
    const x = X0 + k * W;
    for (let z = FRONT + 6; z < FRONT + l; z += 13) P.lamp(x, 4, z, 0.3, 0xe8eeff, { spark: false, r: 9 });
    P.walk([[x, FRONT + 1.5], [x, FRONT + l - 2]], { width: 2, perMetre: 0.12 }); // prettier-ignore
    if (k) P.walk([[x - W / 2, FRONT + 1.5], [x - W / 2, FRONT + l * 0.9]], { width: 1.8, perMetre: 0.1 }); // prettier-ignore
  });
  for (const c of COUNTERS)
    if (c.manned) P.crowd(c.x + (c.seed % 2 ? 0.45 : -0.45), c.z + (EACH + BAY) / 2, 1, 0.1, { turn: c.seed % 2 ? 90 : -90 });
  LENGTH.forEach((l, k) => P.roof(X0 + k * W, FRONT + l / 2 - 0.4, 0, W - 0.5, l, 4.3));
  P.sound('market', 11, 2, 28, { r: 45 });
}
const TINT = { veg: 'kale', herbs: 'lime', fruit: 'orange', mackerel: 'mackerel', sea: 'bass', eggs: 'eggs', sweets: 'custard', food: 'fried', local: 'pomelo', dried: 'driedShrimp', paste: 'redPaste', flowers: 'marigold', snacks: 'packets' }; // prettier-ignore
/** the colour of a board of goods seen from afar */
export const tint = (b) => COLOUR(TINT[BOARDS[b][0]]);
