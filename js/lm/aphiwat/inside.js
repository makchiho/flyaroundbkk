// Under the roof: two decks one above the other, six platforms on each, columns, lamps, departure boards, and the arches that carry the shells.
import { M } from './mat.js';
import { letters } from './wings.js';
import { END, RIBS, STEP, shell, top, LOW, HIGH, PLAT, RAILS, PLATFORMS, RUN, FLIGHTS } from './plan.js';
import { floor, ceiling, wall, block, pierced } from './shape.js';
const BAY = 13.55,
  LAMP = 0xfff3dc;
export const PILLARS = []; // [s, t, foot, height]
for (let i = 0; i <= 40; i++) {
  const s = -END + i * BAY;
  if (Math.abs(s) > END - 4) continue;
  for (const [a, c] of PLATFORMS) PILLARS.push([s, (a + c) / 2, LOW + PLAT, 15.6 - LOW - PLAT]);
  RIBS.forEach(([, e], k) => k < 5 && PILLARS.push([s, e + 0.2, HIGH, top(s) - STEP - HIGH]));
  PILLARS.push([s, -95.6, 8.4, top(s) - 9.7 - 8.4], [s, 45.4, 8.4, top(s) - 1.4 - 8.4]);
}
// two moving stairs side by side
function moving(b, [p, q]) {
  const { foot, top, open } = RUN,
    P = LOW + PLAT,
    m = (p + q) / 2,
    Y = (s) => (P * (s - foot)) / (top - foot),
    side = (t, lo, hi) => b.poly([[foot, lo, t], [top, P + lo, t], [top, P + hi, t], [foot, hi, t]], [[0, lo], [20, lo], [20, hi], [0, hi]]); // prettier-ignore
  b.shade(0.45).ink(0x4a4f52, M.dark).panel(0, 0);
  // the steps, level at both ends like the real ones
  const n = 52;
  for (let i = 0; i < n; i++) {
    const s = foot + ((top - foot) * i) / n,
      e = foot + ((top - foot) * (i + 1)) / n;
    b.ink(i % 2 ? 0x555b5e : 0x4b5154, M.paint);
    b.poly([[s, Y(s), q], [e, Y(e), q], [e, Y(e), p], [s, Y(s), p]], [[0, 0], [1, 0], [1, 1], [0, 1]]); // prettier-ignore
    b.ink(0xb9a03a, M.paint).poly([[e - 0.05, Y(e) - 0.015, q - 0.1], [e, Y(e) + 0.012, q - 0.1], [e, Y(e) + 0.012, p + 0.1], [e - 0.05, Y(e) - 0.015, p + 0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]]); // prettier-ignore
  }
  b.ink(0xc3c8c8, M.paint);
  b.poly([[foot, -0.02, p], [top, P - 0.75, p], [top, P - 0.75, q], [foot, -0.02, q]], [[0, 0], [20, 0], [20, 2], [0, 2]]); // prettier-ignore
  for (const t of [p, m, q]) {
    b.ink(0xc3c8c8, M.paint);
    side(t, -0.7, 0.3);
    b.ink(0x7f979d, M.paint);
    side(t, 0.3, 0.92);
    b.ink(0x1c1f20, M.dark).rod([foot - 0.35, 0.95, t], [top + 0.35, P + 0.95, t], 0.055, 0.055, 6);
  }
  // a foot under the middle, the shaft and the railing round the opening
  b.ink(0xb9b5ab, M.concrete);
  const c = (foot + open) / 2;
  block(b, c - 0.35, c + 0.35, m - 0.35, m + 0.35, 0, Y(c) - 0.6);
  b.ink(0xd9d8d3, M.paint);
  for (const t of [p, q]) wall(b, [open, t], [top, t], LOW - 0.4, P);
  wall(b, [open, p], [open, q], LOW - 0.4, P);
  b.ink(0x8fa9b0, M.paint);
  for (const t of [p, q]) wall(b, [open, t], [top, t], P, P + 1);
  wall(b, [open, p], [open, q], P, P + 1);
  b.ink(0xb9bec0, M.paint);
  for (const t of [p, q]) block(b, open, top, t - 0.04, t + 0.04, P + 1, P + 1.08, { bottom: true });
  block(b, open - 0.04, open + 0.04, p, q, P + 1, P + 1.08, { bottom: true });
}
export function* near(b) {
  const a = -END + 2,
    e = END - 2;
  b.shade(0.42);
  // lower level
  b.ink(0x938c80, M.concrete).panel(8, 0);
  pierced(b, -END, END, -97, 47, LOW - 0.02);
  for (const t of RAILS) {
    b.ink(0x7a7268, M.track).panel(0, 0);
    floor(b, -END, END, t - 1.7, t + 1.7, LOW, true);
    // u has to be the distance from the middle of the track
    for (let k = 1; k <= 4; k++) b.u[(b.n - k) * 4] -= 1.7;
    b.ink(0x6d665f, M.rail).panel(0, 0);
    for (const r of [-0.525, 0.525]) block(b, -END, END, t + r - 0.036, t + r + 0.036, LOW, LOW + 0.15);
  }
  const plat = (y, dim) => {
    for (const [p, q] of PLATFORMS) {
      b.shade(dim)
        .ink(0xb8b4aa, M.platform)
        .panel(q - p, 0);
      y === LOW ? pierced(b, a, e, p, q, y + PLAT, true) : floor(b, a, e, p, q, y + PLAT, true);
      b.ink(0x8d8779, M.concrete).panel(6, 0);
      wall(b, [a, q], [e, q], y, y + PLAT);
      wall(b, [e, p], [a, p], y, y + PLAT);
      wall(b, [a, p], [a, q], y, y + PLAT);
      wall(b, [e, q], [e, p], y, y + PLAT);
    }
  };
  plat(LOW, 0.4);
  for (const f of FLIGHTS) moving(b, f);
  // ceiling of the lower level with its lamps
  b.shade(0.35).ink(0xd5d3cd, M.paint).panel(3.4, 3.4);
  ceiling(b, -END, END, -97, 47, 15.62);
  b.ink(LAMP, M.lamp).panel(2.4, 2.6);
  for (const [p, q] of PLATFORMS)
    for (const t of [p + 2.2, q - 2.2])
      for (let s = 2.3 - END; s < e - 9; s += BAY)
        block(b, s, s + 9, t - 0.09, t + 0.09, 15.42, 15.6, { bottom: true, lid: false });
  // beams from column to column
  b.shade(0.32).ink(0xcfccc4, M.paint).panel(0, 0);
  for (let i = 0; i <= 40; i++)
    block(b, i * BAY - END - 0.32, i * BAY - END + 0.32, -97, 47, 15.08, 15.63, { bottom: true, lid: false });
  for (const [p, q] of PLATFORMS)
    block(b, -END, END, (p + q) / 2 - 0.45, (p + q) / 2 + 0.45, 15.02, 15.63, { bottom: true, lid: false });
  yield;
  // upper level: bare slabs and platforms, no rails yet
  b.shade(0.75).ink(0xaaa396, M.concrete).panel(8, 0);
  floor(b, -END, END, -97, 47, HIGH);
  plat(HIGH, 0.7);
  // walls of the hall from inside
  b.shade(0.5).ink(0xd9d8d3, M.paint).panel(3.4, 2.2);
  wall(b, [-END, -96.2], [END, -96.2], LOW, 15.6);
  wall(b, [END, 46.2], [-END, 46.2], LOW, 15.6);
  yield;
  // furniture of the lower platforms
  PLATFORMS.forEach(([p, q], i) => {
    const m = (p + q) / 2,
      y = LOW + PLAT;
    for (let j = -6; j <= 6; j++) {
      const s = j * BAY * 3 + 6;
      b.shade(0.5).ink(0x9aa0a4, M.paint).panel(0, 0);
      // benches, back to back
      for (const d of [-1, 1]) b.box(s, y + 0.38, m + d * 0.5, 4.2, 0.09, 0.55).box(s, y + 0.45, m + d * 0.2, 4.2, 0.5, 0.07);
      b.ink(0x3c4044, M.dark)
        .box(s - 1.7, y, m, 0.1, 0.4, 1.3)
        .box(s + 1.7, y, m, 0.1, 0.4, 1.3);
      b.ink(0x4c7a54, M.paint)
        .box(s + 4, y, m - 0.4, 0.5, 0.95, 0.5)
        .ink(0xb9a03a, M.paint)
        .box(s + 4, y, m + 0.4, 0.5, 0.95, 0.5);
      if (j % 2 === 0) {
        // hanging board with the number of either track
        const x = s + 13;
        b.ink(0x24282c, M.paint).box(x, 13.4, m, 0.24, 1.5, 5.2, 1, { bottom: true });
        b.rod([x, 14.9, m - 2], [x, 15.6, m - 2], 0.04, 0.04, 4).rod([x, 14.9, m + 2], [x, 15.6, m + 2], 0.04, 0.04, 4);
        b.shade(1)
          .ink(0x101010, M.board)
          .panel(j + 6 + i * 3, 0);
        for (const d of [-1, 1]) {
          const z = (k) => m + k * d * -2.4;
          b.poly([[x + d * 0.17, 13.55, z(-1)], [x + d * 0.17, 13.55, z(1)], [x + d * 0.17, 14.7, z(1)], [x + d * 0.17, 14.7, z(-1)]], [[0, 0], [4.8, 0], [4.8, 1.15], [0, 1.15]]); // prettier-ignore
        }
      }
    }
    // platform numbers facing the tracks
    for (const s of [-160, 0, 160]) {
      b.shade(1).ink(0x1d3a6e, M.paint).panel(0, 0);
      b.box(s, 13.2, m, 1.7, 1.7, 0.3, 1, { bottom: true });
      letters(b, 'p' + (2 * i + 1), s, 13.35, m - 0.17, 1.4, -1, 0xf4f4f2);
      letters(b, 'p' + (2 * i + 2), s, 13.35, m + 0.17, 1.4, 1, 0xf4f4f2);
    }
  });
  yield;
  // arches under the shells
  b.shade(0.6).ink(0xeceae4, M.paint).panel(0, 0);
  for (let i = 0; i <= 40; i++) {
    const s = Math.max(-END + 0.6, Math.min(END - 0.6, -END + i * BAY)),
      y = top(s) - 0.12;
    RIBS.forEach((_, k) => {
      const n = 5;
      for (let j = 0; j < n; j++) {
        const [t0, d0] = shell(k, (j / n) ** 1.6),
          [t1, d1] = shell(k, ((j + 1) / n) ** 1.6),
          h = 0.85;
        for (const d of [-0.2, 0.2]) b.poly([[s + d, y + d0 - h, t0], [s + d, y + d1 - h, t1], [s + d, y + d1, t1], [s + d, y + d0, t0]]); // prettier-ignore
        b.poly([[s - 0.2, y + d0 - h, t0], [s + 0.2, y + d0 - h, t0], [s + 0.2, y + d1 - h, t1], [s - 0.2, y + d1 - h, t1]]); // prettier-ignore
      }
    });
    if (i % 14 === 13) yield;
  }
  b.shade(1);
}
// white steel column, one metre wide and one high; the copies stretch it
export const pillar = (b, n = 10) =>
  b.shade(0.8).ink(0xf0f0ec, M.paint).panel(0, 0).flood(0.35, 0, 1).loft([[0.5, 0], [0.5, 0.86], [0.62, 0.93], [1.05, 1]], n).flood(0).ink(0x6a6d70, M.paint).loft([[0.56, 0], [0.56, 0.04]], n); // prettier-ignore
