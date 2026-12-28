// The empty stretches of a town's pavements: where nothing stands for a dozen metres the town or a neighbour has left something, a bench between
// two tubs, scooters in a row, the bins of the street, the grey cabinet of the telephone. Comes last and only fills. Pure sums, as rules.js.
import { from, LINK, BRIDGE, TRACK } from './lines.js';
import { PAINT, BLOOM } from './colours.js';
import { paved } from './plots.js';
const BARE = 5, // metres to each side in which nothing stands
  BINS = [0x2f8f5c, 0x2f8f5c, 0xf2c21c, 0x2f6ea8],
  // what, metres along, k: at the kerb, w: at the wall
  GROUPS = [
    [['bench', 0, 'w'], ['planter', -1.5, 'w'], ['planter', 1.5, 'w']],
    [['bench', 0, 'w'], ['bin', 1.4, 'w']],
    [['telBox', 0, 'w'], ['trash', 1.1, 'w']],
    [['telBox', 0, 'w']],
    [['planter', -1.7, 'k'], ['planter', 0, 'k'], ['planter', 1.7, 'k']],
    [['bin', -0.4, 'k'], ['bin', 0.4, 'k'], ['trash', 1.2, 'k']],
  ], // prettier-ignore
  RIDES = 0.36; // the share of scooters where somebody lives
export function walks(C, l) {
  const walk = paved(C, l);
  if (!C.town || !walk || l.c > 5.6 || l.f & (LINK | BRIDGE | TRACK)) return;
  const { ground: g, put } = C;
  for (const side of [1, -1])
    for (let s = BARE + 3; s < l.len - BARE - 3; s += 2) {
      if (!l.clear(s, l.half + 6) || (side < 0 && l.gapAt(s))) continue;
      if (![-BARE, -2.5, 0, 2.5, BARE].every((u) => g.alone(...l.at(s + u, side * (l.half + walk * 0.5)), 1.4))) continue;
      const [x, y, a] = l.beside(s, side, l.half + 0.55),
        D = C.dice(x, y, 4, 101),
        home = g.home(x, y, a, 12);
      if (home && D.is(RIDES)) {
        // side by side with the back wheel to the kerb
        const n = 2 + Math.floor(D() * 3);
        for (let i = 0; i < n; i++) {
          const [mx, my, b] = l.beside(s + (i - n / 2) * 0.78, side, l.half + 1.1);
          if (g.claim(mx, my, 0.5, 0.35)) put(D.is(0.25) ? 'scooterBasket' : 'scooter', mx, my, b + Math.PI / 2 + D.in(-0.14, 0.14), { col: D.pick(PAINT) }); // prettier-ignore
        }
      } else
        for (const [kind, u, where] of D.pick(GROUPS)) {
          const [px, py, b] = l.beside(s + u, side, l.half + (where === 'k' ? 0.6 : walk - 0.42));
          if (g.look(px, py) || !g.claim(px, py, 0.4, 0.6)) continue;
          if (kind === 'planter') put(kind, px, py, D() * 6, { col: D.pick(BLOOM), size: D.in(0.75, 0.95) });
          else put(kind, px, py, b, kind === 'bin' ? { col: D.pick(BINS) } : {});
        }
      s += D.in(8, 20);
    }
}
