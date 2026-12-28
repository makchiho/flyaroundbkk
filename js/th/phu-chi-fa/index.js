// Phu Chi Fa: the ground is rock.js, and the ground is the place. Here is what stands on it. From the open map: the paths, the viewpoint, the car park.
// From articles: a path of earth, steep at the end; stalls with warm things at the car park; people who come up in the dark for the sun.
// Guessed: the board at the top and what it looks like, the rope along the edge, every tussock and stone, where people sit.
import { hash, noise } from '../../land/noise.js';
import { stall } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { boulder } from '../erawan-falls/rock.js';
import { bush, tussock } from '../phu-kradueng/low.js';
import { bowl, tea } from '../mae-salong/tea.js';
import { country, guests } from '../andaman-life.js';
import { MEADOW, PATHS, RIM, TIP, WAY_UP, height, rim, trod } from './rock.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, atan2, ceil, min } = Math;
const EAST = 70; // where the sun of the cool months comes up, as a turn: east-south-east
const PARK = -124;
const SOLD = [4.5, 18.5]; // the tea
const BENCHES = [
  [-127.4, 39.8, 60],
  [-120, 36.7, 55],
]; // prettier-ignore // x, z, turn: where one sits and looks over the edge
const DARK = [4.4, 6.5],
  TEA = [-130, 27.5]; // when people climb with lights; where the tea is sold // prettier-ignore
