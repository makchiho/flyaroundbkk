// Walking Street: half a kilometre of music, food and signs between Beach Road and the pier. The houses towards the sea stand on piles over the water.
// Line of the street and its fronts after the open map; the fronts themselves and all names are invented.
import { groups } from '../groups.js';
import { venue } from '../patong/street.js';
import { neon } from '../patong/things.js';
import { stall } from '../kit/houses.js';
import { keepers } from '../market/keepers.js';
import { STREET as Y, street, walking } from './line.js';
import { hue } from './sign.js';
import { COPY } from '../kit/mats.js';
import { clock } from '../../play/online/clock.js';
const { atan2, hypot, PI, floor, round, sin, min } = Math;
const any = (a, b = 0) => { const x = sin(a * 91.3 + b * 217.9) * 43758.5453; return x - floor(x); }; // prettier-ignore
// [towards the sea?, from, to, how far the fronts stand from the middle, how deep the houses go]
const ROWS = [[1, 14, 104, 5.4, 40], [1, 104, 186, 5.9, 42], [1, 186, 344, 5, 38], [1, 344, 374, 3.9, 34], [1, 374, 452, 5.4, 38], [1, 452, 526, 4.4, 38], [0, 12, 54, 6.6, 36], [0, 58, 98, 5.1, 26], [0, 110, 149, 5.5, 34], [0, 157, 167, 4.8, 24], [0, 172, 269, 4.2, 36], [0, 277, 330, 4.1, 36], [0, 332, 453, 3.2, 36], [0, 456, 484, 3, 14], [0, 494, 525, 3.5, 34],
  [0, 0, 112, 0, 13, [750, -86], [688, -180]], // along Beach Road's branch into the town: from there to there
]; // prettier-ignore
const NAMES = [
  ['ครัวริมอ่าว', 'BAYSIDE SEAFOOD', 'crab'], ['BLUE MARLIN MUSIC', 'ดนตรีสดทุกคืน', 'fish'], ['ไอติมกะทิป้าศรี', 'COCONUT ICE CREAM', 'cone'], ['NEON PALM', 'ปาล์มนีออน', 'palm'], ['กุ้งเผาลุงชัย', 'GRILLED PRAWNS', 'crab'],
  ['GUITAR ALLEY', 'ตรอกกีตาร์', 'guitar'], ['ตลาดของฝากริมเล', 'SEASIDE SOUVENIRS', 0], ['STARFISH STAGE', 'เวทีปลาดาว', 'star'], ['หมึกย่างนายหมู', 'SQUID ON THE GRILL', 'fish'], ['THE BRASS WHALE', 'แจ๊สริมทะเล', 'note'],
  ['มายากลบางลาด', 'MAGIC SHOW', 'star'], ['TROPIC TAILOR', 'ห้องเสื้อทรอปิก', 0], ['โรตีหนานุ่ม', 'ROTI & TEA', 'sun'], ['LOTUS LOUNGE', 'บัวบาน', 'lotus'], ['SKYLINE ROOFTOP', 'ดาดฟ้าชมอ่าว', 'glass'],
  ['ส้มตำแม่ลำไย', 'SOM TAM HOUSE', 'bolt'], ['ELECTRIC GECKO', 'ตุ๊กแกไฟฟ้า', 'gecko'], ['โรงเกมส์นาเกลือ', 'ARCADE & GAMES', 'bolt'], ['HARBOUR LIGHTS', 'แสงท่าเรือ', 'sun'], ['ก๋วยเตี๋ยวเรือซอยบ่าย', 'BOAT NOODLES', 'bolt'],
  ['PINEAPPLE DISCO', 'ดิสโก้สับปะรด', 'palm'], ['ผลไม้ปั่นน้องฟ้า', 'FRUIT SHAKES', 'glass'], ['THE FOLDED MAP', 'แผนที่พับ', 0], ['ตะเกียงแดง', 'RED LANTERN KITCHEN', 'lotus'], ['DRUMS OF THE GULF', 'กลองอ่าวไทย', 'note'],
  ['มวยไทยโชว์', 'THAI BOXING SHOW', 'bolt'], ['SILVER DOLPHIN', 'โลมาเงิน', 'fish'], ['นวดเท้าสบายใจ', 'FOOT MASSAGE', 'lotus'],
]; // prettier-ignore
const FOOD = /SEAFOOD|PRAWN|SQUID|CREAM|ROTI|SOM TAM|NOODLES|SHAKES|KITCHEN/, SHOP = /SOUVENIRS|TAILOR|MAP|MASSAGE|GAMES/, STAGE = /MUSIC|ALLEY|STAGE|WHALE|MAGIC|DISCO|DRUMS|BOXING/; // prettier-ignore
const WALLS = [0x2c3a5a, 0xe4ded0, 0x3a2c40, 0x9a4a30, 0x1f4a4a, 0xd0d8d8, 0x6a2a3a, 0xc89a4a, 0x34343c, 0x7a8a94], GLOWS = [0x35c8ff, 0xff3f8f, 0xffb52e, 0x4dff8a, 0xb060ff, 0xff5a30, 0x40e0d0], COATS = [0x2a7a8a, 0xc83a2a, 0xe0a030, 0x3a8a4a, 0x7a3a8a, 0xd85a8a]; // prettier-ignore
const UPS = ['hoarding', 'terrace', 'fins', 'glass', 'hoarding', 'terrace', 'windows'];
export const HOUSES = ROWS.flatMap(([sea, a, b, off, d, A, B], row) => {
  const n = round((b - a) / 11);
  return Array.from({ length: n }, (_, i) => {
    const s0 = a + ((b - a) * i) / n, s1 = a + ((b - a) * (i + 1)) / n, on = (s) => (A ? [0, 1].map((e) => A[e] + ((B[e] - A[e]) * (s - a)) / (b - a)) : street(s, sea ? off : -off)), p = on(s0), q = on(s1), k = row * 17 + i * 5 + sea; // prettier-ignore
    const name = NAMES[(row * 9 + i * 3 + sea * 5) % NAMES.length], N = name[0] + name[1], up = UPS[(k * 3) % 7], floors = 1 + floor(any(k, 5) * (sea ? 2.2 : 2.9)); // prettier-ignore
    const dx = q[0] - p[0], dz = q[1] - p[1]; // prettier-ignore
    return {
      i, n, row, sea, k, s: (s0 + s1) / 2, x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, turn: atan2(sea ? dz : -dz, sea ? -dx : dx) * (180 / PI) + 0, w: hypot(dx, dz) + 0.05, d: d - 3 * any(k, 8), floors, name, neon: name[2] || null,
      kind: FOOD.test(N) ? 'food' : SHOP.test(N) ? 'shop' : STAGE.test(N) ? 'stage' : 'bar', up, top: floors < 3 && up === 'terrace' ? (k % 2 ? 'thatch' : 'plain') : k % 4 === 1 ? 'frame' : 'plain',
      wall: WALLS[(k * 3 + row) % WALLS.length], glow: GLOWS[NAMES.indexOf(name) % GLOWS.length], colour: COATS[(k * 5 + 1) % COATS.length], seed: k + 3, h1: 3.9 + 0.5 * any(k, 3), nx: (k % 2 ? 1 : -1) * 2.7,
    }; // prettier-ignore
  });
});

