// The street of Mae Salong where the market is held at daybreak: shophouses as the people from Yunnan build them on the side of the hill, stalls on
// the other, and between them a terrace over the valley. The lie of the hill is real; the houses, their names and their trades are made up.
import { country, guests } from '../andaman-life.js';
import { bench, jar, pot } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { fern } from '../erawan-falls/rock.js';
import { hedge, wood } from '../mae-salong/hedge.js';
import { inside, rows } from '../mae-salong/rows.js';
import { red, table as teaTable, stool as teaStool, TIMBER } from '../mae-salong/yunnan.js';
import { crates, parasol, scales, spread, stool } from '../market/stalls.js';
import { COPY } from '../kit/mats.js';
import { HOUSES, gate, house } from './houses.js';
import { buns, bowl, dough, kitchen, mat, tasting } from './wares.js';
export { place } from './place.js';
const { floor, hypot, sin, cos, PI, abs } = Math;
const OPEN = [5.4, 9.2], // the market
  SHOPS = [5.4, 18.5];
// the women who sell sit along the side of the valley: x, what they have, how they show it. The low ones leave the view open
const STALLS = [
  [27, 4.0, 'veg', 'table'], [23.4, 4.1, 'herbs', 'table'], [19.6, 4.0, 'eggs', 'table'], [15.8, 4.2, 'veg', 'mat'], [12.6, 4.1, 'local', 'mat'],
  [9.4, 4.2, 'veg', 'mat'], [-13.4, 4.2, 'herbs', 'mat'], [-16.6, 4.1, 'veg', 'mat'], [-20, 4.0, 'dried', 'table'], [-24, 4.1, 'fruit', 'table'], [-28, 4.0, 'flowers', 'table'],
]; // prettier-ignore
// tables of those who breakfast, in front of the noodle shop and of the one with the dough sticks: x, z
const TABLES = [[15.4, -2.9], [17.9, -3.1], [20.3, -2.8], [-6.6, -2.9], [-9.1, -3.1], [4.6, 7.6], [1.4, 9.4]]; // prettier-ignore
const TASTE = [
  [-3.4, 8.6, 20],
  [-7.6, 9.2, -10],
  [8.2, 9.2, 5],
]; // on the terrace

