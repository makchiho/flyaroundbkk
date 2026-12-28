// Phra Pathom Chedi, Nakhon Pathom. The outlines of the terrace (87 m from the middle), of the round cloister (64 m) and of the block of the great
// stair from the open map; height (120.45 m), the way round its foot (about 235 m, so 37.5 m from the middle) and the standing image of 7.42 m in the
// northern hall, what the other halls hold, the 24 belfries and the two galleries of the cloister after Wikipedia (English, Thai). The proportions of bell, collar and spire are worked out by eye; the heights of the terraces are guessed.
import { altar, column, hall, offerings, sala, urn, wall } from '../kit/halls.js';
import { buddha } from '../kit/figures.js';
import { bell, bench, lampPost, nagaStair, pot } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { dice } from '../kit/ruins.js';
import { lotus, square } from '../kit/outline.js';
import { round as evening } from './round.js';
import { place } from './place.js';
export { place };
const { sin, cos, PI, round } = Math;
const LOW = 2.6, // the lower terrace
  HIGH = 5.2, // the floor of the cloister and of the court round the chedi
  TERRACE = 87,
  COURT = 68, // the upper floor ends here
  CLOISTER = 61, // the ridge of the cloister
  FOOT = 37.5; // the chedi
const HONEY = 0xc67a2c,
  WHITE = 0xefe8d8,
  ROOF = 0xb4511e;
const BAYS = 11, // of the cloister between two halls
  STEP = 70 / BAYS;
