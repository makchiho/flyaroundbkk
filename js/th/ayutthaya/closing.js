// The end of a day at a stall: a cloth is drawn over what is left, from one end of the table to the other, the lamp stays on, and whoever sold there picks up
// a bag and goes home. In the morning the cloth comes off again. All of it follows the hour, so everybody sees the same.
import { country, guests } from '../andaman-life.js';
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
const { sin, cos, PI, min, max } = Math;
const DRAW = 0.006; // hours it takes to draw the cloth over: some twenty seconds
const smooth = (t) => t * t * (3 - 2 * t);
/** how far the cloth is over the goods at hour h, 0 to 1; open and shut are hours */
export const over = (h, open, shut) => smooth(max(0, min(1, h < (open + shut) / 2 ? 1 - (h - open) / DRAW : (h - shut) / DRAW)));
/** a cloth two metres and a quarter long over goods as high as a hand or two; 0 is the top of the table */
function cloth(g, l, d) {
  const n = g.close ? 26 : g.fine ? 12 : 4, m = g.close ? 14 : g.fine ? 8 : 4, r = dice(23), B = Array.from({ length: 9 }, () => [(r() - 0.5) * l * 0.9, (r() - 0.5) * d * 0.7, 0.16 + 0.14 * r(), 0.05 + 0.09 * r()]); // prettier-ignore
  const h = (x, z) => 0.2 + B.reduce((a, [p, q, w, t]) => a + t * Math.exp(-((x - p) ** 2 + (z - q) ** 2) / w / w), 0);
  g.solid(false).ink('cloth', COPY, { age: 0.35, p: 0.01 }).sheet((u, v) => {
    const x = (u - 0.5) * (l + 0.24), z = (0.5 - v) * (d + 0.24), a = max(0, (Math.abs(x) - l / 2 + 0.06) / 0.18), b = max(0, (Math.abs(z) - d / 2 + 0.06) / 0.18), e = min(1, max(a, b)); // prettier-ignore
    // over the edge it hangs in folds
    return [x - Math.sign(x) * a * 0.09, h(x, z) * (1 - e) - e * (0.2 + 0.03 * sin(x * 19 + z * 23)), z - Math.sign(z) * b * 0.07 + (b > 0 ? 0.018 * sin(x * 31) : 0)];
  }, n, m, { thick: 0 }); // prettier-ignore
}
/**
 * rows: [{ at: [x, y, z, turn] of the table's top, open, shut, colour, seller: what folk.put is told, stand: [x, y, z, turn], home: [[x, z], ...] the way home }]
 * sunk: f(i, how far) is told as well, for a parasol that is folded meanwhile
 * goods: [[copies, no, row], ...] for each row: what vanishes under the cloth; hung: the same, what is taken down first
 */
export function closing(P, name, rows, { l = 2.12, d = 1, goods, hung = [], sunk }) {
  const gone = (r) => [r[0], r[1] - 60, r[2], 0, 0.001];
  const set = P.copies(`${name} cloth`, { near: 28, close: 8, far: 110, cast: false }, (g) => cloth(g, l, d), rows.map(({ at, colour }) => [...at, 1, colour])); // prettier-ignore
  const was = rows.map(() => -1);
  P.tick((dt, eye, time, h) => {
    rows.forEach(({ at: [x, y, z, t], open, shut, colour }, i) => {
      const f = over(h, open, shut);
      if (f === was[i]) return;
      was[i] = f;
      sunk?.(i, f);
      const a = (t * PI) / 180, o = ((f - 1) * l) / 2, X = x + o * cos(a), Z = z - o * sin(a); // prettier-ignore
      set.set(i, f > 0.004 ? [X, y, Z, t, [f, 1, 1], colour] : gone([x, y, z]));
      for (const [c, no, row] of goods[i] ?? []) c.set(no, f < 1 ? row : gone(row));
      // bags and scales come down first
      const q = min(1, f * 2.5);
      for (const [c, no, row] of hung[i] ?? []) c.set(no, q < 1 ? [row[0], row[1] - 1.1 * q, row[2], ...row.slice(3)] : gone(row));
    });
  });
  P.here((P) => rows.forEach(({ open, shut, seller, stand, home, buyer }, i) => {
    const [x, , z] = stand;
    guests(P, [x, z], [open - 0.05, seller.sit ? shut : shut + 2 * DRAW], (folk, say) => say({ ...country(P, ...stand), ...seller }));
    // who sat all day gets up to pack
    if (seller.sit) guests(P, [x, z], [shut, shut + 2 * DRAW], (folk, say) => { const { goods, sit, ...who } = seller; say({ ...country(P, ...stand), ...who, act: undefined }); }); // prettier-ignore
    if (buyer) guests(P, [x, z], [open + 0.1, shut - 0.1], (folk, say) => say({ ...country(P, ...buyer.stand), ...buyer }));
    if (!home) return;
    // the same person, bag in hand, on the way home
    guests(P, [x, z], [shut + 2 * DRAW, shut + 0.05], (folk, say) => {
      const { goods, sit, ...who } = seller, way = home.map(([a, b]) => ((c) => [c.E, c.N])(country(P, a, 0, b, 0))); // prettier-ignore
      say({ ...country(P, ...stand), ...who, act: 'bag', role: 'walker', dress: seller.role, arrived: (q) => q.remove() }).walk(way, 1.15);
    });
  })); // prettier-ignore
}
