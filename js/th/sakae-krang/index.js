// The houses afloat on the Sakae Krang at Uthai Thani, with the temple on the one bank and the morning market on the other. Banks, footbridge and the
// buildings of the temple stand where the open map has them (OpenStreetMap by way of Overture Maps, ODbL); the river's height is that of the land data.
import { basket, cages, DECK, DEEP, dipnet, green, ladder, pandan, punt, raft, SHEETS, skiff, traps } from './raft.js';
import { temple } from './temple.js';
import { FIRES, OPEN, SELLERS, landing, quay, town } from './town.js';
import { trip } from './trip.js';
import { floats, heave } from './wake.js';
import { cargo, paddle, SEAT, SEAT_Y } from '../market/boats.js';
import { dice } from '../kit/ruins.js';
import { toCountry } from '../../land/frame.js';
import { DEG, EAST, KINDS, LONG, WATER, WEST, line, rafts } from './lay.js';
export { place } from './place.js';
const { sin, cos, hypot, atan2, max, min, floor } = Math;
export const LINE = rafts();
/** a point of a raft, x along it and z towards the river, in metres of the place */
export const of = (q, x, z) => [
  q.x + x * cos(q.turn / DEG) + z * sin(q.turn / DEG),
  q.z - x * sin(q.turn / DEG) + z * cos(q.turn / DEG),
];
export function build(P) {
  const H = houses(P);
  const T = temple(P);
  town(P);
  P.smoke([...H.smoke, ...FIRES]); // the market's fires are known only now
  const q = quay(landing, -15.7),
    o = quay(landing, -13.4),
    [bx, bz] = T.put(0, 15.4),
    [cx, cz] = T.put(0, 13.4);
  // the bow looks downstream at the landing, and upstream at the temple
  const plan = trip(P, { x: q.x, z: q.z, a: q.turn - 90, out: [o.x, WATER + DECK, o.z], yaw: 0 }, { x: bx, z: bz, a: T.turn - 90, out: [cx, WATER + DECK, cz], yaw: 0 }); // prettier-ignore
  floats(P, H, plan);
  cocks(P, H.domes);
  life(P, T, plan);
  shoal(P, T);
}
/** the fish before the hall afloat, and what one throws to them (feed.js, in the page) */
function shoal(P, T) {
  const N = 26, to = T.put(12, 11.1), stand = T.put(7.7, 9.4), face = T.put(12, 9), low = (n) => Array.from({ length: n }, () => [to[0], WATER - 30, to[1], 0, 0.01]); // prettier-ignore
  const fish = P.copies('catfish', { near: 30, close: 0, far: 60, solid: false }, (g) => {
    if (!g.fine) return;
    const skin = () => g.ink('glaze', 0x3c4238, { age: 0.2 }); // prettier-ignore
    skin().tube([[0, 0, 0.34, 0.035], [0, 0.01, 0.27, 0.075], [0, 0.015, 0.1, 0.085], [0, 0.005, -0.12, 0.06], [0, 0, -0.27, 0.022]], 7, { smooth: 2 }); // prettier-ignore
    const fin = (...p) => (g.tri(...p, { E: false }), g.tri(p[1], p[0], p[2], { E: false }));
    fin([0, 0.07, 0.1], [0, 0.07, -0.02], [0, 0.17, -0.03]);
    fin([0, 0, -0.25], [0, 0.11, -0.4], [0, -0.09, -0.39]);
    g.both(() => fin([0.06, 0, 0.17], [0.06, -0.01, 0.08], [0.17, -0.03, 0.05]));
  }, Array.from({ length: N }, (_, i) => [to[0] + 2 * sin(i * 2.4), WATER - 0.11, to[1] + 1.6 * cos(i * 2.4), i * 50, 1])); // prettier-ignore
  const drops = P.copies('drops', { near: 30, far: 40, solid: false }, (g) => g.fine && g.ink('glaze', 0xdfe8ea).ball(0, 0, 0, 0.022, 0.03, 0.022, 5), low(40)); // prettier-ignore
  const food = P.copies('fish food', { near: 25, far: 30, solid: false }, (g) => g.fine && g.ink('plain', 0xb07a40).box(0, 0, 0, 0.028, 0.02, 0.028), low(24)); // prettier-ignore
  let tick = null, asked = false; // prettier-ignore
  P.tick((dt, eye, time) => {
    if (tick) return tick(dt, eye, time);
    if (asked || hypot(eye.x - to[0], eye.z - to[1]) > 120) return;
    asked = true;
    if (typeof document === 'undefined' || !document.baseURI) return; // a test without a page
    import('./feed.js')
      .then((m) => (tick = m.begin(P, { fish: [fish, N], drops: [drops, 40], food: [food, 24], stand, face, to, y: WATER })))
      .catch((e) => console.warn('fish of the Sakae Krang', e));
  });
  P.point({ id: 'fish', name: 'The fish of the temple', local: 'วังมัจฉา', x: stand[0], y: WATER + DECK, z: stand[1], r: 3, kind: 'view', about: { en: 'Nobody catches fish before a temple. A bag of food costs ten baht.', th: 'เขตอภัยทาน ห้ามจับสัตว์น้ำ อาหารปลาถุงละสิบบาท' } }); // prettier-ignore
}
/** for each kind a corner of the deck where nothing stands */
const SPOT = [[-5.1, 1.2], [0.5, 2.7], [5, 0.7], [3.9, -1.2], [0, 3], [4.4, 2.7]]; // prettier-ignore
function houses(P) {
  const rows = Array.from({ length: KINDS }, () => []), ways = [], beds = [], nets = [], boats = [], smoke = [], domes = [], dry = []; // prettier-ignore
  const HUES = [0x8a6a48, 0x3a7a58, 0x2a708a, 0xb8402c, 0xd0c8b0];
  for (const q of LINE) {
    rows[q.k].push([q.x, WATER, q.z, q.turn, 1, SHEETS[(q.seed * 5 + floor(q.r[3] * 3)) % SHEETS.length], q.r[0] * 0.2]);
    // the way ashore starts where the bank is high enough, further up where it is flat
    const x = (q.r[1] - 0.5) * (LONG[q.k] - 4), high = (d) => ((p) => P.ground(p[0], p[1]))(of(q, x, -DEEP / 2 - d)) - WATER - DECK - 0.03; // prettier-ignore
    let d = 8.1;
    while (d < 15 && high(d) < 1.45) d += 0.3;
    const top = max(0.5, min(7.5, high(d))), [lx, lz] = of(q, x, -DEEP / 2 - d); // prettier-ignore
    ways.push([lx, WATER + DECK + 0.05 + top, lz, q.turn, [1, top / 4.3, d / 8.1]]);
    const edge = DEEP / 2;
    if (q.r[2] < 0.34)
      ((p) => beds.push([p[0], WATER, p[1], q.turn + 4 * (q.r[0] - 0.5)]))(of(q, (q.r[3] - 0.5) * 5, edge + 1.7)); // prettier-ignore
    else if (q.r[2] < 0.6) ((p) => nets.push([p[0], WATER, p[1], q.turn]))(of(q, (q.r[3] - 0.5) * 3, edge + 3.1));
    // everybody has a boat: along the edge where that is free, else at the corner with its bow to the house
    const free = q.r[2] >= 0.6, e = q.r[0] < 0.5 ? 1 : -1, [bx, bz] = free ? of(q, (q.r[3] - 0.5) * 6, edge + 0.75) : of(q, e * (LONG[q.k] / 2 - 0.35), edge + 1.6); // prettier-ignore
    boats.push([bx, WATER + 0.03, bz, q.turn + (free ? 90 * e : 180) + 6 * (q.r[3] - 0.5), 1, HUES[floor(q.r[0] * 5)]]);
    const [sx, sz] = SPOT[q.k];
    if (q.r[1] > 0.8) ((p) => domes.push([p[0], WATER + DECK, p[1], q.turn]))(of(q, sx, sz));
    else if (q.r[1] > 0.42) ((p) => dry.push([p[0], WATER + DECK, p[1], q.turn + 90 * (q.r[3] < 0.5)]))(of(q, sx, sz));
    if (q.r[0] > 0.72) ((p) => smoke.push([p[0], WATER + DECK + 1.2, p[1], 0.7, 1]))(of(q, LONG[q.k] * 0.3, 1.4));
    ((p) => P.lamp(p[0], WATER + DECK + 1.9, p[1], 0.32, 0xffc890))(of(q, 0.4, 2.2)); // prettier-ignore
  }
  const sets = rows.map((r, k) => P.copies('raft ' + k, { near: 75, close: 13, far: 1400, solid: true }, (g) => raft(g, k), r));
  P.copies('ladders', { near: 60, close: 0, far: 500, solid: true }, ladder, ways);
  P.copies('basket', { near: 30, close: 7, far: 60 }, basket, domes);
  P.copies('fish traps', { near: 30, close: 7, far: 60 }, (g) => traps(g), dry);
  P.copies('pandanus', { near: 45, close: 8, far: 500 }, pandan, beds);
  // green between the rafts and before some of them, along the piers and the temple's bank
  const r = dice(61), leaves = [], lifts = []; // prettier-ignore
  for (const bank of [EAST, WEST]) {
    const L = line(bank, 9);
    for (let i = 8; i < L.length - 8; i += 7 + floor(16 * r())) {
      const p = L[i], d = 1.7 + r() * 0.8, x = p.x + p.nx * d, z = p.z + p.nz * d; // prettier-ignore
      if (LINE.some((q) => hypot(q.x - x, q.z - z) < LONG[q.k] / 2 + 2.6 && hypot(q.x - x, q.z - z) < 9.6)) continue;
      if (hypot(x + 128, z - 47) < 9 || hypot(x + 36, z - 2) < 11) continue;
      if (lifts.length < 9 && r() < 0.45 && lifts.every((l) => hypot(l[0] - x, l[2] - z) > 30)) {
        lifts.push([p.x + p.nx * 1.2, WATER, p.z + p.nz * 1.2, atan2(p.nx, p.nz) * DEG]);
        continue;
      }
      leaves.push([x, WATER, z, atan2(p.nx, p.nz) * DEG + 8 * (r() - 0.5), [0.8 + 0.5 * r(), 1, 0.8 + 0.6 * r()]]);
    }
  }
  P.copies('green afloat', { near: 40, close: 9, far: 700, solid: false }, green, leaves);
  P.copies('fish cages', { near: 60, close: 0, far: 600, solid: true }, cages, nets);
  P.copies('lift nets', { near: 60, close: 14, far: 500 }, dipnet, lifts);
  const skiffs = P.copies('skiffs', { near: 40, close: 0, far: 400 }, skiff, boats);
  return { rows, sets, boats, skiffs, domes, smoke };
}
/** a cock under each basket near the eye: a real one of the animals, who crows and turns his head */
function cocks(P, domes) {
  const here = domes.map(() => null);
  let A = null, asked = false, wait = 0; // prettier-ignore
  P.tick((dt, eye) => {
    if ((wait -= dt) > 0) return;
    wait = 0.7;
    domes.forEach(([x, y, z, turn], i) => {
      const d = hypot(x - eye.x, z - eye.z);
      if (d < 45 && !asked) {
        asked = true;
        Promise.all([import('../animals/index.js'), import('../animals/kinds/index.js')])
          .then(([a, k]) => (A = { put: a.animals.put, body: k.KINDS.rooster }))
          .catch((e) => console.warn('cocks', e.message));
      }
      if (d < 40 && A && !here[i]) {
        const [X, Z] = P.toScene(x, z), [E, N] = toCountry(X, Z); // prettier-ignore
        here[i] = A.put({ kind: 'hen', id: 'krang cock ' + i, E, N, y: P.y0 + y, yaw: (turn + i * 77) / DEG, pose: 'stand' });
        Object.assign(here[i].beast, { kind: 'rooster', B: A.body, set: 0, scale: 1 }); // among the animals he only comes with his hens
      } else if (d > 55 && here[i]) {
        here[i].remove();
        here[i] = null;
      }
    });
  });
}
function life(P, T, plan) {
  // who sits on the edge of a raft with the feet over the water, who stands about on it
  const sitters = [];
  for (const q of LINE) {
    if (q.r[1] < 0.45) sitters.push([...of(q, (q.r[2] - 0.5) * 6, DEEP / 2 - 0.1), q.turn, q.seed]);
    if (q.r[3] < 0.3) ((p) => P.crowd(p[0], p[1], 1, 0.4, { y: WATER + DECK, turn: q.turn + 60 * (q.r[0] - 0.5) }))(of(q, 1.1, 2.6)); // prettier-ignore
  }
  // the monk who comes for his alms by boat, from the temple down along the rafts of the island, and a kitchen afloat after him
  const L = line(EAST, 25).filter((p) => p.x > 30 && p.x < 330), n = L.length; // prettier-ignore
  const on = (s, d) => { const f = ((s % (2 * n)) + 2 * n) % (2 * n), back = f >= n, i = back ? 2 * n - 1 - f : f, a = L[max(0, min(n - 1, floor(i)))], b = L[max(0, min(n - 1, floor(i) + 1))], k = i - floor(i), e = d + (back ? 2.2 : 0); return [a.x + (b.x - a.x) * k + a.nx * e, a.z + (b.z - a.z) * k + a.nz * e, (atan2(a.u, a.v) * DEG) + (back ? 180 : 0)]; }; // prettier-ignore
  const under = [
    { name: 'boat of the monk', hours: [5.4, 7.8], speed: 0.8, from: 20, kind: null, colour: 0x7a5236 },
    { name: 'kitchen afloat', hours: [6.2, 11.5], speed: 0.7, from: 110, kind: 'noodles', colour: 0x2a708a },
    { name: 'greens afloat', hours: [5.8, 10], speed: 0.75, from: 330, kind: 'veg', colour: 0x8a6a48 },
  ];
  let time = 0, now = 12, folk = null, monk = null; // prettier-ignore
  const HIDDEN = [0, -40, 0];
  for (const b of under) {
    b.at = () => (now >= b.hours[0] && now < b.hours[1] ? on(b.from + time * b.speed, 15.4) : null);
    const move = (o) => {
      const p = b.at();
      if (!p) return void o.position.set(...HIDDEN);
      o.position.set(p[0], WATER + 0.02 * sin((time % 1000) * 1.3), p[1]);
      o.rotation.set(0, p[2] / DEG, 0.02 * sin((time % 1000) * 1.1));
    };
    b.set = P.moves(b.name, { at: [180, WATER, 150], far: 500 }, (g) => (punt(g, b.colour), b.kind && g.shows(0.2) && cargo(g, b.kind, 2, { tags: P })), move); // prettier-ignore
    b.oar = P.moves(b.name + ', paddle', { at: [180, WATER, 150], far: 90 }, (g) => paddle(g), (o) => {
      const p = b.at();
      if (!p) return void o.position.set(...HIDDEN);
      const s = sin(p[2] / DEG), c = cos(p[2] / DEG), w = (time % 1000) * 2, d = SEAT + 0.45 + 0.28 * sin(w); // prettier-ignore
      o.position.set(p[0] + s * d + c * 0.56, WATER + 0.85 + 0.08 * cos(w), p[1] + c * d - s * 0.56);
      o.rotation.set(0, p[2] / DEG, 0);
    }); // prettier-ignore
  }
  if (P.look && typeof document !== 'undefined') {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('people afloat', e.message));
    import('../../traffic/wardrobe.js').then((m) => (monk = m.dress(dice(77), 'mat', null, 'monk'))).catch((e) => console.error('monk', e.message)); // prettier-ignore
  }
  P.tick((dt, eye, t, hour) => {
    time = t;
    now = hour ?? now;
    if (!folk) return;
    under.forEach((b, i) => {
      const p = b.at();
      if (!p) return;
      for (const m of [b.set, b.oar]) if (m) m.at = [p[0], WATER, p[1]];
      if (hypot(p[0] - eye.x, p[1] - eye.z) > 220) return;
      const s = sin(p[2] / DEG), c = cos(p[2] / DEG); // prettier-ignore
      const sit = (y, who, pose) => folk.sit(P, p[0] + s * SEAT, WATER + y, p[1] + c * SEAT, p[2], 600 + i, who, pose);
      if (i) sit(SEAT_Y, folk.seller(600 + i));
      else if (monk) sit(0.21, monk, 3); // cross-legged on the board
    });
    if (now > 5.5 && now < 21) for (const [x, z, turn, k] of sitters) if (hypot(x - eye.x, z - eye.z) < 130) folk.sit(P, x, WATER + DECK + (hypot(x - eye.x, z - eye.z) > 18 ? 0.8 * heave(plan, x, z, t) : 0), z, turn, 700 + k, folk.guest(700 + k)); // prettier-ignore
    if (now > OPEN[0] && now < OPEN[1] + 6) SELLERS.forEach(([x, y, z, turn], i) => (now < OPEN[1] || i % 3 === 0) && hypot(x - eye.x, z - eye.z) < 110 && folk.sit(P, x, y, z, turn, 800 + i, folk.seller(800 + i))); // prettier-ignore
  });
  const Y = 0.53, p = (s, d) => ((q) => [q.x, Y, q.z])(quay(s, d)); // prettier-ignore
  P.walk(
    [landing + 8, landing + 24, landing + 42, landing + 66].map((s) => p(s, 6.5)),
    { width: 1.6, perMetre: 0.35 },
  );
  P.walk(
    [4, 30, 60, landing - 8].map((s) => p(max(2, min(landing - 6, s)), 6)),
    { width: 2.4, perMetre: 0.06 },
  );
  P.crowd(-14, 0, 3, 1.6, { y: 0.06 });
  P.crowd(12, 2, 4, 2.4, { y: 0.06 });
  P.sound('market', ...p(landing + 36, 6), { r: 55 });
  P.sound('birds', 0, 8, -40, { r: 90 });
  P.sound('water', 150, WATER, 150, { r: 60, gain: 0.5 });
  P.sound('chant', 26, 2, -13, { r: 26, gain: 0.6 });
  const [hx, hz] = T.put(0, 9.6), m = quay(landing + 34, 6.5), f = LINE.find((q) => q.bank === 'east' && q.r[2] >= 0.34 && q.r[2] < 0.6); // prettier-ignore
  P.point({ id: 'halls', name: 'The painted halls', local: 'วัดอุโปสถาราม', x: 30, z: -30, r: 7, kind: 'shrine', about: { en: 'Two halls side by side, founded in 1781. The walls inside were painted in the early days of Bangkok: the life of the Buddha in the one, the monk Phra Malai on his way through the heavens in the other.', th: 'โบสถ์และวิหารคู่กันริมแม่น้ำ ภายในมีจิตรกรรมฝาผนังสมัยรัตนโกสินทร์ตอนต้น' } }); // prettier-ignore
  P.point({ id: 'mondop', name: 'The eight-sided mondop', local: 'มณฑปแปดเหลี่ยม', x: -9, z: -13.6, r: 6, kind: 'view', about: { en: 'Built in 1899 in a mixture of western and Thai taste, with a stair that winds up outside.', th: 'มณฑปแปดเหลี่ยมสองชั้น สร้างเมื่อ พ.ศ. 2442 ผสมศิลปะไทยกับตะวันตก' } }); // prettier-ignore
  P.point({ id: 'chedis', name: 'Three chedis, three ages', local: 'เจดีย์สามสมัย', x: 4, z: -8, r: 5, kind: 'view', about: { en: 'Six-sided in the manner of Ayutthaya, with twelve corners as in Bangkok, and round as at Sukhothai.', th: 'เจดีย์หกเหลี่ยมแบบอยุธยา ย่อมุมสิบสองแบบรัตนโกสินทร์ และทรงลังกาแบบสุโขทัย' } }); // prettier-ignore
  P.point({ id: 'afloat', name: 'The hall afloat', local: 'แพโบสถ์น้ำ', x: hx, y: WATER + DECK, z: hz, r: 7, kind: 'view', about: { en: 'The hall of the temple on the water, where people who live on the river come to make merit. The boat past the floating houses stops here.', th: 'ศาลากลางน้ำของวัด ชาวเรือนแพมาทำบุญกันที่นี่ เรือชมแม่น้ำจอดที่นี่ด้วย' } }); // prettier-ignore
  P.point({ id: 'market', name: 'The morning market', local: 'ตลาดเช้าริมน้ำ', x: m.x, y: Y, z: m.z, r: 8, kind: 'food', about: { en: 'It is busiest before sunrise: fish from the river, greens, sweets of the day.', th: 'คึกคักตั้งแต่ก่อนฟ้าสาง มีปลาแม่น้ำ ผักสด และขนมไทย' } }); // prettier-ignore
  if (f) ((q) => P.point({ id: 'raft', name: 'A house afloat', local: 'เรือนแพ', x: q[0], y: WATER + DECK, z: q[1], r: 6, kind: 'view', about: { en: 'The house rests on bundles of bamboo that rot and are renewed one by one. It rises and falls with the river. In the cages giant gourami are fattened, and pandanus grows on beds of cane.', th: 'เรือนแพลอยอยู่บนลูกบวบไม้ไผ่ ขึ้นลงตามน้ำ ในกระชังเลี้ยงปลาแรด บนแพปลูกเตยหอม' } }))(of(f, 0, 2.6)); // prettier-ignore
}
