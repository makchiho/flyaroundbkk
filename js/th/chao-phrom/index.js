// The head of the street at the pier of Chao Phrom Market: two decks on piles over the bank, north and south of the street, with stalls, tables by the rail and
// lamps on wires. The street, its end over the water and the pier are where the open map has them; the decks and who sells there are made up.
// x runs out over the water, 9.2 is the top of the gangway; z to the south. 0 is the street.
import { country, guests } from '../andaman-life.js';
import { alms } from '../ayutthaya/alms.js';
import { closing } from '../ayutthaya/closing.js';
import { bench, pot } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { stand, supper, wire } from '../hua-hin-night/index.js';
import { kitchen } from '../mae-salong-market/wares.js';
import { crates, hanging, scales, spread } from '../market/stalls.js';
export { place } from './place.js';
const { abs, sin, cos, PI, hypot } = Math;
const OPEN = [6, 20], Y = 0.09; // when they sell; the decks // prettier-ignore
const DECKS = [[2.1, 10.4, -17.8, -3.9], [1.8, 9.2, 3.9, 17.8]]; // x from, to, z from, to // prettier-ignore
// x, z, turn, what, name, colour of the canvas
const STALLS = [
  [3.7, -8.9, 90, 'veg', ['ผักสดจากเรือ', 'FRESH FROM THE BOATS'], 0x2f6a4a],
  [3.7, -11.9, 90, 'fruit', ['ผลไม้', 'FRUIT'], 0xc8483a],
  [3.7, -14.9, 90, 'sea', ['กุ้งแม่น้ำ ปลาสด', 'RIVER PRAWNS · FISH'], 0x2a5f8a],
  [3.1, 5.8, 90, 'roti', ['โรตีสายไหม', 'ROTI SAI MAI'], 0xd86a9a],
  [3.1, 8.8, 90, 'sweets', ['ขนมไทย', 'THAI SWEETS'], 0xd8a83a],
  [3.1, 11.8, 90, 'flowers', ['ดอกไม้ พวงมาลัย', 'FLOWERS · GARLANDS'], 0x3f8a5a],
  [3.1, 14.8, 90, 'gifts', ['งานสานอยุธยา', 'WOVEN IN AYUTTHAYA'], 0xb8b4a4],
]; // prettier-ignore
const TABLES = [[8.7, -5.9, 10], [8.8, -8.5, -8], [8.6, -11.1, 14], [8.8, -13.7, 3], [8.6, -16.3, 30]], KITCHEN = [3.7, -5.9]; // prettier-ignore
/** roti sai mai: thin pancakes in pale colours, stacked, and spun sugar in clear bags to roll into them */
function roti(g) {
  const C = [0x9ac48a, 0xf0b8c0, 0xf0e2b8, 0xb8a0d0];
  if (!g.fine) return void g.ink('plain', 0xe8b8c4).box(0, 0, 0, 2.1, 0.12, 0.9, { no: 'y' });
  g.solid(false);
  for (let i = 0; i < 6; i++) g.at(-0.92 + i * 0.27, 0, 0.32, 0, 1, (g) => { for (let k = 0; k < (g.close ? 9 : 3); k++) { const h = g.close ? 0.012 : 0.036; g.ink('plain', C[i % 4], { age: 0.05 }).round([[0.115, k * h], [0.118, k * h + h * 0.6], [0, k * h + h * 0.8]], 14); } }); // prettier-ignore
  // floss: skeins of fine hair, pressed together in the bag
  for (let i = 0; i < 14; i++) g.at(-0.9 + (i % 7) * 0.27, 0, i < 7 ? 0.02 : -0.26, i * 40, 1, (g) => {
    const c = C[(i + (i > 6 ? 1 : 0)) % 4];
    g.ink('cloth', c, { age: 0 }).ball(0, 0.085, 0, 0.115, 0.085, 0.1, g.close ? 12 : 7);
    if (g.close) for (let k = 0; k < 7; k++) g.tube([0, 1, 2, 3, 4].map((j) => [0.118 * cos(j * 0.8 + k), 0.03 + 0.022 * k, 0.103 * sin(j * 0.8 + k), 0.004]), 3); // prettier-ignore
    g.ink('plain', 0xf0f2f4).round([[0.018, 0.165], [0.05, 0.215], [0, 0.205]], 7);
  }); // prettier-ignore
}
/** what lies on a stall; 0 is the top of the table */
function wares(P, g, is, i) {
  if (is === 'roti') return roti(g);
  if (is === 'sea') g.ink('steel', 0xc0c6c8, { age: 0.2 }).box(0, 0, 0, 2.2, 0.06, 1.06).ink('plain', 0xe4ecee, { age: 0 }).box(0, 0.06, 0, 2.12, 0.03, 0.98).move(0, 0.09, 0); // prettier-ignore
  if (!g.fine) return void g.ink('plain', { veg: 0x5a8a34, fruit: 0xd89a3a, sea: 0xa8b4b8, sweets: 0xe0c070, flowers: 0xe8a030, gifts: 0xc8a868 }[is]).box(0, 0, 0, 2.1, 0.14, 0.95, { no: 'y' }); // prettier-ignore
  g.solid(false);
  spread(g, is, is === 'veg' || is === 'fruit' ? 1.8 : 2.1, 1, i * 5 + 2, { R: 0.2, step: is === 'sea' ? 0 : 0.05, tags: P });
}
/** boards on beams and piles, a rail along the three sides of the water */
function deck(P, g, [x0, x1, z0, z1], gate) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; // prettier-ignore
  g.ink('teak', 0x9a7c58, { age: 0.55, q: 1 }).box(cx, Y - 0.07, cz, w, 0.07, d, { under: true });
  g.ink('teak', 0x5a4432, { age: 0.6 });
  const n = Math.round(d / 2.8), m = 3; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const z = z0 + 0.15 + ((d - 0.3) * i) / n;
    g.box(cx, Y - 0.35, z, w, 0.28, 0.16, { under: true });
    for (let k = 0; k <= m; k++) { const x = x0 + 0.2 + ((w - 0.4) * k) / m, y = Math.min(-0.5, P.ground(x, z) - 0.8); g.ink('concrete', 0x9a958a, { age: 0.7 }).box(x, y, z, 0.24, Y - 0.35 - y, 0.24).ink('teak', 0x5a4432, { age: 0.6 }); } // prettier-ignore
  }
  // from the kerb over the ditch, a slab without a step
  const [a, b] = gate < 0 ? [4.7, 8.5] : [3.5, 6.9], s = gate, e = s * 3.92, k = s * 2; // prettier-ignore
  const top = [[a, 0.03, k], [b, 0.03, k], [b, Y, e], [a, Y, e]]; // prettier-ignore
  g.ink('slabs', 0xa8a194, { age: 0.5 }).quad(...(s > 0 ? [...top].reverse() : top)).box((a + b) / 2, -0.32, s * 3, b - a, 0.33, 1.84, { no: 'Y' });
  // the rail: open towards the street
  const far = gate < 0 ? z0 : z1, near = gate < 0 ? z1 : z0; // prettier-ignore
  for (const [a, b] of [[[x1 - 0.08, near], [x1 - 0.08, far]], [[x1 - 0.08, far], [x0 + 0.08, far]]]) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(l / 1.7);
    g.ink('steel', 0x2f5a4c, { age: 0.35 });
    for (const [h, t] of [[1.02, 0.06], [0.7, 0.035], [0.38, 0.035]]) g.beam([a[0], Y + h, a[1]], [b[0], Y + h, b[1]], t, t);
    for (let i = 0; i <= k; i++) g.box(a[0] + ((b[0] - a[0]) * i) / k, Y, a[1] + ((b[1] - a[1]) * i) / k, 0.07, 1.04, 0.07);
  }
} // prettier-ignore
/** the board over the way in: two posts and a sign, on the kerb */
function board(P, g, lines, back) {
  for (const s of [-1, 1]) g.ink('teak', 0x5a3a26, { age: 0.4 }).box(s * 1.75, -0.1, 0, 0.14, 3.35, 0.14);
  g.beam([-2, 3.2, 0], [2, 3.2, 0], 0.12, 0.16);
  for (const a of [0, 180]) g.at(0, 2.35, 0, a, 1, (g) => P.sign(g.move(0, 0, 0.05), lines, 3.3, 0.78, { back, ink: 0xfff4d8, night: 0.5 }));
}
/** tar from the pier up the street: laid in pieces, patched, cracked, sealed again; wet in the morning, when it has been washed down */
function street(P) {
  const tar = { mat: 'concrete', colour: 0x47443f, ink: { age: 0.3 } }, W = 1.55, X = -39.5; // there it meets the wide road
  const up = (x, z) => (x < -2.8 ? P.ground(x, z) + 0.035 : 0.053);
  P.part('street', { near: 90, close: 14, cast: false }, (g) => {
    g.solid(false);
    const q = dice(41), n = 9, E = Array.from({ length: n + 1 }, () => X + 3.2 * q()); // prettier-ignore
    // it runs out ragged into the older road
    for (let i = 0; i < n; i++) P.paving(g, [[E[i], -W + (2 * W * i) / n], [X + 4, -W + (2 * W * i) / n], [X + 4, -W + (2 * W * (i + 1)) / n], [E[i + 1], -W + (2 * W * (i + 1)) / n]], { ...tar, lift: 0.035, cell: 20 });
    P.paving(g, [[X + 4, -W], [-2.7, -W], [-2.7, W], [X + 4, W]], { ...tar, lift: 0.035, cell: 4 });
    // its last metres stand out over the bank: level with the street, not with the land below
    P.paving(g, [[-3, -W], [8.4, -W], [8.4, W], [-3, W]], { ...tar, y: 0.017, lift: 0.036 });
    if (!g.fine) return;
    const at = (x, z, h) => [x, up(x, z) + h, z], bar = (x0, z0, x1, z1, w, h) => { const l = hypot(x1 - x0, z1 - z0) || 1, a = ((z1 - z0) / l) * w, b = ((x1 - x0) / l) * w; g.quad(at(x0 - a, z0 + b, h), at(x1 - a, z1 + b, h), at(x1 + a, z1 - b, h), at(x0 + a, z0 - b, h)); }; // prettier-ignore
    // where a pipe was laid: younger tar, cut out square, its rim sealed
    for (const [x, z, l, w, c] of [[-33, 0.5, 1.5, 1.7, 0x57524a], [-19.5, -0.2, 0.8, 2.7, 0x383532], [-9.4, 0.8, 2.2, 0.8, 0x36332f], [3.6, -0.6, 1.7, 1.1, 0x55504a]]) {
      const [a, b, c0, d] = [x - l / 2, x + l / 2, z - w / 2, z + w / 2]; // prettier-ignore
      g.ink('concrete', c, { age: 0.3 }).quad(at(a, d, 0.004), at(b, d, 0.004), at(b, c0, 0.004), at(a, c0, 0.004)).ink('plain', 0x24221f);
      for (const L of [[a, c0, b, c0], [b, c0, b, d], [b, d, a, d], [a, d, a, c0]]) bar(...L, 0.014, 0.006);
    }
    // cracks: along the wheels and across, some with a branch
    g.ink('plain', 0x22201e, { age: 0.2 });
    for (let i = 0; i < 18; i++) {
      let x = -34.5 + 2.35 * i + q(), z = (q() - 0.5) * 2.6, t = q() < 0.45 ? 1.57 : (q() - 0.5) * 0.9, w = 0.005 + 0.007 * q(); // prettier-ignore
      for (let k = 0; k < 5 + 6 * q(); k++) {
        const s = 0.14 + 0.24 * q(), a = x + s * cos(t), b = z + s * sin(t); // prettier-ignore
        if (abs(b) > W - 0.05 || a > 8.2) break;
        bar(x, z, a, b, w, 0.0075);
        if (q() < 0.25) bar(a, b, a + 0.2 * cos(t + 0.9), Math.max(-W, Math.min(W, b + 0.2 * sin(t + 0.9))), w * 0.7, 0.0075);
        [x, z, t, w] = [a, b, t + (q() - 0.5) * 1.1, w * 0.93];
      }
    }
  }); // prettier-ignore
  // water that has not run off yet, in the hollows
  const q = dice(77), pools = Array.from({ length: 13 }, (_, i) => { const x = -24 + 2.4 * i + 1.4 * q(), s = 0.5 + 0.8 * q(), z = (i % 2 ? 1 : -1) * (W - 0.36 * s - 0.1 - 0.5 * q()); return [x, up(x, z) + 0.002, z, (q() - 0.5) * 16, [s * 1.5, 1, s * 0.6], 0]; }).filter(([x]) => abs(x + 2.8) > 2); // none where the land falls away // prettier-ignore
  const wet = P.copies('wet', { near: 34, close: 12, far: 90, cast: false }, (g) => {
    // the tar grows darker towards the hollow by degrees, its edge follows the grain; only the middle shines. Waves have no place on two millimetres of water
    const n = g.fine ? 72 : 30, blot = (r, h, e) => g.flat(Array.from({ length: n }, (_, i) => { const a = (-i * 2 * PI) / n, k = 0.5 * r * (1 + 0.17 * sin(2 * a + 1) + 0.09 * sin(3 * a + 2) + e * (0.05 * sin(7 * a + 9 * e) + 0.035 * sin(13 * a + 4 * e) + 0.03 * sin(23 * a))); return [k * cos(a), k * sin(a)]; }), h); // prettier-ignore
    g.solid(false);
    [['concrete', 0x3f3c37, 1.5, 1.5], ['concrete', 0x37342f, 1.36, 1.3], ['concrete', 0x2e2b27, 1.22, 1.2], ['concrete', 0x25231f, 1.06, 1.1], ['granite', 0x161513, 0.7, 1]].forEach(([mat, c, r, e], i) => (g.ink(mat, c, { age: 0.2 }), blot(r, 0.001 * i, e))); // prettier-ignore
    g.tread.push([0, g.i]);
  }, pools.map((r) => r.slice(0, 5))); // prettier-ignore
  let was = null;
  P.tick((dt, eye, time, h) => {
    // washed down before the monks come; by nine the sun has taken it
    const k = h < 4.8 || h > 9 ? 0 : Math.round(Math.min(1, (h - 4.8) * 8, (9 - h) / 1.6) * 40) / 40;
    if (k === was) return;
    was = k;
    pools.forEach(([x, y, z, t, [a, b, c]], i) => wet.set(i, k ? [x, y, z, t, [a * k, b, c * k]] : [x, y - 60, z, 0, 0.001]));
  });
}
export function build(P) {
  P.flood(0xffc080, 0.6, 5, 1.4);
  DECKS.forEach((d, i) => P.part(`deck ${i ? 'south' : 'north'}`, { near: 160, close: 14 }, (g) => deck(P, g, d, i ? 1 : -1)));
  P.part('boards', { near: 90, close: 14 }, (g) => {
    g.at(6.6, 0, -3.75, 0, 1, (g) => board(P, g, ['ตลาดท่าน้ำเจ้าพรหม', 'RIVERSIDE MARKET'], 0x7a2a20));
    g.at(5.2, 0, 3.75, 0, 1, (g) => board(P, g, ['โรตีสายไหม ของฝาก', 'SWEETS TO TAKE HOME'], 0x2a5a4a));
  });
  // the street as the end of a market is: dark tar, washed down every morning. The one of the map takes the light of its lamps as if it were sand
  street(P);
  // ---- stalls: the frames stay, what is sold comes and goes ----
  const place = ([x, z, turn]) => [x, Y, z, turn];
  P.copies('stand', { near: 70, close: 16, far: 400, solid: true }, stand, STALLS.map((s) => [...place(s), 1, s[5]]));
  P.part('names', { near: 46, close: 10 }, (g) => STALLS.forEach((s) => g.at(s[0], Y, s[1], s[2], 1, (g) => P.sign(g.move(0, 1.98, 1.0), s[4], 1.7, 0.34, { back: 0xf4ecd8, ink: 0x7a2418, night: 0.4 })))); // prettier-ignore
  P.part('kitchen', { near: 60, close: 14 }, (g) => {
    g.at(KITCHEN[0], Y, KITCHEN[1], 90, 1, (g) => {
      kitchen(g, 'noodles');
      g.ink('steel', 0xa8acac, { age: 0.4 });
      for (const x of [-1.3, 1.3]) for (const z of [-1, 0.9]) g.box(x, 0, z, 0.05, z > 0 ? 2.3 : 2.7, 0.05);
      g.ink('iron', 0xb04a34, { age: 0.4 }).sheet((u, v) => [(u - 0.5) * 3, 2.72 - 0.42 * v, -1.15 + 2.35 * v], 2, 2, { thick: 0.03 });
      P.sign(g.move(0, 1.76, 1.02), ['ก๋วยเตี๋ยวเรือ', 'BOAT NOODLES · 20.-'], 2.3, 0.46, { back: 0x9a2a20, ink: 0xfff0d0, night: 0.5 });
    });
  });
  P.copies('table', { near: 46, close: 10, far: 200, solid: true }, supper, TABLES.map(([x, z, a], i) => [x, Y, z, a, 1, [0xc83428, 0x2a62a8, 0xe0b428][i % 3]])); // prettier-ignore
  P.part('odds and ends', { near: 60, close: 12 }, (g) => {
    for (const [x, z] of [[8.3, 7], [8.3, 11], [8.3, 15]]) g.at(x, Y, z, 90, 1, (g) => bench(g, 1.9, 'teak', 0x8a6a48));
    for (const [i, [x, z]] of [[9.9, -4.4], [8.6, 4.6], [2.3, 17.2], [2.7, -17.2], [9.9, -17.3], [8.6, 17.2]].entries()) g.at(x, Y, z, i * 50, 1, (g) => pot(g, 0.55, [0xc8506a, 0xe0b040, 0x9a4a8a, 0xd86a3a, 0xc8506a, 0xe0b040][i])); // prettier-ignore
    for (const [i, [x, z]] of [[3, -10.4], [3, -13.4], [2.5, 10.3], [2.5, 13.3]].entries()) g.at(x, Y, z, i * 25, 1, (g) => crates(g, 2 + (i % 2), i + 2)); // prettier-ignore
  });
  const goods = STALLS.map((s, i) => {
    const row = [s[0], Y + 0.8, s[1], s[2]];
    return [P.copies(`wares ${s[3]}`, { near: 30, close: 9, far: 140 }, (g) => wares(P, g, s[3], i), [row]), row];
  });
  // ---- light ----
  const WIRES = [[5.2, -12.5], [10, -12.5], [5.9, 10.9]]; // prettier-ignore
  P.copies('wire', { near: 60, close: 12, far: 500 }, wire, WIRES.map(([x, z]) => [x, Y + 4.27, z]));
  for (const [x, z] of WIRES) for (const k of [-3.4, 0, 3.4]) P.lamp(x, Y + 3.7, z + k, 0.4, 0xffd090, { spark: false });
  for (const s of STALLS) P.lamp(s[0] + 0.3, Y + 2.2, s[1], 0.3, 0xfff0d0, { spark: false });
  // ---- hours ----
  const FIRES = [[KITCHEN[0], 1.4, KITCHEN[1] + 0.5, 2.6, 0], [KITCHEN[0], 1.4, KITCHEN[1] - 0.55, 2.2, 0]]; // prettier-ignore
  P.here((P) => {
    import('../market/smoke.js').then((m) => P.state !== 'gone' && (P.steam = m.smoke(P, FIRES, { bulbs: [1.3, 1.1, 0.85] }))).catch((e) => console.error('chao-phrom', e.message)); // prettier-ignore
  });
  // one stall after the other opens and shuts; the noodles are the first and the last
  const hung = STALLS.map(() => []);
  const both = (name, f, is) => { const L = STALLS.map((s, i) => [s, i]).filter(([s]) => is.includes(s[3])), c = P.copies(name, { near: 26, close: 8, far: 90 }, f, L.map(([, i]) => goods[i][1])); L.forEach(([, i], k) => hung[i].push([c, k, goods[i][1]])); }; // prettier-ignore
  both('bags', (g) => g.at(0, 1.35, 0.66, 0, 1, (g) => hanging(g, 2, 'bags', 5)), ['roti', 'gifts']);
  both('scales', (g) => g.at(0.95, 0, 0.3, -8, 0.8, (g) => scales(g.solid(false), 0x2f7a5a)), ['veg', 'fruit']);
  closing(P, 'stall', STALLS.map((s, i) => ({
    at: goods[i][1], open: OPEN[0] - 0.4 + 0.05 * ((i * 3) % 7), shut: 19.2 + 0.1 * ((i * 4) % 7), colour: [0x3a6a9a, 0x8a8c84, 0x3a6a9a, 0xa8584a, 0x8a8c84, 0x4a7a5a, 0x3a6a9a][i],
    stand: [s[0] - 0.95, Y, s[1] + 0.2, 90],
    seller: { id: 'chao phrom ' + s[3], role: s[3] === 'flowers' ? 'flower' : 'market', hat: i % 3 === 1 ? 'ngob' : undefined, goods: GOODS[s[3]] },
    // behind the tables, where no crates stand, out under the board and up the street
    home: s[1] < 0 ? [[2.4, s[1]], [2.4, -7.42], [5.4, -7.42], [6.2, -3.4], [5, -1], [-34, -0.9]] : [[1.98, s[1]], [1.98, 4.3], [4.3, 4.3], [4.6, 3], [4.2, 1.1], [-34, 0.9]],
  })), { goods: goods.map(([c, row]) => [[c, 0, row]]), hung }); // prettier-ignore
  let steam = null;
  P.tick((dt, eye, time, h) => {
    const on = h >= OPEN[0] - 0.4 && h < OPEN[1];
    if (P.steam && steam !== on) (FIRES.forEach(([x, y, z], i) => P.steam.set(i, x, on ? y : y - 80, z)), (steam = on));
  });
  // ---- people ----
  P.here((P) => people(P));
  P.walk([[-12, 0.02, -1.4], [6.4, 0.02, -1.6], [6.6, Y, -4.6], [6.6, Y, -16.6]], { width: 1, perMetre: 0.16, hours: [7.1, 20] }); // prettier-ignore
  P.walk([[-12, 0.02, 1.6], [5.2, 0.02, 1.8], [5.6, Y, 5], [5.8, Y, 16.4]], { width: 1, perMetre: 0.14, hours: [6.6, 20] }); // prettier-ignore
  P.crowd(5.5, -10.4, 3, 0.6, { y: Y, hours: [6.6, 19], turn: -90 });
  P.crowd(5.2, 6.2, 3, 0.7, { y: Y, hours: [8, 19.5], turn: -90 });
  P.sound('water', 9.4, -2, 0, { r: 26, gain: 0.5 });
  P.sound('noodle shop', KITCHEN[0], Y + 1, KITCHEN[1], { r: 14 });
  // the monks come down the street before the first noodles are sold
  alms(P, [[-1.6, 0.052, -2.9, 0]]);
  P.point({ id: 'roti-sai-mai', name: 'Roti sai mai', local: 'โรตีสายไหม', x: 4.6, y: Y, z: 5.8, r: 2.6, kind: 'food', about: 'A thin pancake, green from pandan leaves, and a tuft of spun sugar rolled up in it. The families of Ayutthaya who make it came from the south.' }); // prettier-ignore
  P.point({ id: 'boat-noodles', name: 'Boat noodles', local: 'ก๋วยเตี๋ยวเรือ', x: 5.4, y: Y, z: KITCHEN[1], r: 2.6, kind: 'food', about: 'Once sold out of a boat, and the bowls are still small enough to be handed over the side. Nobody eats only one.' }); // prettier-ignore
}
const GOODS = {
  veg: [{ th: 'ผักบุ้งกำใหญ่', en: 'a big bunch of morning glory', baht: 15 }],
  fruit: [{ th: 'ส้มโอ', en: 'a pomelo', baht: 60 }],
  sea: [{ th: 'กุ้งแม่น้ำครึ่งกิโล', en: 'half a kilo of river prawns', baht: 450 }],
  roti: [{ th: 'โรตีสายไหมหนึ่งชุด', en: 'a bag of roti sai mai', baht: 40 }],
  sweets: [{ th: 'ขนมต้ม', en: 'coconut dumplings', baht: 25 }],
  flowers: [{ th: 'พวงมาลัย', en: 'a jasmine garland', baht: 20 }],
  gifts: [{ th: 'ปลาตะเพียนสาน', en: 'a woven carp to hang over a cradle', baht: 80 }],
};
function people(P) {
  guests(P, [3, 0], OPEN, (folk, say) => {
    say({ ...country(P, KITCHEN[0] - 0.85, Y, KITCHEN[1], 90), id: 'chao phrom noodles', role: 'cook', act: 'cook', goods: [{ th: 'ก๋วยเตี๋ยวเรือ', en: 'boat noodles', baht: 20 }] }); // prettier-ignore
    // two or three at each table
    TABLES.forEach(([x, z, a], i) => {
      for (let k = 0; k < 4; k++) {
        if ((i * 3 + k * 5) % 7 > 3) continue;
        const f = ((a + k * 90) * PI) / 180;
        say({ ...country(P, x + 0.66 * sin(f), Y, z + 0.66 * cos(f), a + k * 90 + 180), id: `chao phrom table ${i} ${k}`, role: 'eater', act: (i + k) % 3 ? 'eat' : 'talk', sit: 0.45 }); // prettier-ignore
      }
    });
    say({ ...country(P, 8.75, Y, 9, 90), id: 'chao phrom rail', act: 'lean' });
  });
  // who buys, while there is something to buy
  guests(P, [3, 0], [6.4, 19.15], (folk, say) => {
    say({ ...country(P, 4.7, Y, 5.5, -90), id: 'chao phrom buyer 1' });
    say({ ...country(P, 5.3, Y, -12, -90), id: 'chao phrom buyer 2', act: 'bag' });
  });
}
