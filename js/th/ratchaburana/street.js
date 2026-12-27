// The walking street under the south wall of Wat Ratchaburana: a row of stalls on the pavement, their fronts to the road and to Wat Mahathat beyond it.
// By day only frames and bare tables stand there; with the evening come wares, light, cooks and guests.
import { COPY } from '../kit/mats.js';
import { bulb, hanging, scales, spread, stool, stove, table, CLOTHS, PLASTIC } from '../market/stalls.js';
const X = -87.4, EVERY = 3.5, FROM = -80, N = 34, OPEN = [16.8, 22.4], W = 2.7, D = 1.25; // prettier-ignore
const KINDS = ['food', 'gifts', 'sweets', 'cloth', 'fruit', 'food', 'snacks', 'flowers'];
/** [kind, x, z, number] of every stall; every ninth place is left free as a way to the wall */
export const WARES = Array.from({ length: N }, (_, i) => [KINDS[(i * 5 + (i >> 3)) % KINDS.length], X, FROM + i * EVERY, i]).filter(([, , , i]) => i % 9 !== 8); // prettier-ignore
const TABLES = [[-90, 44, 8], [-88.6, 48.4, -10], [-90.2, 52.6, 4], [-88.4, 56.6, 14]]; // prettier-ignore
const around = ([x, z, a], n) => [0, 1, 2, 3].filter((k) => (k * 3 + n) % 5 !== 1).map((k) => { const b = ((k * 90 + 45 + a) * Math.PI) / 180; return [x + Math.sin(b) * 0.85, z + Math.cos(b) * 0.85, k * 90 + 45 + a]; }); // prettier-ignore
export const open = (hour) => hour >= OPEN[0] && hour < OPEN[1];
// a frame of steel with a sheet over it, the front at +z
function frame(g) {
  g.ink('steel', 0xb4b8bc, { age: 0.4 });
  for (const x of [-W / 2, W / 2]) for (const z of [-0.75, 0.95]) g.box(x, 0, z, 0.035, z > 0 ? 2.35 : 2.6, 0.035, { no: 'Y' }); // prettier-ignore
  if (g.fine) for (const [y, z] of [[2.35, 0.95], [2.6, -0.75]]) g.box(0, y - 0.03, z, W, 0.03, 0.03, { under: true }); // prettier-ignore
  g.push().move(0, 0, 0.35);
  table(g, W - 0.2, D, 0.78, { mat: 'steel', colour: 0xa8acb0 });
  g.pop();
}
// the sheet: the colour comes with the copy
function sheet(g) {
  const a = W / 2 + 0.12, up = 2.64, low = 2.36, n = g.fine ? 5 : 2; // prettier-ignore
  g.solid(false).ink('cloth', COPY, { age: 0.35, glow: 0.25 });
  for (let i = 0; i < n; i++) {
    const at = (k) => [-0.9 + (2.05 * k) / n, up - ((up - low) * k) / n - 0.07 * Math.sin((k / n) * Math.PI)], [p, y] = at(i), [q, v] = at(i + 1); // prettier-ignore
    g.quad([-a, v, q], [a, v, q], [a, y, p], [-a, y, p], { E: false });
    g.quad([-a, y - 0.004, p], [a, y - 0.004, p], [a, v - 0.004, q], [-a, v - 0.004, q], { E: false });
  }
  g.quad([-a, low - 0.24, 1.17], [a, low - 0.24, 1.17], [a, low, 1.15], [-a, low, 1.15], { E: false });
}
// what lies and hangs there in the evening
function wares(g, kind, P) {
  g.push().solid(false);
  if (kind === 'cloth') {
    g.at(0, 2.18, 0.7, 0, 1, (g) => hanging(g, W - 0.3, 'shirts', 5));
    g.at(0, 2.3, -0.5, 0, 1, (g) => hanging(g, W - 0.3, 'shirts', 9));
  } else if (kind === 'snacks') g.at(0, 2.2, 0.75, 0, 1, (g) => hanging(g, W - 0.4, 'bags', 3));
  g.ink('cloth', CLOTHS[KINDS.indexOf(kind) % CLOTHS.length], { p: 0.02, age: 0.2 }).quad([-1.26, 0.2, 0.99], [1.26, 0.2, 0.99], [1.26, 0.79, 0.985], [-1.26, 0.79, 0.985], { E: false }).flat([[-1.26, -0.28], [-1.26, 0.985], [1.26, 0.985], [1.26, -0.28]], 0.79); // prettier-ignore
  g.at(kind === 'food' ? 0.4 : 0, 0.8, 0.35, 0, 1, (g) => spread(g, kind, kind === 'food' ? 1.6 : W - 0.35, D - 0.12, KINDS.indexOf(kind) + 20, { tags: g.close ? P : null })); // prettier-ignore
  if (kind === 'fruit') g.at(1.05, 0.8, 0.1, 0, 1, (g) => scales(g));
  if (kind === 'food') g.at(-0.95, 0.79, 0.35, 0, 1, (g) => stove(g, 'wok'));
  // strip lamp and bulbs under the sheet
  g.ink('lamp', 0xfff2d8).box(0, 2.33, 0.62, 1.5, 0.035, 0.05, { under: true });
  for (const x of [-0.95, 0.95]) g.at(x, 2.42, 0.45, 0, 1, (g) => bulb(g, 0.42, kind === 'food' ? 0xc8281c : 0xe8e0d0));
  g.pop();
}
function meal(g) {
  g.ink('steel', 0xb8bcc0, { age: 0.3 }).box(0, 0.68, 0, 1.05, 0.03, 0.75);
  for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(s * 0.46, 0, t * 0.3, 0.035, 0.68, 0.035, { no: 'Y' });
}
export function stand(P) {
  const at = WARES.map(([, x, z]) => [x, 0.06, z, -90]);
  P.copies('stalls', { near: 60, far: 260, solid: true }, frame, at);
  P.copies('sheets', { near: 40, far: 320 }, sheet, at.map((q, i) => [...q, 1, [0xc8483a, 0x3a6a9a, 0xe6e0d2, 0x3f8a5a, 0xe0a838, 0xd8d2c0, 0x2f7f8a][(i * 3 + (i >> 2)) % 7], (i % 4) * 0.1])); // prettier-ignore
  const sets = KINDS.filter((k, i) => KINDS.indexOf(k) === i).map((kind) => {
    const rows = WARES.filter((q) => q[0] === kind).map(([, x, z]) => [x, 0.06, z, -90]);
    return [P.copies('wares ' + kind, { near: 16, close: 4, far: 130 }, (g) => wares(g, kind, P), rows), rows];
  });
  P.copies('tables', { near: 40, far: 120, solid: true }, meal, TABLES.map(([x, z, a]) => [x, 0.06, z, a]));
  const seats = TABLES.flatMap((t, i) => around(t, i));
  P.copies('stools', { near: 30, far: 90 }, (g) => stool(g, COPY), seats.map(([x, z, a], i) => [x, 0.06, z, a, 1, PLASTIC[(i * 5) % PLASTIC.length]])); // prettier-ignore
  P.seat(seats.map(([x, z, a]) => [x, 0.48, z, a + 180]), { hours: OPEN });
  // the wares come and go with the hour
  let was = null;
  P.tick((dt, eye, time, hour) => {
    const now = open(hour);
    if (now === was) return;
    was = now;
    for (const [set, rows] of sets) rows.forEach((q, i) => set.set(i, now ? q : [q[0], -60, q[2], q[3]]));
  });
  // light: one lamp to every stall, a string of bulbs over the tables
  WARES.forEach(([, x, z], i) => P.lamp(x - 0.5, 2.2, z, 0.42, 0xffd9a4, { spark: false }));
  P.part('strings', { near: 90, solid: false }, (g) => {
    g.ink('teak', 0x5a4a3a);
    for (const z of [42, 59]) for (const x of [-91.6, -86.6]) g.box(x, 0, z, 0.08, 3.2, 0.08); // prettier-ignore
    for (const x of [-91.6, -86.6]) {
      g.ink('plain', 0x1c1c1c).tube([[x, 3.15, 42, 0.012], [x, 2.75, 50.5, 0.012], [x, 3.15, 59, 0.012]], 4, { smooth: 4 }); // prettier-ignore
      for (let i = 1; i < 14; i++) { const u = i / 14, y = 3.15 - 0.4 * 4 * u * (1 - u) - 0.09; g.ink('lamp', [0xffd890, 0xff9a70, 0xffe6b0, 0xa8d8ff][i % 4]).ball(x, y, 42 + 17 * u, 0.04, 0.055, 0.04, g.fine ? 7 : 4); } // prettier-ignore
    }
  });
  for (const z of [45, 50.5, 56]) P.lamp(-89.2, 2.8, z, 0.3, 0xffd9a0, { spark: false });
  // people: in front of the stalls and along the pavement
  for (let i = 0; i < WARES.length; i += 2) P.crowd(X - 2, WARES[i][2], 2 + (i % 3), 1.1, { hours: [17.2, 22] });
  P.walk([[-90.9, -82], [-90.6, -20], [-90.9, 58]], { width: 1.6, perMetre: 0.12 }); // prettier-ignore
  P.sound('night market', -89, 1.6, -30, { r: 46 });
  P.sound('night market', -89, 1.6, 30, { r: 46 });
  P.point({ id: 'street', name: 'The walking street', local: 'ถนนคนเดิน', x: -90, z: -12, r: 8, kind: 'food', about: { en: 'In the evening the stalls light up under the wall, between the prangs of two temples. In truth it is held at the end of the week; here it is every evening.', th: 'ตกเย็นร้านรวงสว่างไสวใต้กำแพงระหว่างพระปรางค์สองวัด ของจริงมีเฉพาะปลายสัปดาห์ ในเกมนี้มีทุกเย็น' } }); // prettier-ignore
}
/** whoever stands behind the tables, and the smoke over the stoves. Only for the page */
export function crew(P, list) {
  if (globalThis.process?.versions?.node) return;
  let folk = null;
  const steam = list.filter((q) => q[0] === 'food').map(([, x, z]) => [x - 0.35, 1.25, z - 0.95, 0.5, 1]);
  P.here(() => {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('sellers', e.message));
    import('../market/smoke.js').then((m) => P.state !== 'gone' && !P.rough && m.smoke(P, steam, { bulbs: [0.5, 0.34, 0.2] })).catch((e) => console.error('smoke', e.message)); // prettier-ignore
  });
  P.tick((dt, eye, time, hour) => {
    if (!folk || !open(hour)) return;
    for (const [, x, z, i] of list) if (Math.hypot(x - eye.x, z - eye.z) < 150) folk.sit(P, x + 1.05, 0.06, z + (i % 2 ? 0.4 : -0.3), -90, 700 + i, folk.seller(700 + i, i % 4 === 0), 0); // prettier-ignore
  });
}
