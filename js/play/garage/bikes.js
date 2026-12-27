// Everything one rides in the open: the tuk-tuk, scooters and bicycles. The street's own models without the people on them, with the
// handlebar and all that turns with it, wheels, cranks and pedals as parts, and for the tuk-tuk a real windscreen and a dial.
import { K } from '../../traffic/kinds.js';
import { scoot, moto, tuk } from '../../traffic/bikes.js';
import { frog, skin as nose } from '../../traffic/frog.js';
import { Parts, PART } from './parts.js';
import { roadster, bicycle, samlor } from './shapes.js';
import { dials, garland, M } from './cars.js';
const N = 12;
// head: a point of the axis the handlebar turns about, and its direction (raked back). real: the spokes are modelled, not painted
const MAKE = {
  tuktuk: { f: tuk, head: [1.12, 0.6, 0], rake: 0.3 },
  frog: { f: frog, head: [0.98, 0.42, 0], rake: 0.34 },
  scooter: { f: scoot, head: [0.48, 0.62, 0], rake: 0.33 },
  moped: { f: moto, head: [0.47, 0.72, 0], rake: 0.31 },
  motorbike: { f: roadster, head: [0.49, 0.8, 0], rake: 0.4 },
  bicycle: { f: bicycle, head: [0.4, 0.74, 0], rake: 0.22, real: true },
  samlor: { f: samlor, head: [0.86, 0.74, 0], rake: 0.2, real: true },
};
// A cushion sewn into rolls that run from back to front, with a cream welt round its edge. The profile goes over it from the lower back
// to the lower front: [x, y, how far a roll stands out there]
const RED = [0.3, 0.014, 0.016],
  CREAM = [0.62, 0.56, 0.42];
