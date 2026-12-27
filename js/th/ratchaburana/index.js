// Wat Ratchaburana and the walking street before it. Outlines, bearing, walls, trees and the spot of the walking street: the open map (OpenStreetMap through Overture).
// History and dates: Wikipedia and the signs of the Fine Arts Department. Heights are judged from the size on the ground; stalls, wares and faces are made up.
import { square } from '../kit/outline.js';
import { bench } from '../kit/parts.js';
import { crew, stand, WARES } from './street.js';
import { dice, door, enclosures, floodlight, gable, hallRuin, heaps, housings, noise, old, prangTower, ruin, skin, swifts, tuft, tufts, worn, wornColumn, wornStair, wornWall } from '../ayutthaya/index.js'; // prettier-ignore
export { place } from './place.js';
const PRANG = [0.6, -60], COURT = 1.0, HALL = [0.7, 4.2]; // prettier-ignore
// floodlights [x, y, z, turn, strength, metres they carry, tilt]: the great prang from all sides, the hall, the towers along the street
const LIGHTS = [[-14, COURT, -41, -30, 1.7, 26, 52], [15, COURT, -41, 30, 1.7, 26, 52], [-18, COURT, -66, -100, 1.7, 26, 52], [19, COURT, -66, 100, 1.7, 26, 52], [0.6, COURT, -80, 180, 1.7, 26, 52], [-31, 0, -88, -140, 1.2, 16, 45], [-13, 0, 24, -90, 1, 11, 40], [14.5, 0, 24, 90, 1, 11, 40], [-13, 0, 0, -90, 1, 11, 40], [14.5, 0, 0, 90, 1, 11, 40], [0.7, 0, 38, 0, 1.1, 12, 42], [-59, 0, -22, -90, 1, 10, 42], [-59, 0, -37, -90, 1, 10, 42], [-59, 0, -52, -90, 1, 10, 42], [-59, 0, -66, -90, 1, 10, 42], [-60.5, 0, -6, -90, 1.1, 12, 42], [60, 0, -6, 90, 1.1, 12, 42]]; // prettier-ignore
const WALKS = [[[-0.6, 66], [0.1, 37.2], [0.7, 33.5]], [[-11.8, 37.3], [-12, -31], [13.6, -31], [12.8, 37]], [[-37.5, 37.4], [62.5, 34], [63, -114]], [[-37.5, 37.4], [-37.5, 35.2], [-66.6, 35.2], [-67, -130]]]; // prettier-ignore
export function* build(P) {
  P.skin(skin(LIGHTS, WALKS.map((l) => [l, 2.4])));
  P.flood(0xffbc74, 1, 16);
  const many = (name, list, o = {}) => {
    for (const [i, [x, z, r, left, kind = 'bell', lean = 0, to = 0, more = {}]] of list.entries())
      P.part(`${name} ${i}`, { near: 110, close: 12, ...o }, function* (g) {
        g.push().move(x, more.y ?? 0, z);
        yield* ruin(g, { r, left, kind, lean, to, seed: Math.round(x * 7 + z * 3) + i + 1500, ...more });
        g.pop();
      });
  };
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-76, -130], [75, -115], [75, 48.5], [-76.5, 47.6]], { mat: 'lawn', colour: 0x5f7a34, ink: { p: 0.16, age: 0.35 }, lift: 0.03, cell: 16 }); // prettier-ignore
    for (const l of WALKS) P.path(g, l, 2.4, { mat: 'bricks', colour: 0x9a5a40, ink: { age: 0.85 }, lift: 0.07, step: 12 });
    P.paving(g, [[-34, -92], [35, -92], [35, -23], [-34, -23]], { mat: 'lawn', colour: 0x74793c, ink: { p: 0.4, age: 0.5 }, lift: 0.05, cell: 14 }); // prettier-ignore
    // the pavement of the walking street
    P.paving(g, [[-92.4, -92], [-85.2, -92], [-85.2, 61], [-92.4, 61]], { mat: 'concrete', colour: 0x857c70, ink: { age: 0.8 }, lift: 0.06, cell: 12 }); // prettier-ignore
  });
  // ---- the great prang, whole to its tip; a tall porch with the stair to the east ----
  P.part('great prang', { near: 420, close: 34 }, function* (g) {
    g.push().move(PRANG[0], 0, PRANG[1] + 0.5);
    old(g, 0.12, 0.5, 0.85);
    yield* worn(g, square(43.8, 45.2), [[0.2, 0], [0.2, 0.3], [0, 0.4], [0, 0.72], [0.12, 0.8], [0.12, COURT]], { seed: 1501, lid: false, wear: 0.12, cell: 1.2 }); // prettier-ignore
    g.ink('brick', 0x95604a, { p: 0.06, q: 0.7, age: 0.9 }).flat(square(43.6, 45), COURT - 0.04);
    old(g, 0.05, 0.5);
    for (const x of [-9, 9]) g.at(x, 0, 22.6, 0, 1, (g) => wornStair(g, 2.6, COURT, 1.6, { seed: 1503 + x, cheeks: 0.35, rise: 0.22 }));
    g.pop();
    g.push().move(PRANG[0], COURT - 0.05, PRANG[1]);
    const H = 34.5, q = yield* prangTower(g, H, 23, { seed: 1510, stairs: [0, 0, 0, 0], porch: 0.16, wear: 0.1, leaves: 0.95, ink: { low: [0.3, 0.32], mid: [0.62, 0.16], high: [0.68, 0.16] } }); // prettier-ignore
    // the porch: its foot goes up in the same tiers as the prang, on it a room with a gable, before it the stair
    const F = q.foot, z0 = 5, z1 = 15, l = z1 - z0; // prettier-ignore
    g.push().move(0, 0, (z0 + z1) / 2);
    old(g, 0.34, 0.3);
    yield* worn(g, square(9.6, l), [[0.3, 0], [0.3, F * 0.1], [0, F * 0.14], [0, F * 0.32], [0.3, F * 0.37], [-0.3, F * 0.4], [-0.3, F * 0.62], [0, F * 0.68], [-0.6, F * 0.71], [-0.6, F * 0.92], [-0.35, F * 0.96], [-0.35, F]], { seed: 1520, wear: 0.12, cell: 1 }); // prettier-ignore
    g.pop();
    old(g, 0.62, 0.16);
    g.push().move(0, F - 0.05, 9.2);
    yield* worn(g, square(6.6, 8.6), [[0.25, 0], [0.25, 0.5], [0, 0.7], [0, 4.7], [0.2, 4.95], [0.2, 5.25], [0.4, 5.5]], { seed: 1521, wear: 0.09, cell: 1 }); // prettier-ignore
    old(g, 0.55, 0.22);
    for (const [k, h] of [[1, 2.9], [0.72, 4.2]]) g.at(0, 5.4, 4.3 - (1 - k) * 5, 0, 1, (g) => gable(g, 7.2 * k, 0, h, 1522 + h)); // prettier-ignore
    g.box(0, 5.4, -0.4, 5.2, 1.5, 7.6, { top: [0.5, 1] });
    door(g, 2, 3.9, 4.32, 0.2, true);
    g.pop();
    old(g, 0.12, 0.42);
    g.at(0, 0, z1 - 0.4, 0, 1, (g) => wornStair(g, 3.6, F, 6, { seed: 1524, rise: 0.3, cheeks: 0.5, wear: 0.06 }));
    g.pop();
  });
  many('corner towers', [[-16.4, -76.8, 3.5, 0.8, 'bell', 1.4, 40], [17.4, -76.7, 3.5, 0.55, 'bell', 1.8, 120], [17.7, -42.3, 3.5, 0.92, 'bell', 1.2, 250], [-15.9, -42.5, 3.5, 0.7, 'bell', 0.8, 10]].map((q) => [...q, { y: COURT - 0.05, h: 14, cell: 1.7 }]), { near: 180 }); // prettier-ignore
  const small = [[-8.8, -77.4, 0.42], [-3.1, -77.4, 0.6], [3.8, -77.5, 0.3], [10, -77.5, 0.5], [-17.4, -69, 0.55], [-17.4, -62.8, 0.3], [-17.2, -55.9, 0.66], [-17.3, -50.1, 0.38], [17.8, -68.7, 0.34], [17.7, -62.5, 0.6], [17.9, -55.6, 0.28], [17.9, -49.8, 0.48], [9.8, -41.9, 0.36], [-8.8, -42.1, 0.52]]; // prettier-ignore
  many('small towers', small.map(([x, z, left], i) => [x, z, 1.9, left, 'bell', (i * 7) % 4, i * 67, { y: COURT - 0.05, h: 8, tiers: 1, terrace: 0.05, cell: 3.8 }])); // prettier-ignore

  // ---- the gallery round the court: its outer wall still stands high, inside a row of broken columns ----
  for (let s = 0; s < 4; s++)
    P.part(`gallery ${s}`, { near: 130, close: 8 }, function* (g) {
      // front, north, back, south as seen from the middle of the court
      const [cx, cz] = [-1.1, -57.1], half = s % 2 ? 39.4 : 37.6, d = s % 2 ? 37.6 : 39.4; // prettier-ignore
      g.push().move(cx, 0, cz).turn(s * 90);
      const r = dice(1540 + s), gap = s === 0 ? 10.6 : 2; // prettier-ignore
      for (const e of [-1, 1]) {
        const a = e > 0 ? gap : -half, b = e > 0 ? half : -gap, l = b - a, n = Math.round(l / 9), off = s === 0 ? 1.8 : 0; // prettier-ignore
        old(g, 0.08, 0.6);
        g.push().move((a + b) / 2 + off, 0, d - 2.6);
        yield* worn(g, square(l, 5.2), [[0.12, 0], [0.12, 0.25], [0, 0.32], [0, 0.62]], { seed: 1541 + s * 2 + e, lid: false, cell: 1.3 }); // prettier-ignore
        g.ink('brick', 0x95583c, { p: 0.06, q: 0.8, age: 0.85 }).flat(square(l, 5.2), 0.58);
        g.pop();
        for (let k = 0; k < n; k++) {
          old(g, 0.42, 0.35);
          g.push().move(a + off + ((k + 0.5) * l) / n, 0.5, d - 0.55);
          yield* wornWall(g, l / n + 0.05, 2 + 2.6 * r(), 0.9, { seed: 1550 + s * 20 + k + e * 5, low: 0.12, foot: 0.12, wear: 0.1 });
          g.pop();
        }
        for (let c = a + 1.4; c < b - 1; c += 3.4)
          if (r() > 0.3 && g.level) {
            old(g, 0.1 + 0.45 * r(), 0.4);
            g.push().move(c + off, 0.55, d - 4.6).roll(r() * 5 - 2.5); // prettier-ignore
            yield* wornColumn(g, 0.36, 0.25 + 2.2 * r() ** 2.2, { seed: 1600 + s * 40 + Math.round(c), sides: 8 });
            g.pop();
          }
      }
      g.pop();
    });

  // ---- the great hall: high walls with slits for light, and the tall pointed gate through which one sees the prang ----
  P.part('great hall', { near: 240, close: 20 }, function* (g) {
    g.push().move(HALL[0], 0, HALL[1]);
    yield* hallRuin(g, 20, 56.4, { seed: 1631, floor: 1.4, wall: 6.4, low: 0.16, columns: 5.4, every: 4.1, thick: 1.2, windows: true, front: 0.75, rear: 0.3, gate: 4.6, image: 1.7, imageOf: { left: 0.6, arms: 0, cell: 1.6, mat: 'concrete', colour: 0x978570, plaster: 0, worn: 1.3 }, ink: [0.42, 0.35] }); // prettier-ignore
    // two piers, and over them one wall with the pointed opening cut out of it, its top crumbled
    const Z = 27.2, W = 2.2, T = 1.7, SPRING = 5.4, TIP = 10.2; // prettier-ignore
    for (const e of [-1, 1]) {
      old(g, 0.55, 0.28);
      g.push().move(e * (W + 1.4), 1.3, Z);
      yield* worn(g, square(2.8, T + 0.2), [[0.2, 0], [0.2, 0.7], [0, 0.9], [0, SPRING - 0.5], [0.16, SPRING - 0.3], [0.16, SPRING + 0.1], [0, SPRING + 0.2]], { seed: 1640 + e, wear: 0.08, cell: 0.8, lid: false }); // prettier-ignore
      g.pop();
    }
    old(g, 0.5, 0.3);
    const n = 14, inner = (k) => [W * Math.cos((k * Math.PI) / 2) ** 0.8, SPRING + (TIP - SPRING) * Math.sin((k * Math.PI) / 2) ** 1.25]; // prettier-ignore
    const outer = (k, e) => [(W + 2.8) * (1 - k) ** 0.62, SPRING + (TIP + 1.5 - SPRING) * k ** 0.62 + 0.55 * (noise(k * 6, e, 1650) - 0.5) * Math.min(1, k * 4)]; // prettier-ignore
    for (const e of [-1, 1])
      for (let i = 0; i < n; i++) {
        const q = [inner(i / n), outer(i / n, e), outer((i + 1) / n, e), inner((i + 1) / n)].map(([x, y]) => [x * e, y]); // prettier-ignore
        g.at(0, 1.4, Z - T / 2, 0, 1, (g) => g.plate(e > 0 ? q : q.reverse(), 0, T));
      }
    g.pop();
    // what stood behind it towards the prang
    g.push().move(0.5, 0, -27);
    old(g, 0.12, 0.5);
    yield* worn(g, square(11.3, 5.4), [[0.2, 0], [0.2, 0.5], [0, 0.6], [0, 1.35]], { seed: 1660, wear: 0.16, lid: false }); // prettier-ignore
    g.ink('brick', 0x95583c, { p: 0.05, q: 0.75, age: 0.85 }).flat(square(11.1, 5.2), 1.3);
    g.pop();
  });
  P.part('ordination hall', { near: 140, close: 18 }, function* (g) {
    g.push().move(0.8, 0, -117.5);
    yield* hallRuin(g, 15.8, 26, { seed: 1670, floor: 1, wall: 3, low: 0.14, columns: 3, every: 4.2, thick: 1, image: 1.7, imageOf: { left: 0.55, arms: 0, cell: 1.6, mat: 'concrete', colour: 0x978570, plaster: 0 } }); // prettier-ignore
    g.pop();
  });
  // ---- rows of towers along the sides, the biggest at the corners of the hall ----
  many('towers street', [[-50.4, -22, 4.6, 0.86, 'bell', 2.2, 280], [-50.4, -37.3, 4.6, 0.5, 'bell', 1.4, 40], [-50.4, -52.4, 4.6, 1, 'bell', 2.8, 200], [-50.6, -66.3, 4, 0.64, 'bell', 1.2, 90], [-50.6, -80.9, 4.4, 0.34, 'bell', 1, 0], [-50.6, -94.2, 4.5, 0.74, 'bell', 2.6, 320], [-50.5, -110.4, 5.4, 0.42, 'bell', 1, 10]], { near: 170 }); // prettier-ignore
  many('towers', [[-50.5, -5.9, 6.6, 0.9, 'bell', 1.2, 300, { h: 25 }], [50.7, -6.2, 6.6, 0.56, 'bell', 1, 60, { h: 25 }], [-26.9, -6, 4.6, 0.6, 'bell', 1.6, 20], [27.5, -6.4, 4.7, 0.95, 'bell', 2, 170], [50.7, -67.5, 4.5, 0.78, 'bell', 3, 120], [29.7, -28, 3.1, 0.5, 'bell', 1.4, 200], [30.9, -87.4, 2, 0.6, 'bell', 2.4, 30], [-25.9, -110.6, 5.5, 0.7, 'bell', 2, 260], [50.7, -48.6, 1.9, 0.7, 'square', 2, 0]], { near: 170 }); // prettier-ignore
  const halls = (name, list) => {
    for (const [i, [x, z, w, l]] of list.entries())
      P.part(`${name} ${i}`, { near: 100, close: 14 }, function* (g) {
        g.push().move(x, 0, z);
        yield* hallRuin(g, w, l, { seed: Math.round(Math.abs(x + z * 2)) + 1700 + i, floor: 0.55 + 0.1 * (i % 4), wall: 1.6 + ((i * 7) % 5) * 0.45, columns: 1.8, stairs: 1, back: 0, image: i % 2 ? 1.5 : 0, imageOf: { left: 0.66, arms: 0, plaster: 0.4, cell: 1.9 } }); // prettier-ignore
        g.pop();
      });
  };
  halls('halls south', [[-50.5, 16.7, 9.8, 23.5], [-27.2, 7.1, 11, 11], [-27, 21.4, 8, 15]]);
  halls('halls north', [[51.1, 14.7, 9.6, 24], [28.1, 8.2, 9.7, 10.2], [28.3, 22.9, 7.3, 14.9], [50.6, -36.5, 10.6, 10.9]]);
  halls('halls west', [[51.1, -111.8, 9, 9], [25.6, -110.9, 10.8, 11.1]]);
  // ---- the wall round the grounds; the way in is on the east ----
  const o = { open: [[-0.6, 48.9]], thick: 1 };
  enclosures(P, 'wall east', [[[[-77, 48], [-0.6, 48.9], [75.2, 49.7]], 1.7, 1800, 0.25]], o);
  enclosures(P, 'wall south', [[[[-76.4, -130], [-76.7, -40], [-77, 48]], 1.5, 1820, 0.3]], o);
  enclosures(P, 'wall north', [[[[75.2, 49.7], [75.7, -115]], 1.6, 1840, 0.2]], o);
  P.part('fallen bricks', { near: 80, solid: false }, (g) => heaps(g, [[-14, 30, 1.2], [15, -14, 1.5], [-37, -4, 1.2], [38, -18, 1.4], [26, -48, 1.6], [-27, -72, 1.4], [40, 28, 1.1], [-40, 31, 1.2]], 1860)); // prettier-ignore
  P.copies('tufts', { near: 40, far: 90 }, tuft, tufts([[[-75.4, -120], [-75.8, 46.6]], [[-34, -91], [-34, -25]], [[34, -91], [34, -25]], [[-70, 47.4], [-4, 47.8]], [[4, 47.8], [73, 48.4]]], 1.3, 1870)); // prettier-ignore
  P.copies('floodlights', { near: 40, far: 90, solid: true }, floodlight, housings(LIGHTS));
  for (const [x, z, a] of [[-10, 40.6, 0], [9, 40.4, 0], [-22, 39.6, 0]]) P.part(`bench ${x}`, { near: 60 }, (g) => g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite'))); // prettier-ignore
  for (const [kind, x, z, h] of [['rain', -4.4, 53, 11], ['tamarind', -17, 34.5, 8], ['tamarind', 42, 43, 10], ['rain', 31, -36, 9], ['tamarind', -40, 11, 8], ['tamarind', 67, 4, 10], ['rain', 68, 33, 12], ['tamarind', -70, -8, 9], ['tamarind', -62, 29, 9], ['rain', -69, -79, 11], ['tamarind', -32, -72, 7], ['tamarind', 38, -70, 9], ['tamarind', 71, -53, 10]]) P.tree(kind, x, z, h); // prettier-ignore
  swifts(P, [[PRANG[0], PRANG[1], 9, 18, 38]], 36);

  // ---- life ----
  P.crowd(0, 40, 5, 4, { hours: [8, 21] });
  P.crowd(1, 12, 4, 4, { y: 1.36, hours: [8, 18.5] });
  P.crowd(1, -33, 4, 3, { snap: { share: 0.5, hours: [8, 18] }, hours: [8, 18.5] });
  P.walk([[0, 38], [-12, 37], [-12, -30], [13.6, -31], [13, 36]], { width: 2, perMetre: 0.04 }); // prettier-ignore
  P.sound('birds', 30, 8, -50, { r: 60 });
  P.point({ id: 'prang', name: 'The great prang', local: 'พระปรางค์ประธาน', x: 0.6, z: -32, r: 5, kind: 'view', about: { en: 'One of the few in the old city that never fell. The stucco on the tower shows garudas and nagas; the room behind the porch leads down to the crypt.', th: 'พระปรางค์องค์หนึ่งในไม่กี่องค์ของกรุงเก่าที่ไม่เคยพังลงมา มีปูนปั้นรูปครุฑและนาค ห้องหลังมุขมีทางลงสู่กรุ' } }); // prettier-ignore
  P.point({ id: 'gate', name: 'The gate of the great hall', local: 'ซุ้มประตูพระวิหารหลวง', x: 0.7, z: 36, r: 4, kind: 'view', about: { en: 'Fire took the roof in 1767. Through the pointed arch one sees the prang at the end of the hall.', th: 'หลังคาถูกไฟไหม้เมื่อ พ.ศ. 2310 มองผ่านซุ้มประตูยอดแหลมเห็นพระปรางค์อยู่สุดวิหาร' } }); // prettier-ignore
  stand(P);
  crew(P, WARES);
}
