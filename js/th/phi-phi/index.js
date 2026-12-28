// Ko Phi Phi Don: beaches, lanes, pier, viewpoints and paths from the open map; the cliffs' heights after the survey from space. The height of the
// upper viewpoint, 186 m, is what its sign says; the survey from space sees only some 145 there, and the land here is a
// little under the two.
import { karst, rocks, stone } from '../karst.js';
import { sand, foam, fleet, lane, palms, walkway, kayak, parasol, shack, bulbs, keepers } from '../andaman.js';
import { wares } from '../andaman-wares.js';
import { fireshow } from '../andaman-life.js';
import { bench, lampPost } from '../kit/parts.js';
import { place, WALL, DALUM, NORTH, SOUTH, QUAY, LANES, BARS, VIEW, LOW } from './place.js';
import { OUTER, RIM } from './coast.js';
export { place };
const DECK = 2.7,
  PIER = [[-334, DECK, 160], [-357, DECK, 229]],
  CROSS = [[-406, DECK, 237], [-354, DECK, 230]],
  WEST = [[-403, DECK, 236], [-393, DECK, 292]],
  EAST = [[-357, DECK, 232], [-346, DECK, 290]],
  // up to the views: stairs first, then the path along the ridge
  CLIMB = [[224, -169], [319, -274]],
  RIDGE = [[319, -274], [331, -291], [326, -326], [370, -363], [398, -411], [419, -498], [428, -591], [428, -632]]; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) {
    P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-1600, -1400], [1400, -1400], [1400, 1600], [-1600, 1600]], 0)); // prettier-ignore
    P.part('ground', (g) => g.ink('mud', 0xa89878).flat([[-480, 24], [-300, -50], [-200, -120], [-40, -300], [0, -380], [130, -330], [190, -170], [100, 60], [70, 300], [45, 370], [-20, 250], [-100, 220], [-342, 155], [-470, 145]], 3.2)); // prettier-ignore
  }
  const y = P.flat ? () => 3.2 : P.ground;
  const big = { tile: 200, cells: [25, 4, 2], near: 420, close: 40, trees: 13, tall: [7, 14], crags: 0.8, foot: -5, notch: 3.2 };
  const wall = yield* karst(P, 'ton sai wall', { ...big, plan: WALL, h: 158, seed: 91, lean: 0.05, shoulder: 0.56, round: 0.42, hollow: 1.2, peaks: [[-985, 760, 140, 150], [-890, 880, 150, 170], [-860, 980, 136, 140], [-740, 1100, 122, 140], [-760, 1260, 146, 170], [-760, 1370, 134, 140], [-900, 660, 96, 90]] }); // prettier-ignore
  const dalum = yield* karst(P, 'loh dalum wall', { ...big, plan: DALUM, h: 98, seed: 95, lean: 0.05, shoulder: 0.58, round: 0.42, peaks: [[-950, -480, 90, 110], [-965, -320, 98, 110], [-960, -190, 88, 100], [-985, -580, 66, 80]] }); // prettier-ignore
  // the back of the island, seen from every boat that comes from Phuket
  yield* karst(P, 'outer coast', {
    ...big,
    plan: OUTER,
    h: 170,
    relief: RIM,
    seed: 97,
    lean: 0.05,
    crags: 0.35,
    hollow: 1.3,
    trees: 15,
    tile: 360,
    cells: [36, 5, 2.5],
  });
  const north = sand(P, 'loh dalum', NORTH, { y: 1.8, soft: 46, to: -1.9, cell: 3.5, colour: 0xf2e9d6, near: 320, land: true }),
    south = sand(P, 'ton sai', SOUTH, { y: 1.8, soft: 24, cell: 3.5, near: 320, land: true });
  foam(P, 'surf north', (x, z) => Math.max(north(x, z), dalum.f(x, 0, z)), [-960, -650, 40, 60], {
    cell: 5,
    wide: 1.6,
    near: 340,
    sand: north,
  });
  foam(P, 'surf south', (x, z) => Math.max(south(x, z), wall.f(x, 0, z)), [-930, 140, 60, 1150], {
    cell: 5,
    wide: 1.4,
    near: 340,
    sand: south,
  });
  // ---- lanes and shops ----
  P.part('lanes', { near: 260, solid: false }, (g) => {
    const o = { mat: 'slabs', smooth: 2, colour: 0xb0a898 }; // prettier-ignore
    if (P.flat) g.push().move(0, 3.2, 0);
    P.path(g, QUAY, 4.2, o);
    for (const L of LANES) P.path(g, L, 3, o);
    if (P.flat) g.pop();
    if (!P.flat) {
      P.path(g, CLIMB, 2.2, { mat: 'concrete' });
      P.path(g, RIDGE, 1.7, { mat: 'concrete', smooth: 2 });
    }
  });
  const shops = lane(P, 'quay', QUAY, {
    off: 3.4,
    sides: [-1],
    seed: 12,
    skip: [[0, 12]],
    y,
    w: [6, 9],
    d: 5.5,
    fill: 0.92,
    piece: 90,
    open: LANES,
  });
  LANES.forEach((L, i) =>
    shops.push(...lane(P, 'lane ' + i, L, {
      off: 2.4,
      seed: 20 + i,
      y,
      fill: 0.9,
      piece: 80,
      skip: [[0, i < 3 ? 9 : 3]],
      open: [QUAY, ...LANES],
    })),
  );
  const bars = lane(P, 'beach bars', BARS, { off: 3, sides: [1], seed: 31, y, w: [7, 10], fill: 0.7, gap: 3, piece: 120, open: LANES });
  // ---- the stair to the first view: the slope is too steep for feet ----
  // over the land as it lies there, both edges, nowhere steeper than 45 degrees; the bump is what one walks on
  const RISE = Array.from({ length: 29 }, (_, i) => 13 + i).map((k) => [224 + (95 * k) / 47, 0, -169 - (105 * k) / 47]);
  // clear of it by 0.4 m, at the foot no more than a step. The heights come here every ten metres only, and a round shoulder lies above the
  // straight lines between them: by a quarter of what it rises over the middle of its neighbours ten metres off
  const over = (x, z) => y(x, z) + Math.max(0, y(x, z) - (y(x - 6.7, z + 7.4) + y(x + 6.7, z - 7.4)) / 2) / 4;
  RISE.forEach((q, i) => {
    q[1] = Math.max(...[-1.2, 0, 1.2].map((s) => over(q[0] + 0.7415 * s, q[2] + 0.671 * s))) + Math.min(0.4, 0.12 + i * 0.07);
  });
  for (let i = RISE.length - 1; i > 0; i--) RISE[i - 1][1] = Math.max(RISE[i - 1][1], RISE[i][1] - 3);
  const u = 0.671, v = -0.7415, at = (q, s, y = 0) => [q[0] - v * s, q[1] + y, q[2] + u * s]; // prettier-ignore
  const pairs = RISE.slice(1).map((b, i) => [RISE[i], b]);
  P.bump({ floors: pairs.flatMap(([a, b]) => [[at(a, 1.2), at(a, -1.2), at(b, -1.2)], [at(a, 1.2), at(b, -1.2), at(b, 1.2)]]) }); // prettier-ignore
  P.part('view stair', { near: 150, solid: false }, (g) => {
    if (P.flat) return;
    for (const [a, b] of pairs) {
      const n = g.fine ? Math.max(2, Math.round((b[1] - a[1]) / 0.19)) : 1, mix = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; // prettier-ignore
      g.ink('concrete', 0xb4ae9f, { age: 0.7 });
      for (let k = 0; k < n; k++) {
        const p = mix(k / n, 0), q = mix((k + 1) / n, 0), y0 = a[1] + ((b[1] - a[1]) * k) / n, y1 = a[1] + ((b[1] - a[1]) * (k + 1)) / n; // prettier-ignore
        if (n === 1) g.quad(at(p, 1.1, y0), at(q, 1.1, y1), at(q, -1.1, y1), at(p, -1.1, y0));
        else g.quad(at(p, -1.1, y0), at(p, 1.1, y0), at(p, 1.1, y1), at(p, -1.1, y1)).quad(at(p, 1.1, y1), at(q, 1.1, y1), at(q, -1.1, y1), at(p, -1.1, y1)); // prettier-ignore
      }
      for (const s of [-1.1, 1.1]) {
        const A = [at(a, s, -5), at(b, s, -5), at(b, s, 0.14), at(a, s, 0.14)];
        s > 0 ? g.quad(...A) : g.quad(A[1], A[0], A[3], A[2]);
      }
      if (!g.fine) continue;
      g.ink('metal', 0x9fb0b4, { age: 0.6 });
      for (const y of [0.55, 1]) g.tube([[...at(a, 1, y), 0.026], [...at(b, 1, y), 0.026]], 4); // prettier-ignore
      for (let t = 0; t < 1; t += 0.25) { const m = mix(t, a[1] + (b[1] - a[1]) * t); g.tube([[...at(m, 1, -0.1), 0.026], [...at(m, 1, 1.02), 0.026]], 4); } // prettier-ignore
    }
  });
  // the wood closes over it
  let dice = 77;
  const roll = () => (dice = (dice * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 210 && !P.flat; i++) {
    const t = 0.16 + 0.8 * roll(), s = (4.2 + 44 * roll() ** 1.5) * (i % 2 ? 1 : -1), r = roll(), h = roll(); // prettier-ignore
    const [x, , z] = at([224 + 95 * t, 0, -169 - 105 * t], s);
    if (Math.hypot(x - LOW.x, z - LOW.z) < 15) continue; // the view stays free
    if (Math.abs(s) < 9 || r < 0.3) P.tree(r < 0.12 ? 'banana' : r < 0.2 ? 'bamboo' : 'shrub', x, z, 1.6 + 2.6 * h, { lamp: 0 });
    else P.tree(r < 0.45 ? 'coconut' : r < 0.6 ? 'mango' : r < 0.8 ? 'fig' : 'angsana', x, z, 7 + 9 * h, { lamp: 0 });
  }
  // ---- the pier ----
  P.part('pier', { near: 300 }, (g) => {
    const o = { mat: 'concrete', down: () => -5, piles: 5, pile: 0.5, thick: 0.4, colour: 0xb4b0a4 }; // prettier-ignore
    walkway(g, PIER, { ...o, w: 6.5 });
    // from the quay down on to the deck, and masonry under it as far as the sand goes: the deck is too low there to walk beneath
    walkway(g, [[-327.6, P.flat ? DECK : P.ground(-327.6, 140) + 0.02, 140], PIER[0]], { ...o, w: 6.5, rail: 0, pile: 0 });
    const down = (Math.atan2(PIER[1][0] - PIER[0][0], PIER[1][2] - PIER[0][2]) * 180) / Math.PI;
    g.at(-327.6, 0, 140, (Math.atan2(PIER[0][0] + 327.6, 20) * 180) / Math.PI, 1, (g) => g.ink('concrete', 0xa09a8c, { age: 0.8 }).box(0, -1, 10.8, 6.3, DECK + 0.62, 21.6));
    g.at(PIER[0][0], 0, PIER[0][2], down, 1, (g) => g.ink('concrete', 0xa09a8c, { age: 0.8 }).box(0, -1.6, 16, 6.3, DECK + 1.4, 32));
    walkway(g, CROSS, { ...o, w: 8, rail: 0 });
    walkway(g, WEST, { ...o, w: 6, rail: 0 });
    walkway(g, EAST, { ...o, w: 6, rail: 0 });
    // roofs that keep off sun and rain
    const roof = ([a, b], from, to, w) => {
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]), t = (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI; // prettier-ignore
      g.at(a[0], DECK, a[2], t, 1, (g) => {
        const n = Math.round((to - from) / 5); // prettier-ignore
        g.ink('metal', 0xe8e8e2);
        for (let k = 0; k <= n; k++) g.both((g) => g.box(w / 2 - 0.5, 0, from + ((to - from) * k) / n, 0.14, 3.1, 0.14));
        g.ink('iron', 0x2f7f9a, { p: 1, age: 0.35 }).both((g) => g.quad([w / 2 + 0.4, 3, to + 0.8], [w / 2 + 0.4, 3, from - 0.8], [0, 4.3, from - 0.8], [0, 4.3, to + 0.8])); // prettier-ignore
        if (g.fine) g.both((g) => g.quad([0, 4.24, to + 0.8], [0, 4.24, from - 0.8], [w / 2 + 0.4, 2.94, from - 0.8], [w / 2 + 0.4, 2.94, to + 0.8])); // prettier-ignore
        if (g.fine) for (let z = from + 3; z < Math.min(l, to) - 2; z += 7) g.at(-w / 2 + 1.2, 0, z, 90, 1, (g) => bench(g, 2, 'concrete')); // prettier-ignore
      });
    };
    roof(PIER, 8, 62, 6);
    roof(WEST, 8, 40, 5.4);
    roof(EAST, 8, 42, 5.4);
    // the gate one walks through on arrival
    g.at(-331, DECK, 151, 198, 1, (g) => {
      g.ink('teak', 0x6a4a2c, { age: 0.4 }).both((g) => g.box(3.8, -1, 0, 0.4, 5, 0.4));
      g.ink('thatch').both((g) => g.quad([5, 4.1, 1.2], [5, 4.1, -1.2], [0, 5.3, -1.2], [0, 5.3, 1.2])).quad([5, 4.1, 1.2], [0, 5.3, 1.2], [-5, 4.1, 1.2], [0, 4.1, 1.2]);
      for (const s of [0, 180]) {
        g.push().turn(s).move(0, 3, 0.25);
        P.sign(g, ['ยินดีต้อนรับสู่เกาะพีพี', 'WELCOME TO PHI PHI ISLANDS'], 6.6, 1.05, { back: 0x4a3018, ink: 0xf6e2b0, night: true });
        g.pop();
      }
    });
  }); // prettier-ignore
  // ---- the two views ----
  const V = VIEW,
    top = yield* rocks(P, 'boulders', [[429, -617.5, 5, 3.4, 1.2], [438, -616, 5, 4, 1.6], [412.5, -634, 3.4, 5, 1.3], [411, -645, 4, 5, 1.6], [422, -619.5, 2.4, 1.9, 0.6]].map(([x, z, a, b, h], i) => ({ plan: Array.from({ length: 10 }, (_, k) => [x + a * (1 + 0.16 * Math.sin(i * 2 + k * 1.9)) * Math.cos(k * 0.628), z + b * (1 + 0.16 * Math.cos(i * 3 + k * 2.3)) * Math.sin(k * 0.628)]), h: V.y + h, foot: V.y - 6, seed: 110 + i, notch: 0, ledges: 0, drip: 0, rough: 0.22, hollow: 0.2, lean: 0, shoulder: 0.996, round: 0.9 })), { near: 200, close: 30, cells: [3, 1, 0.5] }); // prettier-ignore
  void top;
  // along the edge below it shrubs, too low to stand in the picture
  if (!P.flat)
    for (let i = 0; i < 34; i++) {
      const a = ((188 + i * 2.35 + 3 * Math.sin(i * 2.7)) * Math.PI) / 180, d = 35 + 4.5 * Math.abs(Math.sin(i * 1.9)), x = V.x + Math.sin(a) * d, z = V.z - Math.cos(a) * d; // prettier-ignore
      P.tree(i % 5 === 2 ? 'fern' : 'shrub', x, z, Math.min(1.5, 160.35 - P.ground(x, z)) * (0.7 + 0.3 * Math.abs(Math.sin(i * 4.1))), { lamp: 0 });
    }
  P.part('viewpoint', { near: 200 }, (g) => {
    g.at(V.x + 10, V.y, V.z - 6, 0, 1, (g) => {
      g.ink('slabs').box(0, -0.6, 0, 16, 0.68, 12);
      g.at(2, 0.1, -3.4, 0, 1, (g) => shack(P, g, 'bar', { w: 7.5, d: 4.6, sign: ['น้ำผลไม้ปั่น', 'COLD DRINKS'], seed: 77, roof: true }));
      for (const x of [-6, -3.4]) g.at(x, 0.1, 3.4, 180, 1, (g) => bench(g, 1.9, 'teak'));
    });
    g.at(V.x - 1, V.y, V.z + 1, 215, 1, (g) => {
      g.ink('teak', 0x5a3c22, { age: 0.4 }).both((g) => g.box(1.5, 0, 0, 0.14, 2.3, 0.14));
      g.push().move(0, 1.15, 0.1);
      P.sign(g, ['จุดชมวิวเกาะพีพี', 'PHI PHI VIEWPOINT', '186 m'], 3, 1.1, { back: 0x3a2a1a, ink: 0xf2dc9a });
      g.pop();
    });
    // the lower one: a terrace with a rail
    
    g.at(LOW.x, LOW.y, LOW.z, 0, 1, (g) => {
      g.ink('slabs').box(0, -1.2, 0, 13, 1.3, 11);
      walkway(g, [[-6.2, 0.12, -5.2], [-6.2, 0.12, 5.2], [6, 0.12, 5.2]], { w: 0.5, sides: [1], pile: 0, thick: 0.1, piles: 2 });
      g.at(3.3, 0.1, 2.6, 0, 1, (g) => shack(P, g, 'shop', { w: 6, d: 4, sign: ['ร้านชำบนเขา', 'HILLTOP SHOP'], seed: 78, roof: true }));
    });
  }); // prettier-ignore
  // ---- boats ----
  const along = (L, n, f) => Array.from({ length: n }, (_, i) => {
    let t = ((i + 0.5) / n) * L.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]) : 0), 0), k = 0;
    for (; k < L.length - 2 && t > Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]); k++) t -= Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]);
    const l = Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]), u = (L[k + 1][0] - L[k][0]) / l, v = (L[k + 1][1] - L[k][1]) / l;
    return f(L[k][0] + u * t, L[k][1] + v * t, u, v, i);
  }); // prettier-ignore
  const turn = (x, z) => (Math.atan2(x, z) * 180) / Math.PI;
  const tails = [
    // bows up the sand of Ton Sai, two and three deep
    ...along([[-312, 184], [-90, 250], [-26, 268], [26, 330]], 34, (x, z, u, v, i) => { const o = 12 + 9 * (i % 3) + 3 * Math.sin(i * 2.1); return [x - v * o, z + u * o, turn(v, -u) + 9 * Math.sin(i * 1.7)]; }),
    ...along([[-740, 280], [-690, 260], [-480, 178], [-420, 178]], 13, (x, z, u, v, i) => { const o = 13 + 8 * (i % 2); return [x - v * o, z + u * o, turn(v, -u) + 9 * Math.sin(i * 1.9)]; }),
    // and far apart in the shallow northern bay
    ...along([[-480, -10], [-292, -104], [-124, -262], [-40, -372]], 13, (x, z, u, v, i) => { const o = 22 + 16 * (i % 3); return [x + v * o, z - u * o, turn(-v, u) + 24 * Math.sin(i * 1.3)]; }),
  ]; // prettier-ignore
  fleet(P, 'longtails', 'longtail', tails, { near: 70 });
  fleet(
    P,
    'ferries',
    'ferry',
    [
      [-388.5, 266, 10, 0x2f7fb8],
      [-363.5, 262, 12, 0xd8452f],
      [-411, 268, 190, 0x1f9aa6],
    ],
    { near: 260, far: 3500 },
  );
  fleet(P, 'speedboats', 'speedboat', [[-338, 262, 12], [-335, 278, 12], [-326, 225, 60], [-316, 236, 40], [-300, 232, 20], [-430, 206, 340], [-440, 214, 345], [-452, 206, 0], [-268, -192, 200], [-200, -252, 210]], { near: 100 }); // prettier-ignore
  fleet(
    P,
    'tour boats',
    'tourboat',
    [
      [-250, 330, 40],
      [-520, 360, 300],
      [-150, 420, 80],
    ],
    { near: 200, far: 2600 },
  );
  P.copies('kayaks', { near: 60, far: 500, close: 0 }, kayak, along([[-280, -84], [-222, -132]], 18, (x, z, u, v, i) => [x, north(x, z) + 0.05, z, turn(v, -u) + 5 * Math.sin(i * 3), 1, [0xe8a020, 0xd8452f, 0x2f9a62][i % 3]])); // prettier-ignore
  P.copies('parasols', { near: 60, far: 700, solid: true }, parasol, along([[-470, 12], [-306, -66], [-215, -128], [-60, -300], [-18, -372]], 40, (x, z, u, v, i) => { const o = 3 * (i % 2); return [x + v * o, north(x + v * o, z - u * o) - 0.05, z - u * o, turn(v, -u) + 10 * Math.sin(i * 2), 1, [0xd84a3a, 0x2f8fa0, 0xf0c040, 0xf2eee2][(i * 7) % 4]]; })); // prettier-ignore
  // ---- green ----
  palms(
    P,
    [
      [-760, 6],
      [-622, 34],
      [-477, 26],
      [-320, -40],
    ],
    12,
    { y: north, seed: 41, h: [9, 15] },
  );
  palms(
    P,
    [
      [-214, -106],
      [-44, -292],
      [0, -362],
    ],
    14,
    { y: north, seed: 42, h: [9, 15] },
  );
  palms(
    P,
    [
      [-800, 330],
      [-768, 288],
      [-673, 231],
      [-470, 154],
      [-420, 153],
    ],
    12,
    { y: south, seed: 43, h: [8, 14] },
  );
  palms(
    P,
    [
      [-300, 166],
      [-130, 212],
      [-34, 243],
    ],
    16,
    { y: south, seed: 44, h: [8, 13] },
  );
  // ---- life ----
  P.crowd(-351, 211, 14, 2.8, { y: DECK });
  P.crowd(-330, 143, 14, 7, { y: P.flat ? 3.2 : undefined });
  P.crowd(-396, 276, 8, 3, { y: DECK });
  // to the left and right of the gap between the boulders: it stays free for whoever arrives
  P.crowd(437, -624, 4, 1.8, { y: V.y, turn: 215, who: 'tourist' });
  P.crowd(417.5, -643, 3, 1.5, { y: V.y, turn: 235, who: 'tourist' });
  P.crowd(310, -262, 5, 4, { y: LOW.y + 0.15, turn: 225 });
  for (const [x, z] of [
    [-420, 4],
    [-260, -92],
    [-160, -190],
    [-70, -296],
  ])
    P.crowd(x, z, 8, 9, { y: north(x, z), who: 'beach' });
  P.crowd(-190, 196, 6, 7, { y: 1.8, who: 'beach' });
  keepers(P, shops, { y, every: 2 });
  keepers(P, bars, { y });
  wares(P, [...shops, ...bars], { y });
  // where the night is loud: by the pier, and on the shallow bay before the bars
  fireshow(P, 'show', { at: [-225, 203], turn: 163, y: south });
  fireshow(P, 'dalum show', { at: [-218, -163], turn: 43, y: north, seed: 3 });
  P.walk(QUAY, { width: 3.4, perMetre: 0.12 });
  for (const L of LANES) P.walk(L, { width: 2.2, perMetre: 0.12 });
  P.walk(
    [
      [-470, 1.8, 14],
      [-306, 1.8, -62],
      [-215, 1.8, -124],
      [-60, 1.8, -296],
    ],
    { width: 8, perMetre: 0.05, who: 'beach' },
  );
  P.walk(PIER, { width: 4, perMetre: 0.16 });
  P.walk(RIDGE, { width: 1, perMetre: 0.02 });
  const posts = [[-337, 176], [-344, 196], [-351, 216], [-401, 246], [-396, 272], [-353, 250], [-348, 276]]; // prettier-ignore
  P.copies(
    'lamps',
    { near: 60, far: 400 },
    (g) => lampPost(g, 4.4, { style: 'arm', colour: 0xd8d8d2 }),
    posts.map(([x, z]) => [x, DECK, z, 0]),
  );
  for (const [x, z] of posts) P.lamp(x, DECK + 4.2, z, 0.55, 0xfff0d8);
  P.lamp(V.x + 12, V.y + 3, V.z - 8, 0.3);
  // the lanes under strings of bulbs, the beach bars too: here the night is the busy time
  bulbs(P, 'bulbs', [QUAY, ...LANES], { y, zig: 1.7, every: 7, h: 3.3 });
  bulbs(P, 'bar bulbs', BARS.length ? [BARS] : [], { y, zig: 1.2, every: 9, h: 3 });
  P.sound('water', -300, 0.5, 196, { r: 90 });
  P.sound('water', -200, 0.5, -150, { r: 90 });
  P.sound('market', -140, 5, 110, { r: 60 });
  P.sound('birds', 430, 185, -620, { r: 90 });
  P.point({ id: 'pier', name: 'Ton Sai pier', local: 'ท่าเรืออ่าวต้นไทร', x: -350, y: DECK, z: 212, r: 6, kind: 'boat', about: 'Everything arrives here: guests, ice, rice, roofing iron, and in the morning the ferries from Krabi and Phuket.' }); // prettier-ignore
  P.point({ id: 'dalum', name: 'Loh Dalum beach', local: 'หาดโล๊ะดาลัม', x: -210, y: 2, z: -122, r: 7, kind: 'beach', about: 'Knee-deep for a long way out, and at low tide hardly that. Quiet until dark.' }); // prettier-ignore
  P.point({ id: 'view', name: 'Phi Phi viewpoint', local: 'จุดชมวิวเกาะพีพี', x: 427, y: V.y, z: -632, r: 7, kind: 'view', about: 'One island like a butterfly, two bays back to back, and beyond them Phi Phi Leh. The stairs begin behind the village; take water.' }); // prettier-ignore
  P.point({ id: 'lane', name: 'Ton Sai village', local: 'หมู่บ้านต้นไทร', x: -104, y: 3.3, z: 90, r: 5, kind: 'shop', about: 'Handcarts instead of lorries. Who hears "beep beep" behind them steps aside.' }); // prettier-ignore
}
