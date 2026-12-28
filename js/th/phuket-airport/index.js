// Phuket's airport on its land side: two halls under roofs in waves, the kerb where one is met, the rank with taxis and vans, palms, the car park, the way out.
import { COPY } from '../kit/mats.js';
import { any } from '../kata/coast.js';
import { minibus } from '../promthep/things.js';
import { shape, roof, walls, columns, feet, inside, panes } from '../airport/terminal.js';
import * as F from '../airport/forecourt.js';
import { place, ramp, west } from './place.js';
export { place };
const { KERB, rect } = F;
// the hall for flights within the country, and that for all others further south
const HOME = shape({ x0: -108, x1: 92, back: -80, front: 4, bulge: 8, high: 13, waves: 8, reach: 11 }),
  WORLD = shape({ x0: -360, x1: -188, back: -94, front: 46, bulge: 4, high: 15, waves: 6, swell: 1.7, reach: 9 }); // prettier-ignore
const DOORS = [[-14, 9.4], [14, 9.4]], CROSS = [-14, 14]; // prettier-ignore
const LAND = [-34, 34]; // the piece of the hall that is open to the eye, x from, to
// the roads: before the kerb (18 to 29), the rank behind the island (35 to 43), the car park, and the way out to the east
const KERBS = 18, ISLE = [29, 35], RANK = 43, PARK = [49, 98], OUT = [76, 85]; // prettier-ignore
/** where one can go at once from the rank, country metres */
const TO = {
  patong: { th: 'ป่าตอง', en: 'Patong', E: -243236, N: -647352, yaw: 45 },
  town: { th: 'เมืองเก่าภูเก็ต', en: 'Phuket Old Town', E: -232836, N: -648391, yaw: 93 },
  karon: { th: 'หาดกะรน', en: 'Karon Beach', E: -242750, N: -655505, yaw: 330 },
  promthep: { th: 'แหลมพรหมเทพ', en: 'Promthep Cape', E: -242070, N: -661950, yaw: 235 },
  chalong: { th: 'ท่าเรือฉลอง', en: 'Chalong Pier', E: -237790, N: -655441, yaw: 95 },
};
const TAXI = { th: 'แท็กซี่', en: 'Taxi' }, VAN = { th: 'รถตู้', en: 'Minivan' }; // prettier-ignore
const BAYS = [
  [-29, 'patong', TAXI, 'taxi'], [-20.5, 'karon', TAXI, 'taxi'], [-5, 'town', TAXI, 'taxi'],
  [5, 'promthep', TAXI, 'taxi'], [21.5, 'chalong', VAN, 'van'], [30.5, 'patong', VAN, 'van'],
]; // prettier-ignore
// who is expected, by nobody one knows
const NAMES = [['คุณมะลิ'], ['Family Okafor'], ['Sea View Villa'], ['Lindqvist', '2 persons'], ['WELCOME', 'Mr. Tanaka'], ['ทัวร์เกาะพีพี', 'Phi Phi Tour']]; // prettier-ignore
const FETCH = NAMES.map((n, i) => { const k = [-19.4, -17.6, -8.6, 8.4, 18.6, 20.4][i]; return { n, x: k, z: HOME.face(k) + 3.2 + 0.7 * any(i, 3) }; }); // prettier-ignore
const FLIGHTS = ['09:35  กรุงเทพฯ  BANGKOK        ลงแล้ว LANDED', '09:50  เชียงใหม่  CHIANG MAI     ลงแล้ว LANDED', '10:05  สมุย  SAMUI                 ตรงเวลา ON TIME', '10:20  กรุงเทพฯ  BANGKOK        ตรงเวลา ON TIME']; // prettier-ignore

