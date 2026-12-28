// The night market of Hua Hin in Dechanuchit Road, between Sa Song and Phetkasem roads: two rows of stalls back to back with the tables of the
// cooks, open from late afternoon until midnight; by day the stalls stand under their sheets. Line and width of the street: the open map
// (OpenStreetMap, Overture). Which stall sells what is made up.
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { bulb, crates, hanging, scales, spread, stool, table, PLASTIC } from '../market/stalls.js';
export { place } from './place.js';
const { floor, max, sin, abs } = Math;
const A = -52,
  B = 60,
  EACH = 2.9, // metres from stall to stall
  ROW = 3.25, // the middle of a stall from the middle of the street
  W = 2.5; // of a stall // prettier-ignore
export const OPEN = [16.5, 24];
const KINDS = [
  { is: 'sea', dab: 0xc8a890, roof: 0x2a5f8a },
  { is: 'food', dab: 0xa8622c, roof: 0x9a3a30 },
  { is: 'sweets', dab: 0xd8a860, roof: 0xb88a40 },
  { is: 'fruit', dab: 0xd8902c, roof: 0x2f7a4a },
  { is: 'snacks', dab: 0xc87a4a, roof: 0x9a3a30 },
  { is: 'gifts', dab: 0xa07a50, roof: 0xb8b09c },
  { is: 'cloth', dab: 0x5a7a9a, roof: 0x2a5f8a },
  { is: 'flowers', dab: 0xd87a90, roof: 0x2f7a4a },
];
const ORDER = [0, 1, 0, 2, 1, 3, 0, 4, 1, 5, 6, 2, 0, 1, 7, 6, 5, 1, 0, 3];
const STALLS = [];
for (const side of [-1, 1]) {
  const r = dice(side + 61);
  let n = side < 0 ? 0 : 6;
  for (let x = A + EACH / 2; x < B; x += EACH, n++) {
    if (n % 8 === 5) continue; // a way through to the tables and houses behind
    STALLS.push({ x: x + (r() - 0.5) * 0.2, side, kind: ORDER[(n + floor(r() * 2)) % ORDER.length], seed: n + (side > 0 ? 40 : 0), q: r() });
  }
}
// tables of the cooks behind the stalls: [x, z, turn]
const TABLES = [];
for (const side of [-1, 1]) for (let i = 0; i < 17; i++) { const x = -48 + i * 6.3 + (side > 0 ? 2.4 : 0), h = sin(i * 12.99 + side * 4.1) * 0.5; if (x < 58) TABLES.push([x, side * (6.35 + 0.35 * h) - (side < 0 ? 0.3 : 0), 90 * (i % 2) + h * 16]); } // prettier-ignore
const LAMPS = Array.from({ length: 12 }, (_, i) => A + 5 + i * 9.6);
export function build(P) {
  P.part('street', { near: 200, close: 0, solid: false }, (g) => {
    P.paving(g, [[-58, -9.2], [66, -9.6], [66, 7.4], [-58, 7.4]], { mat: 'concrete', colour: 0x4a4a4c, ink: { age: 0.12, p: 0.06 }, lift: 0.03 }); // prettier-ignore
    P.paving(g, [[-58, -9.2], [66, -9.6], [66, -8.2], [-58, -7.8]], { mat: 'slabs', colour: 0x9a948a, lift: 0.12, kerb: 0.12 });
  });
  // the gate over either end, with the name to those who come in
  for (const [x, t] of [[A - 3.4, -90], [B + 3.2, 90]])
    P.part('gate ' + (t > 0 ? 'east' : 'west'), { near: 130, close: 24 }, (g) => {
      g.turn(0).at(x, 0, 0, t, 1, (g) => {
        g.ink('metal', 0x8a2a20, { age: 0.4 });
        for (const e of [-1, 1]) {
          g.box(e * 5.6, 0, 0, 0.16, 5.4, 0.16).box(e * 4.9, 0, 0, 0.1, 5.0, 0.1, { no: 'Y' });
          if (g.fine) for (let y = 0.6; y < 4.8; y += 0.7) g.beam([e * 5.6, y, 0], [e * 4.9, y + 0.7, 0], 0.04, 0.04);
          g.ink('concrete', 0x9a948a, { age: 0.5 }).box(e * 5.25, 0, 0, 1.2, 0.34, 0.6).ink('metal', 0x8a2a20, { age: 0.4 });
        }
        g.box(0, 4.1, 0, 11.2, 0.12, 0.12, { under: true }).box(0, 5.3, 0, 11.4, 0.12, 0.12, { under: true });
        for (const b of [0, 180]) g.at(0, 4.24, 0, b, 1, (g) => P.sign(g.move(0, 0, 0.08), ['ตลาดโต้รุ่งหัวหิน', 'HUA HIN NIGHT MARKET'], 7.4, 1.04, { back: 0x5a1210, ink: 0xffe2a0, frame: 0xe0b050, night: 1.1 })); // prettier-ignore
        // bulbs along the upper edge
        g.solid(false).ink('lamp', 0xffd890);
        for (let i = 0; i < 24; i++) g.ball(-5.5 + i * 0.478, 5.5, 0, 0.045, 0.045, 0.045, g.fine ? 7 : 4);
      });
    });
  // ---- stalls ----
  const place = (s, dz = 0, y = 0) => [s.x, y, s.side * (ROW + dz), s.side < 0 ? 0 : 180];
  P.copies('stands', { near: 46, close: 9, far: 420, solid: true }, stand, STALLS.map((s) => [...place(s, 0, 0.03), 1, KINDS[s.kind].roof, 0.25 + 0.4 * s.q])); // prettier-ignore
  const closed = [0.001, 0.001, 0.001], goods = [], fires = []; // prettier-ignore
  KINDS.forEach((k, i) => {
    const mine = STALLS.filter((s) => s.kind === i), at = (s) => [...place(s, 0, 0.83)]; // prettier-ignore
    // under the canvas, and only there from dusk on: a shadow of each prawn would cost a third of the market and be seen by nobody
    const c = P.copies('goods ' + k.is, { near: 14, close: 3, far: 130, cast: false }, (g) => board(P, g, k, i), mine.map(at));
    goods.push(...mine.map((s, j) => (open) => c.set(j, [...at(s), open ? 1 : closed])));
  });
  // charcoal beside the cooks
  const cooks = STALLS.filter((s) => s.kind < 2),
    hearth = (s) => [s.x + 0.95, 0.03, s.side * (ROW - 0.98), s.side < 0 ? 0 : 180];
  const grills = P.copies('grills', { near: 30, close: 5, far: 60, cast: false }, (g) => g.fine && barbecue(g), cooks.map(hearth));
  cooks.forEach((s, i) => i % 2 || fires.push([s.x + 0.95, 0.95, s.side * (ROW - 0.98), 0.9, 1]));
  // sheets over the boards by day, laced down at the corners
  const sheet = (s) => [...place(s, 0, 0.8)];
  const sheets = P.copies('sheets', { near: 40, far: 160 }, cover, STALLS.map((s) => [...sheet(s), 1, [0x2f6a9a, 0x3a7a5a, 0x8a8c88, 0x2f6a9a][s.seed % 4]]));
  // signs over every third stall
  for (let k = 0; k < 4; k++) {
    const mine = STALLS.filter((s) => s.seed % 3 === 0 && floor((s.x - A) / 28.1) === k);
    P.part('signs ' + k, { near: 50, close: 0, solid: false }, (g) => {
      for (const s of mine) {
        const [x, y, z, t] = place(s, -1.02, 2.5), words = NAMES[KINDS[s.kind].is]; // prettier-ignore
        g.at(x, y, z, t, 1, (g) => P.sign(g, words[floor(s.q * words.length)], 1.9, 0.42, { back: [0xfff2d0, 0xc02c20, 0x1f5a48][s.seed % 3 | 0], ink: s.seed % 9 === 0 ? 0xb01c18 : 0xb01c18, frame: false, thick: 0.03, night: 0.35 })); // prettier-ignore
      }
    });
  }
  // ---- tables behind, wires with bulbs across the street ----
  P.copies('tables', { near: 34, close: 7, far: 160, solid: true }, supper, TABLES.map(([x, z, t], i) => [x, 0.03, z, t, 1, [0xc8382c, 0x2a62a8, 0x2f8a4a][i % 3]])); // prettier-ignore
  P.copies('wires', { near: 60, far: 260 }, wire, LAMPS.map((x) => [x, 4.3, 0, 0]));
  for (const x of LAMPS) P.lamp(x, 4.0, 0, 0.42, 0xffd49a, { spark: false });
  for (const s of STALLS) if (s.seed % 2) P.lamp(s.x, 2.1, s.side * (ROW - 0.5), 0.2, KINDS[s.kind].is === 'sea' ? 0xfff0e0 : 0xffc888, { spark: false, r: 4 }); // prettier-ignore
  P.sound('night market', -28, 1.6, 0, { r: 46 });
  P.sound('night market', 22, 1.6, 0, { r: 46 });
  P.point({ id: 'night-market', name: 'Hua Hin Night Market', local: 'ตลาดโต้รุ่งหัวหิน', x: 0, z: 0, r: 8, kind: 'food', about: 'The cooks set up when the heat goes. Prawns, crabs and squid lie on ice; one points, and they go on the charcoal.' }); // prettier-ignore

  // ---- who is there, and when ----
  // two rows of notes: the few who pass at any hour, then all who are only there while the market is open
  P.walk([[A, -8.6], [B, -8.9]], { width: 0.8, perMetre: 0.1 }); // prettier-ignore
  P.walk([[A - 6, 0], [-20, 0.3], [20, -0.3], [B + 5, 0]], { width: 2.6, perMetre: 0.62 }); // prettier-ignore
  {
    for (const s of STALLS) {
      P.crowd(s.x + 0.2, s.side * (ROW + 1.0), 1, 0.12, { turn: s.side < 0 ? 0 : 180 }); // who sells
      if (s.q < 0.5) P.crowd(s.x - 0.3, s.side * (ROW - 1.35), s.q < 0.2 ? 2 : 1, 0.4, { turn: s.side < 0 ? 180 : 0 }); // who buys
    }
    const seats = [];
    TABLES.forEach(([x, z, t], i) => {
      const a = (t * Math.PI) / 180;
      [0, 1, 2, 3].forEach((k) => {
        if (sin(i * 7.3 + k * 3.1) < -0.25) return;
        const b = a + (k * Math.PI) / 2;
        seats.push([x + 0.66 * sin(b), 0.48, z + 0.66 * Math.cos(b), (b * 180) / Math.PI + 180]);
      });
    });
    P.seat(seats);
  }
  let was = null, air = null, all = null; // prettier-ignore
  if (P.look && typeof document !== 'undefined') {
    import('../market/smoke.js').then((m) => P.state !== 'gone' && ((air = m.smoke(P, fires, { bulbs: [0.62, 0.42, 0.24] })), (was = null))).catch((e) => console.error('smoke', e.message)); // prettier-ignore
  }
  P.tick((dt, eye, time, hour) => {
    const open = hour >= OPEN[0] && hour < OPEN[1];
    if (open === was) return;
    const first = was === null;
    was = open;
    for (const f of goods) f(open);
    cooks.forEach((s, i) => grills.set(i, [...hearth(s), open ? 1 : closed]));
    STALLS.forEach((s, i) => sheets.set(i, [...sheet(s), open ? closed : 1, [0x2f6a9a, 0x3a7a5a, 0x8a8c88, 0x2f6a9a][s.seed % 4]]));
    if (air) for (let i = 0; i < fires.length; i++) air.set(i, fires[i][0], open ? fires[i][1] : -60, fires[i][2]);
    all ??= P.rows.people.slice();
    P.rows.people.splice(0, 1e4, ...(open ? all : all.slice(0, 1)));
    if (!(first && open)) P.people();
  });
}
const NAMES = {
  sea: [['อาหารทะเลสด', 'SEAFOOD'], ['กุ้งเผา ปูเผา', 'GRILLED PRAWNS'], ['หมึกย่าง', 'SQUID']],
  food: [['ไก่ย่าง ส้มตำ', 'CHICKEN · SOM TAM'], ['ผัดไทย หอยทอด', 'PAD THAI'], ['หมูปิ้ง', 'PORK SKEWERS']],
  sweets: [['โรตี', 'ROTI'], ['ข้าวเหนียวมะม่วง', 'MANGO STICKY RICE'], ['ขนมครก', 'COCONUT CAKES']],
  fruit: [['น้ำผลไม้ปั่น', 'FRUIT SHAKES'], ['ผลไม้สด', 'FRESH FRUIT']],
  snacks: [['ของฝากหัวหิน', 'SNACKS TO TAKE HOME']],
  gifts: [['งานฝีมือ', 'HANDMADE'], ['ของที่ระลึก', 'SOUVENIRS']],
  cloth: [['เสื้อยืด ๑๕๐.-', 'T-SHIRTS 150.-'], ['กางเกงช้าง', 'ELEPHANT TROUSERS']],
  flowers: [['พวงมาลัย', 'GARLANDS']],
}; // prettier-ignore
// frame of steel tube, roof of canvas, table with a skirt; +z looks to the street
export function stand(g) {
  const h = 2.35, d = 0.95; // prettier-ignore
  if (g.fine) {
    g.ink('steel', 0xa8acac, { age: 0.4 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (W / 2 - 0.03), 0, z * d, 0.035, h, 0.035, { no: 'Y' });
    g.solid(false);
    for (const z of [-1, 1]) g.beam([-W / 2, h, z * d], [W / 2, h, z * d], 0.03, 0.03);
    for (const x of [-1, 1]) g.beam([(x * W) / 2, h, -d], [(x * W) / 2, h + 0.55, 0], 0.025, 0.025).beam([(x * W) / 2, h, d], [(x * W) / 2, h + 0.55, 0], 0.025, 0.025); // prettier-ignore
    g.solid(true);
    table(g, W - 0.12, 1.24, 0.8, { mat: 'metal', colour: 0x8a8e90 });
  }
  g.ink('cloth', COPY, { p: 0.02 }).quad([-W / 2 + 0.05, 0.08, 0.64], [W / 2 - 0.05, 0.08, 0.64], [W / 2 - 0.05, 0.8, 0.64], [-W / 2 + 0.05, 0.8, 0.64], { p: [0.05, 0.05, 0, 0], E: false }); // prettier-ignore
  g.solid(false).ink('cloth', COPY);
  // the canvas sags a little between ridge and eaves, and a scalloped edge hangs from it
  const n = g.close ? 6 : g.fine ? 3 : 1, e = W / 2 + 0.12, y = (u) => h + 0.62 - 0.6 * u - 0.06 * sin(Math.PI * u); // prettier-ignore
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 1) / n, q = [[-e * s, y(v), s * v * 1.12], [e * s, y(v), s * v * 1.12], [e * s, y(u), s * u * 1.12], [-e * s, y(u), s * u * 1.12]]; // prettier-ignore
      g.quad(...q, { E: false });
    }
  if (g.fine) {
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const a = -e + (i * 2 * e) / 9, b = a + (2 * e) / 9; g.quad([a * s, y(1) - 0.13, s * 1.13], [b * s, y(1) - 0.13, s * 1.13], [b * s, y(1), s * 1.12], [a * s, y(1), s * 1.12], { p: [0.05, 0.05, 0, 0], E: false }); } // prettier-ignore
    // two bulbs over the table, one of them in a shade
    g.at(-0.62, h, 0.5, 0, 1, (g) => bulb(g, 0.34, 0xc8281c)).at(0.62, h, 0.5, 0, 1, (g) => bulb(g, 0.34, 0xe8e2d2));
    g.at(-0.85, 0.03, -0.72, 6, 1, (g) => crates(g, 2, 5)).at(0.75, 0.0, -0.74, -8, 1, (g) => crates(g, 1, 9));
  }
}
// what lies on a stall, its floor at the table's top
function board(P, g, k, i) {
  if (!g.fine) return g.ink('plain', k.dab).box(0, 0, 0.02, 2.2, 0.12, 1.0, { no: 'y' });
  g.solid(false);
  if (k.is === 'sea') {
    // a tray of crushed ice that leans to the street
    g.push().tilt(6).ink('steel').box(0, -0.02, 0.04, 2.3, 0.1, 1.12).ink('plain', 0xe4ecee, { age: 0 }).box(0, 0.07, 0.04, 2.22, 0.03, 1.04);
    if (g.close) for (let n = 0; n < 90; n++) { const a = sin(n * 12.9) * 43758.5, b = sin(n * 78.2) * 43758.5; g.ink('glaze', 0xdfeaec).at((a - floor(a) - 0.5) * 2.1, 0.1, (b - floor(b) - 0.5) * 0.96 + 0.04, n * 47, 1, (g) => g.tilt(n * 31).box(0, -0.01, 0, 0.035, 0.022, 0.028)); } // prettier-ignore
    g.move(0, 0.1, 0.04);
    spread(g, 'sea', 2.12, 0.98, 4, { R: 0.23, tags: P, skip: 0 });
    return g.pop();
  }
  if (k.is === 'cloth' || k.is === 'gifts') g.at(0, 1.42, 0.86, 0, 1, (g) => hanging(g, 2.2, k.is === 'cloth' ? 'shirts' : 'bags', i));
  if (k.is === 'fruit' || k.is === 'flowers') g.at(0.98, 0.0, 0.34, -6, 0.8, (g) => scales(g, 0x2f7a5a));
  spread(g, k.is, k.is === 'fruit' || k.is === 'flowers' ? 1.9 : 2.25, 1.1, i + 3, { R: 0.2, step: 0.05, tags: P });
}
// half a drum on legs with charcoal in it, and what lies over the embers
export function barbecue(g) {
  g.ink('metal', 0x2c2a28, { age: 0.7 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * 0.3, 0, z * 0.17, 0.03, 0.62, 0.03, { no: 'Y' });
  g.loft([[0.7, 0.58], [0.92, 0.66], [1, 0.8]], [[0.37, 0.22], [0.37, -0.22], [-0.37, -0.22], [-0.37, 0.22]]); // prettier-ignore
  g.solid(false).ink('lamp', 0xff5216).box(0, 0.735, 0, 0.7, 0.012, 0.4, { no: 'y' });
  g.ink('plain', 0x1c1816);
  if (g.close) for (let i = 0; i < 60; i++) g.ball(0.33 * sin(i * 2.4), 0.745, 0.18 * sin(i * 5.1 + 1), 0.026, 0.02, 0.022, 5);
  g.ink('steel', 0x6a6864, { age: 0.5 });
  for (let i = 0; i < 15; i++) g.box(-0.35 + i * 0.05, 0.8, 0, 0.007, 0.007, 0.46);
  // prawns and squid on sticks
  for (let i = 0; i < 7; i++) {
    const x = -0.3 + i * 0.1;
    g.ink('bamboo').box(x, 0.812, 0.06, 0.008, 0.006, 0.52);
    for (let k = 0; k < 4; k++) g.ink('glaze', i % 3 ? 0xc8582a : 0xd8c0a0).ball(x, 0.826, -0.14 + k * 0.085, 0.03, 0.018, 0.036, g.close ? 9 : 5);
  }
}
// a tarpaulin over what stays on the table
function cover(g) {
  const L = [[0, 0.42], [0.42, 0.34], [0.64, 0.05], [0.7, -0.42]], e = 1.24; // z, y // prettier-ignore
  g.solid(false).ink('cloth', COPY, { age: 0.5, p: 0.02 });
  const nx = g.fine ? 7 : 1, Y = (x, y, k) => y - (k < 2 ? 0.07 * abs(sin(x * 3.7 + k)) : 0); // prettier-ignore
  for (const s of [1, -1])
    for (let k = 1; k < L.length; k++)
      for (let i = 0; i < nx; i++) {
        const a = -e + (2 * e * i) / nx, b = a + (2 * e) / nx, [z0, y0] = L[k - 1], [z1, y1] = L[k]; // prettier-ignore
        g.quad([a * s, Y(a, y1, k), z1 * s], [b * s, Y(b, y1, k), z1 * s], [b * s, Y(b, y0, k - 1), z0 * s], [a * s, Y(a, y0, k - 1), z0 * s], { E: false }); // prettier-ignore
      }
  if (g.fine) for (const s of [1, -1]) g.ink('rope', 0xd8c8a0).tube([[-1.25, 0.12, s * 0.67, 0.008], [0, 0.1, s * 0.69, 0.008], [1.25, 0.12, s * 0.67, 0.008]], 3, { caps: false }); // prettier-ignore
}
// a folding table with four stools and what is left of a supper
export function supper(g) {
  table(g, 0.86, 0.86, 0.74, { mat: 'steel', colour: 0xb4b8b8 });
  if (!g.fine) return;
  for (let k = 0; k < 4; k++) g.at(0.66 * sin((k * Math.PI) / 2), 0, 0.66 * Math.cos((k * Math.PI) / 2), k * 90 + 8, 1, (g) => stool(g, COPY, 0.45));
  g.solid(false).move(0, 0.74, 0);
  const plate = (x, z, r, c, food) => g.at(x, 0, z, 0, 1, (g) => { g.ink('china', c).round([[r * 0.6, 0], [r, 0.022], [r * 0.95, 0.024], [r * 0.6, 0.008], [0, 0.008]], g.close ? 18 : 10); if (food) g.ink('glaze', food).ball(0, 0.014, 0, r * 0.62, 0.024, r * 0.55, 8); }); // prettier-ignore
  plate(0.02, 0, 0.16, 0xe8ecec, 0xb05428);
  plate(-0.26, 0.18, 0.11, 0xf0ede4, 0xe8e2d0);
  plate(0.25, -0.2, 0.11, 0xf0ede4, 0x6a8a3a);
  plate(0.22, 0.24, 0.1, 0xe4d8c0, 0xc88a3a);
  for (const [x, z, c] of [[-0.24, -0.24, 0xe8a040], [0.34, 0.06, 0xd8c8b0], [-0.34, 0.0, 0xa82c20]]) g.ink('glaze', c).round([[0.03, 0], [0.036, 0.11], [0.034, 0.11], [0, 0.1]].map(([r, y]) => [r, y]), 9).move(0, 0, 0).at(x, 0, z, 0, 1, (g) => g.round([[0.03, 0], [0.036, 0.12], [0, 0.112]], 9)); // prettier-ignore
}
// a wire from pole to pole over the street with bulbs on it
export function wire(g) {
  const y = (z) => -0.55 * (1 - (z / 5.2) ** 2);
  g.solid(false).ink('metal', 0x5a5e60, { age: 0.5 });
  for (const s of [-1, 1]) g.box(0, -4.27, s * 5.2, 0.07, 4.32, 0.07);
  if (g.fine) g.ink('plain', 0x181818).tube(Array.from({ length: 13 }, (_, i) => { const z = -5.2 + (i * 10.4) / 12; return [0, y(z), z, 0.007]; }), 3, { caps: false }); // prettier-ignore
  for (let i = 1; i < 12; i++) { const z = -5.2 + (i * 10.4) / 12; if (g.fine) g.ink('plain', 0x181818).box(0, y(z) - 0.07, z, 0.03, 0.07, 0.03, { no: 'Y' }); g.ink('lamp', 0xffdca0).ball(0, y(z) - 0.11, z, 0.045, 0.055, 0.045, g.fine ? 8 : 4); } // prettier-ignore
}
