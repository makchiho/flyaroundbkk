// Breakfast in Trang: an old trading house on Ratchadamnoen Road that opens before the sun and is sold out by eleven. The pig that roasted all night lies on its
// stand, towers of steamers beside it, marble tables in the hall, coffee through a cloth in the depth, a frog-nosed tuk-tuk at the kerb.
// The street is the open map's; the house and its neighbours are made up after their kind, the shop is invented.
import { house as neighbour } from '../songkhla-old-town/house.js';
import { waiting, parked } from '../ayutthaya/fore.js';
import { plant } from '../phuket-old-town/shops.js';
import { house, doors, fan, cage, wallclock, hand, calendar, TABLES, W, H1, FLOOR, DEEP } from './house.js';
import { pork, steamers, laid, tray, BITES, TOWERS, CHAIRS } from './food.js';
import { life, taken } from './life.js';
import { chairs } from './chairs.js';
import { order } from './order.js';
export { place } from './place.js';
const { PI } = Math;
const CLOCK = -DEEP + 0.13; // the back wall of the hall
export const HOURS = [5.5, 11];
const open = (h) => h >= HOURS[0] && h < HOURS[1];
// the houses beside it, as the street has them: [x, width, kind, colour, trim, shutters, boards, roof, seed, sign]
const ROW = [
  [-11.75, 4.5, 'euro', 0xe6cf9a, 0xf8f2e2, 0x3a5a6a, 0x6a4a36, 0x8a4634, 5, ['นาฬิกาและแว่นตา', 'CLOCKS & SPECTACLES'], 'goods'],
  [-7.25, 4.5, 'wood', 0xd8c4b0, 0xf4ecdc, 0x7a3a2a, 0x7a5a40, 0xa85e44, 8, ['ผ้าทอนาหมื่นศรี', 'HANDWOVEN CLOTH'], 'cloth'],
  [7.25, 4.5, 'plain', 0xe0b0a0, 0xfaf2e8, 0x2f5a48, 0x6a4a36, 0x9a5038, 12, ['ขนมเค้กมีรู', 'CAKE WITH A HOLE'], 'food'],
  [11.75, 4.5, 'wood', 0xc4d4d8, 0xf6f4ec, 0x4a3a5a, 0x8a7258, 0x7e4a3a, 17, ['ร้านยาสมุนไพร', 'HERBS & ROOTS'], 'jars'],
]; // prettier-ignore

