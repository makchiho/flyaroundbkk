// The landing below Nawarat Bridge on the Ping. River, bridge and bank are the open map's; steps, stall and boats are made up. By day people sit on
// the steps, and boats of the old kind with a tail like a scorpion's lie at the quay. On the evenings of Yi Peng (js/th/lanna/yipeng.js) lanterns go
// up from here, and what is set on the water, by the player too, floats down the river between the lights of the sky.
import { bench, lampPost, lantern } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { tonight } from '../sukhothai-mahathat/candles.js';
import { bicycle } from '../sukhothai-mahathat/forms.js';
import { krathong, stand } from '../sa-si/index.js';
export { place } from './place.js';
const { sin, cos, min, max, floor, hypot, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const WATER = -5,
  HALF = 20, // the steps reach so far either way
  RISE = 0.46, // so high is a tier: one sits on it
  DEEP = 1.15,
  TOP = 5.5, // where the first tier begins
  TIERS = 9,
  QUAY = -RISE * (TIERS + 1),
  EDGE = 19.6; // of the quay
const STAIRS = [-12, 0, 12], WIDE = 3.4; // prettier-ignore
const RAFTS = [-12, 12], RAFT = { x0: EDGE + 0.1, x1: 27, w: 4.6, y: WATER + 0.35 }; // prettier-ignore
const BOARD = [3.2, 11.4, 0.04]; // the board that tells of Yi Peng
const STALL = { x: 1.2, z: 13.5 };
const onStair = (z, more = 0) => STAIRS.some((s) => Math.abs(z - s) < WIDE / 2 + more);
const tier = (i) => [TOP + DEEP * (i - 1), -RISE * i]; // its upper edge towards the bank, its height
const STONE = 0xb7ab95, BRICK = 0x9a6248; // prettier-ignore
// the brink of the other bank, [x, z] down the stream, and the rail of Nawarat Bridge on this side: [x, z, height of the footway]
const WALK = -3.3; // its height
// so far below the brink, towards the water, runs a path: at the foot of the bank that the road up there brings along (js/cut.js), a slope of 1 to 1.5
const LEDGE = -8.2;
const BRINK = [[108, 8], [103.5, 20], [101, 30], [97, 40], [90, 50], [83.5, 60], [77.5, 70], [73.5, 80]]; // prettier-ignore
const RAIL = [[12, -35.2, 2.2], [40, -25.4, 2.7], [70, -15.6, 2.3]]; // prettier-ignore
// and above the bridge, seen under its arch: stairs down that bank, each from its top to the water
const UP = [{ z: -44, top: 112, foot: 103 }, { z: -92, top: 111, foot: 102.6 }, { z: -150, top: 107, foot: 99.5 }, { z: -205, top: 98.5, foot: 89.5 }]; // prettier-ignore
const BOATS = [UP[0], UP[2]]; // a boat lies there, a lamp on a pole over its bow
const along = (line, u) => {
  const k = min(line.length - 2, floor(u * (line.length - 1))), t = u * (line.length - 1) - k; // prettier-ignore
  return line[k].map((a, i) => mix(a, line[k + 1][i], t));
};
// lanterns of paper on cords from post to post
const POSTS = [-19, -9.5, 0, 9.5, 19].map((z) => [3.9, z]);
const PAPER = [0xf2e6c8, 0xe8a03a, 0xd85a4a, 0xf2e6c8, 0x6a9a5a, 0xe8c04a, 0xc86a9a];
const hung = (z0, z1, k, n) => 3.5 - 0.62 * sin((PI * (k + 0.5)) / n);

export function build(P) {
  P.flood(0xffbe7c, 0.5, 7);
  // lamps, lanterns and the bridge stand in the river
  P.still(17, -125, 104, 105, WATER, [[21, -75], [30, -125], [101, -125], [103, -80], [103, -35], [98, 30], [66, 105], [-6, 105], [12, 48], [20, 20]]); // prettier-ignore
  // ---- the bank ----
  P.part('promenade', { near: 160, solid: false }, (g) => {
    P.paving(g, [[-6, -32], [4.7, -32], [4.7, 39], [-6, 39]], { mat: 'bricks', colour: 0x8c6a56, ink: { age: 0.5 }, lift: 0.035 }); // prettier-ignore
  });
  P.part('steps', { near: 260, close: 30 }, (g) => {
    const block = (x0, x1, y, h) => {
      g.ink('bricks', BRICK, { age: 0.45 }).box((x0 + x1) / 2, y - h, 0, x1 - x0, h - 0.06, 2 * HALF);
      g.ink('slabs', STONE, { age: 0.4 }).box((x0 + x1) / 2 + 0.02, y - 0.06, 0, x1 - x0 + 0.04, 0.06, 2 * HALF);
    };
    block(TOP - 0.9, TOP, 0.04, 1.2);
    for (let i = 1; i <= TIERS; i++) block(tier(i)[0], tier(i)[0] + DEEP, tier(i)[1], 1.2);
    block(tier(TIERS + 1)[0], EDGE, QUAY, 4);
    // three steps to a tier where one walks
    for (const z of STAIRS)
      for (let i = 1; i <= TIERS + 1; i++) {
        const [x, y] = tier(i);
        for (const k of [1, 2]) g.ink('slabs', 0xc6bba4, { age: 0.35 }).box(x + (0.37 * (3 - k)) / 2, y, z, 0.37 * (3 - k), (RISE * k) / 3, WIDE); // prettier-ignore
      }
    // the walls that hold the bank on either side
    for (const s of [-1, 1])
      g.at(0, 0, s * (HALF + 0.35), 0, 1, (g) => {
        const P = [[4.5, -3], [4.5, 0.62], [6.2, 0.62], [EDGE + 0.4, QUAY + 0.72], [EDGE + 0.4, -8.6], [12, -8.6]]; // prettier-ignore
        g.ink('bricks', BRICK, { age: 0.5 }).plate(P, 0, 0.7);
        g.ink('slabs', STONE, { age: 0.45 }).beam([4.4, 0.67, 0], [6.24, 0.67, 0], 0.86, 0.12).beam([6.2, 0.67, 0], [EDGE + 0.45, QUAY + 0.77, 0], 0.86, 0.12); // prettier-ignore
      });
  });
  // the parapet along the rest of the bank
  P.part('parapet', { near: 120 }, (g) => {
    for (const [a, b] of [[-32, -HALF - 0.7], [HALF + 0.7, 39]]) {
      g.ink('bricks', BRICK, { age: 0.45 }).box(4.9, 0, (a + b) / 2, 0.36, 0.62, b - a);
      g.ink('slabs', STONE, { age: 0.4 }).box(4.9, 0.62, (a + b) / 2, 0.5, 0.09, b - a);
    }
    for (const z of [-28, -22.5, 23, 30, 36]) g.at(1.2, 0.04, z, 90, 1, (g) => bench(g, 1.7));
  }); // prettier-ignore

  // ---- landing stages of bamboo, and an arch over the way to each ----
  // each a part of its own: only the nearer one is ever drawn fine
  for (const z of RAFTS)
    P.part('raft ' + z, { near: 150, close: 22 }, (g) => {
      const { x0, x1, w, y } = RAFT, l = x1 - x0; // prettier-ignore
      g.ink('teak', 0x8d7648, { age: 0.35 }).box((x0 + x1) / 2, y - 0.1, z, l, 0.07, w);
      // the canes it floats on, lengthwise, and the mat of split canes across
      g.ink('bamboo', 0x8f7d4c, { age: 0.55 });
      if (g.fine) for (let i = 0; i < 9; i++) g.tube([[x0, y - 0.19, z - w / 2 + 0.25 + i * 0.51, 0.09], [x1 + 0.25, y - 0.19, z - w / 2 + 0.25 + i * 0.51, 0.09]], 6); // prettier-ignore
      if (g.close)
        // on a phone knots on every second cane only: they cost forty rings each
        for (let x = x0 + 0.05, i = 0; x < x1; x += 0.115, i++) g.tube([[x, y - 0.035, z - w / 2 - 0.06, 0.035], [x, y - 0.035, z + w / 2 + 0.06, 0.035]], g.thrift ? 4 : 5, g.thrift && i % 2 ? { smooth: 0.5 } : {}); // prettier-ignore
      else g.box((x0 + x1) / 2, y - 0.04, z, l, 0.04, w + 0.1);
      // the gangway from the quay
      g.ink('teak', 0x8d7648, { age: 0.4 }).beam([EDGE - 0.4, QUAY + 0.05, z], [EDGE + 0.9, y + 0.05, z], 1.8, 0.05);
      g.solid(false).ink('bamboo', 0x93824f, { age: 0.5 });
      const arch = Array.from({ length: 9 }, (_, i) => [0, 2.1 + 0.75 * sin((i / 8) * PI), mix(-1.5, 1.5, i / 8), 0.026]);
      g.at(EDGE - 0.5, QUAY, z, 0, 1, (g) => {
        for (const d of [0, 0.22]) g.tube([[d, 0, -1.5, 0.03], ...arch.map(([, y, u, r]) => [d, y, u, r]), [d, 0, 1.5, 0.03]], 5); // prettier-ignore
        if (!g.fine) return;
        // leaves and flowers bound along it, small ones and many
        const n = g.close ? 110 : 34, big = g.close ? 1 : 1.7; // prettier-ignore
        for (let i = 0; i < n; i++) {
          const v = (i + 0.5) / n, a = i * 2.4, q = 0.05 + 0.03 * sin(i * 1.7), y = 2.1 + 0.75 * sin(v * PI), u = mix(-1.5, 1.5, v), bloom = i % 5 === 0; // prettier-ignore
          g.ink('leaf', bloom ? [0xe8a02c, 0xd8547a, 0xf0e2d0][(i / 5) % 3] : [0x3f6a2a, 0x557f35, 0x2f5524][i % 3]);
          g.at(0.11 + (0.1 + q) * cos(a) * 0.8, y + (0.05 + q) * sin(a), u, i * 47, big, (g) =>
            bloom ? g.ball(0, 0, 0, 0.032, 0.026, 0.032, 5) : g.tilt(30 + ((i * 31) % 60)).ball(0, 0, 0, 0.03, 0.008, 0.085, 4),
          );
        }
      });
      g.solid(true);
    });

  // a board by the stairs: which evening it is that everybody speaks of
  P.part('board', { near: 60 }, (g) => {
    g.at(BOARD[0] + 1.25, BOARD[2], BOARD[1], -90, 1, (g) => {
      g.ink('teak', 0x6e4a30, { age: 0.4 });
      for (const s of [-1, 1]) g.box(s * 0.56, 0, -0.04, 0.06, 1.24, 0.06);
      P.sign(g.move(0, 0.92, 0), ['ยี่เป็ง คืนเพ็ญเดือนสิบสอง', 'YI PENG  FULL MOON OF NOVEMBER'], 1.2, 0.5, {
        back: 0x2c2350,
        ink: 0xffdf9a,
      });
    });
  });

  // ---- light: posts with cords of paper lanterns between them ----
  P.copies('posts', { near: 90, far: 400 }, (g) => lampPost(g, 3.5, { style: 'lantern', colour: 0x2e2a26 }), POSTS.map(([x, z]) => [x, 0.04, z])); // prettier-ignore
  for (const [x, z] of POSTS) P.lamp(x, 3.5, z, 0.17, 0xffc98a);
  const strings = [];
  for (let k = 1; k < POSTS.length; k++) for (let i = 0; i < 7; i++) strings.push([3.9, hung(0, 0, i, 7) + 0.005, mix(POSTS[k - 1][1], POSTS[k][1], (i + 0.5) / 7), i * 40, 1, PAPER[(i + k * 3) % 7]]); // prettier-ignore
  P.copies('paper lanterns', { near: 60, close: 9, far: 300, solid: false }, (g) => lantern(g, 0.3, COPY), strings);
  P.part('cords', { near: 60, solid: false, cast: false }, (g) => {
    g.ink('plain', 0x2a2622);
    for (let k = 1; k < POSTS.length; k++) g.tube(Array.from({ length: 9 }, (_, i) => [3.9, 3.5 - 0.62 * sin((PI * i) / 8), mix(POSTS[k - 1][1], POSTS[k][1], i / 8), 0.008]), 3); // prettier-ignore
  });
  for (const z of RAFTS) P.lamp(EDGE - 0.4, QUAY + 2.4, z, 0.2, 0xffb86a);

  // ---- boats with a scorpion's tail, as they went up and down this river before there were roads ----
  P.copies('scorpion boats', { near: 130, close: 24, far: 500, rock: 90 }, scorpion, [[21.4, WATER, 0.4, 180, 1], [22.4, WATER, 25.5, 4, 0.92], [21.8, WATER, -24.5, 183, 0.95], ...BOATS.map((u) => [u.foot - 5, WATER, u.z + 9, 2, 0.95])]); // prettier-ignore

  afloat(P);
  stand(P, STALL);

  // ---- trees ----
  for (const [kind, x, z, h, wide] of [['rain', -8.5, -17, 15, 6], ['rain', -9, 6, 16, 7], ['flame', -8.5, 24, 9, 5], ['rain', -9.5, 35, 14, 6], ['trumpet', 0, -26, 7, 3], ['frangipani', -3.4, 17.8, 4.5, 2], ['frangipani', -3.4, -8, 4.5, 2], ['royal', -5.4, -31, 14, 2]]) P.tree(kind, x, z, h, { wide }); // prettier-ignore
  life(P);
}

// ---- what floats ----
// where the water's edge lies further down, seen from the quay: the river bends to the right there
const BEND = [[-40, 0], [32, 0], [47, -5], [62, -12], [77, -18], [92, -24], [200, -70]]; // prettier-ignore
const bend = (z) => {
  let i = 1;
  while (i < BEND.length - 1 && BEND[i][0] < z) i++;
  const [a, b] = [BEND[i - 1], BEND[i]];
  return mix(a[1], b[1], max(0, (z - a[0]) / (b[0] - a[0])));
};
const FEW = 14, MANY = 460, MINE = 9, START = -16, LONG = 190; // prettier-ignore
function afloat(P) {
  const r = dice(1511),
    way = Array.from({ length: MANY }, (_, i) => ({
      x: r() ** 1.5, // how far out it comes
      z: r() * 30, // where it was let go
      v: 0.2 + r() * 0.12,
      at: i < FEW ? (i + r()) / FEW : r(),
      a: r() * 360,
      s: r() * 6.28,
    }));
  // slowly out of the slack water by the quay, then down the river, in the course of a quarter of an hour
  const float = (i, t) => {
    const q = way[i],
      T = LONG / q.v,
      u = (t / T + q.at) % 1,
      s = u ** 1.5 * LONG, // many are still near the steps: the water there hardly moves
      z = START + q.z + s,
      out = 28.2 + q.x * (3 + 34 * (1 - Math.exp(-s / 55))) + 0.7 * sin(s * 0.09 + q.s),
      big = min(1, s / 0.8, (LONG - s) / 6);
    return [out + bend(z), WATER + 0.02 + 0.008 * sin((t % 1000) * 1.6 + q.s), z + 0.5 * sin(s * 0.13 + q.s * 2), (q.a + s * 9) % 360, max(1e-4, big)]; // prettier-ignore
  };
  const away = [24, -12, 0, 0, 1e-4];
  const row = way.map((_, i) => (i < FEW ? float(i, 0) : away));
  const boats = P.copies('krathong', { near: 24, far: 260, solid: false }, floating, [...row, ...Array.from({ length: MINE }, () => away)]); // prettier-ignore
  const HELD = [24, -14, 12]; // out of sight, under the ground
  const [cold, lit] = [false, true].map((lit) => P.moves('krathong in the hands' + (lit ? ', lit' : ''), { at: HELD, far: 300, cast: false }, (g) => krathong(g, lit), () => {})); // prettier-ignore
  let mine = null, asked = false, there = FEW, turn = 0; // prettier-ignore
  const near = new Set();
  P.tick((dt, eye, time, hour) => {
    if (mine) mine(dt, eye, time, hour);
    else if (!asked && hypot(eye.x - STALL.x, eye.z - STALL.z) < 120) {
      asked = true;
      const z = RAFTS[1], x = RAFT.x1 - 0.45; // prettier-ignore
      import('../sa-si/afloat.js')
        .then((m) => {
          mine = m.begin(P, {
            id: 'ping', cold: cold.o, lit: lit.o, away: HELD, afloat: [boats, MANY, MINE], stall: STALL, water: WATER, drift: [-10, 150], flow: 0.24,
            landing: { x, z, y: RAFT.y, to: [x + 5, z + 1.5] },
            wet: (x, z) => x > EDGE + 0.3 + bend(z) && !RAFTS.some((r) => Math.abs(z - r) < RAFT.w / 2 + 0.2 && x < RAFT.x1 + 0.1),
          }); // prettier-ignore
        })
        .catch((e) => console.warn('ping afloat', e));
    }
    const want = Math.round(mix(FEW, MANY, tonight()));
    for (let n = 0; n < 60 && there < want; n++) boats.set(there, float(there++, time));
    for (let n = 0; n < 60 && there > want; n++) (near.delete(--there), boats.set(there, away));
    if (hypot(eye.x - 30, eye.z - 30) > 260) return;
    // those close by in every picture; far off a few at a time are enough
    for (const i of near) {
      const q = float(i, time);
      boats.set(i, q);
      if (hypot(q[0] - eye.x, q[2] - eye.z) > 34) near.delete(i);
    }
    for (let n = 0; n < 16; n++) {
      turn = (turn + 1) % there;
      if (near.has(turn)) continue;
      const q = float(turn, time);
      boats.set(turn, q);
      if (hypot(q[0] - eye.x, q[2] - eye.z) < 30) near.add(turn);
    }
  });
}

// from afar a krathong is its flame, larger than it is: a point of light on a dark river, two or three metres from the next
const floating = (g) => (g.fine ? krathong(g) : g.solid(false).ink('lamp', 0xffa23c).ball(0, 0.17, 0, 0.085, 0.13, 0.085, 5).ink('leaf', 0x3a5a2a).ball(0, 0.03, 0, 0.13, 0.05, 0.13, 6).solid(true)); // prettier-ignore
/** a boat of teak, thirteen metres long, its stern drawn up high and forked: hang maeng pong, the scorpion's tail. The bow looks along +z */
function scorpion(g) {
  const L = 13, W = 1.5; // prettier-ignore
  const half = (t) => (W / 2) * max(0.05, sin(PI * min(1, 0.05 + t * 0.92)) ** 0.6),
    // the tail climbs in a curve, the bow only a little
    rise = (t) => 0.42 + 2.9 * max(0, (0.24 - t) / 0.24) ** 2.1 + 0.75 * max(0, (t - 0.72) / 0.28) ** 2,
    keel = (t) => -0.24 + 2.75 * max(0, (0.2 - t) / 0.2) ** 2.2 + 0.72 * max(0, (t - 0.78) / 0.22) ** 1.8,
    along = (t) => (t - 0.5) * L;
  const hull = (o) => (u, v) => {
    const a = (u - 0.5) * PI, k = cos(a) ** 0.7; // prettier-ignore
    return [sin(a) * half(v) * o, mix(rise(v), keel(v), k * o), along(v)];
  };
  g.ink('teak', 0x5e3d26, { age: 0.45 }).sheet(hull(1), 8, 22);
  g.ink('teak', 0x7a5434, { age: 0.4, q: 1 }).sheet((u, v) => hull(0.92)(1 - u, v), 6, 18, { ao: () => 0.65 });
  g.ink('teak', 0x6e4529, { age: 0.3 });
  for (const s of [-1, 1]) g.tube(Array.from({ length: 17 }, (_, i) => [s * half(i / 16), rise(i / 16), along(i / 16), 0.045]), 5); // prettier-ignore
  // the end of the tail: two boards that part like a pair of claws
  g.solid(false);
  for (const s of [-1, 1]) g.tube([[0.035 * s, rise(0.05) - 0.12, along(0.045), 0.06], [0.05 * s, rise(0.01) - 0.05, along(0.005), 0.065], [0.16 * s, rise(0) + 0.42, along(0) - 0.32, 0.055], [0.3 * s, rise(0) + 0.72, along(0) - 0.3, 0.02]], 5, { smooth: 3 }); // prettier-ignore
  g.solid(true).ink('teak', 0x8a6540, { age: 0.4 });
  for (const t of [0.24, 0.72, 0.82]) g.box(0, rise(t) - 0.1, along(t), half(t) * 1.9, 0.045, 0.32);
  g.box(0, 0.04, along(0.48), W * 0.82, 0.04, L * 0.42);
  // the roof of woven bamboo over the middle, on hoops
  const z0 = along(0.3), z1 = along(0.64), R = W * 0.5; // prettier-ignore
  const arch = (r, y) => (u, v) => { const a = (u - 0.5) * PI; return [sin(a) * r, y + cos(a) * r * 1.12, mix(z1, z0, v)]; }; // prettier-ignore
  g.ink('bamboo', 0xa58c52, { age: 0.5 }).sheet(arch(R, 0.72), 10, 4, { thick: 0.03 });
  if (g.fine) for (let i = 0; i < 5; i++) g.tube(Array.from({ length: 9 }, (_, k) => [...arch(R + 0.03, 0.72)(k / 8, i / 4), 0.02]), 4); // prettier-ignore
  for (const s of [-1, 1]) for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) g.ink('teak', 0x6e4529, { age: 0.3 }).beam([s * R * 0.97, 0.36, z], [s * R, 0.76, z], 0.05, 0.05); // prettier-ignore
  if (g.fine) {
    g.solid(false)
      .ink('teak', 0x8a6540, { age: 0.3 })
      .tube(
        [
          [0.3, rise(0.1) - 0.2, along(0.06), 0.025],
          [0.42, 0.62, along(0.56), 0.02],
        ],
        5,
      ); // the pole lies beside it
    g.ink('metal', 0x2a2a2a).box(0, 1.36, z1 - 0.05, 0.02, 0.2, 0.02).ink('lamp', 0xffb060).ball(0, 1.3, z1 - 0.05, 0.06, 0.08, 0.06, 6).solid(true); // prettier-ignore
  }
  return g;
}

