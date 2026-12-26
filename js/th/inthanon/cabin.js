// The houses on Doi Inthanon, below at the chedis and up at the summit.
import { roof } from '../kit/roof.js';
import { square } from '../kit/outline.js';
const { max, round } = Math;
/** A house of the mountain: w wide, l long, walls h high with windows all round, a steep roof of shingles */
export function cabin(g, w, l, h, { colour = 0x5a4438, bay = 3 } = {}) {
  g.ink('stucco', 0xddd4c4, { age: 0.3 }).courses(square(w, l), [[0.1, 0], [0.1, 0.5], [0, 0.6], [0, h]], { lid: false }); // prettier-ignore
  for (const [turn, d, s] of [
    [0, l / 2, w],
    [90, w / 2, l],
    [180, l / 2, w],
    [270, w / 2, l],
  ]) {
    // prettier-ignore
    const n = max(1, round(s / bay));
    g.push().turn(turn);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * s;
      g.ink('glass', 0x3a4448, { p: 0.8 }).quad([x - bay * 0.36, 0.5, d + 0.03], [x + bay * 0.36, 0.5, d + 0.03], [x + bay * 0.36, h * 0.8, d + 0.03], [x - bay * 0.36, h * 0.8, d + 0.03]); // prettier-ignore
      if (g.fine) g.ink('teak', 0x5a4030, { q: 1 }).box(x - bay * 0.36, 0.5, d + 0.05, 0.1, h * 0.8 - 0.5, 0.1).box(x + bay * 0.36, 0.5, d + 0.05, 0.1, h * 0.8 - 0.5, 0.1).box(x, 0.5, d + 0.05, 0.06, h * 0.8 - 0.5, 0.08); // prettier-ignore
    }
    g.pop();
  }
  roof(g, {
    style: 'plain',
    mat: 'shingle',
    field: colour,
    w: w + 2,
    l: l + 2,
    y: h - 0.3,
    h: w * 0.42,
    age: 0.4,
    boardColour: 0x4a3426,
    ground: 0x8a6a4c,
    frame: null,
  });
}
