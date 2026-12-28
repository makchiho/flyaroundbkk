// The ground floor behind the main doors: the entrance hall under the great arch and what goes on under the tracks, as far as the moving stairs.
import { M } from './mat.js';
import { letters } from './wings.js';
import { LOW, PLATFORMS, RUN, FLIGHTS, WEST } from './plan.js';
import { floor, ceiling, wall, block, pierced } from './shape.js';
const S0 = -113,
  S1 = 43,
  T0 = -46, // the back wall
  T1 = 47, // from here on it is open up to the arch
  UP = 7.9, // the ceiling
  LAMP = 0xfff3dc,
  STEEL = 0xb9bdbf,
  BLUE = 0x1c3f77;
// pillars under those of the platforms: [s, t, foot, height]
export const PILLARS = [];
for (let s = -108.4; s < S1; s += 27.1)
  for (const [p, q] of PLATFORMS) if ((p + q) / 2 > T0 + 1) PILLARS.push([s, (p + q) / 2, 0, UP]);
export const BENCHES = []; // [s, t] of their middles
for (const s of [4, 13, 22]) for (const t of [58, 66, 74, 82]) BENCHES.push([s, t]);
export const DESKS = [-96, -88, -80, -72]; // where tickets are sold, along t = DESK
export const DESK = 24;
const sign = (b, k, s, y, t, high, wide, turn = 1) => {
  b.ink(BLUE, M.paint).panel(0, 0);
  block(b, s - wide / 2, s + wide / 2, t - 0.08, t + 0.08, y, y + high * 1.5, { bottom: true });
  letters(b, k, s, y + high * 0.25, t + turn * 0.1, high, turn, 0xf6f6f2, 0xffffff);
};
export function* near(b) {
  b.shade(0.5).ink(0xcdc8be, M.paving, 0xc2bcb1).panel(1.2, 1.2);
  floor(b, S0, S1, T0, 97.8, 0.05);
  // the yellow way for those who feel it with a stick, from the doors to the stairs
  b.ink(0xc9a227, M.paint).panel(0.3, 0.3);
  const t = FLIGHTS[0][0] + 1.1;
  floor(b, -31.15, -30.85, t, 97.8, 0.06);
  for (const [p, q] of FLIGHTS) floor(b, -30.85, RUN.foot - 0.5, (p + q) / 2 - 0.15, (p + q) / 2 + 0.15, 0.06);
  // ceiling under the tracks, with an opening for either pair of stairs
  const open = [-17, RUN.top];
  b.shade(0.42).ink(0xe4e2dc, M.paint).panel(3.4, 3.4);
  pierced(b, S0, S1, T0, T1, UP, false, open);
  for (const [p, q] of FLIGHTS) {
    b.panel(0, 0);
    for (const t of [p, q]) wall(b, [open[0], t], [open[1], t], UP, LOW);
    for (const s of open) wall(b, [s, p], [s, q], UP, LOW);
  }
  b.ink(LAMP, M.lamp).panel(2.4, 2.6);
  for (let t = T0 + 5; t < T1 - 2; t += 10.6)
    for (let s = S0 + 4; s < S1 - 8; s += 13.55)
      if (!FLIGHTS.some(([p, q]) => t > p - 0.3 && t < q + 0.3 && s < open[1] && s + 7 > open[0]))
        block(b, s, s + 7, t - 0.11, t + 0.11, UP - 0.08, UP - 0.01, { bottom: true, lid: false });
  yield;
  // walls: lit shops and offices behind glass, which has no sky to mirror
  b.shade(0.1).ink(0xc9c0b0, M.room, 0xfff0d2).panel(6.4, 7.4);
  const [w0, w1] = [WEST.s - WEST.half, WEST.s + WEST.half];
  wall(b, [S1, T0], [w1, T0], 0.05, UP);
  wall(b, [w0, T0], [S0, T0], 0.05, UP);
  // the way from the western doors: shops on either side
  wall(b, [w0, T0], [w0, WEST.t], 0.05, WEST.up);
  wall(b, [w1, WEST.t], [w1, T0], 0.05, WEST.up);
  b.ink(0xe4e2dc, M.paint).panel(3.4, 3.4);
  wall(b, [w1, T0], [w0, T0], WEST.up, UP);
  wall(b, [w0, WEST.t + 0.1], [w1, WEST.t + 0.1], 3.5, WEST.up);
  ceiling(b, w0, w1, WEST.t, T0, WEST.up);
  b.ink(LAMP, M.lamp).panel(2.4, 2.6);
  for (let t = WEST.t + 3; t < T0 - 5; t += 8.4)
    for (const d of [-2.6, 2.6])
      block(b, WEST.s + d - 0.11, WEST.s + d + 0.11, t, t + 5, WEST.up - 0.08, WEST.up - 0.01, { bottom: true, lid: false });
  b.shade(0.5).ink(0xcdc8be, M.paving, 0xc2bcb1).panel(1.2, 1.2);
  floor(b, w0, w1, WEST.t - 0.8, T0, 0.05);
  b.ink(0xc9a227, M.paint).panel(0.3, 0.3);
  const f = (FLIGHTS[0][0] + FLIGHTS[0][1]) / 2;
  floor(b, WEST.s - 0.15, WEST.s + 0.15, WEST.t, f + 0.15, 0.06);
  floor(b, WEST.s + 0.15, -30.85, f - 0.15, f + 0.15, 0.06);
  b.shade(0.1).ink(0xc9c0b0, M.room, 0xfff0d2).panel(6.4, 7.4);
  wall(b, [S0, T0], [S0, T1], 0.05, UP);
  wall(b, [S1, T1], [S1, T0], 0.05, UP);
  b.shade(0.5);
  // tickets: a counter with panes, a wall behind and the word above
  const [a, c] = [DESKS[0] - 4, DESKS.at(-1) + 4];
  b.ink(0xe6e3da, M.paint).panel(2, 0);
  block(b, a, c, DESK - 3.4, DESK - 3.2, 0, 3.6);
  b.ink(0x6d4a30, M.paint).panel(0, 0);
  block(b, a, c, DESK - 0.7, DESK, 0, 1.05);
  b.ink(0xdedcd4, M.paint);
  block(b, a - 0.05, c + 0.05, DESK - 0.75, DESK + 0.12, 1.05, 1.1);
  for (let i = 0; i <= DESKS.length; i++) block(b, a + i * 8 - 0.06, a + i * 8 + 0.06, DESK - 3.3, DESK, 0, 3);
  b.ink(BLUE, M.paint);
  block(b, a, c, DESK - 0.3, DESK, 3, 3.9, { bottom: true });
  for (const s of [a + 8, c - 8]) letters(b, 'ticket', s, 3.12, DESK + 0.03, 0.66, 1, 0xf6f6f2, 0xffffff);
  // ropes that keep the queue in order
  b.ink(STEEL, M.paint);
  for (const s of DESKS)
    for (const d of [-1.1, 1.1]) {
      for (const t of [2, 5]) b.rod([s + d, 0, DESK + t], [s + d, 0.95, DESK + t], 0.03, 0.03, 6);
      b.ink(0x8c1f2b, M.paint)
        .rod([s + d, 0.9, DESK + 2], [s + d, 0.9, DESK + 5], 0.02, 0.02, 4)
        .ink(STEEL, M.paint);
    }
  yield;
  // information, in the middle and seen from all doors
  b.ink(0xe6e3da, M.paint);
  for (const [s, t, l, w] of [[-20, 68, 6, 0.7], [-20, 63, 6, 0.7], [-22.65, 65.5, 0.7, 4.3], [-17.35, 65.5, 0.7, 4.3]]) block(b, s - l / 2, s + l / 2, t - w / 2, t + w / 2, 0, 1.08); // prettier-ignore
  b.ink(STEEL, M.paint);
  for (const d of [-2.6, 2.6]) b.rod([-20 + d, 0, 65.5], [-20 + d, 3.4, 65.5], 0.05, 0.05, 8);
  sign(b, 'info', -20, 3.2, 65.6, 0.6, 6, 1);
  sign(b, 'info', -20, 3.2, 65.4, 0.6, 6, -1);
  // two places to eat along the northern side
  for (const [k, t, colour] of [
    ['coffee', 60, 0x3f7f5a],
    ['food', 78, 0xb7452f],
  ]) {
    b.ink(0xe9e4d8, M.paint).panel(0, 0);
    block(b, 38.6, 39.4, t - 5, t + 5, 0, 1.1);
    b.ink(0xc8b48c, M.room, 0xffe2b0).panel(3.3, 3);
    wall(b, [42.6, t + 5.4], [42.6, t - 5.4], 0.05, 3.2);
    b.ink(colour, M.paint).panel(0, 0);
    block(b, 38.4, 42.8, t - 5.6, t + 5.6, 3.2, 4.3, { bottom: true });
    letters(b, k, 40.6, 3.4, t + 5.63, 0.5, 1, 0xf6f6f2, 0xffffff);
    letters(b, k, 40.6, 3.4, t - 5.63, 0.5, -1, 0xf6f6f2, 0xffffff);
    for (const d of [-3, 0, 3]) {
      b.ink(0x6d4a30, M.paint).box(35, 0.72, t + d, 0.8, 0.04, 0.8);
      b.ink(0x3c4044, M.dark).rod([35, 0.05, t + d], [35, 0.72, t + d], 0.04, 0.04, 6);
    }
  }
  // seats, back to back
  for (const [s, t] of BENCHES) {
    b.ink(0x9aa0a4, M.paint).panel(0, 0);
    for (const d of [-1, 1]) b.box(s, 0.43, t + d * 0.5, 5, 0.08, 0.55).box(s, 0.5, t + d * 0.2, 5, 0.5, 0.07);
    b.ink(0x3c4044, M.dark);
    for (const d of [-2, 2]) b.box(s + d, 0.05, t, 0.1, 0.4, 1.3);
  }
  // the great board of departures over the way to the trains
  b.ink(0x24282c, M.paint);
  block(b, -43, -19, T1 + 0.5, T1 + 0.9, 9.2, 12.4, { bottom: true });
  b.shade(0.1).ink(0x101010, M.board);
  for (const [i, s] of [-37.1, -24.9].entries()) {
    b.panel(i * 4, 0); // the first four, and those after them
    b.poly([[s - 5.8, 9.45, T1 + 0.93], [s + 5.8, 9.45, T1 + 0.93], [s + 5.8, 12.2, T1 + 0.93], [s - 5.8, 12.2, T1 + 0.93]], [[0, 0], [4.8, 0], [4.8, 1.15], [0, 1.15]]); // prettier-ignore
  }
  b.shade(1);
}
