// The old station of Bangkok: a hall under a flat vault of lattice arches, one great window at its front, the train shed behind it, low wings on
// both sides and a colonnade before it all. In the wing at the left is the hatch of the lost property room (js/play/missions). What the sun does
// in here is in light.js. The hall's portraits and the fountain on the forecourt are left out on purpose.
import { wall, column } from '../kit/halls.js';
import { dial } from '../kit/town.js';
import { bench, lampPost, pot } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { F, ROOF, SKIN, W, S, HALL, SHED, HATCH, LOW, arch } from './plan.js';
import { LIGHT } from './light.js';
export { place } from './place.js';
const CREAM = 0xeadfc6,
  STONE = 0xd9cba9,
  GREEN = 0x4c6a5c,
  BROWN = 0x5c4230,
  DARK = 0x4a4038,
  X = 34, // half the length of the colonnade
  D = 10;
const dice = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; // the same things on the shelves for everybody
const arc = (A, n, d = 0, back = false) => Array.from({ length: n + 1 }, (_, i) => arch(A, (back ? n - i : i) / n, d));
export function build(P) {
  P.skin(LIGHT);
  P.flood(0xffc98a, 0.9, 20);
  P.roof(0, -33, 0, 41, 66, ROOF.y + 6); // both vaults carry sheets
  P.roof(0, -108, 0, 44, 84, SKIN.y + 6);
  vaults(P);
  front(P);
  colonnade(P);
  P.part('offices west', { near: 220 }, (g) => offices(g, -X, -20.9, -24, 1));
  P.part('offices east', { near: 220 }, (g) => offices(g, 20.9, X, -24, 1));
  wing(P);
  floors(P);
  sides(P);
  far(P);
  furniture(P);
  trains(P);
  P.tree('fig', -57, 15, 9);
  P.tree('rain', 41, 16, 10);
  P.crowd(0, -30, 16, 15, { y: F });
  P.crowd(-8, 7, 7, 5, { y: F });
  P.crowd(1, -95, 8, 6, { y: F });
  P.sound('crowd', 0, 3, -30, { r: 60 });
  const say = (en, th) => ({ en, th });
  P.point({ id: 'hatch', name: 'Lost property', local: 'ของหายได้คืน', x: HATCH, z: LOW + 0.75, y: 0.15, r: 3, kind: 'door', about: say('Umbrellas on the left, teeth on the right, and one brown dog that is not for collection.', 'ร่มอยู่ซ้าย ฟันปลอมอยู่ขวา ส่วนหมาสีน้ำตาลหนึ่งตัว ไม่มีให้รับคืน') }); // prettier-ignore
  P.point({ id: 'board', name: 'The departures board', local: 'กระดานเดินรถ', x: 0, z: -44, y: F, r: 5, kind: 'view', about: say('North, north-east, east, south. For a hundred years every line of the country began under this roof.', 'เหนือ อีสาน ตะวันออก ใต้ ร้อยปีมาแล้วที่ทุกสายเริ่มจากใต้หลังคานี้') }); // prettier-ignore
  P.point({ id: 'front', name: 'The glass front', local: 'กระจกหน้าสถานี', x: -14, z: 15.5, r: 6, kind: 'view', about: say('Opened on 25 June 1916. In the late afternoon the window lies on the floor of the hall like a carpet.', 'เปิดใช้เมื่อ 25 มิถุนายน 2459 บ่ายแก่ ๆ แสงจากหน้าต่างปูเต็มพื้นโถงเหมือนพรม') }); // prettier-ignore
}
// ---- the two vaults: a skin with a strip of glass along the ridge, lattice arches under it ----
function vaults(P) {
  const lid = (A, z0, l, name) =>
    P.part(name, { near: 260 }, (g) => {
      const n = arch(A, 0.5)[1];
      for (const [a, b] of [[0, 0.462], [0.538, 1]]) // prettier-ignore
        g.ink('paint', 0xb7a98f, { age: 0.5, glow: 0.12 }).sheet((u, v) => { const [x, y] = arch(A, a + (b - a) * v, -0.3); return [x, y, z0 - u * l]; }, 2, 9, { thick: 0.2 }); // prettier-ignore
      g.ink('glass', 0xa9bcb6, { p: 0.35 }).box(0, n + 0.42, z0 - l / 2, 3.5, 0.06, l);
      if (g.fine) {
        g.ink('metal', DARK, { age: 0.4 }).both((g) => g.box(1.7, n + 0.18, z0 - l / 2, 0.14, 0.34, l));
        // purlins
        g.ink('metal', BROWN, { age: 0.35 }).solid(false);
        for (const t of [0.09, 0.18, 0.27, 0.36, 0.45, 0.55, 0.64, 0.73, 0.82, 0.91]) {
          const [x, y] = arch(A, t, 0.1);
          g.beam([x, y, z0], [x, y, z0 - l], 0.12, 0.2);
        }
        g.solid(true);
      }
    });
  lid(ROOF, 0, 33, 'vault 0');
  lid(ROOF, -33, 33, 'vault 1');
  lid(SKIN, -66, 42, 'shed 0');
  lid(SKIN, -108, 42, 'shed 1');
  const rib = (A, deep) => (g) => {
    if (!g.fine) return;
    const n = g.close ? 26 : 18,
      T = arc(A, n, 0.25),
      U = arc(A, n, 0.25 + deep);
    g.ink('metal', BROWN, { age: 0.3 }).solid(false);
    for (let i = 0; i < n; i++) {
      g.beam([...T[i], 0], [...T[i + 1], 0], 0.26, 0.14).beam([...U[i], 0], [...U[i + 1], 0], 0.26, 0.14);
      g.beam([...(i % 2 ? T : U)[i], 0], [...(i % 2 ? U : T)[i + 1], 0], 0.09, 0.09);
      if (g.close) g.beam([...T[i], 0], [...U[i], 0], 0.08, 0.08);
    }
    g.solid(true);
  };
  P.copies('arches', { near: 200, close: 34 }, rib(ROOF, 1.15), Array.from({ length: 11 }, (_, i) => [0, 0, -3 - i * 6, 0, 1])); // prettier-ignore
  P.copies('arches behind', { near: 170, close: 34 }, rib(SKIN, 0.95), Array.from({ length: 14 }, (_, i) => [0, 0, -69 - i * 6, 0, 1])); // prettier-ignore
  // where the lower roof meets the higher one: a gable of boards
  P.part('gable', { near: 200 }, (g) => {
    const n = g.fine ? 24 : 10;
    g.ink('paint', 0xd8ccb0, { age: 0.35 }).plate([...arc(ROOF, n, -0.1), ...arc({ ...SKIN, x: 20.5 }, n, 0, true)], -HALL.l - 0.1, 0.25); // prettier-ignore
  });
}
// ---- the great window and the wall round it ----
function front(P) {
  P.part('front', { near: 340, close: 40 }, (g) => {
    const n = g.fine ? 32 : 14,
      out = { x: 22.8, r: 26.4, c: -5.1, y: 8 };
    // the glass is one sheet: panes, bars and colours are drawn by light.js
    g.ink('plain', 0x9fb8a8, { p: 1 }).plate([[-W.x, W.y], ...arc(W, n, 0, true).slice(1, -1), [W.x, W.y]], 0, 0.02, { rim: false }); // prettier-ignore
    // the wall: from the ledge up, with a step and a moulding round the arch
    const shoulder = [[out.x, W.y - 0.2], ...arc(out, n, 0), [-out.x, W.y - 0.2]]; // prettier-ignore
    g.ink('paint', CREAM, { age: 0.35, glow: 0.7 }).plate(shoulder, 0.1, 1.1, { holes: [[[-W.x, W.y], ...arc(W, n, 0, true).slice(1, -1), [W.x, W.y]]] }); // prettier-ignore
    g.ink('paint', STONE, { age: 0.35, glow: 0.8 }).plate([...arc(out, n, -0.35), ...arc(out, n, 0.55, true)], 0.35, 1.2);
    if (g.fine) {
      g.plate([...arc(W, n, -0.55), ...arc(W, n, 0, true)], 0.72, 0.3);
      g.box(0, W.y - 0.35, 0.35, 2 * W.x + 1.4, 0.35, 1.3, { under: true });
      // the strong bars, as things that catch the light; the thin ones are drawn
      g.ink('metal', GREEN, { age: 0.3 }).solid(false);
      for (let i = -5; i <= 5; i++) {
        const x = i * 3.92 - 1.96 + 0.0,
          h = W.c + Math.sqrt(Math.max(0, W.r ** 2 - x * x)) - W.y;
        if (Math.abs(x) < W.x - 0.5) g.box(x, W.y, 0, 0.16, h, 0.24);
      }
      for (const y of [3.09, 6.18, 9.27]) {
        const w = Math.sqrt(Math.max(0, W.r ** 2 - (W.y + y - W.c) ** 2));
        g.box(0, W.y + y - 0.06, 0, 2 * w, 0.12, 0.2);
      }
      g.solid(true);
      // three small oval openings over it
      for (const x of [-4.6, 0, 4.6]) {
        const y = out.c + Math.sqrt((out.r - 1.75) ** 2 - x * x);
        g.at(x, y, 0.68, 0, 1, (g) => {
          g.roll((-x / out.r) * 57.3).ink('paint', STONE, { age: 0.3 }).push().tilt(90).size(1.35, 1, 0.8).round([[0.62, 0], [0.62, 0.14], [0.44, 0.14], [0.44, 0]], 20).pop(); // prettier-ignore
          g.ink('room', 0x2a241e)
            .push()
            .tilt(90)
            .size(1.35, 1, 0.8)
            .round(
              [
                [0.45, 0.02],
                [0, 0.03],
              ],
              20,
            )
            .pop();
        });
      }
    }
    // the clock hangs in the top of the window, one face for the street, one for the hall
    const y = W.y + W.rise - 1.75;
    g.at(0, y, 0.42, 0, 1, (g) => dial(g, 1.7, { hour: 18.05 }));
    g.at(0, y, -0.42, 180, 1, (g) => dial(g, 1.7, { hour: 18.05 }));
    if (g.fine)
      g.ink('metal', GREEN)
        .box(0, y + 0.7, 0, 0.14, 1, 0.14)
        .box(0, y - 0.7, 0, 1.4, 1.4, 0.7);
    // below it: five doorways into the hall
    g.at(0, 0, 0.55, 0, 1, (g) => wall(g, 2 * HALL.x + 1, W.y - 0.2, 1, [-15.4, -7.7, 0, 7.7, 15.4].map((x) => ({ x, y: 0, w: 4.4, h: 5, arch: 0.5 })), { mat: 'paint', colour: CREAM, o: { age: 0.3, glow: 0.5 } })); // prettier-ignore
    if (g.fine)
      for (const x of [-11.55, -3.85, 3.85, 11.55]) {
        g.ink('teak', 0x5a3a24, { age: 0.3, q: 1 }).box(x, F, -0.52, 3, 1.5, 0.08);
        g.ink('paint', STONE, { age: 0.3 }).box(x, F + 1.5, -0.55, 3.2, 0.1, 0.16);
      }
  });
}
// ---- the colonnade ----
function colonnade(P) {
  P.part('colonnade', { near: 240 }, (g) => {
    const slab = (y, h, o, inset = 0) => {
      g.box(0, y, D / 2 + 0.3, 2 * X - inset, h, D - 0.6 + o, { under: true });
      g.box(0, y, D + 1.25, 14 + o, h, 2.5 + o, { under: true });
    };
    g.ink('terrazzo', 0xb9a98a, { age: 0.4 })
      .box(0, 0, D / 2 + 0.2, 2 * X, F, D - 0.4)
      .box(0, 0, D + 1.2, 14, F, 2.6);
    for (const [k, h] of [[0, 0.3], [1, 0.15]]) // prettier-ignore
      g.ink('granite', 0x9a948a, { age: 0.5 }).box(0, 0, D + 0.18 + k * 0.36, 2 * X + 0.4 + k * 0.7, h, 0.36).box(0, 0, D + 2.68 + k * 0.36, 14.4 + k * 0.7, h, 0.36); // prettier-ignore
    // the roof is a terrace: beam, slab, cornice
    g.ink('paint', CREAM, { age: 0.4, glow: 0.6 });
    g.box(0, 5, D - 0.7, 2 * X, 0.7, 0.8, { under: true }).box(0, 5, D + 1.8, 14, 0.7, 0.8, { under: true });
    slab(5.7, 0.35, 0.4);
    slab(6.02, 0.2, 1);
    g.box(0, 7.02, D, 2 * X, 0.14, 0.32, { under: true }).both((g) => g.box(X - 0.2, 7.02, D / 2, 0.32, 0.14, D, { under: true })); // prettier-ignore
    if (!g.fine) g.box(0, 6.2, D, 2 * X, 0.85, 0.1);
    // the middle steps forward and carries the name
    g.box(0, 6.2, D + 2.3, 14, 1.25, 0.5, { under: true }).box(0, 7.45, D + 2.3, 14.6, 0.2, 0.9, { under: true });
    g.at(0, 6.3, D + 2.57, 0, 1, (g) => P.sign(g, ['สถานีกรุงเทพ', 'BANGKOK STATION'], 9, 1.05, { back: 0xeadfc6, ink: 0x3a2a1c, night: 0.5, frame: false })); // prettier-ignore
  });
  const cols = [],
    rail = [];
  for (let i = 0; i < 12; i++) for (const e of [-0.6, 0.6]) cols.push([(i - 5.5) * 6 + e, F, D - 0.7, 0, 1]);
  for (const x of [-6.2, -2.6, 2.6, 6.2]) for (const e of [-0.45, 0.45]) cols.push([x + e, F, D + 1.8, 0, 1]);
  for (let x = -X + 0.4; x < X; x += 0.42) if (Math.abs(x) > 7.2) rail.push([x, 6.2, D, 0, 0.82]);
  P.copies('columns', { near: 160 }, (g) => column(g, 0.34, 4.6, { mat: 'paint', colour: 0xf1e8d4, o: { age: 0.3 }, lotus: false }).ink('paint', 0xf1e8d4, { age: 0.3 }).box(0, 4.4, 0, 0.9, 0.18, 0.9, { under: true }), cols); // prettier-ignore
  P.copies('balusters', { near: 45, far: 170, solid: false }, (g) => g.ink('paint', CREAM, { age: 0.4 }).round([[0.09, 0], [0.13, 0.3], [0.06, 0.7], [0.1, 1]], 6), rail); // prettier-ignore
  for (let i = 0; i < 6; i++) P.lamp((i - 2.5) * 11, 4.4, D / 2, 0.9, 0xffd9a0);
  const posts = [-28, -17, 17, 28];
  for (const x of posts) P.lamp(x, 3.4, D + 3.6, 0.8);
  P.copies('posts', { near: 90 }, (g) => lampPost(g, 3.4), posts.map((x) => [x, 0, D + 3.6, 0, 1])); // prettier-ignore
  P.copies('pots', { near: 60 }, (g) => pot(g, 0.8), [-21, -15, 15, 21, 27].map((x) => [x, F, D - 0.75, 0, 1])); // prettier-ignore
}
// ---- offices: two storeys, tall windows, a flat parapet ----
function offices(g, x0, x1, z0, z1) {
  const h = 11,
    o = { mat: 'paint', colour: CREAM, o: { age: 0.42, glow: 0.35 } },
    side = (l, x, z, turn) =>
      g.at(x, 0, z, turn, 1, (g) => {
        const n = Math.max(1, Math.round(l / 3.4)),
          H = [];
        for (let i = 0; i < n; i++) {
          const q = -l / 2 + ((i + 0.5) * l) / n;
          H.push({ x: q, y: 7.1, w: 1.35, h: 2.4, arch: 1 }, { x: q, y: 1.25, w: 1.5, h: 2.9, arch: 0.6 });
        }
        wall(g, l, h, 0.4, H, o);
        for (const q of H) g.ink('glass', 0x5a6a62, { p: 0.4 }).quad([q.x - q.w / 2, q.y, -0.22], [q.x + q.w / 2, q.y, -0.22], [q.x + q.w / 2, q.y + q.h, -0.22], [q.x - q.w / 2, q.y + q.h, -0.22]); // prettier-ignore
        if (!g.fine) return;
        g.ink('paint', GREEN, { age: 0.4 });
        for (const q of H) g.box(q.x, q.y, -0.18, 0.07, q.h, 0.06).box(q.x, q.y + q.h * 0.58, -0.18, q.w, 0.07, 0.06);
        g.ink('paint', STONE, { age: 0.4 }).box(0, 6.05, 0.08, l + 0.2, 0.34, 0.3, { under: true });
        for (const q of H) g.box(q.x, q.y - 0.16, 0.07, q.w + 0.4, 0.16, 0.2, { under: true });
      });
  const xm = (x0 + x1) / 2,
    zm = (z0 + z1) / 2,
    w = x1 - x0,
    l = z1 - z0;
  side(w, xm, z1, 0);
  side(w, xm, z0, 180);
  xm > 0 ? side(l, x1, zm, 90) : side(l, x0, zm, 270);
  g.ink('concrete', 0xa8a294, { age: 0.7 }).box(xm, h - 0.35, zm, w - 0.7, 0.3, l - 0.7);
  g.ink('paint', STONE, { age: 0.45, glow: 0.4 });
  for (const [y, e, t] of [[h - 0.1, 0.45, 0.35], [h + 0.25, 0.1, 0.6]]) // prettier-ignore
    g.box(xm, y, z1 + e - 0.3, w + 2 * e, t, 0.6, { under: true }).box(xm, y, z0 - e + 0.3, w + 2 * e, t, 0.6, { under: true }).box(x0 - e + 0.3, y, zm, 0.6, t, l + 2 * e, { under: true }).box(x1 + e - 0.3, y, zm, 0.6, t, l + 2 * e, { under: true }); // prettier-ignore
}
// ---- the low wing with the lost property room ----
function wing(P) {
  const x0 = -50,
    x1 = -34.4,
    xm = (x0 + x1) / 2,
    l = x1 - x0,
    h = 4.7,
    y = 0.15,
    o = { mat: 'paint', colour: CREAM, o: { age: 0.45, glow: 0.4 } };
  P.part('wing', { near: 200 }, (g) => {
    g.ink('tiles', 0x9c6a50, { age: 0.5 }).box(xm, 0, LOW - 5, l, y, 17.2);
    g.at(xm, y, LOW, 0, 1, (g) => {
      const q = HATCH - xm,
        H = [{ x: q, y: 0.95, w: 3.2, h: 1.75 }, { x: q - 5.2, y: 1, w: 1.5, h: 2 }, { x: q + 4.6, y: 0, w: 1.1, h: 2.3 }]; // prettier-ignore
      wall(g, l, h, 0.35, H, { ...o, inside: ['paint', 0xb9c4a8, { age: 0.45 }] });
      g.ink('teak', 0x4f6a5c, { age: 0.4, q: 0 }).box(H[2].x, 0, -0.2, 1.1, 2.3, 0.06);
      g.ink('glass', 0x5a6a62, { p: 0.6 }).box(H[1].x, 1, -0.2, 1.5, 2, 0.02);
      if (g.fine) g.ink('teak', 0x4f6a5c, { age: 0.4 }).box(H[1].x, 1, -0.16, 0.07, 2, 0.06).box(H[1].x, 2.2, -0.16, 1.5, 0.07, 0.06); // prettier-ignore
    });
    g.at(x0, y, LOW - 6.5, 270, 1, (g) => wall(g, 13, h, 0.35, [-4, 0, 4].map((x) => ({ x, y: 1, w: 1.5, h: 2 })), o)); // prettier-ignore
    g.at(xm, y, LOW - 13, 180, 1, (g) => wall(g, l, h, 0.35, [], o));
    g.at(x1, y, LOW - 6.5, 90, 1, (g) => wall(g, 13, h, 0.35, [], o));
    // a tiled roof with a low pitch
    const e = 0.7,
      r = 2.5;
    g.ink('pantile', 0x9a5038, { age: 0.6 });
    g.quad([x0 - e, h + 0.1, LOW + e], [x1 + e, h + 0.1, LOW + e], [x1 - 3, h + r, LOW - 6.5], [x0 + 3, h + r, LOW - 6.5]);
    g.quad([x1 + e, h + 0.1, LOW - 13 - e], [x0 - e, h + 0.1, LOW - 13 - e], [x0 + 3, h + r, LOW - 6.5], [x1 - 3, h + r, LOW - 6.5]); // prettier-ignore
    g.tri([x1 + e, h + 0.1, LOW + e], [x1 + e, h + 0.1, LOW - 13 - e], [x1 - 3, h + r, LOW - 6.5]);
    g.tri([x0 - e, h + 0.1, LOW - 13 - e], [x0 - e, h + 0.1, LOW + e], [x0 + 3, h + r, LOW - 6.5]);
    g.ink('teak', 0x5a3c26, { age: 0.5 }).box(xm, h - 0.05, LOW - 6.5, l + 2 * e, 0.14, 13 + 2 * e, { under: true });
  });
  P.part('lost property', { near: 120, close: 30 }, (g) => {
    g.push().move(HATCH, y, LOW - 0.4);
    // the awning before it, on brackets
    g.ink('iron', 0x6f8a78, { age: 0.55 }).quad([-4.4, 2.75, 3], [4.4, 2.75, 3], [4.4, 3.5, 0.4], [-4.4, 3.5, 0.4]);
    if (g.fine) {
      g.ink('teak', 0x5a3c26, { age: 0.4 }).solid(false).box(0, 2.6, 2.95, 8.9, 0.13, 0.08);
      for (const x of [-4.2, -1.95, 1.95, 4.2]) g.beam([x, 2.66, 2.9], [x, 3.42, 0.4], 0.07, 0.1).beam([x, 1.95, 0.44], [x, 2.7, 2.1], 0.06, 0.08); // prettier-ignore
      g.solid(true);
    }
    // the room: walls, ceiling
    g.ink('paint', 0xb9c4a8, { age: 0.45 });
    g.quad([-3.5, 0, -5.2], [3.5, 0, -5.2], [3.5, 3.6, -5.2], [-3.5, 3.6, -5.2]);
    g.quad([-3.5, 0, 0], [-3.5, 0, -5.2], [-3.5, 3.6, -5.2], [-3.5, 3.6, 0]).quad([3.5, 0, -5.2], [3.5, 0, 0], [3.5, 3.6, 0], [3.5, 3.6, -5.2]); // prettier-ignore
    g.quad([-3.5, 3.6, -5.2], [3.5, 3.6, -5.2], [3.5, 3.6, 0], [-3.5, 3.6, 0]);
    // the counter goes right through the wall
    g.ink('teak', 0x7a4a28, { age: 0.2, q: 1 }).box(0, 0.9, 0.25, 3.5, 0.07, 1, { under: true }).box(0, 0, 0.2, 3.2, 0.9, 0.34);
    if (g.fine) {
      g.ink('teak', 0x5e3820, { age: 0.3 });
      for (let i = 0; i < 5; i++) g.box(-1.28 + i * 0.64, 0.12, 0.38, 0.5, 0.66, 0.03);
      for (const x of [-1.66, 1.66]) g.box(x, 0.95, 0.42, 0.14, 1.8, 0.1);
      g.box(0, 2.68, 0.42, 3.6, 0.14, 0.12);
    }
    // the shutter, up
    g.ink('iron', 0x5d7468, { p: 1, age: 0.4 }).box(0, 2.42, 0.22, 3.1, 0.3, 0.26, { under: true });
    // shelves on three sides, and what nobody came for
    const r = dice(77),
      T = [0x8a5a3a, 0x3f5f7a, 0xa03c30, 0xc9a24a, 0x4c6a4a, 0x6a5078, 0xd8cdb6, 0x2c2a2a];
    const shelf = (g, l) => {
      for (let s = 0; s < 4; s++) {
        g.ink('teak', 0x5a3c26, { age: 0.5 }).box(0, 0.3 + s * 0.78, 0, l, 0.05, 0.7, { under: true });
        if (g.fine)
          for (let x = -l / 2 + 0.15; x < l / 2 - 0.3;) {
            const w = 0.18 + r() * 0.5, d = 0.14 + r() * 0.46, k = r(), c = T[(r() * T.length) | 0], y = 0.35 + s * 0.78; // prettier-ignore
            if (k > 0.12) {
              g.ink(k > 0.8 ? 'cloth' : k > 0.5 ? 'bamboo' : 'paint', k > 0.5 && k <= 0.8 ? undefined : c, { age: 0.5 });
              if (k > 0.72)
                g.at(x + w / 2, y, 0.05, 0, 1, (g) => g.round([[w * 0.42, 0], [w * 0.5, d * 0.4], [w * 0.3, d * 0.9], [0, d]], 8)); // prettier-ignore
              else {
                g.box(x + w / 2, y, 0, w, d, 0.2 + r() * 0.3);
                // a suitcase has a handle and two straps
                if (g.close && k < 0.4) g.ink('plain', 0x2a1c12).box(x + w * 0.25, y, 0, 0.03, d + 0.01, 0.52).box(x + w * 0.75, y, 0, 0.03, d + 0.01, 0.52); // prettier-ignore
              }
              // every thing has its paper tag
              if (g.close) g.ink('plain', 0xf0e4c0).box(x + w / 2, y + 0.02, 0.33, 0.07, 0.1, 0.005);
            }
            x += w + 0.04 + r() * 0.1;
          }
      }
    };
    g.at(0, 0, -4.8, 0, 1, (g) => shelf(g, 6.8));
    g.at(-3.1, 0, -2.4, 90, 1, (g) => shelf(g, 3.6));
    g.at(3.1, 0, -2.4, 270, 1, (g) => shelf(g, 3.6));
    if (g.fine) {
      // umbrellas in a drum, the ledger, the telephone, a radio, a clock that is right
      g.ink('metal', 0x44504a, { age: 0.5 }).at(-2.2, 0, 0.9, 0, 1, (g) => g.round([[0.26, 0], [0.26, 0.6], [0.24, 0.6], [0.24, 0.1]], 12)); // prettier-ignore
      for (let i = 0; i < 9; i++) g.ink('cloth', T[i % 8], { age: 0.4 }).beam([-2.2 + (r() - 0.5) * 0.3, 0.1, 0.9 + (r() - 0.5) * 0.3], [-2.2 + (r() - 0.5) * 0.6, 0.95 + r() * 0.2, 0.9 + (r() - 0.5) * 0.6], 0.06, 0.06); // prettier-ignore
      g.ink('plain', 0xf0e8d2).box(-0.55, 0.985, 0.2, 0.5, 0.03, 0.36).ink('plain', 0x5a2a24).box(-0.55, 0.97, 0.2, 0.54, 0.018, 0.4); // prettier-ignore
      g.ink('plain', 0x1f2422).box(1.15, 0.97, 0.1, 0.24, 0.1, 0.22).box(1.15, 1.08, 0.1, 0.3, 0.05, 0.07);
      g.ink('teak', 0x8a4a24, { age: 0.2 }).box(1.45, 0.97, -0.1, 0.34, 0.24, 0.16).ink('lamp', 0xffb050, { p: 1 }).box(1.5, 1.09, -0.015, 0.16, 0.05, 0.01); // prettier-ignore
      g.ink('bronze', 0xb08a3a).at(0.3, 0.97, 0.45, 0, 1, (g) => g.round([[0.07, 0], [0.065, 0.02], [0.04, 0.05], [0.012, 0.06], [0.012, 0.08], [0, 0.085]], 12)); // prettier-ignore
      g.at(2.2, 3.05, -5.15, 0, 1, (g) => dial(g, 0.6, { hour: 18.05, night: false }));
    }
    g.ink('lamp', 0xffd9a0, { p: 1 }).box(0, 3.4, -2, 1.3, 0.08, 0.14, { under: true });
    // a lamp with a tin shade under the awning
    g.ink('metal', 0x2f4a40, { age: 0.3 }).at(0, 2.62, 1.5, 0, 1, (g) => g.round([[0.26, 0], [0.09, 0.14], [0.03, 0.2], [0.015, 0.6]], 14)); // prettier-ignore
    g.ink('lamp', 0xffd9a0, { p: 1 }).ball(0, 2.6, 1.5, 0.08);
    g.at(0, 3.42, 0.45, 0, 1, (g) => P.sign(g, ['ของหาย ได้คืน', 'LOST PROPERTY'], 3.6, 0.85, { back: 0x2f4a40, ink: 0xf3e4bc, night: 0.7 })); // prettier-ignore
    g.pop();
  });
  P.lamp(HATCH, y + 3.2, LOW - 2.8, 0.42, 0xffcf92);
  P.lamp(HATCH, y + 2.6, LOW + 1.1, 0.4, 0xffc07a);
  P.copies('waiting', { near: 60 }, (g) => bench(g, 1.9, 'teak', 0x7a4e2c), [[HATCH - 4.6, y, LOW + 0.6, 0, 1], [HATCH + 2.9, y, LOW + 0.6, 0, 1]]); // prettier-ignore
}
// ---- floors, tracks ----
const LINE = [-12.6, -9.1], // here trains run: their rails come from js/th/transit (HUA in its lines.js)
  TRACKS = [9.3, 12.3];