export function build(P) {
  // ---- the two halls ----
  const quiet = { near: 420, close: 40, solid: false }; // prettier-ignore
  P.part('roof', quiet, (g) => roof(g, HOME));
  P.part('roof abroad', quiet, (g) => roof(g, WORLD, { colour: 0xdfe6ea }));
  P.part('walls', { near: 260, close: 30 }, (g) => walls(g, HOME, { doors: DOORS, clear: LAND, y: KERB }));
  P.bump(panes(HOME, { doors: DOORS, clear: LAND, y: KERB }));
  P.part('walls abroad', { near: 260, close: 20 }, (g) => walls(g, WORLD, { trim: 0x8a5a3c, y: 0 }));
  P.part('columns', { near: 260, close: 30 }, (g) => (columns(g, HOME), columns(g, WORLD, { out: 5.5 })));
  P.part('between the halls', { near: 260 }, (g) => {
    g.ink('paint', 0xdcd8ce, { age: 0.4 }).box(-148, -2, -53, 80, 11, 76).ink('glass', 0x2c4650, { p: 0.4 }).solid(false).box(-148, 4, -14.95, 74, 2.2, 0.05).solid(true); // prettier-ignore
    if (g.fine) for (let x = -178; x < -114; x += 9) g.ink('metal', 0xa8acac, { age: 0.4 }).box(x, 9, -40, 3.4, 1.5, 2.6); // prettier-ignore
  });
  P.part('arrivals', { near: 90, close: 24 }, (g) => inside(g, HOME, P, { a: LAND[0], b: LAND[1], depth: 21, y: KERB, board: FLIGHTS })); // prettier-ignore
  P.part('names of the halls', { near: 330, solid: false }, (g) => {
    for (const [S, x, w, th, en] of [[HOME, -56, 34, 'ท่าอากาศยานภูเก็ต', 'PHUKET AIRPORT'], [HOME, 56, 34, 'อาคารผู้โดยสารภายในประเทศ', 'DOMESTIC'], [WORLD, -274, 38, 'อาคารผู้โดยสารระหว่างประเทศ', 'INTERNATIONAL']]) // prettier-ignore
      g.at(x, 5.3, S.face(x) + 0.5, 0, 1, (g) => (P.sign(g, [th, en], w, 2.7, { back: S === HOME ? 0x3f6f7c : 0x8a5a3c, ink: 0xffffff, night: 0.45, thick: 0.2 }))); // prettier-ignore
    for (const [x] of DOORS) g.at(x, KERB + 3.15, HOME.face(x) + 0.16, 0, 1, (g) => P.sign(g, ['ทางออก · EXIT'], 3.6, 0.7, { back: 0x1f7a4c, ink: 0xffffff, night: 1 })); // prettier-ignore
  });
  // ---- the ground: kerb, roads, island, car park ----
  P.part('roads', { near: 200, close: 24, solid: 'floor', cast: false }, (g) => {
    F.tar(g, [[-152, KERBS], [OUT[1], KERBS], [OUT[1], 126], [OUT[0], 126], [OUT[0], 107], [-112, 107], [-112, 98], [OUT[0], 98], [OUT[0], RANK], [-152, RANK]]); // prettier-ignore
    for (let z = 126; z < 174; z += 8) { const [a, b] = [ramp(z), ramp(z + 8)], [l, r] = OUT; g.quad([l, b, z + 8], [r, b, z + 8], [r, a, z], [l, a, z], { E: false }); } // prettier-ignore
    for (let x = -112; x > -160; x -= 8) { const [a, b] = [west(x - 8), west(x)]; g.quad([x - 8, a, 107], [x, b, 107], [x, b, 98], [x - 8, a, 98], { E: false }); } // prettier-ignore
    F.tar(g, rect(-104, PARK[0], 66, PARK[1]));
    for (const x of [-60, 20]) F.tar(g, rect(x, RANK, x + 7, PARK[0]));
    F.lanes(g, -140, 74, KERBS, ISLE[0], 3, CROSS);
    F.lanes(g, -140, 74, ISLE[1], RANK, 2, CROSS);
    F.lanes(g, -110, 74, 98, 107, 2);
    if (!g.fine) return;
    for (const x of CROSS) (F.zebra(g, x, KERBS, ISLE[0]), F.zebra(g, x, ISLE[1], RANK));
    for (const x of [-120, -70, -36, 40]) for (const z of [23.5, 27.2, 41]) g.at(x, 0, z, 0, 1, F.arrow); // prettier-ignore
    for (const z of [60, 104, 122]) g.at(80.5, 0, z, -90, 1, F.arrow);
    // the bays of the car park
    g.ink('paint', 0xe9e7de, { age: 0.7 });
    for (const [a, b] of ROWS) for (let x = -100; x <= 62; x += 2.7) g.quad([x, 0.05, b], [x + 0.1, 0.05, b], [x + 0.1, 0.05, a], [x, 0.05, a], { E: false }); // prettier-ignore
  });
  P.part('kerb', { near: 200, close: 26, cast: false }, (g) => {
    const X = Array.from({ length: 21 }, (_, i) => -108 + i * 10);
    F.pavement(g, [[-112, KERBS], [94, KERBS], [94, -4], ...X.slice().reverse().map((x) => [x, HOME.face(x) - 0.1]), [-112, -4]], { kerbs: [[-112, 76, KERBS, 1]], gaps: CROSS }); // prettier-ignore
    F.pavement(g, rect(-60, ISLE[0], 60, ISLE[1]), { kerbs: [[-60, 60, ISLE[0], -1], [-60, 60, ISLE[1], 1]], gaps: CROSS }); // prettier-ignore
  });
  P.part('roof of the rank', { near: 220, close: 30 }, (g) => { for (const x of [-39, 0, 39]) g.at(x, KERB, 33.4, 0, 1, (g) => F.gull(g, 37, 7.4)); }); // prettier-ignore
  P.part('bays', { near: 110, close: 24 }, (g) => {
    BAYS.forEach(([x, to, how], i) => g.at(x, KERB, 34.2, 0, 1, (g) => F.bay(g, P, i + 1, `${how.th} ${TO[to].th}`, `${how.en} · ${TO[to].en}`))); // prettier-ignore
    // the desk where the fares are told, with the list of them
    g.at(0, KERB, 31.4, 180, 1, (g) => {
      g.ink('paint', 0xf2c230, { glow: 0.3 }).box(0, 0, 0, 3, 1.05, 0.7).ink('marble', 0xf0ece2).box(0, 1.05, 0, 3.2, 0.05, 0.85, { under: true }); // prettier-ignore
      P.sign(g.push().move(0, 0.2, 0.36), ['แท็กซี่ · TAXI'], 2.6, 0.6, { back: 0xf2c230, ink: 0x17181a, night: 1 });
      g.pop();
    });
  });
  P.part('the names of those expected', { near: 60 }, (g) => {
    for (const { n, x, z } of FETCH) g.at(x, KERB, z - 0.3, 180, 1, (g) => F.board(g, P, n));
  });
  // ---- green: beds with palms between the road and the car park, and out to the main road ----
  const beds = [-128, -112, -96, -80, -44, -28, -12, 4, 38, 54].map((x) => [x + (x < -60 ? 0 : 1), 46]);
  P.copies('beds', { near: 130, close: 24, solid: true }, (g) => F.bed(g, 12, 3.2, COPY), beds.map(([x, z], i) => [x, 0, z, 0, 1, [0xe8557a, 0xf0a030, 0xe04a3a][i % 3]])); // prettier-ignore
  P.copies('beds in the garden', { near: 130, close: 24, solid: true }, (g) => F.bed(g, 12, 2.6, COPY), [[57, 157.4, 20, 0xe8557a], [68, 153.2, 20, 0xf0a030], [49.5, 109.4, 0, 0xe04a3a], [62.5, 109.4, 0, 0xe8557a], [30, 132, 60, 0xf0a030], [-30, 132, 110, 0xe8557a], [-84, 130, 40, 0xe04a3a]].map(([x, z, a, c]) => [x, 0, z, a, 1, c])); // prettier-ignore
  for (let i = 0; i < 34; i++) P.tree('shrub', -140 + i * 6, 109.5 + 0.8 * any(i, 3), 1 + 0.5 * any(i, 4), { turn: i * 40 }); // prettier-ignore
  beds.forEach(([x, z], i) => { for (const d of [-3.4, 3.4]) P.tree('coconut', x + d, z, 8 + 3 * any(i, d), { turn: i * 71, y: 0.3 }); }); // prettier-ignore
  for (let i = 0; i < 9; i++) for (const z of [66, 82]) P.tree('rain', -96 + i * 19, z, 6 + 1.5 * any(i, z), { turn: i * 50 + z }); // prettier-ignore
  for (let i = 0; i < 7; i++) for (const x of [72.5, 88.5]) P.tree('coconut', x, 112 + i * 8, 9 + 3 * any(i, x), { turn: i * 97 + x, y: 0.3 * ramp(112 + i * 8) - 0.1 }); // prettier-ignore
  for (const [x, z, h] of [[-120, 122, 11], [-96, 138, 13], [-70, 124, 10], [-44, 142, 14], [-16, 126, 11], [12, 140, 12], [36, 124, 10], [52, 144, 9]]) P.tree(z > 130 ? 'rain' : 'coconut', x, z, h, { turn: x * 3 }); // prettier-ignore
  P.part('welcome', { near: 260, close: 20 }, (g) => {
    g.at(62, 0, 154, 20, 1, (g) => F.welcome(g, P, 17, ['ยินดีต้อนรับสู่ภูเก็ต', 'WELCOME TO PHUKET']));
    g.at(56, 0, 112, 180, 1, (g) =>
      F.welcome(g, P, 14, ['ยินดีต้อนรับสู่ภูเก็ต', 'WELCOME TO PHUKET'], { back: ['เดินทางโดยสวัสดิภาพ', 'HAVE A GOOD JOURNEY'] }),
    );
    // over the way out: where the road goes
    for (const x of [74.6, 86.4]) g.ink('steel', 0x9aa0a4).box(x, 0, 116, 0.3, 6.6, 0.3);
    g.box(80.5, 6.3, 116, 12, 0.26, 0.3, { under: true }).solid(false);
    g.ink('metal', 0x8a9094).box(80.5, 4.95, 115.82, 9.1, 2.3, 0.06, { under: true });
    g.at(80.5, 5, 115.7, 180, 1, (g) => P.sign(g, ['ป่าตอง  Patong  34 km', 'เมืองภูเก็ต  Phuket Town  32 km'], 9, 2.2, { back: 0x1d6b46, ink: 0xffffff, night: 0.7, thick: 0.1 })); // prettier-ignore
  });
  // ---- cars ----
  const lot = [];
  ROWS.forEach(([a, b, t], r) => { for (let x = -98.6; x < 61; x += 2.7) if (any(x, r) < 0.62 && !((x > -61 && x < -52) || (x > 19 && x < 28)) | (r > 0 && any(x, r) < 0.55)) lot.push([x, 0.03, (a + b) / 2, t, 1, PAINT[Math.floor(any(x, r + 9) * PAINT.length)]]); }); // prettier-ignore
  P.copies('parked', { near: 75, close: 20, far: 420, solid: true }, F.car, lot);
  P.copies('minibuses', { near: 80, close: 14, far: 500, solid: true }, (g) => minibus(g, COPY), [[-52, 90, 0xf0eee8], [-44, 90, 0xc8ccd0], [48, 90, 0xf0eee8], [55.5, 90, 0x2c3036], [-86, 270, 0xf0eee8]].map(([x, t, c], i) => [x, 0.03, i > 3 ? 20 : 37.2, 90, 1, c, t * 0])); // prettier-ignore
  P.copies('trolleys', { near: 50, close: 12 }, F.trolley, [[-24, 11, 20, 0x2a3a5a], [-10.5, 13.6, 170, 0xc8452f], [2, 12, 80, 0x2f8a7a], [10, 14.4, 190, 0xe0a030], [25, 11.4, 140, 0x8a3a5a], [-31, 30.8, 0, 0x3a6a9a], [18, 31, 0, 0xc8452f]].map(([x, z, t, c]) => [x, KERB, z, t, 1, c])); // prettier-ignore
  P.copies('trolleys in a row', { near: 40, close: 10 }, (g) => { g.ink('steel', 0xc0c4c8).box(0, 0.16, 0, 0.56, 0.05, 0.9, { under: true }).both((g) => g.beam([0.26, 0.2, -0.36], [0.26, 1.02, -0.5], 0.04)).beam([-0.27, 1.02, -0.5], [0.27, 1.02, -0.5], 0.05); }, Array.from({ length: 14 }, (_, i) => [-44 + i * 0.32, KERB, 13.4, 90])); // prettier-ignore
  // ---- people ----
  for (const [x, z, n, t] of [[-27, 11, 3, 0], [-3, 12.4, 3, 40], [4, 10.8, 2, -30], [26, 12, 3, 0], [44, 12, 2, 0], [-50, 11.4, 2, 10], [70, 12, 2, 0], [-14, 31, 3, 0], [14, 31.4, 2, 0], [24, 31.6, 2, 0], [-26, 31.4, 2, 0]]) P.crowd(x, z, n, 1.3, { y: KERB, turn: t }); // prettier-ignore
  P.walk(
    [
      [-90, 14.6],
      [-30, 15],
      [30, 15],
      [74, 14.4],
    ],
    { width: 2.4, perMetre: 0.09 },
  );
  P.walk(
    [
      [-14, -8],
      [-14, 14],
      [-14, 31],
    ],
    { width: 2.2, perMetre: 0.12 },
  );
  P.walk(
    [
      [14, 31],
      [14, 14],
      [14, -8],
    ],
    { width: 2.2, perMetre: 0.1 },
  );
  P.seat([[-5.7, 1.4], [-4.5, 1.4], [-2.7, 1.4], [5.6, 1.4], [6.8, 1.4]].map(([x, z]) => [x, KERB + 0.45, z + HOME.face(0) - 21 - 1.4 + 11 + 0.05, 0])); // prettier-ignore
  // ---- light ----
  for (const [x, z] of feet(HOME, 5)) P.lamp(x, 7.5, z, 1.2, 0xffe6c0);
  for (const [x, z] of feet(WORLD, 3)) P.lamp(x, 8, z, 1, 0xffe6c0);
  for (const x of [-48, -24, 0, 24, 48]) P.lamp(x, 3.5, 33.4, 0.8, 0xfff0d6);
  for (const x of [-22, 0, 22]) P.lamp(x, 5, -6, 1, 0xfff2dc);
  const poles = [[-90, 74], [-45, 74], [0, 74], [45, 74], [74, 122], [74, 148], [-120, 44], [68, 45]]; // prettier-ignore
  P.copies('lamp posts', { near: 130, close: 0 }, (g) => { g.ink('steel', 0x8a9094).box(0, 0, 0, 0.16, 8.4, 0.16).both((g) => g.beam([0, 8.3, 0], [1.5, 8.6, 0], 0.09).ink('lamp', 0xffe8c4, { glow: 0.7 }).box(1.5, 8.5, 0, 0.6, 0.08, 0.24, { under: true }).ink('steel', 0x8a9094)); }, poles.map(([x, z]) => [x, x === 74 ? 0.84 * ramp(z) - 0.03 : 0, z, 0])); // prettier-ignore
  for (const [x, z] of poles) P.lamp(x, 8.4, z, 1.1, 0xffdca8);
  // ---- what the page does: real cars at the rank, somebody beside each board ----
  if (P.rough) return;
  P.here((P) => {
    if (typeof document === 'undefined' || !document.baseURI) return;
    const bays = BAYS.map(([x, to, how]) => ({ x, z: 34.2, to: TO[to], how }));
    import('../airport/rank.js').then((m) => m.rank(P, { cars: BAYS.map(([x, , , id]) => ({ id, x: x + 0.6, z: 37.1, y: 0.04, turn: 90 })), bays })).catch((e) => console.error('rank', e.message)); // prettier-ignore
    import('../folk/index.js')
      .then(async ({ folk }) => {
        await folk.up;
        if (P.state === 'gone') return;
        const [A, B] = [P.site.toCountry(0, 0), P.site.toCountry(0, -1)], yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); // prettier-ignore
        const there = FETCH.map(({ x, z }, i) => { const [E, N] = P.site.toCountry(x + (i % 2 ? 0.72 : -0.72), z); return folk.put({ id: `${P.id} fetch ${i}`, E, N, y: P.y0 + KERB, yaw, role: i % 3 === 2 ? 'staff' : 'office', act: i % 4 === 1 ? 'phone' : null }); }); // prettier-ignore
        const watch = setInterval(() => { if (P.state === 'gone') (clearInterval(watch), there.forEach((p) => p?.remove())); }, 1000); // prettier-ignore
      })
      .catch((e) => console.error('fetch', e.message));
  });
}
// rows of the car park: z from, to, and which way the noses look
const ROWS = [[50, 55, 180], [61, 66, 0], [66.4, 71.4, 180], [77, 82, 0], [82.4, 87.4, 180], [93, 98, 0]]; // prettier-ignore
const PAINT = [0xf2f2ee, 0xf2f2ee, 0xc4c8cc, 0x9aa0a6, 0x24282c, 0x24282c, 0x8a2a24, 0x2a4a7a, 0xb8a888, 0x4a6a5a];
