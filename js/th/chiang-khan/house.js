// A house of the old street: teak, two floors, folding doors below, a gallery or shutters above, iron on the roof. From general knowledge of such houses.
// It stands with its front at z = 0 and looks to +z, w wide and d deep; its ground lies at y = 0.
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { planks } from '../kit/reliefs.js';
const { round, max } = Math;
const PALE = 0xb39a78, DARK = 0x4c3322, IRON = 0x9a938a, RUST = 0x8a5a40; // prettier-ignore
// One board after the other, each of its own width and none with a joint: `at(a, b)` is the point a metres across and b metres along the boards. The
// picture of the wood has boards 16 cm wide and 1.6 m long; every board takes one of them, stretched to its size.
function boards(g, at, wide, long, r, by = 0.17) {
  for (let a = 0; a < wide - 0.02;) {
    let e = a + by * (0.7 + 0.75 * r());
    if (wide - e < by * 0.5) e = wide;
    const i = Math.floor(r() * 10), v = (2 - planks(i) + (r() < 0.5 ? 0.5 : 0)) * 3.2, u0 = (i + 0.03) * 0.16, u1 = (i + 0.97) * 0.16; // prettier-ignore
    g.quad(at(a, 0), at(e, 0), at(e, long), at(a, long), { U: [[u0, v + 0.03], [u1, v + 0.03], [u1, v + 1.55], [u0, v + 1.55]] }); // prettier-ignore
    a = e;
  }
}
/** below: 'planks' (folded shut), 'shop', 'lobby' or 'cafe' (open); above: 'gallery' or 'shutters'; base: 'wood' or 'plaster'; floors 1 or 2; gable: the ridge runs to the street */
export function house(
  g,
  {
    w = 5.5,
    d = 12,
    below = 'planks',
    above = 'gallery',
    base = 'wood',
    floors = 2,
    gable = false,
    roof = IRON,
    seed = 1,
    back = true,
  } = {},
) {
  // prettier-ignore
  const r = dice(seed * 71 + 5), h0 = 3.15, h1 = 2.75, H = floors === 2 ? h0 + h1 : h0 + 0.35, open = below !== 'planks';
  const wood = (o) => g.ink('teak', COPY, { age: 0.28, ...o }), frame = () => g.ink('teak', DARK, { age: 0.5 }), wall = () => (base === 'wood' ? wood() : g.ink('paint', 0xe6dcc2, { age: 0.55 })); // prettier-ignore
  // floor, sides, back
  g.ink('concrete', 0x9d978b, { age: 0.6 }).box(0, -0.7, -d / 2 + 0.45, w, 0.86, d + 0.9, { no: 'Z' });
  if (!g.level) {
    wall().box(0, 0.16, -d / 2, w, floors === 2 ? h0 : H, d, { no: 'Y' });
    if (floors === 2) wood().box(0, h0, -d / 2, w, h1, d, { no: 'Y' });
  } else {
    wall().both((g) => g.box(w / 2 - 0.07, 0.16, -d / 2, 0.14, (floors === 2 ? h0 : H) - 0.16, d, { no: 'Y' }));
    if (floors === 2) wood().both((g) => g.box(w / 2 - 0.07, h0, -d / 2, 0.14, h1, d, { no: 'Y' }));
    wood().box(0, 0.16, -d + 0.07, w, H - 0.16, 0.14, { no: 'Y' });
    // the sides: long boards lying one over the other, a row of small windows above
    if (g.fine) {
      const y0 = base === 'wood' ? 0.18 : h0;
      if (floors === 2 || base === 'wood')
        g.both((g) => {
          // row by row, each with its joints somewhere else: ending together, the boards made upright panels
          wood({ age: 0.4 });
          for (let a = 0, W = H - 0.04 - y0; a < W - 0.02;) {
            const e = W - a < 0.34 ? W - a : 0.17 + 0.09 * r();
            for (let z = 0; z < d - 0.02;) {
              let l = (2.6 + 2.2 * r()) * (z ? 1 : 0.3 + 0.7 * r());
              if (d - z - l < 0.9) l = d - z;
              const z0 = -z - l, at = a; // prettier-ignore
              boards(g, (p, b) => [w / 2 + 0.022 - (0.014 * p) / e, y0 + at + p, z0 + b], e, l, r, 1);
              z += l;
            }
            a += e;
          }
          for (const k of floors === 2 ? [0.24, 0.5, 0.76] : [0.3, 0.7]) {
            const z = -d * k, y = floors === 2 ? h0 + 0.85 : 1.3, open = r() < 0.5; // prettier-ignore
            g.ink('plain', 0x2a221c).box(w / 2 + 0.02, y, z, 0.03, 1.1, 0.8, { no: 'x' });
            frame()
              .box(w / 2 + 0.05, y - 0.07, z, 0.09, 0.07, 1.0)
              .box(w / 2 + 0.05, y + 1.1, z, 0.12, 0.07, 1.04);
            for (const e of [-1, 1]) {
              g.push()
                .move(w / 2 + 0.05, y, z + e * 0.42)
                .turn(open ? e * 78 : e * 4);
              wood({ age: 0.6 }).box(0, 0, -e * 0.21, 0.03, 1.09, 0.41);
              g.pop();
            }
          }
        });
    }
  }
  if (g.level) front(g, { w, d, h0, below, r, wood, frame, open });
  if (floors === 2 && g.level) {
    g.push().move(0, h0, 0);
    upper(g, { w, h: h1, above, r, wood, frame });
    g.pop();
    if (back) {
      g.push().move(0, h0, -d).turn(180);
      upper(g, { w, h: h1, above: seed % 2 ? 'gallery' : 'shutters', r, wood, frame });
      g.pop();
    }
  }
  // the roof
  const out = above === 'gallery' && floors === 2 ? 1.55 : 0.95, sheet = (o) => g.ink('iron', roof, { age: roof === RUST ? 0.95 : seed % 3 ? 0.3 : 0.55, ...o }); // prettier-ignore
  if (gable) {
    const rise = w * 0.33, e = w / 2 + 0.45, y = H - 0.12; // prettier-ignore
    sheet().both((g) =>
      g.quad([e, y, out], [e, y, -d - 0.7], [0, y + rise * (e / (w / 2)), -d - 0.7], [0, y + rise * (e / (w / 2)), out]),
    );
    if (g.level) sheet({ age: 0.95 }).both((g) => g.quad([0, y - 0.04 + rise * (e / (w / 2)), out], [0, y - 0.04 + rise * (e / (w / 2)), -d - 0.7], [e, y - 0.04, -d - 0.7], [e, y - 0.04, out])); // prettier-ignore
    const tri = [[-w / 2, H - 0.05], [w / 2, H - 0.05], [0, H + rise - 0.08]]; // prettier-ignore
    wood()
      .plate(tri, 0, 0.12)
      .plate(tri, -d + 0.12, 0.12);
    frame().both((g) =>
      g.tube(
        [
          [0, y + rise * 1.2, out + 0.02, 0.07],
          [e, y - 0.02, out + 0.02, 0.07],
        ],
        4,
      ),
    );
    if (g.fine) for (let i = -2; i <= 2; i++) frame().box(i * 0.24, H + 0.25, 0.03, 0.05, rise * 0.5 - Math.abs(i) * 0.12, 0.04);
  } else {
    const rise = d * 0.25, m = (out - d - 0.7) / 2, y = H - 0.14; // prettier-ignore
    sheet().quad([-w / 2 - 0.12, y, out], [w / 2 + 0.12, y, out], [w / 2 + 0.12, y + rise, m], [-w / 2 - 0.12, y + rise, m]);
    sheet().quad(
      [w / 2 + 0.12, y, -d - 0.7],
      [-w / 2 - 0.12, y, -d - 0.7],
      [-w / 2 - 0.12, y + rise, m],
      [w / 2 + 0.12, y + rise, m],
    );
    wood().both((g) => g.tri([w / 2, H - 0.1, 0], [w / 2, H - 0.1, -d], [w / 2, y + rise - 0.1, m]));
    sheet({ age: 0.8 }).box(0, y + rise - 0.03, m, w + 0.26, 0.07, 0.36);
    if (g.level) {
      // seen from the street: the underside, rafters, the board along the eaves
      sheet({ age: 0.95 }).quad(
        [w / 2 + 0.1, y - 0.03, out],
        [-w / 2 - 0.1, y - 0.03, out],
        [-w / 2 - 0.1, y - 0.03 + (rise * out) / (out - m), 0],
        [w / 2 + 0.1, y - 0.03 + (rise * out) / (out - m), 0],
      );
      wood({ age: 0.7 }).box(0, y - 0.14, out - 0.02, w + 0.24, 0.15, 0.03);
      if (g.fine) for (let i = 0, n = max(3, round(w / 0.9)); i <= n; i++) frame().tube([[-w / 2 + (i * w) / n, y + (rise * out) / (out - m) - 0.09, 0, 0.035], [-w / 2 + (i * w) / n, y - 0.08, out - 0.04, 0.035]], 4); // prettier-ignore
    }
  }
}
// the ground floor to the street
function front(g, { w, d, h0, below, r, wood, frame, open }) {
  const n = max(2, round(w / 1.9)), b = (w - 0.3) / n, door = 2.35; // prettier-ignore
  frame();
  for (let i = 0; i <= n; i++) g.box(-w / 2 + 0.15 + i * b, 0.16, 0, 0.16, h0 - 0.2, 0.18, { no: 'yY' });
  g.box(0, 0.16 + door, 0.01, w, 0.13, 0.2, { under: true }).box(0, h0 - 0.12, 0.02, w, 0.18, 0.22, { under: true });
  // slats over the doors, for the air
  if (g.fine)
    for (let i = 0, m = round(w / (g.close ? 0.12 : 0.3)); i < m; i++) wood().box(-w / 2 + 0.2 + (i * (w - 0.4)) / (m - 1), 0.16 + door + 0.12, 0, 0.045, 0.42, 0.05, { no: 'yYz' }); // prettier-ignore
  else wood().box(0, 0.28 + door, -0.02, w - 0.2, 0.42, 0.03);
  const leaf = (x, z, turn, lw) => {
    // one leaf of a folding door
    g.push().move(x, 0.17, z).turn(turn);
    wood({ age: 0.65 }).box(0, 0, 0, lw - 0.012, door - 0.02, 0.035, { no: g.fine ? 'Z' : '' });
    if (g.fine) boards(g, (a, b) => [a - lw / 2 + 0.006, b, 0.0175], lw - 0.012, door - 0.02, r, 0.15);
    if (g.fine)
      frame()
        .box(0, 0.75, 0.022, lw - 0.02, 0.07, 0.02)
        .box(0, 1.55, 0.022, lw - 0.02, 0.07, 0.02);
    g.pop();
  };
  const L = b / 4;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + 0.15 + i * b;
    const shut = !open || (below === 'shop' && n > 2 && i === n - 1);
    if (shut) for (let k = 0; k < 4; k++) leaf(x0 + (k + 0.5) * L, -0.02 + (k % 2) * 0.012, 0, L);
    else {
      leaf(x0 + 0.1, 0.16, 80, L);
      leaf(x0 + 0.17, 0.17, 84, L);
      leaf(x0 + b - 0.1, 0.16, -80, L);
      leaf(x0 + b - 0.17, 0.17, -84, L);
    }
  }
  if (open) room(g, { w: w - 0.3, d: Math.min(d - 1, 6), h: h0 - 0.3, below, r });
}
// what one sees through an open front
function room(g, { w, d, h, below, r }) {
  g.push().move(0, 0.16, 0);
  g.ink('teak', 0x8a6844, { age: 0.3 }).quad([-w / 2, 0.012, 0], [w / 2, 0.012, 0], [w / 2, 0.012, -d], [-w / 2, 0.012, -d]);
  g.ink('teak', 0x9a7850, { age: 0.3 }).quad([-w / 2, 0, -d], [w / 2, 0, -d], [w / 2, h, -d], [-w / 2, h, -d]);
  g.ink('teak', 0x7a5a3a, { age: 0.3 }).quad([-w / 2, h, 0], [-w / 2, h, -d], [w / 2, h, -d], [w / 2, h, 0]);
  g.ink('lamp', 0xffcf8a)
    .ball(-w * 0.2, h - 0.7, -1.5, 0.11, 0.12, 0.11, 8)
    .ball(w * 0.24, h - 0.55, -3.4, 0.11, 0.12, 0.11, 8);
  if (g.fine) {
    g.ink('rope', 0x2a2420)
      .box(-w * 0.2, h - 0.6, -1.5, 0.012, 0.6, 0.012)
      .box(w * 0.24, h - 0.45, -3.4, 0.012, 0.45, 0.012);
    const c = [0xb8483a, 0x3a5f8a, 0xd8a83a, 0xe4dcc8, 0x5a7a4a, 0x8a4a6a, 0x2f3f5a], pick = () => c[Math.floor(r() * c.length)]; // prettier-ignore
    if (typeof below === 'function') below(g, { w, d, h, r });
    else if (below === 'shop') {
      // shelves along both walls, cloth and shirts on a rail
      g.both((g) => {
        for (let k = 0; k < 4; k++) {
          g.ink('teak', PALE, { age: 0.3 }).box(w / 2 - 0.25, 0.35 + k * 0.5, -2.4, 0.44, 0.035, 3.6);
          for (let i = 0; i < 9; i++) g.ink('cloth', pick()).box(w / 2 - 0.25, 0.385 + k * 0.5, -0.85 - i * 0.39, 0.3, 0.1 + 0.22 * r(), 0.3); // prettier-ignore
        }
      });
      g.ink('teak', PALE, { age: 0.3 }).box(0, 0, -2.2, 1.0, 0.72, 2.0);
      for (let i = 0; i < 12; i++)
        g.ink('cloth', pick()).box(-0.3 + (i % 3) * 0.3, 0.72, -1.4 - Math.floor(i / 3) * 0.48, 0.24, 0.05 + 0.1 * r(), 0.36);
      for (let i = 0; i < 9; i++) g.ink('cloth', pick()).box(-w / 2 + 0.7 + i * 0.28 * (w / 5), 1.35, -d + 0.35, 0.2, 0.72, 0.05);
    } else if (below === 'cafe') {
      g.ink('teak', PALE, { age: 0.25 })
        .box(w * 0.12, 0, -3.6, w * 0.66, 1.05, 0.55)
        .ink('teak', DARK)
        .box(w * 0.12, 1.05, -3.6, w * 0.7, 0.05, 0.7);
      g.ink('steel', 0xb9bcbc)
        .box(w * 0.2, 1.1, -3.6, 0.6, 0.42, 0.42)
        .ink('china', 0xf2eee2);
      for (let i = 0; i < 6; i++) g.box(-w * 0.1 + i * 0.12, 1.1, -3.5, 0.08, 0.09, 0.08);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) g.ink('glaze', pick()).box(-w * 0.2 + i * 0.22, 1.35 + k * 0.42, -d + 0.14, 0.1, 0.2 + 0.1 * r(), 0.1); // prettier-ignore
      for (const x of [-0.28, 0.26]) sets(g, x * w, -1.35);
    } else {
      // the hall of a guest house: a day bed, a chest, pictures
      g.ink('teak', 0x6a4830, { age: 0.3 })
        .box(-w * 0.22, 0.0, -2.4, 1.5, 0.42, 2.0)
        .ink('cloth', 0x8a3a34)
        .box(-w * 0.22, 0.42, -2.4, 1.4, 0.07, 1.9);
      g.ink('teak', 0x5a3a26, { age: 0.3 })
        .box(w * 0.25, 0, -d + 0.4, 1.2, 1.0, 0.5)
        .ink('china', 0x3a5f8a)
        .ball(w * 0.25, 1.2, -d + 0.4, 0.16, 0.22, 0.16, 9);
      for (let i = 0; i < 4; i++) g.ink('teak', DARK).box(-w * 0.35 + i * 0.6, 1.5, -d + 0.03, 0.42, 0.52, 0.03).ink('plain', 0xd8ccb0).box(-w * 0.35 + i * 0.6, 1.56, -d + 0.05, 0.32, 0.4, 0.02); // prettier-ignore
    }
  }
  g.pop();
}
/** a table and two stools */
export function sets(g, x, z, h = 0.72) {
  g.ink('teak', 0x9a7850, { age: 0.3 })
    .box(x, h - 0.04, z, 0.75, 0.04, 0.6)
    .box(x, 0, z, 0.08, h, 0.08);
  for (const s of [-1, 1]) g.box(x + s * 0.62, 0.42, z, 0.34, 0.035, 0.34).box(x + s * 0.62, 0, z, 0.2, 0.42, 0.2);
}
// the upper floor: a gallery one steps out on, or a row of shutters
function upper(g, { w, h, above, r, wood, frame }) {
  const gal = above === 'gallery', n = max(2, round(w / (gal ? 1.7 : 1.35))), b = w / n, y0 = gal ? 0.06 : 0.75, wh = gal ? 2.05 : 1.3, ww = b * (gal ? 0.62 : 0.6); // prettier-ignore
  const holes = Array.from({ length: n }, (_, i) => -w / 2 + (i + 0.5) * b);
  wood().plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0, 0.1, { holes: holes.map((x) => [[x - ww / 2, y0], [x + ww / 2, y0], [x + ww / 2, y0 + wh], [x - ww / 2, y0 + wh]]), back: false }); // prettier-ignore
  if (g.fine) for (let y = 0.2; y < h - 0.1; y += g.close ? 0.2 : 0.6) for (let i = 0; i <= n; i++) { const a = i ? holes[i - 1] + ww / 2 + 0.05 : -w / 2, e = i < n ? holes[i] - ww / 2 - 0.05 : w / 2; wood({ age: 0.8 }).box((a + e) / 2, y, 0.008, e - a, 0.025, 0.018, { no: 'zxX' }); } // prettier-ignore
  for (const x of holes) {
    const lit = r() < 0.35,
      turn = r() < 0.25 ? 4 : 60 + 95 * r();
    g.ink('plain', lit ? 0x6a5236 : 0x2a221c).quad(
      [x - ww / 2, y0, -0.25],
      [x + ww / 2, y0, -0.25],
      [x + ww / 2, y0 + wh, -0.25],
      [x - ww / 2, y0 + wh, -0.25],
    );
    if (lit && g.fine) g.ink('lamp', 0xffc680).ball(x, y0 + wh - 0.4, -0.2, 0.09, 0.1, 0.04, 7);
    frame()
      .box(x, y0 + wh, 0.03, ww + 0.16, 0.08, 0.06)
      .box(x - ww / 2 - 0.04, y0, 0.03, 0.08, wh, 0.05)
      .box(x + ww / 2 + 0.04, y0, 0.03, 0.08, wh, 0.05);
    if (!gal) frame().box(x, y0 - 0.07, 0.05, ww + 0.2, 0.07, 0.12);
    for (const s of [-1, 1]) {
      // shutters of thin boards in a frame
      g.push()
        .move(x + (s * ww) / 2, y0, 0.05)
        .turn(s * turn);
      wood({ age: 0.45 }).box((-s * ww) / 4, 0.01, 0, ww / 2 - 0.01, wh - 0.02, 0.03);
      if (g.close)
        for (let k = 1; k < 9; k++) frame().box((-s * ww) / 4, (k * wh) / 9, 0.018, ww / 2 - 0.08, 0.018, 0.012, { no: 'z' });
      g.pop();
    }
  }
  if (!gal) {
    // a narrow roof of iron over the step
    g.ink('iron', IRON, { age: 0.85 }).quad([-w / 2, -0.62, 1.5], [w / 2, -0.62, 1.5], [w / 2, -0.12, 0.02], [-w / 2, -0.12, 0.02]).quad([w / 2, -0.65, 1.5], [-w / 2, -0.65, 1.5], [-w / 2, -0.15, 0.02], [w / 2, -0.15, 0.02]); // prettier-ignore
    frame().box(0, -0.71, 1.47, w, 0.09, 0.05);
    if (g.fine)
      for (let i = 0; i <= 2; i++)
        g.tube(
          [
            [(i - 1) * (w / 2 - 0.12), -1.05, 0.08, 0.035],
            [(i - 1) * (w / 2 - 0.12), -0.68, 1.35, 0.035],
          ],
          4,
        );
    return;
  }
  const out = 1.15;
  wood().box(0, -0.1, out / 2, w, 0.1, out, { under: true });
  frame().box(0, -0.2, out - 0.04, w, 0.16, 0.08, { under: true });
  const m = max(2, round(w / 1.8));
  for (let i = 0; i <= m; i++) {
    const x = -w / 2 + 0.07 + (i * (w - 0.14)) / m;
    g.box(x, 0, out - 0.05, 0.1, h - 0.28, 0.1, { no: 'y' });
    if (g.fine)
      g.tube(
        [
          [x, -0.85, 0.06, 0.045],
          [x, -0.16, out - 0.12, 0.045],
        ],
        4,
      );
    // a carved corner under the eaves
    if (g.close) wood().tube([[x - 0.32, h - 0.32, out - 0.05, 0.02], [x - 0.08, h - 0.42, out - 0.05, 0.03], [x, h - 0.66, out - 0.05, 0.02]], 4, { smooth: 2 }).tube([[x + 0.32, h - 0.32, out - 0.05, 0.02], [x + 0.08, h - 0.42, out - 0.05, 0.03], [x, h - 0.66, out - 0.05, 0.02]], 4, { smooth: 2 }); // prettier-ignore
    frame();
  }
  g.box(0, 0.84, out - 0.05, w, 0.07, 0.09).box(0, 0.1, out - 0.05, w, 0.05, 0.06).both((g) => g.box(w / 2 - 0.05, 0.84, out / 2, 0.07, 0.06, out - 0.1)); // prettier-ignore
  wood();
  if (g.fine)
    for (let i = 0, k = round(w / (g.close ? 0.13 : 0.32)); i < k; i++) g.box(-w / 2 + 0.1 + (i * (w - 0.2)) / (k - 1), 0.14, out - 0.05, g.close ? 0.045 : 0.09, 0.7, 0.03, { no: 'yY' }); // prettier-ignore
  else g.box(0, 0.14, out - 0.05, w, 0.7, 0.02);
}
export const KINDS = [
  { w: 5.2, d: 12, below: 'shop', above: 'gallery', seed: 1 },
  { w: 6.6, d: 13, below: 'lobby', above: 'gallery', seed: 2 },
  { w: 4.4, d: 12, below: 'planks', above: 'shutters', seed: 3, roof: RUST },
  { w: 5.8, d: 12, below: 'cafe', above: 'shutters', seed: 4 },
  { w: 5.4, d: 11, below: 'planks', above: 'gallery', seed: 5, gable: true },
  { w: 7.6, d: 12, below: 'shop', above: 'shutters', base: 'plaster', seed: 6 },
  { w: 5.0, d: 10, below: 'lobby', floors: 1, gable: true, seed: 7, roof: RUST },
  { w: 8.4, d: 13, below: 'planks', above: 'gallery', base: 'plaster', seed: 8 },
];