function rolls(b, prof, w, n) {
  const across = [];
  for (let k = 0; k < n; k++) for (const q of [0, 0.07, 0.2, 0.5, 0.8, 0.93]) across.push((k + q) / n);
  across.push(1);
  const mx = prof.reduce((a, q) => a + q[0], 0) / prof.length,
    my = prof.reduce((a, q) => a + q[1], 0) / prof.length;
  const at = (i, v, more = 0) => {
    const [x, y, out] = prof[i],
      [ax, ay] = prof[Math.max(0, i - 1)],
      [bx, by] = prof[Math.min(prof.length - 1, i + 1)],
      l = Math.hypot(bx - ax, by - ay) || 1,
      nx = -(by - ay) / l,
      ny = (bx - ax) / l,
      // the ends are rounded off, each roll swells between its seams
      e = Math.min(v, 1 - v) * w,
      end = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - e / 0.035) ** 2)),
      swell = out * (Math.abs(Math.sin(Math.PI * v * n)) ** 0.6 - 0.35) + more,
      px = x + nx * swell,
      py = y + ny * swell,
      k = 0.72 + 0.28 * end;
    return [mx + (px - mx) * k, my + (py - my) * k, (v - 0.5) * w];
  };
  b.ink(RED, K.vinyl).sheet(prof.map((_, i) => across.map((v) => at(i, v))), { out: [mx, my, 0] }); // prettier-ignore
  for (const v of [0, 1]) {
    // the sides, and the welt over their edge
    const ring = [...prof.map((_, i) => at(i, v)), at(0, v)];
    b.ink(RED, K.vinyl).sheet([ring, ring.map((q) => [mx, my, q[2]])], { out: [mx, my, 0] });
    b.ink(CREAM, K.vinyl).tube(prof.map((_, i) => at(i, v ? 1 - 0.014 / w : 0.014 / w, 0.004)), 0.0065, 6); // prettier-ignore
  }
}
export function openAir(id, spec) {
  const { f, head, rake, real } = MAKE[id],
    b = new Parts(24000);
  f(b, 2);
  // nobody on board, nothing of what only some of them carry
  b.sift((t) => Math.floor(b.v[t[0] * N + 9] / 32 + 0.001) === 0);
  // the wheels: whatever turns about each hub
  spec.wheels.forEach((w, i) =>
    b.assign(PART.w0 + i, (t, m) => {
      if (b.g[t[0]] || !(m === K.tyre || m === K.rim || (real && m === K.chrome))) return false;
      return t.every((v) => {
        const p = b.pos(v);
        return Math.hypot(p[0] - w.x, p[1] - w.r) < w.r * 1.06 && Math.abs(p[2] - w.z) < 0.13;
      });
    }),
  );
  const out = { body: b, fork: { at: head, axis: [-Math.sin(rake), Math.cos(rake), 0], wheel: true }, real, crank: spec.cranks };
  if (id === 'tuktuk') {
    // glass in the frame of the windscreen; below it a small panel with its two dials
    // and benches of its own instead of the plain blocks that do for the street
    b.sift((t, m) => m !== K.pane && !(m === K.vinyl && b.pos(t[0])[1] < 1.5));
    rolls(b, [[-1.02, 0.78, 0], [-1.03, 0.83, 0.004], [-1.0, 0.905, 0.01], [-0.9, 0.925, 0.014], [-0.75, 0.93, 0.014], [-0.6, 0.925, 0.014], [-0.535, 0.9, 0.012], [-0.51, 0.85, 0.006], [-0.515, 0.79, 0]], 1.12, 11); // prettier-ignore
    rolls(b, [[-1.19, 0.92, 0], [-1.2, 1.1, 0], [-1.25, 1.36, 0], [-1.235, 1.425, 0.004], [-1.19, 1.44, 0.008], [-1.145, 1.42, 0.012], [-1.12, 1.36, 0.014], [-1.075, 1.15, 0.014], [-1.04, 0.98, 0.012], [-1.045, 0.93, 0.004]], 1.1, 11); // prettier-ignore
    rolls(b, [[0.155, 0.66, 0], [0.15, 0.71, 0.004], [0.175, 0.765, 0.008], [0.25, 0.785, 0.012], [0.37, 0.788, 0.012], [0.48, 0.782, 0.012], [0.55, 0.755, 0.008], [0.565, 0.71, 0.004], [0.555, 0.66, 0]], 0.8, 8); // prettier-ignore
    garland(b, [0.845, 1.725, -0.3], 1, K.rough, K.vinyl);
    const g = new Parts(200),
      w = 1.1,
      h = 0.724;
    g.ink([w, h, 0], K.glass).quad([0.955, 1.0, 0.49], [0.955, 1.0, -0.49], [0.88, 1.72, -0.64], [0.88, 1.72, 0.64], [[1, 0], [-1, 0], [-1, 1], [1, 1]], [1, 0.1, 0]); // prettier-ignore
    out.glass = g;
    const t = new Parts(800);
    t.ink([0.02, 0.02, 0.021], M.plastic).soft(0.965, 1.0, 0, 0.09, 0.15, 0.34, 0.03);
    out.dials = dials(t, 0.917, 1.005, 0, 0.35, 0.055, 0.075);
    out.inside = t;
    out.cab = [[0.955, 0.88, -1.4, -1.42], [0.7, 0.72, 0.9, 1.85]]; // prettier-ignore
    b.of(PART.wipe0, () => {
      b.ink([0.013, 0.013, 0.014], K.dark).tube([[0.975, 1.02, 0.16], [0.965, 1.06, -0.1], [0.96, 1.07, -0.34]], [0.008, 0.006, 0.004], 5); // prettier-ignore
    });
    out.wipers = [{ at: [0.975, 1.02, 0.16], axis: [0.995, 0.1, 0] }];
    out.roof = [1.08, -1.45, 0.74, 1.8];
  } else if (id === 'frog') {
    garland(b, [0.9, 1.47, -0.27], 0.8, K.rough, K.vinyl);
    // clear glass in place of the dark panes of the street
    b.sift((t, m) => m !== K.pane);
    const g = new Parts(200),
      n = 6,
      at = (i, y) => nose(-64 + (128 * i) / n, y, -0.004);
    g.ink([1.2, 0.45, 0], K.glass);
    for (let i = 0; i < n; i++) g.quad(at(i, 1.045), at(i + 1, 1.045), at(i + 1, 1.49), at(i, 1.49), [[-1 + (2 * i) / n, 0], [-1 + (2 * i + 2) / n, 0], [-1 + (2 * i + 2) / n, 1], [-1 + (2 * i) / n, 1]], [1, 0.3, (i - 2.5) / 3]); // prettier-ignore
    out.glass = g;
    out.roof = [1.12, -1.5, 0.7, 1.6];
  } else if (id === 'samlor') out.roof = [-0.1, -1.17, 0.5, 1.7];
  return out;
}
