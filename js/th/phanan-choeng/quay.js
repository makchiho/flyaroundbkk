// The roofed quay along the Pa Sak, where the ferries land, and the fish under it that everybody feeds.
import { bench } from '../kit/parts.js';
const { hypot, atan2, PI, sin, cos, ceil, floor } = Math;
const LINE = [[-92, 38.6], [-54, 47], [4, 50.4], [37, 51.7], [81, 53.4], [128, 53.2]], WIDE = 3.7; // prettier-ignore
export const WATER = -2.04; // the river, over the zero of the place
const FEED = [22, 61.4]; // the middle of the crowd of fish
// height of the boards: level with the court in the middle, down with the bank towards both ends, a hand's breadth from bay to bay
const DECK = [[-92, -0.6], [-54, -1], [-18, 0.05], [44, 0.05], [84, -0.65], [128, -1.6]], deck = (x) => { // prettier-ignore
  const i = Math.max(1, DECK.findIndex(([q]) => q >= x)), [[a, p], [b, q]] = [DECK[i - 1], DECK[i]]; // prettier-ignore
  return p + (q - p) * Math.min(1, Math.max(0, (x - a) / (b - a)));
};
const at = (s) => {
  for (let i = 1; ; i++) {
    const [a, b] = [LINE[i - 1], LINE[i]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    if (s <= l || i === LINE.length - 1) return [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l, (atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI]; // prettier-ignore
    s -= l;
  }
};
const LONG = LINE.slice(1).reduce((n, b, i) => n + hypot(b[0] - LINE[i][0], b[1] - LINE[i][1]), 0), BAY = 5.5; // prettier-ignore
export function quay(P) {
  const n = floor(LONG / BAY), size = 10; // prettier-ignore
  for (let c = 0; c < ceil(n / size); c++)
    P.part(`quay ${c}`, { near: 130, close: 16 }, (g) => {
      for (let i = c * size; i < Math.min(n, (c + 1) * size); i++) {
        const [x, z, a] = at((i + 0.5) * BAY), y = deck(x), open = Math.abs(x + 11) < 3; // prettier-ignore
        g.at(x, y, z, a, 1, (g) => {
          const l = BAY + 0.06;
          g.ink('concrete', 0xb0a99c, { age: 0.55 }).box(0, -3.4, 0, l, 3.4, WIDE);
          g.ink('steel', 0x9a3428, { age: 0.4 });
          for (const s of [-1, 1]) g.box(-l / 2 + 0.1, 0, s * (WIDE / 2 - 0.15), 0.12, 2.75, 0.12);
          g.box(-l / 2 + 0.1, 2.65, 0, 0.1, 0.14, WIDE, { under: true });
          // a roof of two slopes, red sheet, white beneath
          for (const s of [1, -1]) {
            const e = s * (WIDE / 2 + 0.55), q = [[-l / 2, 2.6, e], [l / 2, 2.6, e], [l / 2, 3.55, 0], [-l / 2, 3.55, 0]]; // prettier-ignore
            g.ink('iron', 0xb04a34, { age: 0.35 }).quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]));
            const u = q.map(([x, y, z]) => [x, y - 0.06, z]);
            g.ink('paint', 0xd8d2c4, { age: 0.3 }).quad(...(s > 0 ? [u[1], u[0], u[3], u[2]] : u));
          }
          if (!open && g.level) {
            g.ink('steel', 0xc0c4c4, { age: 0.3 });
            for (const h of [0.55, 1]) g.tube([[-l / 2, h, WIDE / 2 - 0.1, 0.028], [l / 2, h, WIDE / 2 - 0.1, 0.028]], 6);
            if (i % 3 === 1) g.at(0, 0, -WIDE / 2 + 0.4, 0, 1, (g) => bench(g, 2));
          }
        });
      }
    });
  // down the bank to the gangway of the island boat
  P.part('steps to the pier', { near: 90, close: 12 }, (g) => {
    const X = -11, y0 = deck(X), z0 = 52.1, n = 7, rise = 0.19, go = 0.38; // prettier-ignore
    for (let i = 0; i < n; i++) g.ink('concrete', 0xb0a99c, { age: 0.5 }).box(X, y0 - (i + 1) * rise - 1.6, z0 + (i + 0.5) * go, 3, 1.6, go + 0.02); // prettier-ignore
    if (!g.level) return;
    for (const s of [-1, 1]) {
      g.ink('steel', 0xc0c4c4, { age: 0.3 }).tube([[X + s * 1.42, y0 + 0.95, z0, 0.028], [X + s * 1.42, y0 - n * rise + 0.95, z0 + n * go, 0.028]], 6); // prettier-ignore
      for (const k of [0, 0.5, 1]) g.box(X + s * 1.42, y0 - k * n * rise - 0.2, z0 + k * n * go, 0.05, 1.15, 0.05);
    }
  });
  for (let i = 1; i < n; i += 4) { const [x, z] = at((i + 0.5) * BAY); P.lamp(x, deck(x) + 2.7, z, 0.5, 0xfff0d8, { spark: false }); } // prettier-ignore
  P.part('board of the pier', { near: 100, close: 16 }, (g) => {
    const y = P.ground(-9, 47);
    g.at(-15.6, y, 46.8, 0, 1, (g) => {
      for (const s of [-1, 1]) g.ink('teak', 0x4a3424, { age: 0.6 }).box(s * 1.36, -0.4, 0, 0.12, 2.8, 0.12);
      [['ท่าเรือชมเกาะเมือง', 'ISLAND BOAT'], ['วัดพนัญเชิง', 'WAT PHANAN CHOENG']].forEach((t, i) => g.at(0, 1.4, 0, i ? 0 : 180, 1, (g) => P.sign(g.move(0, 0, 0.05), t, 2.56, 0.95, { back: 0x1f5a48, ink: 0xfff4d8, night: 0.7 }))); // prettier-ignore
    });
  });
  P.walk(LINE.slice(1, 5).map(([x, z]) => [x, deck(x), z]), { width: 1.6, perMetre: 0.09 });
}
// a river catfish at the surface, a metre long, its head to +z: a dark back, a pale open mouth
function fish(g) {
  g.ink('glaze', 0x2c3436, { age: 0.1 }).tube([[0, -0.05, -0.5, 0.01], [0, -0.02, -0.3, 0.06], [0, 0, 0, 0.13], [0, 0.01, 0.25, 0.13], [0, 0.03, 0.42, 0.085]], 8, { smooth: 1, flat: 0.8 }); // prettier-ignore
  g.tri([0, 0.1, -0.05], [0, 0.24, -0.14], [0, 0.09, 0.08]).tri([0, 0.1, 0.08], [0, 0.24, -0.14], [0, 0.1, -0.05]);
  g.ink('plain', 0xd8b8a8).ball(0, 0.03, 0.46, 0.065, 0.045, 0.04, 7).ink('plain', 0x4a1c18).ball(0, 0.035, 0.485, 0.04, 0.028, 0.03, 6); // prettier-ignore
}
/** fish that crowd where bread is thrown: each circles, comes up with its mouth, rolls under again. A function of the clock alone */
export function feed(P) {
  const n = 54, set = P.copies('fish', { near: 30, close: 8, far: 90 }, fish, Array.from({ length: n }, () => [0, -60, 0])); // prettier-ignore
  const way = (i, t) => {
    const k = i * 2.39996, r = 0.5 + 4.6 * ((i * 0.618) % 1) ** 0.7, w = (i % 2 ? 1 : -1) * (0.22 + 0.2 * ((i * 0.37) % 1)), a = k + w * t; // prettier-ignore
    const R = r * (1 + 0.28 * sin(t * 0.31 + k * 3)), up = sin(t * (0.7 + 0.5 * ((i * 0.71) % 1)) + k * 5); // prettier-ignore
    return [FEED[0] + 1.5 * R * sin(a), WATER - 0.12 + 0.13 * up, FEED[1] + 1.1 + 0.62 * R * cos(a), up];
  };
  P.tick((dt, eye, time) => {
    if (hypot(eye.x - FEED[0], eye.z - FEED[1]) > 95) return;
    const t = time % 86400;
    for (let i = 0; i < n; i++) {
      const p = way(i, t), q = way(i, t + 0.06); // prettier-ignore
      set.set(i, [p[0], p[1], p[2], (atan2(q[0] - p[0], q[2] - p[2]) * 180) / PI + 9 * sin(t * 7 + i), 0.8 + 0.5 * ((i * 0.53) % 1)]);
    }
  });
  P.crowd(FEED[0], 51.6, 7, 2, { turn: 0, y: 0.05, hours: [7, 18.5] });
  P.sound('water', FEED[0], WATER, FEED[1], { r: 24, gain: 0.6 });
  P.point({ id: 'fish', name: 'The fish of the quay', local: 'ให้อาหารปลา', x: FEED[0], y: 0.05, z: 51.6, r: 4, about: 'Nobody may catch fish before a temple. They know it, and come by the hundred for bread.' }); // prettier-ignore
}