export function walkingStreet(P) {
  ROWS.forEach((q, row) => {
    const L = HOUSES.filter((h) => h.row === row);
    for (let i = 0; i < L.length; i += 4)
      groups(P, `walking street ${row} ${i / 4}`, { near: 90, close: 20, within: 17 }, function* (g) {
        for (const h of L.slice(i, i + 4)) {
          g.at(h.x, Y + 0.05, h.z, h.turn, 1, (g) => house(P, g, h));
          yield;
        }
      });
  });
  P.part('walking street paving', { near: 300, solid: false }, (g) => {
    // the square before the way in from Beach Road
    P.path(g, [street(-46), street(-30), street(-12), street(1)], 36, { mat: 'slabs', colour: 0x9a948c, ink: { age: 0.4 }, lift: P.flat ? Y + 0.03 : 0.03, step: 6 }); // prettier-ignore
    P.path(g, walking.points, 12.6, {
      mat: 'slabs',
      colour: 0x8a8682,
      ink: { age: 0.45 },
      lift: P.flat ? Y + 0.05 : 0.05,
      step: 9,
    });
    for (const t of [-2.6, 2.6]) P.path(g, walking.points.map((_, i, A) => street((i / (A.length - 1)) * walking.length, t)), 0.35, { mat: 'granite', colour: 0x5a5a5e, lift: P.flat ? Y + 0.07 : 0.07, step: 12 }); // prettier-ignore
  });
  P.part('pavement of the branch', { near: 200, solid: false }, (g) => P.path(g, [[752, -88], [690, -182]], 5, { mat: 'slabs', colour: 0x9a948c, ink: { age: 0.5 }, lift: P.flat ? Y + 0.04 : 0.04, step: 9 })); // prettier-ignore
  P.walk([[754, -90], [692, -184]], { width: 2.4, perMetre: 0.14 });
  // palms round the square, stools under parasols, people who wait for each other
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const [x, z] = street(-4 - i * 8, e * 16.5); P.tree('coconut', x, z, 7 + ((i * 3 + e) % 4), { turn: i * 97 + e * 40 }); } // prettier-ignore
  groups(P, 'stalls of the square', { near: 110, close: 14, within: 12 }, (g) => [-14, -22, -30, -38].forEach((s, i) => { for (const e of [-1, 1]) { const [x, z] = street(s, e * 12.5), [a, b] = street(s, 0); g.at(x, Y + 0.05, z, (atan2(a - x, b - z) * 180) / PI, 1, (g) => stall(g, 2.4, { goods: ['fruit', 'food', 'cloth', 'flowers'][(i + (e > 0)) % 4], cover: i % 2 ? 'awning' : 'parasol', colour: COATS[(i + (e > 0) * 2) % 6], seed: i + e + 9 })); } })); // prettier-ignore
  for (const [s, e] of [[-10, 5], [-18, -6], [-28, 6], [-36, -4]]) { const [x, z] = street(s, e); P.crowd(x, z, 5, 3, { y: P.flat ? Y : P.ground(x, z) + 0.03 }); } // prettier-ignore
  for (const [s, e] of [[-16, 12], [-34, -12], [-16, -12], [-34, 12]]) { const [x, z] = street(s, e); P.lamp(x, Y + 3, z, 0.7, 0xffd9a0, { spark: false }); } // prettier-ignore
  gates(P);
  // strings of lamps from house to house
  const bulbs = [];
  for (let s = 24, i = 0; s < 520; s += 8.5, i++) {
    const a = street(s, 4.4), b = street(s + (i % 2 ? 6 : -4), -3.4), n = round(hypot(b[0] - a[0], b[1] - a[1]) / 0.9); // prettier-ignore
    for (let k = 1; k < n; k++) { const t = k / n; bulbs.push([a[0] + (b[0] - a[0]) * t, Y + 6.6 - 2.2 * t * (1 - t) * 1.6, a[1] + (b[1] - a[1]) * t, 0, 1, [0xffd890, 0x90e0ff, 0xffd890, 0xff90b8][(i + (k >> 2)) % 4]]); } // prettier-ignore
  }
  P.copies('street bulbs', { near: 30, far: 240, solid: false }, (g) => g.solid(false).ink('lamp', COPY, { glow: 0.5 }).ball(0, 0, 0, 0.085, 0.11, 0.085, g.sides(7, 4)), bulbs); // prettier-ignore
  // carts in the middle of it all
  const CARTS = [[58, 2.8, 'food'], [102, -8.5, 'fruit'], [150, 3.4, 'food'], [156, -7, 'flowers'], [233, 2.4, 'fruit'], [273, -7, 'food'], [349, -0.6, 'cloth'], [402, 3, 'food'], [488, -7, 'fruit'], [512, 2, 'food']]; // prettier-ignore
  [0, 5].forEach((from) =>
    groups(P, 'carts ' + from, { near: 80, close: 14, within: 12 }, (g) =>
      CARTS.slice(from, from + 5).forEach(([s, off, goods], i) => {
        const [x, z] = street(s, off), p = walking.at(s); // prettier-ignore
        g.at(x, Y + 0.05, z, atan2(p.dz * off, -p.dx * off) * (180 / PI), 1, (g) => stall(g, 1.9, { goods, cover: i % 2 ? 'parasol' : 'awning', colour: COATS[(i + from) % 6], seed: i })); // prettier-ignore
      }),
    ),
  );
  const square = [-14, -22, -30, -38].flatMap((s) => [-1, 1].map((e) => { const [x, z] = street(s, e * 12.5), [a, b] = street(s, 0); return [x, z, (atan2(a - x, b - z) * 180) / PI, Y + 0.05]; })), // prettier-ignore
    middle = CARTS.map(([s, off]) => { const [x, z] = street(s, off), p = walking.at(s); return [x, z, atan2(p.dz * off, -p.dx * off) * (180 / PI), Y + 0.05]; }); // prettier-ignore
  keepers(P, [...square, ...middle], [9, 23.9], 850);
  for (const h of HOUSES) { const a = (h.turn * PI) / 180; P.lamp(h.x + sin(a) * 1.6, Y + 3.2, h.z + Math.cos(a) * 1.6, 0.5, h.glow, { spark: false, r: 8 }); } // prettier-ignore
  const line = (a, b, off) => { const L = []; for (let s = a; s <= b; s += 22) { const [x, z] = street(s, off); L.push([x, Y + 0.05, z]); } return L; }; // prettier-ignore
  P.walk(line(2, 270, 0.6), { width: 5, perMetre: 0.42 });
  P.walk(line(262, 536, 0.8), { width: 4, perMetre: 0.36 });
  for (const s of [30, 64, 96, 132, 178, 214, 250, 300, 338, 380, 430, 470, 508]) { const [x, z] = street(s, any(s) * 3 - 1.4); P.crowd(x, z, 4, 1.6, { y: Y + 0.05 }); } // prettier-ignore
  for (const s of [40, 140, 240, 340, 440]) { const [x, z] = street(s); P.sound('market', x, Y + 2, z, { r: 48, gain: 0.6 }); } // prettier-ignore
  const spot = (id, name, local, s, off, r, kind, about) => { const [x, z] = street(s, off); P.point({ id, name, local, x, y: Y, z, r, kind, about }); }; // prettier-ignore
  spot('walking-street', 'Walking Street', 'วอล์กกิงสตรีท', 6, 0, 8, 'view', 'Half a kilometre without cars from Beach Road to the pier. In the evening all signs come on.'); // prettier-ignore
  spot('grill', 'Seafood from the grill', 'อาหารทะเลเผา', 58, 0.5, 4, 'food', 'Prawns, squid and crab over charcoal, with a sauce of chilli, garlic and lime.'); // prettier-ignore
}

