// The Sunday market of Phuket in Thalang Road: stalls along both sides before the old shop houses, a way between them, a lion that dances where
// Soi Romanee comes in. The line of the street is from the open map, the hours from js/traffic/closed.js; who sits where is made up.
import { houses } from '../phuket-old-town/index.js';
import { market } from '../walking-street/index.js';
import { drum, lion } from './lion.js';
export { place } from './place.js';
const LINE = [[-190, 13.8], [-180.7, 14.1], [-7, 24.6], [61.3, 29.5], [164, 36.8]]; // prettier-ignore
const SHOW = [-7, 24.4]; // where the lane comes in
export function build(P) {
  const { put } = market(P, {
    line: LINE,
    half: 3.1,
    edge: 2.45,
    hours: [16, 22],
    cross: [],
    // before every fifth house stand scooters, nose to the kerb (before() in phuket-old-town/index.js)
    keep: houses().filter((h) => (h.row === 'north' || h.row === 'south') && h.seed % 5 === 0).map((h) => [h.x, h.row === 'north' ? -1 : 1, 1]), // prettier-ignore
    seed: 11,
    sorts: ['food', 'trousers', 'sweets', 'bags', 'fruit', 'snacks', 'textiles', 'food', 'gifts', 'paintings', 'sweets', 'flowers', 'snacks', 'ceramics', 'fruit', 'umbrellas'], // prettier-ignore
    rests: [[SHOW[0], 'show']],
  });
  // a gate of cloth at either end
  P.part('gates', { near: 120, close: 14 }, (g) => {
    for (const [x, s] of [
      [-183.5, 90],
      [158, -90],
    ]) {
      // prettier-ignore
      const [X, y, Z, a] = put(x, 0);
      g.at(X, y, Z, a + s, 1, (g) => {
        g.ink('lacquer', 0xb8241c).both((g) => g.box(2.95, 0, 0, 0.22, 4.3, 0.22));
        for (const k of [0, 180]) g.at(0, 3.45, 0, k, 1, (g) => P.sign(g.move(0, 0, 0.1), ['หลาดใหญ่ ภูเก็ต', 'PHUKET SUNDAY MARKET'], 5.6, 1.05, { back: 0xb8241c, ink: 0xf8e4a8, night: 0.5, thick: 0.08 })); // prettier-ignore
      });
    }
  });
  // ---- the lion ----
  let hour = 0;
  P.tick((dt, eye, time, h) => (hour = h));
  const y = P.ground(...SHOW) + 0.06;
  lion(P, SHOW[0], y, SHOW[1], [3.4, 0.7], () => hour > 16.8 && hour < 21.2);
  P.part('drum', { near: 40, close: 8 }, (g) => g.at(...put(-0.6, 1.5), 1, drum));
  const [dx, , dz, a] = put(0.2, 1.7);
  const during = { hours: [16.8, 21.2] };
  P.crowd(dx, dz, 1, 0.05, { turn: a - 90, ...during });
  // a ring round it, open where it dances, many with a phone held up
  const ring = [[-13.4, 0.6, 90], [-13.2, -1, 80], [1.6, -1.2, -90], [-10.6, 2.9, 160], [-4.6, 3, 190], [-8, 3.1, 180], [-11.6, -2.9, 20], [-3, -2.9, -20], [-7.4, -3.6, 0], [-5.4, -4.4, -5]]; // prettier-ignore
  for (const [x, off, t] of ring) { const [X, , Z, b] = put(x, off); P.crowd(X, Z, 3, 0.8, { turn: b + t, snap: { share: 0.4, hours: [16.8, 21.2] }, ...during }); } // prettier-ignore
  P.lamp(SHOW[0] - 3, y + 4, SHOW[1], 0.9, 0xffd0a0, { spark: false });
  P.lamp(SHOW[0] + 3, y + 4, SHOW[1], 0.9, 0xffd0a0, { spark: false });
  P.sound('drum', dx, y + 1, dz, { r: 45, gain: 0.7, every: 6 });
  P.point({ id: 'thalang-market', name: 'The lion of Thalang Road', local: 'เชิดสิงโต', x: SHOW[0], z: SHOW[1], r: 9, kind: 'view', about: 'The families from Fujian brought the lion with them. Two people are in it: the one in front works the head, its eyes and its mouth, the one behind follows bent double and lifts the first when the lion rears.' }); // prettier-ignore
}