const ring = (r, n = 72) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [r * sin(a), r * cos(a)]; }); // prettier-ignore
const SIDES = [0, 90, 180, 270];
/** where something stands r metres from the middle, a degrees round from the front */
const at = (r, a) => [r * sin((a * PI) / 180), r * cos((a * PI) / 180)];
/** angles at even distances round a circle, but not where the four stairs are */
const round4 = (r, every, free) => {
  const n = round((2 * PI * r) / every), L = []; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * 360) / n, d = Math.abs(((a + 45) % 90) - 45); // prettier-ignore
    if (sin((d * PI) / 180) * r > free) L.push(a);
  }
  return L;
};
export function build(P) {
  P.flood(0xffb860, 1.5, 60, 0, { aloft: [57, 1.3] });
  evening(P, HIGH);
  // ---- the chedi ----
  P.part('chedi', { near: 520, close: 90 }, (g) => g.at(0, HIGH, 0, 0, 1, chedi));
  // ---- terraces ----
  P.part('terraces', { near: 260 }, (g) => {
    const seg = g.fine ? 72 : 40;
    const drum = (r, y0, y1) => g.ink('wash', WHITE, { age: 0.5, glow: 0.5 }).round([[r + 0.5, y0], [r + 0.5, y0 + 0.4], [r + 0.15, y0 + 0.6], [r, y0 + 0.7], [r, y1 - 0.45], [r + 0.2, y1 - 0.25], [r + 0.2, y1], [r - 0.6, y1]], seg); // prettier-ignore
    drum(TERRACE, 0, LOW);
    drum(COURT, LOW, HIGH);
    g.ink('slabs', 0xb9b0a0, { age: 0.4 }).flat(ring(TERRACE, seg), LOW + 0.01, { holes: [ring(COURT - 1, seg)] });
    g.ink('slabs', 0xc4bbaa, { age: 0.35 }).flat(ring(COURT, seg), HIGH + 0.01, { holes: [ring(FOOT - 1, seg)] });
    for (const a of SIDES)
      g.at(0, 0, 0, a, 1, (g) => {
        // the upper floor comes forward before each hall
        g.ink('wash', WHITE, { age: 0.5, glow: 0.5 }).box(0, LOW, 71, 21, HIGH - LOW, 10, { no: 'Y' });
        g.ink('slabs', 0xc4bbaa, { age: 0.35 }).flat([[-10.5, 66], [-10.5, 76], [10.5, 76], [10.5, 66]], HIGH + 0.02); // prettier-ignore
      });
    // the block of the great stair
    g.ink('wash', WHITE, { age: 0.5, glow: 0.5 }).box(0, 0, 90, 36, LOW, 16, { no: 'Y' });
    g.ink('slabs', 0xb9b0a0, { age: 0.4 }).flat([[-18, 83], [-18, 98], [18, 98], [18, 83]], LOW + 0.02); // prettier-ignore
  });
  // the great stair in the north, and one on every other side: a part for each, for nobody sees two of them from near
  for (const a of SIDES)
    P.part('stair ' + a, { near: 120, close: 26 }, (g) => {
      if (!a) P.steps(g, { x: 0, z: 98, w: 24, y: LOW, rise: 0.165, tread: 0.34, mat: 'granite', cheeks: 0.7 });
      g.at(0, 0, 0, a, 1, (g) => {
        if (a) flight(g, TERRACE + 0.5, LOW, 9);
        g.at(0, LOW, 76 + 16 * 0.34, 0, 1, (g) => nagaStair(g, 16, a ? 7 : 11, { rise: (HIGH - LOW) / 16, tread: 0.34, r: 0.32, head: 2.3, mat: 'granite', colour: 0x3a7a4c })); // prettier-ignore
      });
    });
  // white balustrades along both edges and round the block of the stair
  const rail = [
    ...round4(TERRACE - 0.4, 2.6, 6).filter((a) => sin((a * PI) / 180) * 87 > 19 || sin((a * PI) / 180) * 87 < -19 || cos((a * PI) / 180) < 0).map((a) => [...at(TERRACE - 0.4, a), LOW, a]), // prettier-ignore
    ...round4(COURT - 0.4, 2.6, 11.4).map((a) => [...at(COURT - 0.4, a), HIGH, a]),
    ...SIDES.flatMap((a) => [1, -1].flatMap((s) => [...[69.4, 72, 74.6].map((z) => [z, s * 10.2, 90]), [75.7, s * (a ? 7.2 : 9.1), 0]].map(([z, x, t]) => { const c = cos((a * PI) / 180), q = sin((a * PI) / 180); return [x * c + z * q, -x * q + z * c, HIGH, a + t]; }))), // prettier-ignore
    ...[1, -1].flatMap((s) => [...[87, 89.6, 92.2, 94.8].map((z) => [s * 17.6, z, LOW, 90]), [s * 15, 97.6, LOW, 0]]),
  ];
  P.copies('balustrade', { near: 34, far: 620, solid: true }, balustrade, rail.map(([x, z, y, a]) => [x, y, z, a])); // prettier-ignore

  // ---- the round cloister, a gallery on either side of its wall, images in the outer one ----
  const bays = SIDES.flatMap((a) => Array.from({ length: BAYS }, (_, i) => a + 10 + (i + 0.5) * STEP));
  const rows = (r, y) => bays.map((a) => { const [x, z] = at(r, a); return [x, y, z, a]; }); // prettier-ignore
  P.copies('cloister', { near: 70, close: 14, far: 1500, solid: true }, bay, rows(CLOISTER, HIGH));
  P.copies('image in the cloister', { near: 20, far: 60, solid: true }, (g) => {
    g.ink('wash', WHITE, { age: 0.3 }).courses(square(1.3, 0.9), lotus(0.9, 0.08));
    g.at(0, 0.9, 0, 0, 1, (g) => buddha(g, 1.15, { pose: 'meditation', manner: 'sukhothai' }));
  }, bays.map((a) => a + STEP / 2).filter((_, i) => i % BAYS < BAYS - 1).map((a) => { const [x, z] = at(CLOISTER + 0.75, a); return [x, HIGH + 0.35, z, a]; })); // prettier-ignore
  // ---- the four halls ----
  const roof = { colour: ROOF, laps: 2 };
  P.part('northern hall', { near: 260, close: 32 }, (g) =>
    g.at(0, HIGH, 60, 0, 1, (g) => {
      hall(g, { w: 16, l: 23, floor: 0.9, wall: 9.2, bays: 6, porch: [2, 0], aisles: 0, front: 2, back: 1, steps: 8, roof, P, altar: false }); // prettier-ignore
      // Phra Ruang Rochanarit stands under the porch and is seen from far down the stair
      g.at(0, 0.9, 4.6, 0, 1, (g) => {
        g.ink('gold', undefined, { age: 0.2, glow: 0.8 }).courses(square(4.2, 3), lotus(1.25, 0.25));
        g.at(0, 1.25, 0, 0, 1, (g) => buddha(g, 7.42, { pose: 'standing', manner: 'sukhothai', hands: 'one', o: { glow: 1 } })); // prettier-ignore
        g.at(0, 0, 3.1, 0, 1, (g) => (g.ink('lacquer', 0x7a1c14).box(0, 0, 0, 3.4, 0.85, 0.8), offerings(g.push().move(0, 0.85, 0), 3), g.pop())); // prettier-ignore
      });
    }),
  );
  // in the east the image of the main altar, in the south the first five disciples hear the teaching, in the west the Buddha lies down at the end
  const side = (a, name, o) =>
    P.part(name, { near: 130, close: 26 }, (g) => {
      const [x, z] = at(60, a);
      g.at(x, HIGH, z, a, 1, (g) => hall(g, { w: 14.5, l: 22, floor: 0.9, wall: 6, bays: 6, porch: [1, 1], aisles: 2, front: 1, back: 1, steps: 4, roof, ...o })); // prettier-ignore
    });
  side(270, 'eastern hall', { altar: (g) => altar(g, 4.6, 2.6, { manner: 'sukhothai' }) });
  side(180, 'southern hall', { altar: (g) => (altar(g, 4.2, 2.2, { manner: 'sukhothai', attend: false }), five(g)) });
  side(90, 'western hall', { w: 15.5, l: 27, bays: 7, aisles: 0, altar: lying });
  for (const a of SIDES) for (const r of [54, 67]) { const [x, z] = at(r, a); P.lamp(x, HIGH + 4, z, 0.9, 0xffd090, { spark: false }); } // prettier-ignore

  // the standing image is seen from far down the avenue after dark
  for (const s of [-1, 1]) P.lamp(s * 2.6, HIGH + 5.5, 69.4, 1, 0xffd28a, { spark: false });

  // ---- bells all round the lower terrace ----
  const bells = SIDES.flatMap((a) => [15, 27, 39, 51, 63, 75].map((b) => a + b));
  P.copies('bell turret', { near: 44, close: 12, far: 700, solid: true }, turret, bells.map((a) => { const [x, z] = at(77.5, a); return [x, LOW, z, a]; })); // prettier-ignore
  // ---- lamps, plants, benches ----
  const posts = [...round4(83.5, 26, 9).map((a) => [...at(83.5, a), LOW]), ...round4(47, 24, 5).map((a) => [...at(47, a), HIGH]), [-14, 96, LOW], [14, 96, LOW], [-20, 108, 0], [20, 108, 0]]; // prettier-ignore
  P.copies('lamp post', { near: 34, far: 420, solid: true }, (g) => lampPost(g, 3.4, { style: 'globe', colour: 0x2c4a36 }), posts.map(([x, z, y]) => [x, y, z])); // prettier-ignore
  for (const [x, z, y] of posts) P.lamp(x, y + 3.4, z, y === HIGH ? 0.3 : 0.7, y === HIGH ? 0xffc27c : 0xffdca4); // dim in the court, for the candles
  const pots = [...round4(FOOT + 2.4, 9, 4).map((a) => [...at(FOOT + 2.4, a), HIGH, a]), ...round4(54.3, 12, 9).map((a) => [...at(54.3, a), HIGH, a])]; // prettier-ignore
  P.copies('pot', { near: 26, far: 160, solid: true }, (g) => pot(g, 0.85, 0x4a7a34), pots.map(([x, z, y, a], i) => [x, y, z, a, 0.9 + 0.25 * ((i * 0.618) % 1)])); // prettier-ignore
  P.copies('bench', { near: 26, far: 120, solid: true }, (g) => bench(g, 1.8, 'granite'), round4(71.5, 20, 13).map((a) => { const [x, z] = at(71.5, a); return [x, LOW, z, a]; })); // prettier-ignore
  const r = dice(5);
  for (const a of round4(50.5, 26, 9)) { const [x, z] = at(50.5, a); P.tree('frangipani', x, z, 4.5 + r() * 1.5, { y: HIGH, roots: true }); } // prettier-ignore
  for (const a of round4(81, 32, 15)) { const [x, z] = at(81, a); P.tree(r() < 0.5 ? 'fig' : 'tamarind', x, z, 8 + r() * 3, { y: LOW, roots: true }); } // prettier-ignore
  // prettier-ignore
  for (const [x, z] of [[-58.6, -71.9], [-52.5, -75.7], [-50.4, -84.6], [-76.7, -57.5], [-65.9, -65.3], [-83.7, -81.8], [-86.9, -69.6], [-91.3, 81.3], [-73.6, 74.6], [-39.9, 84], [-59.8, 72], [-9, -96], [93.9, 93.5], [104.4, 86], [88.2, 108.7], [97.1, 44.9], [69.8, 77.4], [80, 90.7], [52.7, 95.8], [52, 107.2], [62.7, 85.7], [-34, 104], [34, 104]]) P.tree(r() < 0.6 ? 'rain' : 'fig', x, z, 11 + r() * 5, { wide: 5 });

  // the grounds beyond: two rows of rain trees along the way from the station, others about the lawns
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) P.tree('rain', s * (27 + r() * 3), 122 + i * 13, 13 + r() * 3, { wide: 6 }); // prettier-ignore
  // prettier-ignore
  for (const [x, z] of [[-60, 118], [-84, 132], [-108, 112], [-52, 140], [58, 120], [82, 134], [108, 110], [54, 142], [112, 60], [-112, 56], [114, 8], [-114, 2], [112, -48], [-112, -52], [102, -98], [-100, -102], [58, -106], [-54, -108], [4, -110], [84, -88]]) P.tree(['rain', 'fig', 'tamarind'][(r() * 3) | 0], x + r() * 6 - 3, z + r() * 6 - 3, 12 + r() * 5, { wide: 5 + r() * 2 });
  P.part('way from the station', { near: 160, solid: false }, (g) => P.path(g, [[0, 118], [0, 134], [0, 150]], 9, { mat: 'slabs', colour: 0xaaa294, lift: 0.04, step: 4 })); // prettier-ignore

  // ---- before the great stair ----
  P.part('forecourt', { near: 120, solid: false }, (g) => {
    P.paving(g, [[-28, 103], [28, 103], [28, 118], [-28, 118]], { mat: 'slabs', colour: 0xaaa294, lift: 0.04 }); // prettier-ignore
  });
  P.part('stalls', { near: 80, close: 18 }, (g) => {
    [[-17, 106, 25, 'flowers', 0xe0a030], [-22, 109, 40, 'flowers', 0xb83a2a], [17, 106, -25, 'flowers', 0x2f6a45], [22, 109, -40, 'food', 0xc85a2a], [-26, 114, 70, 'food', 0x2a5a8a], [26, 114, -70, 'fruit', 0x3a7a4a]].forEach(([x, z, a, goods, colour], i) => g.at(x, 0, z, a, 1, (g) => stall(g, 2.3, { goods, colour, seed: i, cover: i & 1 ? 'awning' : 'parasol' }))); // prettier-ignore
    g.at(0, 0, 110, 0, 1, (g) => {
      // one stands here with incense before going up
      g.ink('granite', 0x8a847a, { age: 0.4 }).box(0, 0, 0, 3, 0.9, 1);
      offerings(g.push().move(0, 0.9, 0), 2.8);
      g.pop();
      urn(g.push().move(0, 0.04, 1.7), 0.55);
      g.pop();
    });
  });
  // open halls beside the stair, a part each: from the avenue nobody sees the scrolls in their gables
  for (const s of [1, -1])
    P.part('open hall ' + (s > 0 ? 'east' : 'west'), { near: 80, close: 18 }, (g) =>
      g.at(s * 31, 0, 92, s * -20, 1, (g) => sala(g, { w: 4.4, l: 6, roof: { colour: ROOF } })),
    );
  P.lamp(0, 2.4, 110, 0.8, 0xffd090, { spark: false });
  for (const [x, z] of [[-20, 107], [20, 107], [-26, 114], [26, 114]]) P.lamp(x, 2.2, z, 0.6, 0xffe0b0); // prettier-ignore
  // ---- life ----
  P.crowd(0, 113, 9, 4, { turn: 180 });
  P.crowd(-19, 109, 6, 3);
  P.crowd(20, 110, 6, 3);
  P.crowd(0, 72.6, 6, 2.2, { y: HIGH + 0.36, turn: 180, hall: true });
  P.crowd(0, 91, 6, 5, { y: LOW + 0.02 });
  P.crowd(...at(48, 40), 4, 2, { y: HIGH, turn: 220 });
  P.crowd(...at(48, 200), 4, 2, { y: HIGH, turn: 20 });
  const loop = (r, y) => [...ring(r, 28), ring(r, 28)[0]].map(([x, z]) => [x, y, z]);
  P.walk(loop(44, HIGH), { width: 3, perMetre: 0.05, hours: [5.5, 17.7] }); // then come those with candles (round.js)
  P.walk(loop(80, LOW), { width: 2.5, perMetre: 0.035 });
  P.walk([[-28, 116], [28, 116]], { width: 3, perMetre: 0.14 }); // prettier-ignore
  P.sound('chant', 0, HIGH + 3, 60, { r: 45 });
  P.sound('bell', 40, LOW + 2, 66, { r: 70, every: 17 });
  P.sound('birds', 0, 16, -74, { r: 90 });
  P.sound('market', 0, 1.5, 111, { r: 40 });
  // ---- to find ----
  P.point({ id: 'standing', name: 'Phra Ruang Rochanarit', local: 'พระร่วงโรจนฤทธิ์', x: 0, z: 73.2, y: HIGH, r: 5, kind: 'shrine', about: { en: 'A standing Buddha of gilded bronze, 7.42 metres tall. Only the head, one hand and the feet are old: they were found at Si Satchanalai, far in the north, and the rest was cast to them about 1913.', th: 'พระพุทธรูปยืนสำริดปิดทอง สูง ๗.๔๒ เมตร ของเดิมเหลือเพียงพระเศียร พระหัตถ์ข้างหนึ่ง และพระบาท พบที่ศรีสัชนาลัย ส่วนอื่นหล่อขึ้นใหม่ราว พ.ศ. ๒๔๕๖' } }); // prettier-ignore
  P.point({ id: 'lying', name: 'The hall of the lying Buddha', local: 'วิหารพระนอน', x: 71.6, z: 0, y: HIGH, r: 5, kind: 'shrine', about: { en: 'Four halls stand in the round of the cloister, one to each quarter of the sky. In the western one lies an image seventeen metres long.', th: 'วิหารสี่หลังตั้งอยู่บนระเบียงคดกลมทั้งสี่ทิศ วิหารด้านตะวันตกประดิษฐานพระพุทธไสยาสน์ยาวสิบเจ็ดเมตร' } }); // prettier-ignore
  P.point({ id: 'round', name: 'Round the chedi', local: 'เวียนประทักษิณ', x: at(44, 30)[0], z: at(44, 30)[1], y: HIGH, r: 5, kind: 'view', about: { en: 'One walks round a chedi with the right shoulder towards it. Once round this one at its foot is a way of about 235 metres.', th: 'การเดินเวียนประทักษิณให้พระเจดีย์อยู่ทางขวามือ รอบฐานองค์นี้หนึ่งรอบยาวราว ๒๓๕ เมตร' } }); // prettier-ignore
  P.point({ id: 'bells', name: 'The bells of the terrace', local: 'หอระฆัง', x: at(80, bells[0])[0], z: at(80, bells[0])[1], y: LOW, r: 4, kind: 'view', about: { en: 'Twenty-four small towers with bells stand round the cloister. Whoever has made merit strikes them, so that others may share in it.', th: 'หอระฆัง ๒๔ หอตั้งอยู่รอบระเบียงคด ผู้ทำบุญแล้วตีระฆัง เพื่อให้ผู้อื่นได้ร่วมอนุโมทนา' } }); // prettier-ignore
}
/** the great bell of glazed tiles, 115 metres from its foot to the tip */
function chedi(g) {
  const seg = g.fine ? 96 : 40;
  const tiles = (age = 0.35) => g.ink('scale', HONEY, { age, glow: 1 });
  // a plinth, then rings that grow smaller, like garlands laid on one another
  tiles(0.45);
  const foot = [[FOOT, 0], [FOOT, 1.6], [FOOT - 0.5, 2], [FOOT - 0.5, 4.4], [FOOT, 4.8], [FOOT, 5.4], [FOOT - 1.6, 5.6]]; // prettier-ignore
  for (const [r, y, h] of [[35.6, 5.6, 5.2], [33.4, 11.2, 4.7], [31.4, 16.3, 4.2]]) foot.push([r - 1.1, y], [r - 0.2, y + h * 0.2, 0.9], [r + 0.25, y + h * 0.48], [r - 0.1, y + h * 0.76], [r - 1, y + h], [r - 1.6, y + h + 0.4, 0.75]); // prettier-ignore
  g.round(foot, seg);
  tiles();
  // the bell: it flares at the lip, stands almost upright, and closes in a round shoulder
  g.round([[29.8, 20.9], [30.2, 21.3], [30.2, 22.4], [29.4, 22.9], [28.4, 24], [27.3, 27], [26.4, 31], [25.6, 35], [24.6, 39], [23.1, 43], [21, 46.6], [18.2, 49.6], [14.8, 51.9], [11, 53.4], [7, 54]], seg); // prettier-ignore
  // the square house over it
  g.push().move(0, 53.2, 0);
  tiles(0.4);
  g.courses(square(14.4), [[0.5, 0], [0.5, 0.8], [0.1, 1.1], [0, 1.4], [0, 5], [0.2, 5.3], [0.7, 5.8], [0.7, 6.4], [0.2, 6.6]]); // prettier-ignore
  if (g.fine) for (let s = 0; s < 4; s++) g.at(0, 0, 0, s * 90, 1, (g) => { for (let i = -2; i <= 2; i++) g.box(i * 2.7, 1.4, 7.2, 0.8, 3.6, 0.35, { no: 'Y' }); }); // prettier-ignore
  g.pop();
  // a ring of columns carries the spire
  g.round(
    [
      [4.6, 59.8],
      [4.6, 64.2],
    ],
    20,
  );
  if (g.fine) g.ring(12, (g) => g.at(0, 59.8, 5.9, 0, 1, (g) => g.round([[0.62, 0], [0.62, 0.3], [0.46, 0.5], [0.46, 3.9], [0.66, 4.2], [0.66, 4.4]], 9))); // prettier-ignore
  g.round(
    [
      [7, 64.2],
      [7.5, 64.7],
      [7.4, 65.4],
      [6.6, 66],
    ],
    40,
  );
  const n = g.fine ? 27 : 9, Y = 66, H = 35, L = []; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const k = i / n, r = 6.7 * (1 - k) ** 1.08 + 1.15, h = (H / n) * (1.32 - 0.64 * k), y = Y + H * (k * 1.32 - 0.32 * k * k); // prettier-ignore
    L.push([r * 0.9, y, 0.7], [r, y + h * 0.25], [r, y + h * 0.62], [r * 0.88, y + h, 0.8]);
  }
  g.round(L, 36);
  g.round([[1.15, 101], [1.35, 101.6], [1.15, 104], [0.7, 107], [0.55, 107.4]], 20); // prettier-ignore
  g.ink('gold', undefined, { age: 0.15, glow: 1 });
  g.round([[0.5, 107.3], [1, 107.7], [1.05, 108.2], [0.6, 108.8], [0.75, 109.4], [0.5, 110.2], [0.32, 111.6], [0.14, 113.6], [0.03, 115.2]], 16); // prettier-ignore
  return g;
}
/** one bay of the cloister, its ridge at 0, the outside towards +z: wedges, so that they close into a ring */
function bay(g) {
  const half = (STEP / 2) * (PI / 180), R = CLOISTER, p = (r, s, y) => [r * sin(half * s), y, r * cos(half * s) - R]; // prettier-ignore
  const across = (r0, y0, r1, y1, o) => g.quad(p(r0, -1, y0), p(r0, 1, y0), p(r1, 1, y1), p(r1, -1, y1), o); // seen from +z and above
  const back = (r0, y0, r1, y1, o) => g.quad(p(r0, 1, y0), p(r0, -1, y0), p(r1, -1, y1), p(r1, 1, y1), o); // seen from the court
  const OUT = 64.4, IN = 57.2, F = 0.35, E = 4.3; // prettier-ignore
  // floor
  g.ink('wash', WHITE, { age: 0.45 });
  back(IN - 0.5, 0, IN - 0.5, F);
  across(OUT + 0.5, 0, OUT + 0.5, F);
  g.ink('tiles', 0xa85a40, { age: 0.3 });
  across(OUT + 0.5, F, IN - 0.5, F);
  // a wall under the ridge with a round-headed window parts the outer gallery from the inner one
  const l = 2 * R * sin(half);
  g.at(0, F, R * cos(half) - R + 0.2, 0, 1, (g) => {
    wall(g, l + 0.02, E - F + 0.6, 0.4, [{ x: 0, y: 1.35, w: 1.6, h: 2.1, arch: 1 }], { mat: 'wash', colour: WHITE, o: { age: 0.3, glow: 0.4 }, inside: ['wash', 0xeadfc8, { age: 0.2 }] }); // prettier-ignore
    if (g.fine) g.ink('lattice', 0x7a2a1c).quad([-0.8, 1.35, -0.2], [0.8, 1.35, -0.2], [0.8, 3.45, -0.2], [-0.8, 3.45, -0.2]); // prettier-ignore
  });
  // columns on both sides, two to a bay
  for (const r of [IN, OUT])
    for (const s of [-0.5, 0.5]) {
      const [x, , z] = p(r, s, 0);
      g.at(x, F, z, (s * STEP) / 2, 1, (g) => column(g, 0.24, E - F, { kind: 'square', colour: WHITE }));
    }
  g.ink('wash', WHITE, { age: 0.35 });
  back(IN - 0.15, E - 0.45, IN - 0.15, E);
  across(OUT + 0.15, E - 0.45, OUT + 0.15, E);
  // roof in two tiers on both sides
  const tile = () => g.ink('tile', ROOF, { p: 0.12, q: 0, age: 0.35, glow: 0.5 });
  tile();
  across(OUT + 1.3, E - 0.35, R + 2, E + 1);
  across(R + 2.3, E + 1.2, R, E + 3.1);
  back(IN - 1.2, E - 0.35, R - 2, E + 1);
  back(R - 2.3, E + 1.2, R, E + 3.1);
  if (!g.fine) return;
  g.ink('wash', 0xe8dcc4, { age: 0.2 }).beam(p(R, -1, E + 3.12), p(R, 1, E + 3.12), 0.34, 0.4);
  // the ceiling, dark red
  g.ink('lacquer', 0x7a2418, { age: 0.2 });
  g.quad(p(OUT, -1, E), p(OUT, 1, E), p(IN, 1, E), p(IN, -1, E), { ao: [0.5, 0.5, 0.8, 0.8] });
}
/** a stretch of white balustrade, 2.6 m long */
function balustrade(g) {
  g.ink('wash', WHITE, { age: 0.45, glow: 0.4 });
  if (!g.fine) return g.box(0, 0, 0, 2.62, 0.85, 0.16, { no: 'Y' });
  g.box(0, 0, 0, 2.62, 0.14, 0.26).box(0, 0.74, 0, 2.62, 0.13, 0.28, { under: true }).box(-1.3, 0, 0, 0.32, 1.02, 0.32, { top: [0.9, 0.9] }); // prettier-ignore
  for (let i = 0; i < 6; i++) g.at(-0.92 + i * 0.37, 0.14, 0, 0, 1, (g) => g.round([[0.06, 0], [0.105, 0.16], [0.055, 0.42], [0.085, 0.6]], 7)); // prettier-ignore
}
/** steps down towards +z from the edge z of a terrace y high, w wide, with low cheeks */
function flight(g, z, y, w) {
  const n = 16, rise = y / n, t = 0.34; // prettier-ignore
  g.ink('granite', undefined, { age: 0.4 });
  if (g.fine) for (let i = 0; i < n; i++) g.box(0, 0, z + ((n - i) * t) / 2, w, rise * (i + 1), (n - i) * t, { no: 'z' });
  else g.quad([-w / 2, 0, z + n * t], [w / 2, 0, z + n * t], [w / 2, y, z], [-w / 2, y, z]);
  g.ink('wash', WHITE, { age: 0.45 }).both((g) => g.at(w / 2 + 0.3, 0, z, -90, 1, (g) => g.plate([[-0.1, 0], [n * t + 0.3, 0], [n * t + 0.3, 0.7], [0.2, y + 0.75], [-0.1, y + 0.75]], 0, 0.5))); // prettier-ignore
}
/** a small white tower with a bell that one can strike */
function turret(g) {
  g.ink('wash', WHITE, { age: 0.45, glow: 0.4 }).courses(square(2.2), lotus(1, 0.16));
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.at(x * 0.85, 1, z * 0.85, 0, 1, (g) => column(g, 0.15, 2.3, { kind: 'square', colour: WHITE })); // prettier-ignore
  g.ink('wash', WHITE, { age: 0.4 }).box(0, 3.3, 0, 2.3, 0.25, 2.3, { under: true });
  g.ink('tile', ROOF, { p: 0.1, q: 0, age: 0.3, glow: 0.5 });
  g.loft([[1.55, 3.45], [0.85, 4.2]], square(2)).loft([[1, 4.3], [0.28, 5.2]], square(2)); // prettier-ignore
  g.ink('wash', WHITE, { age: 0.3 }).round([[0.3, 5.15], [0.34, 5.35], [0.16, 5.6], [0.09, 6.1], [0, 6.7]], 10); // prettier-ignore
  g.at(0, 3.3, 0, 0, 1, (g) => bell(g, 1.05));
}
/** the five first disciples, seated on the floor before the altar */
function five(g) {
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42;
    g.at(3.4 * sin(a), 0, 3.4 + 2 * cos(a), 180 + (i - 2) * 24, 1, (g) => {
      g.ink('wash', WHITE).box(0, 0, 0, 1.1, 0.22, 0.9);
      g.at(0, 0.22, 0, 0, 1, (g) => buddha(g, 1.05, { pose: 'meditation', flame: 0.01, robe: 0xc8741e, skin: 'bronze' }));
    });
  }
}
/** the Buddha who lies down at the end, seventeen metres long, along the wall of his hall */
const lying = (g) =>
  g.at(-3.6, 0, 6.6, 90, 1, (g) => {
    g.ink('wash', WHITE, { age: 0.2 }).courses(square(17.9, 4), lotus(0.9, 0.12));
    g.at(0, 0.9, 0, 0, 1, (g) => buddha(g, 17, { pose: 'reclining', manner: 'sukhothai' }));
    g.at(0, 0, 3.2, 0, 1, (g) => (g.ink('lacquer', 0x7a1c14).box(0, 0, 0, 3.4, 0.8, 0.7), offerings(g.push().move(0, 0.8, 0), 3), g.pop())); // prettier-ignore
  });
