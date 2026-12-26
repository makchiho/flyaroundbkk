// Everything one rides in the open: the tuk-tuk, scooters and bicycles. The street's own models without the people on them, with the
// handlebar and all that turns with it, wheels, cranks and pedals as parts, and for the tuk-tuk a real windscreen and a dial.
import { K } from '../../traffic/kinds.js';
import { scoot, moto, tuk } from '../../traffic/bikes.js';
import { Parts, PART } from './parts.js';
import { roadster, bicycle, samlor } from './shapes.js';
import { dials, M } from './cars.js';
const N = 12;
// head: a point of the axis the handlebar turns about, and its direction (raked back). real: the spokes are modelled, not painted
const MAKE = {
  tuktuk: { f: tuk, head: [1.12, 0.6, 0], rake: 0.3 },
  scooter: { f: scoot, head: [0.48, 0.62, 0], rake: 0.33 },
  moped: { f: moto, head: [0.47, 0.72, 0], rake: 0.31 },
  motorbike: { f: roadster, head: [0.49, 0.8, 0], rake: 0.4 },
  bicycle: { f: bicycle, head: [0.4, 0.74, 0], rake: 0.22, real: true },
  samlor: { f: samlor, head: [0.86, 0.74, 0], rake: 0.2, real: true },
};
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
    b.sift((t, m) => m !== K.pane);
    const g = new Parts(200),
      w = 1.1,
      h = 0.724;
    g.ink([w, h, 0], K.glass).quad([0.955, 1.0, 0.49], [0.955, 1.0, -0.49], [0.88, 1.72, -0.64], [0.88, 1.72, 0.64], [[1, 0], [-1, 0], [-1, 1], [1, 1]], [1, 0.1, 0]); // prettier-ignore
    out.glass = g;
    const t = new Parts(800);
    t.ink([0.02, 0.02, 0.021], M.plastic).soft(0.965, 1.0, 0, 0.09, 0.15, 0.34, 0.03);
    t.ink([0.62, 0.55, 0.12], M.flowers).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [0.86, 1.6 - 0.08 * Math.cos(a), 0.04 * Math.sin(a)]; }), 0.011, 7); // prettier-ignore
    t.tube([[0.86, 1.52, 0], [0.862, 1.45, 0]], [0.013, 0.02], 7); // prettier-ignore
    out.dials = dials(t, 0.917, 1.005, 0, 0.35, 0.055, 0.075);
    out.inside = t;
    out.cab = [[0.955, 0.88, -1.4, -1.42], [0.7, 0.72, 0.9, 1.85]]; // prettier-ignore
    b.of(PART.wipe0, () => {
      b.ink([0.013, 0.013, 0.014], K.dark).tube([[0.975, 1.02, 0.16], [0.965, 1.06, -0.1], [0.96, 1.07, -0.34]], [0.008, 0.006, 0.004], 5); // prettier-ignore
    });
    out.wipers = [{ at: [0.975, 1.02, 0.16], axis: [0.995, 0.1, 0] }];
    out.roof = [1.08, -1.45, 0.74, 1.8];
  } else if (id === 'samlor') out.roof = [-0.1, -1.17, 0.5, 1.7];
  return out;
}
