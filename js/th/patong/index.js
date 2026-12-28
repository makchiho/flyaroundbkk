// The middle of Patong: Bangla Road from the beach to the crossing at its upper end, the beach road before it and three hundred metres of sand.
// Relied on: outlines of houses and roads and the line of the beach from the open map; Wikipedia "Patong" for its past.
// Storeys and fronts are made up in the manner of the street; every name on a sign is invented.
import { venue } from './street.js';
import { neon, tuktuk, umbrella, mat, guard, letters } from './things.js';
import { boat } from '../kit/town.js';
import { stall } from '../kit/houses.js';
import { bench, lampPost } from '../kit/parts.js';
import { hotel, shack, guests, frame4 } from './hotel.js';
import { flank, scooter, pole, cables, crates } from './grime.js';
import { yard } from './yard.js';
import { music } from './band.js';
export { place } from './place.js';
const { hypot, atan2, sin, cos, PI, floor, round, max, min } = Math;
const any = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
// Bangla Road runs up from the beach a little south of east: s metres along it, t metres across (south is more)
const U = [0.96638, 0.25713], AT = [12, 2], TURN = -14.9; // prettier-ignore
const W = (s, t) => [AT[0] + s * U[0] - t * U[1], AT[1] + s * U[1] + t * U[0]];
// fronts from the map: [s, t] from left to right as seen from the street, how deep the house goes, storeys over the ground floor
const NORTH = [[[24.8, -18.7], [58.7, -15.8], 22, 3], [[63.1, -12.6], [70.3, -12.1], 13, 1], [[72.1, -12.7], [82.1, -11.9], 20, 2], [[83.4, -11.3], [94.1, -10.6], 27, 1], [[95.3, -11], [110.3, -9.8], 64, 3], [[111.9, -19.5], [128.6, -18.8], 17, 1], [[128.6, -11.8], [147.7, -11.2], 25, 2], [[151, -9.1], [155.4, -9.1], 38, 1], [[162.9, -15.1], [176.5, -14.3], 15, 2], [[216.6, -14], [244.2, -14.6], 78, 2], [[244.2, -14.6], [276.9, -16.1], 80, 3], [[280.5, -10.1], [312.5, -11.4], 67, 2]]; // prettier-ignore
const SOUTH = [[[43.7, -2.1], [22.4, -2.8], 7.8, 1], [[77.8, -0.4], [43.7, -2.1], 8.2, 1], [[97.9, 0.5], [77.8, -0.4], 8.2, 2], [[106.9, 0.9], [97.9, 0.5], 8.2, 1], [[143.5, 2.7], [106.9, 0.9], 8.2, 1], [[168.7, 4], [143.5, 2.7], 8.2, 2], [[183.9, 5.3], [172.2, 5], 24, 1], [[190.2, 5.8], [185.4, 6.1], 19.5, 1], [[207.4, 16.1], [195.4, 16], 83, 2], [[224.4, 18], [208.7, 18.5], 53, 1], [[251.6, 8.4], [236, 8.3], 62, 2], [[283.3, 7.1], [259.9, 7], 67, 2], [[310.5, 9.7], [288.5, 9.6], 40, 3], [[329.9, 9.8], [315.6, 9], 11, 1]]; // prettier-ignore
const NAMES = [
  ['BLUE GECKO', 'ดนตรีสด · LIVE MUSIC', 'gecko'], ['ปูทอง · GOLDEN CRAB', 'อาหารทะเล · SEAFOOD', 'crab'], ['MONSOON MUSIC HALL', 'ลานดนตรีมรสุม', 'guitar'], ['THREE CLOTHS TAILOR', 'ร้านตัดเสื้อ', 0], ['MANGO MOON', 'ห้องอาหารไทย', 'sun'], ['LONGTAIL LOUNGE', 'หางยาวเลานจ์', 'palm'],
  ['NEON LOTUS', 'บัวราตรี', 'lotus'], ['HAPPY SQUID', 'หมึกหรรษา · GRILL', 'fish'], ['ANDAMAN GROOVE', 'DANCE · เต้นรำ', 'note'], ['มินิมาร์ทลมทะเล', 'SEA BREEZE MART', 0], ['SALT & LIME', 'เกลือกับมะนาว', 'glass'], ['THUNDER STAGE', 'เวทีฟ้าร้อง', 'bolt'],
  ['ไอติมมะพร้าว', 'COCONUT ICE CREAM', 'cone'], ['STAR OF PATONG', 'ดาวป่าตอง', 'star'], ['LUCKY LOBSTER', 'กุ้งมังกรนำโชค', 'crab'], ['PARROT & PINEAPPLE', 'แก้วกับสับปะรด', 'palm'], ['BATIK & BEADS', 'บาติกและลูกปัด', 0], ['TWO STRINGS', 'ร้านสองสาย · ACOUSTIC', 'guitar'],
  ['ROOFTOP 77', 'ดาดฟ้า ๗๗', 'glass'], ['ครัวป้านวล', 'AUNTIE NUAL KITCHEN', 'fish'], ['DISCO DURIAN', 'ดิสโก้ทุเรียน', 'star'], ['นวดเท้า ลมเย็น', 'COOL WIND FOOT MASSAGE', 'lotus'], ['HARBOUR LIGHTS', 'ไฟอ่าว', 'sun'], ['MAGIC LANTERN SHOW', 'มายากล', 'bolt'],
  ['KARAOKE คาราโอเกะ', 'SING ALL NIGHT', 'note'], ['ผัดไทยเตาถ่าน', 'CHARCOAL PAD THAI', 'fish'], ['WAVE RIDERS', 'กระดานโต้คลื่น', 'sun'], ['THE LOUD CLAM', 'หอยเสียงดัง', 'guitar'], ['SILK MOON', 'ผ้าไหม', 0], ['TAMARIND TERRACE', 'ระเบียงมะขาม', 'palm'],
  ['SUNSET SOCIAL', 'นัดพบยามเย็น', 'glass'], ['LITTLE ELEPHANT TOYS', 'ของเล่นช้างน้อย', 0], ['CORAL ROOM', 'ห้องปะการัง', 'fish'], ['RED DRUM', 'กลองแดง', 'note'], ['JUNGLE JUICE', 'น้ำผลไม้', 'gecko'], ['NIGHT NOODLES', 'ก๋วยเตี๋ยวรอบดึก', 'star'],
]; // prettier-ignore
const FOOD = /CRAB|SQUID|LOBSTER|KITCHEN|PAD THAI|NOODLES|MANGO|CREAM|JUICE/, SHOP = /TAILOR|MART|BATIK|SILK|TOYS|MASSAGE|WAVE/, STAGE = /HALL|STAGE|STRINGS|GROOVE|CLAM|DRUM|LANTERN|KARAOKE/; // prettier-ignore
const WALLS = [0x3c3a44, 0xe8e2d4, 0x24505a, 0xb4562e, 0x5a3c30, 0xd8a83c, 0x7a2c48, 0xc4d2d4, 0x2c3a5a, 0x8a9a7a], GLOWS = [0xff3f8f, 0x35c8ff, 0xffb52e, 0xb060ff, 0x4dff8a, 0xff5a30], COATS = [0xc83a2a, 0x2a7a8a, 0xe0a030, 0x7a3a8a, 0x3a8a4a, 0xd85a8a]; // prettier-ignore
const UPS = ['terrace', 'hoarding', 'windows', 'fins', 'terrace', 'glass', 'windows'];
/** all houses of the street with their frames */
function venues() {
  const all = [];
  for (const [side, L] of [
    [0, NORTH],
    [1, SOUTH],
  ])
    // prettier-ignore
    for (const [a, b, d, floors] of L) {
      const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 11)), [ax, az] = W(...a), [bx, bz] = W(...b); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const k = all.length, t = (i + 0.5) / n, name = NAMES[(k * 7) % NAMES.length], N = name[0] + name[1], up = UPS[(k * 3 + side) % UPS.length], f = max(0, floors - (n > 1 && any(k, 5) < 0.35 ? 1 : 0)); // prettier-ignore
        all.push({
          k, side, s: a[0] + (b[0] - a[0]) * t, ends: [i, i + 1].map((q) => [a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n]), x: ax + (bx - ax) * t, z: az + (bz - az) * t, turn: (atan2(-(bz - az), bx - ax) * 180) / PI, w: l / n, d, floors: f, name, neon: name[2] || null,
          kind: FOOD.test(N) ? 'food' : SHOP.test(N) ? 'shop' : STAGE.test(N) ? 'stage' : 'bar', up, top: f < 3 && up === 'terrace' && k % 2 ? 'thatch' : k % 5 === 2 ? 'frame' : 'plain',
          wall: WALLS[(k * 3 + 1) % WALLS.length], glow: GLOWS[(k * 5) % GLOWS.length], colour: COATS[(k * 5 + 2) % COATS.length], seed: k + 1, h1: 3.9 + 0.5 * any(k, 3), nx: (k % 2 ? 1 : -1) * (l / n) * 0.27,
        }); // prettier-ignore
      }
    }
  // what stands against each side: how high the neighbour hides it. The walls nobody hides, first of all those towards the beach, are painted
  for (const h of all)
    h.low = h.ends.map((e, i) => max(0, ...all.filter((o) => o !== h && o.side === h.side).map((o) => { const q = o.ends[1 - i]; return hypot(q[0] - e[0], q[1] - e[1]) < 3.4 ? min(o.h1 + o.floors * 3.3, 99) : 0; }))); // prettier-ignore
  return all;
}
// the edge of the sea and the edge of the sand, as x for a given z
const SEA = [[-200, -6], [-150, -24], [-100, -43], [-50, -62], [0, -79], [50, -95], [100, -118], [150, -138], [200, -158], [250, -185]], LAND = [[-250, 56], [-121, 8], [-66, -14], [-7, -28], [6, -13], [33, -26], [152, -83], [260, -138]]; // prettier-ignore
const between = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][0] < z) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); }; // prettier-ignore
const beach = (z, k) => between(SEA, z) + (between(LAND, z) - between(SEA, z)) * k;
const slant = 20; // degrees: how the shore is turned from north