// ---- the other bank ----
function across(P) {
  const r = dice(733), path = BRINK.map(([x, z]) => [x + LEDGE, WALK, z]); // prettier-ignore
  // a walk of brick with a wall towards the water, and a low one that holds the slope
  P.part('path over there', { near: 200, far: 700 }, (g) => {
    const side = (d, y) => BRINK.map(([x, z]) => [x + LEDGE + d, y, z]); // prettier-ignore
    const strip = (a, b) => { for (let i = 0; i + 1 < a.length; i++) g.quad(a[i], a[i + 1], b[i + 1], b[i]); }; // prettier-ignore
    g.ink('bricks', 0x9a7460, { age: 0.5 });
    strip(side(-1.6, WALK), side(1.7, WALK));
    strip(side(-1.6, -8.4), side(-1.6, WALK));
    g.ink('slabs', STONE, { age: 0.5 });
    strip(side(-1.95, WALK + 0.1), side(-1.5, WALK + 0.1));
    strip(side(-1.5, WALK + 0.1), side(-1.5, WALK));
    strip(side(-1.95, WALK - 0.12), side(-1.95, WALK + 0.1));
    g.ink('bricks', BRICK, { age: 0.6 });
    // a low wall against the earth of the slope
    strip(side(1.7, WALK), side(1.7, WALK + 0.42));
    g.ink('slabs', STONE, { age: 0.5 });
    strip(side(1.62, WALK + 0.42), side(1.62, WALK + 0.52));
    strip(side(1.62, WALK + 0.52), side(2.05, WALK + 0.52));
    strip(side(2.05, WALK + 0.52), side(2.05, WALK - 1.2));
  });
  // bushes in drifts down the slope, open grass between them
  for (let k = 0; k < 13; k++) {
    const u = (k + 0.2 + r() * 0.6) / 13, n = 2 + floor(r() * 4); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [x, z] = along(BRINK, min(1, max(0, u + (r() - 0.5) * 0.07)));
      P.tree('shrub', x - 0.6 - r() * 4.4, z, 0.9 + r() * 1.5, { wide: 0.9 + r() * 1.3 });
    }
  }
  for (const [kind, u, dx, h, wide] of [
    ['rain', 0.13, 0.4, 11, 5],
    ['trumpet', 0.27, 0.8, 7, 3],
    ['mango', 0.4, 0.2, 8, 3.5],
    ['flame', 0.55, 0.6, 8, 4.5],
    ['rain', 0.7, 0, 12, 5.5],
    ['trumpet', 0.86, 0.8, 6, 3],
  ]) {
    // prettier-ignore
    const [x, z] = along(BRINK, u);
    P.tree(kind, x + dx - 3, z, h, { wide });
  }
  const parked = [];
  for (const [u, n] of [[0.2, 3], [0.48, 4], [0.78, 2]]) for (let i = 0; i < n; i++) { const [x, z] = along(BRINK, u); parked.push([x + LEDGE + 1.15 - i * 0.35, WALK, z + i * 0.72, 64 + r() * 14, 1, [0x2a6a8a, 0xa8402e, 0x3a6a44, 0xd0a040][(i + n) % 4]]); } // prettier-ignore
  P.copies('bicycle', { near: 24, far: 130 }, (g) => bicycle(g, COPY), parked);
  P.walk(path, { width: 1.4, perMetre: 0.09 });
  for (const u of [0.22, 0.5, 0.8])
    P.crowd(...along(BRINK, u).map((v, i) => v + (i ? 2.6 : LEDGE - 0.5)), 2, 0.7, { y: WALK, turn: -90, hours: [15, 22] });
}

