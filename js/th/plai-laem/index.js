// Wat Plai Laem on Samui: a lake with a painted hall, Guanyin and the laughing Buddha standing in it, each at the end of a bridge.
// Relied on: the open map for lake, bridges, hall and the places of the images; eighteen arms, the dragon under her foot and the colour white as described by travellers' guides.
// Heights are worked out from the width of their bases there: about 15 m each with the seat.
import { groups } from '../groups.js';
import { hall, offerings, sala } from '../kit/halls.js';
import { bench, lampPost, pot } from '../kit/parts.js';
import { templeFlag } from '../samui/flag.js';
import { stall } from '../kit/houses.js';
import { afloat, lotusPatch } from '../sukhothai-mahathat/forms.js';
import { dice } from '../kit/ruins.js';
import { budai, dragon, guanyin, lotusSeat } from './figures.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, atan2, round } = Math;
const LAKE = [[-12, -84], [-6, -86], [69, -79], [70, -73], [67, -65], [-9, 80.5], [-16, 84], [-25, 81], [-97, 53.5], [-98, 46], [-95, 37], [-62, -21], [-46, -37], [-17, -73]]; // prettier-ignore
const WATER = -1.1, DECK = 0.35; // prettier-ignore
const G = [-51.5, 29.5, -117], B = [22.5, -46, -124], H = [-18, -18, -117]; // x, z and the way they look // prettier-ignore
const ahead = ([x, z, t], d, s = 0) => { const a = (t * PI) / 180; return [x + sin(a) * d + cos(a) * s, z + cos(a) * d - sin(a) * s]; }; // prettier-ignore
const WAYS = [[[-86, 12], [-58.86, 25.68]], [[-66, -40.5], [-32.4, -25.3]], [[-26, -73], [16.4, -50.2]]]; // the bridges: they reach onto the isles, also with the corners of the deck // prettier-ignore
const ring = (r, n) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);

const BANK = [[-99, 34], [-84, 8], [-67, -24], [-50, -40.5], [-24, -73.5]]; // the way along the water // prettier-ignore

