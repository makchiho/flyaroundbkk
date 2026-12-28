// What the worker of the near houses does with a message; for still pictures near.js does the same on the page.
//   { survey: key, D, S, east, north, old }   the numbers of a cell; its middle in country metres; old: within Bangkok's own frame
//   { build: key, q, detail, env, id, land } -> { id, g }   g: what build() makes, with the ball it fits in, or null where no house stands
//   { forget: key }
import { build, Survey } from './build.js';
import { dozenOf } from './names.js';
import { here } from './things.js';
import { kept } from '../pads.js';
import { ways } from '../../traffic/isles.js';
import { TOWN } from '../../shade/low.js';
const cells = new Map();
export function answer(m) {
  if (m.forget) return void cells.delete(m.forget);
  if (m.survey) {
    const { east, north } = m,
      town = (x, z) => m.old && Math.hypot(east + x - TOWN[0], north - z - TOWN[1]) < TOWN[2];
    // surveyed when the first square of it is asked for
    return void cells.set(m.survey, {
      ways: ways(east, north),
      make: () => new Survey(m.D, m.S, town, dozenOf(east, north, m.S), (x, z) => kept(east + x, north - z, 'house')),
    });
  }
  try {
    const c = cells.get(m.build);
    if (!c) return { id: m.id, g: null };
    c.survey ??= c.make();
    c.make = null;
    here.ways = c.ways;
    const g = build(c.survey, m.q, m.env, m.detail, m.land);
    if (!g) return { id: m.id, g };
    g.lo = [1e9, 1e9, 1e9];
    g.hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < g.p.length; i++) {
      const j = i % 3;
      if (g.p[i] < g.lo[j]) g.lo[j] = g.p[i];
      if (g.p[i] > g.hi[j]) g.hi[j] = g.p[i];
    }
    return { id: m.id, g };
  } catch (e) {
    return { id: m.id, g: null, err: String(e.stack || e) };
  }
}