// ---- the other bank above the bridge: two stairs, a landing, a boat with a lamp in it, and the lamps of the road along the top ----
function above(P) {
  const LAND = WATER + 0.3;
  P.part('stairs over there', { near: 220, far: 700 }, (g) => {
    for (const { z, top, foot } of UP) {
      const n = 16;
      for (let i = 0; i < n; i++)
        g.ink('slabs', STONE, { age: 0.55 }).box(
          mix(top, foot, (i + 0.5) / n),
          -7,
          z,
          (top - foot) / n + 0.02,
          7 + mix(0, LAND, i / (n - 1)),
          3,
        );
      g.ink('bricks', BRICK, { age: 0.6 });
      for (const s of [-1, 1]) g.beam([top, 0.35, z + s * 1.7], [foot, LAND + 0.35, z + s * 1.7], 0.34, 0.7);
      // the landing, on piles
      g.ink('teak', 0x7d6642, { age: 0.5 }).box(foot - 1.4, LAND - 0.14, z, 3, 0.14, 7);
      for (const u of [-2.7, -0.2]) for (const v of [-3.2, 0, 3.2]) g.box(foot + u, -8.4, z + v, 0.16, 3.6 + 0.5, 0.16);
      // a lantern on a pole there, large enough for the eye on this side
      g.ink('bamboo', 0x8f7d4c).tube([[foot - 2.6, LAND, z + 3.1, 0.04], [foot - 2.6, LAND + 2.5, z + 3.1, 0.03]], 5); // prettier-ignore
      g.solid(false).ink('lamp', 0xffb060).ball(foot - 2.6, LAND + 2.4, z + 3.1, 0.2, 0.27, 0.2, 8).solid(true); // prettier-ignore
    }
    for (const { z, foot } of BOATS) {
      g.ink('bamboo', 0x8f7d4c).tube([[foot - 5, WATER + 0.3, z + 12.4, 0.035], [foot - 5, WATER + 2.5, z + 13, 0.025]], 5); // prettier-ignore
      g.solid(false)
        .ink('lamp', 0xffa850)
        .ball(foot - 5, WATER + 2.3, z + 13, 0.19, 0.25, 0.19, 8)
        .solid(true);
    }
  });
  for (const { z, foot } of UP) P.lamp(foot - 2.6, LAND + 2.4, z + 3.1, 0.3, 0xffb060);
  for (const { z, foot } of BOATS) P.lamp(foot - 5, WATER + 2.3, z + 13, 0.3, 0xffa850);
  const row = [[112.2, -30], [112.2, -56], [112.2, -74], [112, -110], [109.5, -130], [104.5, -172], [101, -190], [95.5, -228]].map(([x, z]) => [x, 0, z]); // prettier-ignore
  P.copies('lamps over there', { near: 60, far: 600 }, (g) => lampPost(g, 3.8, { style: 'lantern', colour: 0x2e2a26 }), row);
  for (const [x, , z] of row) P.lamp(x, 3.8, z, 0.32, 0xffc98a);
  const r = dice(419);
  // the top of the slope at any z
  const brow = [[110.5, 0], [112, -44], [111, -92], [110, -120], [105.5, -160], [98.5, -205], [92, -240]].map(([x, z]) => [z, x]); // prettier-ignore
  const top = (z) => {
    const i = max(1, brow.findIndex(([q]) => q <= z)), [a, b] = [brow[i - 1], brow[i]]; // prettier-ignore
    return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0]));
  };
  for (let i = 0; i < 34; i++) {
    const z = -28 - r() * 206;
    if (UP.every((q) => Math.abs(q.z - z) > 3.4))
      P.tree('shrub', top(z) - 1 - r() * 5, z, 1 + r() * 1.4, { wide: 1 + r() * 1.4 });
  }
  for (const [kind, z, h, wide] of [['rain', -65, 11, 5], ['trumpet', -36, 7, 3], ['mango', -102, 9, 4], ['rain', -136, 12, 6], ['flame', -181, 8, 4], ['trumpet', -216, 7, 3]]) P.tree(kind, top(z) - 1, z, h, { wide }); // prettier-ignore
  for (const { z, foot } of UP) P.crowd(foot - 1.3, z, 3, 1, { y: LAND, turn: -90, hours: [16, 22] });
}