export function build(P) {
  P.flood(0xffc890, 0.8, 9);
  let hour = 0;
  const front = { open: true }; // the folding doors: they wait for whoever is still inside
  P.tick((dt, eye, time, h) => (hour = h));
  // ---- what is there only while it is open, and the doors when it is not ----
  const y = (on) => (on ? 0 : -60);
  P.moves('breakfast', { at: [0, 0, 0], far: 120, cast: false }, (g) => {
    g.at(-3, FLOOR + 0.8, -0.72, 0, 1, (g) => pork(g));
    g.at(3, FLOOR + 0.8, -0.72, 0, 1, (g) => steamers(g));
    if (g.fine) TABLES.forEach(([x, z], i) => g.at(x, FLOOR + 0.76, z, 0, 1, (g) => laid(g, i + 1, i === 1)));
  }, (o) => o.position.set(0, y(open(hour)), 0)); // prettier-ignore
  P.moves('doors', { at: [0, 0, 0], far: 160, cast: false }, (g) => doors(g), (o) => o.position.set(0, y(!front.open), 0)); // prettier-ignore
  for (const [i, z] of [-3.3, -7.0].entries()) P.moves('fan ' + (i + 1), { at: [0, H1 - 0.62, z], far: 45, cast: false }, (g) => fan(g), (o, t) => (o.rotation.y = open(hour) ? -((t * 4.4 + i) % (2 * PI)) : i)); // prettier-ignore
  P.moves('cage', { at: [4.1, 2.9, 0.75], far: 60, cast: false }, (g) => cage(g), (o, t) => ((o.rotation.y = 0.5 * Math.sin((t * 0.23) % (2 * PI))), (o.rotation.z = 0.03 * Math.sin((t * 1.1) % (2 * PI))))); // prettier-ignore
  const crew = {};
  order(P, {
    at: [-3.2, 0.35], hours: HOURS, tray, bites: BITES, by: () => crew.block, act: 'chop',
    dish: { id: 'moo-yang-trang', en: 'Roast pork and coffee', th: 'หมูย่างกับโกปี๊', baht: 80 },
    ask: { en: 'Roast pork and coffee, please.', th: 'ขอหมูย่างกับโกปี๊ครับ' },
    answer: { en: 'Coming! Sit wherever there is a chair.', th: 'ได้เลย หาที่นั่งก่อนนะ' },
  }); // prettier-ignore
  P.here((P) => {
    life(P, HOURS, crew);
    chairs(P, TABLES.flatMap(([x, z], i) => CHAIRS.filter((c, k) => !taken(i, k)).map(([u, v, t]) => [x + u, z + v, t, 0.46, FLOOR]))); // prettier-ignore
    shut(P, front);
  });
  // the hands of the clock on the back wall: the hour of the sky one sees
  for (const [name, l, w, z, turns] of [['hour', 0.11, 0.013, 0.037, 12], ['minute', 0.15, 0.008, 0.042, 1]]) P.moves(name + ' hand', { at: [1.9, 2.35, CLOCK + z], far: 25, cast: false }, (g) => hand(g, l, w), (o) => (o.rotation.z = -2 * PI * ((hour / turns) % 1))); // prettier-ignore
  // ---- the houses ----
  P.part('breakfast house', { near: 75, close: 13 }, (g) => {
    house(g);
    if (!g.fine) return;
    g.solid(false).at(1.9, 2.35, CLOCK, 0, 1, wallclock).at(1.95, 1.2, CLOCK, 0, 1, calendar);
    g.at(0, H1 + 0.13, 0.2, 0, 1, (g) => g.tilt(5) && P.sign(g, ['早福  เช้าตรู่ หมูย่างเมืองตรัง', 'ติ่มซำ · โกปี๊ · ROAST PORK & DIM SUM'], 5.4, 0.62, { back: 0x7a1a12, ink: 0xf0c860, night: 0.5, thick: 0.06 })); // prettier-ignore
    g.at(-4.78, 1.15, 0.27, 0, 1, (g) => P.sign(g, ['05.30', '11.00'], 0.3, 0.5, { back: 0x1c2622, ink: 0xf0ead8, thick: 0.03 })); // prettier-ignore
    g.at(-2.6, FLOOR + 2.95, -11.18, 0, 1, (g) => P.sign(g, ['โกปี๊ · โกปี๊อ้อ · ชาร้อน · ปาท่องโก๋', 'KOPI · BLACK KOPI · TEA · FRIED DOUGH'], 3.2, 0.62, { back: 0x1c2622, ink: 0xf0ead8, night: 0.4, thick: 0.03 })); // prettier-ignore
  });
  ROW.forEach(([x, w, kind, colour, trim, wood, board, roof, seed, name, trade], i) => {
    const [back, ink] = [[0x24483c, 0xf2e6c0], [0xf0e6cc, 0x4a2418], [0x2c4a68, 0xf6f0e0], [0x2a1a12, 0xe8c060]][i]; // prettier-ignore
    const h = { n: i, side: 1, kind, w, d: 11, seed, colour, trim, wood, board, roof, age: 0.4 + 0.1 * i, h1: 3.7, h2: 3.0 + 0.12 * i, open: i === 0 ? 1 : i === 3 ? 2 : 0, flank: true, shop: { trade, live: false, front: i % 2 ? 'open' : 'shut' } }; // prettier-ignore
    h.sign = (g, where, o) => where !== 'door' && g.at(0, o.y, 0.12, 0, 1, (g) => P.sign(g.tilt(4), name, 3.4, 0.52, { back, ink, night: 0.4, thick: 0.045 })); // prettier-ignore
    P.part('house ' + (i + 1), { near: 62, close: 7 }, (g) => g.at(x, 0, 0, 0, 1, (g) => neighbour(g, h)));
  });
  // ---- before the doors ----
  P.part('forecourt', { near: 60, close: 0, solid: 'floor' }, (g) => {
    for (let i = 0; i < 4; i++)
      g.ink('slabs', [0xa39a8c, 0x9c9486][i % 2], { age: 0.6 }).box(-10.5 + i * 7, -0.25, 1.85, 7, 0.33, 2.5);
    g.ink('granite', 0x9a948a, { age: 0.5 }).box(0, -0.25, 3.18, 28, 0.34, 0.18);
  });
  P.copies('pots', { near: 30, close: 7, far: 90 }, (g) => plant(g, 0.95, 0x8a4a30, 0), [[-5.1, 0.1, 0.62, 20, 1], [5.15, 0.1, 0.6, 130, 1.15], [-9.4, 0.1, 0.55, 200, 0.9], [9.6, 0.1, 0.55, 70, 1]]); // prettier-ignore
  waiting(P, [[-7.6, 2.15, 84, 0x1c7a4a]], { hours: [5.6, 11.5], name: 'tuk-tuk' });
  parked(P, [8.4, 1.9], 90, 4, 4);
  // ---- light, steam, sound ----
  for (const z of [-2.8, -6, -9.2]) P.lamp(0, FLOOR + 3.2, z, 0.7, 0xffe0b0, { spark: false });
  P.lamp(0, H1 + 0.9, 1.0, 0.5, 0xffd090);
  P.sound('market', 0, 1.4, -5, { r: 26, gain: 0.35 });
  P.point({ id: 'pork', name: 'Roast pork, Trang style', local: 'หมูย่างเมืองตรัง', x: -2.2, z: 1.2, r: 3, kind: 'food', about: { en: 'Rubbed with spices, honeyed, and hung in a pit of coals from midnight. Here it is not dinner: one has it with coffee, at six.', th: 'หมักเครื่องเทศ ทาน้ำผึ้ง ย่างในหลุมถ่านตั้งแต่เที่ยงคืน คนตรังไม่ได้กินมื้อเย็น แต่กินกับกาแฟตอนหกโมงเช้า' } }); // prettier-ignore
  P.point({ id: 'kopi', name: 'Coffee through a sock', local: 'โกปี๊ถุงผ้า', x: -2.6, z: -8.0, r: 2.6, kind: 'food', about: { en: 'Dark beans, a cloth bag on a wire hoop, and water poured from as high as the arm will go. Ask for “kopi”; “kopi-o” comes without milk.', th: 'กาแฟคั่วเข้ม ถุงผ้าบนห่วงลวด รินน้ำร้อนจากสุดแขน สั่งว่า “โกปี๊” ถ้าไม่ใส่นมเรียก “โกปี๊อ้อ”' } }); // prettier-ignore
}
/** steam while it is open, and a door nobody walks through while it is shut */
function shut(P, front) {
  const steam = [...TOWERS.map(([x, n], i) => [3 + x, FLOOR + 1.05 + n * 0.078, -0.84, i % 2 ? 1 : 0.7, 0]), [-3.55, FLOOR + 1.7, -8.9, 0.7, 0], [-3.05, FLOOR + 1.45, -8.85, 0.5, 0]]; // prettier-ignore
  let air = null, solid = null, lit = null, closed = null; // prettier-ignore
  const id = `${P.id}:doors`;
  import('../market/smoke.js').then((m) => P.state !== 'gone' && (air = m.smoke(P, steam))).catch((e) => console.error('steam', e.message)); // prettier-ignore
  import('../../play/solid.js').then((m) => (solid = m)).catch((e) => console.error('doors', e.message));
  P.tick((dt, eye, time, h) => {
    const on = open(h);
    if (air && lit !== on) ((lit = on), steam.forEach(([a, b, c], i) => air.set(i, a, on ? b : b - 60, c)));
    const inside = Math.abs(eye.x) < W / 2 && eye.z < 0.6 && eye.z > -12 && eye.y < H1;
    front.open = on || (front.open && inside); // nobody is locked in
    if (!solid || closed === !front.open) return;
    closed = !front.open;
    if (front.open) solid.remove(id);
    else solid.add(id, { x: P.at[0], y: P.y0, z: P.at[1], yaw: P.site.turn, walls: new Float32Array([-W / 2 + 0.4, 0, W / 2 - 0.4, 0, 0, 3]) }); // prettier-ignore
  });
}