export function build(P) {
  const y = P.ground, H = venues(); // prettier-ignore
  P.flood(0xff9ad0, 0.45, 12);

  // ---- the boards ----
  // They share one sheet and get their room on it in the order they are asked for; parts are made in the order one comes to them. So the
  // large ones ask here, before anything is built: the name over the arch is sharp, and the sheet never runs full
  const ARCH = [['BANGLA ROAD', 'ถนนบางลา · ป่าตอง ภูเก็ต'], 7, 1.45, { back: 0x141020, ink: 0xffe9a8, night: 1, thick: 0.1 }],
    lit = (h) => ({ back: 0x17131f, ink: h.glow, night: 1, thick: 0.08 }), // the name of a house, over its open front or in a frame on the roof
    over = (h) => (h.top === 'frame' ? [[h.name[0], h.name[1]], min(h.w * 0.78, 5.8), 1.35, lit(h)] : [[h.name[0]], min(h.w * 0.78, 4.6), 0.62, lit(h)]);
  {
    const nobody = { age: 0 };
    for (const f of ['push', 'ink', 'quad', 'box', 'pop']) nobody[f] = () => nobody;
    const all = H.map(over).sort((a, b) => b[1] - a[1]), high = all.filter((b) => b[2] > 1), low = all.filter((b) => b[2] < 1); // prettier-ignore
    P.sign(nobody, ...ARCH);
    // a high one and a low one fill a row of the sheet between them
    for (const b of high) for (const q of [b, low.shift()]) if (q) P.sign(nobody, ...q);
    for (const b of low) P.sign(nobody, ...b);
  }

  // ---- the houses of Bangla Road ----
  // both sides of the street together, three at a time; on a phone each for itself (but for two pairs, a place has 64 parts at most), so that only the one at hand is drawn fine
  {
    const L = [...H].sort((a, b) => a.s - b.s);
    for (let i = 0, k = 1, n; i < L.length; i += n, k++) {
      n = P.small ? (i < 38 || i > 41 ? 1 : 2) : 3;
      const some = L.slice(i, i + n);
      P.part(`bangla ${k}`, { near: 75, close: P.small ? 1.5 : 5 }, function* (g) {
        for (const h of some) {
          g.push().move(h.x, y(h.x, h.z) + 0.05, h.z).turn(h.turn); // prettier-ignore
          // white chalk on a dark board
          venue(g, {
            ...h,
            write: (g, lines, w, t) => P.sign(g, lines, w, t, { back: 0x20231f, ink: 0xf4efe0, night: 0.5, thick: 0.03 }),
          });
          for (const e of [0, 1]) flank(g, h, e ? 1 : -1, h.low[e], h.low[e] < 1 && (h.s < 40 || h.k % 2 === e));
          // the name: a lit board over the open front, another upright at the pillar for those who come along
          const at = h.top === 'frame' ? h.h1 + h.floors * 3.3 + 0.75 : h.h1 - 0.62; // prettier-ignore
          if (h.top === 'frame') g.at(0, at, -0.1, 0, 1, (g) => P.sign(g, ...over(h)));
          else g.at(0, at, 0.98, 0, 1, (g) => P.sign(g, ...over(h)));
          if (g.fine && h.k % 3 === 0 && h.neon)
            g.at((h.k % 2 ? -1 : 1) * (h.w / 2 - 0.3), h.h1 + 0.5, 1.3, 90, 1, (g) => {
              g.ink('plain', 0x17131f).box(0, 0, 0, 1.5, 1.5, 0.16, { under: true }).ink('neon', h.glow).solid(false);
              for (const e of [0, 1.44]) g.box(0, e, 0, 1.56, 0.06, 0.2, { under: true });
              g.at(0, 0.75, 0.04, 0, 1, (g) => neon(g, h.neon, 1.05)).at(0, 0.75, -0.04, 180, 1, (g) => neon(g, h.neon, 1.05)).solid(true);
            }); // prettier-ignore
          g.pop();
          yield;
        }
      });
    }
  }
  // ---- hotels and restaurants along the beach road, on their outlines ----
  // corners, towards what they look, storeys (0: a restaurant under thatch), colour, colour of the ends, name
  const BESIDE = [
    [[[19.5, 39.3], [45.8, 48.8], [53.9, 26.3], [27.7, 16.9]], [0, 20], 4, 0xe8dcc4, 0xb8603a, ['ANDAMAN PEARL', 'โรงแรมไข่มุกอันดามัน']],
    [[[46.3, 54.9], [18.2, 43.5], [8.8, 66.2], [36.9, 77.6]], [-10, 48], 6, 0xd4dcd8, 0x2a6a78, ['SEA HIBISCUS HOTEL', 'โรงแรมปอทะเล']],
    [[[30.6, 78.9], [0.7, 64.4], [-5.1, 76.1], [24.8, 90.6]], [-20, 70], 3, 0xe8c89a, 0x8a4a3a, ['BAAN TALAY', 'บ้านทะเล']],
    [[[23.1, 105.5], [7.5, 139.1], [41, 154.5], [56.7, 120.9]], [-10, 115], 7, 0xe4e0d6, 0xc88a3a, ['GOLDEN BAY RESORT', 'อ่าวทองรีสอร์ท']],
    [[[-26.8, 122.6], [-43.3, 154.4], [-4.4, 174.4], [12.1, 142.6]], [-60, 130], 5, 0xd8c8b0, 0x3a6a5a, ['THE LONG TAIL', 'เรือหางยาว']],
    [[[36.1, -34], [6, -49.6], [-3.2, -31.9], [25.6, -17.9]], [40, -45], 0],
    [[[60.1, -72.1], [23.3, -89.7], [19.4, -81.6], [56.1, -64]], [70, -75], 0],
    [[[53, -60.5], [18.4, -76.4], [12.8, -64.4], [47.3, -48.4]], [62, -58], 0],
  ].map(([c, to, floors, wall, trim, name], i) => ({ ...frame4(c, to), floors, wall, trim, name, seed: i * 3 + 1, y: max(...c.map((q) => y(...q)), y(c.reduce((s, q) => s + q[0], 0) / 4, c.reduce((s, q) => s + q[1], 0) / 4)) })); // prettier-ignore
  for (const [i, some] of [BESIDE.slice(0, 3), BESIDE.slice(3, 5), BESIDE.slice(5)].entries())
    P.part(`beside the road ${i + 1}`, { near: P.small ? 140 : 170, close: P.small ? 7 : 16 }, function* (g) {
      for (const h of some) {
        g.at(h.x, h.floors ? y(h.x, h.z) : h.y, h.z, h.turn, 1, (g) =>
          h.floors ? hotel(g, { ...h, sign: (g, w, t) => P.sign(g, h.name, w, t, { back: 0x1c2a34, ink: 0xffe8b8, night: 1, thick: 0.12 }) }) : shack(g, h),
        );
        yield;
      }
    }); // prettier-ignore
  for (const h of BESIDE) { const a = (h.turn * PI) / 180, d = h.floors ? h.d * 0.5 - 1.6 : 0; for (const k of [-0.28, 0.28]) P.lamp(h.x + sin(a) * d + cos(a) * h.w * k, y(h.x, h.z) + 3, h.z + cos(a) * d - sin(a) * h.w * k, 0.8, 0xffc888, { spark: false, r: 10 }); } // prettier-ignore

  // guests at the tables of the thatched restaurants
  for (const h of BESIDE)
    if (!h.floors) {
      const a = (h.turn * PI) / 180;
      P.seat(guests(h).map(([x, v, z, t]) => [h.x + x * cos(a) + z * sin(a), h.y + v, h.z - x * sin(a) + z * cos(a), h.turn + t])); // prettier-ignore
    }
  // guests on the stools of the bars
  for (const h of H)
    if (h.kind === 'bar') {
      const d = min(h.d - 1, 9.5) - 0.2, w = h.w - 0.7, c = min(w * 0.62, 6), a = (h.turn * PI) / 180, rows = []; // prettier-ignore
      for (let i = 0; i < c / 0.75; i++) {
        if (any(h.k * 3 + i, 8) < 0.45) continue;
        const x = -w * 0.1 - c / 2 + 0.4 + i * 0.75, z = -d * 0.52 + 0.75; // prettier-ignore
        rows.push([h.x + x * cos(a) + z * sin(a), y(h.x, h.z) + 0.05 + 0.12 + 0.8, h.z - x * sin(a) + z * cos(a), h.turn + 180 + 30 * (any(h.k, i) - 0.5)]); // prettier-ignore
      }
      if (rows.length) P.seat(rows);
    }
  // the street from wall to wall
  const LINE = [[22, -18.9, -2.6], [58.7, -15.8, -1.3], [63, -12.6, -1.1], [83.4, -11.6, -0.2], [95.3, -11, 0.4], [111.9, -9.9, 1.2], [112, -19.3, 1.2], [128.5, -18.8, 2], [128.6, -11.8, 2], [147.7, -11.2, 2.9], [155.4, -9.1, 3.4], [162.9, -9.2, 3.8], [163, -15.1, 3.8], [177, -14.3, 5.1], [195, -14, 6.2], [195.4, -14, 16], [208, -14, 16.2], [208.7, -14, 18.4], [224.4, -14, 18], [224.5, -14.2, 8.3], [259, -15.3, 8.3], [277, -16.1, 7], [280.5, -10.1, 7.1], [288, -10.4, 9.6], [312.5, -11.4, 9.6], [330, -11.6, 9.8], [330.1, -8.4, 4.4], [361.5, -8.4, 4.2]]; // prettier-ignore
  // and what one stands on there: thin floors that lie on the slabs, so that nothing grows through them (js/land/floors.js)
  const laid = [], lay = (s0, t0, s1, t1) => {
    const n = max(1, round((s1 - s0) / 4)), m = max(1, round((t1 - t0) / 4)), at = (i, k) => { const [x, z] = W(s0 + ((s1 - s0) * i) / n, t0 + ((t1 - t0) * k) / m); return [x, y(x, z) + 0.05, z]; }; // prettier-ignore
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) laid.push([at(i, k), at(i, k + 1), at(i + 1, k)], [at(i + 1, k), at(i, k + 1), at(i + 1, k + 1)]); // prettier-ignore
  }; // prettier-ignore
  lay(10, -34, 22.2, 9);
  for (let i = 1; i < LINE.length; i++) if (LINE[i][0] - LINE[i - 1][0] > 0.2) lay(LINE[i - 1][0], max(LINE[i - 1][1], LINE[i][1]), LINE[i][0], min(LINE[i - 1][2], LINE[i][2])); // prettier-ignore
  P.bump({ floors: laid });
  P.part('street', { near: 260, solid: false, cast: false }, (g) => {
    for (let i = 1; i < LINE.length; i++) {
      const [a, b] = [LINE[i - 1], LINE[i]];
      if (b[0] - a[0] < 0.2) continue;
      P.paving(g, [W(a[0] - 0.12, a[1] - 0.8), W(b[0], b[1] - 0.8), W(b[0], b[2] + 0.8), W(a[0] - 0.12, a[2] + 0.8)], { mat: 'slabs', colour: 0x8f8a84, ink: { age: 0.4 }, lift: 0.05 }); // prettier-ignore
    }
    // the forecourt between the beach road and the first houses
    P.paving(g, [W(9, -34), W(22.2, -34), W(22.2, 9), W(12, 9)], { mat: 'slabs', colour: 0xa89a8a, ink: { age: 0.6 }, lift: 0.04 }); // prettier-ignore
    for (const h of BESIDE) {
      const a = (h.turn * PI) / 180, at = (u, v) => [h.x + u * cos(a) + v * sin(a), h.z - u * sin(a) + v * cos(a)], q = h.w / 2, f = h.d / 2; // prettier-ignore
      P.paving(g, [at(-q, f - 0.5), at(q, f - 0.5), at(q, f + (h.floors ? 6.5 : 2.4)), at(-q, f + (h.floors ? 6.5 : 2.4))], { mat: 'slabs', colour: 0xb0a290, ink: { age: 0.6 }, lift: 0.05 }); // prettier-ignore
    }
    // a gutter of darker stone down each side
    for (const t of [-1, 1]) P.path(g, [[26, -9.6], [60, -7.2], [100, -4.8], [150, -3.4], [200, -3], [270, -3.6], [328, -1.2], [340, -2], [361, -2]].map(([s, m]) => W(s, m + t * 3)), 0.5, { mat: 'granite', lift: 0.07 }); // prettier-ignore
  });

  // ---- the arch at the beach end, strings of light over the street ----
  // one arch by the beach, one where the street meets the road behind
  for (const [name, s, t] of [
    ['arch', 33, -10.2],
    ['arch in the east', 356, -2.2],
  ]) {
    const [gx, gz] = W(s, t);
    P.part(name, { near: 200, close: 30 }, (g) => {
      // prettier-ignore
      g.at(gx, y(gx, gz), gz, TURN - 90, 1, (g) => {
      const w = 13.2, h = 6.2; // prettier-ignore
      for (const s of [-1, 1]) {
        g.ink('granite', 0x4a4a50).box((s * w) / 2, 0, 0, 0.9, 0.7, 0.9);
        g.ink('steel', 0x3a4048);
        if (g.fine)
          for (const [a, b] of [[-0.28, -0.28], [0.28, -0.28], [0.28, 0.28], [-0.28, 0.28]]) g.box((s * w) / 2 + a, 0.7, b, 0.08, h, 0.08, { no: 'y' }); // prettier-ignore
        else g.box((s * w) / 2, 0.7, 0, 0.5, h, 0.5, { no: 'y' });
        if (g.fine) for (let i = 0; i < 9; i++) g.beam([(s * w) / 2 - 0.28, 0.7 + i * 0.68, 0.28], [(s * w) / 2 + 0.28, 1.38 + i * 0.68, 0.28], 0.04).beam([(s * w) / 2 + 0.28, 0.7 + i * 0.68, -0.28], [(s * w) / 2 - 0.28, 1.38 + i * 0.68, -0.28], 0.04); // prettier-ignore
      }
      const bow = (r, o = 0) => Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [(t * w) / 2, h + 0.7 + (1 - t * t) * 1.7 + r, o]; }); // prettier-ignore
      g.ink('steel', 0x3a4048).solid(false);
      for (const [r, o] of [[-0.75, 0], [0.75, 0]]) g.tube(bow(r, o).map((p) => [...p, 0.09]), 6); // prettier-ignore
      for (const [c, r] of [[0xff3f8f, 0.95], [0x35c8ff, -0.95]]) for (const o of [-0.22, 0.22]) g.ink('neon', c, { q: 0.2 }).tube(bow(r, o).map((p) => [...p, 0.05]), 5, { caps: false }); // prettier-ignore
      for (const a of [0, 180]) g.at(0, h + 1.62, 0, a, 1, (g) => g.at(0, 0, 0.12, 0, 1, (g) => P.sign(g, ...ARCH))); // prettier-ignore
      g.both((g) => g.at(5.1, h + 1.6, 0.1, 0, 1, (g) => neon(g, 'palm', 1.5, 0.3)));
    });
    });
  }
  const bulbs = [], wires = []; // prettier-ignore
  for (let s = 44, i = 0; s < 352; s += 9, i++) {
    const L = LINE.filter((q) => q[0] <= s).pop(), a = W(s, max(-14, L[1]) + 0.6), b = W(s + (i % 2 ? 7 : -5), L[2] > 9 ? 8 : L[2] - 0.6), Y = y(...a) + 6.4; // prettier-ignore
    wires.push([a, b, Y]);
    const n = round(hypot(b[0] - a[0], b[1] - a[1]) / 0.95);
    for (let k = 1; k < n; k++) { const t = k / n; bulbs.push([a[0] + (b[0] - a[0]) * t, Y - 0.12 - 2.6 * t * (1 - t), a[1] + (b[1] - a[1]) * t, 0, 1, [0xffd890, 0xff80b0, 0x90e0ff, 0xffd890][(i + (k >> 2)) % 4]]); } // prettier-ignore
  }
  P.part('strings of light', { near: 70, close: 0, solid: false, cast: false }, (g) => {
    for (const [x, Y, z, , , c] of bulbs) g.ink('lamp', c, { glow: 0.5 }).ball(x, Y, z, 0.085, 0.11, 0.085, g.fine && !P.small ? 6 : 3); // prettier-ignore
    if (g.fine) for (const [a, b, Y] of wires) g.ink('metal', 0x222224).tube(Array.from({ length: P.small ? 5 : 8 }, (_, i, n = P.small ? 4 : 7) => ((t) => [a[0] + (b[0] - a[0]) * t, Y - 2.6 * t * (1 - t), a[1] + (b[1] - a[1]) * t, 0.012])(i / n)), 3, { caps: false }); // prettier-ignore
  });

  yard(P, W, TURN);
  for (const [s, c] of [[334, 0xffb52e], [350, 0xff9a70]]) { const [x, z] = W(s, -2); P.lamp(x, y(x, z) + 4.6, z, 0.2, c, { spark: false, r: 11 }); } // prettier-ignore
  P.crowd(...W(344, -4), 5, 3);
  P.crowd(...W(352, 0), 4, 2.4);

  // ---- out on the street: a ring for Thai boxing, the garden with tables, stalls ----
  P.part('ring for boxing', { near: 110, close: 14 }, (g) => {
    const [x, z] = W(216.5, 13.6);
    g.at(x, y(x, z), z, TURN, 1, (g) => {
      g.ink('cloth', 0x2a4a8a)
        .box(0, 0, 0, 6.4, 0.95, 6.4, { no: 'yY' })
        .ink('cloth', 0xd8d4c8)
        .box(0, 0.95, 0, 6.6, 0.06, 6.6, { under: true });
      for (const [a, b, c] of [[1, 1, 0xc8302a], [-1, -1, 0x2a5ac8], [1, -1, 0xf0ece0], [-1, 1, 0xf0ece0]]) g.ink('plain', c).box(a * 2.95, 1.0, b * 2.95, 0.26, 1.45, 0.26); // prettier-ignore
      for (const [i, c] of [[0, 0xc8302a], [1, 0xf0ece0], [2, 0x2a5ac8], [3, 0xf0ece0]]) for (let k = 0; k < 4; k++) g.push().turn(k * 90).ink('plain', c).tube([[-2.95, 1.35 + i * 0.3, 2.95, 0.025], [0, 1.33 + i * 0.3, 2.93, 0.025], [2.95, 1.35 + i * 0.3, 2.95, 0.025]], 5).pop(); // prettier-ignore
      // a roof of lamps over it
      g.ink('steel', 0x4a4e54).each([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 3.6, 0, b * 3.6]), (g) => g.box(0, 0, 0, 0.14, 5, 0.14)); // prettier-ignore
      for (let k = 0; k < 4; k++)
        g.push()
          .turn(k * 90)
          .box(0, 4.86, 3.6, 7.3, 0.16, 0.16, { under: true })
          .pop();
      g.ink('lamp', 0xfff4e0).each([[-1.6, 4.8, -1.6], [1.6, 4.8, 1.6], [1.6, 4.8, -1.6], [-1.6, 4.8, 1.6]], (g) => g.box(0, 0, 0, 0.9, 0.08, 0.4, { under: true })); // prettier-ignore
      g.at(0, 5.05, 3.66, 0, 1, (g) => P.sign(g, ['มวยไทย', 'MUAY THAI EVERY NIGHT'], 4, 1, { back: 0x7a1812, ink: 0xffe08a, night: 0.9 })).at(0, 5.05, -3.66, 180, 1, (g) => P.sign(g, ['มวยไทย', 'MUAY THAI EVERY NIGHT'], 4, 1, { back: 0x7a1812, ink: 0xffe08a, night: 0.9 })); // prettier-ignore
    });
  });
  const STALLS = [[116, -16, 180, 'food'], [120, -16.4, 180, 'fruit'], [124.5, -15.8, 180, 'food'], [186, -12, 0, 'food'], [190, -12.4, 0, 'cloth'], [206, -12, 0, 'fruit'], [200, 13, 180, 'flowers'], [230, 6.6, 180, 'food'], [257, -13.4, 0, 'cloth'], [45, -16.2, 0, 'fruit'], [52, -15.4, 0, 'food'], [165, -13, 0, 'food'], [14, -8, 90, 'food'], [12, -12.4, 90, 'fruit']]; // prettier-ignore
  const CRATES = [
    [62, -13.6, 0, 2],
    [149.4, -9.6, 0, 5],
    [170.4, 3.6, 180, 7],
    [234, 7.4, 180, 3],
    [278.6, -11, 0, 9],
    [18, -14.6, 90, 4],
  ];
  // in stretches of the street, so that only the one at hand is built in full
  [
    [0, 90],
    [90, 160],
    [160, 215],
    [215, 330],
  ].forEach(([from, to], n) =>
    P.part('stalls ' + (n + 1), { near: 110, close: P.small ? 6 : 12 }, (g) => {
      const here = ([s]) => s >= from && s < to;
      if (g.fine) for (const [s, t, a, k] of CRATES.filter(here)) { const [x, z] = W(s, t); g.at(x, y(x, z) + 0.05, z, a + TURN, 1, (g) => crates(g, k)); } // prettier-ignore
      STALLS.forEach(([s, t, a, goods], i) => {
        if (!here([s])) return;
        const [x, z] = W(s, t);
        g.nook((g) => g.at(x, y(x, z) + 0.05, z, a + TURN, 1, (g) => {
          stall(g, 2, {
            goods,
            cover: i % 2 ? 'parasol' : 'awning',
            colour: COATS[i % 6],
            seed: i,
          });
          if (g.fine)
            g.solid(false)
              .ink('neon', GLOWS[i % 6])
              .box(0, 2.05, 0.4, 1.7, 0.04, 0.04, { under: true })
              .solid(true);
        }), P.small ? 6 : 12); // each comes in full by itself
      });
    }),
  );

  // ---- the beach road: tuk-tuks, the name in tall letters, lamps, benches ----
  const front = [-130, -108, -86, -64, -42, 26, 48, 70, 92, 114, 136, 158, 180].map((z) => [between(LAND, z) + 7, z]);
  // the middle of the road, 8.4 m wide, and a spot beside its lanes towards the sea: what waits there stands off the lanes, never in them
  const ROAD = [[-90, 79], [-50, 57.6], [-20, 37], [0, 22], [20, 7], [40, -6.3], [60, -17], [100, -37], [160, -66]]; // prettier-ignore
  const beside = (z, off, along = 0) => { const k = (between(ROAD, z + 1) - between(ROAD, z - 1)) / 2, l = Math.hypot(k, 1), nx = -k / l, nz = -1 / l; return [between(ROAD, z) + nz * off + nx * along, z - nx * off + nz * along, (Math.atan2(nx, nz) * 180) / PI]; }; // prettier-ignore
  const tuks = [[-19, 0], [-19, 4.3], [-19, 8.6], [21, 0], [21, 4.3], [21, 8.6], [-61, 0]].map(([k, along], i) => { const [x, z, a] = beside(k, 5.5, along); return [x, y(x, z) + 0.04, z, a, 1, [0xc8261e, 0xe04a8a, 0xf0b020, 0x2a7ab8, 0xc8261e, 0x3a9a5a, 0xc8261e][i]]; }); // prettier-ignore
  // scooters nose to the kerb in rows, as everywhere
  const PAINT = [0xc8261e, 0x2a5aa8, 0xe8e8e4, 0x1e1e22, 0xe04a8a, 0x3a9a8a, 0xf0b020], bikes = []; // prettier-ignore
  for (const [k, n] of [[-38, 11], [31, 8], [54, 12], [88, 10], [131, 9]]) for (let i = 0; i < n; i++) { if (any(k + i, n) < 0.14) continue; const [x, z, a] = beside(k, 5.6, i * 0.74); bikes.push([x, z, a + 90 + 8 * (any(i, k) - 0.5), PAINT[floor(any(i, k) * 7)]]); } // prettier-ignore
  const POLES = [-84, -53, -12, 8, 36, 66, 100, 148].map((z) => beside(z, 5));
  // in three pieces along the shore: only the one a visitor stands in is there in its finest shape
  for (const [part, from, to] of [['north', -1e3, -35], ['middle', -35, 40], ['south', 40, 1e3]]) P.part('beach road ' + part, { near: 110, close: P.small ? 7 : 14 }, function* (g) {
    const here = (z) => z >= from && z < to;
    for (const [x, b, z, a, , c] of tuks) if (here(z)) (g.at(x, b, z, a, 1, (g) => tuktuk(g, c)), yield); // prettier-ignore
    for (const [x, z, a, c] of bikes) if (here(z))
      g.at(x, y(x, z) + 0.02, z, a, 1, (g) =>
        g.fine ? scooter(g, c) : g.ink('plain', c).box(0, 0.25, -0.15, 0.24, 0.6, 1.4, { no: 'x' }),
      );
    yield;
    for (const [x, z] of POLES) if (here(z)) g.at(x, y(x, z) - 0.2, z, TURN + 90, 1, (g) => pole(g, 9.4));
    if (g.fine) POLES.slice(1).forEach((q, i) => { const p = POLES[i]; if (here(p[1])) cables(g, [p[0], y(...p) + 9.2, p[1]], [q[0], y(...q) + 9.2, q[1]], g.close ? 9 : 6); }); // prettier-ignore
    for (const [x, z] of front) if (here(z)) g.at(x, y(x, z), z, 0, 1, (g) => lampPost(g, 4.2, { colour: 0x2a4a5a }));
    for (const z of [-120, -98, -76, -54, 37, 59, 81, 103, 125, 147, 169]) if (here(z)) { const x = between(LAND, z) + 6.4; g.at(x, y(x, z), z, 270 + slant, 1, (g) => bench(g, 2)); } // prettier-ignore
    for (const [z, goods, c] of [[-90, 'fruit', 1], [-60, 'food', 2], [50, 'food', 0], [86, 'fruit', 4], [120, 'cloth', 5]]) if (here(z)) { const x = between(LAND, z) + 9; g.nook((g) => g.at(x, y(x, z), z, 270 + slant, 1, (g) => stall(g, 2.4, { goods, cover: 'parasol', colour: COATS[c], seed: z })), P.small ? 7 : 14); } // prettier-ignore
    if (part !== 'middle') return;
    const x = -14, z = -4; // prettier-ignore
    g.at(x, y(x, z), z, 74, 1, (g) => {
      g.ink('granite', 0x8a8680, { age: 0.3 }).box(0, -0.4, 0, 20.5, 0.75, 1.5);
      const mix = [0x2a8ab8, 0x2a8ab8, 0x2a8ab8, 0x2a8ab8, 0x2a8ab8, 0x2a8ab8, 0, 0xe85a3a, 0xe85a3a, 0xe85a3a, 0xe85a3a, 0xe85a3a]; // prettier-ignore
      let i = 0;
      g.at(0, 0.35, 0, 0, 1, (g) => letters(g, 'PATONG BEACH', 1.9, (g) => g.ink('glaze', mix[i++] || 0xffffff, { glow: 0.8 })));
    });
  });
  for (const [x, z] of front) P.lamp(x, y(x, z) + 4.2, z, 0.7, 0xffe0b0);
  P.part('walk by the sand', { near: 220, solid: false, cast: false }, (g) => {
    P.path(g, [-140, -110, -80, -50, -25].map((z) => [between(LAND, z) + 4.5, z]), 3.4, { mat: 'bricks', colour: 0xb07a60, edge: 0.14, smooth: 2 }); // prettier-ignore
    P.path(g, [18, 45, 75, 105, 135, 165, 195].map((z) => [between(LAND, z) + 4.5, z]), 3.4, { mat: 'bricks', colour: 0xb07a60, edge: 0.14, smooth: 2 }); // prettier-ignore
    P.path(
      g,
      [
        [-24, -22],
        [-19, -8],
        [-14, 4],
        [-18, 20],
      ],
      5,
      { mat: 'bricks', colour: 0xb07a60, smooth: 2 },
    );
    P.path(
      g,
      [
        [12, 0],
        [2, -4],
        [-12, -8],
      ],
      5,
      { mat: 'bricks', colour: 0xb07a60, smooth: 2 },
    );
  });
  // ---- the sand ----
  const shades = [], mats = []; // prettier-ignore
  for (let z = -118, r = 0; z < 190; z += 4.6, r++) {
    if ((z > -14 && z < 12) || (z > 76 && z < 90)) continue; // ways to the water are kept free
    for (const k of [0.56, 0.72]) {
      const Z = z + (k > 0.6 ? 2 : 0) + any(r, k) * 0.7, X = beach(Z, k), c = floor(r / 7) % 4; // prettier-ignore
      shades.push([X, y(X, Z) - 0.05, Z, any(r, k * 3) * 50, 1, [0xd8402c, 0x2a7ab0, 0xf0b428, 0x3a9a6a][c]]);
      for (const e of [-0.55, 0.55])
        mats.push([X - 0.5 + e * 0.34, y(X, Z) + 0.02, Z + e, 270 + slant, 1, [0xf0e8d4, 0x5aa0c0, 0xe8d090, 0xe0e8e0][c]]);
    }
  }
  for (const [half, from, to] of [['north', -1e3, 24], ['south', 24, 1e3]]) P.part('sand ' + half, { near: 130, close: P.small ? 7 : 15 }, function* (g) {
    const here = (z) => z >= from && z < to;
    for (const [x, b, z, a, , c] of shades) if (here(z)) g.at(x, b, z, a, 1, (g) => umbrella(g, 2.5, [c, c, 0xf0ece0, 0xf0ece0]));
    yield;
    for (const [x, b, z, a, , c] of mats) if (here(z))
      g.at(x, b, z, a, 1, (g) => (g.fine ? mat(g, c) : g.ink('cloth', c).box(0, 0.05, 0, 0.62, 0.12, 1.7, { no: 'xXzZ' })));
    yield;
    for (const z of [-2, 83]) if (here(z)) {
      const x = beach(z, 0.62);
      g.at(x, y(x, z) - 0.1, z, 270 + slant, 1, guard);
      // flags of red over yellow: swim between them
      for (const e of [-9, 9]) { const X = beach(z + e, 0.3); g.at(X, y(X, z + e), z + e, 60, 1, (g) => g.ink('steel', 0xe8e8e4).box(0, 0, 0, 0.05, 2.6, 0.05).ink('cloth', 0xd8302a, { p: 0.6 }).quad([0, 2.2, 0], [0.9, 2.2, 0], [0.9, 2.6, 0], [0, 2.6, 0]).ink('cloth', 0xf4c428, { p: 0.6 }).quad([0, 1.8, 0], [0.9, 1.8, 0], [0.9, 2.2, 0], [0, 2.2, 0])); } // prettier-ignore
    }
    // a net for volleyball
    const x = beach(-48, 0.4), z = -48; // prettier-ignore
    if (here(z)) g.at(x, y(x, z), z, slant, 1, (g) => { g.ink('teak', 0x8a6a48).both((g) => g.tube([[3.6, -0.2, 0, 0.06], [3.6, 2.5, 0, 0.05]], 6)).ink('cloth', 0xe8e8e0).quad([-3.6, 1.5, 0], [3.6, 1.5, 0], [3.6, 1.56, 0], [-3.6, 1.56, 0]).quad([-3.6, 2.36, 0], [3.6, 2.36, 0], [3.6, 2.44, 0], [-3.6, 2.44, 0]).solid(false).ink('metal', 0xd8d8d0); if (g.fine) for (let i = 0; i <= 24; i++) g.box(-3.6 + i * 0.3, 1.5, 0, 0.012, 0.9, 0.012); }); // prettier-ignore
    // long-tails drawn up on the sand, their sterns in the water
    const BOATS = [[-92, 0x2a7ab0, 10], [-85, 0xc8402c, 9], [-78, 0x3a9a5a, 11], [30, 0xe0a030, 10], [37.5, 0x2a7ab0, 11], [45, 0xc8402c, 9.5], [52, 0x7a3a8a, 10], [132, 0x3a9a5a, 11], [140, 0x2a7ab0, 9.5]]; // prettier-ignore
    for (const [z, colour, l] of BOATS) if (here(z)) {
      const x = beach(z, 0.0);
      g.push().move(x, max(-2.95, y(x, z)) + l * 0.02, z).turn(90 + slant + (any(z, 1) - 0.5) * 14).tilt(-2.4); // prettier-ignore
      boat(g, l, { colour });
      g.pop();
      if (g.fine) { const X = beach(z, 0.42); g.ink('rope').solid(false).tube([[x + l * 0.46, y(x, z) + 1.6, z - l * 0.17, 0.02], [(x + X) / 2 + 2, y(X, z) - 0.2, z - 3, 0.02], [X, y(X, z), z - 4, 0.02]], 4).solid(true); } // prettier-ignore
      yield;
    }
  });
  // others ride at anchor, one tows a parachute round the bay
  [[-122, 0.4, 60, 0], [-150, 0.8, 84, 2.1], [-128, 0.1, 108, 4.4], [-104, 0.7, -52, 1.2]].forEach(([x, k, z, a], i) =>
    P.moves('at anchor ' + (i + 1), { at: [x, -2.95, z], far: 700, cast: false }, (g) => boat(g, 10, { colour: [0xe0a030, 0x2a7ab0, 0xc8402c, 0x3a9a5a][i] }), (o, t) => {
      o.position.y = -2.93 + 0.07 * sin(t * 0.9 + a);
      o.rotation.set(0.02 * sin(t * 0.7 + a), k * 2 + 0.12 * sin(t * 0.09 + a), 0.035 * sin(t * 1.1 + a * 2));
    }),
  ); // prettier-ignore
  const course = (t) => { const a = t * 0.035; return [-330 + 130 * cos(a), 40 + 190 * sin(a), atan2(-130 * sin(a), 190 * cos(a))]; }; // prettier-ignore
  P.moves('speedboat', { at: [-330, -2.9, 40], far: 1200, cast: false }, (g) => {
    g.ink('glaze', 0xf4f2ea).loft([[1, 0.75], [0.8, 0.2], [0.2, -0.3]], [[-1, -3], [1, -3], [1.05, 0], [0.7, 2.2], [0, 3.6], [-0.7, 2.2], [-1.05, 0]].reverse()).ink('glaze', 0x2a6ab0).box(0, 0.75, -0.6, 1.4, 0.5, 1.6).ink('steel').tube([[-0.9, 0.7, -1.6, 0.04], [-0.8, 2.3, -1.6, 0.04], [0.8, 2.3, -1.6, 0.04], [0.9, 0.7, -1.6, 0.04]], 6); // prettier-ignore
    g.ink('plain', 0xf4f8fa).solid(false).quad([-0.5, 0.05, -3], [0.5, 0.05, -3], [2.6, 0.02, -16], [-2.6, 0.02, -16], { E: false });
  }, (o, t) => { const [x, z, a] = course(t); o.position.set(x, -2.92 + 0.08 * sin(t * 3), z); o.rotation.set(-0.06, a, 0); }); // prettier-ignore
  P.moves('parachute', { at: [-330, 40, 40], far: 1600, cast: false }, (g) => {
    const C = [0xe0402c, 0xf4c430, 0x2a8ac0, 0xf4f0e6], n = 16; // prettier-ignore
    for (let i = 0; i < n; i++) g.ink('cloth', C[i % 4]).sheet((u, v) => { const a = ((i + u) / n) * 2 * PI, b = (v * PI) / 2.1; return [4.4 * sin(b) * cos(a), 3.1 * cos(b), 4.4 * sin(b) * sin(a)]; }, 2, 4, { thick: 0.03 }); // prettier-ignore
    g.ink('rope');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; g.tube([[4.38 * cos(a), 0.2, 4.38 * sin(a), 0.02], [0.2 * cos(a), -6.4, 0.2 * sin(a), 0.02]], 3); } // prettier-ignore
    g.ink('cloth', 0xe05a2a).ball(0, -7, 0, 0.22, 0.36, 0.18, 8).ink('plain', 0xc89a78).ball(0, -6.5, 0, 0.12, 0.15, 0.12, 8).ink('cloth', 0x2a4a7a).both((g) => g.tube([[0.1, -7.3, 0, 0.09], [0.14, -7.6, 0.35, 0.07], [0.14, -8.0, 0.3, 0.05]], 6)); // prettier-ignore
    g.ink('rope').tube([[0, -6.6, 0, 0.02], [0, -40, 46, 0.02]], 3);
  }, (o, t) => { const [x, z, a] = course(t - 1.2); o.position.set(x - 46 * sin(a), 37 + 2.4 * sin(t * 0.3), z - 46 * cos(a)); o.rotation.set(0, a, 0.05 * sin(t * 0.5)); }); // prettier-ignore

  music(
    P,
    W,
    TURN,
    STALLS.filter((q) => q[3] === 'food'),
  );

  // ---- light: pools of colour down the street ----
  // the light of a sign is paler than the sign and no colour outshines the others: faces under a green one stay faces
  const pale = (c) => [16, 8, 0].reduce((s, k) => s | (round(((c >> k) & 255) * 0.62 + ((0xffd8b8 >> k) & 255) * 0.38) << k), 0);
  const even = (c) => min(1, 0.5 / (0.21 * (((c >> 16) & 255) / 255) ** 2.2 + 0.72 * (((c >> 8) & 255) / 255) ** 2.2 + 0.07 * ((c & 255) / 255) ** 2.2)); // prettier-ignore
  H.forEach((h) => { const a = (h.turn * PI) / 180, x = h.x + sin(a) * 1.6, z = h.z + cos(a) * 1.6; P.lamp(x, y(h.x, h.z) + 3.2, z, 0.5 * even(pale(h.glow)), pale(h.glow), { spark: false, r: 8 }); const d = min(h.d - 1, h.kind === 'shop' ? 6 : 9.5) * 0.45; P.lamp(h.x - sin(a) * d, y(h.x, h.z) + 2.9, h.z - cos(a) * d, 0.75, 0xffb868, { spark: false, r: 7 }); }); // prettier-ignore

  // ---- trees, people, sound ----
  const T = [];
  for (const z of [-126, -104, -82, -70, -46, -30, 24, 34, 56, 66, 88, 98, 112, 128, 144, 160, 176]) T.push(['coconut', between(LAND, z) + 2 + 5 * any(z, 2), z + 3 * any(z, 4), 9 + 5 * any(z, 6)]); // prettier-ignore
  for (const [k, x, z, h] of [['fig', -2, -30, 11], ['tamarind', -4, 30, 10], ['fig', -28, 62, 12], ['tamarind', -54, 116, 10], ['mango', 14, -66, 9], ['coconut', -10, 6, 12], ['coconut', -6, 8.6, 9], ['royal', 8, -10.5, 9]]) T.push([k, x, z, h]); // prettier-ignore
  T.forEach(([k, x, z, h], i) => P.tree(k, x, z, h, { turn: i * 71 }));
  const street = [[24, -10.4], [60, -7.2], [100, -4.8], [150, -3.4], [200, -3], [270, -3.6], [328, -1.2]].map(([s, t]) => W(s, t)); // prettier-ignore
  P.walk(street, { width: 6.5, perMetre: 0.75 });
  P.walk(
    [-130, -90, -50, -20, 10, 45, 90, 135, 180].map((z) => [between(LAND, z) + 4.4, z]),
    { width: 2.6, perMetre: 0.24 },
  );
  P.walk(
    [-120, -60, 0, 60, 120, 180].map((z) => [beach(z, 0.14), z]),
    { width: 5, perMetre: 0.22 },
  );
  for (const [s, t, n, a] of [[120, -14, 6, 180], [216.5, 8.2, 9, 0], [213, 17.4, 4, 180], [60, -9, 4, 200], [96, -6, 5, 30], [140, -6, 5, 200], [180, -8, 6, 0], [250, -10, 6, 180], [300, -4, 5, 20], [38, -12, 5, 90]]) { const [x, z] = W(s, t); P.crowd(x, z, n, 2.2, { turn: a }); } // prettier-ignore
  for (const [z, k, n] of [
    [-140, 0.3, 4],
    [-96, 0.22, 6],
    [-30, 0.2, 5],
    [34, 0.18, 6],
    [92, 0.2, 6],
    [150, 0.25, 5],
    [-60, 0.35, 5],
    [6, 0.4, 6],
    [66, 0.3, 5],
    [118, 0.4, 4],
  ])
    P.crowd(beach(z, k), z, n, 4);
  for (const [s, r] of [[70, 40], [140, 45], [215, 45], [290, 40]]) { const [x, z] = W(s, -3); P.sound('market', x, 2, z, { r, gain: 0.55 }); P.sound('party street', x, 3, z, { r }); } // prettier-ignore
  // those who stand before the open fronts and look in
  for (const h of H) if (h.k % 2 === 0) { const a = (h.turn * PI) / 180; P.crowd(h.x + sin(a) * 2.6, h.z + cos(a) * 2.6, 2 + (h.k % 3), 1.3, { turn: h.turn + (h.k % 4 ? 180 : 60) }); } // prettier-ignore
  // a bulb over every stall by the beach
  for (const z of [-90, -60, 50, 86, 120]) { const x = between(LAND, z) + 9; P.lamp(x, y(x, z) + 2.0, z, 0.5, 0xffe0b0, { r: 5 }); } // prettier-ignore
  // small circles of friends who sit in the sand and wait for the sun to go
  {
    const rows = [];
    for (let i = 0; i < 16; i++) {
      const z = -150 + i * 20 + 9 * any(i, 1), x = beach(z, 0.2 + 0.24 * any(i, 2)), n = 2 + floor(any(i, 3) * 4); // prettier-ignore
      for (let k = 0; k < n; k++) { const q = z + (k - (n - 1) / 2) * 0.85, w = x + 0.35 * any(i, k); rows.push([w, y(w, q) + 0.1, q, -(90 + slant) + 24 * (any(k, i) - 0.5)]); } // prettier-ignore
    }
    P.seat(rows);
  }
  // the radio of a bar (js/sound/beach.js), one to every fifty metres of the street
  H.filter((h) => h.kind === 'bar').sort((a, b) => a.s - b.s).reduce((s, h) => (h.s - s < 50 ? s : (P.sound('beach bar', h.x, y(h.x, h.z), h.z, { r: 75 }), h.s)), -99); // prettier-ignore
  P.sound('water', beach(0, 0), -2.5, 0, { r: 70, gain: 0.7 });
  P.sound('water', beach(100, 0), -2.5, 100, { r: 70, gain: 0.7 });
  const spot = (id, name, local, [x, z], r, kind, about) => P.point({ id, name, local, x, z, r, kind, about });
  spot(
    'bangla',
    'Bangla Road',
    'ถนนบางลา',
    W(66, -7),
    7,
    'view',
    'By day a street like others. About sunset the barriers go up, the cars stay out and four hundred metres of signs come on.',
  );
  spot('sand', 'Patong Beach', 'หาดป่าตอง', [beach(4, 0.45), 4], 8, 'view', 'The bay opens to the west: the sun goes down into the sea at the end of the street. From May to October the swell is strong; swim only between the flags.'); // prettier-ignore
  spot('ring', 'The boxing ring', 'เวทีมวย', W(216.5, 7.6), 5, 'view', 'Muay Thai uses fists, elbows, knees and shins. Before each bout the fighters dance the wai khru to thank their teachers, to pipe and drums.'); // prettier-ignore
  spot('street-food', 'Street food', 'ของกินริมทาง', W(120, -13.4), 4, 'food', 'Roti with banana from the hot plate, grilled squid, mango with sticky rice: supper on foot, while the music comes from every side.'); // prettier-ignore
  spot('long-tails', 'Long-tail boats', 'เรือหางยาว', [beach(41, 0.16), 41], 6, 'view', 'Named for the long shaft that carries the propeller behind the stern, so that it can be lifted over sand and coral. The ribbons at the bow honour the spirit of the boat.'); // prettier-ignore
}
