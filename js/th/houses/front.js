// What tells a school, a hospital or an office of the authorities from flats, in the country: a porch before the middle of its front with the
// name over it, beds with hedges, the flag of the country. halls.js builds the galleries, entry.js the stairs behind the porch
import { M, S2, FLOOR, h11, mix, concrete, plaster, iron, steps, facing } from './parts.js';
import { flagpole } from './halls.js';
import * as T from './things.js';

export const PLATES = 88; // the square of the sheet of posters with their names: CALLS in sheet.js
const UP = FLOOR + 0.05; // the floor of a porch lies a little over what is paved before it
const HIGH = 3.25; // metres from the floor to the under side of the roof of a porch
export function front(m, b, detail, trim, paint, fh) {
  // the way in from the nearest street, and one more where a long front looks on another
  for (const w of b.walls) if (w === b.main || (w.front && w.l > 24 && w.kerb < 45)) porch(m, b, w, detail, trim, paint, fh);
}
function porch(m, b, w, detail, trim, paint, fh) {
  const fine = detail > 1,
    r = (n) => h11(b.s * 67.7 + n * 9.1),
    room = Math.min(w.free, w.kerb - 0.4),
    n = Math.max(1, Math.floor(w.l / 4 + 0.5)),
    bw = w.l / n,
    x = -w.l / 2 + ((n >> 1) + 0.5) * bw, // the bay of the stair
    D = Math.min(room - 0.3, 4.6),
    X = Math.min(3.7, w.l / 2 - 0.4),
    low = -b.drop;
  if (w.l < 9 || D < 1.5) return;
  facing(m.push(), b, w);
  const posts = D > 2.6,
    deep = Math.max(b.drop + 0.6, 0.6),
    top = Math.min(HIGH, fh + 0.1),
    y0 = top + 0.28,
    gable = r(1) < 0.4 && posts && b.f.wt > 6.5,
    c = mix(paint, [0.9, 0.9, 0.87], 0.3);
  // the floor of the porch, on the level of the galleries
  concrete(m, [0.5, 0.48, 0.44])
    .box(x - X, x + X, -deep, UP, 0.02, D - 0.1, 'd')
    .solid(x - X, x + X, 0, D - 0.1, -deep, UP, 2);
  if (posts)
    for (const e of [-1, 1])
      for (const z of [D - 0.45, D > 4 ? 0.9 : 0]) {
        if (!z) continue;
        const p = x + e * (X - 0.35);
        plaster(m, b, c, 0.2).block(p, FLOOR, z, 0.42, top - FLOOR, 0.42, 'du');
        m.ink(trim, M.plain, 9, 30).block(p, FLOOR, z, 0.48, 0.55, 0.48, 'd');
        m.solid(p - 0.22, p + 0.22, z - 0.22, z + 0.22, 0, top);
      }
  // its roof: a slab with a band in the colour of the house, some with a gable of tiles over it
  concrete(m, [0.66, 0.65, 0.61]).box(x - X - 0.25, x + X + 0.25, top, y0, 0.02, D, '');
  m.ink(trim, M.plain, 9, 24).box(x - X - 0.32, x + X + 0.32, y0 - 0.02, y0 + 0.2, 0.02, D + 0.08, '');
  if (gable) {
    const [a, e, z, h] = [x - X - 0.5, x + X + 0.5, D + 0.35, 1.9];
    iron(m, mix(trim, [0.42, 0.2, 0.12], 0.4), b.s, 30, 19)
      .quad([a, y0 + 0.15, z], [x, y0 + 0.15 + h, z], [x, y0 + 0.15 + h, 0.1], [a, y0 + 0.15, 0.1], null, true)
      .quad([x, y0 + 0.15 + h, z], [e, y0 + 0.15, z], [e, y0 + 0.15, 0.1], [x, y0 + 0.15 + h, 0.1], null, true);
    plaster(m, b, c, 0.2).face([x - X - 0.3, y0 + 0.2, D], [x + X + 0.3, y0 + 0.2, D], [x, y0 + 0.2 + h - 0.12, D]);
  }
  // the name: over the band, or in the gable
  const i = (b.st === S2.SCHOOL ? 0 : b.st - 5) * 3 + (w.kerb < 34 && b.st !== S2.PUBLIC ? 0 : Math.floor(r(2) * 2.99)),
    half = gable ? 1.45 : 2.6,
    h = half / 2,
    v = (i & 3) + 1;
  const [f, z] = [gable ? y0 + 0.26 : y0 + 0.24, gable ? D + 0.05 : D - 0.25];
  if (!gable) {
    // a frame open in front, the plate flush with its rim: nothing lies behind the plate that could show through from afar
    const [p, q, e] = [x - half, x + half, 0.05];
    m.ink([0.36, 0.36, 0.36], M.steel).box(p - e, q + e, f - e, f + h + e, z - 0.12, z, 'f');
    m.wall(p - e, q + e, f - e, f, z).wall(p - e, q + e, f + h, f + h + e, z);
    m.wall(p - e, p, f, f + h, z).wall(q, q + e, f, f + h, z);
  }
  m.ink(0xffffff, M.poster, PLATES + (i >> 2), 7).quad(
    [x - half, f, z], [x + half, f, z], [x + half, f + h, z], [x - half, f + h, z],
    [0.004, 1 - (v - 0.02) / 4, 0.996, 1 - (v - 0.98) / 4],
  ); // prettier-ignore
  m.lamp(x, top, D + 1.4, 0.15);
  const sky = m.sky;
  m.sky = -0.07; // two tubes burn under it all night
  m.ink([0.5, 0.48, 0.44], M.plain, 9, 20).top(x - X + 0.02, x + X - 0.02, 0.45, D - 0.12, UP + 0.006);
  concrete(m, [0.66, 0.65, 0.61]).under(x - X, x + X, 0.1, D - 0.05, top - 0.004);
  m.sky = sky;
  if (fine) {
    for (const e of [-1.6, 1.6]) T.tube(m, x + e, top, D * 0.5, 1.1);
    if (b.drop + FLOOR > 0.12) m.put(x, UP, D - 0.1, 0, (m) => steps(m, 0, 0, X * 1.5, UP + b.drop, undefined, room - D));
    // two benches for those who wait, and pots
    if (posts) for (const e of [-1, 1]) m.put(x + e * (X - 0.45), FLOOR, D * 0.45, -e * (Math.PI / 2), (m) => T.bench(m, 1.7));
    for (const e of [-1, 1]) m.put(x + e * (X - 0.35), FLOOR, D - 1.05, 0, (m) => T.plant(m, (k) => r(k + 20 + e), 1.1));
  }
  // beds along the galleries: a kerb, a clipped hedge; open before a stair
  if (room > 2.4 && b.drop < 0.9)
    for (const e of [-1, 1])
      for (let q = X + 1.4, j = 0; q + 3 < w.l / 2 && j < 12; q += 5.2, j++) {
        const [p, l] = [x + e * (q + 1.9), 1.9];
        if (Math.abs(p) + l > w.l / 2) break;
        const y = m.ground(p, 0.9, low);
        if (Math.abs(m.ground(p - l, 0.9, low) - m.ground(p + l, 0.9, low)) > 0.35) continue;
        m.put(p, y, 0.62, 0, (m) => {
          concrete(m, [0.62, 0.6, 0.56]).box(-l, l, -0.3, 0.14, 0, 0.62, 'd');
          if (fine) m.put(0, 0.1, 0.31, 0, (m) => T.hedge(m, -l + 0.1, l - 0.1, 0.62, (k) => r(k + j * 31 + 60)));
          else m.ink([0.07, 0.13, 0.035], M.plain, 0, 10).box(-l + 0.1, l - 0.1, 0.1, 0.68, 0.1, 0.52, 'd');
        });
        m.solid(p - l, p + l, 0.62, 1.24, y - 0.3, y + 0.6);
      }
  m.pop();
  if (w === b.main && room > 7 && b.L * b.W > 300) flagpole(m, b, x + (x + X + 3 < w.l / 2 ? X + 2.2 : -X - 2.2));
}