function life(P) {
  above(P);
  const r = dice(1296);
  across(P);
  // on the map's own bridge, which no floor of this place shows (on: for tools/test/floors.mjs)
  for (const u of [0.2, 0.24, 0.61])
    P.crowd(...along(RAIL, u).slice(0, 2), 1, 0.1, { y: along(RAIL, u)[2], turn: -18, hours: [16, 22], on: 'bridge' });
  // sitting on the tiers, feet on the next, looking over the river: [x, y of the seat, z, turn]
  // They come as families and pairs, close together, with gaps between one group and the next; the smallest sit on a lap
  const seats = [],
    SMALL = 0.16,
    LAP = 0.3; // a child's seat lies lower over the feet than a grown-up's: so much is made good
  let group = 0;
  for (let i = 0; i < TIERS; i++) {
    // the best rows are those halfway down; nobody climbs over everybody to the very top or bottom without need
    const loose = 0.5 + 0.22 * Math.abs(i - 4);
    for (let z = -HALF + 0.6 + r() * 2; z < HALF - 0.6;) {
      const n = [1, 2, 2, 2, 3, 3, 4, 5][floor(r() * 8)], sit = []; // prettier-ignore
      for (let k = 0; k < n; k++) sit.push(z + k * (0.5 + 0.05 * r()));
      const last = sit[n - 1];
      const bar = STAIRS.find((s) => z < s + WIDE / 2 + 0.4 && last > s - WIDE / 2 - 0.4);
      if (bar !== undefined) {
        z = bar + WIDE / 2 + 0.45 + r() * 0.8;
        continue;
      }
      if (last > HALF - 0.6) break;
      group++;
      const mid = (z + last) / 2, y = -RISE * i, x = TOP + DEEP * i - 0.12; // prettier-ignore
      sit.forEach((q, k) => {
        // those who belong together turn a little to each other
        const turn = 90 + (q - mid) * 16 + (r() - 0.5) * 16,
          child = n > 2 && k > 0 && k < n - 1 && r() < 0.6;
        seats.push([x + (r() - 0.5) * 0.12, y + (child ? SMALL : 0), q, turn, child ? 'child' : undefined, group]);
        if (n > 1 && !child && (k === 0 || k === n - 1) && r() < 0.16) seats.push([x + 0.24, y + LAP, q, turn, 'child', group]);
      });
      z = last + 0.8 + r() * r() * 5 * loose;
    }
  }
  const daily = seats.filter((q) => q[5] % 9 === 3);
  P.seat(daily, { hours: [16, 22] });
  P.crowd(1.4, -3, 4, 2.4);
  P.crowd(0.5, 26, 3, 2);
  P.crowd(EDGE - 1.6, -6, 3, 1.2, { y: QUAY });
  P.walk([[-1, -31], [-0.4, 0], [-1, 38]], { width: 3, perMetre: 0.09 }); // prettier-ignore
  P.walk([[2.6, 0.04, 0], [TOP - 0.3, 0.04, 0], [TOP + DEEP * TIERS + 0.8, QUAY, 0], [EDGE - 1.4, QUAY, -9]], { width: 1.6, perMetre: 0.1 }); // prettier-ignore

  // ---- the evenings of Yi Peng ----
  const lamps = [], row = (x, y, every, more = 0) => { for (let z = -HALF + 0.4; z < HALF - 0.2; z += every) if (!onStair(z, more)) lamps.push([x, y, z]); }; // prettier-ignore
  for (const i of [0, 3, 6]) row(TOP + DEEP * (i + 1) - 0.16, -RISE * (i + 1), 0.9, 0.1);
  row(EDGE - 0.14, QUAY, 0.6, 0.6);
  for (const s of STAIRS) for (let i = 1; i <= TIERS; i++) for (const k of [-1, 1]) lamps.push([tier(i)[0] + 0.9, tier(i)[1], s + k * (WIDE / 2 - 0.1)]); // prettier-ignore
  for (const s of [-1, 1]) for (let k = 0; k < 24; k++) { const x = mix(6.4, EDGE, k / 23); lamps.push([x, mix(0.73, QUAY + 0.83, (x - 6.2) / (EDGE - 5.8)), s * (HALF + 0.35)]); } // prettier-ignore
  for (const [a, b] of [[-32, -HALF - 0.8], [HALF + 0.8, 39]]) for (let z = a + 0.3; z < b; z += 0.7) lamps.push([4.9, 0.71, z]); // prettier-ignore
  for (const z of RAFTS) for (const s of [-1, 1]) for (let x = RAFT.x0 + 0.5; x < RAFT.x1; x += 0.7) lamps.push([x, RAFT.y, z + s * (RAFT.w / 2 - 0.12)]); // prettier-ignore
  for (let k = 0; k < 64; k++) { const [x, z] = along(BRINK, k / 63); lamps.push([x + LEDGE - 1.72, WALK + 0.1, z]); } // prettier-ignore
  for (const { z, top, foot } of UP) for (let i = 0; i < 10; i++) for (const s of [-1, 1]) lamps.push([mix(top, foot, i / 9), mix(0, WATER + 0.3, i / 9) + 0.72, z + s * 1.7]); // prettier-ignore
  // people round a lantern before it goes: on the bank, on the quay, on the stages of bamboo
  const rings = [
    [2.4, -16, 0.04], [0.6, -5.5, 0.04], [2.6, 4.6, 0.04], [0.4, 19.6, 0.04], [1.4, 32, 0.04],
    [17.6, -17, QUAY], [17.7, -6, QUAY], [17.6, 5.6, QUAY], [17.7, 17.2, QUAY], [24.6, -12.6, RAFT.y], [23.2, 11.2, RAFT.y],
  ]; // prettier-ignore
  const crowd = []; // those round the lanterns: hold.js
  let asked = false, open = false; // prettier-ignore
  P.tick((dt, eye) => {
    if (!open && typeof document !== 'undefined' && hypot(eye.x, eye.z) < 120) {
      open = true;
      import('../lanna/evening.js').then((m) => m.offer(P, 'ping', [BOARD, [EDGE - 1.2, 0, QUAY]])).catch((e) => console.warn('evening', e)); // prettier-ignore
    }
    if (asked || tonight() < 0.25 || hypot(eye.x, eye.z) > 160) return;
    asked = true;
    import('./hold.js').then((m) => m.begin(P, rings)).catch((e) => console.warn('ping lanterns', e));
  });
  for (let i = 0; i < 26; i++) {
    const x = -5 + r() * 9, z = -30 + r() * 67; // prettier-ignore
    if (hypot(x - STALL.x, z - STALL.z) < 3 || rings.some((q) => q[2] > 0 && hypot(q[0] - x, q[1] - z) < 1.9)) continue;
    crowd.push([x, z, 3 + floor(r() * 3), 1.1 + r() * 0.7, 0.04]);
  }
  for (const z of [-15.6, -9, -3, 3.2, 8.6, 14.6]) crowd.push([16.9, z, 3, 0.7, QUAY]);
  // the other bank has its guests too: in twos and threes along the brink behind the lamps, and two rings with a lantern between them
  for (const u of [0.36, 0.68]) { const [x, z] = along(BRINK, u); rings.push([x + LEDGE - 0.2, z, WALK]); } // prettier-ignore
  for (let u = 0.04; u < 0.97; u += 0.035 + r() * 0.025) {
    const [x, z] = along(BRINK, u);
    if (!rings.some((q) => hypot(q[0] - x - LEDGE, q[1] - z) < 2.4))
      crowd.push([x + LEDGE - 0.75, z, 1 + floor(r() * 3), 0.6, WALK, -90]);
  }
  // and those who look on from the bridge, shoulder to shoulder in twos and threes
  for (let u = 0.02; u < 0.98; u += r() < 0.6 ? 0.011 : 0.035 + r() * 0.03) {
    const [x, z, y] = along(RAIL, u);
    crowd.push([x, z, 1, 0.08, y, -18]);
  }
  P.festival({ lamps, rings, crowd, seats: seats.filter((q) => q[5] % 9 !== 3) });

  P.sound('water', 24, WATER, 0, { r: 45 });
  P.sound('birds', -8, 9, 6, { r: 60 });
  P.point({ id: 'ping', name: 'The Ping', local: 'แม่น้ำปิง', x: 3, z: 6, r: 5, kind: 'view', about: { en: 'The river comes down from the mountains of Chiang Dao and joins three others to become the Chao Phraya. Until the railway came in the early 1920s whoever travelled from Bangkok to Chiang Mai was poled and pulled up here in a boat with a tail like a scorpion’s, for weeks or months.', th: 'แม่น้ำปิงไหลจากดอยเชียงดาวลงไปรวมกับอีกสามสายเป็นแม่น้ำเจ้าพระยา ก่อนรถไฟมาถึงเมื่อ พ.ศ. ๒๔๖๔ การเดินทางจากกรุงเทพฯ ขึ้นมาเชียงใหม่ต้องถ่อเรือหางแมงป่องทวนน้ำอยู่นานหลายสัปดาห์หรือหลายเดือน' } }); // prettier-ignore
  P.point({ id: 'ping-yi-peng', name: 'Yi Peng', local: 'ประเพณียี่เป็ง', x: EDGE - 1.6, z: 9, y: QUAY, r: 4, kind: 'view', about: { en: 'Yi Peng is the full moon of the second month in the old calendar of the north, the twelfth in that of the south. On this evening people light lamps, let lanterns of paper rise, and set a krathong on the water to thank the river and ask its pardon.', th: 'ยี่เป็งคือวันเพ็ญเดือนยี่ของล้านนา ตรงกับเดือนสิบสองของภาคกลาง ในคืนนี้ผู้คนจุดผางประทีป ปล่อยโคมลอย และลอยกระทงขอบคุณและขอขมาแม่น้ำ' } }); // prettier-ignore
}