export function build(P) {
  P.flood(0xfff0dc, 1, 17);
  P.part('lake', { near: 400, close: 0 }, (g) => P.basin(g, LAKE, WATER, { rim: 0.4, high: 1.16, deep: 2.6, mat: 'concrete', ink: { age: 0.6 }, colour: 0x1f4038, calm: 0.5 })); // prettier-ignore
  // round isles of masonry on which the images sit
  const isle = (g, r) => {
    const n = g.sides(40, 16);
    g.ink('wash', undefined, { age: 0.35, glow: 0.6 }).round([[r - 0.5, WATER - 2], [r - 0.5, DECK - 0.5], [r, DECK - 0.35], [r, DECK]], n); // prettier-ignore
    g.ink('tiles', 0xc8543a, { age: 0.2 }).flat(ring(r, n), DECK);
  };
  P.part('Guanyin', { near: 420, close: 40 }, function* (g) {
    g.push().move(G[0], 0, G[1]).turn(G[2]);
    isle(g, 8.6);
    g.ink('wash', undefined, { age: 0.2, glow: 1 }).round([[5.2, DECK], [5.2, 1.2], [4.8, 1.3], [4.6, 2.2], [4.9, 2.4], [4.9, 2.6], [0, 2.6]], g.sides(40, 14)); // prettier-ignore
    if (g.fine) g.ink('petal', 0xe8b83c, { glow: 1 }).round([[4.86, 1.31], [4.78, 1.75], [4.65, 2.19]], g.sides(40, 14));
    g.at(0, DECK, 0, 0, 1, (g) => dragon(g, 5.6));
    yield;
    g.at(0, 2.6, 0, 0, 1, (g) => lotusSeat(g, 4.4, 1.9));
    yield;
    g.move(0, 4.4, -0.3);
    guanyin(g);
    g.pop();
  });
  P.part('laughing Buddha', { near: 420, close: 40 }, function* (g) {
    g.push().move(B[0], 0, B[1]).turn(B[2]);
    isle(g, 8);
    g.ink('wash', undefined, { age: 0.2, glow: 1 }).round([[5.8, DECK], [5.8, 0.9], [5.4, 1.0], [5.2, 1.7], [5.5, 1.9], [0, 1.9]], g.sides(40, 14)); // prettier-ignore
    g.at(0, 1.9, 0, 0, 1, (g) => lotusSeat(g, 5.2, 1.6));
    yield;
    g.move(0, 3.4, 0);
    budai(g);
    g.pop();
  });
  // the hall on its island: roofs of red, green and gold, a wall all round
  P.part('isle of the hall', { near: 300, close: 0 }, (g) => {
    g.push().move(H[0], 0, H[1]).turn(H[2]);
    g.ink('wash', undefined, { age: 0.4 }).box(0, WATER - 2, 0, 19, DECK - WATER + 2, 36, { no: 'Y' });
    g.ink('marble', 0xdcd4c4, { age: 0.3 }).flat([[-9.5, -18], [9.5, -18], [9.5, 18], [-9.5, 18]], DECK);
    g.pop();
  });
  P.part('hall', { near: 300, close: 26 }, function* (g) {
    g.push().move(H[0], DECK, H[1]).turn(H[2]);
    hall(g, { style: 'central', w: 13, l: 27, floor: 1.3, wall: 5.6, bays: 7, porch: [1, 1], colonnade: true, walk: 2, aisles: 2, front: 3, back: 1, steps: 4, altar: true, roof: { laps: 3, front: 2, back: 2, field: 0xa8341f, border: 'green' } }); // prettier-ignore
    yield;
    g.pop();
  });
  groups(P, 'pavilions', { near: 200, close: 18, within: 12 }, (g) => {
    for (const [x, z, t] of [[-8.5, -49, 28], [-56, -3.5, -118]]) g.at(x, 0, z, t, 1, (g) => { g.ink('wash', undefined, { age: 0.4 }).box(0, WATER - 2, 0, 7.4, 3.4, 9.6, { no: 'Y' }).ink('tiles', 0xc8543a, { age: 0.3 }).flat([[-3.7, -4.8], [3.7, -4.8], [3.7, 4.8], [-3.7, 4.8]], WATER + 1.4); g.at(0, WATER + 1.4, 0, 0, 1, (g) => sala(g, { w: 5.4, l: 7, roof: { field: 0xa8341f, border: 'green' } })); }); // prettier-ignore
  });
  // bridges with a balustrade of white and red, a lamp at every fourth post
  const lamps = [];
  const bridges = (g) =>
    WAYS.forEach(([a, b]) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 2.2); // prettier-ignore
      g.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI, 1, (g) => {
        g.ink('wash', undefined, { age: 0.4 }).box(0, DECK - 0.45, 0, 3.9, 0.45, l, { under: true, no: 'Y' });
        g.ink('slabs', 0xd0b89c, { age: 0.3 }).flat([[-1.95, -l / 2], [1.95, -l / 2], [1.95, l / 2], [-1.95, l / 2]], DECK + 0.015); // over the floor of the isle it lies on
        for (let i = 1; i < n; i += 3) g.ink('concrete', undefined, { age: 0.6 }).both((g) => g.box(1.4, WATER - 2.2, (i / n - 0.5) * l, 0.4, DECK - WATER + 1.8, 0.4, { no: 'yY' })); // prettier-ignore
        g.both((g) => {
          g.ink('wash', undefined, { age: 0.3 }).box(1.8, DECK, 0, 0.16, 0.16, l).box(1.8, DECK + 0.8, 0, 0.2, 0.12, l, { under: true });
          if (!g.fine) return g.ink('paint', 0xb8402a).box(1.8, DECK + 0.16, 0, 0.05, 0.64, l, { no: 'yY' });
          for (let i = 0; i <= n; i++) g.ink('wash', undefined, { age: 0.3 }).box(1.8, DECK, (i / n - 0.5) * l, 0.26, 1.02, 0.26).ink('gold').at(1.8, DECK + 1.02, (i / n - 0.5) * l, 0, 1, (g) => g.round([[0.09, 0], [0.13, 0.09], [0, 0.28]], 8)); // prettier-ignore
          for (let i = 0; i < n * 5; i++) g.ink('paint', 0xb8402a, { age: 0.2 }).box(1.8, DECK + 0.16, ((i + 0.5) / (n * 5) - 0.5) * l, 0.07, 0.64, 0.07, { no: 'yY' }); // prettier-ignore
        });
      });
    });
  P.part('bridges', { near: 220, close: 0 }, bridges);
  for (const [a, b] of WAYS) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 9), q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let i = 0; i <= n; i++) { const s = i % 2 ? 2.05 : -2.05; lamps.push([a[0] + ((b[0] - a[0]) * i) / n + q[0] * s, DECK, a[1] + ((b[1] - a[1]) * i) / n + q[1] * s]); } } // prettier-ignore
  for (const [x, z] of [[-97, 21], [-79, -10], [-71, -26], [-50, -47], [-37, -64]]) lamps.push([x, 0, z]);
  P.copies('lamp post', { near: 60, far: 340 }, (g) => lampPost(g, 3.2, { style: 'lantern', colour: 0x8a2a1c }), lamps);
  for (const [x, y, z] of lamps) P.lamp(x, y + 3.2, z, 0.5, 0xffd9a0);
  // the way along the bank, tables with incense, food for the fish
  P.part('bank', { near: 200, close: 0, solid: false }, (g) => {
    P.path(g, BANK, 5, { mat: 'slabs', colour: 0xc8b8a0, ink: { age: 0.4 }, lift: 0.05, step: 6 }); // prettier-ignore
  });
  groups(P, 'tables', { near: 90, close: 14, within: 12 }, (g) => {
    for (const p of [G, B]) { const [x, z] = ahead(p, 6.9); g.at(x, DECK, z, p[2], 1, (g) => { g.ink('paint', 0xa82a1e, { age: 0.2 }).box(0, 0, 0, 2.6, 0.85, 0.7).ink('gold').box(0, 0.85, 0, 2.8, 0.06, 0.85, { under: true }); g.at(0, 0.91, 0, 0, 1, (g) => offerings(g, 2.4)); }); for (const s of [-3.2, 3.2]) { const [a, b] = ahead(p, 6.6, s); g.at(a, DECK, b, 0, 1.2, (g) => pot(g, 0.7)); } } // prettier-ignore
    [[-91, 6], [-81, -13], [-45, -57]].forEach(([x, z], i) => g.at(x, 0.05, z, 62, 1, (g) => stall(g, 2.4, { goods: ['flowers', 'food', 'fruit'][i], cover: 'parasol', colour: [0xd8402c, 0xf0b428, 0x2a7ab0][i], seed: i + 4 }))); // prettier-ignore
    for (const [x, z] of [[-99, 26], [-73, -29], [-34, -70]]) g.at(x, 0.05, z, 62, 1, (g) => bench(g, 2));
  });
  // lotus along the banks
  const pads = [], r = dice(21); // prettier-ignore
  for (const [x, z, n] of [[-84, 44, 7], [-70, 6, 5], [-36, -44, 5], [-20, 68, 8], [38, -20, 7], [4, -76, 6], [54, -66, 6], [-2, 40, 5]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, q = 4.6 * r(); pads.push([x + cos(a) * q, WATER + 0.02, z + sin(a) * q, r() * 360, 0.8 + 0.5 * r()]); } // prettier-ignore
  P.copies('lotus', { near: 30, far: 220, solid: false }, (g) => lotusPatch(g, 4, undefined, true), afloat(pads, LAKE));
  P.copies('flag', { near: 70, far: 320, solid: false }, (g) => templeFlag(g), [[-94, 31], [-88.6, 21.5], [-75.6, -1], [-69, -12], [-41, -46], [-31, -58]].map(([x, z], i) => [x, 0, z, 60 + i * 9, 1])); // prettier-ignore
  for (const [k, x, z, h] of [['coconut', 40, 10, 13], ['coconut', 46, 2, 11], ['coconut', 22, 46, 14], ['coconut', 14, 58, 12], ['rain', -40, 78, 13], ['coconut', -66, 72, 12], ['coconut', -84, 64, 13], ['frangipani', -70, -46, 5], ['frangipani', -48, -72, 5], ['frangipani', -106, 28, 5], ['fig', 76, -56, 12], ['coconut', 60, -36, 13], ['coconut', 6, 72, 13], ['flame', -106, 40, 8], ['rain', -34, 84, 12], ['mango', -46, 90, 8], ['coconut', -28, 90, 12], ['mango', 20, 84, 8], ['rain', 30, 80, 12], ['coconut', 14, 90, 13]]) P.tree(k, x, z, h, { turn: x * 7 }); // prettier-ignore
  for (const p of [G, B]) P.crowd(...ahead(p, 7.9), 3, 1, { y: DECK, turn: p[2] + 180 });
  P.crowd(-84, 5, 4, 2), P.crowd(-70, -22, 4, 2), P.crowd(-35, -60, 3, 2);
  for (const [a, b] of WAYS) P.walk([[a[0], DECK, a[1]], [b[0], DECK, b[1]]], { width: 2.4, perMetre: 0.16 });
  P.walk(BANK, { width: 4, perMetre: 0.08 });
  P.sound('canal', -50, WATER, 0, { r: 60, gain: 0.5 }), P.sound('birds', 30, 8, 20, { r: 60 });
  P.smoke([G, B].map((p) => { const [x, z] = ahead(p, 6.9); return [x, DECK + 1.05, z, 0.9, 2]; })); // prettier-ignore
  const spot = (id, name, local, p, d, about) => { const [x, z] = ahead(p, d); P.point({ id, name, local, x, y: DECK, z, r: 6, kind: 'view', about }); }; // prettier-ignore
  spot('guanyin', 'Guanyin', 'เจ้าแม่กวนอิมพันมือ', G, 7.8, 'The one who hears the cries of the world, with eighteen arms to help. Her foot rests on a dragon.');
  spot('laughing', 'The laughing Buddha', 'พระสังกัจจายน์', B, 7.2, 'A monk with a round belly and a sack, whom the Chinese love as a bringer of good cheer.');
  spot('hall', 'The hall in the lake', 'พระอุโบสถกลางน้ำ', H, 17, 'Its walls are painted with the lives of the Buddha, and there is water on every side.');
}
