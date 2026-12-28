// The empty plots of a town: a gap between two houses is somebody's land, and he shows it. A wall of bare blocks, old roofing iron, or posts and
// wire along the back of the pavement, with a way in left open, and now and then a board that says it is for sale. Pure sums, as rules.js.
import { from, LINK, BRIDGE, TRACK } from './lines.js';
import { PAVE } from './catalog.js';
const L = 3, // metres of one piece
  WALLS = [0xb9b2a4, 0xb9b2a4, 0xb9b2a4, 0xe6dcc0, 0xcfd8d2, 0xdcb9a0], // bare, bare, bare, washed cream, green, pink
  LOTS = [13, 13, 14]; // of the boards in prints.js: land for sale, to let
/** Metres of pavement that js/mod/citystreets.js draws beside a line, 0: none */
export const paved = (C, l) => (C.old || l.f & 460 || !(C.town || l.c < 3.5) ? 0 : PAVE[Math.round(l.c)] || 0);
export function plots(C, l) {
  const walk = paved(C, l);
  if (!C.town || !walk || l.c < 2.5 || l.c > 5.6 || l.f & (LINK | BRIDGE | TRACK)) return;
  const { ground: g, put } = C,
    off = l.half + walk + 0.35,
    // nothing built for a good way back, and no meadow, orchard or water either: that is no plot
    empty = (s, side) => {
      if (!l.clear(s, 9) || (side < 0 && l.gapAt(s))) return false;
      for (const d of [0, 3, 6, 9]) {
        const [x, y] = l.at(s, side * (off + d));
        if (g.look(x, y) || g.wet(x, y) || g.wood(x, y) || g.shut?.(x, y)) return false;
      }
      return true;
    };
  for (const side of [1, -1])
    for (let s = 2; s < l.len - 2; s += L) {
      if (!empty(s, side)) continue;
      let n = 1;
      while (s + n * L < l.len - 2 && empty(s + n * L, side)) n++;
      const a = s;
      s += n * L;
      const [mx, my] = l.at(a + (n * L) / 2, side * off),
        D = C.dice(mx, my, 6, 97),
        q = D();
      // a field or a park, not a plot; the grounds of a temple have a wall of their own
      if (n < 3 || n > 23 || q > 0.8 || C.temples.some(([x, y]) => Math.hypot(x - mx, y - my) < 90)) continue;
      const kind = q < 0.36 ? 'wallBlock' : q < 0.56 ? 'wallIron' : 'fencePost',
        col = D.pick(WALLS),
        gate = Math.floor(D() * n),
        board = D.is(0.4) ? (gate + 1 + Math.floor(D() * (n - 1))) % n : -1;
      for (let i = 0; i < n; i++) {
        if (i === gate) continue;
        const [x, y, t, long] = l.piece(a + (i - 0.5) * L, a + (i + 0.5) * L, side, off);
        // what stands there already stays
        if (![-1.4, -0.7, 0, 0.7, 1.4].every((u) => (([px, py]) => !(g.look(px, py) & 3) && !g.trunk(px, py) && g.alone(px, py, 0.2))(from(x, y, t, u, 0)))) continue; // prettier-ignore
        for (const u of [-1, 0, 1]) g.take(...from(x, y, t, u, 0), 0.3);
        put(kind, x, y, t, { size: [long / (kind === 'fencePost' ? 2.4 : L), 1, 1], col });
        if (i === board) put('lotBoard', ...from(x, y, t, 0, -0.16), t, { v: D.pick(LOTS) });
        else if (kind !== 'wallIron' && D.is(0.14)) put('creeper', x, y, t, { size: [D.in(0.9, 1.2), D.in(0.9, 1.3), 1] });
      }
    }
}