function house(P, g, h) {
  venue(g, h);
  const ink = { back: 0x14131f, ink: h.glow, night: 1, thick: 0.08 }; // prettier-ignore
  // its name over the open front or on the frame on its roof
  if (h.top === 'frame') g.at(0, h.h1 + h.floors * 3.3 + 0.8, -0.1, 0, 1, (g) => P.sign(g, h.name.slice(0, 2), min(h.w * 0.78, 6), 1.5, ink)); // prettier-ignore
  g.at(0, h.h1 - 0.62, 0.98, 0, 1, (g) => P.sign(g, [h.name[h.k % 2]], min(h.w * 0.78, 4.6), 0.6, ink));
  // tall boxes of light that stand out over the street: icon above, tubes round the edge
  if (h.k % 2 && h.floors > 1 && h.neon) {
    const H = h.floors * 3.3 - 0.6, x = (h.k % 4 === 1 ? -1 : 1) * (h.w / 2 - 0.4); // prettier-ignore
    g.solid(false).at(x, h.h1 + 0.4, 1.25, 90, 1, (g) => {
      g.ink('plain', 0x14131f).box(0, 0, 0, 1.4, H, 0.24, { under: true });
      if (!g.fine) return g.ink('neon', h.glow, { q: 0.3 }).box(0, 0.15, 0, 1.2, H - 0.3, 0.27, { no: 'yY' });
      const n = floor((H - 1.7) / 0.5);
      for (let i = 0; i < n; i++) g.ink('lamp', GLOWS[(i + h.k) % 7], { glow: 0.3 }).box(0, 0.25 + i * 0.5, 0, 1.0, 0.34, 0.28, { no: 'yY' }); // prettier-ignore
      g.ink('neon', h.glow, { q: 0.35 }).both((g) => g.box(0.7, 0, 0, 0.06, H, 0.3)).box(0, H, 0, 1.46, 0.06, 0.3).box(0, -0.06, 0, 1.46, 0.06, 0.3, { under: true }); // prettier-ignore
      for (const [z, t] of [[0.13, 0], [-0.13, 180]]) g.at(0, H - 0.85, z, t, 1, (g) => neon(g, h.neon, 1.05, 0.3)); // prettier-ignore
    });
    g.solid(true);
  }
  if (h.i === 0 || h.i === h.n - 1) for (const end of h.n > 1 ? [h.i === 0] : [true, false]) flank(P, g, h, end === !!h.sea ? 1 : -1); // prettier-ignore
  if (!h.sea) return;
  // behind, over the water: piles, a terrace with tables and lamps
  const D = h.d, B = min(D, 26); // prettier-ignore
  g.ink('concrete', 0x8e8a80, { age: 0.8 }).box(0, -0.7, -(B + D + 7) / 2, h.w, 0.62, D + 7 - B, { under: true });
  if (!g.fine) return;
  for (const x of [-h.w * 0.36, h.w * 0.36]) for (let z = B + 2; z < D + 7; z += 5) g.box(x, -6.5, -z, 0.42, 5.9, 0.42, { no: 'yY' }); // prettier-ignore
  g.at(0, -0.06, -D - 3.5, 180, 1, (g) => {
    g.ink('teak', 0x7a5c40, { age: 0.5, q: 1 }).flat([[-h.w / 2, -3.4], [h.w / 2, -3.4], [h.w / 2, 3.5], [-h.w / 2, 3.5]], 0.02); // prettier-ignore
    g.ink('paint', 0xf0ece0, { age: 0.4 });
    for (let i = 0; i <= 4; i++) g.box((i / 4 - 0.5) * (h.w - 0.1), 0, 3.42, 0.09, 1.0, 0.09);
    for (const y of [0.5, 0.96]) g.box(0, y, 3.42, h.w, 0.06, 0.06, { under: true });
    for (const x of [-0.3, 0, 0.3]) g.ink('cloth', 0xf0ece0).box(x * h.w, 0, 1.2, 0.95, 0.74, 0.95);
    for (const x of [-0.3, 0, 0.3]) for (const s of [-1, 1]) g.ink('teak', 0x6a4a30).box(x * h.w, 0, 1.2 + s * 0.85, 0.42, 0.45, 0.42).box(x * h.w, 0.45, 1.2 + s * 1.03, 0.42, 0.45, 0.05); // prettier-ignore
    // the kitchen and the hall open towards the water, a light roof over half of it
    g.ink('room', 0x6a4a34, { seed: h.seed * 0.17 }).quad([-h.w * 0.42, 0.05, -3.36], [h.w * 0.42, 0.05, -3.36], [h.w * 0.42, 2.9, -3.36], [-h.w * 0.42, 2.9, -3.36]); // prettier-ignore
    g.ink('teak', 0x5a4030).box(0, 2.9, -3.3, h.w * 0.88, 0.16, 0.2, { under: true }).both((g) => g.box(h.w * 0.43, 0, -3.3, 0.18, 3, 0.2)).both((g) => g.box(h.w * 0.14, 0, -3.3, 0.14, 3, 0.16)); // prettier-ignore
    g.ink('teak', 0x6a4a30)
      .both((g) => g.box(h.w / 2 - 0.25, 0, 0.6, 0.14, 2.7, 0.14))
      .box(0, 2.62, 0.6, h.w, 0.14, 0.14, { under: true });
    g.ink(h.k % 2 ? 'thatch' : 'iron', h.k % 2 ? undefined : 0xa8aca8, { age: 0.45 }).quad([-h.w / 2, 2.66, 1.1], [h.w / 2, 2.66, 1.1], [h.w / 2, 3.7, -3.4], [-h.w / 2, 3.7, -3.4]).quad([h.w / 2, 2.62, 1.1], [-h.w / 2, 2.62, 1.1], [-h.w / 2, 3.66, -3.4], [h.w / 2, 3.66, -3.4], { ao: 0.5 }); // prettier-ignore
    g.at(0, 4.0, -3.3, 0, 1, (g) => P.sign(g, [h.name[(h.k + 1) % 2]], min(h.w * 0.6, 4.6), 0.6, { back: 0x14131f, ink: h.glow, night: 1, thick: 0.06 })); // prettier-ignore
    g.solid(false).ink('lamp', 0xffd890);
    for (let i = 0; i < h.w / 0.8; i++)
      g.ball((i + 0.5) * 0.8 - h.w / 2, 2.5 - 0.2 * sin((i / 3.5) * PI) ** 2, 3.4, 0.06, 0.07, 0.06, 5);
    g.solid(true);
  });
}

