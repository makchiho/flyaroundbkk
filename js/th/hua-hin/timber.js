// Boards painted cream between posts and rails painted red: walls, gables, eaves and brackets of the station house and its pavilion.
import { roof } from '../kit/roof.js';
import { wall } from '../kit/halls.js';
const { max, min, round, hypot, PI, cos, sin } = Math;
export const CREAM = 0xf0dfae,
  RED = 0x9c2c1e,
  TILE = 0x9a4a30,
  TOP = 0.5; // the floor over the street; platforms and floor are level // prettier-ignore
export const red = (g, o = {}) => g.ink('paint', RED, { age: 0.28, ...o });
export const cream = (g, o = {}) => g.ink('paint', CREAM, { age: 0.3, ...o });
/** a stick from a to b on a face at z = 0, points [x, y] */
const stick = (g, a, b, w = 0.09, d = 0.05) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w * 0.5, ny = ((b[0] - a[0]) / l) * w * 0.5; // prettier-ignore
  const q = [[a[0] - nx, a[1] - ny, d], [b[0] - nx, b[1] - ny, d], [b[0] + nx, b[1] + ny, d], [a[0] + nx, a[1] + ny, d]]; // prettier-ignore
  return g.quad(...q, { E: false });
};
/** A gable roof, its ridge along z, with timber work in both gables and a row of points hanging from the boards */
export function gabled(g, { w, l, y, h, laps = 1, points = true, age = 0.4, field = TILE }) {
  const B = 0.26, z = l / 2 - B * 1.2 + 0.03; // prettier-ignore
  roof(g, { style: 'plain', mat: 'tile', field, gable: 'paint', ground: CREAM, frame: null, board: 'paint', boardColour: RED, boardHeight: B, soffitColour: 0xd8c8a0, eave: 'paint', eaveColour: RED, w, l, y, h, laps, age }); // prettier-ignore
  if (!g.fine) return;
  g.at(0, y, 0, 0, 1, (g) => sticks(g, w, h, z, laps));
  if (points && g.shows(0.16)) for (const s of [-1, 1]) g.at(s * (w / 2 - 0.02), y - 0.06, 0, s * 90, 1, (g) => fringe(g, l)); // prettier-ignore
}
/** the timbers on both gables of a roof w wide and h high whose faces lie at z and -z */
export function sticks(g, w, h, z, laps = 1, finial = true) {
  // half the width of the gable at a height
  const half = (v) => (laps === 1 ? (1 - v / h) * w * 0.5 : v > h * 0.36 ? ((1 - v / h) / 0.64) * 0.6 * w * 0.5 : (1 - (v / (h * 0.33)) * 0.45) * w * 0.5) - 0.12; // prettier-ignore
  for (const t of [0, 180])
    g.at(0, 0, 0, t, 1, (g) => {
      g.push().move(0, 0, z);
      red(g);
      for (const v of [0.06, h * 0.34, h * 0.62]) stick(g, [-half(v), v], [half(v), v], 0.14, 0.06);
      stick(g, [0, 0], [0, h * 0.93], 0.12, 0.05);
      const n = max(2, round((w * 0.5) / 0.9));
      for (let i = 1; i < n; i++)
        for (const s of [-1, 1]) {
          const x = (i / n) * w * 0.5, top = laps === 1 ? h * (1 - i / n) - 0.15 : h * 0.34; // prettier-ignore
          if (top > 0.3) stick(g, [s * x, 0], [s * x, min(top, h * 0.34)], 0.07, 0.03);
        }
      for (const s of [-1, 1]) stick(g, [0, h * 0.62], [s * half(h * 0.34) * 0.8, h * 0.34], 0.08, 0.04), stick(g, [0, h * 0.34], [s * half(h * 0.62), h * 0.62], 0.08, 0.04); // prettier-ignore
      // a finial that stands on the peak and hangs below it
      if (finial) g.box(0, h - 0.5, 0.26, 0.09, 1.25, 0.09).ball(0, h + 0.82, 0.26, 0.09, 0.12, 0.09, 8);
      g.pop();
    });
}
/** a row of points cut from a board l long that hangs from y = 0 */
export function fringe(g, l, h = 0.2) {
  const n = round(l / 0.26), d = l / n; // prettier-ignore
  cream(g);
  for (let i = 0; i < n; i++) {
    const x = -l / 2 + i * d, a = [x, -h * 0.35, 0], b = [x + d / 2, -h, 0], c = [x + d, -h * 0.35, 0], e = [x + d / 2, 0, 0]; // prettier-ignore
    g.quad(a, b, c, e, { E: false }).quad(c, b, a, e, { E: false });
  }
}
/** a square post h high that stands on 0, with curved brackets to the sides named in arms: turns in degrees */
export function post(g, h, arms = [90, -90], r = 0.17) {
  red(g).box(0, 0, 0, r, h, r);
  if (!g.fine) return;
  cream(g)
    .box(0, 0, 0, r + 0.1, 0.55, r + 0.1)
    .box(0, h - 1.15, 0, r + 0.07, 0.1, r + 0.07);
  red(g);
  for (const t of arms)
    g.at(0, h - 1.05, 0, t, 1, (g) => {
      const n = g.sides(6, 3), R = 0.95, p = (q) => [0, R * sin(q) * 0.98, r / 2 + R - R * cos(q)]; // prettier-ignore
      for (let i = 0; i < n; i++) g.beam(p((i / n) * PI * 0.5), p(((i + 1) / n) * PI * 0.5), 0.07, 0.08);
      if (g.close) g.beam([0, 0.55, r / 2], [0, 0.98, 0.5], 0.05, 0.05);
    });
}
/** A wall of boards l long and h high between a frame of timber, seen from +z. what: a string, one letter a bay: d door, w window, o open, b boards, t ticket window */
export function bays(g, l, h, what, { t = 0.12, inside = 0xe4d8b0 } = {}) {
  const n = what.length, b = l / n, holes = []; // prettier-ignore
  [...what].forEach((c, i) => {
    const x = -l / 2 + (i + 0.5) * b;
    if (c === 'd') holes.push({ x, y: 0, w: b * 0.62, h: 2.45 });
    if (c === 'o' && what[i - 1] !== 'o') {
      // open bays side by side are one way through, without posts to run into
      let k = 1;
      while (what[i + k] === 'o') k++;
      holes.push({ x: x + ((k - 1) * b) / 2, y: 0, w: k * b - 0.16, h: 2.75 });
    }
    if (c === 'w') holes.push({ x, y: 0.98, w: b * 0.62, h: 1.5 });
    if (c === 't') holes.push({ x, y: 1.05, w: b * 0.6, h: 0.95 });
  });
  wall(g, l, h, t, holes, { mat: 'paint', colour: CREAM, o: { age: 0.3 }, inside: ['paint', inside, { age: 0.2 }] });
  if (!g.fine) return;
  red(g);
  for (let i = 0; i <= n; i++) { const y = what[i - 1] === 'o' && what[i] === 'o' ? 2.76 : 0; g.box(-l / 2 + i * b, y, 0.03, 0.13, h - y, 0.1); } // prettier-ignore
  g.box(0, h - 0.14, 0.03, l, 0.14, 0.12, { under: true }).box(0, 2.76, 0.03, l, 0.11, 0.1, { under: true });
  [...what].forEach((c, i) => {
    const a = b * 0.31;
    g.push().move(-l / 2 + (i + 0.5) * b, 0, 0);
    // lattice over the head rail in every bay
    red(g);
    if (h > 3.3) for (let k = 0; k < 4; k++) { const u = (k / 4 - 0.5) * (b - 0.13), v = ((k + 1) / 4 - 0.5) * (b - 0.13); stick(g, [u, 2.87], [v, h - 0.14], 0.045, 0.03), stick(g, [v, 2.87], [u, h - 0.14], 0.045, 0.034); } // prettier-ignore
    if (c === 'w' || c === 'b' || c === 't') {
      g.box(0, 0.86, 0.03, b, 0.1, 0.1, { under: true }).box(0, 0, 0.03, b, 0.14, 0.09);
      stick(g, [-b / 2 + 0.06, 0.14], [b / 2 - 0.06, 0.86], 0.07, 0.035);
      stick(g, [b / 2 - 0.06, 0.14], [-b / 2 + 0.06, 0.86], 0.07, 0.04);
    }
    if (c === 'w' || c === 'd') {
      const y0 = c === 'w' ? 0.98 : 0, H = c === 'w' ? 1.5 : 2.45; // prettier-ignore
      g.both((g) => g.box(a + 0.04, y0, 0.03, 0.08, H, 0.09)).box(0, y0 + H, 0.03, b * 0.62 + 0.24, 0.09, 0.12, { under: true });
      // two leaves with slats, folded outwards
      const turned = c === 'd' ? 100 : 115 + ((i * 17) % 30);
      for (const s of [-1, 1])
        g.at(s * a, y0, 0.03, s * (180 - turned) * -1, 1, (g) => {
          g.move((-s * a) / 2, 0, 0);
          g.ink('paint', 0x8a3a26, { age: 0.4 }).box(0, 0.02, 0, a, H - 0.04, 0.04, { under: true });
          if (g.close)
            for (let k = 0; k < 9; k++) red(g).box(0, 0.12 + (k * (H - 0.3)) / 9, 0, a * 0.8, 0.05, 0.065, { under: true });
        });
    }
    if (c === 't') {
      g.box(0, 0.98, 0.14, b * 0.8, 0.06, 0.36, { under: true });
      g.ink('bronze', 0xb08a48);
      for (let k = 0; k < 7; k++) g.box((k / 6 - 0.5) * b * 0.56, 1.05, -0.05, 0.014, 0.95, 0.014);
    }
    g.pop();
  });
}
