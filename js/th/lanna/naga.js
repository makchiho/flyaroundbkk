// The great nagas of the north, those people are photographed with: seven crowned heads out of one spread hood, a body of glazed scales that runs up
// beside a stair, a wavy crest of glazed tiles. The stair between them rises evenly, so that a file of monks can walk on its line.
// Our own shapes, after the kind seen at the foot of the stairs of northern temples. Metres; the heads look towards +z.
const { abs, cos, hypot, max, min, round, sin, PI } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
// a point on a line of [x, y, z, r] at 0..1, rounded (Catmull-Rom)
function on(P, t) {
  const n = P.length - 1, i = min(n - 1, Math.floor(t * n)), f = t * n - i, p = (k) => P[max(0, min(n, i + k))]; // prettier-ignore
  return P[0].map((_, k) => {
    const [a, b, c, d] = [p(-1)[k], p(0)[k], p(1)[k], p(2)[k]];
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
  });
}
const RED = 0xa8281c, OCHRE = 0xd8a030, GREEN = 0x2c8450; // prettier-ignore
/** one head on the end of its neck: r the thickness of the neck, h how long the head is from the nape to the snout. crown: height of its crest */
function crowned(g, r, h, crown, { green = GREEN, age = 0.25 } = {}) {
  const c = { age, glow: 0.7 };
  const skin = () => g.ink('scales', green, { ...c, p: 0.3 }), glaze = (k) => g.ink('glaze', k, c); // prettier-ignore
  skin();
  // skull and upper jaw, turned up at the snout; the lower jaw hangs open
  g.tube([[0, -r * 0.6, -h * 0.2, r * 0.95], [0, h * 0.12, 0, r * 1.05], [0, h * 0.2, h * 0.3, r * 0.98], [0, h * 0.19, h * 0.62, r * 0.74], [0, h * 0.23, h * 0.9, r * 0.5], [0, h * 0.33, h * 1.0, r * 0.2]], 9, { smooth: 2, flat: 0.86 }); // prettier-ignore
  if (!g.shows(r * 0.7)) {
    g.ink('gold', undefined, c).plate([[-r * 0.6, h * 0.2], [r * 0.6, h * 0.2], [0, h * 0.3 + crown]], 0, r * 0.2); // prettier-ignore
    return;
  }
  g.tube([[0, -h * 0.02, h * 0.12, r * 0.66], [0, -h * 0.08, h * 0.42, r * 0.56], [0, -h * 0.07, h * 0.7, r * 0.36], [0, -h * 0.02, h * 0.82, r * 0.12]], 8, { smooth: 2, flat: 0.6 }); // prettier-ignore
  // the mouth: red inside, a tongue that curls out, rows of teeth
  glaze(RED).tube([[0, h * 0.02, h * 0.16, r * 0.62], [0, h * 0.02, h * 0.5, r * 0.5], [0, h * 0.05, h * 0.74, r * 0.2]], 7, { flat: 0.6 }); // prettier-ignore
  g.tube([[0, h * 0.0, h * 0.4, r * 0.2], [0, h * 0.03, h * 0.8, r * 0.17], [0, -h * 0.02, h * 1.02, r * 0.11], [0, h * 0.03, h * 1.14, 0]], 5, { smooth: 2, flat: 0.45 }); // prettier-ignore
  g.both((g) => {
    if (g.shows(r * 0.25)) {
      glaze(0xf6f0de);
      for (let i = 0; i < 4; i++) {
        const z = h * (0.44 + i * 0.12), x = r * (0.6 - i * 0.12), l = r * (i === 2 ? 0.5 : 0.28); // prettier-ignore
        g.tube(
          [
            [x, h * 0.1, z, r * 0.09],
            [x * 0.96, h * 0.1 - l, z + r * 0.06, 0],
          ],
          4,
        );
        if (i < 3)
          g.tube(
            [
              [x * 0.8, -h * 0.02, z, r * 0.08],
              [x * 0.8, -h * 0.02 + l * 0.7, z + r * 0.04, 0],
            ],
            4,
          );
      }
      // nostrils
      glaze(OCHRE).ball(r * 0.24, h * 0.32, h * 0.88, r * 0.15, r * 0.12, r * 0.18, 6);
    }
    // round eyes that stand out, under flaming brows
    glaze(0xf4eedc).ball(r * 0.78, h * 0.29, h * 0.36, r * 0.27);
    glaze(0x14100c).ball(r * 0.95, h * 0.3, h * 0.41, r * 0.14);
    glaze(OCHRE).tube([[r * 0.66, h * 0.36, h * 0.6, r * 0.05], [r * 0.86, h * 0.42, h * 0.38, r * 0.17], [r * 0.9, h * 0.5, h * 0.1, r * 0.13], [r * 1.02, h * 0.68, -h * 0.1, 0]], 5, { smooth: 2 }); // prettier-ignore
    // ruffs behind the jaw, like gills
    for (let i = 0; i < 3; i++) glaze([RED, OCHRE, GREEN][i]).tube([[r * 0.8, h * (0.06 - i * 0.05), h * (0.14 - i * 0.06), r * 0.2], [r * 1.35, h * (0.1 - i * 0.12), -h * 0.06, r * 0.15], [r * 1.75, h * (0.26 - i * 0.16), -h * 0.24, 0]], 4, { smooth: 2, flat: 0.4 }); // prettier-ignore
  });
  // the crown: a tongue of flame in three layers, seen from the front and from the side
  const flame = (w, y0, y1) => [[-w, y0], [w, y0], [w * 1.25, lerp(y0, y1, 0.22)], [w * 0.74, lerp(y0, y1, 0.42)], [w * 0.62, lerp(y0, y1, 0.62)], [w * 0.2, lerp(y0, y1, 0.84)], [0, y1], [-w * 0.2, lerp(y0, y1, 0.84)], [-w * 0.62, lerp(y0, y1, 0.62)], [-w * 0.74, lerp(y0, y1, 0.42)], [-w * 1.25, lerp(y0, y1, 0.22)]]; // prettier-ignore
  g.push()
    .move(0, h * 0.24, h * 0.1)
    .tilt(-10);
  g.ink('gold', undefined, { age: 0.18, glow: 0.9 }).plate(flame(r * 0.72, 0, crown), 0, r * 0.2);
  glaze(RED).plate(flame(r * 0.46, 0, crown * 0.72), r * 0.13, r * 0.12);
  g.ink('gold', undefined, { age: 0.18, glow: 0.9 }).plate(flame(r * 0.24, 0, crown * 0.46), r * 0.24, r * 0.12);
  g.turn(90).plate([[-h * 0.26, 0], [r * 0.7, 0], [h * 0.1, crown * 0.34], [h * 0.02, crown * 0.6], [-h * 0.12, crown * 0.86], [-h * 0.1, crown * 0.42]], 0, r * 0.16); // prettier-ignore
  g.pop();
}
/** The naga itself. line: [[x, y, z], ...] from the tail to where the neck begins; r: radius of the body; rise: height of the middle head over the end of the line */
export function greatNaga(g, line, r, rise, { heads = 7, green = GREEN, age = 0.25 } = {}) {
  const c = { age, glow: 0.7 }, e = line.at(-1), m = heads >> 1; // prettier-ignore
  g.ink('scales', green, { ...c, p: 0.3 });
  g.tube(line.map((p, i) => [...p, r * min(1, 0.1 + (i / (line.length - 1)) * 9)]), 10, { up: [0, 1, 0] }); // prettier-ignore
  // ---- the crest along its back: tiles in waves, red and ochre in turn ----
  if (g.shows(r * 0.45)) {
    let s = 0, k = 0; // prettier-ignore
    const step = r * (g.fine ? 1.15 : 3.4);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); // prettier-ignore
      for (; s < l; s += step, k++) {
        const t = s / l, y = lerp(a[1], b[1], t) + r * 0.86, z = lerp(a[2], b[2], t), slope = (b[1] - a[1]) / (b[2] - a[2] || 1); // prettier-ignore
        if (i + t < 2.2) continue; // the thin end of the tail
        const at = (u, v) => [lerp(a[0], b[0], t) + 0, y + slope * u * step + v * r, z + u * step]; // prettier-ignore
        g.ink('glaze', k % 3 === 1 ? RED : k % 3 === 2 ? 0xe0b040 : 0xc87a24, c);
        // a wave that breaks towards the tail
        const P = [at(-0.52, 0), at(0.52, 0), at(0.4, 0.5), at(0.0, 0.86), at(-0.62, 1.12), at(-0.42, 0.55)], w = r * 0.12; // prettier-ignore
        for (const q of [1, -1]) {
          const F = P.map(([x, y, z], j) => [x + q * w * (j < 2 ? 1.4 : j === 4 ? 0.1 : 0.8), y, z]);
          for (let j = 1; j < 5; j++) q > 0 ? g.tri(F[0], F[j + 1], F[j], { E: false }) : g.tri(F[0], F[j], F[j + 1], { E: false }); // prettier-ignore
        }
      }
      s -= l;
    }
  }
  // ---- the neck: back, up and over in an S, and the hood that widens out of it ----
  g.push().move(...e);
  const N = [[0, 0, -r * 0.9, r], [0, rise * 0.02, r * 0.9, r * 1.06], [0, rise * 0.14, r * 2.0, r * 1.14], [0, rise * 0.3, r * 2.25, r * 1.24], [0, rise * 0.46, r * 1.75, r * 1.5], [0, rise * 0.6, r * 1.2, r * 1.75], [0, rise * 0.7, r * 1.2, r * 1.3]]; // prettier-ignore
  const flat = (t) => (t < 0.45 ? 1 : lerp(1, 0.52, min(1, (t - 0.45) / 0.35))); // the hood is broad and thin
  g.ink('scales', green, { ...c, p: 0.3 });
  const steps = g.fine ? 22 : 8, ring = (t) => { const p = on(N, t), a = on(N, max(0, t - 0.02)), b = on(N, min(1, t + 0.02)), l = hypot(b[1] - a[1], b[2] - a[2]) || 1; return { p, n: [0, -(b[2] - a[2]) / l, (b[1] - a[1]) / l], f: flat(t) }; }; // prettier-ignore
  // skin over rings: x across, n forward; half of the outline is belly
  g.sheet((u, v) => { const { p, n, f } = ring(v), a = u * 2 * PI; return [sin(a) * p[3], p[1] - cos(a) * p[3] * f * n[1], p[2] - cos(a) * p[3] * f * n[2]]; }, g.sides(20, 8), steps, { wrap: true, U: (u, v) => [u * 2 * PI * r * 1.2, v * rise * 0.9] }); // prettier-ignore
  // broad smooth plates down throat and chest, each over the edge of the one below
  if (g.shows(r * 0.4)) {
    const n = g.fine ? 27 : 9, w = 0.66, L = r * 0.11; // prettier-ignore
    const at = (t, x, lift) => { const q = ring(t), e = min(0.98, abs(x) * w), o = Math.sqrt(1 - e * e) * q.p[3] * q.f + lift; return [x * w * q.p[3], q.p[1] + o * q.n[1], q.p[2] + o * q.n[2]]; }; // prettier-ignore
    for (let i = 0; i < n; i++) {
      // each hangs a little lower in its middle and is proud at that edge, with the red of the joint under it
      const t = lerp(0.19, 0.93, i / (n - 1)), h = 0.78 / n, sag = (x) => (x * x - 1) * 0.16 * h; // prettier-ignore
      g.ink('glaze', [0xdcae48, 0xd29c38, 0xd8a640, 0xcc9632][(i * 7) % 4], { ...c, age: 0.45 });
      g.sheet((u, v) => { const x = u * 2 - 1; return at(t + sag(x) + v * h * 1.15, x, L * (1 - 0.75 * v) * (1 - 0.35 * x ** 4)); }, g.fine ? 8 : 3, g.fine ? 2 : 1); // prettier-ignore
      // the joint: a dark red line that is seen from above as well
      const lip = (x) => L * (1 - 0.35 * x ** 4);
      g.ink('glaze', 0x7a2418, { ...c, age: 0.6 }).sheet((u, v) => { const x = u * 2 - 1; return at(t + sag(x) + lerp(0, 0.17, v) * h, x, v < 0.01 ? -0.03 : lip(x) + r * 0.025); }, g.fine ? 8 : 3, 1); // prettier-ignore
    }
    // and a gilded hem to either side of them
    if (g.fine) for (const s of [-1, 1]) g.ink('gold', undefined, { age: 0.25, glow: 0.8 }).tube(Array.from({ length: 13 }, (_, i) => [...at(lerp(0.17, 0.95, i / 12), s * 1.03, r * 0.03), r * 0.085]), 5); // prettier-ignore
  }
  // ---- the heads in a fan, the middle one highest and foremost ----
  for (let i = -m; i <= m; i++) {
    const q = abs(i) / (m || 1), a = -i * (heads > 5 ? 17 : 23), k = lerp(1, 0.62, q); // prettier-ignore
    g.push().move(i * r * 0.36, rise * (0.6 - 0.05 * q), r * lerp(1.45, 1.0, q)).roll(a); // prettier-ignore
    const l = rise * 0.24 * lerp(1, 0.86, q), R = r * 0.5 * k; // prettier-ignore
    g.ink('scales', green, { ...c, p: 0.3 }).tube([[0, -l * 0.3, -r * 0.2, R * 1.35], [0, l * 0.3, -r * 0.1, R * 1.12], [0, l * 0.75, -r * 0.12, R], [0, l, r * 0.02, R]], 8, { smooth: 2 }); // prettier-ignore
    if (g.shows(r * 0.4))
      for (let j = 0, m = g.fine ? 6 : 3; j < m; j++) {
        // the same plates, smaller: a band round the front of the neck, proud at its lower edge
        const [y0, y1] = [l * (0.02 + (j / m) * 0.92), l * (0.02 + ((j + 1.25) / m) * 0.92)], q = (a, y, k) => [sin(a) * R * k, y, -r * 0.1 + cos(a) * R * k]; // prettier-ignore
        g.ink('glaze', j % 2 ? 0xd8a840 : 0xcf9834, { ...c, age: 0.5 });
        for (let e = -2; e < 2; e++) g.quad(q(e * 0.42, y0, 1.3), q(e * 0.42 + 0.42, y0, 1.3), q(e * 0.42 + 0.42, y1, 1.08), q(e * 0.42, y1, 1.08), { E: false }); // prettier-ignore
      }
    g.move(0, l, 0).roll(-a * 0.55).turn(i * 7).tilt(4); // prettier-ignore
    crowned(g, R, r * 2.0 * k, rise * 0.2 * k, { green, age });
    g.pop();
  }
  // the hood's edge in flames, behind the heads
  if (g.shows(r * 0.5)) for (let i = -m; i < m; i++) { const a = -(i + 0.5) * (heads > 5 ? 17 : 23); g.push().move((i + 0.5) * r * 0.4, rise * 0.62, r * 0.8).roll(a); g.ink('gold', undefined, { age: 0.2, glow: 0.9 }).plate([[-r * 0.3, 0], [r * 0.3, 0], [r * 0.34, rise * 0.1], [r * 0.12, rise * 0.17], [0, rise * 0.27], [-r * 0.12, rise * 0.17], [-r * 0.34, rise * 0.1]], 0, r * 0.12); g.pop(); } // prettier-ignore
  return g.pop();
}
/** A stair of n even steps between two great nagas, from its foot at 0, 0, 0 up towards -z; w wide. Their bodies lie on a low wall. -> { l, h }
 *  deep: how far the walls under them reach down where the slope falls away. seed: what is worn and mossy */