// a side wall that shows where a row ends: paint, windows with machines under them, pipes; by the two ways in a great picture in lamps
function flank(P, g, h, side) {
  const B = min(h.d, 26), H = h.h1 + h.floors * 3.3, big = (h.row === 0 || h.row === 6) && h.i === 0; // prettier-ignore
  g.at((side * h.w) / 2, 0, -B / 2, side * 90, 1, (g) => {
    const L = B / 2 - 0.05; // x runs along the wall
    g.ink('paint', h.wall, { age: 0.45, glow: 0.12 }).quad([-L, 0, 0.03], [L, 0, 0.03], [L, H, 0.03], [-L, H, 0.03]);
    g.ink('paint', h.colour, { age: 0.5, glow: 0.12 }).quad([-L, 0, 0.05], [L, 0, 0.05], [L, 1.3, 0.05], [-L, 1.3, 0.05]);
    g.ink('neon', h.glow, { q: 0.35 }).box(0, H - 0.25, 0.08, 2 * L, 0.09, 0.09, { no: 'yY' });
    if (big) {
      // the great picture: evening over the bay, a palm, the sun in rings of light
      const w = min(L - 1.2, 8.5), y0 = 2.1, y1 = H - 0.9, m = (y0 + y1) / 2, r = (y1 - y0) * 0.36, bands = [0x2a1a5a, 0x5a2478, 0xa03080, 0xe0486a, 0xff8a50, 0xffc060]; // prettier-ignore
      g.ink('plain', 0x14131f).box(0, y0 - 0.15, 0.12, 2 * w + 0.4, y1 - y0 + 0.3, 0.14, { under: true });
      if (!h.sea) {
        // on the side of the town: signs of light in a row over stripes that run
        const T = ['crab', 'guitar', 'palm', 'fish', 'lotus'], n = floor((2 * w) / 3.2), C = [0xff3f8f, 0xffb52e, 0x4dff8a, 0x35c8ff, 0xb060ff]; // prettier-ignore
        for (let i = 0; i < n; i++) g.at(((i + 0.5) / n - 0.5) * 2 * w, y0 + (y1 - y0) * 0.6, 0.18, 0, 1, (g) => neon(g, T[i % 5], min(2.7, (y1 - y0) * 0.6), i * 0.2)); // prettier-ignore
        for (let k = 0; k < 3; k++) g.ink('neon', C[k + 1], { q: 0.3 * k }).box(0, y0 + 0.15 + k * 0.22, 0.2, 2 * w - 0.6, 0.07, 0.05, { no: 'yY' }); // prettier-ignore
        g.ink('neon', C[0], { q: 0.5 }).both((g) => g.box(w, y0, 0.2, 0.08, y1 - y0, 0.08)).box(0, y1, 0.2, 2 * w, 0.08, 0.08, { under: true }); // prettier-ignore
        return;
      }
      bands.forEach((c, i) => { const a = y1 - ((y1 - y0) * 0.72 * i) / 6, b = y1 - ((y1 - y0) * 0.72 * (i + 1)) / 6; g.ink('lamp', c, { glow: 0.22 }).quad([-w, b, 0.2], [w, b, 0.2], [w, a, 0.2], [-w, a, 0.2]); }); // prettier-ignore
      const sea = y1 - (y1 - y0) * 0.72;
      g.ink('lamp', 0x123a6a, { glow: 0.2 }).quad([-w, y0, 0.2], [w, y0, 0.2], [w, sea, 0.2], [-w, sea, 0.2]);
      g.ink('lamp', 0xffe08a, { glow: 0.4 });
      const N = g.fine ? 24 : 10, arc = (a) => [Math.cos(a) * r, sea + sin(a) * r, 0.22]; // prettier-ignore
      for (let i = 0; i < N; i++) g.tri([0, sea, 0.22], arc((PI * i) / N), arc((PI * (i + 1)) / N));
      for (let i = 0; i < 4; i++) { const y = sea - 0.2 - i * 0.3, u = r * (0.85 - i * 0.17); if (y > y0 + 0.1) g.quad([-u, y - 0.05, 0.22], [u, y - 0.05, 0.22], [u, y + 0.05, 0.22], [-u, y + 0.05, 0.22]); } // prettier-ignore
      for (const s of [-1, 1]) g.at(s * (w - 1.7), m, 0.16, 0, 1, (g) => neon(g, 'palm', min(3.4, y1 - y0 - 0.8), 0));
      if (g.fine) g.at(0, y1 + 0.25, 0.3, 0, 1, (g) => P.sign(g, [h.sea ? 'PATTAYA NIGHTS' : 'พัทยาราตรี'], 6, 0.8, { back: 0x14131f, ink: 0xffd27a, night: 1, thick: 0.08 })); // prettier-ignore
      return;
    }
    if (!g.fine) return;
    for (let f = 0; f <= h.floors; f++)
      for (let x = -L + 2.2; x < L - 1.4; x += 3.7) {
        const y = f ? h.h1 + (f - 1) * 3.3 + 0.9 : 1.7, k = any(h.k + f * 3, x); // prettier-ignore
        if (k < 0.18) continue;
        g.ink('paint', 0xe6e0d2, { age: 0.4 }).box(x, y - 0.12, 0.1, 1.6, 0.1, 0.24, { under: true });
        g.ink('glass', 0x4a5a60, { p: 0.7, seed: k }).box(x, y, 0.06, 1.35, 1.35, 0.06, { no: 'z' });
        if (k > 0.62) g.ink('metal', 0xc8c6bc, { age: 0.5 }).box(x + 1.2, y - 0.5, 0.36, 0.8, 0.6, 0.42, { under: true });
      }
    g.ink('plain', 0x8a9298, { age: 0.5 }).box(L - 0.6, 0, 0.12, 0.11, H, 0.11, { no: 'yY' });
  });
}