export function build(P) {
  P.flood(0xffb070, 0.6, 7, 1.8); // lamps burn in the depth of the shops by day as well
  // ---- what is only there in the morning ----
  const gone = []; // [copies, index, row, x, z]
  STALLS.forEach(([x, z, theme, how], i) => {
    const row = [x, 0.06, z, 180 + ((i * 37) % 9) - 4];
    const c = P.copies(`stall ${i}`, { near: 55, close: 9, far: 260, solid: true }, (g) => goods(g, theme, how, i), [row]);
    gone.push([c, 0, row]);
  });
  const shades = STALLS.flatMap(([x, z, , how], i) => (how === 'table' ? [[x + 0.3, 2.12, z + 0.55, i * 50, [1.35, 0.42, 1.35], [0xc8483a, 0x3a6a9a, 0xd8a83a, 0x3f8a5a, 0xc87a4a, 0x9a4a5a][i % 6]]] : [])); // prettier-ignore
  const shade = P.copies('parasol', { near: 60, close: 12, far: 400 }, parasol, shades);
  shades.forEach((row, i) => gone.push([shade, i, row]));
  const meals = TABLES.map(([x, z], i) => [x, 0.06 + (z > 6 ? 0.06 : 0), z, i * 7 - 12]);
  const plastic = P.copies('breakfast', { near: 45, close: 9, far: 160, solid: true }, breakfast, meals);
  meals.forEach((row, i) => gone.push([plastic, i, row]));
  const FIRES = [[17.6, 1.25, -5.0, 1, 0], [18.7, 1.25, -5.0, 0.8, 0], [-8.0, 1.05, -4.6, 0.6, 1], [-6.8, 1.35, -4.7, 0.7, 0], [-27.2, 1.75, -4.8, 1, 0], [-26.3, 1.6, -4.8, 0.8, 0], [4.6, 0.95, 7.6, 0.2, 0]]; // prettier-ignore
  P.here((P) => {
    let air = null;
    import('../market/smoke.js')
      .then((m) => P.state !== 'gone' && (air = m.smoke(P, FIRES, { bulbs: [0.5, 0.26, 0.12] })))
      .catch((e) => console.error('mae-salong-market', e.message));
    P.steam = (on) => air && FIRES.forEach(([x, y, z], i) => air.set(i, x, on ? y : -80, z));
  });
  let on = gone.map(() => true), begun = false, wait = 0, fire = null; // prettier-ignore
  P.tick((dt, eye, time, hour) => {
    if (begun && (wait += dt) < 0.4) return;
    wait = 0;
    const want = hour >= OPEN[0] && hour < OPEN[1];
    let n = 0;
    gone.forEach(([c, i, row], k) => {
      if (on[k] === want) return;
      // nobody sees a stall go: it is packed up when one is at the other end of the street
      if (begun && hypot(eye.x - row[0], eye.z - row[2]) < 24) return;
      on[k] = want;
      c.set(i, want ? row : [row[0], row[1] - 60, row[2], 0, 0.001]);
      n++;
    });
    begun = true;
    if (P.steam && fire !== want) (P.steam(want), (fire = want));
    if (n) P.solids?.();
  });
  P.here((P) => {
    if (P.ticks) sellers(P);
  });

  // ---- the houses ----
  for (const h of HOUSES) P.part('house ' + h.x, { near: 190, close: 20, cast: true }, (g) => g.at(h.x, 0, h.z, h.turn || 0, 1, (g) => house(P, g, h))); // prettier-ignore
  P.part('gate', { near: 220, close: 24 }, (g) => g.at(35.2, 0, 0.2, 90, 1, (g) => gate(P, g)));
  P.part('street', { near: 160, close: 26, solid: 'floor', cast: false }, (g) => {
    P.paving(g, [[-37, -4.6], [35, -4.6], [35, 5.2], [-37, 5.2]], { mat: 'setts', colour: 0x8c857a, ink: { age: 0.6 }, lift: 0.04, y: 0 }); // prettier-ignore
    // out to the lane at either end, over the ground as it lies
    const out = (P0) => P.paving(g, P0, { mat: 'setts', colour: 0x8c857a, ink: { age: 0.7 }, lift: 0.05 }); // prettier-ignore
    P.paving(g, [[34.9, -3.4], [39.4, -2.6], [39.8, 2.4], [35.8, 4.7], [34.9, 4.6]], { mat: 'setts', colour: 0x8c857a, ink: { age: 0.7 }, lift: 0.05, y: 0 }); // prettier-ignore
    lane(P, g, [[34.9, 0.4, 7.6, 0.055], [38.2, 3.6, 6.6, 0.055], [41, 9.4, 5, -1], [44, 15.4, 4.6, -2.3], [47.2, 21, 4.6, -3.7], [50.6, 26.4, 4.6, -5], [54.4, 32.4, 4.6, -6.7], [61, 43, 4.6, -9.95]]); // prettier-ignore
    out([[-37, -4.6], [-37, -0.4], [-40.5, -0.8], [-43.6, -6], [-46, -12.4], [-41.8, -14.6], [-39.6, -7.5]]); // prettier-ignore
    // a gutter with its covers along the houses, and the worn way in the middle of slabs
    g.ink('slabs', 0xa8a092, { age: 0.6 }).flat([[-37, -1.1], [37, -1.1], [37, 1.5], [-37, 1.5]], 0.055); // prettier-ignore
    g.ink('concrete', 0x8a857a, { age: 0.8 }).flat([[-37, -4.55], [37, -4.55], [37, -4.2], [-37, -4.2]], 0.06); // prettier-ignore
  });
  P.part('terrace', { near: 180, close: 22 }, (g) => terrace(P, g));
  P.part('yards', { near: 120, close: 20 }, (g) => {
    // what stands about before the doors
    for (const [i, [x, z]] of [[31.4, -3.9], [24.6, -3.9], [9.9, -3.8], [1.2, -3.9], [-13, -3.8], [-21.9, -3.9], [-33.2, -3.8]].entries()) g.at(x, 0.05, z, i * 50, 0.9, (g) => pot(g, 0.55, [0xc8506a, 0xe0b040, 0x3f6a30, 0xd86a3a, 0x9a4a8a][i % 5])); // prettier-ignore
    for (const [i, [x, z]] of [[6.2, -3.7], [5.4, -3.85], [-16.4, -3.8]].entries()) g.at(x, 0.05, z, i * 30, 1, (g) => jar(g, 0.75 + 0.1 * i, 0x5a3a26)); // prettier-ignore
    g.at(-1.6, 0.05, -3.7, 0, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3c)).at(28.2, 0.05, -3.7, 0, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3c)); // prettier-ignore
    for (const [i, [x, z]] of [[25.4, 5.0], [21.6, 5.1], [-22, 5.0], [-26.2, 5.1]].entries()) g.at(x, 0.05, z, i * 25, 1, (g) => crates(g, 2 + (i % 2), i + 3)); // prettier-ignore
  });
  // the far end: a wall of field stones against the bank, a seat round it, and an old tree over both; and the alley to the back doors
  P.part('end', { near: 150, close: 20 }, (g) => {
    g.ink('sandstone', 0x8f877a, { age: 0.7 }).box(-38.2, -1, 2.55, 0.7, 2.3, 5.1).ink('granite', 0x9a948a, { age: 0.5 }).box(-38.2, 1.3, 2.55, 0.86, 0.1, 5.3, { under: true }); // prettier-ignore
    g.ink('granite', 0x9a948a, { age: 0.5 }).box(-37.5, 0, 2.6, 0.5, 0.45, 4);
    for (const [i, z] of [0.5, 1.7, 3.6, 4.7].entries()) g.at(-38.2, 1.4, z, i * 50, 0.7, (g) => pot(g, 0.55, [0xc8506a, 0xe0b040, 0x9a4a8a, 0xd86a3a][i])); // prettier-ignore
    g.ink('slabs', 0xa09a8c, { age: 0.7 }).flat([[-3.8, -14], [2.3, -14], [2.3, -4.6], [-3.8, -4.6]], 0.045); // prettier-ignore
    for (const [i, [x, z]] of [[1.9, -7.5], [1.8, -9.2], [-3.4, -8.4], [-3.3, -10.6]].entries()) g.at(x, 0.05, z, i * 70, 1, (g) => (i % 2 ? crates(g, 3, i) : jar(g, 0.9, 0x5a3a26))); // prettier-ignore
    if (g.fine) {
      // washing over the alley
      g.ink('rope', 0x5a4a3a).beam([-3.9, 3.6, -9], [2.4, 3.6, -9], 0.012, 0.012);
      for (let i = 0; i < 7; i++) g.ink('cloth', [0x3a5a8a, 0xd8d0c0, 0x8a2a36, 0x2a2a34, 0xc89a4a, 0xd8d0c0, 0x4a6a4a][i], { p: 0.1 }).box(-3 + i * 0.82, 2.75 + 0.12 * (i % 3), -9, 0.55, 0.84 - 0.12 * (i % 3), 0.02); // prettier-ignore
    }
  });
  // under the terrace a little tea along the slope, down to the backs of the main street, and ferns where the wood drips
  let garden = null;
  P.part('garden', { near: 90, close: 7 }, (g) => {
    garden ??= rows(P.ground, [[-21, 17.2], [-8, 16.4], [28, 16.4], [33, 23], [33, 35], [-23, 35.5]], [{ line: [[6, 14], [8, 24], [5, 38]], w: 1.3 }], 1.9).map((L) => L.map(([x, z]) => [x, P.ground(x, z) - 0.04, z])); // prettier-ignore
    for (const pts of garden) (hedge(g, pts, 0, pts.length - 1), g.level === 1 && wood(g, pts, 0, pts.length - 1));
  });
  const wild = dice(5), FIELD = [[-22, 16.2], [-8, 15.6], [29, 15.6], [34, 23], [34, 36], [-24, 36.5]], ferns = [], tufts = []; // prettier-ignore
  for (let i = 0; i < 230; i++) {
    const x = -20 + wild() * 41, z = 12.4 + 3.4 * wild() ** 1.4; // prettier-ignore
    ferns.push([x, P.ground(x, z) - 0.03, z, wild() * 360, 0.5 + 0.7 * wild()]);
  }
  for (let i = 0; i < 3800; i++) {
    const x = -40 + wild() * 78, z = 8 + wild() * 33; // prettier-ignore
    if (
      (abs(x) < 14 && z < 13.4) ||
      (z < 13.8 && abs(x) > 13) ||
      (x > 34 && z > 4 + (x - 36) * 1.6 - 6) ||
      inside(FIELD, x, z) ||
      (x < -25 && z > 13)
    )
      continue; // terrace, houses, ramp, tea
    tufts.push([x, P.ground(x, z) - 0.04, z, wild() * 360, 0.7 + 0.8 * wild()]);
  }
  // the land shows bare earth wherever it is steep: a skin of grass over it, and where the earth breaks through it looks as it should
  P.part('turf', { near: 160, close: 0, solid: false, cast: false }, (g) => {
    for (const plan of [[[-24, 13.6], [31, 13.6], [35, 20], [40, 38], [-24, 38]], [[-13.5, 7.5], [13.5, 7.5], [13.5, 13.6], [-13.5, 13.6]], [[-39, 14.4], [-24, 14.4], [-24, 26], [-30, 26]]]) P.paving(g, plan, { mat: 'lawn', colour: 0x64783a, ink: { p: 0.35 }, lift: 0.1 }); // prettier-ignore
  });
  P.copies('ferns', { near: 22, close: 6, far: 110, cast: false }, fern, ferns);
  P.copies('grass', { near: 16, close: 5, far: 90, cast: false }, tuft, tufts);
  // ---- lanterns: under the eaves, and on ropes over the street ----
  const hang = [];
  for (const h of HOUSES) for (let i = 0, n = h.w > 6 ? 3 : 2; i < n; i++) { const a = h.turn ? -1 : 1; hang.push([h.x + a * (i - (n - 1) / 2) * (h.w / n), 2.86, h.z + a * 1.5, i * 60, 1]); } // prettier-ignore
  const ropes = [30, 20.5, 11.5, -11.5, -20.5, -30];
  const line = (x) =>
    Array.from({ length: 13 }, (_, i) => [x + 0.4 * sin(i * 0.9), 4.7 - 1.0 * (1 - ((i - 6) / 6) ** 2), -4 + (i * 9.6) / 12]);
  for (const x of ropes) line(x).forEach((p, i) => i % 2 && hang.push([p[0], p[1], p[2], i * 40 + x, 0.9])); // prettier-ignore
  P.copies('lantern', { near: 45, close: 12, far: 420 }, (g) => red(g, 0.5), hang);
  P.part('ropes', { near: 90, solid: false, cast: false }, (g) => {
    if (!g.fine) return;
    g.ink('rope', 0x3a2c20);
    for (const x of ropes) g.tube(line(x).map((p) => [...p, 0.012]), 4); // prettier-ignore
    // where no house stands on the valley side a pole of bamboo carries the rope
    for (const x of [11.5, -11.5]) g.ink('bamboo', 0xa88e54).tube([[x + 0.3, 0, 5.6, 0.06], [x + 0.35, 5.0, 5.62, 0.045]], 7); // prettier-ignore
  });
  for (const [x, z] of [[30, 0], [20.5, 0], [11.5, 0], [0, -3], [-11.5, 0], [-20.5, 0], [-30, 0]]) P.lamp(x, 3.4, z, 0.55, 0xff8a4a, { spark: false }); // prettier-ignore
  for (const h of HOUSES) if (h.trade) P.lamp(h.x, 2.5, h.z - 1.6, 0.42, 0xffb870, { spark: false }); // prettier-ignore
  // ---- trees: they stand behind the houses and frame the view ----
  const r = dice(8);
  for (let x = -40; x <= 34; x += 5.2) { const z = -21 - r() * 4; P.tree(['young', 'bamboo', 'trumpet', 'pine', 'young', 'bamboo'][floor(r() * 6)], x + r() * 2, z, 8 + r() * 5); } // prettier-ignore
  for (const [k, x, z, h] of [['trumpet', -15.4, 10.4, 7], ['trumpet', 15.6, 10.6, 6.5], ['bodhi', -42, 3.4, 11], ['bodhi', 48.5, -2.5, 8], ['shrub', 43.6, -3, 1.5], ['shrub', 45, 2.6, 1.3], ['shrub', 53, 1.5, 1.7], ['shrub', -36.4, 6.4, 1.6], ['shrub', -6, 13.2, 1.4], ['shrub', 3, 13.6, 1.2], ['shrub', 10, 13.4, 1.5], ['pine', 39, -10, 12]]) P.tree(k, x, z, h); // prettier-ignore

  // ---- people ----
  const early = { hours: [5.5, 9.1] }, late = { hours: [9.4, 17.5] }; // prettier-ignore
  P.walk([[36, 0.2], [20, 0.6], [4, 0], [-14, 0.5], [-35, 0.2]], { width: 2.6, perMetre: 0.24, hours: [5.7, 8.9] }); // prettier-ignore
  P.walk([[34, 2.3], [14, 2.4], [-12, 2.3], [-32, 2.4]], { width: 0.8, perMetre: 0.1, hours: [6.2, 8.5] }); // prettier-ignore
  P.walk([[36, 0], [-35, 0]], { width: 3, perMetre: 0.035, hours: [9.1, 18.5] }); // prettier-ignore
  for (const [x, z, n, a, b] of [[24, 2.6, 3, 5.8, 8.8], [15, 2.8, 2, 6.2, 8.6], [-17, 2.7, 3, 6, 8.9], [-27.5, -3.0, 3, 5.9, 9], [-7, 1.9, 2, 6.4, 8.4]]) P.crowd(x, z, n, 1.1, { hours: [a, b] }); // prettier-ignore
  P.crowd(-1.5, 10.6, 3, 1.4, { y: 0.12, turn: 0, hours: [6.1, 8.2], snap: { share: 0.7, hours: [6.3, 7.6] } });
  const sits = TABLES.flatMap(([x, z], i) => [0, 1, 2, 3].filter((k) => (i * 3 + k * 5) % 4 !== 1).map((k) => { const a = k * 90 + i * 7 - 12, b = (a * PI) / 180; return [x + 0.72 * sin(b), 0.5 + (z > 6 ? 0.06 : 0), z + 0.72 * cos(b), a + 180]; })); // prettier-ignore
  P.seat(sits.filter((_, i) => i % 2), { hours: [5.6, 8.9] }); // prettier-ignore
  P.seat(sits.filter((_, i) => !(i % 2)), { hours: [6.3, 9.0] }); // prettier-ignore
  const cups = TASTE.flatMap(([x, z, t], i) => [-1, 1].map((s) => { const c = cos((t * PI) / 180), q = sin((t * PI) / 180); return [x + s * 0.85 * q, 0.57, z + s * 0.85 * c, t + (s > 0 ? 180 : 0)]; }).slice(0, i === 2 ? 1 : 2)); // prettier-ignore
  P.seat(cups, late);
  P.crowd(6, 9.6, 2, 1, { ...early, y: 0.12, turn: 0 });
  P.sound('market', 18, 1.5, 1, { r: 34, gain: 0.7 });
  P.sound('market', -20, 1.5, 1, { r: 34, gain: 0.7 });
  P.sound('birds', 0, 3, 40, { r: 90 });
  P.point({ id: 'street', name: 'The morning market', local: 'ตลาดเช้า', x: 22, z: 1, r: 7, kind: 'food', about: 'It begins in the dark, by the light of the lanterns, and at nine it is over. Dough sticks with hot soy milk are the breakfast here; dip them.' }); // prettier-ignore
  P.point({ id: 'terrace', name: 'Terrace over the valley', local: 'ระเบียงชมหมอก', x: 0, y: 0.12, z: 9.5, r: 6, about: 'In the cold months the valley below is full of mist until the sun has climbed over the ridge opposite. The tea is on the house, for whoever sits down.' }); // prettier-ignore
}
/** a tuft of grass, half a metre wide, its blades bent outwards */
function tuft(g) {
  g.solid(false).ink('plain', 0x66803a, { glow: 0.3 });
  const n = g.close ? 26 : g.fine ? 13 : 6, w = g.close ? 0.009 : g.fine ? 0.016 : 0.045; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.04 + 0.2 * ((i * 0.618) % 1), h = 0.2 + 0.2 * ((i * 0.37) % 1), c = cos(a), s = sin(a), u = -s * w, v = c * w; // prettier-ignore
    g.quad([r * c - u, 0, r * s - v], [r * c + u, 0, r * s + v], [r * 1.5 * c + u * 0.7, h * 0.6, r * 1.5 * s + v * 0.7], [r * 1.5 * c - u * 0.7, h * 0.6, r * 1.5 * s - v * 0.7], { E: false }); // prettier-ignore
    g.tri([r * 1.5 * c - u * 0.7, h * 0.6, r * 1.5 * s - v * 0.7], [r * 1.5 * c + u * 0.7, h * 0.6, r * 1.5 * s + v * 0.7], [(r * 2 + 0.06) * c, h, (r * 2 + 0.06) * s], { E: false }); // prettier-ignore
  }
}
/** the ramp down to the lane: setts between two low kerbs on walls of field stones. L: [x, z, width, height], from the street outwards */
function lane(P, g, L) {
  let run = 0;
  const pts = L.slice(1).flatMap((b, i) => Array.from({ length: 5 }, (_, k) => L[i].map((v, q) => v + ((b[q] - v) * k) / 5))).concat([L.at(-1)]); // prettier-ignore
  // bends rounded off, up and down as well
  for (let r = 0; r < 3; r++) for (let i = 1; i + 1 < pts.length; i++) pts[i] = pts[i].map((v, q) => (pts[i - 1][q] + 2 * v + pts[i + 1][q]) / 4); // prettier-ignore
  const row = (i) => {
    const [x, z, w, y] = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; // prettier-ignore
    return (k, dy = 0) => [x + n[0] * (w / 2) * k, y + dy, z + n[1] * (w / 2) * k];
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [A, B] = [row(i), row(i + 1)], l = hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), w = pts[i][2] / 2; // prettier-ignore
    g.ink('setts', 0x8c857a, { age: 0.75 }).quad(A(1), B(1), B(-1), A(-1), { E: false, U: [[run, w], [run + l, w], [run + l, -w], [run, -w]] }); // prettier-ignore
    if (i > 5) {
      const u = (y) => [[run, y], [run + l, y], [run + l, y + 1.8], [run, y + 1.8]]; // prettier-ignore
      g.ink('sandstone', 0x8f877a, { age: 0.7 }).quad(A(1.06, -1.7), B(1.06, -1.7), B(1.06, 0.1), A(1.06, 0.1), { E: false, U: u(0) }).quad(B(-1.06, -1.7), A(-1.06, -1.7), A(-1.06, 0.1), B(-1.06, 0.1), { E: false, U: u(0) }); // prettier-ignore
      g.ink('granite', 0x9a948a, { age: 0.6 }).quad(A(1.06, 0.1), B(1.06, 0.1), B(0.96, 0.1), A(0.96, 0.1), { E: false }).quad(B(-1.06, 0.1), A(-1.06, 0.1), A(-0.96, 0.1), B(-0.96, 0.1), { E: false }); // prettier-ignore
      g.quad(A(0.96, 0.1), B(0.96, 0.1), B(0.96, 0), A(0.96, 0), { E: false }).quad(B(-0.96, 0.1), A(-0.96, 0.1), A(-0.96, 0), B(-0.96, 0), { E: false }); // prettier-ignore
    }
    run += l;
  }
}
/** what one woman sells, with her stool; she sits at z = -0.7 and looks at +z */
function goods(g, theme, how, seed) {
  if (how === 'mat') return mat(g, theme, seed);
  g.ink('teak', 0x7a5c3e, { q: 1, age: 0.65 }).box(0, 0.6, 0, 2.6, 0.05, 1.15, { under: true });
  for (const [x, z] of [[1.2, 0.5], [-1.2, 0.5], [1.2, -0.5], [-1.2, -0.5]]) g.box(x, 0, z, 0.07, 0.6, 0.07, { no: 'Y' }); // prettier-ignore
  g.ink('cloth', [0x2a3f6a, 0x7a2430, 0x2f5a44][seed % 3], { age: 0.3 }).quad([-1.3, 0.22, 0.59], [1.3, 0.22, 0.59], [1.3, 0.64, 0.585], [-1.3, 0.64, 0.585], { E: false }); // prettier-ignore
  g.solid(false).at(0, 0.65, 0, 0, 1, (g) => (g.fine ? spread(g, theme, 2.5, 1.05, seed + 3, { R: 0.2 }) : g.ink('leaf', theme === 'veg' || theme === 'herbs' ? 0x5a8a34 : 0xc89a4a).box(0, 0, 0, 2.4, 0.12, 0.95))); // prettier-ignore
  g.ink('steel', undefined, { age: 0.4 }).tube(
    [
      [-0.3, 0, -0.55, 0.022],
      [-0.3, 2.54, -0.55, 0.018],
    ],
    6,
  ); // the pole of the parasol // prettier-ignore
  if (seed % 2) g.at(1.05, 0.65, -0.42, 180, 1, (g) => scales(g));
  return g.solid(true);
}
/** a folding table with four stools, bowls and sticks on it */
function breakfast(g) {
  g.ink('steel', 0xb8bcc0, { age: 0.3 }).box(0, 0.7, 0, 0.85, 0.03, 0.85, { under: true });
  g.ink('metal', 0x8a8e90, { age: 0.4 });
  for (const s of [1, -1]) g.beam([s * 0.36, 0, 0.36], [s * 0.3, 0.7, -0.3], 0.03, 0.03).beam([s * 0.36, 0, -0.36], [s * 0.3, 0.7, 0.3], 0.03, 0.03); // prettier-ignore
  for (let k = 0; k < 4; k++) g.at(0.72 * sin((k * PI) / 2), 0, 0.72 * cos((k * PI) / 2), k * 90, 1, (g) => stool(g, [0xc83428, 0x2a62a8, 0xc83428, 0xc83428][k], 0.44)); // prettier-ignore
  if (!g.fine) return g;
  g.solid(false);
  for (let k = 0; k < 4; k++) g.at(0.25 * sin((k * PI) / 2), 0.73, 0.25 * cos((k * PI) / 2), k * 90, 1, (g) => (k === 2 ? dough(g, 5) : bowl(g, k))); // prettier-ignore
  g.ink('glaze', 0xb03020).round([[0.03, 0.73], [0.034, 0.83], [0.02, 0.86], [0, 0.862]], 9); // prettier-ignore
  return g.solid(true);
}
/** boards on posts out over the slope, with a fretted rail towards the valley, and the tables where tea is tasted */
function terrace(P, g) {
  const plan = [[-12.6, 5.2], [-12.6, 11.2], [-6, 12.6], [6, 12.6], [12.6, 11.2], [12.6, 5.2]], Y = 0.12; // prettier-ignore
  g.ink('teak', 0x8a6a4c, { age: 0.55, q: 1 }).flat([...plan].reverse(), Y);
  g.ink('teak', TIMBER, { age: 0.5 });
  for (let i = 0; i + 1 < plan.length; i++) {
    const [a, b] = [plan[i], plan[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, floor(l / 2)); // prettier-ignore
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    g.ink('teak', TIMBER, { age: 0.5 }).beam([a[0], Y - 0.16, a[1]], [b[0], Y - 0.16, b[1]], 0.14, 0.3);
    g.ink('teak', 0x6a4430, { age: 0.45 });
    for (const [h, t] of [[1.0, 0.09], [0.86, 0.05], [0.16, 0.05]]) g.beam([a[0], Y + h, a[1]], [b[0], Y + h, b[1]], t, t); // prettier-ignore
    for (let k = 0; k <= n; k++) {
      const [x, z] = at(k / n), y = P.ground(x, z) - 0.4; // prettier-ignore
      g.ink('teak', 0x5a3726, { age: 0.45 }).box(x, Y, z, 0.12, 1.1, 0.12);
      if (y < Y - 0.7) g.ink('concrete', 0x8f887c, { age: 0.6 }).box(x, y, z, 0.26, Y - 0.2 - y, 0.26);
    }
    if (g.fine) {
      g.ink('teak', 0x6a4430, { age: 0.45 }).solid(false);
      const m = floor(l / 0.42);
      for (let k = 0; k < m; k++) { const [x, z] = at((k + 0.5) / m); g.box(x, Y + 0.18, z, 0.03, 0.68, 0.03, { no: 'Yy' }); } // prettier-ignore
      for (const h of [0.4, 0.62]) g.beam([a[0], Y + h, a[1]], [b[0], Y + h, b[1]], 0.03, 0.03);
      g.solid(true);
    }
  }
  for (const [i, [x, z, t]] of TASTE.entries()) g.at(x, Y, z, t, 1, (g) => { teaTable(g, i); for (const s of [1, -1]) for (const e of [0, 0.5]) g.at(e * s, 0, s * 0.85, 0, 1, teaStool); }); // prettier-ignore
  for (const [i, [x, z]] of [[-12, 6.2], [12, 6.2], [-6.2, 12], [6.2, 12], [0, 12]].entries()) g.at(x, Y, z, i * 40, 0.8, (g) => pot(g, 0.5, [0xc8506a, 0xe0b040, 0xe8e0e4, 0xd86a3a, 0x9a4a8a][i])); // prettier-ignore
}
/** those who can be spoken to: the women at their stalls and the cooks */
function sellers(P) {
  const veg = [{ th: 'ยอดผัก', en: 'a bundle of mountain greens', baht: 20 }, { th: 'เห็ดหอมสด', en: 'fresh shiitake', baht: 40 }], // prettier-ignore
    fruit = [{ th: 'ส้มสายน้ำผึ้ง', en: 'a kilo of oranges', baht: 50 }, { th: 'ลูกพลับ', en: 'persimmons', baht: 60 }]; // prettier-ignore
  guests(P, [0, 0], OPEN, (folk, say) => {
    STALLS.forEach(
      ([x, z, theme, how], i) =>
      say({ ...country(P, x + 0.2, 0.06, z + (how === 'mat' ? 0.85 : 0.8), 180), id: 'salong ' + i, role: ['hill', 'farmer', 'market'][i % 3], hat: i % 3 === 1 ? 'ngob' : undefined, act: ['talk', 'sit', 'give'][i % 3] === 'sit' || how === 'mat' ? 'sit' : 'talk', sit: how === 'mat' || i % 3 === 1 ? 0.24 : undefined, goods: theme === 'fruit' || theme === 'local' ? fruit : veg }), // prettier-ignore
    );
  });
  guests(P, [0, 0], SHOPS, (folk, say) => {
    say({ ...country(P, 18.1, 0.18, -5.75, 0), id: 'salong noodles', role: 'cook', act: 'cook', goods: [{ th: 'บะหมี่ยูนนาน', en: 'Yunnan noodles in broth', baht: 50 }] }); // prettier-ignore
    say({ ...country(P, -7.4, 0.18, -5.55, 0), id: 'salong dough', role: 'cook', act: 'cook', goods: [{ th: 'ปาท่องโก๋กับน้ำเต้าหู้', en: 'dough sticks and hot soy milk', baht: 25 }] }); // prettier-ignore
    say({ ...country(P, -26.7, 0.18, -5.7, 0), id: 'salong buns', role: 'cook', act: 'give', goods: [{ th: 'หมั่นโถวขาหมู', en: 'steamed buns with stewed pork', baht: 60 }] }); // prettier-ignore
    say({ ...country(P, 25.6, 0.18, -6.9, 0), id: 'salong tea', role: 'elder', act: 'drink', goods: [{ th: 'ชาอู่หลงเบอร์ 17', en: 'a tin of oolong no. 17', baht: 180 }] }); // prettier-ignore
  });
}
