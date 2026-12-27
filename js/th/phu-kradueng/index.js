// Pha Lom Sak on Phu Kradueng: the rim of sandstone, the jutting slab, the pine, the stalls behind. From the open map: the viewpoint, four huts,
// the path; from the open heights: the plateau and the slope under it. From general knowledge: the slab and the pine beside it. Guessed: their
// size, every block and bed of the rock (rim.js), how high the face is, the stalls.
import { shed, stall } from '../kit/houses.js';
import { bicycle } from '../sukhothai-mahathat/forms.js';
import { noise, hash, clamp, smooth, mix } from '../../land/noise.js';
import { BED, LENGTH, VIEW, back, line, nearest, out, spot } from './rim.js';
import { pine } from './pine.js';
import { PATH, bush, tussock } from './low.js';
export { place } from './place.js';
const { sin, cos, PI, max, min, floor, hypot, abs, atan2, ceil, round } = Math;
const IN = 31; // metres of bare rock from the edge inwards, where it dives into the soil
const STONE = 0xa09280,
  FACE = [0xa8957a, 0x9a8a74, 0xb09a78, 0x8c7c68, 0xa58a6a, 0xb5a488]; // the beds: grey, buff, rusty
// the slab: where it grows out of the rim, the way it points (towards the sunset of the cool months), half its width, how far it reaches out
const SLAB = { s: VIEW - 2, a: [-0.86, 0.51], half: 3.2, reach: 7.6, thick: 1.4 };
// where the tables stand in a hut l metres long: the kitchen is at its -z end
const TABLES = (l) => Array.from({ length: Math.floor((l - 4) / 2.9) }, (_, k) => l / 2 - 1.6 - k * 2.9);
/** a hut to eat in: roof on posts, floor of beaten earth, tables, the kitchen at one end with a wall of split bamboo behind it */
function hut(g, w, l, i) {
  g.ink('mud', 0x6e5a48, { age: 0.8 }).box(0, -1.2, 0, w - 0.5, 1.2, l - 0.4);
  shed(g, w, l, { h: 2.7, colour: [0x7a8a6a, 0x8a5a40, 0x6a7a86][i] });
  g.ink('bamboo', 0xa88a58, { age: 0.4 }).box(0, 0, -l / 2 + 0.25, w - 0.7, 1.9, 0.05).box(w / 2 - 0.35, 0, -l / 2 + 1.9, 0.05, 1.5, 3.2); // prettier-ignore
  g.ink('teak', 0x6c5034, { q: 1, age: 0.4 });
  // a second row where the hut is wide enough
  for (const z of TABLES(l))
    for (const x0 of w > 7 ? [0, 3.1] : [0]) {
      g.push().move(x0, 0, 0);
      g.box(-1.2, 0.72, z, 1, 0.06, 1.9).box(-2.0, 0.42, z, 0.32, 0.05, 1.9).box(-0.4, 0.42, z, 0.32, 0.05, 1.9);
      if (g.level) for (const e of [-0.75, 0.75]) g.box(-1.2, 0, z + e, 0.7, 0.72, 0.07).box(-2.0, 0, z + e, 0.26, 0.42, 0.06).box(-0.4, 0, z + e, 0.26, 0.42, 0.06); // prettier-ignore
      g.pop();
    }
  // the counter, two pots on the fire, a shelf with bottles and packets
  const z = -l / 2;
  g.box(-0.6, 0, z + 2.6, 2.8, 0.85, 0.5)
    .box(1.7, 0, z + 1.1, 1.7, 0.72, 0.7)
    .box(-0.9, 1.35, z + 0.42, 3.2, 0.04, 0.26);
  if (!g.fine) return;
  for (const x of [1.3, 2.1]) g.ink('steel', 0xb8bcc0, { age: 0.4 }).at(x, 0.72, z + 1.1, 0, 1, (g) => g.round([[0.2, 0], [0.25, 0.06], [0.25, 0.32], [0.27, 0.34], [0.2, 0.36]], 12)); // prettier-ignore
  for (let k = 0; k < 14; k++) g.ink('glaze', [0xa83a2a, 0x3a6a3a, 0xd8a030, 0x5a3a24, 0xe8e0d0][k % 5]).box(-2.35 + k * 0.22, 1.39, z + 0.42, 0.09, 0.16 + 0.12 * hash(k, i), 0.09); // prettier-ignore
  for (let k = 0; k < 5; k++) g.ink('china', 0xf0ece4).at(-1.6 + k * 0.5, 0.85, z + 2.6, 0, 1, (g) => g.round([[0.05, 0], [0.12, 0.07], [0.11, 0.07], [0.04, 0.02]], 12)); // prettier-ignore
  for (const zz of TABLES(l)) g.ink('glaze', 0xb03a2a).box(-1.2, 0.78, zz, 0.07, 0.16, 0.07).ink('china', 0xe8e4dc).at(-1.05, 0.78, zz + 0.3, 0, 1, (g) => g.round([[0.05, 0], [0.12, 0.07], [0.11, 0.07], [0.04, 0.02]], 12)); // prettier-ignore
  // the bulbs under the roof, on their wire
  for (const t of [-0.22, 0.27]) g.ink('lamp', 0xffd9a0).ball(-0.6, 2.36, l * t, 0.05, 0.07, 0.05, 8).ink('rope', 0x2a2420).box(-0.6, 2.42, l * t, 0.012, 0.7, 0.012); // prettier-ignore
}
export function build(P) {
  // the height of the edge: that of the soil 12 m behind it, evened out along the rim. Further in the rock lies on the soil so closely that
  // whoever should stand under it is on top with the next step
  const CREST = [], STEP = 8; // prettier-ignore
  const crest = (s) => {
    const f = clamp(s / STEP, 0, ceil(LENGTH / STEP)), i = floor(f); // prettier-ignore
    const v = (k) =>
      (CREST[k] ??= [-8, 0, 8].reduce((a, d) => a + P.ground(...spot(clamp(k * STEP + d, 0, LENGTH), 12)), 0) / 3 + 0.1);
    return mix(v(i), v(i + 1), f - i);
  };
  /** the top of the rock, w metres inside the edge */
  const top = (s, w) => {
    // inwards it dives into the soil: here sooner, there later, and from 12 m on hollows open where earth lies and grass grows
    const [x, z] = spot(s, w), g = P.ground(x, z), rag = noise(x / 11, z / 11, 41) + 0.5 * noise(x / 3.7, z / 3.7, 42) + 0.25 * noise(x / 1.5, z / 1.5, 43), end = clamp(19 + 11 * rag, 13.5, IN); // prettier-ignore
    const bare = smooth(end, end - 3.5, w), pit = smooth(11.5, 13.5, w) * smooth(-0.05, -0.3, noise(x / 4.1, z / 2.3, 44) * 0.75 + noise(x / 1.3, z / 1.1, 45) * 0.35); // prettier-ignore
    const own =
      crest(s) + 0.5 * (noise(x / 9, z / 9, 5) - 0.5) + 0.22 * (noise(x / 2.3, z / 2.3, 6) - 0.5) - 0.35 * smooth(1.6, 0, w) ** 2;
    const lies = g + 0.1 + 0.25 * (noise(x / 5, z / 5, 8) - 0.3), full = mix(max(own, lies), lies, smooth(11, 15, w)); // prettier-ignore
    return full * bare + (g - 0.4) * (1 - bare) - 0.34 * pit * bare;
  };
  const foot = (s) => {
    const [x, z] = spot(s, -7);
    return min(P.ground(x, z) - 5, crest(s) - 16);
  };
  const N = 14, W = LENGTH / N; // prettier-ignore
  for (let i = 0; i < N; i++)
    P.part('rim ' + (i + 1), { near: 150, close: 30, cast: true }, function* (g) {
      const s0 = i * W, s1 = s0 + W, half = g.level ? 1 : 0.8; // prettier-ignore
      g.ink('rock', STONE, { q: 0, age: 0.22 });
      const u = (t) => s1 + (s0 - s1) * t;
      // the floor, then the face
      const flat = (a, b) => spot(u(a), IN * (1 - b) ** 1.4);
      g.sheet((a, b) => { const [x, z] = flat(a, b); return [x, top(u(a), IN * (1 - b) ** 1.4), z]; }, 64 * half, 32, { U: (a, b) => flat(a, b).map((v) => v * 0.62) }); // prettier-ignore
      yield;
      // bed by bed: a shelf from the one above, then its own front
      const deep = [];
      const depth = (a) => { const k = round(a * 1e4), s = u(a), y0 = top(s, 0); return (deep[k] ??= [y0, y0 - foot(s)]); }; // prettier-ignore
      const most = max(...[0, 0.25, 0.5, 0.75, 1].map((a) => depth(a)[1])) + 4;
      for (let k = 0; BED[k] < most; k++) {
        const thick = BED[k + 1] - BED[k], rows = max(2, round(thick * 1.7)); // prettier-ignore
        g.ink('rock', FACE[floor(hash(k, 77) * FACE.length)], { q: 0, age: 0.35 + 0.3 * hash(k, 78) });
        g.sheet((a, b) => {
          const s = u(a), [y0, all] = depth(a), first = b === 0, y = min(all, BED[k] + thick * max(0, (b * 1.12 - 0.12) / 1)); // prettier-ignore
          const [x, z] = spot(s, first ? (k ? back(s, y, k - 1) : 0) : back(s, y, k) * (k ? 1 : b));
          return [x, y0 - y, z];
        }, 50 * half, rows + 1, { U: (a, b) => [u(a) * 0.8, (BED[k] + thick * b + (b || !k ? 0 : abs(back(u(a), BED[k], k - 1) - back(u(a), BED[k], k)))) * 0.8] }); // prettier-ignore
        if (k % 6 === 5) yield;
      }
    }); // prettier-ignore
  // ---- the slab ----
  const [ex, ez] = spot(SLAB.s, 0), [ax, az] = SLAB.a, y0 = top(SLAB.s, 3); // prettier-ignore
  const tip = (l, c) => [ex + ax * l - az * c, ez + az * l + ax * c];
  P.part('slab', { near: 200, close: 30 }, (g) => {
    g.ink('rock', 0xa89a84, { q: 0, age: 0.22 });
    // a loaf of rock, flat above: r 0..1 from its middle to its edge in the direction a; deep: 0 the top .. 1 the underside
    const loaf = (a, r, deep) => {
      const q = 5, c = cos(a), s = sin(a), k = 1 / (abs(c) ** q + abs(s) ** q) ** (1 / q); // prettier-ignore
      const chip = 1 + 0.16 * (noise(c * 2.1 + 5, s * 2.1 + 5, 3) - 0.5) + 0.07 * (noise(c * 9 + 9, s * 9 + 9, 8) - 0.5);
      const l = -4 + (SLAB.reach / 2 + 2) * (1 + c * k * r * chip), w = SLAB.half * s * k * r * chip * (1 - 0.13 * (l / SLAB.reach)); // prettier-ignore
      const [x, z] = tip(l, w);
      const Y = y0 - 0.12 + 0.42 * smooth(-4, 0.5, l) + 0.045 * l + 0.1 * (noise(x / 1.7, z / 1.7, 4) - 0.5) - 0.1 * r ** 6;
      return [x, Y - deep * (SLAB.thick - 0.07 * l) - (deep === 1 ? 0.9 * (1 - r) : 0) - (deep > 0 && deep < 1 ? 0.12 * noise(c * 8 + 8, s * 8 + deep * 5, 2) : 0), z];
    }; // prettier-ignore
    // the top as a grid, without a point where all triangles meet: the feet would fall through there
    const lid = (u, v) => { const a = 2 * u - 1, b = 1 - 2 * v; return loaf(a || b ? atan2(b, a) : 0, max(abs(a), abs(b)), 0); }; // prettier-ignore
    g.sheet(lid, 26, 20, { U: (u, v) => { const [x, , z] = lid(u, v); return [x * 0.55, z * 0.55]; } }); // prettier-ignore
    const rest = (u, v) => loaf(u * 2 * PI, v > 0.4 ? (1 - v) / 0.6 : 1, min(1, v / 0.4));
    g.sheet(rest, 48, 16, { U: (u, v) => { const [x, y, z] = rest(u, v); return [x * 0.55, (z + y) * 0.55]; } }); // prettier-ignore
  });
  // ---- the pine ----
  const ps = SLAB.s + 9, [px, pz] = spot(ps, 2.1), [, , ox, oz] = line(ps); // prettier-ignore
  P.part('pine', { near: 130, close: 22 }, function* (g) {
    g.push().move(px, top(ps, 2.1), pz, (-atan2(oz * 0.7 + az * 0.5, ox * 0.7 + ax * 0.5) * 180) / PI);
    yield* pine(g);
    g.pop();
  });
  // dry needles under the pine and blown together against the rock
  P.part('needles', { near: 45, close: 12, cast: false }, (g) => {
    if (!g.level) return;
    for (let i = 0; i < (g.fine ? 2600 : 900); i++) {
      const s = ps - 14 + 28 * hash(i, 61), w = 0.8 + 15 * hash(i, 62) ** 1.3, [x, z] = spot(s, w), a = hash(i, 63) * 2 * PI; // prettier-ignore
      if (noise(x / 1.4, z / 1.4, 53) < 0.05 + 0.02 * hypot(x - px, z - pz)) continue;
      const y = max(top(s, w), P.ground(x, z)) + 0.035, l = 0.09 + 0.05 * hash(i, 64), t = g.fine ? 0.004 : 0.009; // prettier-ignore
      g.ink('bark', [0x9a6438, 0x84502c, 0xb07c48][i % 3], { q: 1 }).tri([x - t * sin(a), y, z + t * cos(a)], [x + t * sin(a), y, z - t * cos(a)], [x + l * cos(a), y + 0.01, z + l * sin(a)]).tri([x + t * sin(a), y, z - t * cos(a)], [x - t * sin(a), y, z + t * cos(a)], [x + l * cos(a), y + 0.01, z + l * sin(a)]); // prettier-ignore
    }
  });
  // ---- behind: the huts of the open map, where one eats before the way back in the dark ----
  const huts = [[89, -84, -34], [121, -71, -42], [157, -84, 12]]; // prettier-ignore
  const size = (i) => (i === 2 ? [6, 11] : [7.5, 15]), stands = [[78, -72, -40, 'food'], [104, -62, -50, 'fruit'], [109, -57, -50, 'cloth']]; // prettier-ignore
  // the place of x, z metres from the middle of hut i
  const inHut = (i, x, z) => { const [X, Z, turn] = huts[i], a = (turn * PI) / 180; return [X + x * cos(a) + z * sin(a), Z - x * sin(a) + z * cos(a)]; }; // prettier-ignore
  const level = huts.map(([x, z], i) => { let y = -99; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = max(y, P.ground(...inHut(i, (a * size(i)[0]) / 2, (b * size(i)[1]) / 2)) - 0.35); return max(y, P.ground(x, z) + 0.1); }); // prettier-ignore
  huts.forEach(([x, z, turn], i) =>
    P.part('hut ' + (i + 1), { near: 160, close: 16 }, (g) => g.at(x, level[i], z, turn, 1, (g) => hut(g, ...size(i), i))),
  );
  P.part('stalls', { near: 90, close: 12 }, (g) => {
    stands.forEach(([x, z, turn, goods], i) => g.at(x, P.ground(x, z), z, turn, 1, (g) => stall(g, 2.4, { goods, seed: i + 3 }))); // prettier-ignore
  });
  P.copies('bicycles', { near: 26, far: 110 }, (g) => bicycle(g, 0x2a5a8a), Array.from({ length: 9 }, (_, i) => { const x = 60 + i * 1.1, z = -54 + i * 0.8; return [x, P.ground(x, z), z, 54 + 7 * hash(i, 3), 1]; })); // prettier-ignore
  // the board
  const bs = nearest(26, 8), [bx, bz] = spot(bs, 7), by = top(bs, 7); // prettier-ignore
  P.part('board', { near: 90, close: 14 }, (g) =>
    g.at(bx, by, bz, 28, 1, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.6 }).both((g) => g.box(1.2, -0.5, 0, 0.16, 2.1, 0.16));
      g.box(0, 0.75, 0, 2.7, 0.8, 0.08);
      g.at(0, 0.8, 0.05, 0, 1, (g) => P.sign(g, ['ผาหล่มสัก', 'PHA LOM SAK'], 2.5, 0.7, { back: 0x4a3424, ink: 0xf2e6cc }));
    }),
  );
  // ---- pines and bushes along the rim ----
  for (let s = 20, i = 0; s < LENGTH - 10; s += 7 + 9 * hash(i, 21), i++) {
    const w = 17 + 24 * hash(i, 22), [x, z] = spot(s, w); // prettier-ignore
    if (hypot(x + 4, z + 8) < 34 || huts.some((h) => hypot(x - h[0], z - h[1]) < 13) || hypot(x - 66, z + 50) < 12) continue;
    if (hash(i, 23) < 0.62) P.tree('pine', x, z, 13 + 9 * hash(i, 24), { lamp: 0, wide: 2 });
    else P.tree('young', x, z, 1.8 + 1.8 * hash(i, 25), { lamp: 0, wide: 1 });
  }
  // dry grass in tussocks, thickest at the ends of the rock, and low bushes between them; not on the path along the rim
  const tussocks = [[], []], bushes = []; // prettier-ignore
  for (let i = 0; i < 4600; i++) {
    const s = VIEW - 170 + 350 * hash(i, 41), w = 11 + 34 * hash(i, 42), [x, z] = spot(s, w); // prettier-ignore
    if (abs(w - PATH(s)) < 1.5 || hypot(x - 16, z + 5) < 2.6 || huts.some((h) => hypot(x - h[0], z - h[1]) < 10) || noise(x / 9, z / 9, 45) < -0.45 + 0.6 * hash(i, 44)) continue; // prettier-ignore
    const row = [x, P.ground(x, z) - 0.03, z, 360 * hash(i, 46), 0.4 + 0.85 * hash(i, 43) ** 1.5];
    if (i % 47 === 0) bushes.push(row);
    else tussocks[i % 2].push(row);
  }
  tussocks.forEach((rows, k) => P.copies('tussocks ' + (k + 1), { near: 10, close: 4, far: 120, solid: false, cast: false }, (g) => tussock(g, k), rows)); // prettier-ignore
  P.copies('bushes', { near: 30, close: 10, far: 180, solid: false }, bush, bushes);
  // ---- who waits for the sun ----
  const west = (atan2(-0.9, 0.42) * 180) / PI, sits = []; // prettier-ignore
  for (let i = 0; i < 15; i++) {
    const s = VIEW + (i < 8 ? 16 + i * 2.6 + hash(i, 31) : -13 - (i - 8) * 3 - hash(i, 31)), w = 2.4 + 2.5 * hash(i, 32), [x, z] = spot(s, w); // prettier-ignore
    if (hypot(x - px, z - pz) > 2.5) sits.push([x, top(s, w) + 0.24, z, west + 40 * (hash(i, 33) - 0.5)]);
  }
  // a handful by day; before sunset they all come, and by seven everybody is on the way back to the camp
  const snap = { share: 0.4, hours: [17.2, 18.5] };
  P.seat(
    sits.filter((_, i) => i % 4 === 0),
    { snap, hours: [7, 18.9] },
  );
  P.seat(
    sits.filter((_, i) => i % 4),
    { snap, hours: [15.8, 18.8] },
  );
  for (const [s, w, n, r] of [[VIEW + 5, 8, 4, 2.4], [VIEW - 9, 9, 3, 2], [VIEW + 26, 9, 3, 2], [VIEW + 70, 7, 2, 1.4]]) { const [x, z] = spot(s, w); P.crowd(x, z, n, r, { y: top(s, w), turn: west, snap, hours: s < VIEW ? [8, 18.9] : [15.5, 19] }); } // prettier-ignore
  // two bulbs in each hut, one over every stall; steam from the pots, and at dusk the benches fill
  const guests = [], late = [], steam = [], ROWS = [[-2.0, 90], [-0.4, -90], [1.1, 90], [2.7, -90]]; // prettier-ignore
  huts.forEach((h, i) => {
    const l = size(i)[1];
    for (const t of [-0.22, 0.27]) { const [x, z] = inHut(i, -0.6, l * t); P.lamp(x, level[i] + 2.35, z, 0.75, 0xffc88a); } // prettier-ignore
    const [sx, sz] = inHut(i, 1.7, -l / 2 + 1.1);
    steam.push([sx, level[i] + 1.25, sz, 0.5, 'steam']);
    for (const [k, z] of TABLES(l).entries())
      for (const [m, [x, t]] of ROWS.slice(0, size(i)[0] > 7 ? 4 : 2).entries())
        for (const n of [0, 1]) {
          if (hash(i * 40 + k * 8 + m * 2 + n, 61) < 0.45) continue;
          const [X, Z] = inHut(i, x, z + n - 0.5);
          ((k + m + n) % 3 ? late : guests).push([X, level[i] + 0.47, Z, h[2] + t]);
        }
  });
  P.smoke(steam);
  P.seat(guests, { hours: [9, 20.5] });
  P.seat(late, { hours: [18.2, 20.5] });
  for (const [x, z] of stands) P.lamp(x, P.ground(x, z) + 1.95, z, 0.8, 0xfff0d0);
  const say = (id, name, local, x, z, y, r, en, th) => P.point({ id, name, local, x, z, y, r, kind: 'view', about: { en, th } });
  say('slab', 'Pha Lom Sak', 'ผาหล่มสัก', ...tip(1, 0), y0, 9, 'Everybody who has walked up wants to sit here once when the sun goes down. Mind the edge: below the slab there is nothing but air.', 'ใครเดินขึ้นมาถึงก็อยากมานั่งตรงนี้สักครั้งตอนตะวันลับฟ้า ระวังขอบผา ใต้แผ่นหินมีแต่อากาศ'); // prettier-ignore
  say('huts', 'Before the way back', 'ก่อนเดินกลับ', 104, -66, P.ground(104, -66), 14, 'The way back to the camp is long and dark. Eat something hot, and take a lamp.', 'ทางกลับที่พักทั้งไกลและมืด กินอะไรร้อน ๆ ก่อน แล้วอย่าลืมไฟฉาย'); // prettier-ignore
  P.sound('wild', 0, 0, 0, { r: 1500 });
  P.sound('birds', -30, 4, -40, { r: 70 });
  P.sound('birds', 90, 4, -110, { r: 70 });
}
