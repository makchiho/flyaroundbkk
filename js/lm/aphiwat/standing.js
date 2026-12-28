// What stands still at the station: trains in the hall, lines with their wires, street lamps.
import { world, ANG, LOW, END } from './plan.js';
import { RUNS } from './tracks.js';
import { decode, row } from './yard.js';
import { STOCK } from './trains.js';
const RED = [0.5, 0.012, 0.03],
  PLUM = 0x5a2a72,
  UP = 0.16; // rail above the bed
// ---- trains standing in the hall ----
// [track, middle, sets: letters of vehicles from south to north, colour]. r red commuter train of four, L diesel, e express coach, o old coach
const STANDING = [
  [-61, -20, 'Leeeeeeeee', PLUM],
  [-78, 90, 'ooooooL', 0x2f5f9a],
  [1, -30, 'rrrr', 0],
  [22, 70, 'eeeeeeeeL', PLUM],
  [26, -120, 'oooooooL', 0x9a3030],
  [42, 150, 'rrrr', 0],
  [-37, 160, 'rrrr', 0],
];
export function standing(stock) {
  const put = (kind, s, t, turn, code, colour, seed) => {
    const [x, y] = world(s, t);
    (stock[kind] ??= []).push(...row(x, LOW + UP, -y, ANG + (turn ? Math.PI : 0), code + 16, colour, seed));
  };
  for (const [t, m, word, colour] of STANDING) {
    const L = [...word].map((c) => STOCK[{ r: 'mid', L: 'loco', e: 'coach', o: 'coach' }[c]].L);
    let s = m - L.reduce((a, l) => a + l, 0) / 2;
    [...word].forEach((c, i) => {
      const mid = s + L[i] / 2;
      if (c === 'r') put(i && i < word.length - 1 ? 'mid' : 'cab', mid, t, !i, 0, RED, 0.3);
      else if (c === 'L') put('loco', mid, t, !i, 3, colour === PLUM ? 0x5a2a72 : 0xc05a1a, 0.4);
      else put('coach', mid, t, false, c === 'e' ? 1 : 2, colour, 0.2 + i * 0.07);
      s += L[i];
    });
  }
}
// ---- where trains run: those of js/th/transit, by the timetable; here only their wires ----
const inside = (t, s0) => [...world(s0, t), LOW]; // start of a run, at the buffers under the roof
// (the line to the north is that of js/th/transit, for diesel trains)
const west = [inside(42, -60), inside(42, END), ...decode(RUNS.west, 3)],
  main = decode(RUNS.main, 3);
// lines with wires over them: [points, side of the masts, from, to in metres]
export const WIRED = [
  [west, 1, 0, 1700],
  [main, -1, 700, 3700],
];
export const LAMPS = []; // [s, t, turn] of the street lamps
for (let s = -122; s < 260; s += 32) LAMPS.push([s, 164, 0]);
for (let s = -110; s < 260; s += 32) LAMPS.push([s, -149.6, 0]);
for (let s = 20; s < 140; s += 38) LAMPS.push([s, 200, 0], [s + 14, 232, 0]);
