// Builds the near houses away from the page. Messages:
//   { survey: key, D, S, east, north, old }   the numbers of a cell; its middle in country metres; old: within Bangkok's own frame
//   { build: key, q, detail, env, id }     -> { id, g }   g: what build() makes, with the ball it fits in, or null where no house stands
//   { forget: key }
import { build, Survey } from './build.js';
import { TOWN } from '../../shade/low.js';
const cells = new Map();
self.onmessage = ({ data: m }) => {
  if (m.forget) return cells.delete(m.forget);
  if (m.survey) {
    const { east, north } = m,
      town = (x, z) => m.old && Math.hypot(east + x - TOWN[0], north - z - TOWN[1]) < TOWN[2];
    // surveyed when the first square of it is asked for
    return cells.set(m.survey, { make: () => new Survey(m.D, m.S, town) });
  }
  try {
    const c = cells.get(m.build);
    if (!c) return self.postMessage({ id: m.id, g: null });
    c.survey ??= c.make();
    c.make = null;
    const g = build(c.survey, m.q, m.env, m.detail);
    if (!g) return self.postMessage({ id: m.id, g });
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < g.p.length; i += 3)
      for (let j = 0; j < 3; j++) {
        lo[j] = Math.min(lo[j], g.p[i + j]);
        hi[j] = Math.max(hi[j], g.p[i + j]);
      }
    g.lo = lo;
    g.hi = hi;
    self.postMessage(
      { id: m.id, g },
      [g.p, g.q, g.u, g.c, g.d, g.i, g.solids].map((a) => a.buffer),
    );
  } catch (e) {
    self.postMessage({ id: m.id, g: null, err: String(e.stack || e) });
  }
};