function floors(P) {
  P.part('floor', { near: 220 }, (g) => {
    // dark, polished, with bands of white: one row for each arch
    g.ink('terrazzo', 0x6a5a4c, { age: 0.12 }).box(0, 0, -36, 2 * HALL.x + 0.2, F, 72);
    if (g.fine) {
      g.ink('terrazzo', 0xe6dcc6, { age: 0.12 }).solid(false);
      for (let i = 0; i < 12; i++) g.flat([[-19.9, -3.15 - i * 6], [-19.9, -2.85 - i * 6], [19.9, -2.85 - i * 6], [19.9, -3.15 - i * 6]], F + 0.004); // prettier-ignore
      for (const x of [-18, -12, -6, 0, 6, 12, 18]) g.flat([[x - 0.15, -70], [x - 0.15, -1], [x + 0.15, -1], [x + 0.15, -70]], F + 0.006); // prettier-ignore
      g.solid(true);
    }
    // platforms and the tracks between them
    for (const [x, w, z] of [
      [0, 15, -111],
      [-18, 7.6, -111],
      [18, 7.6, -111],
    ]) {
      // prettier-ignore
      g.ink('concrete', 0xa39a88, { age: 0.45 }).box(x, 0, z, w, F, 78.2);
      g.ink('paint', 0xe0b428, { age: 0.4 }).solid(false);
      for (const e of x ? [-Math.sign(x)] : [-1, 1]) {
        const q = x + e * (w / 2 - 0.55);
        g.flat(
          [
            [q - 0.07, -149],
            [q - 0.07, -77],
            [q + 0.07, -77],
            [q + 0.07, -149],
          ],
          F + 0.008,
        );
      }
      g.solid(true);
    }
    g.ink('gravel', 0x7f776a, { age: 0.6 }).both((g) => g.box(10.85, 0, -111, 6.7, 0.05, 78));
    for (const x of [...LINE, ...TRACKS]) {
      if (x > 0) g.ink('steel', 0x9a948c, { age: 0.4 })
        .box(x - 0.5, 0.05, -111, 0.07, 0.13, 78)
        .box(x + 0.5, 0.05, -111, 0.07, 0.13, 78);
      if (!g.fine) continue;
      // buffers
      g.ink('paint', 0xb8281c, { age: 0.4 }).box(x, 0.75, -77.2, 2, 0.34, 0.3, { under: true }).ink('metal', 0x3c4240).box(x - 0.6, 0, -77, 0.16, 0.85, 0.6).box(x + 0.6, 0, -77, 0.16, 0.85, 0.6); // prettier-ignore
    }
    g.ink('concrete', 0x9a9282, { age: 0.5 }).box(0, 0, 13, 100, 0.03, 4.4);
  });
  // out under the sky: the yard, where the tracks draw together
  P.part('yard', { near: 260 }, (g) => {
    g.ink('gravel', 0x7f776a, { age: 0.7 }).box(-10, 0, -242, 74, 0.05, 184);
    g.ink('steel', 0x9a948c, { age: 0.5 }).solid(false);
    const line = (x0, x1) => {
      for (const e of [-0.5, 0.5])
        for (let k = 0, n = g.fine ? 8 : 2; k < n; k++) {
          const at = (t) => [x0 + (x1 - x0) * t * t * (3 - 2 * t) + e, 0.12, -150 - 184 * t];
          g.beam(at(k / n), at((k + 1) / n), 0.07, 0.13);
        }
    };
    for (const [a, b] of [[9.3, -3.6], [12.3, 0.8], [-28, -16.8], [-34.2, -21.2], [-38.8, -25.6], [-45, -30]]) line(a, b); // prettier-ignore
    g.solid(true);
    // signals, green for nobody
    if (g.fine)
      for (const [x, z] of [
        [-10.8, -158],
        [10.8, -158],
        [-2, -230],
      ]) {
        g.ink('metal', 0x3c4240)
          .box(x, 0, z, 0.14, 4.6, 0.14)
          .box(x, 3.6, z + 0.1, 0.36, 0.95, 0.2);
        g.ink('lamp', 0x3cff8a, { p: 1 })
          .ball(x, 4.3, z + 0.22, 0.09)
          .ink('lamp', 0x401008)
          .ball(x, 3.85, z + 0.22, 0.09);
      }
  });
  P.copies('sleepers', { near: 50, far: 150, solid: false }, (g) => g.ink('teak', 0x4a3c30, { age: 0.8 }).box(0, 0.03, 0, 2, 0.06, 0.24), TRACKS.flatMap((x) => Array.from({ length: 58 }, (_, i) => [x, 0, -79 - i * 1.2, 0, 1]))); // prettier-ignore
}
// ---- the long walls of the hall: shops below, a gallery with a rail, louvred windows; the arcades of the shed ----
function sides(P) {
  const bay = (g) => {
    // 6 m wide, its face at z = 0
    wall(g, 6, 8.7, 0.5, [{ x: 0, y: F, w: 4.4, h: 2.75 }, { x: -1.5, y: 5.1, w: 1.7, h: 2.5, arch: 0.4 }, { x: 1.5, y: 5.1, w: 1.7, h: 2.5, arch: 0.4 }], { mat: 'paint', colour: 0xe6dabd, o: { age: 0.25, glow: 0.3 } }); // prettier-ignore
    if (!g.fine) return;
    g.ink('paint', GREEN, { age: 0.3 });
    for (const x of [-1.5, 1.5]) {
      g.quad([x - 0.85, 5.1, -0.3], [x + 0.85, 5.1, -0.3], [x + 0.85, 7.6, -0.3], [x - 0.85, 7.6, -0.3]);
      for (let i = 0; i < (g.close ? 14 : 7); i++) g.box(x, 5.15 + (i * 2.4) / (g.close ? 14 : 7), -0.2, 1.65, 0.05, 0.16);
      g.box(x, 5.1, -0.18, 0.08, 2.5, 0.2);
    }
    // the gallery
    g.ink('paint', STONE, { age: 0.25 }).box(0, 3.55, 0.55, 6, 0.22, 1.1, { under: true });
    g.ink('metal', GREEN, { age: 0.3 }).solid(false).box(0, 4.68, 1.03, 6, 0.06, 0.08);
    for (let i = 0; i < 20; i++) g.box(-2.85 + i * 0.3, 3.77, 1.03, 0.025, 0.92, 0.025);
    g.solid(true);
    g.ink('paint', STONE, { age: 0.25 }).box(3, 0, 0.1, 0.55, 8.7, 0.25);
    for (const x of [-2.75, 2.75]) g.beam([x, 2.9, 0.05], [x, 3.55, 0.8], 0.12, 0.12);
  };
  const rows = [];
  for (let i = 0; i < 11; i++) rows.push([HALL.x, 0, -3 - i * 6, 270, 1], [-HALL.x, 0, -3 - i * 6, 90, 1]);
  P.copies('bays', { near: 200, close: 24, solid: true }, bay, rows);
  P.copies('arcade', { near: 200, solid: true }, (g) => wall(g, 8.4, 4.9, 0.55, [{ x: 0, y: 0, w: 5.8, h: 3.9, arch: 0.5 }], { mat: 'paint', colour: CREAM, o: { age: 0.45 } }), Array.from({ length: 10 }, (_, i) => i).flatMap((i) => [[SHED.x, 0, -70.2 - i * 8.4, 90, 1], [-SHED.x, 0, -70.2 - i * 8.4, 270, 1]])); // prettier-ignore
  // low rooms along both sides, behind the shops
  P.part('aisles', { near: 180 }, (g) => {
    for (const s of [-1, 1]) {
      const x = s * 24,
        l = HALL.l - 24;
      g.at(x, 0, -45, s * 90, 1, (g) => {
        wall(g, l, 3.5, 0.3, Array.from({ length: 10 }, (_, i) => ({ x: (i - 4.5) * 4.1, y: 1.1, w: 1.2, h: 1.5 })), { mat: 'paint', colour: CREAM, o: { age: 0.5, glow: 0.3 } }); // prettier-ignore
        if (g.fine)
          for (let i = 0; i < 10; i++) g.ink('paint', GREEN, { age: 0.4 }).box((i - 4.5) * 4.1, 1.1, -0.18, 1.2, 1.5, 0.05);
      });
      g.ink('paint', CREAM, { age: 0.5 }).box(s * 22.3, 0, -65.85, 3.4, 3.5, 0.3);
      const q = [[x + s * 0.6, 3.3, -24], [x + s * 0.6, 3.3, -66.4], [s * 20.9, 4.7, -66.4], [s * 20.9, 4.7, -24]]; // prettier-ignore
      g.ink('pantile', 0x9a5038, { age: 0.6 }).quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]));
    }
  });
  P.part('shops', { near: 90, close: 26 }, (g) => {
    const names = [['กาแฟ โบราณ', 'COFFEE'], ['ข้าวแกง', 'RICE & CURRY'], ['หนังสือ', 'BOOKS'], ['ตัดผม', 'BARBER'], ['ขนม', 'SWEETS'], ['นาฬิกา', 'WATCHES'], ['ผลไม้', 'FRUIT'], ['ฝากของ', 'LEFT LUGGAGE'], ['ไปรษณีย์', 'POST'], ['ยาดม', 'PHARMACY']]; // prettier-ignore
    const r = dice(1916),
      T = [0xa03c30, 0xc9a24a, 0x4c6a4a, 0x3f5f7a, 0xd8cdb6, 0xb8683a];
    for (let i = 0; i < 10; i++) {
      const left = i < 5,
        z = -9 - (i % 5) * 12 + (left ? 0 : -0);
      g.at(left ? -HALL.x : HALL.x, F, z, left ? 90 : 270, 1, (g) => {
        // a lit room, two metres deep, with goods in it
        g.ink('paint', 0xd9c79c, { age: 0.3 }).quad([-2.2, 0, -2.4], [2.2, 0, -2.4], [2.2, 2.75, -2.4], [-2.2, 2.75, -2.4]).quad([-2.2, 0, -0.5], [-2.2, 0, -2.4], [-2.2, 2.75, -2.4], [-2.2, 2.75, -0.5]).quad([2.2, 0, -2.4], [2.2, 0, -0.5], [2.2, 2.75, -0.5], [2.2, 2.75, -2.4]); // prettier-ignore
        g.ink('lamp', 0xffe0a8, { p: 1 }).box(0, 2.66, -1.4, 2.4, 0.06, 0.16);
        g.ink('teak', 0x6a4228, { age: 0.3, q: 1 }).box(0, 0, -0.75, 3.4, 0.95, 0.55);
        if (g.fine)
          for (let s = 0; s < 3; s++) {
            g.ink('teak', 0x5a3c26).box(0, 0.7 + s * 0.6, -2.2, 4.2, 0.04, 0.35);
            for (let x = -2; x < 1.9; x += 0.16 + r() * 0.2) g.ink('paint', T[(r() * 6) | 0]).box(x, 0.74 + s * 0.6, -2.2, 0.14, 0.16 + r() * 0.3, 0.2); // prettier-ignore
          }
        if (g.close)
          for (let x = -1.5; x < 1.5; x += 0.3) g.ink('glaze', T[(r() * 6) | 0]).box(x, 0.95, -0.75, 0.2, 0.1 + r() * 0.2, 0.3);
        g.at(0, 2.78, 0.06, 0, 1, (g) => P.sign(g, names[i], 4, 0.6, { back: i % 2 ? 0x2f4a40 : 0x5a2a20, ink: 0xf3e4bc, night: 0.6 })); // prettier-ignore
      });
    }
    // between them the windows where tickets are sold
    for (let i = 0; i < 10; i++) {
      const left = i < 5,
        z = -15 - (i % 5) * 12;
      g.at(left ? -HALL.x : HALL.x, F, z, left ? 90 : 270, 1, (g) => {
        g.ink('teak', 0x6f4528, { age: 0.3, q: 1 }).box(0, 0, -0.3, 4.4, 1.02, 0.3).box(0, 2.2, -0.3, 4.4, 0.55, 0.3);
        g.ink('room', 0xa07a48).quad([-2.2, 1, -0.42], [2.2, 1, -0.42], [2.2, 2.3, -0.42], [-2.2, 2.3, -0.42]);
        if (g.fine) {
          g.ink('bronze', 0x9a7a3a);
          for (let x = -2.1; x <= 2.1; x += 0.14) g.box(x, 1.02, -0.22, 0.018, 1.18, 0.018);
          g.ink('teak', 0x5a3820, { q: 1 }).box(0, 1, -0.1, 4.4, 0.06, 0.4);
        }
        for (const e of [-1.1, 1.1]) g.at(e, 2.24, -0.13, 0, 1, (g) => P.sign(g, String(2 * i + (e > 0 ? 2 : 1)), 0.6, 0.45, { back: 0x2f4a40, ink: 0xf3e4bc, night: 0.4 })); // prettier-ignore
      });
    }
  });
}
// ---- the far end: the amber fan, and what lies beyond ----
function far(P) {
  P.part('fan', { near: 260 }, (g) => {
    const n = g.fine ? 30 : 12;
    g.ink('plain', 0xd99a3a, { p: 1 }).plate([[-S.x, S.y], ...arc(S, n, 0, true).slice(1, -1), [S.x, S.y]], -SHED.end, 0.02, { rim: false }); // prettier-ignore
    g.ink('paint', 0x6a5a48, { age: 0.4 }).plate([[SKIN.x, S.y - 0.6], ...arc(SKIN, n, -0.3), [-SKIN.x, S.y - 0.6]], -SHED.end, 0.5, { holes: [[[-S.x, S.y], ...arc(S, n, 0, true).slice(1, -1), [S.x, S.y]]] }); // prettier-ignore
    // more tracks outside on the left, under plain canopies
    for (const x of [-31, -42]) {
      g.ink('concrete', 0xa39a88, { age: 0.6 }).box(x, 0, -112, 4.6, F, 74);
      g.ink('iron', 0xa8a294, { age: 0.55 }).quad([x - 3.6, 4.4, -75], [x, 5.1, -75], [x, 5.1, -149], [x - 3.6, 4.4, -149]).quad([x, 5.1, -75], [x + 3.6, 4.4, -75], [x + 3.6, 4.4, -149], [x, 5.1, -149]); // prettier-ignore
      if (g.fine) for (let i = 0; i < 9; i++) g.ink('metal', GREEN, { age: 0.4 }).box(x, F, -79 - i * 8.4, 0.2, 4.4, 0.2).beam([x - 3.3, 4.4, -79 - i * 8.4], [x + 3.3, 4.4, -79 - i * 8.4], 0.12, 0.16); // prettier-ignore
    }
  });
}
// ---- what stands about ----
function furniture(P) {
  P.part('board', { near: 160 }, (g) => {
    // the board, across the way to the platforms
    g.ink('metal', GREEN, { age: 0.3 }).both((g) => g.box(6.2, F, -60, 0.26, 9.4, 0.26));
    g.box(0, 9.5, -60, 12.8, 0.2, 0.3).box(0, 5.2, -60, 12.8, 0.2, 0.3);
    g.at(0, 5.4, -59.8, 0, 1, (g) => P.sign(g, ['ขาออก  DEPARTURES', 'ตะวันออก  อรัญประเทศ  Aranyaprathet', 'ชายทะเล  พัทยา  Pattaya', 'เหนือ อีสาน ใต้  ที่สถานีกลางกรุงเทพอภิวัฒน์', 'North, north-east, south: Krung Thep Aphiwat'], 12, 4, { back: 0x1d2a26, ink: 0xf2d27a, night: 0.8 })); // prettier-ignore
    g.at(0, 5.4, -60.2, 180, 1, (g) => P.sign(g, ['ยินดีต้อนรับสู่กรุงเทพ', 'WELCOME TO BANGKOK'], 12, 4, { back: 0x1d2a26, ink: 0xf2d27a, night: 0.8 })); // prettier-ignore
    // the gates to the platforms
    if (g.fine) {
      g.ink('metal', GREEN, { age: 0.4 });
      for (let x = -20; x <= 20; x += 0.24) if (Math.abs(Math.abs(x) - 4) > 2.2 && Math.abs(Math.abs(x) - 16) > 2) g.box(x, F, -66, 0.03, 1.25, 0.03); // prettier-ignore
      for (const [a, b] of [[-20.3, -18], [-14, -6.2], [-1.8, 1.8], [6.2, 14], [18, 20.3]]) g.box((a + b) / 2, F + 1.2, -66, b - a, 0.06, 0.08).box((a + b) / 2, F + 0.15, -66, b - a, 0.05, 0.06); // prettier-ignore
    }
  });
  const rows = [],
    seats = [];
  // benches in four blocks, a wide way free in the middle, where the light falls
  for (let i = 0; i < 6; i++) for (const x of [-14.2, -9.6, 9.6, 14.2]) rows.push([x, F, -12 - i * 3 - (i > 2 ? 5 : 0), 180, 1]);
  rows.forEach((r, i) => i % 3 !== 1 && seats.push([r[0] + ((i * 7) % 5) * 0.5 - 1, F + 0.46, r[2] - 0.02, 180]));
  P.copies('benches', { near: 90, close: 20 }, (g) => {
    g.ink('teak', COPY, { age: 0.25, q: 1 });
    for (let i = 0; i < 4; i++) g.box(0, 0.42, -0.16 + i * 0.12, 3.6, 0.04, 0.1);
    for (let i = 0; i < 3; i++) g.box(0, 0.58 + i * 0.13, -0.3 - i * 0.03, 3.6, 0.09, 0.03);
    g.ink('metal', 0x2c3a34, { age: 0.3 });
    for (const x of [-1.65, 0, 1.65]) g.box(x, 0, -0.2, 0.05, 0.42, 0.05).box(x, 0, 0.2, 0.05, 0.42, 0.05).box(x, 0.38, 0, 0.05, 0.05, 0.46).beam([x, 0.4, -0.26], [x, 0.98, -0.38], 0.05, 0.05); // prettier-ignore
  }, rows.map((r) => [...r, 0x8a5730])); // prettier-ignore
  P.seat(seats);
  // somebody's things beside the benches, and a barrow with three suitcases nobody pushes
  const r = dice(25061916);
  P.copies('luggage', { near: 40, far: 90 }, (g) => { g.ink('teak', COPY, { age: 0.4, q: 1 }).box(0, 0, 0, 0.62, 0.44, 0.24); g.ink('plain', 0x2a1c12).box(-0.17, 0, 0, 0.03, 0.45, 0.25).box(0.17, 0, 0, 0.03, 0.45, 0.25).box(0, 0.44, 0, 0.16, 0.04, 0.03); }, Array.from({ length: 16 }, (_, i) => { const b = rows[(i * 5) % rows.length]; return [b[0] + (i % 2 ? 2 : -2), F, b[2] + 0.2, r() * 60, 0.8 + r() * 0.4, [0x8a5a3a, 0x5a2a24, 0x3f5f7a, 0x6a5a3a][i % 4]]; })); // prettier-ignore
  P.part('barrow', { near: 60, close: 20 }, (g) =>
    g.at(5.4, F, -21, 24, 1, (g) => {
      g.ink('teak', 0x6a4a30, { age: 0.5, q: 1 }).box(0, 0.42, 0, 0.9, 0.06, 1.9).ink('metal', GREEN, { age: 0.4 });
      for (const x of [-0.42, 0.42]) g.at(x, 0.28, 0.35, 90, 1, (g) => g.tilt(90).round([[0.28, -0.03], [0.28, 0.03], [0.22, 0.03], [0.22, -0.03]], 18)).beam([x * 0.9, 0.45, -0.9], [x * 0.9, 1.05, -1.5], 0.04, 0.04); // prettier-ignore
      g.beam([-0.38, 1.05, -1.5], [0.38, 1.05, -1.5], 0.04, 0.04).box(0, 0, -0.8, 0.5, 0.42, 0.05);
      for (const [y, z, w, h, c] of [[0.48, 0.2, 0.8, 0.3, 0x5a2a24], [0.78, 0.15, 0.7, 0.26, 0x8a5a3a], [1.04, 0.22, 0.5, 0.2, 0x3f5f7a]]) g.ink('teak', c, { age: 0.4, q: 1 }).box(0, y, z, w, h, 0.5); // prettier-ignore
    }),
  );
  // round lamps on long rods from every other arch
  const L = [];
  for (let i = 0; i < 5; i++) for (const x of [-10.5, 10.5]) L.push([x, 9, -9 - i * 12, 0, 1]);
  P.copies('lamps', { near: 160, solid: false }, (g) => g.ink('metal', BROWN).box(0, 0.4, 0, 0.04, 6.6, 0.04).round([[0.2, 0.3], [0.05, 0.46], [0.05, 0.5]], 10).ink('lamp', 0xffe0b0, { p: 0 }).ball(0, 0, 0, 0.34), L); // prettier-ignore
  for (const [x, y, z] of L) P.lamp(x, y, z, 1.2, 0xffe0b0);
  for (const z of [-80, -102, -124, -144]) P.lamp(0, 6, z, 1, 0xffd9a0);
}
// ---- two trains in cream and maroon that go nowhere tonight ----
function trains(P) {
  const L = 19.6;
  P.copies('coaches', { near: 200, close: 30, solid: true }, (g) => {
    const w = 1.36,
      RED = 0x6a1f22,
      top = [[w, 3.05], [w * 0.93, 3.4], [w * 0.66, 3.68], [w * 0.3, 3.8]]; // prettier-ignore
    const roof = [...top, ...top.map(([x, y]) => [-x, y]).reverse()];
    g.ink('paint', RED, { age: 0.25 }).box(0, 0.95, 0, 2 * w, 0.95, L);
    g.ink('paint', 0xe9dcb8, { age: 0.25 }).box(0, 1.9, 0, 2 * w, 1.15, L);
    g.ink('metal', 0x7a7468, { age: 0.45 }).plate(roof, 0, L);
    g.ink('metal', 0x26282a, { age: 0.5 }).box(0, 0.5, 0, 1.9, 0.45, L - 5);
    if (!g.fine) return;
    // windows, half of them pushed up, a white line, doors at the ends, bogies, bellows
    for (const s of [-1, 1])
      g.at(s * (w + 0.005), 0, 0, s * 90, 1, (g) => {
        g.ink('paint', 0xf4ecd6, { age: 0.2 }).box(0, 1.84, 0, L, 0.07, 0.02);
        for (let i = 0; i < 11; i++) {
          const x = (i - 5) * 1.5;
          g.ink('glass', 0x33403c, { p: 0.8 }).quad([x - 0.48, 2.02, 0.012], [x + 0.48, 2.02, 0.012], [x + 0.48, 2.9, 0.012], [x - 0.48, 2.9, 0.012]); // prettier-ignore
          g.ink('paint', RED, { age: 0.3 }).box(x, 1.97, 0.02, 1.08, 0.05, 0.05).box(x, 2.9, 0.02, 1.08, 0.05, 0.04);
          if (i % 3) g.box(x, 2.44, 0.018, 0.96, 0.04, 0.03);
        }
        for (const e of [-1, 1]) g.ink('teak', 0x4a2018, { age: 0.3 }).box(e * (L / 2 - 0.62), 1, 0.01, 0.8, 1.95, 0.03).ink('steel').box(e * (L / 2 - 1.12), 1.2, 0.07, 0.03, 1.2, 0.03); // prettier-ignore
      });
    for (const z of [-L / 2 + 3, L / 2 - 3]) {
      g.ink('metal', 0x1e2022, { age: 0.6 }).box(0, 0.42, z, 1.7, 0.2, 2.6);
      for (const a of [-0.95, 0.95]) for (const x of [-0.5, 0.5]) g.at(x, 0.6, z + a, 90, 1, (g) => g.tilt(90).round([[0, -0.06], [0.42, -0.06], [0.42, 0.06], [0, 0.06]], 14)); // prettier-ignore
    }
    g.ink('cloth', 0x1c1c1e).box(0, 1, L / 2 + 0.16, 1.1, 2.2, 0.34).box(0, 1, -L / 2 - 0.16, 1.1, 2.2, 0.34);
  }, [[9.3, 0, -99, 0, 1], [9.3, 0, -119.2, 0, 1], [9.3, 0, -139.4, 0, 1]]); // prettier-ignore
}