export function greatStair(g, n, w, { rise, tread, r = 0.4, head = 4.4, heads = 7, colour = 0x9a5a44, deep = 2, green } = {}) {
  const l = n * tread, h = n * rise, k = h / l, wall = 0.5, x = w / 2 + r * 0.9; // prettier-ignore
  g.push();
  if (g.level === 0) g.ink('bricks', colour, { age: 0.5 }).quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, -l], [-w / 2, h, -l]);
  else
    for (let i = 0; i < n; i++) {
      const y = i * rise, z = -i * tread, worn = ((i * 7919) % 13) / 13; // prettier-ignore
      // brick risers under treads of stone, no two rows quite alike; darker where feet do not go
      g.ink('brick', colour, { age: 0.45 + 0.3 * worn, q: 0.25 }).quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y + rise, z], [-w / 2, y + rise, z]); // prettier-ignore
      g.ink('tiles', [0xa8604a, 0x9c5642, 0xb06a50][(i * 5) % 3], { age: 0.35 + 0.35 * worn }).quad([-w / 2, y + rise, z + 0.02], [w / 2, y + rise, z + 0.02], [w / 2, y + rise, z - tread], [-w / 2, y + rise, z - tread]); // prettier-ignore
    }
  g.both((g) => {
    const beam = (x0, x1, y0, y1, ink) => {
      g.ink(...ink);
      for (let i = 0, m = g.fine ? 8 : 1; i < m; i++) {
        const [a, b] = [(i / m) * l, ((i + 1) / m) * l], q = (x, y, d) => [x, y + d * k, -d]; // prettier-ignore
        g.quad(q(x1, y0, a), q(x1, y0, b), q(x1, y1, b), q(x1, y1, a)).quad(q(x0, y0, b), q(x0, y0, a), q(x0, y1, a), q(x0, y1, b)); // prettier-ignore
        g.quad(q(x0, y1, a), q(x1, y1, a), q(x1, y1, b), q(x0, y1, b));
      }
      g.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]);
    };
    beam(x - r * 1.25, x + r * 1.25, -deep, wall * 0.62, ['wash', 0xd9cdb6, { age: 0.85, q: 0.5 }]);
    beam(x - r * 0.95, x + r * 0.95, wall * 0.62, wall, ['wash', 0x9c3a2c, { age: 0.5 }]);
    // the body lies on it in long low waves
    const L = [], m = g.fine ? 90 : 24, y0 = wall + r * 0.72; // prettier-ignore
    for (let i = 0; i <= m; i++) { const d = l * (1 - i / m); L.push([x, y0 + d * k + (0.5 + 0.5 * sin(d * 1.05)) * r * 0.34 * min(1, d / 3), -d]); } // prettier-ignore
    L.push([x, y0 - r * 0.02, r * 0.9]);
    greatNaga(g, L, r, head, { heads, green });
    // the block that bears the neck
    g.ink('wash', 0xd9cdb6, { age: 0.7, q: 0.4 }).box(x, -deep, r * 1.5, r * 3.3, deep + 0.14, r * 5.2).ink('wash', 0x9c3a2c, { age: 0.5 }).box(x, 0.14, r * 1.4, r * 2.7, wall * 0.75, r * 4.4, { top: 0.94 }); // prettier-ignore
  });
  g.pop();
  return { l, h };
}