export function build(P) {
  const on = (x, z) => height(x, z, true);
  // ---- hot tea from the stall, and benches at the rope to drink it on ----
  let host = null;
  tea(P, {
    at: [TEA[0] + 1.3, on(TEA[0] + 1.3, TEA[1] + 2.2), TEA[1] + 2.2], hours: SOLD, by: () => host, cup: bowl, top: 0.5, reach: 0.62, r: 2,
    dish: { id: 'hot-tea', en: 'hot tea', th: 'ชาร้อน', baht: 20 },
    ask: { en: 'A hot tea, please.', th: 'ขอชาร้อนหนึ่งแก้ว' },
    answer: { en: 'Careful, hot! Take a bench by the rope.', th: 'ร้อนนะ ระวัง ไปนั่งที่ม้านั่งริมเชือกได้เลย' },
    seats: BENCHES.flatMap(([x, z, t]) => [-0.5, 0.5].map((s) => [x + s * cos((t * PI) / 180), on(x, z) + 0.42, z - s * sin((t * PI) / 180), t, 0.42])),
  }); // prettier-ignore
  guests(P, TEA, SOLD, (folk, say) => (host = say({ ...country(P, TEA[0] - 0.4, on(TEA[0] - 0.4, TEA[1] - 0.7), TEA[1] - 0.7, 0), id: P.id + ' tea', role: 'market' })), null); // prettier-ignore
  P.part('benches', { near: 60, close: 10, solid: true }, (g) => {
    for (const [x, z, t] of BENCHES)
      g.at(x, on(x, z), z, t, 1, (g) => {
        for (const s of [-0.62, 0.62]) g.ink('bark', 0x6a5640, { age: 0.6 }).push().move(s, 0.12, 0).tube([[0, 0, -0.2, 0.13], [0, 0, 0.2, 0.13]], g.sides(9, 5)).pop(); // prettier-ignore
        g.ink('teak', 0x8c7452, { q: 1, age: 0.7 }).box(0, 0.24, 0, 2.1, 0.18, 0.36, { under: true });
        // a stump before it, for the cup
        g.ink('bark', 0x6a5640, { age: 0.6 }).push().move(0, 0, 0.62);
        for (const s of [-0.5, 0.5]) g.push().move(s, 0, 0).ink('bark', 0x6a5640, { age: 0.6 }).round([[0.15, -0.3], [0.13, 0.49]], g.sides(11, 6)).ink('teak', 0xb09468, { age: 0.5 }).round([[0.13, 0.49], [0.12, 0.5], [0, 0.5]], g.sides(11, 6)).pop(); // prettier-ignore
        g.pop();
      });
  });
  // ---- the rope: posts of wood two or three metres inside the edge, nearer where one arrives and sits, or the lawn would hide the valley, from where the path comes near it to where the grass ends ----
  const posts = [];
  for (let i = 4; i < 15; i++) {
    const [ax, az] = RIM[i], [bx, bz] = RIM[i + 1], u = bx - ax, v = bz - az, l = hypot(u, v), n = ceil(l / 3.4); // prettier-ignore
    for (let k = 0; k < n; k++) {
      const e = 3.4 - 2.3 * Math.max(0, 1 - (hypot(ax + (u * k) / n + 130, az + (v * k) / n - 44) / 13) ** 4), x = ax + (u * k) / n + (v / l) * e, z = az + (v * k) / n - (u / l) * e, last = posts.at(-1); // prettier-ignore
      if (rim(x, z).d > e - 1 && (!last || hypot(last[0] - x, last[2] - z) > 2.2)) posts.push([x, on(x, z), z]);
    }
  }
  P.copies('posts', { near: 60, close: 0, far: 200, solid: true }, (g) => g.ink('teak', 0x7a624a, { q: 1, age: 0.8 }).tube([[0, -0.4, 0, 0.055], [0, 0.94, 0, 0.05]], g.sides(8, 5)).ball(0, 0.94, 0, 0.05, 0.02, 0.05, 6), posts.map(([x, y, z], i) => [x, y, z, i * 77, 0.94 + 0.12 * hash(i, 3)])); // prettier-ignore
  P.part('rope', { near: 90, close: 0, solid: false }, (g) => {
    if (!g.fine) return;
    g.ink('rope', 0xb8a27c, { age: 0.5 });
    for (let i = 1; i < posts.length; i++) {
      const [a, b] = [posts[i - 1], posts[i]];
      if (hypot(a[0] - b[0], a[2] - b[2]) > 5.5) continue;
      for (const h of [0.46, 0.84]) g.tube([0, 0.25, 0.5, 0.75, 1].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h - 0.34 * t * (1 - t), a[2] + (b[2] - a[2]) * t, 0.013]), 4); // prettier-ignore
    }
  });
  // ---- the path, worn into the grass by all who came before ----
  P.part('path', { near: 200, close: 0, solid: false }, (g) => {
    const earth = { mat: 'mud', colour: 0x7e5c3c, lift: 0.07, step: 1.2, smooth: 3 };
    P.path(g, [...WAY_UP, ...PATHS[0].slice(1)], 1.9, earth);
    for (const L of PATHS.slice(1)) P.path(g, L, 1.2, earth);
    P.paving(g, [[-658, -80], [-630, -78], [-627, -59], [-641, -41], [-649, -11], [-664, -11], [-664, -50]], { mat: 'gravel', colour: 0x9c8c74, lift: 0.05 }); // prettier-ignore
  });
  // ---- the board everybody is photographed with, and the warning ----
  const board = (g, x, z, turn, f) => g.at(x, on(x, z), z, turn, 1, f);
  P.part('boards', { near: 160, close: 14 }, (g) => {
    board(g, -6.5, 37, -62, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.6 }).both((g) => g.tube([[1.35, -0.6, 0, 0.11], [1.32, 1.95, 0, 0.09]], g.sides(10, 6))); // prettier-ignore
      P.sign(g.push().move(0, 0.75, 0.06), ['ภูชี้ฟ้า', 'PHU CHI FA', '1,628 m'], 2.7, 1.05, { back: 0x4a2f1c, ink: 0xf6ead0 });
      g.pop();
    });
    for (const [x, z, a] of [
      [-58, 43.5, 20],
      [27, 6.5, -120],
    ])
      // prettier-ignore
      board(g, x, z, a, (g) => {
        g.ink('metal', 0x8a8e90, { age: 0.4 }).tube([[0, -0.5, -0.03, 0.03], [0, 1.6, -0.03, 0.03]], 6);
        P.sign(g.push().move(0, 1.0, 0.02), ['ระวังหน้าผา', 'CLIFF EDGE'], 1.1, 0.55, { back: 0xb03a24, ink: 0xffffff });
        g.pop();
      });
  });
  // ---- stones that lie on the rim, and what grows between them ----
  const stones = [], tufts = [], shrubs = []; // prettier-ignore
  for (let i = 0; i < 2600 && tufts.length < 620; i++) {
    const x = -200 + 300 * hash(i, 1), z = -70 + 135 * hash(i, 2), d = rim(x, z).d; // prettier-ignore
    if (d < 0.5 || d > MEADOW(x, z) || trod(x, z) < 1.9 || hypot(x - 1, z - 47) < 9 || hypot(x + 130, z - 42) < 15) continue;
    if (hash(i, 4) > min(1, 0.22 + 5 / (d + 2)) * (0.6 + 0.9 * noise(x / 9, z / 9, 31))) continue; // thickest along the edge, in drifts
    tufts.push([x, on(x, z) - 0.04, z, 360 * hash(i, 5), 0.75 + 0.75 * hash(i, 6)]);
  }
  for (let i = 0; i < 150; i++) {
    const k = 3 + ((hash(i, 11) * 10) | 0), t = hash(i, 12), [ax, az] = RIM[k], [bx, bz] = RIM[k + 1], l = hypot(bx - ax, bz - az), o = 0.4 + 3.4 * hash(i, 13) ** 2, x = ax + (bx - ax) * t + ((bz - az) / l) * o, z = az + (bz - az) * t - ((bx - ax) / l) * o; // prettier-ignore
    if (rim(x, z).d < 0.3 || trod(x, z) < 2 || hypot(x + 128, z - 44) < 17) continue; // nothing stands before the first look
    if (i % 3) stones.push([x, on(x, z) - 0.12, z, 360 * hash(i, 14), 0.35 + 0.9 * hash(i, 15) ** 2]);
    else shrubs.push([x, on(x, z) - 0.05, z, 360 * hash(i, 14), 0.8 + 0.7 * hash(i, 15)]);
  }
  P.copies('stones', { near: 60, close: 8, far: 400, solid: true }, (g) => boulder(g, 0, 0, 0, 0.75, 5, 0x8a8276, g.close ? 18 : g.fine ? 10 : 6), stones); // prettier-ignore
  for (const k of [0, 1]) P.copies(`tussocks ${k}`, { near: 22, close: 5, far: 170, solid: false }, (g) => tussock(g, 3 + k * 4), tufts.filter((_, i) => i % 2 === k)); // prettier-ignore
  P.copies('bushes', { near: 24, close: 6, far: 160, solid: false }, bush, shrubs);
  // ---- the car park, 650 m to the west: warm things, soup, coffee ----
  P.part('stalls', { near: 120, close: 14 }, (g) => {
    for (const [i, [z, goods, c]] of [[-72, 'cloth', 0xb8402e], [-67, 'food', 0x2f6a8a], [-62, 'veg', 0x4a7a3a], [-57, 'food', 0xd09a30], [-52, 'cloth', 0x6a4a8a]].entries()) g.at(-657 - (i > 2 ? 1 : 0), PARK, z, 90, 1, (g) => stall(g, 2.6, { goods, cover: 'awning', colour: c, seed: i })); // prettier-ignore
    g.at(-628, PARK, -64, -90, 1, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.5 }).both((g) => g.box(1.5, -0.3, -0.08, 0.16, 2.5, 0.16));
      P.sign(g.push().move(0, 1, 0.05), ['วนอุทยานภูชี้ฟ้า', 'PHU CHI FA FOREST PARK', '← 750 m'], 3, 1.15, {
        back: 0x2f4a2c,
        ink: 0xf4ecd0,
      });
      g.pop();
    });
    for (const z of [-45, -41]) g.at(-655, PARK, z, 90, 1, (g) => bench(g, 1.7, 'teak'));
  });
  for (const z of [-70, -62, -54]) P.lamp(-655.5, PARK + 2.3, z, 0.5, 0xffd9a0);
  P.crowd(-653, -65, 7, 3, { y: PARK });
  // ---- those who wait for the sun ----
  const rows = [];
  for (let i = 0; i < 400 && rows.length < 46; i++) {
    const x = -96 + 112 * hash(i, 41), z = -4 + 58 * hash(i, 42), d = rim(x, z).d; // prettier-ignore
    if (d < 5 || d > 26 || trod(x, z) < 1.5 || hypot(x + 6.5, z - 37) < 3.5 || hypot(x + 80, z - 27) < 9 || rows.some((r) => hypot(r[0] - x, r[2] - z) < 1.25)) continue; // prettier-ignore
    rows.push([x, on(x, z), z, EAST + 22 * (hash(i, 43) - 0.5)]);
  }
  // they come one after the other, from five on, and most are gone by half past eight
  const snap = { share: 0.35, hours: [6.3, 7.4] };
  P.seat(rows.slice(0, 12), { hours: [4.9, 8.6], snap });
  P.seat(rows.slice(12, 28), { hours: [5.4, 8], snap });
  P.seat(rows.slice(28), { hours: [5.8, 7.6], snap });
  P.seat(rows.slice(2, 8), { hours: [16.2, 18.8] });
  P.crowd(-11, 33, 5, 2, { snap });
  P.crowd(-34, 33, 5, 2, { turn: EAST, hours: [5.2, 8.4], snap });
  P.crowd(22, -10, 4, 1.8, { turn: EAST, hours: [5.5, 8.2], snap });
  P.walk([[-225.9, 32.9], [-192.2, 20.7], [-170.7, 24.7], [-137.1, 17.8], [-103.5, 18.6], [-80.4, 26.2], [-66.7, 37.1], [-15.3, 46.8]], { width: 1.2, perMetre: 0.05 }); // prettier-ignore
  // ---- before the sun: whoever comes up in the dark has a light in the hand, and at the edge of the meadow somebody sells tea ----
  const CLIMB = PATHS[0].slice(4, -1);
  P.walk(CLIMB, { width: 1, perMetre: 0.09, hours: DARK });
  const spot = (x, z) => [x, on(x, z), z];
  P.part('tea', { near: 120, close: 14 }, (g) =>
    g.at(...spot(...TEA), 150, 1, (g) => {
      stall(g, 1.9, { goods: 'food', cover: 'awning', colour: 0x2f6a8a, seed: 5 });
      g.push().move(0, 0.78, 0);
      g.ink('metal', 0xb8bcc0, { age: 0.3 }).round(
        [
          [0.17, 0],
          [0.18, 0.05],
          [0.18, 0.34],
          [0.12, 0.42],
          [0.03, 0.45],
          [0, 0.45],
        ],
        g.sides(16, 8),
        { at: [0.45, 0.05] },
      );
      g.pop(); // prettier-ignore
    }),
  );
  P.lamp(TEA[0] + 1, on(...TEA) + 2, TEA[1] + 1.5, 0.45, 0xffc27a);
  P.part('earth before the tea', { near: 120, solid: false }, (g) => P.paving(g, [[-3, -2], [3, -2.6], [4.6, 2], [3.4, 5.4], [-0.6, 5.8], [-2.6, 4]].map(([x, z]) => [TEA[0] + x, TEA[1] + z]), { mat: 'mud', colour: 0x5c4632, lift: 0.1, cell: 0.8 })); // prettier-ignore
  P.crowd(TEA[0] + 1.6, TEA[1] + 2.6, 5, 1.5, { hours: [4.7, 9.5], snap: { share: 0.2 } });
  const MOST = 16, OFF = [0, -500, 0, 0, 0.001]; // prettier-ignore
  const torches = P.copies('torches', { near: 30, far: 700 }, (g) => g.solid(false).ink('lamp', 0xfff0d0, { glow: 1 }).ball(0, 0, 0, 0.075, 0.075, 0.075, 7), Array.from({ length: MOST }, () => OFF)); // prettier-ignore
  P.here(async () => {
    const people = await import('../../mod/people.js'),
      W = 24; // numbers to a person there, prettier-ignore
    let lit = false;
    P.tick((dt, eye, time, hour) => {
      const now = hour >= DARK[0] && hour < 6.2;
      if (!now && !lit) return;
      lit = now;
      const f = now && P.timed().find(([f]) => f.is === 'walk' && f.hours[0] === DARK[0]), rows = f && people.rowsOf(f[1]); // prettier-ignore
      for (let k = 0; k < MOST; k++) {
        const i = k * 2 * W;
        if (!rows || i >= rows.length) { torches.set(k, OFF); continue; } // prettier-ignore
        const [X, y, Z] = people.roundOf(rows, i), [x, z] = P.toLocal(X, Z); // prettier-ignore
        torches.set(k, [x + 0.22, y - P.y0 + 1.02 + 0.03 * sin(time * 5 + k), z, 0, 1]);
      }
    });
  });
  P.sound('birds', -60, -10, -40, { r: 90, gain: 0.6 });
  P.point({ id: 'benches', name: 'Benches by the rope', local: 'ม้านั่งริมผา', x: -126, y: on(-126, 40), z: 38.6, r: 3, kind: 'seat', about: { en: 'People buy a hot tea, sit down here and wait for the sun.', th: 'ซื้อชาร้อน นั่งลง แล้วรอดูพระอาทิตย์ขึ้น' } }); // prettier-ignore
  P.point({ id: 'tip', name: 'Phu Chi Fa', local: 'ภูชี้ฟ้า', x: TIP[0] - 13, z: TIP[1] - 24, r: 6, kind: 'view', about: { en: 'The last metres of Thailand. Below the edge lies Laos, and on a cold morning from November to January the valleys there are filled with mist to the brim. The sun comes up straight ahead.', th: 'ปลายสุดของแผ่นดินไทย ใต้หน้าผาคือประเทศลาว เช้าที่อากาศหนาวช่วงพฤศจิกายนถึงมกราคม ทะเลหมอกจะเต็มหุบเขา และพระอาทิตย์ขึ้นตรงหน้า' } }); // prettier-ignore
  P.point({ id: 'park', name: 'The way up', local: 'ทางขึ้นภูชี้ฟ้า', x: -640, z: -58, r: 7, kind: 'view', about: 'A path of earth, 750 metres long and steep at the end. Whoever wants to see the sun rise leaves here in the dark, with a lamp and everything warm there is.' }); // prettier-ignore
}