// the two ways in: at Beach Road a wide one that runs through the colours, towards the pier a small one
function gates(P) {
  const gate = (g, w, h, lines) => {
    for (const s of [-1, 1]) {
      g.ink('granite', 0x3a3c44).box((s * w) / 2, 0, 0, 1.5, 0.7, 1.5);
      g.ink('metal', 0x24262e, { age: 0.2 }).box((s * w) / 2, 0.7, 0, 1.1, h, 1.1);
      if (g.fine) for (let i = 0; i < 9; i++) for (const t of [0, 180]) g.at((s * w) / 2, 0, 0, t, 1, (g) => g.ink('lamp', GLOWS[(i + (s > 0 ? 3 : 0)) % 7], { glow: 0.3 }).box(0, 1 + (i * (h - 0.6)) / 9, 0.56, 0.86, (h - 0.6) / 9 - 0.1, 0.05, { no: 'z' })); // prettier-ignore
    }
    // the beam swells like a wave
    const wave = (y, o) => Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1; return [t * (w / 2 + 1.2), h + y + 0.55 * Math.cos(t * PI * 1.1), o]; }); // prettier-ignore
    g.solid(false).ink('metal', 0x24262e, { age: 0.2 });
    for (let i = 0; i < 16; i++) { const a = wave(0, 0)[i], b = wave(0, 0)[i + 1], c = wave(2.3, 0); for (const s of [1, -1]) { const z = s * 0.42, q = [[a[0], a[1], z], [b[0], b[1], z], [b[0], c[i + 1][1], z], [a[0], c[i][1], z]]; s > 0 ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2]); } g.quad([a[0], c[i][1], 0.42], [b[0], c[i + 1][1], 0.42], [b[0], c[i + 1][1], -0.42], [a[0], c[i][1], -0.42]).quad([a[0], a[1], -0.42], [b[0], b[1], -0.42], [b[0], b[1], 0.42], [a[0], a[1], 0.42]); } // prettier-ignore
    for (const t of [0, 180]) g.at(0, h + 0.85, 0, t, 1, (g) => g.at(0, 0, 0.45, 0, 1, (g) => P.sign(g, lines, w * 0.66, 1.45, { back: 0x14131f, ink: 0xfff2c8, night: 1, thick: 0.06, frame: false }))); // prettier-ignore
    g.solid(true);
    return wave;
  };
  const N = [[4, 17, 6.4, ['WALKING STREET', 'พัทยา · PATTAYA']], [529, 9.6, 5.6, ['WALKING STREET', 'พัทยา · PATTAYA']]]; // prettier-ignore
  const put = N.map(([s]) => { const [x, z] = street(s), p = walking.at(s); return [x, z, atan2(-p.dx, -p.dz) * (180 / PI)]; }); // prettier-ignore
  N.forEach(([, w, h, lines], i) => P.part('gate ' + i, { near: 200, close: 30 }, (g) => g.at(put[i][0], Y, put[i][1], put[i][2], 1, (g) => gate(g, w, h, lines)))); // prettier-ignore
  // tubes along the wave
  const rows = [];
  N.forEach(([, w, h], i) => { for (const y of [-0.1, 2.4]) for (const z of [-0.5, 0.5]) { const a = (put[i][2] * PI) / 180; rows.push([put[i][0] + sin(a) * z, Y + h + y, put[i][1] + Math.cos(a) * z, put[i][2], [w + 2.4, 1, 1], 0xffffff]); } }); // prettier-ignore
  const tubes = P.copies(
    'gate light',
    { near: 160, far: 1200, solid: false },
    (g) => {
      // prettier-ignore
      const L = Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1; return [t / 2, 0.55 * Math.cos(t * PI * 1.1)]; }); // prettier-ignore
      g.solid(false).ink('neon', COPY, { glow: 1 });
      for (let i = 0; i < 16; i++) { const a = L[i], b = L[i + 1]; for (const s of [1, -1]) { const q = [[a[0], a[1] - 0.06, s * 0.05], [b[0], b[1] - 0.06, s * 0.05], [b[0], b[1] + 0.06, s * 0.05], [a[0], a[1] + 0.06, s * 0.05]]; s > 0 ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2]); } } // prettier-ignore
    },
    rows,
  );
  let last = -1;
  P.tick(() => {
    const t = floor(clock.time() * 5) / 5;
    if (t === last) return;
    last = t;
    rows.forEach((r, i) => tubes.set(i, [...r.slice(0, 5), hue(t / 12 + i * 0.13)]));
  });
}
