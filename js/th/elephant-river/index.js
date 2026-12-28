// The bank from which one watches elephants bathe: a low bamboo rail along the rim, a shelter thatched with grass, what they get to eat after the
// bath. The elephants, their keepers and the people at the rail are of js/th/animals (bath.js, keepers.js).
import { bench } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos, hypot } = Math;
const RIM = -4.7, // z of the rail
  RAIL = [[-15, RIM + 0.9], [-11.6, RIM + 0.3], [-8, RIM], [-4.4, RIM - 0.2], [-0.8, RIM - 0.1], [2.8, RIM - 0.2], [6.4, RIM + 0.1], [9.8, RIM + 0.9]]; // prettier-ignore
const cane = (g, a, b, r, c) => {
  g.ink('plain', c, { age: 0.45 });
  g.tube([[...a, r], [...b, r * 0.9]], g.close ? 7 : 4); // prettier-ignore
  if (!g.close) return;
  // the joints
  const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  for (let t = 0.22; t < l; t += 0.42) {
    const p = [0, 1, 2].map((i) => a[i] + ((b[i] - a[i]) * t) / l),
      q = [0, 1, 2].map((i) => a[i] + ((b[i] - a[i]) * (t + 0.02)) / l);
    g.tube([[...p, r * 1.13], [...q, r * 1.13]], 7); // prettier-ignore
  }
};
const CANES = [0xa8904e, 0x9c8a55, 0xb39a58, 0x8f8250];
// a roof of cogon grass on six posts of wood, four metres by six
function shelter(g) {
  const W = 2.2,
    L = 3.1,
    H = 2.25,
    TOP = 3.75;
  g.ink('teak', 0x6b4e33, { age: 0.6 });
  for (const z of [-L + 0.4, 0, L - 0.4]) {
    g.both((g) => g.tube([[W - 0.3, -0.3, z, 0.075], [W - 0.32, H + 0.1, z, 0.065]], g.close ? 9 : 5)); // prettier-ignore
    if (g.fine) g.tube([[-W + 0.1, H, z, 0.05], [W - 0.1, H, z, 0.05]], 6).tube([[0, H, z, 0.045], [0, TOP - 0.12, z, 0.04]], 6); // prettier-ignore
  }
  if (g.fine) g.both((g) => g.tube([[W - 0.32, H + 0.06, -L, 0.05], [W - 0.32, H + 0.06, L, 0.05]], 6)); // prettier-ignore
  // courses of thatch, each over the one below; the edge hangs in tufts
  const N = g.fine ? 7 : 2,
    d = dice(5);
  for (const s of [1, -1])
    for (let i = 0; i < N; i++) {
      const at = (t) => [s * (W + 0.55) * (1 - t), H - 0.28 + (TOP - H + 0.28) * t],
        [x0, y0] = at(i / N - (i ? 0.035 : 0)),
        [x1, y1] = at((i + 1) / N),
        n = g.fine ? 26 : 2;
      g.ink('thatch', [0x8d7a52, 0x857350, 0x94815a][i % 3], { age: 0.35 + 0.3 * d() });
      const low = Array.from({ length: n + 1 }, (_, k) => (g.fine ? 0.1 * d() : 0));
      g.sheet(
        (u, v) => {
          const z = (2 * u - 1) * (L + 0.45),
            k = low[Math.min(n, Math.round(u * n))] * (1 - v);
          return [x0 + (x1 - x0) * v + s * k * 0.7, y0 + (y1 - y0) * v - k + 0.05 * (1 - v), s > 0 ? -z : z];
        },
        n,
        1,
        { E: false },
      );
      g.sheet((u, v) => { const z = (2 * u - 1) * (L + 0.45); return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - 0.03, s > 0 ? z : -z]; }, 1, 1, { E: false }); // prettier-ignore
    }
  g.ink('thatch', 0x7c6a47, { age: 0.6 }).tube([[0, TOP + 0.02, -L - 0.5, 0.13], [0, TOP + 0.05, 0, 0.15], [0, TOP + 0.02, L + 0.5, 0.13]], g.fine ? 9 : 5); // prettier-ignore
}
// a flat basket heaped with bananas: hands of fruit, each a row of bent fingers
function bananas(g, i) {
  const d = dice(i + 40);
  g.ink('bamboo', 0xa88a50, { age: 0.4 }).round([[0.3, 0], [0.42, 0.1], [0.47, 0.24], [0.44, 0.25], [0.38, 0.12]], g.close ? 18 : 8); // prettier-ignore
  g.solid(false);
  const n = g.close ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * PI + d(),
      r = k < n - 3 ? 0.24 : 0.08,
      y = k < n - 3 ? 0.2 : 0.34;
    g.at(cos(a) * r, y, sin(a) * r, d() * 360, 1, (g) => {
      g.tilt(20 * d() - 10).ink('plain', d() < 0.3 ? 0x8ea23c : 0xd9b53a, { age: 0.25 });
      const m = g.close ? 6 : 1;
      for (let j = 0; j < m; j++) {
        const x = (j - (m - 1) / 2) * 0.036;
        if (!g.close) g.ball(0, 0.03, 0, 0.13, 0.05, 0.1, 6);
        else g.tube([[x * 0.5, 0.04, -0.08, 0.008], [x * 0.9, 0.055, -0.03, 0.018], [x * 1.1, 0.045, 0.04, 0.019], [x * 1.2, 0.015, 0.09, 0.007]], 6); // prettier-ignore
      }
    });
  }
}
// bundles of cut grass, tied in the middle, thrown on a heap
function fodder(g) {
  const d = dice(9);
  for (let k = 0; k < 16; k++) {
    const y = k < 9 ? 0.17 : k < 14 ? 0.42 : 0.66,
      w = k < 9 ? 1.15 : k < 14 ? 0.75 : 0.3;
    g.at((d() * 2 - 1) * w, y, (d() * 2 - 1) * w * 0.7, d() * 360, 1, (g) => {
      g.tilt(d() * 14 - 7).ink('thatch', [0x5d7a34, 0x6b853c, 0x52702f][k % 3], { age: 0.2 });
      g.tube([[-0.75, 0.02, 0, 0.17], [-0.3, 0.02, 0, 0.13], [0, 0, 0, 0.085], [0.3, 0.02, 0, 0.13], [0.8, -0.05, 0, 0.19]], g.close ? 9 : 5); // prettier-ignore
      if (g.close) {
        g.ink('leaf', 0x64833a, { age: 0.2 });
        for (let j = 0; j < 12; j++) {
          const s = j & 1 ? 1 : -1,
            a = d() * 2 * PI,
            r = 0.1 + 0.12 * d();
          g.tri([s * 0.66, cos(a) * 0.12, sin(a) * 0.12], [s * 0.7, cos(a + 0.4) * 0.12, sin(a + 0.4) * 0.12], [s * (0.95 + 0.25 * d()), cos(a) * r - 0.06, sin(a) * r]); // prettier-ignore
        }
      }
    });
  }
}
export function build(P) {
  P.part('rail', { near: 120, close: 16 }, (g) => {
    const d = dice(3);
    g.bar(RAIL.map(([x, z]) => [x, P.ground(x, z), z]), 1.05); // prettier-ignore
    RAIL.forEach(([x, z], i) => {
      const y = P.ground(x, z);
      cane(g, [x, y - 0.3, z], [x + 0.03 * (d() - 0.5), y + 1.02 + 0.08 * d(), z], 0.05, CANES[i & 3]);
      const q = RAIL[i + 1];
      if (!q) return;
      const v = P.ground(...q);
      for (const [h, r] of [
        [0.92, 0.036],
        [0.5, 0.032],
      ])
        // prettier-ignore
        cane(g, [x - 0.12, y + h, z + 0.07], [q[0] + 0.14, v + h + 0.03 * (d() - 0.5), q[1] + 0.07], r, CANES[(i + 1) & 3]);
      if (g.close)
        for (const h of [0.92, 0.5]) g.ink('rope', 0x8a7550).tube([[x - 0.055, y + h - 0.05, z, 0.012], [x, y + h, z + 0.12, 0.012], [x + 0.055, y + h + 0.05, z, 0.012]], 5); // prettier-ignore
    });
  });
  P.part('shelter', { near: 160, close: 18 }, (g) => g.at(-11, P.ground(-11, 7.5), 7.5, 24, 1, shelter));
  P.roof(-11, 7.5, 24, 4.6, 6.6, 2.3);
  P.part('seats', { near: 70, close: 14 }, (g) => {
    for (const z of [-1.5, 1.3]) g.at(-11.3 + 0.42 * z, P.ground(-11, 7.5), 7.5 + 0.9 * z, 114, 1, (g) => bench(g, 1.7, 'teak'));
  });
  P.part('food', { near: 80, close: 12 }, (g) => {
    g.at(-6.6, P.ground(-6.6, 9.6), 9.6, 12, 1, fodder);
    [[-8.4, 5.2], [-7.5, 5.9], [-8.7, 6.4]].forEach(([x, z], i) => g.at(x, P.ground(x, z), z, i * 70, 1, (g) => bananas(g, i))); // prettier-ignore
  });
  P.part('board', { near: 70, close: 14 }, (g) =>
    g.at(11.6, P.ground(11.6, -2.6), -2.6, -14, 1, (g) => {
      g.ink('teak', 0x5e4028, { age: 0.6 }).both((g) => g.box(0.72, -0.3, 0, 0.09, 1.75, 0.09));
      P.sign(g.move(0, 0.72, 0.055), ['กรุณาชมจากหลังรั้ว', 'PLEASE WATCH FROM HERE', 'ไม่ขี่ ไม่ล่าม · no rides, no chains'], 1.6, 0.86, { back: 0x4a3626, ink: 0xf1e6cc }); // prettier-ignore
    }),
  );
  P.tree('rain', 15.5, 9, 15, { wide: 6 });
  P.tree('bamboo', -18.5, 12, 10);
  P.tree('bamboo', -21, 7.5, 9);
  P.tree('mango', 4, 17, 8);
  P.sound('birds', 14, 9, 9, { r: 60 });
  P.point({ id: 'bath', name: 'The elephants’ bath', local: 'ช้างอาบน้ำ', x: -1, z: RIM + 1.6, r: 7, kind: 'view', about: { en: 'Every afternoon from four until it grows dark. An elephant draws several litres in one go and throws them over its back: that cools, and the mud that sticks keeps the flies away.', th: 'ทุกเย็นตั้งแต่สี่โมงจนใกล้ค่ำ ช้างดูดน้ำได้ครั้งละหลายลิตรแล้วพ่นใส่หลังตัวเองเพื่อคลายร้อน โคลนที่ติดตัวช่วยกันแมลง' } }); // prettier-ignore
}
