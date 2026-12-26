// The old station: a vault 46 m wide and 140 m long behind a fan of glass, a colonnade before it, two storeys of offices on either side.
// Under the colonnade at the left is the hatch of the lost property room (js/play/missions). Measures from photographs from above; the
// height of the vault and what stands inside are my own estimate.
import { wall, column } from '../kit/halls.js';
import { dial } from '../kit/town.js';
import { bench, lampPost, pot } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, PI, min } = Math,
  A = 23, // half the width of the vault
  B = 18.4, // its rise
  Y = 6, // where it springs
  L = 140,
  F = 0.45, // floor over the forecourt
  D = 9.6, // depth of the colonnade
  X = 38, // half its length
  CREAM = 0xeadfc6,
  STONE = 0xd9cba9,
  GREEN = 0x4c6a5c;
const arc = (t, a = A, b = B) => [a * cos(PI * t), Y + b * sin(PI * t)]; // 0 right, 1 left
const HATCH = -33;
const dice = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; // the same things on the shelves for everybody
export function build(P) {
  P.flood(0xffc98a, 0.9, 20);
  vault(P);
  front(P);
  colonnade(P);
  P.part('offices west', { near: 220 }, (g) => offices(P, g, -41, -24.6, -38, -0.6, true));
  P.part('offices east', { near: 220 }, (g) => offices(P, g, 24.6, 38, -27, -0.6));
  hatch(P);
  inside(P);
  P.tree('fig', -47, 8, 9);
  P.crowd(0, -28, 14, 14);
  P.crowd(-8, 6, 10, 6);
  P.sound('crowd', 0, 3, -30, { r: 60 });
  const say = (en, th) => ({ en, th });
  P.point({ id: 'hatch', name: 'Lost property', local: 'ของหายได้คืน', x: HATCH, z: 0.45, y: F, r: 3, kind: 'door', about: say('Umbrellas on the left, teeth on the right, and one brown dog that is not for collection.', 'ร่มอยู่ซ้าย ฟันปลอมอยู่ขวา ส่วนหมาสีน้ำตาลหนึ่งตัว ไม่มีให้รับคืน') }); // prettier-ignore
  P.point({ id: 'board', name: 'The departures board', local: 'กระดานเดินรถ', x: 0, z: -22, y: F, r: 5, kind: 'view', about: say('North, north-east, east, south. For a hundred years every line of the country began under this roof.', 'เหนือ อีสาน ตะวันออก ใต้ ร้อยปีมาแล้วที่ทุกสายเริ่มจากใต้หลังคานี้') }); // prettier-ignore
  P.point({ id: 'front', name: 'The glass front', local: 'กระจกหน้าสถานี', x: 0, z: 18, r: 6, kind: 'view', about: say('Opened on 25 June 1916. The coloured glass throws a carpet on the floor in the late afternoon.', 'เปิดใช้เมื่อ 25 มิถุนายน 2459 บ่ายแก่ ๆ แสงผ่านกระจกสีปูพื้นเหมือนพรม') }); // prettier-ignore
}
// ---- the vault: a skin, ribs under it, a lantern of glass along the ridge ----
function vault(P) {
  const n = 4,
    l = L / n;
  for (let k = 0; k < n; k++)
    P.part('vault ' + k, { near: 260 }, (g) => {
      const z = -1 - k * l;
      for (const [a, b] of [[0, 0.44], [0.56, 1]]) // prettier-ignore
        g.ink('iron', 0xc4c6bf, { p: 1, age: 0.45, glow: 0.15 }).sheet((u, v) => { const [x, y] = arc(a + (b - a) * v); return [x, y, z - u * l]; }, 3, 9, { thick: 0.22 }); // prettier-ignore
      g.ink('glass', 0x9fb4b0, { p: 0.35 }).sheet((u, v) => { const [x, y] = arc(0.44 + 0.12 * v, A, B + 0.25); return [x, y, z - u * l]; }, 2, 3, { thick: 0.05 }); // prettier-ignore
      if (!g.fine) return;
      g.ink('paint', 0xe4dcc8, { age: 0.35 }).solid(false);
      const m = 3;
      for (let i = 0; i < m; i++) {
        const w = z - ((i + 0.5) * l) / m,
          s = g.close ? 20 : 12;
        for (let j = 0; j < s; j++) {
          const [x0, y0] = arc(j / s, A - 0.45, B - 0.45), [x1, y1] = arc((j + 1) / s, A - 0.45, B - 0.45); // prettier-ignore
          g.beam([x0, y0, w], [x1, y1, w], 0.28, 0.62);
        }
        // a tie of steel and its hangers
        g.beam([-A + 0.6, Y + 0.5, w], [A - 0.6, Y + 0.5, w], 0.09, 0.09);
        if (g.close) for (const x of [-12, 0, 12]) g.beam([x, Y + 0.5, w], [x, Y + B * Math.sqrt(1 - (x / A) ** 2) - 0.7, w], 0.05, 0.05); // prettier-ignore
      }
      for (const t of [0.12, 0.28, 0.44, 0.56, 0.72, 0.88]) {
        const [x, y] = arc(t, A - 0.3, B - 0.3);
        g.beam([x, y, z], [x, y, z - l], 0.16, 0.24);
      }
      g.solid(true);
    });
  // the walls it stands on: an arcade, open to the platforms
  const rows = [];
  for (let i = 0; i < 14; i++) {
    const z = -6 - i * 10;
    if (i > 2) rows.push([A + 0.1, 0, z, 90, 1]);
    if (i > 3) rows.push([-A - 0.1, 0, z, 270, 1]);
  }
  P.copies('arcade', { near: 200 }, (g) => wall(g, 10, Y + 0.25, 0.55, [{ x: 0, y: 0, w: 6.4, h: 4.7, arch: 0.55 }], { mat: 'paint', colour: CREAM, o: { age: 0.45 } }), rows); // prettier-ignore
}
// ---- the fan of glass ----
function front(P) {
  const a = A - 2.4,
    b = B - 2.4,
    glass = [0x9fb8b4, 0xd9a441, 0x5f8f6a, 0x9fb8b4, 0x5b83a8, 0xb8574a];
  P.part('front', { near: 320 }, (g) => {
    const n = g.fine ? 28 : 14,
      ring = (p, q, back) => Array.from({ length: n + 1 }, (_, i) => arc((back ? n - i : i) / n, p, q));
    // the arch, stepped, with a moulding round it
    g.ink('paint', CREAM, { age: 0.35, glow: 0.7 }).plate([...ring(A + 1.3, B + 1.3), ...ring(a, b, true)], 0, 1.5);
    g.ink('paint', STONE, { age: 0.35, glow: 0.8 }).plate([...ring(A + 1.6, B + 1.6), ...ring(A + 0.7, B + 0.7, true)], 0.2, 1.7);
    if (g.fine) g.plate([...ring(a + 0.35, b + 0.35), ...ring(a - 0.05, b - 0.05, true)], 0.35, 1.1);
    // panes in rays and rings
    const rays = 14,
      rings = [0, 0.3, 0.62, 0.86, 1];
    g.solid(true);
    for (let i = 0; i < rays; i++)
      for (let j = 0; j + 1 < rings.length; j++) {
        const q = (r, t) => { const [x, y] = arc(t / rays, a * rings[r], b * rings[r]); return [x, y, 0]; }, // prettier-ignore
          c = j === 3 ? glass[1 + (i % 2) * 3] : j === 0 ? glass[1] : j === 2 && i % 3 === 1 ? glass[2] : glass[0];
        g.ink('glass', c, { p: 0.75 });
        j ? g.quad(q(j, i + 1), q(j, i), q(j + 1, i), q(j + 1, i + 1)) : g.tri(q(0, i), q(1, i), q(1, i + 1));
        j ? g.quad(q(j, i), q(j, i + 1), q(j + 1, i + 1), q(j + 1, i)) : g.tri(q(0, i), q(1, i + 1), q(1, i));
      }
    if (g.fine) {
      g.ink('metal', GREEN, { age: 0.3 }).solid(false);
      for (let i = 0; i <= rays; i++) {
        const [x0, y0] = arc(i / rays, a * 0.3, b * 0.3), [x1, y1] = arc(i / rays, a, b); // prettier-ignore
        g.beam([x0, y0, 0], [x1, y1, 0], 0.14, 0.22);
      }
      for (const r of rings.slice(1, -1))
        for (let i = 0; i < rays; i++) g.beam([...arc(i / rays, a * r, b * r), 0], [...arc((i + 1) / rays, a * r, b * r), 0], 0.16, 0.2); // prettier-ignore
      g.solid(true);
    }
    g.at(0, Y + 11.2, 0.5, 0, 1, (g) => dial(g, 3.4, { hour: 18.05 }));
    // below it: five doorways into the hall
    g.at(0, 0, 0.35, 0, 1, (g) => wall(g, 2 * A + 3, Y + 0.05, 0.8, [-16, -8, 0, 8, 16].map((x) => ({ x, y: 0, w: 4.6, h: 4.8, arch: 0.5 })), { mat: 'paint', colour: CREAM, o: { age: 0.35, glow: 0.5 } })); // prettier-ignore
  });
}
// ---- the colonnade ----
function colonnade(P) {
  P.part('colonnade', { near: 240 }, (g) => {
    g.ink('terrazzo', 0xb9a98a, { age: 0.4 }).box(0, 0, D / 2 + 0.2, 2 * X, F, D - 0.4);
    for (const [k, h] of [[0, 0.3], [1, 0.15]]) g.ink('granite', 0x9a948a, { age: 0.5 }).box(0, 0, D + 0.18 + k * 0.36, 2 * X + 0.4 + k * 0.7, h, 0.36, { no: 'z' }); // prettier-ignore
    // the roof is a terrace: beam, slab, cornice
    g.ink('paint', CREAM, { age: 0.4, glow: 0.6 });
    g.box(0, 5.3, D - 0.7, 2 * X, 0.75, 0.8, { under: true });
    g.box(0, 6.05, D / 2 + 0.3, 2 * X + 0.5, 0.35, D + 0.5, { under: true });
    g.box(0, 6.4, D + 0.3, 2 * X + 1, 0.22, 0.9, { under: true }).both((g) =>
      g.box(X + 0.1, 6.4, D / 2, 0.8, 0.22, D, { under: true }),
    );
    g.box(0, 7.62, D, 2 * X, 0.16, 0.34, { under: true }).both((g) =>
      g.box(X - 0.2, 7.62, D / 2 + 0.2, 0.34, 0.16, D - 0.6, { under: true }),
    );
    if (!g.fine) g.box(0, 6.62, D, 2 * X, 1, 0.1);
    // the middle steps forward and carries the name
    g.box(0, 6.6, D + 0.1, 17, 1.9, 0.7, { under: true }).box(0, 8.5, D + 0.1, 17.8, 0.22, 1.1, { under: true });
    g.at(0, 6.85, D + 0.47, 0, 1, (g) => P.sign(g, ['สถานีกรุงเทพ', 'BANGKOK STATION'], 11, 1.45, { back: 0xeadfc6, ink: 0x3a2a1c, night: 0.5, frame: false })); // prettier-ignore
  });
  const cols = [],
    rail = [];
  for (let i = 0; i <= 12; i++) for (const e of [-0.62, 0.62]) cols.push([(i - 6) * 6.2 + e, F, D - 0.7, 0, 1]);
  for (let x = -X + 0.4; x < X; x += 0.42) if (Math.abs(x) > 8.6) rail.push([x, 6.62, D, 0, 1]);
  P.copies('columns', { near: 160 }, (g) => column(g, 0.36, 4.9, { mat: 'paint', colour: 0xf1e8d4, o: { age: 0.3 }, lotus: false }).ink('paint', 0xf1e8d4, { age: 0.3 }).box(0, 4.72, 0, 0.95, 0.18, 0.95, { under: true }), cols); // prettier-ignore
  P.copies('balusters', { near: 45, far: 170, solid: false }, (g) => g.ink('paint', CREAM, { age: 0.4 }).round([[0.09, 0], [0.13, 0.3], [0.06, 0.7], [0.1, 1]], 6), rail); // prettier-ignore
  for (let i = 0; i < 6; i++) P.lamp((i - 2.5) * 12.4, 4.6, D / 2, 0.9, 0xffd9a0);
  for (const x of [-26, -13, 13, 26]) P.lamp(x, 3.4, D + 4.2, 0.8);
  P.copies('posts', { near: 90 }, (g) => lampPost(g, 3.4), [-26, -13, 13, 26].map((x) => [x, 0, D + 4.2, 0, 1])); // prettier-ignore
  P.copies('pots', { near: 60 }, (g) => pot(g, 0.8), [-20.5, -11.5, 11.5, 20.5, 29].map((x) => [x, F, D - 0.75, 0, 1])); // prettier-ignore
}
// ---- offices: two storeys, tall windows, a parapet, a little dome at the outer corner ----
function offices(P, g, x0, x1, z0, z1, west = false) {
  const h = 11.4,
    o = { mat: 'paint', colour: CREAM, o: { age: 0.42, glow: 0.35 } },
    side = (l, x, z, turn, gap) =>
      g.at(x, 0, z, turn, 1, (g) => {
        const n = Math.max(1, Math.round(l / 3.7)),
          H = [];
        for (let i = 0; i < n; i++) {
          const q = -l / 2 + ((i + 0.5) * l) / n;
          H.push({ x: q, y: 6.9, w: 1.35, h: 2.6, arch: 1 });
          if (!gap || Math.abs(q - gap) > 2.9) H.push({ x: q, y: 1.35, w: 1.5, h: 2.9, arch: 0.6 });
        }
        if (gap !== undefined && gap !== null) H.push({ x: gap, y: F + 0.95, w: 3, h: 1.7 });
        wall(g, l, h, 0.4, H, o);
        for (const q of H)
          if (q.y !== F + 0.95) g.ink('glass', 0x5a6a62, { p: 0.4 }).quad([q.x - q.w / 2, q.y, -0.22], [q.x + q.w / 2, q.y, -0.22], [q.x + q.w / 2, q.y + q.h, -0.22], [q.x - q.w / 2, q.y + q.h, -0.22]); // prettier-ignore
        if (!g.fine) return;
        g.ink('paint', GREEN, { age: 0.4 });
        for (const q of H) if (q.y !== F + 0.95) g.box(q.x, q.y, -0.18, 0.07, q.h, 0.06).box(q.x, q.y + q.h * 0.58, -0.18, q.w, 0.07, 0.06); // prettier-ignore
        g.ink('paint', STONE, { age: 0.4 }).box(0, 5.6, 0.08, l + 0.2, 0.34, 0.3, { under: true });
        for (const q of H) g.box(q.x, q.y - 0.16, 0.07, q.w + 0.4, 0.16, 0.2, { under: true });
      });
  const xm = (x0 + x1) / 2,
    zm = (z0 + z1) / 2;
  side(x1 - x0, xm, z1, 0, west ? HATCH - xm : null);
  side(z1 - z0, x1, zm, 90);
  side(x1 - x0, xm, z0, 180);
  side(z1 - z0, x0, zm, 270);
  g.ink('concrete', 0xa8a294, { age: 0.7 }).box(xm, h - 0.35, zm, x1 - x0 - 0.7, 0.3, z1 - z0 - 0.7);
  g.ink('paint', STONE, { age: 0.45, glow: 0.4 });
  const w = x1 - x0 + 0.9,
    l = z1 - z0 + 0.9;
  g.box(xm, h - 0.1, zm + l / 2 - 0.35, w, 0.4, 0.7, { under: true }).box(xm, h - 0.1, zm - l / 2 + 0.35, w, 0.4, 0.7, {
    under: true,
  });
  g.box(x0 - 0.1, h - 0.1, zm, 0.7, 0.4, l, { under: true }).box(x1 + 0.1, h - 0.1, zm, 0.7, 0.4, l, { under: true });
  // the dome
  const X1 = west ? x0 + 4 : x1 - 4;
  g.at(X1, h + 0.3, z1 - 4, 0, 1, (g) => {
    g.ink('paint', CREAM, { age: 0.4, glow: 0.5 }).box(0, 0, 0, 7, 1.6, 7).ink('paint', STONE, { age: 0.4 }).box(0, 1.6, 0, 7.5, 0.25, 7.5, { under: true }); // prettier-ignore
    g.ink('metal', 0x7f8d86, { age: 0.5 }).round([[3.1, 1.85], [3.1, 2.3], [2.8, 3.4], [2, 4.4], [1, 5], [0.35, 5.2], [0.35, 5.7], [0.12, 6], [0.04, 7]], 20); // prettier-ignore
  });
}
// ---- the lost property room ----
function hatch(P) {
  P.part('lost property', { near: 120, close: 30 }, (g) => {
    g.push().move(HATCH, F, -1);
    // the room: floor, walls, ceiling
    g.ink('teak', 0x6a4a30, { age: 0.5, q: 1 }).box(0, -0.45, -2.6, 7, 0.46, 5.2);
    g.ink('paint', 0xb9c4a8, { age: 0.45 });
    g.quad([-3.5, 0, -5.2], [3.5, 0, -5.2], [3.5, 3.6, -5.2], [-3.5, 3.6, -5.2]);
    g.quad([-3.5, 0, 0], [-3.5, 0, -5.2], [-3.5, 3.6, -5.2], [-3.5, 3.6, 0]).quad([3.5, 0, -5.2], [3.5, 0, 0], [3.5, 3.6, 0], [3.5, 3.6, -5.2]); // prettier-ignore
    g.quad([-3.5, 3.6, -5.2], [3.5, 3.6, -5.2], [3.5, 3.6, 0], [-3.5, 3.6, 0]);
    // the counter goes right through the wall
    g.ink('teak', 0x7a4a28, { age: 0.25, q: 1 }).box(0, 0.9, 0.35, 3.3, 0.07, 1, { under: true }).box(0, 0, 0.1, 3, 0.9, 0.3);
    // the shutter, up
    g.ink('iron', 0x5d7468, { p: 1, age: 0.4 }).box(0, 2.62, 0.05, 3, 0.36, 0.3, { under: true });
    // shelves, and what nobody came for
    const r = dice(77),
      T = [0x8a5a3a, 0x3f5f7a, 0xa03c30, 0xc9a24a, 0x4c6a4a, 0x6a5078, 0xd8cdb6, 0x2c2a2a];
    for (let s = 0; s < 4; s++) {
      g.ink('teak', 0x5a3c26, { age: 0.5 }).box(0, 0.3 + s * 0.78, -4.8, 6.8, 0.05, 0.7, { under: true });
      if (g.fine)
        for (let x = -3.2; x < 3.1;) {
          const w = 0.18 + r() * 0.5, h = 0.14 + r() * 0.46, k = r(); // prettier-ignore
          if (k > 0.12) {
            g.ink(k > 0.8 ? 'cloth' : k > 0.5 ? 'bamboo' : 'paint', k > 0.5 && k <= 0.8 ? undefined : T[(r() * T.length) | 0], {
              age: 0.5,
            });
            k > 0.72 ? g.at(x + w / 2, 0.35 + s * 0.78, -4.75, 0, 1, (g) => g.round([[w * 0.42, 0], [w * 0.5, h * 0.4], [w * 0.3, h * 0.9], [0, h]], 8)) : g.box(x + w / 2, 0.35 + s * 0.78, -4.8, w, h, 0.2 + r() * 0.3); // prettier-ignore
          }
          x += w + 0.04 + r() * 0.1;
        }
    }
    if (g.fine) {
      // umbrellas in a drum, the ledger, the telephone, a clock that is right
      g.ink('metal', 0x44504a, { age: 0.5 }).at(-2.7, 0, -1.6, 0, 1, (g) => g.round([[0.26, 0], [0.26, 0.6], [0.24, 0.6], [0.24, 0.1]], 12)); // prettier-ignore
      for (let i = 0; i < 9; i++) g.ink('cloth', T[i % 8], { age: 0.4 }).beam([-2.7 + (r() - 0.5) * 0.3, 0.1, -1.6 + (r() - 0.5) * 0.3], [-2.7 + (r() - 0.5) * 0.6, 0.95 + r() * 0.2, -1.6 + (r() - 0.5) * 0.6], 0.06, 0.06); // prettier-ignore
      g.ink('plain', 0xf0e8d2)
        .box(-0.5, 0.97, 0.3, 0.5, 0.04, 0.36)
        .ink('plain', 0x5a2a24)
        .box(-0.5, 0.965, 0.3, 0.54, 0.02, 0.4);
      g.ink('plain', 0x1f2422).box(1.05, 0.97, 0.2, 0.24, 0.1, 0.22).box(1.05, 1.08, 0.2, 0.3, 0.05, 0.07);
      g.at(2.2, 2.35, -5.15, 0, 1, (g) => dial(g, 0.6, { hour: 18.05, night: false }));
    }
    g.ink('lamp', 0xffd9a0, { p: 1 }).box(0, 3.4, -2, 1.3, 0.08, 0.14, { under: true });
    g.at(0, 3.3, 1.02 - 0.55, 0, 1, (g) => P.sign(g, ['ของหาย ได้คืน', 'LOST PROPERTY'], 3.4, 0.8, { back: 0x2f4a40, ink: 0xf3e4bc, night: 0.7 })); // prettier-ignore
    g.pop();
  });
  P.lamp(HATCH, F + 3.2, -2.6, 0.8, 0xffd9a0);
  P.lamp(HATCH, F + 3.4, 1.4, 0.6, 0xffd9a0);
  P.copies('waiting', { near: 60 }, (g) => bench(g, 1.9, 'teak', 0x7a4e2c), [[HATCH - 3.4, F, 0.3, 0, 1], [HATCH + 4.2, F, 0.3, 0, 1]]); // prettier-ignore
}
// ---- the hall, the platforms ----
function inside(P) {
  P.part('floor', { near: 200 }, (g) => {
    g.ink('terrazzo', 0xcabd9f, { age: 0.35 }).box(0, 0, -28.6, 2 * A - 0.8, F, 57.6);
    // platforms with the tracks between them
    for (const [x, w] of [
      [-19.4, 6],
      [-7.2, 8.4],
      [7.2, 8.4],
      [19.4, 6],
    ]) {
      // prettier-ignore
      g.ink('concrete', 0xb0a894, { age: 0.5 }).box(x, 0, -99, w, F, 83);
      g.ink('paint', 0xe0b428, { age: 0.4 }).both((g) => x > 0 && g.flat([[x - w / 2, -58], [x - w / 2 + 0.14, -58], [x - w / 2 + 0.14, -140], [x - w / 2, -140]], F + 0.01, {})); // prettier-ignore
    }
    for (const x of [-13.9, 0, 13.9]) {
      g.ink('gravel', 0x8f8778, { age: 0.6 }).box(x, 0, -99, 5.8, 0.05, 83);
      g.ink('steel', 0x9a948c, { age: 0.4 }).box(x - 1.4 - 0.53, 0.05, -99, 0.07, 0.13, 82).box(x - 1.4 + 0.53, 0.05, -99, 0.07, 0.13, 82).box(x + 1.4 - 0.53, 0.05, -99, 0.07, 0.13, 82).box(x + 1.4 + 0.53, 0.05, -99, 0.07, 0.13, 82); // prettier-ignore
      for (const e of [-1.4, 1.4]) g.ink('paint', 0xb8281c, { age: 0.4 }).box(x + e, 0.7, -58.6, 2, 0.32, 0.3, { under: true }).ink('metal', 0x3c4240).box(x + e - 0.6, 0, -58.5, 0.16, 0.8, 0.5).box(x + e + 0.6, 0, -58.5, 0.16, 0.8, 0.5); // prettier-ignore
    }
  });
  P.part('ticket hall', { near: 130 }, (g) => {
    // windows of the ticket office along the right
    g.ink('teak', 0x6f4528, { age: 0.35, q: 1 }).box(20.6, F, -26, 3.4, 3.4, 30);
    for (let i = 0; i < 9; i++) {
      const z = -13.4 - i * 3.15;
      g.ink('room', 0x6a5030).quad([18.88, F + 1.05, z + 0.7], [18.88, F + 1.05, z - 0.7], [18.88, F + 2.1, z - 0.7], [18.88, F + 2.1, z + 0.7]); // prettier-ignore
      if (g.fine) g.at(18.86, F + 2.35, z, 270, 1, (g) => P.sign(g, String(i + 1), 0.7, 0.5, { back: 0x2f4a40, ink: 0xf3e4bc, night: 0.4 })); // prettier-ignore
    }
    g.at(18.8, F + 3.5, -26, 270, 1, (g) => P.sign(g, ['จำหน่ายตั๋ว', 'TICKETS'], 5, 0.9, { back: 0x2f4a40, ink: 0xf3e4bc, night: 0.5 })); // prettier-ignore
    // the board, on two posts, seen as one comes in
    g.ink('metal', GREEN, { age: 0.3 }).both((g) => g.box(4.6, F, -34, 0.24, 7.4, 0.24));
    g.at(0, F + 3.4, -34, 0, 1, (g) => P.sign(g, ['ขาออก  DEPARTURES', 'เหนือ  เชียงใหม่  Chiang Mai', 'อีสาน  อุบลราชธานี  Ubon', 'ตะวันออก  อรัญประเทศ  Aranyaprathet', 'ใต้  สุไหงโก-ลก  Su-ngai Kolok'], 8.8, 3.9, { back: 0x1d2a26, ink: 0xf2d27a, night: 0.8 })); // prettier-ignore
    // a gate at the head of the platforms
    g.ink('metal', GREEN, { age: 0.4 });
    for (let x = -21; x <= 21; x += 1.05) if (Math.abs(((x + 200) % 14) - 7) < 5.4) g.box(x, F, -56.5, 0.05, 1.1, 0.05);
  });
  const seats = [],
    rows = [];
  for (let i = 0; i < 5; i++) for (const x of [-14, -9.4, -4.8, 4.8, 9.4]) rows.push([x, F, -12 - i * 3.6, 0, 1]);
  for (const r of rows.slice(0, min(rows.length, 14))) seats.push([r[0] + 0.4, F + 0.45, r[2], 0]);
  P.copies('benches', { near: 70 }, (g) => bench(g, 3.4, 'teak', COPY).ink('teak', COPY, { age: 0.3 }).box(0, 0.46, -0.2, 3.4, 0.5, 0.05), rows.map((r) => [...r, 0x7a4e2c])); // prettier-ignore
  P.seat(seats);
  for (const z of [-14, -30, -46]) for (const x of [-11, 11]) P.lamp(x, 7, z, 1.3, 0xffe0b0);
  for (const z of [-70, -95, -120]) P.lamp(0, 7, z, 1.1, 0xffe0b0);
}
