// The emerald cave of Ko Muk: one rock with a tunnel and a shaft in it, over a trench that place.js digs into the land.
import { drop, karst, stone } from '../karst.js';
import { sand, foam, fleet, buoys } from '../andaman.js';
import { prints, litter } from '../andaman-sand.js';
import { dorm } from '../animals/cave.js';
import { place, BEACH, RAFT, SHAFT, TUNNEL } from './place.js';
export { place };
const CLIFF = [[-108, -8], [-92, -34], [-74, -54], [-56, -72], [-36, -94], [-8, -104], [32, -86], [66, -44], [76, 10], [58, 56], [10, 70], [-44, 56], [-92, 30]]; // prettier-ignore
// the survey's heights every 20 m, a little higher, and nowhere lower than a cliff
const HILL = { x: -120, z: -120, step: 20, w: 12, rows: [52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,52,54,52,52,52,52,52,52,52,52,52,54,68,82,52,52,52,52,52,52,52,52,62,77,92,106,52,52,52,52,52,52,56,70,86,101,117,130,52,52,52,52,58,78,91,104,118,132,146,158,52,52,52,60,79,101,114,127,140,153,165,176,52,52,61,70,90,113,127,140,152,163,174,183,52,59,69,77,98,123,136,148,159,169,179,186,58,68,76,84,105,131,143,155,165,174,183,187,68,74,81,88,109,135,145,156,165,173,180,184,76,80,85,91,111,137,146,155,164,172,177,180] }; // prettier-ignore
// Water has eaten into the walls of the tunnel: niches at both sides, domes in the roof, a slot along the line of the tide. They only take rock away,
// so the way for swimmers stays as wide as it was; none reaches further than dark.js does (6 m from the middle, 2 m over the roof)
function eaten() {
  const out = [], walls = [[], []]; // prettier-ignore
  let s = 4711;
  const dice = (a, b) => a + ((b - a) * (s = (Math.imul(s, 48271) >>> 0) % 2147483647)) / 2147483647;
  let side = 1;
  for (let i = 0; i + 1 < TUNNEL.length; i++) {
    const [a, y0, b, r0] = TUNNEL[i], [c, y1, d, r1] = TUNNEL[i + 1], l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; // prettier-ignore
    for (let t = dice(1, 3); t < l - 1; t += dice(3, 5.2)) {
      const k = t / l, r = r0 + (r1 - r0) * k, y = y0 + (y1 - y0) * k, X = a + u * t, Z = b + v * t, big = dice(1.1, 1.9), o = side * Math.min(r * 0.9, 5.7 - big), L = dice(0.6, 1.8), h = dice(0.3, 1.9); // prettier-ignore
      side = -side;
      // a niche leans back with the beds of the rock
      out.push({ pts: [[X - v * o - u * L, y + h, Z + u * o - v * L, big * 0.7], [X - v * o * 1.08, y + h + 0.3, Z + u * o * 1.08, big], [X - v * o + u * L, y + h + 0.7, Z + u * o + v * L, big * 0.6]], rough: 1.1 }); // prettier-ignore
      if (dice(0, 1) < 0.55) {
        const q = dice(-1.2, 1.2),
          w = dice(0.9, 1.5); // a dome, narrower towards its top
        out.push({ pts: [[X - v * q, y + r * 0.7, Z + u * q, w * 1.25], [X - v * q * 1.2, y + r + 1.4 - w * 0.6, Z + u * q * 1.2, w * 0.6]], rough: 0.8 }); // prettier-ignore
      }
      for (const e of [0, 1]) walls[e].push([X - v * (e ? r : -r) * 0.97, 0.25, Z + u * (e ? r : -r) * 0.97, dice(0.45, 0.85)]);
    }
  }
  return [...out, ...walls.map((pts) => ({ pts, rough: 0.5 }))];
}
export function* build(P) {
  stone(P);
  const [x, z] = SHAFT;
  const rock = yield* karst(P, 'rock', {
    plan: CLIFF, h: 100, seed: 71, relief: HILL, notch: 2.4, lean: 0.06, foot: -5.2,
    cuts: [{ pts: TUNNEL, rough: 1.1 }, ...eaten(), { pts: [[x, 1, z, 15.5], [x + 1, 14, z + 3, 17.5], [x, 40, z + 8, 21], [x - 1, 80, z + 16, 28], [x - 2, 150, z + 26, 38]], rough: 1.6 }],
    fine: [[-84, -65, 14], [-50, -18, 20], [-14, -12, 12]],
  }); // prettier-ignore
  // ---- in the tunnel: teeth of dripstone at the sides of the roof, the middle is free for whoever swims; a rope with floats shows the way ----
  const teeth = [[], [], []], along = [], rope = []; // prettier-ignore
  let s = 77;
  const dice = () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
  for (let i = 0; i + 1 < TUNNEL.length; i++) {
    const [a, , b, r] = TUNNEL[i], [c, , d] = TUNNEL[i + 1], l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; // prettier-ignore
    // (in the page only the worker's answer counts: nothing to search for there)
    for (let t = 0; t < l && !P.brief; t += P.small ? 1.9 : 0.95) {
      const o = (dice() < 0.5 ? -1 : 1) * (1.1 + (r - 1.4) * dice()), X = a + u * t - v * o, Z = b + v * t + u * o; // prettier-ignore
      let y = 0.6;
      while (y < 9 && rock.f(X, y, Z) < 0) y += 0.15;
      const h = 0.25 + (y - 1) * 0.55 * dice() ** 1.6;
      if (y > 1 && y < 9) teeth[(dice() * 3) | 0].push([X, y + 0.15, Z, dice() * 360, [0.35 + 0.5 * h, h, 0.35 + 0.5 * h]]);
    }
    rope.push([a + v * 1.9, b - u * 1.9]);
  }
  teeth.forEach((rows, k) => P.copies('teeth ' + k, { near: 30, close: 9, far: 90, solid: false }, drop(k), rows));
  buoys(P, 'rope', [[RAFT[0] + 2, RAFT[1] + 3], ...rope, [8, -1]], 3.2, 0xf0c020); // prettier-ignore
  dorm(P, rock, TUNNEL, [[11, 4, 3], [15, 9, 7], [12, 16, 9], [17, 25, 11], [13, 38, 13], [14, 70, 22]]); // prettier-ignore
  // ---- the shaft ----
  const beach = sand(P, 'sand', BEACH, { y: 1.36, soft: 9, colour: 0xf6ecd6, cell: 1.5 });
  foam(P, 'surf', beach, [-6, -14, 24, 30], { cell: 1, wide: 0.7, near: 90, sand: beach });
  prints(P, 'footprints', [[[13, 5], [19, 8], [25, 14]], [[14, 9], [22, 6], [27, -2]], [[13, 14], [20, 15]]], { y: beach }); // prettier-ignore
  litter(P, 'leaves', [[24, -6], [28, 6], [24, 17], [14, 20]], { y: beach, w: 5, n: 6, leaves: 0.85 }); // prettier-ignore
  for (const [kind, x, z, h, turn] of [
    ['jungle1', 27.5, 11, 13, 40], ['fig', 24, 18.5, 10, 200], ['coconut', 26, -2, 9, 300], ['coconut', 22.5, -6, 7, 250], ['jungle2', 16, 21.5, 11, 90], ['pandan', 28.5, 4.5, 3.2, 0],
    ['pandan', 21, 20, 2.8, 80], ['hibiscus', 27.6, 7.5, 2.4, 10], ['young', 24.5, -4.5, 2.6, 120], ['young', 28, 0.5, 2.2, 220], ['young', 19, 21.5, 2.4, 300], ['pandan', 11.5, 20.5, 2.3, 170],
  ]) P.tree(kind, x, z, h, { y: beach(x, z) - 0.1, turn, lamp: 0, roots: true }); // prettier-ignore
  // ---- before the mouth ----
  P.part('pontoon', { near: 140, solid: false }, (g) =>
    g.at(RAFT[0], 0, RAFT[1], 38, 1, (g) => {
      // cubes of plastic pinned together, blue and grey, with a rounded edge
      for (let i = -3; i < 3; i++) for (let j = -4; j < 4; j++) g.ink('plain', (i + j) % 3 ? 0x2f5f94 : 0x98a2a8, { age: 0.5 }).box(i * 0.8 + 0.4, -0.12, j * 0.8 + 0.4, 0.77, 0.57, 0.77).box(i * 0.8 + 0.4, 0.45, j * 0.8 + 0.4, 0.68, 0.05, 0.68); // prettier-ignore
      if (g.fine) g.ink('steel').both((g) => g.tube([[2.45, -1.2, 2.6, 0.02], [2.45, 0.9, 2.6, 0.02], [2.1, 1.25, 2.6, 0.02], [1.8, 0.9, 2.6, 0.02], [1.8, 0.5, 2.6, 0.02]], 6)); // prettier-ignore
    }),
  );
  const c = Math.cos((38 * Math.PI) / 180), n = Math.sin((38 * Math.PI) / 180), deck = [[-2.4, -3.2], [2.4, -3.2], [2.4, 3.2], [-2.4, 3.2]].map(([a, b]) => [RAFT[0] + a * c + b * n, 0.5, RAFT[1] - a * n + b * c]); // prettier-ignore
  P.bump({ floors: [[deck[0], deck[2], deck[1]], [deck[0], deck[3], deck[2]]], boxes: [[...RAFT, (38 * Math.PI) / 180, 2.35, 3.15, -1, 0.2]] }); // prettier-ignore
  fleet(P, 'longtails', 'longtail', [[-124, -82, 118, 0xd8452f], [-131, -96, 126, 0x2f7f9a], [-121, -104, 148, 0xe8a020], [-141, -84, 112, 0x3f8a52]]); // prettier-ignore
  fleet(P, 'speedboats', 'speedboat', [[-146, -112, 134]]);
  const by = { who: 'beach', hours: [9, 16.5] };
  P.crowd(-113, -92.6, 2, 0.7, { y: 0.5, turn: 128, ...by });
  P.crowd(18, 10, 4, 1.8, { y: beach(18, 10), ...by, snap: { share: 0.5 } });
  P.crowd(20.5, -1, 3, 1.4, { y: beach(20.5, -1), ...by, snap: { share: 0.4 } });
  P.sound('water', -84, 0.5, -65, { r: 50 });
  P.sound('birds', 14, 22, 6, { r: 60 });
  P.point({ id: 'mouth', name: 'The mouth of the cave', local: 'ปากถ้ำ', x: -88, y: 0.2, z: -69, r: 6, kind: 'view', about: 'At high tide the roof comes down almost to the water. Whoever goes in follows the rope: the tunnel bends, and for half a minute there is no light but the lamp.' }); // prettier-ignore
  P.point({ id: 'beach', name: 'The hidden beach', local: 'หาดในถ้ำ', x: 17, y: 1.4, z: 7, r: 6, kind: 'beach', about: 'Sand at the bottom of a shaft in the rock, with trees that reach for the sky. Around noon the sun comes down here and the water in the tunnel lights up green. It is told that pirates hid here what they had taken.' }); // prettier-ignore
  let dark = null;
  P.here(() => import('./dark.js').then((m) => (dark = m)).catch((e) => console.error('morakot', e)));
  P.tick((dt, eye) => dark?.look(P, eye, TUNNEL));
}
