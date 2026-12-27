// The Three Whale Rock: three backs of sandstone over the forest, a fourth further south-west as a second lookout. From the open map: outlines, paths,
// the road. Guessed: heights, beds, colours (rock.js), the plants on the rock.
import { noise, hash, clamp, smooth } from '../../land/noise.js';
import { tussock, bush } from '../phu-kradueng/low.js';
import { COUNT, flank, gap, long, on, spine } from './rock.js';
export { place } from './place.js';
const { floor, hypot, max, min, ceil, abs, sqrt, sin, PI } = Math;
const BACK = 0x8d8578, // grey with lichen on top; the flanks buff and rusty where they are fresh, bed by bed
  BEDS = [[0, 1.6, BACK], [1.6, 4.2, 0xae9c7e], [4.2, 6.1, 0xa68c6a], [6.1, 10.5, 0xb4a388], [10.5, 13, 0x9a8466], [13, 19, 0xae9a7c], [19, 27, 0x8f8270], [27, 40, 0x857a68]]; // prettier-ignore
export function build(P) {
  for (let k = 0; k < COUNT; k++) {
    const l = long(k), n = ceil(l / 62); // prettier-ignore
    for (let i = 0; i < n; i++)
      P.part(`rock ${k + 1}.${i + 1}`, { near: 170, close: 34 }, function* (g) {
        const m = [0.34, 1, 1.9][g.level]; // points a metre, more or less
        const R = 9, all = sqrt((l + R) ** 2 - R * R), t = (s) => sqrt((l - s + R) ** 2 - R * R) / all, t0 = t((l * i) / n), t1 = t((l * (i + 1)) / n); // prettier-ignore
        // both sheets take their points at the same s, so that they meet without a gap
        const rows = max(6, floor((l / n) * m * 0.9)), s = (b) => l - sqrt(((t1 + (t0 - t1) * b) * all) ** 2 + R * R) + R; // prettier-ignore
        g.ink('rock', BACK, { q: 0, age: 0.2 });
        const lid = (a, b) => on(k, s(b), sin((0.5 - a) * PI));
        g.sheet(lid, max(8, floor(20 * m)), rows, { U: (a, b) => { const q = spine(k, s(b)), p = lid(a, b), c = 0.5 - a; return [((c < 0 ? -1 : 1) * (hypot(p[0] - q[0], p[2] - q[1]) + max(0, q[3] - p[1]))) * 0.42, s(b) * 0.42]; } }); // prettier-ignore
        yield;
        // the flanks, bed by bed down into the soil
        for (const e of [-1, 1]) {
          const T = (a) => (e < 0 ? -t0 + (t0 - t1) * a : t1 + (t0 - t1) * a);
          const deep = [];
          const depth = (a) => (deep[Math.round(a * 1e4)] ??= (() => { const [x, y, z] = flank(k, T(a), 0), [u, , w] = flank(k, T(a), 9); return y - min(P.ground(x, z), P.ground(u, w)) + 2.5; })()); // prettier-ignore
          const most = max(...Array.from({ length: 9 }, (_, j) => depth(j / 8))) + 2;
          for (const [q, [y0, y1, colour]] of BEDS.entries()) {
            if (y0 > most) break;
            g.ink('rock', colour, { q: 0, age: 0.14 + 0.16 * hash(q, k) });
            const wall = (a, b) => flank(k, T(a), min(max(0.05, depth(a)), y1 + (y0 - y1) * b));
            g.sheet((a, b) => wall(1 - a, b).slice(0, 3), rows, max(1, Math.round((y1 - y0) * m)), { U: (a, b) => [T(1 - a) * all * 0.42, (y1 + (y0 - y1) * b) * 0.42] }); // prettier-ignore
          }
          yield;
        }
      });
  }
  // ---- what grows on the rock: grass and low bushes in the hollows and joints ----
  const grass = [[], []], bushes = []; // prettier-ignore
  for (let i = 0; i < 5200; i++) {
    const k = floor(4 * hash(i, 1)), s = long(k) * hash(i, 2), c = 1.84 * (hash(i, 3) - 0.5), [x, y, z] = on(k, s, c); // prettier-ignore
    const green = noise(x / 6, z / 6, 45) + 0.35 * abs(c) + 0.5 * smooth(60, 0, s);
    if (green < 0.83 + 0.3 * hash(i, 4) || y < P.ground(x, z)) continue;
    const row = [x, y - 0.05, z, 360 * hash(i, 6), 0.35 + 0.7 * hash(i, 5) ** 1.5];
    if (i % 23 === 0) bushes.push(row);
    else grass[i % 2].push(row);
  }
  grass.forEach((rows, k) => P.copies('grass ' + (k + 1), { near: 10, close: 4, far: 140, solid: false, cast: false }, (g) => tussock(g, k), rows)); // prettier-ignore
  P.copies('bushes', { near: 30, close: 10, far: 220, solid: false }, bush, bushes);
  // ---- forest right up to the stone, for the map only knows it by the hectare ----
  for (let i = 0; i < 150; i++) {
    const k = floor(3 * hash(i, 11)), s = long(k) * hash(i, 12), side = hash(i, 13) < 0.5 ? -1 : 1, [x, , z] = on(k, s, side * (1 + (4 + 14 * hash(i, 14)) / spine(k, s)[2])); // prettier-ignore
    if (gap(x, z) < 3.4 || hypot(x + 160, z + 243) < 14) continue;
    const y = P.ground(x, z), [, top] = on(k, s, 0), room = top - y - 1; // prettier-ignore
    // between the heads no crown rises over the backs
    if (i % 3 === 2) P.tree(i % 2 ? 'young' : 'shrub', x, z, 1.6 + 2 * hash(i, 15));
    else
      P.tree(['yang', 'angsana', 'tamarind', 'rain'][i % 4], x, z, clamp(room * (0.7 + 0.35 * hash(i, 16)), 5, 16), {
        wide: 0.8,
      });
  }
  // ---- the board; the hut beside it comes from the map ----
  const by = P.ground(-168, -230);
  P.part('board', { near: 50, close: 12 }, (g) => {
    g.at(-168, by, -230, 210, 1, (g) => {
      g.ink('teak', 0x5a4030, { q: 1, age: 0.6 }).box(-1.2, -0.5, 0, 0.16, 2.2, 0.16).box(1.2, -0.5, 0, 0.16, 2.2, 0.16).box(0, 0.75, 0, 2.7, 0.85, 0.08); // prettier-ignore
      g.at(0, 0.82, 0.05, 0, 1, (g) => P.sign(g, ['หินสามวาฬ', 'THREE WHALE ROCK'], 2.5, 0.7, { back: 0x4a3424, ink: 0xf2e6cc }));
    });
  });
  // ---- the paths of the map ----
  for (const line of [[[-186, -253], [-173, -251], [-166, -232], [-164, -214], [-158, -203], [-142, -189], [-116, -167], [-92, -140]], [[-173, -251], [-153, -260], [-136, -277], [-134, -290]], [[-82, -116], [-70, -98], [-64, -75], [-47, -60]]]) // prettier-ignore
    P.part('path ' + line[0][0], { near: 60, cast: false }, (g) => P.path(g, line, 1.6, { mat: 'mud', colour: 0x8a7458, ink: { age: 0.6 } })); // prettier-ignore
  // ---- people: they come for the sunrise, and again before the evening ----
  const early = [5.3, 7.6], snap = { share: 0.45, hours: [5.7, 6.8] }; // prettier-ignore
  const sit = (k, s, c, turn) => { const [x, y, z] = on(k, s, c); return [x, y + 0.24, z, turn]; }; // prettier-ignore
  const heads = [[0, 200, -0.5], [0, 207, -0.62], [0, 217, -0.35], [0, 226, 0.1], [1, 84, -0.62], [1, 97, -0.55], [1, 104, -0.3], [1, 112, 0.05]].map(([k, s, c], i) => sit(k, min(s, long(k) - 9), c, 85 + 30 * (hash(i, 8) - 0.5))); // prettier-ignore
  P.seat(heads, { snap, hours: early });
  P.seat(
    heads.filter((_, i) => i % 3 === 0),
    { hours: [7.6, 18.2] },
  );
  for (const [k, s, c, n, r, hours] of [[0, 190, -0.1, 4, 2.2, early], [0, 214, 0.1, 5, 2.4, [5.3, 18.2]], [1, 62, 0, 3, 2, [7, 18.2]], [1, 92, -0.1, 5, 2.6, early], [1, 100, 0.2, 3, 2, [15.5, 18.3]], [3, 70, 0, 2, 1.6, [6, 18]]]) { const [x, y, z] = on(k, s, c); P.crowd(x, z, n, r, { y, turn: 90, snap, hours }); } // prettier-ignore
  const say = (id, name, local, k, s, r, en, th) => { const [x, y, z] = on(k, s, 0); P.point({ id, name, local, x, z, y, r, kind: 'view', about: { en, th } }); }; // prettier-ignore
  say('first', 'On the first back', 'บนหลังวาฬตัวแรก', 0, 205, 11, 'The rock is as round and smooth as a back under your feet. Keep well away from the edge: it bows down gently at first, and then there is nothing.', 'หินใต้เท้ากลมมนเหมือนหลังวาฬจริง ๆ อย่าเข้าใกล้ขอบ ตอนแรกลาดลงช้า ๆ แล้วก็ไม่มีอะไรรองรับอีกเลย'); // prettier-ignore
  say('second', 'The forest below', 'ผืนป่าเบื้องล่าง', 1, 98, 11, 'Before sunrise mist lies in the trees. Then the light comes over the plain and touches the rocks first.', 'ก่อนตะวันขึ้น หมอกยังนอนอยู่ในป่า แล้วแสงแรกก็ข้ามทุ่งมาแตะหินก่อนใคร'); // prettier-ignore
  P.sound('birds', -40, 8, -90, { r: 70 });
  P.sound('birds', 0, 0, 0, { r: 70 });
}
