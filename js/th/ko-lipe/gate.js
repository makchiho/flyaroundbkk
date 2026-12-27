// What meets whoever steps off the sand of Pattaya Beach: a stall with fruit shakes, one with beach wear before a wall painted by hand, the prows of two
// old long-tails full of flowers, flags, a bench under a frangipani.   welcome(P, y)
import { drinks, rail } from '../andaman-wares.js';
import { fishes } from '../andaman-wall.js';
import { bungalows, strand } from './bungalows.js';
const { sin, cos, atan2, PI } = Math;
// metres along the way from its first point and to its right -> [x, z]
const A = [28.2, 181.8], U = [0.617, -0.787]; // prettier-ignore
const at = (d, s) => [A[0] + U[0] * d - U[1] * s, A[1] + U[1] * d + U[0] * s],
  FRONT = (atan2(-U[0], -U[1]) * 180) / PI; // looks at those who come

/** the bow of a long-tail, sawn off behind its second rib, 2.6 m high, full of flowers; its cut side stands on the ground towards -z */
function prow(g) {
  const w = (t) => 0.62 * (1 - t ** 2.2), y = (t) => 0.62 + 2 * t ** 2.4, z = (t) => -0.9 + 2.5 * t, n = g.fine ? 12 : 5; // prettier-ignore
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n; // prettier-ignore
      const p = (t, k) => [s * (w(t) * (k ? 1 : 0.45) + 0.02), k ? y(t) : Math.max(0, y(t) - 0.62 - 0.1 * t), z(t)];
      g.ink('teak', i > n - 2 ? 0xd0402c : 0x2f7fa8, { age: 0.45 });
      const q = [p(a, 0), p(b, 0), p(b, 1), p(a, 1)];
      g.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]));
      g.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : q));
      // a stripe of paint under the edge
      if (g.fine) {
        const o = (t, h) => [s * (w(t) + 0.035), y(t) - h, z(t)], r = [o(a, 0.16), o(b, 0.16), o(b, 0.04), o(a, 0.04)]; // prettier-ignore
        g.ink('plain', 0xf2c63a, { age: 0.3 }).quad(...(s > 0 ? r : [r[1], r[0], r[3], r[2]]));
      }
    }
  g.ink('teak', 0x6a4830, { age: 0.6 }).box(0, 0, -0.88, 1.2, 0.62, 0.06);
  // ribbons round the stem, for the lady of the boat
  g.solid(false);
  for (const [i, c] of [0xd8304a, 0xf0c030, 0x3a9a5a, 0xe86aa0].entries()) g.ink('cloth', c, { age: 0.1 }).box(0, 2.1 - i * 0.1, 1.5 - i * 0.045, 0.16, 0.09, 0.2).box(0.09 - i * 0.05, 1.5 - i * 0.06, 1.62, 0.05, 0.62, 0.012, { under: true }); // prettier-ignore
  // earth, leaves, flowers
  g.ink('plain', 0x3a2a1c).box(0, 0.3, -0.25, 0.9, 0.36, 1.2);
  const N = g.close ? 150 : g.fine ? 70 : 14;
  for (let i = 0; i < N; i++) {
    const a = i * 2.4, r = 0.62 * Math.sqrt((i + 0.5) / N), x = r * cos(a) * 0.8, Z = -0.25 + r * sin(a), h = 0.68 + 0.42 * (1 - (r / 0.62) ** 2) + 0.05 * sin(i * 5.1), s = g.fine ? 0.09 : 0.2; // prettier-ignore
    if (i % 3)
      g.ink('leaf', 0x3a6a28).quad([x - s, h - 0.05, Z], [x + s, h - 0.03, Z + s * 0.5], [x + s * 0.6, h + s, Z + s], [x - s * 0.6, h + s * 0.8, Z + s * 0.4], { E: false }); // prettier-ignore
    else
      g.ink('plain', [0xe8407a, 0xf0a020, 0xf4ece0, 0xd83a30][((i / 3) % 4) | 0]).ball(
        x,
        h + 0.06,
        Z,
        0.055,
        0.035,
        0.055,
        g.close ? 7 : 5,
      );
  }
}
/** a feather flag of cloth, 3.6 m, as they stand before every beach */
const flag = (c, c2) => (g) => {
  g.ink('metal', 0xd8d8d4).tube([[0, -0.4, 0, 0.02], [0, 2.6, 0, 0.017], [0.12, 3.35, 0, 0.012], [0.42, 3.6, 0, 0.008]], 6).solid(false); // prettier-ignore
  const n = g.fine ? 9 : 4, right = (t) => (t > 0.86 ? 0.62 * Math.sqrt(1 - ((t - 0.86) / 0.14) ** 2 * 0.8) : 0.5 + 0.12 * (t / 0.86)), left = (t) => (t > 0.7 ? 0.4 * ((t - 0.7) / 0.3) ** 2 : 0); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, p = (t, r) => [r ? right(t) + 0.02 : left(t) + 0.02, 0.9 + 2.66 * t, r ? 0.05 * sin(t * 7) : 0]; // prettier-ignore
    g.ink('cloth', a > 0.3 && a < 0.62 ? c2 : c, { age: 0.15 });
    g.quad(p(a, 0), p(a, 1), p(b, 1), p(b, 0), { E: false }).quad(p(a, 1), p(a, 0), p(b, 0), p(b, 1), { E: false });
  }
};
// four posts and a roof: w wide, d deep, its front edge at z = 0.9, h high there
const roof = (g, w, d, c, h = 2.55) => {
  g.ink('bamboo', 0xa88a54);
  for (const x of [-1, 1]) for (const [z, k] of [[0.6, h], [-d, h + 0.35]]) g.box(x * (w / 2 - 0.1), -0.4, z, 0.09, k + 0.4, 0.09); // prettier-ignore
  g.ink('cloth', c, { age: 0.3 }).solid(false);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = -w / 2 - 0.2 + ((w + 0.4) * i) / n, b = a + (w + 0.4) / n, p = [[a, h, 0.95], [b, h, 0.95], [b, h + 0.42, -d - 0.2], [a, h + 0.42, -d - 0.2]]; // prettier-ignore
    g.ink('cloth', i % 2 ? 0xf0e8d8 : c, { age: 0.25 })
      .quad(...p)
      .quad(p[1], p[0], p[3], p[2]);
    g.quad([a, h - 0.24, 0.96], [b, h - 0.24, 0.96], [b, h, 0.95], [a, h, 0.95]).quad(
      [b, h - 0.24, 0.95],
      [a, h - 0.24, 0.95],
      [a, h, 0.94],
      [b, h, 0.94],
    );
  }
  g.solid(true);
};
export function welcome(P, y) {
  const put = (d, s, more = 0) => { const [x, z] = at(d, s); return [x, y(x, z), z, FRONT + more]; }; // prettier-ignore
  // fruit shakes, left of the way
  P.part('shakes', { near: 90, close: 9 }, (g) => {
    const [x, h, z, t] = put(12.6, -5.9);
    g.at(x, h, z, t, 1, (g) => {
      roof(g, 4.6, 1.5, 0xe8902a);
      g.ink('bamboo', 0xb89a5c)
        .box(0, -0.4, 0, 3.9, 1.42, 0.5)
        .ink('teak', 0x6a4428, { age: 0.4 })
        .box(0, 1.02, 0.02, 4.1, 0.06, 0.66, { under: true });
      g.at(0, 1.08, 0.02, 0, 1.2, drinks);
      g.ink('teak', 0x5a3e28, { age: 0.5 }).box(0, -0.4, -1.45, 4.2, 2.9, 0.08);
      if (!g.fine) return;
      P.sign(g.push().move(0, 2.62, 1), ['น้ำผลไม้ปั่น', 'FRUIT SHAKES'], 2.9, 0.62, { back: 0xf0b030, ink: 0x5a1c28, night: 0.5 });
      g.pop();
      P.sign(g.push().move(-1.15, 1.35, -1.38), ['มะม่วง 50', 'แตงโม 50', 'มะพร้าว 60', 'เสาวรส 60'], 1.15, 1.05, { back: 0x24302a, ink: 0xf2ecd8 }); // prettier-ignore
      g.pop();
      g.solid(false);
      for (let i = 0; i < 7; i++) g.ink('glaze', [0xe8a030, 0xd8404a, 0xe8c838][i % 3]).ball(0.2 + i * 0.24, 1.72 + 0.03 * sin(i * 3), -1.25, 0.1, i % 3 ? 0.09 : 0.13, 0.1, 9); // prettier-ignore
      g.ink('teak', 0x8a6a44).box(0.9, 1.58, -1.24, 1.9, 0.04, 0.32, { under: true });
      for (const X of [-1.6, 1.6])
        g.ink('lamp', 0xf0f6ff, { glow: 1 }).box(X * 0.6, 2.42, -0.4, 0.9, 0.05, 0.05, { under: true });
    });
  });
  // beach wear, right of the way, before the painted wall
  P.part('beach wear', { near: 110, close: 9 }, (g) => {
    const [x, h, z, t] = put(15.2, 6.1);
    g.at(x, h, z, t, 1, (g) => {
      g.ink('concrete', 0x9a968c, { age: 0.5 }).box(0, -0.5, -0.12, 5.7, 0.62, 0.3).ink('wash', 0x3aa0b0, { age: 0.35 }).box(0, 0.12, -0.12, 5.6, 2.95, 0.16); // prettier-ignore
      g.solid(false).push().move(0, 0.12, -0.035);
      fishes(g, 5.6, 2.95);
      g.pop().solid(true);
      if (g.fine) {
        P.sign(g.push().move(0.95, 2.12, -0.03), ['เกาะหลีเป๊ะ', 'KO LIPE'], 2.7, 0.82, {
          back: 0xf6ead0,
          ink: 0x1a6478,
          frame: false,
          thick: 0.01,
        });
        g.pop();
      }
      g.at(-1.75, 0, 1, 14, 1, rail(4));
      g.at(2.05, 0, 1.15, -18, 1, rail(9));
    });
  });
  P.copies('prows', { near: 26, close: 7, far: 160, solid: true }, prow, [put(8.4, -4.9, -68), put(8.4, 4.9, 68)]);
  for (const [i, c] of [[0, [0xd83a30, 0xf4ece0]], [1, [0x2a8a9a, 0xf0c030]]]) P.copies('flags ' + i, { near: 30, far: 200 }, flag(...c), i ? [put(5, 5.4, 8), put(9.5, -8.6)] : [put(5, -5.4, -6), put(10.5, 8.8)]); // prettier-ignore
  P.part('bench', { near: 60, solid: true }, (g) => {
    const [x, h, z, t] = put(7, -8.4, 30);
    g.at(x, h, z, t, 1, (g) => {
      g.ink('teak', 0x8a6a48, { age: 0.6 });
      for (const X of [-0.75, 0.75]) g.box(X, -0.3, 0, 0.1, 0.72, 0.42);
      for (let i = 0; i < 4; i++) g.box(0, 0.42, -0.18 + i * 0.12, 1.9, 0.045, 0.1, { under: true });
    });
  });
  { const [x, , z] = put(5.4, -10.4); P.tree('frangipani', x, z, 5.2, { lamp: 4 }); } // prettier-ignore
  { const [x, , z] = put(9, 11.2); P.tree('coconut', x, z, 9.5, { lamp: 4 }); } // prettier-ignore
  bungalows(P, y, put);
  strand(P, y, put);
  // to and fro between the sand and the street
  P.walk([[23, 188.5], at(2, 0.6), at(20, 0.4)], { width: 3.4, perMetre: 0.34, who: 'beach', hours: [7.5, 23] });
  // who sells, who drinks, who looks, who has just come
  const one = (d, s, n, r, o) => { const [x, h, z] = put(d, s); P.crowd(x, z, n, r, { y: h, who: 'beach', ...o }); }; // prettier-ignore
  one(13.3, -5.9, 1, 0.05, { turn: FRONT, who: undefined, hours: [8, 23] });
  one(11.2, -5.4, 3, 0.9, { turn: FRONT + 180, hours: [8, 23] });
  one(12.6, 5.6, 2, 0.8, { turn: FRONT + 180, hours: [8, 22] });
  one(14, 8.6, 1, 0.05, { turn: FRONT, who: undefined, hours: [8, 22] });
  one(4.5, 2.6, 2, 0.6, { turn: FRONT + 160, hours: [7, 23], snap: { share: 0.5, hours: [8, 18] } });
  one(6.5, -2.8, 2, 0.5, { hours: [7, 23] });
  one(-3, -4.5, 3, 0.8, { hours: [8, 21] });
  one(-1, 5.5, 2, 0.6, { turn: FRONT, hours: [8, 21], snap: { share: 0.5, hours: [8, 18] } });
  { const [x, h, z, t] = put(7, -8.4, 30); P.seat([-0.45, 0.45].map((a) => [x + a * cos((t * PI) / 180), h + 0.46, z - a * sin((t * PI) / 180), t]), { who: 'beach', hours: [8, 22] }); } // prettier-ignore
  { const [x, h, z] = put(12.4, -5.9); P.lamp(x, h + 2.3, z, 0.12, 0xe8f0ff, { r: 8, spark: false }); } // prettier-ignore
  { const [x, h, z] = put(13.6, 6.1); P.lamp(x, h + 2.9, z, 0.12, 0xffe0b8, { r: 8, spark: false }); } // prettier-ignore
}
