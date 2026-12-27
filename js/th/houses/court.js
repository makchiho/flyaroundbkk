// The ground before a school, a hospital or an office in the country, up to its street: a low wall with a rail that keeps to the line of the
// kerb, its gate before the porch and a drive to it, a roof of sheets for the motorbikes, the tall narrow trees that stand before every school;
// and beside a school its sports ground. survey: court() in plot.js
import { M, S2, h11, mix, concrete, plaster, iron, facing, pick } from './parts.js';
import * as T from './things.js';

const VERGE = 2.3, // metres between the wall and the kerb: the pavement and what stands on it
  GATE = 2.9; // half the way through it
export function court(m, b, detail, trim, paint) {
  if (!b.court) return;
  const { edge, pitch } = b.court,
    w = b.main,
    fine = detail > 1,
    n = edge.length,
    bw = w.l / n,
    low = -b.drop,
    r = (k) => h11(b.s * 83.1 + k * 7.7),
    gate = -w.l / 2 + ((n >> 1) + 0.5) * bw,
    at = (i) => -w.l / 2 + (i + 0.5) * bw,
    line = edge.map((d) => (d > 8 ? d - VERGE : 0)); // 0: no room for a wall
  if (pitch) sports(m, b, pitch, fine);
  facing(m.push(), b, w);
  const lies = (x, z) => m.ground(x, z, low),
    mid = line[n >> 1];
  if (mid) {
    // the drive from the gate to the porch, in slabs that follow the ground
    const z0 = Math.min(4.4, mid - 1.5),
      k = Math.max(1, Math.round((mid + VERGE - 0.3 - z0) / 2.6)),
      st = (mid + VERGE - 0.3 - z0) / k;
    concrete(m, [0.5, 0.48, 0.44]);
    for (let i = 0; i < k; i++) {
      const [p, q] = [z0 + i * st, z0 + (i + 1) * st - 0.03],
        y = (x, z) => lies(x, z) + 0.05;
      m.quad([gate - 2.4, y(gate - 2.4, q), q], [gate + 2.4, y(gate + 2.4, q), q], [gate + 2.4, y(gate + 2.4, p), p], [gate - 2.4, y(gate - 2.4, p), p]); // prettier-ignore
    }
    m.tread(gate - 2.5, gate + 2.5, z0, mid + VERGE);
    for (const e of [-1, 1]) {
      const x = gate + e * GATE,
        y = lies(x, mid);
      plaster(m, b, paint, 0.2).block(x, y - 0.3, mid, 0.5, 2.3, 0.5, 'd');
      m.ink(trim, M.plain, 9, 30).block(x, y + 2, mid, 0.62, 0.16, 0.62, '');
      m.solid(x - 0.25, x + 0.25, mid - 0.25, mid + 0.25, y - 0.3, y + 2);
    }
  }
  // the wall: from bay to bay, open at the gate and where a corner of the house, another house or a second street comes too near
  const piece = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      [y0, y1] = [lies(x0, z0), lies(x1, z1)];
    if (l < 0.5 || Math.abs(y1 - y0) > 0.7) return;
    const y = Math.min(y0, y1),
      h = 0.62 + Math.abs(y1 - y0);
    m.put((x0 + x1) / 2, y, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), (m) => {
      const c = l / 2;
      plaster(m, b, paint, 0.25).box(-c, c, -0.3, h, -0.09, 0.09, 'lrud');
      m.ink(trim, M.plain, 9, 24).box(-c, c, h, h + 0.09, -0.13, 0.13, 'lrd');
      plaster(m, b, paint, 0.2).block(-c, 0, 0, 0.3, h + 0.75, 0.3, 'd');
      m.ink([0.62, 0.63, 0.62], M.steel);
      for (const q of [0.3, 0.6]) m.box(-c, c, h + q, h + q + 0.05, -0.02, 0.02, 'lr');
      if (fine) for (let i = 1, k = Math.round(l / 0.28); i < k; i++) m.box(-c + (i * l) / k - 0.012, -c + (i * l) / k + 0.012, h + 0.08, h + 0.66, -0.012, 0.012, 'ud'); // prettier-ignore
      m.solid(-c, c, -0.12, 0.12, -0.3, h + 0.7);
    });
  };
  for (let i = 0; i < n - 1; i++) {
    const [z0, z1] = [line[i], line[i + 1]];
    if (!z0 || !z1 || Math.abs(z1 - z0) > bw * 0.6) continue;
    let [x0, x1] = [at(i), at(i + 1)];
    const z = (x) => z0 + ((x - x0) / (x1 - x0)) * (z1 - z0),
      [a, c] = [gate - GATE - 0.25, gate + GATE + 0.25];
    if (x0 >= c || x1 <= a) piece(x0, z0, x1, z1);
    else {
      if (x0 < a) piece(x0, z0, a, z(a));
      if (x1 > c) piece(c, z(c), x1, z1);
    }
    // trees inside the wall, two bays apart
    if (Math.min(z0, z1) > 5.6 && i % 2 && Math.abs((x0 + x1) / 2 - gate) > 8.5) {
      const x = (x0 + x1) / 2,
        q = (z0 + z1) / 2 - 1.2;
      m.put(x, lies(x, q), q, r(i) * 6, (m) => ashoka(m, 4.6 + 2 * r(3) + 0.8 * r(i + 20), (k) => r(k + i * 40), fine));
    }
  }
  // motorbikes under a roof of sheets, at the wall on one side of the gate
  const side = r(1) < 0.5 ? -1 : 1,
    c = gate + side * 9.2,
    j = Math.floor((c + w.l / 2) / bw),
    z = Math.min(line[j - 1] || 0, line[j] || 0, line[j + 1] || 0) - 2.7;
  if (z > 5 && Math.abs(lies(c - 3.4, z) - lies(c + 3.4, z)) < 0.4)
    m.put(c, Math.min(lies(c - 3.4, z), lies(c + 3.4, z)), z, 0, (m) => {
      const X = 3.6;
      concrete(m, [0.46, 0.44, 0.41]).box(-X, X, -0.3, 0.07, -1.2, 1.2, 'd');
      iron(m, mix(trim, [0.5, 0.5, 0.48], 0.35), b.s, 80, 19).quad([-X - 0.2, 2.25, 1.35], [X + 0.2, 2.25, 1.35], [X + 0.2, 2.6, -1.4], [-X - 0.2, 2.6, -1.4], null, true); // prettier-ignore
      m.ink([0.42, 0.43, 0.43], M.steel);
      for (const x of [-X + 0.1, 0, X - 0.1]) {
        m.block(x, 0, 1.05, 0.08, 2.28, 0.08, 'du').block(x, 0, -1.1, 0.08, 2.56, 0.08, 'du');
        for (const q of [1.05, -1.1]) m.solid(x - 0.06, x + 0.06, q - 0.06, q + 0.06, 0, 2.3);
      }
      m.tread(-X, X, -1.2, 1.2);
      if (fine) for (let i = 0; i < 6; i++) if (r(i + 5) < 0.75) m.put(-X + 0.75 + i * 1.12, 0.07, 0.05, (r(i + 15) - 0.5) * 0.25, (m) => T.scooter(m, (k) => r(k + i * 20 + 100))); // prettier-ignore
    });
  m.pop();
}
// a tree like a green candle, its leaves hang down along the trunk; h high
function ashoka(m, h, r, fine) {
  const c = pick([0x2f5a26, 0x3a6a2b, 0x446f2f], r(0)),
    R = h * 0.125;
  m.ink([0.24, 0.2, 0.16], M.plain, 9, 10).block(0, -0.3, 0, 0.15, 1.3, 0.15, 'ud');
  m.ink([0.035, 0.07, 0.02], M.plain, 0, 10).lathe([[0.05, 0.7], [R * 0.5, 1.2], [R * 0.4, h * 0.55], [0.03, h - 0.5]], 5); // prettier-ignore
  const n = fine ? 11 : 5;
  for (let j = 0; j < n; j++) {
    const y = 0.35 + (j * (h - 0.9)) / n,
      w = R * (1.25 - (0.85 * j) / n),
      t = Math.min(1.5, (h / n) * 2.1);
    m.ink(c, M.leaf, r(j + 1) * 255, 11, 0);
    for (let i = 0; i < 4; i++)
      m.put(0, y, 0, (i * Math.PI) / 2 + j * 0.8, (m) =>
        m.quad(
          [w * 1.15, -0.05, w],
          [-w * 1.15, -0.05, w],
          [-w * 1.15, t, w * 0.35],
          [w * 1.15, t, w * 0.35],
          [0, 0, 1, 1],
          true,
        ),
      );
  }
  m.solid(-0.12, 0.12, -0.12, 0.12, -0.3, 2);
}
// the sports ground: a painted slab with its lines, two goals, two baskets
function sports(m, b, w, fine) {
  facing(m.push(), b, w);
  const [X, Z, c] = [13.5, 7.5, 14.5],
    low = -b.drop,
    ys = [-X, 0, X].flatMap((x) => [c - Z, c, c + Z].map((z) => m.ground(x, z, low)));
  const y = Math.max(...ys);
  if (y - Math.min(...ys) < 0.9)
    m.put(0, y + 0.06, c, 0, (m) => {
      concrete(m, [0.1, 0.2, 0.15]).box(-X, X, -1.2, 0, -Z, Z, 'd').solid(-X, X, -Z, Z, -1.2, 0, 2);
      m.tread(-X, X, -Z, Z);
      m.ink([0.78, 0.78, 0.74], M.plain, 9, 10);
      const line = (x0, x1, z0, z1) => m.top(x0, x1, z0, z1, 0.008),
        [a, d] = [X - 0.9, Z - 0.8];
      for (const e of [-1, 1]) {
        line(-a, a, e * d - 0.04, e * d + 0.04);
        line(e * a - 0.04, e * a + 0.04, -d, d);
        line(e * (a - 4) - 0.04, e * (a - 4) + 0.04, -2.6, 2.6);
        for (const q of [-2.6, 2.6]) line(Math.min(e * a, e * (a - 4)), Math.max(e * a, e * (a - 4)), q - 0.04, q + 0.04);
      }
      line(-0.04, 0.04, -d, d);
      for (let i = 0; i < 16; i++) m.put(0, 0, 0, (i * Math.PI) / 8, (m) => m.top(-0.38, 0.38, 1.76, 1.84, 0.008));
      for (const e of [-1, 1])
        m.put(e * a, 0, 0, (-e * Math.PI) / 2, (m) => {
          // the goal, and over it the board of the basket on its mast
          m.ink([0.8, 0.8, 0.78], M.steel);
          for (const x of [-1.5, 1.5]) {
            m.block(x, 0, 0, 0.09, 2, 0.09, 'd').rod([x, 2, 0], [x, 0.02, -0.75], 0.025, 4);
            m.solid(x - 0.06, x + 0.06, -0.06, 0.06, 0, 2);
          }
          m.box(-1.55, 1.55, 1.95, 2.04, -0.045, 0.045, '');
          if (fine) m.ink([0.7, 0.7, 0.68], M.mesh, 25).quad([-1.5, 0, -0.75], [1.5, 0, -0.75], [1.5, 2, 0], [-1.5, 2, 0], null, true); // prettier-ignore
          m.ink([0.2, 0.3, 0.46], M.steel).block(0, 0, -0.8, 0.16, 3.4, 0.16, 'd').rod([0, 3.3, -0.8], [0, 3.3, 0.25], 0.05, 5);
          m.ink([0.82, 0.82, 0.8], M.plain, 9, 20).box(-0.9, 0.9, 2.9, 3.95, 0.25, 0.3, '');
          m.ink([0.62, 0.1, 0.06], M.plain, 9, 40).box(-0.25, 0.25, 3.02, 3.06, 0.3, 0.72, '');
          m.solid(-0.1, 0.1, -0.9, -0.7, 0, 3.4);
        });
    });
  m.pop();
}
